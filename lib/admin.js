import { createHmac, timingSafeEqual } from "node:crypto";
// Satu PIN DJ untuk semua room. Ganti lewat environment variable DJ_PIN bila perlu.
export const DJ_PIN = process.env.DJ_PIN || "123456";
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const passwordOk = (p) => !!p && (same(p, DJ_PIN) || (!!process.env.ADMIN_PASSWORD && same(p, process.env.ADMIN_PASSWORD)));
export const tokenFor = (room, code) => createHmac("sha256", room.secret).update("jamroom:" + String(code).toUpperCase()).digest("hex");
export const tokenOk = (room, code, t) => typeof t === "string" && same(t, tokenFor(room, code));
