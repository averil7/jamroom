import { createHmac, timingSafeEqual } from "crypto";
// Atur ADMIN_PASSWORD di Vercel (Settings > Environment Variables). Nilai bawaan hanya cadangan.
const pw = () => process.env.ADMIN_PASSWORD || "JUPITER";
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const passwordOk = (p) => same(p || "", pw());
export const tokenFor = (code) => createHmac("sha256", pw()).update("jamroom:" + String(code).toUpperCase()).digest("hex");
export const tokenOk = (code, t) => typeof t === "string" && same(t, tokenFor(code));
