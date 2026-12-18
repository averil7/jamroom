import { NextResponse } from "next/server";
import { redis, key, TTL } from "@/lib/redis";
import { tokenOk } from "@/lib/admin";
export const dynamic = "force-dynamic";
export async function GET(_, { params }) {
  const room = await redis.get(key(params.code));
  if (!room) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(room);
}
export async function POST(req, { params }) {
  const k = key(params.code);
  const room = await redis.get(k);
  if (!room) return NextResponse.json({ error: "not found" }, { status: 404 });
  const b = await req.json();
  const q = room.queue;
  const restricted = ["jump", "remove", "move", "shuffle"].includes(b.action) || (b.action === "next" && !b.auto);
  if (room.locked && restricted && !tokenOk(params.code, b.admin)) return NextResponse.json({ error: "locked", room }, { status: 403 });
  if (b.action === "add" && b.item?.vid) {
    const item = { id: crypto.randomUUID(), vid: String(b.item.vid).slice(0, 20), title: String(b.item.title || "Tanpa judul").slice(0, 150), thumb: b.item.thumb || "", by: String(b.by || "Anonim").slice(0, 20) };
    q.push(item);
    if (room.current >= q.length - 1) room.current = q.length - 1;
  } else if (b.action === "next") {
    if (b.from === room.current) room.current = Math.min(room.current + 1, q.length);
  } else if (b.action === "jump") {
    if (b.index >= 0 && b.index < q.length) room.current = b.index;
  } else if (b.action === "shuffle") {
    const done = room.current >= q.length;
    const head = done ? [] : q.slice(0, room.current + 1);
    const tail = done ? q.slice() : q.slice(room.current + 1);
    for (let i = tail.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tail[i], tail[j]] = [tail[j], tail[i]]; }
    room.queue = [...head, ...tail];
    if (done) room.current = 0;
  } else if (b.action === "move") {
    const from = q.findIndex((x) => x.id === b.id);
    if (from >= 0 && Number.isInteger(b.to)) {
      const curId = q[room.current]?.id;
      const to = Math.max(0, Math.min(b.to, q.length - 1));
      const [item] = q.splice(from, 1);
      q.splice(to, 0, item);
      if (curId) room.current = q.findIndex((x) => x.id === curId);
    }
  } else if (b.action === "remove") {
    const i = q.findIndex((x) => x.id === b.id);
    if (i >= 0) { q.splice(i, 1); if (i < room.current) room.current--; }
  }
  await redis.set(k, room, { ex: TTL });
  return NextResponse.json(room);
}
