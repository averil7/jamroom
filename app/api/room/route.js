import { NextResponse } from "next/server";
import { redis, key, TTL } from "@/lib/redis";
const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export async function POST() {
  try {
    for (let i = 0; i < 8; i++) {
      let code = "";
      for (let j = 0; j < 6; j++) code += CH[Math.floor(Math.random() * CH.length)];
      const ok = await redis.set(key(code), { queue: [], current: 0 }, { nx: true, ex: TTL });
      if (ok) return NextResponse.json({ code });
    }
    return NextResponse.json({ error: "Gagal membuat kode unik" }, { status: 500 });
  } catch (e) {
    return NextResponse.json({ error: "Redis belum terhubung. Cek environment variable." }, { status: 500 });
  }
}
