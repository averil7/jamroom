// Aturan main room: menerima satu aksi, mengubah state. Tidak menyentuh jaringan atau database.
import { positionAt, nowPlaying, fmt } from "./playback.js";

export const MAX_QUEUE = 300;
const VID = /^[\w-]{11}$/;
const AID = /^[A-Za-z0-9]{3,12}$/;
const okItem = (x) => (x?.src === "au" ? AID : VID).test(x?.vid || "");
const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
const uid = () => hex(4);
const str = (v, n, d = "") => (typeof v === "string" ? v : d).trim().slice(0, n) || d;

// Aksi yang hanya boleh dilakukan DJ saat room dikunci. "skip" berubah jadi voting.
const DJ_ONLY = new Set(["jump", "remove", "move", "shuffle", "clear", "stop", "loop", "seek", "pause", "resume", "radio", "radioOff", "autoRadio", "audioOnly", "purge", "swap"]);

export function newRoom(now = Date.now()) {
  return normalize({
    queue: [], current: 0,
    secret: hex(24),
    startedAt: now, touched: now,
  });
}
// Melengkapi room dari versi lama supaya tetap bisa dibuka.
export function normalize(r) {
  const base = newBase();
  for (const k in base) if (r[k] === undefined) r[k] = base[k];
  if (r.fmt !== 2) { // sebelum versi audio: radio masih dari YouTube, dan lagu bisa salah ditandai rusak
    r.fmt = 2; for (const x of r.queue) delete x.bad;
    if (r.radio && !r.radio.url) { r.radio = null; r.resume = null; r.startedAt = Date.now(); }
  }
  if (!r.secret) r.secret = hex(24);
  return r;
}
const newBase = () => ({ v: 0, locked: false, loop: "off", paused: false, pausedPos: 0, startedAt: Date.now(), playId: "0", radio: null, resume: null, autoRadio: false, audioOnly: true, convAt: 0, votes: [], errs: [], streak: 0, log: [], touched: Date.now() });

export function publicRoom({ secret, pin, fails, errs, streak, owned, fmt: _, convAt, ...room }) {
  return { ...room, votes: room.votes.length };
}

