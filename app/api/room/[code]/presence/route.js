import { store } from "@/lib/store";
import { wakeUp, EMPTY_AFTER } from "@/lib/room";
import { route, json, notFound, cleanName, cleanId } from "@/lib/http";

// Detak kehadiran: siapa yang ada di room dan siapa yang sedang mendengarkan.
export const POST = route(async (_, { code }, b) => {
  const me = cleanId(b.me);
  if (!me) return json({ error: "ID tidak valid" }, 400);
  const room = await store().get(code);
  if (!room) return notFound();
  const now = Date.now();
  const { members, lastListen } = await store().beat(code, me, b.leave ? null : { name: cleanName(b.name), on: !!b.on, t: now });
  if (b.on && !b.leave && now - lastListen >= EMPTY_AFTER && room.queue[room.current] && !room.radio && !room.paused)
    await store().update(code, (r) => { wakeUp(r, lastListen, now); });
  return json({ members: Object.entries(members).map(([id, m]) => ({ id, name: m.name, on: m.on })) });
});
