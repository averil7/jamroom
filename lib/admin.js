import { createHmac, timingSafeEqual } from "node:crypto";
// Tiap room punya kunci rahasia dan PIN DJ sendiri, dibuat acak saat room dibuat.
// ADMIN_PASSWORD (opsional) menjadi kata sandi cadangan untuk semua room di server ini.
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const passwordOk = (room, p) => !!p && (same(p, room.pin) || (!!process.env.ADMIN_PASSWORD && same(p, process.env.ADMIN_PASSWORD)));
export const tokenFor = (room, code) => createHmac("sha256", room.secret).update("jamroom:" + String(code).toUpperCase()).digest("hex");
export const tokenOk = (room, code, t) => typeof t === "string" && same(t, tokenFor(room, code));
