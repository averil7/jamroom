import { NextResponse } from "next/server";
export const json = (data, status = 200) => NextResponse.json(data, { status });
export const notFound = () => json({ error: "Room tidak ditemukan" }, 404);
// Membungkus route agar kegagalan selalu menjadi pesan yang bisa dibaca, bukan halaman error.
export const route = (fn) => async (req, ctx) => {
  try {
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : null;
    return await fn(req, (await ctx?.params) || {}, body && typeof body === "object" ? body : {});
  } catch (e) {
    console.error(e);
    return json({ error: e.message || "Terjadi kesalahan di server." }, 500);
  }
};
export const cleanName = (n) => (typeof n === "string" ? n.trim().slice(0, 20) : "") || "Anonim";
export const cleanId = (v) => (/^[\w-]{6,40}$/.test(v || "") ? v : null);
