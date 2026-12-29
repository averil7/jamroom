import { store } from "@/lib/store";
import { newRoom } from "@/lib/room";
import { tokenFor } from "@/lib/admin";
import { route, json } from "@/lib/http";

const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 huruf, tanpa I, O, 0, 1
export const POST = route(async () => {
  for (let i = 0; i < 8; i++) {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CH[b % 32]).join("");
    const room = newRoom();
    if (await store().create(code, room)) return json({ code, token: tokenFor(room, code) });
  }
  return json({ error: "Gagal membuat kode unik" }, 500);
});
