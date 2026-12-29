// Penyimpanan room. Bawaan: memori server + file .data/rooms.json (gratis, tanpa akun).
// Opsional: Redis, hanya perlu untuk hosting serverless seperti Vercel.
import fs from "node:fs";
import path from "node:path";
import { normalize, EMPTY_AFTER } from "./room.js";

export const TTL = 60 * 60 * 24 * 7;
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const id = (c) => String(c).toUpperCase();
const alive = (members, now) => Object.entries(members).filter(([, m]) => now - m.t < EMPTY_AFTER);

function fileStore() {
  if (process.env.VERCEL) throw new Error("Vercel tidak bisa menyimpan data di memori. Hubungkan Redis gratis, atau jalankan di komputer sendiri (lihat README).");
  const file = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "rooms.json");
  // globalThis: tiap route Next.js punya modul sendiri, jadi datanya harus dibagi lewat sini.
  const db = (globalThis.__jamroom ??= (() => {
    let rooms = {};
    try { rooms = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
    return { rooms: new Map(Object.entries(rooms)), presence: new Map(), timer: null };
  })());
  const save = () => {
    db.timer ??= setTimeout(() => {
      db.timer = null;
      const old = Date.now() - TTL * 1000;
      for (const [k, r] of db.rooms) if ((r.touched || 0) < old) { db.rooms.delete(k); db.presence.delete(k); }
      try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file + ".tmp", JSON.stringify(Object.fromEntries(db.rooms)));
        fs.renameSync(file + ".tmp", file);
      } catch (e) { console.warn("Room tidak tersimpan ke file:", e.message); }
    }, 400);
  };
  return {
    poll: 1000, idle: 1500,
    async get(c) { const r = db.rooms.get(id(c)); return r ? normalize(r) : null; },
    async create(c, room) { if (db.rooms.has(id(c))) return false; db.rooms.set(id(c), room); save(); return true; },
    async update(c, fn) {
      const r = db.rooms.get(id(c));
      if (!r) return null;
      const out = fn(normalize(r));
      r.v++; save();
      return { room: r, out };
    },
    async presence(c) { return db.presence.get(id(c)) || { members: {}, lastListen: 0 }; },
    async beat(c, me, m) {
      const p = db.presence.get(id(c)) || { members: {}, lastListen: 0 }, before = p.lastListen;
      if (m) p.members[me] = m; else delete p.members[me];
      if (m?.on) p.lastListen = m.t;
      p.members = Object.fromEntries(alive(p.members, Date.now()));
      db.presence.set(id(c), p);
      return { members: p.members, lastListen: before };
    },
  };
}

function redisStore() {
  let client;
  const redis = async () => (client ??= new (await import("@upstash/redis")).Redis({ url, token }));
  const key = (c) => `jamroom:${id(c)}`;
  // Tulis hanya jika versinya belum berubah, supaya dua orang yang menambah lagu bersamaan tidak saling menimpa.
  const CAS = `local c=redis.call('GET',KEYS[1]) if not c then return -1 end
if (cjson.decode(c).v or 0)~=tonumber(ARGV[1]) then return 0 end
redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]) return 1`;
  const read = async (c) => {
    const h = (await (await redis()).hgetall(key(c) + ":m")) || {};
    const { _last = 0, ...members } = h;
    return { members, lastListen: Number(_last) };
  };
  // Pendengar yang bertanya hampir bersamaan berbagi satu bacaan Redis, jadi kuota gratis tidak cepat habis.
  const recent = new Map();
  const keep = (c, r) => { if (recent.size > 200) recent.clear(); recent.set(id(c), { t: Date.now(), r }); return r; };
  return {
    poll: 2000, idle: 6000, // idle: saat sendirian di room
    async get(c) {
      const hit = recent.get(id(c));
      if (hit && Date.now() - hit.t < 900) return hit.r;
      const p = (async () => { const r = await (await redis()).get(key(c)); return r ? normalize(r) : null; })();
      keep(c, p); p.catch(() => recent.delete(id(c)));
      return p;
    },
    async create(c, room) { return !!(await (await redis()).set(key(c), room, { nx: true, ex: TTL })); },
    async update(c, fn) {
      for (let i = 0; i < 8; i++) {
        const raw = await (await redis()).get(key(c));
        if (!raw) return null;
        const v = raw.v || 0, room = normalize(raw), out = fn(room);
        room.v = v + 1;
        const ok = await (await redis()).eval(CAS, [key(c)], [String(v), JSON.stringify(room), String(TTL)]);
        if (Number(ok) === 1) { keep(c, room); return { room, out }; }
        await new Promise((r) => setTimeout(r, 30 + Math.random() * 120));
      }
      throw new Error("Room sedang sibuk. Coba lagi.");
    },
    presence: read,
    async beat(c, me, m) {
      const p = await read(c), now = Date.now(), r = await redis(), k = key(c) + ":m";
      const gone = Object.keys(p.members).filter((x) => now - p.members[x].t >= EMPTY_AFTER);
      if (m) p.members[me] = m; else { delete p.members[me]; gone.push(me); }
      const pipe = r.pipeline();
      if (m) pipe.hset(k, { [me]: m, ...(m.on ? { _last: m.t } : {}) });
      if (gone.length) pipe.hdel(k, ...gone);
      pipe.expire(k, TTL);
      await pipe.exec();
      return { members: Object.fromEntries(alive(p.members, now)), lastListen: p.lastListen };
    },
  };
}

let instance;
export const store = () => (instance ??= url && token ? redisStore() : fileStore());
