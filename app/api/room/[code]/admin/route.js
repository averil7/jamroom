import { NextResponse } from "next/server";
import { redis, key, TTL } from "@/lib/redis";
import { passwordOk, tokenFor, tokenOk } from "@/lib/admin";

export async function POST(req, { params }) {
  const k = key(params.code);
  const room = await redis.get(k);
  if (!room) return NextResponse.json({ error: "Room tidak ditemukan" }, { status: 404 });
  const b = await req.json();

  if (b.action === "login") {
    const fk = `jamroom:fails:${String(params.code).toUpperCase()}`;
    const fails = await redis.incr(fk);
    if (fails === 1) await redis.expire(fk, 300);
    if (fails > 10) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi 5 menit lagi." }, { status: 429 });
    if (!passwordOk(b.password)) return NextResponse.json({ error: "Password salah" }, { status: 401 });
    await redis.del(fk);
    return NextResponse.json({ token: tokenFor(params.code) });
  }

  if (!tokenOk(params.code, b.token)) return NextResponse.json({ error: "Bukan admin" }, { status: 403 });
  if (b.action === "lock") room.locked = true;
  else if (b.action === "unlock") room.locked = false;
  else return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
  await redis.set(k, room, { ex: TTL });
  return NextResponse.json({ room });
}
