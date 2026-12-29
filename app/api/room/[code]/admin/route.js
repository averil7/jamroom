import { store } from "@/lib/store";
import { say, publicRoom } from "@/lib/room";
import { passwordOk, tokenFor, tokenOk } from "@/lib/admin";
import { route, json, notFound, cleanName } from "@/lib/http";

export const POST = route(async (_, { code }, b) => {
  const now = Date.now();
  const res = await store().update(code, (room) => {
    if (b.action === "login") {
      const f = room.fails?.until > now ? room.fails : { n: 0, until: now + 5 * 60e3 };
      if (f.n >= 10) return { status: 429, error: "Terlalu banyak percobaan. Coba lagi 5 menit lagi." };
      if (!passwordOk(room, b.password)) { f.n++; room.fails = f; return { status: 401, error: "PIN DJ salah. PIN ada di layar pembuat room, lewat tombol Lihat PIN DJ." }; }
      delete room.fails;
      return { token: tokenFor(room, code), pin: room.pin };
    }
    // Room dari versi lama tidak punya pemilik. Orang pertama yang menekan "Jadi DJ" menjadi DJ-nya.
    if (b.action === "claim") {
      if (room.owned || room.locked) return { status: 403, error: "Room ini sudah punya DJ. Minta PIN-nya ke pembuat room." };
      room.owned = true;
      say(room, `${cleanName(b.by)} menjadi DJ room ini.`, now);
      return { token: tokenFor(room, code), pin: room.pin };
    }
    if (!tokenOk(room, code, b.token)) return { status: 403, error: "Kamu bukan DJ di room ini" };
    if (b.action === "pin") return { pin: room.pin };
    if (b.action !== "lock" && b.action !== "unlock") return { status: 400, error: "Aksi tidak dikenal" };
    room.locked = b.action === "lock";
    say(room, room.locked ? `${cleanName(b.by)} mengunci room. Hanya DJ yang mengatur musik; yang lain bisa voting skip.` : `${cleanName(b.by)} membuka kunci room.`, now);
    return {};
  });
  if (!res) return notFound();
  const { status = 200, ...out } = res.out;
  return json({ ...out, ...(status === 200 ? { room: publicRoom(res.room), now } : {}) }, status);
});