export function say(room, textValue, now, by) {
  room.log.push({ id: uid(), t: now, text: textValue, ...(by ? { by } : { bot: true }) });
  if (room.log.length > 60) room.log.splice(0, room.log.length - 60);
}
const makeItem = (x, by) => {
  const base = { id: uid(), vid: x.vid, title: str(x.title, 150, "Tanpa judul"), dur: Number.isFinite(x.dur) ? Math.max(0, Math.floor(x.dur)) : 0, live: !!x.live, by };
  return x.src === "au"
    ? { ...base, src: "au", live: false, artist: str(x.channel, 80), thumb: x.thumb || "", link: x.link }
    : { ...base, thumb: `https://i.ytimg.com/vi/${x.vid}/mqdefault.jpg` };
};
// Mode bawaan: hanya audio. Lagu YouTube diganti ke versi audionya; yang tidak punya (na) dilewati.
const unplayable = (room, x) => x.bad || (room.audioOnly && x.src !== "au" && x.na);
export const toConvert = (room, n) => {
  if (!room.audioOnly) return [];
  const q = room.queue, from = Math.min(room.current, q.length);
  return [...q.slice(from), ...q.slice(0, from)].filter((x) => x.src !== "au" && !x.na).slice(0, n);
};
/** found: { idLagu: lagu Audius | null } */
export function applyAudio(room, found, ctx) {
  const curId = room.queue[room.current]?.id;
  room.queue = room.queue.map((x) => {
    if (!(x.id in found) || x.src === "au") return x;
    return found[x.id] ? { ...makeItem(found[x.id], x.by), id: x.id } : { ...x, na: true };
  });
  if (curId in found && !room.radio) found[curId] ? begin(room, ctx.now) : advance(room, ctx, false);
  const ids = Object.keys(found);
  if (ids.length === 1) {
    if (!found[ids[0]]) say(room, `"${room.queue.find((x) => x.id === ids[0])?.title}" hanya ada di YouTube, jadi dilewati.`, ctx.now);
  } else if (!toConvert(room, 1).length) {
    const na = room.queue.filter((x) => x.na).length;
    if (na) say(room, `Selesai mencari versi audio: ${room.queue.length - na} lagu siap diputar, ${na} tidak tersedia dan akan dilewati.`, ctx.now);
  }
}
function begin(room, now, pos = 0) {
  room.playId = room.nid || uid(); room.votes = []; room.errs = []; room.paused = false; room.pausedPos = 0;
  room.startedAt = now - pos * 1000;
}
function startRadio(room, st, now, auto = false) {
  const cur = room.queue[room.current];
  if (!room.radio) room.resume = cur ? { id: cur.id, pos: positionAt(room, now) } : null;
  room.radio = { ...st, auto };
  begin(room, now);
}
function endRadio(room, now) {
  const cur = room.queue[room.current], r = room.resume;
  room.radio = null; room.resume = null;
  begin(room, now, cur && r?.id === cur.id ? r.pos : 0);
}
// Siaran gagal: coba stasiun lain, tetapi menyerah setelah 3 kegagalan beruntun supaya tidak berputar terus.
function radioFailed(room, ctx) {
  const { now, station } = ctx, r = room.radio;
  const tries = now - room.startedAt < 60e3 ? (r.tries || 0) + 1 : 1;
  if (station && tries < 3) {
    say(room, station.id === r.id ? `Menyambung ulang radio ${r.name}.` : `Siaran ${r.name} tidak bisa diputar. Pindah ke ${station.name}.`, now);
    return startRadio(room, { ...station, tries }, now, r.auto);
  }
  say(room, "Radio dimatikan karena 3 siaran beruntun gagal. Cek koneksi internet, lalu nyalakan lagi.", now);
  endRadio(room, now);
}
function finish(room, ctx) {
  room.current = room.queue.length;
  begin(room, ctx.now);
  if (room.autoRadio && ctx.station) {
    startRadio(room, ctx.station, ctx.now, true);
    say(room, `Antrean habis. Lanjut ke radio ${ctx.station.name}.`, ctx.now);
  } else if (room.queue.length) say(room, "Antrean habis. Tambah lagu lagi atau nyalakan radio lofi.", ctx.now);
}
function advance(room, ctx, natural) {
  const q = room.queue, cur = q[room.current];
  if (natural && room.loop === "track" && cur && !cur.bad) return begin(room, ctx.now);
  for (let i = room.current + 1, n = 0; n < q.length; i++, n++) {
    if (i >= q.length) { if (room.loop !== "queue") break; i = 0; }
    if (!unplayable(room, q[i])) { room.current = i; return begin(room, ctx.now); }
  }
  finish(room, ctx);
}

/**
 * ctx: { now, by, member, admin, listeners, station }
 * Mengembalikan { error } bila ditolak, selain itu {}.
 */
export function apply(room, b, ctx) {
  // nid: ID pemutaran dari browser, supaya tebakan browser dan hasil server menunjuk pemutaran yang sama.
  room.nid = /^[a-z0-9]{6,16}$/.test(b.nid || "") ? b.nid : null;
  try { return run(room, b, ctx); } finally { delete room.nid; }
}
/**
 * Menebak hasil aksi langsung di browser, tanpa menunggu server. null = harus menunggu server
 * (hasilnya acak, butuh hitungan suara, atau ditolak).
 */
