import { store } from "@/lib/store";
import { apply, applyAudio, publicRoom, toConvert, MAX_QUEUE } from "@/lib/room";
import { videoInfo } from "@/lib/youtube";
import { tokenOk } from "@/lib/admin";
import { AID, audioVersion, audiusTracks } from "@/lib/audius";
import { nextStation, stationById, STATIONS } from "@/lib/stations";
import { route, json, notFound, cleanName, cleanId } from "@/lib/http";
export const dynamic = "force-dynamic";

export const GET = route(async (req, { code }) => {
  const room = await store().get(code);
  if (!room) return notFound();
  const now = Date.now();
  if (new URL(req.url).searchParams.get("v") === String(room.v)) return json({ same: true, now });
  return json({ room: publicRoom(room), now, poll: store().poll });
});

// Stasiun yang akan dipakai bila aksi ini menyalakan atau memindahkan radio.
function stationFor(room, b) {
  const r = room.radio;
  if (b.action === "radio") return pick(stationById(b.station));
  if (r && ["skip", "ended", "error"].includes(b.action)) return pick(nextStation(r.id));
  return pick(STATIONS[0]); // radio otomatis saat antrean habis
}
const pick = (s) => (s ? { id: s.id, name: s.name, channel: s.channel, url: s.url } : null);

// Judul dan gambar lagu Audius diambil dari Audius, bukan dari pengirim.
async function trusted(b) {
  const list = [].concat(b.items || b.item || []).filter((x) => x && typeof x === "object").slice(0, MAX_QUEUE);
  const ids = [...new Set(list.filter((x) => x.src === "au" && AID.test(x.vid || "")).map((x) => x.vid))];
  if (!ids.length) return b;
  const info = await audiusTracks(ids);
  const fixed = list.map((x) => (x.src === "au" ? info.get(x.vid) : x)).filter(Boolean);
  return { ...b, items: fixed, item: fixed[0] };
}

// Cari versi audio untuk beberapa lagu YouTube sekaligus. Kegagalan jaringan tidak dihitung "tidak ada".
async function findAudio(songs) {
  const found = {};
  let i = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (i < songs.length) {
      const s = songs[i++];
      try {
        const named = /\s[-–—]\s|\S:\s/.test(s.title);
        const channel = named ? "" : s.channel || (await videoInfo(s.vid).then((v) => v.channel, () => ""));
        found[s.id] = await audioVersion(s.title, channel);
      } catch {}
    }
  }));
  return found;
}
const BATCH = 12;
async function convert(code) {
  // Hanya satu browser yang mengerjakan pada satu waktu.
  const claim = await store().update(code, (room) => {
    const now = Date.now(), list = toConvert(room, BATCH);
    if (!list.length || now - room.convAt < 15e3) return [];
    room.convAt = now;
    return list.map(({ id, vid, title }) => ({ id, vid, title }));
  });
  if (!claim) return notFound();
  let room = claim.room;
  if (claim.out.length) {
    const found = await findAudio(claim.out);
    const res = await store().update(code, (r) => { applyAudio(r, found, { now: Date.now(), station: pick(STATIONS[0]) }); r.convAt = Object.keys(found).length ? 0 : r.convAt; });
    if (res) room = res.room;
  }
  return json({ room: publicRoom(room), now: Date.now(), left: toConvert(room, MAX_QUEUE).length });
}

export const POST = route(async (_, { code }, b) => {
  if (b.action === "convert") return convert(code);
  const peek = await store().get(code);
  if (!peek) return notFound();
  if (b.action === "add" || b.action === "swap") b = await trusted(b);
  let listeners = 1;
  if (b.action === "error" || (b.action === "skip" && peek.locked)) {
    const { members } = await store().presence(code);
    listeners = Object.values(members).filter((m) => m.on && Date.now() - m.t < 75e3).length;
  }
  const res = await store().update(code, (room) =>
    apply(room, b, { now: Date.now(), by: cleanName(b.by), member: cleanId(b.me) || "anon", admin: tokenOk(room, code, b.admin), listeners, station: stationFor(room, b) }));
  if (!res) return notFound();
  const body = { room: publicRoom(res.room), now: Date.now() };
  if (res.out.error) return json({ ...body, error: res.out.error }, res.out.error === "locked" ? 403 : 400);
  return json(body);
});
