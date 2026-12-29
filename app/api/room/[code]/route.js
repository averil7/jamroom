import { store } from "@/lib/store";
import { apply, publicRoom } from "@/lib/room";
import { tokenOk } from "@/lib/admin";
import { resolveStation } from "@/lib/youtube";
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

// Mencari siaran live butuh jaringan, jadi dilakukan sebelum room diubah.
async function stationFor(room, b) {
  const r = room.radio;
  if (b.action === "radio") return b.item ? null : resolveStation(b.station);
  if (r && b.action === "skip") return resolveStation(r.custom ? STATIONS[0].id : nextStation(r.id).id);
  if (r && (b.action === "ended" || b.action === "error") && b.playId === room.playId && !(r.custom && b.action === "ended")) {
    const same = stationById(r.id) && (await resolveStation(r.id, [r.vid]));
    return same || resolveStation(r.custom ? STATIONS[0].id : nextStation(r.id).id);
  }
  const mayFinish = ["ended", "error", "skip", "remove"].includes(b.action);
  if (!r && room.autoRadio && mayFinish && (room.current >= room.queue.length - 1 || b.action === "error")) return resolveStation(STATIONS[0].id);
  return null;
}

export const POST = route(async (_, { code }, b) => {
  const peek = await store().get(code);
  if (!peek) return notFound();
  const station = await stationFor(peek, b);
  let listeners = 1;
  if (b.action === "error" || (b.action === "skip" && peek.locked)) {
    const { members } = await store().presence(code);
    listeners = Object.values(members).filter((m) => m.on && Date.now() - m.t < 75e3).length;
  }
  const res = await store().update(code, (room) =>
    apply(room, b, { now: Date.now(), by: cleanName(b.by), member: cleanId(b.me) || "anon", admin: tokenOk(room, code, b.admin), listeners, station }));
  if (!res) return notFound();
  const body = { room: publicRoom(res.room), now: Date.now() };
  if (res.out.error) return json({ ...body, error: res.out.error }, res.out.error === "locked" ? 403 : 400);
  return json(body);
});