export function predict(view, b, ctx) {
  if (["error", "shuffle", "convert"].includes(b.action) || (b.action === "skip" && view.locked && !ctx.admin)) return null;
  const room = { ...structuredClone(view), votes: [], errs: [], streak: 0 };
  if (apply(room, b, ctx).error) return null;
  const { errs, streak, ...rest } = room;
  return { ...rest, votes: room.votes.length };
}
// "Lagu habis" dan "lewati" bisa dikirim beberapa browser sekaligus; ID-nya harus sama di semua browser.
export function nextPlayId(playId, action) {
  if (action !== "ended" && action !== "skip") return uid();
  let h = 2166136261;
  for (const c of `${playId}:next`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h.toString(16).padStart(8, "0");
}
function run(room, b, ctx) {
  const { now, by } = ctx, q = room.queue;
  const dj = !room.locked || ctx.admin;
  if (DJ_ONLY.has(b.action) && !dj) return { error: "locked" };
  const active = nowPlaying(room);

  switch (b.action) {
    case "chat": {
      const t = str(b.text, 300);
      if (t) say(room, t, now, by);
      break;
    }
    case "add": {
      const items = (Array.isArray(b.items) ? b.items : [b.item]).filter(okItem).slice(0, MAX_QUEUE - q.length);
      if (!items.length) return { error: q.length >= MAX_QUEUE ? `Antrean penuh (maksimal ${MAX_QUEUE} lagu).` : "Lagu tidak valid." };
      const idle = room.current >= q.length;
      if (idle) room.current = q.length;
      for (const x of items) q.push(makeItem(x, by));
      if (room.radio?.auto) { room.radio = null; room.resume = null; begin(room, now); }
      else if (idle && !room.radio) begin(room, now);
      say(room, items.length > 1 ? `${by} menambahkan ${items.length} lagu ke antrean.` : `${by} menambahkan "${q.at(-1).title}" (nomor ${q.length}).`, now);
      break;
    }
    case "swap": { // ganti sumber satu lagu, misalnya dari YouTube ke audio
      const i = q.findIndex((x) => x.id === b.id);
      if (i < 0 || !okItem(b.item)) return { error: "Lagu tidak valid." };
      const old = q[i];
      q[i] = { ...makeItem(b.item, old.by), id: old.id };
      if (i === room.current && !room.radio) begin(room, now);
      say(room, `${by} mengganti "${old.title}" dengan "${q[i].title}".`, now);
      break;
    }
    case "ended": // lagu habis; banyak browser melapor, hanya laporan pertama yang dipakai
      if (b.playId !== room.playId || !active) break;
      if (!room.radio) { room.streak = 0; advance(room, ctx, true); }
      else radioFailed(room, ctx);
      break;
    case "error": // lagu dihapus atau tidak boleh diputar
      if (b.playId !== room.playId || !active) break;
      // Browser yang ditolak YouTube tidak ikut melapor (lihat usePlayer). Lagu dilewati jika separuh pendengar melapor.
      if (!room.errs.includes(ctx.member)) room.errs.push(ctx.member);
      if (room.errs.length < ctx.listeners / 2) break;
      if (room.radio) { radioFailed(room, ctx); break; }
      room.streak = now - room.startedAt < 20e3 ? room.streak + 1 : 1;
      if (room.streak >= 3) {
        room.streak = 0; room.errs = [];
        room.pausedPos = 0; room.paused = true;
        say(room, "3 lagu beruntun gagal, jadi musik dijeda. Cek koneksi internet, lalu lanjutkan.", now);
        break;
      }
      active.bad = true;
      say(room, `"${active.title}" tidak bisa diputar, dilewati.`, now);
      advance(room, ctx, false);
      break;
    case "skip": {
      if (!active || (b.playId && b.playId !== room.playId)) break;
      if (!dj) {
        if (!room.votes.includes(ctx.member)) room.votes.push(ctx.member);
        const need = Math.max(1, Math.ceil(ctx.listeners / 2));
        if (room.votes.length < need) { say(room, `${by} ingin melewati lagu ini (${room.votes.length}/${need} suara).`, now); break; }
      }
      if (room.radio) {
        if (ctx.station) { startRadio(room, ctx.station, now, room.radio.auto); say(room, `Radio pindah ke ${ctx.station.name}.`, now); }
      } else { say(room, `${dj ? by : "Voting"} melewati "${active.title}".`, now); advance(room, ctx, false); }
      break;
    }
    case "jump":
      if (room.audioOnly && q[b.index]?.na) return { error: "Lagu ini tidak punya versi audio gratis." };
      if (Number.isInteger(b.index) && q[b.index]) { room.radio = null; room.resume = null; room.current = b.index; delete q[b.index].bad; begin(room, now); }
      break;
    case "pause":
      if (active && !room.paused) { room.pausedPos = positionAt(room, now); room.paused = true; say(room, `${by} menjeda musik.`, now); }
      break;
    case "resume":
      if (active && room.paused) { room.startedAt = now - room.pausedPos * 1000; room.paused = false; say(room, `${by} melanjutkan musik.`, now); }
      break;
    case "seek": {
      if (!active || active.live || !Number.isFinite(b.pos)) break;
      const pos = Math.max(0, active.dur ? Math.min(b.pos, active.dur) : b.pos);
      if (room.paused) room.pausedPos = pos; else room.startedAt = now - pos * 1000;
      break;
    }
    case "loop":
      if (!["off", "track", "queue"].includes(b.mode)) return { error: "Pilihan loop: off, track, atau queue." };
      room.loop = b.mode;
      say(room, { off: "Loop dimatikan.", track: "Mengulang lagu ini.", queue: "Mengulang seluruh antrean." }[b.mode], now);
      break;
    case "shuffle": {
      const done = room.current >= q.length;
      const tail = q.splice(done ? 0 : room.current + 1);
      for (let i = tail.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tail[i], tail[j]] = [tail[j], tail[i]]; }
      q.push(...tail);
      if (done && q.length) { room.current = 0; if (!room.radio) begin(room, now); }
      say(room, `${by} mengacak antrean.`, now);
      break;
    }
    case "move": {
      const from = q.findIndex((x) => x.id === b.id);
      if (from < 0 || !Number.isInteger(b.to)) break;
      const curId = q[room.current]?.id;
      const [item] = q.splice(from, 1);
      q.splice(Math.max(0, Math.min(b.to, q.length)), 0, item);
      if (curId) room.current = q.findIndex((x) => x.id === curId);
      break;
    }
    case "remove": {
      const i = q.findIndex((x) => x.id === b.id);
      if (i < 0) break;
      const [gone] = q.splice(i, 1);
      if (i < room.current) room.current--;
      else if (i === room.current && !room.radio) q[i] ? begin(room, now) : finish(room, ctx);
      say(room, `${by} menghapus "${gone.title}".`, now);
      break;
    }
    case "clear": {
      const cur = q[room.current];
      room.queue = cur ? [cur] : []; room.current = 0;
      say(room, `${by} mengosongkan antrean.`, now);
      break;
    }
    case "stop":
      room.queue = []; room.current = 0; room.radio = null; room.resume = null; begin(room, now);
      say(room, `${by} menghentikan musik dan mengosongkan antrean.`, now);
      break;
    case "radio": {
      const st = ctx.station;
      if (!st) return { error: "Stasiun radio itu sedang tidak siaran. Coba stasiun lain." };
      startRadio(room, st, now);
      say(room, `${by} menyalakan radio ${st.name}. Antrean disimpan dan bisa dilanjutkan.`, now);
      break;
    }
    case "radioOff":
      if (!room.radio) break;
      endRadio(room, now);
      say(room, q[room.current] ? `Radio dimatikan. Kembali ke "${q[room.current].title}" di ${fmt(positionAt(room, now))}.` : "Radio dimatikan.", now);
      break;
    case "audioOnly":
      room.audioOnly = !!b.on;
      say(room, room.audioOnly ? "Mode audio saja: tanpa video dan tanpa login." : "YouTube diizinkan. Pemutarnya tampil kecil di pojok, dan YouTube bisa meminta login.", now);
      if (room.audioOnly && !room.radio && q[room.current]?.na) advance(room, ctx, false);
      break;
    case "purge": {
      const curId = q[room.current]?.id, before = q.length;
      const done = q.slice(0, room.current).filter((x) => !x.na).length;
      room.queue = q.filter((x) => !x.na);
      const i = room.queue.findIndex((x) => x.id === curId);
      room.current = i >= 0 ? i : done;
      say(room, `${by} menghapus ${before - room.queue.length} lagu yang tidak punya versi audio.`, now);
      break;
    }
    case "autoRadio":
      room.autoRadio = !!b.on;
      say(room, room.autoRadio ? "Kalau antrean habis, radio lofi menyala otomatis." : "Radio otomatis dimatikan.", now);
      break;
    default:
      return { error: "Aksi tidak dikenal." };
  }
  room.touched = now;
  return {};
}

// Seperti bot yang berhenti saat voice channel kosong: waktu tanpa pendengar tidak dihitung.
export const EMPTY_AFTER = 75e3;
export function wakeUp(room, lastListen, now) {
  if (room.paused || room.radio || !room.queue[room.current] || now - lastListen < EMPTY_AFTER) return false;
  room.startedAt += now - Math.max(lastListen, room.startedAt);
  return true;
}
