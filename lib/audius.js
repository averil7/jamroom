import { bestMatch, norm, parseTitle } from "./match.js";

// Audius: layanan musik terbuka dengan API publik gratis. Lagunya diputar sebagai audio penuh, tanpa login.
const API = "https://api.audius.co/v1";
const APP = "app_name=jamroom";
export const AID = /^[A-Za-z0-9]{3,12}$/;
export const streamOf = (id) => `${API}/tracks/${id}/stream?${APP}`;

async function get(path) {
  const res = await fetch(`${API}${path}${path.includes("?") ? "&" : "?"}${APP}`, { signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Audius sedang bermasalah (${res.status}). Coba lagi sebentar.`);
  return (await res.json()).data;
}
export const toItem = (t) => ({
  src: "au", vid: t.id, title: t.title, channel: t.user?.name || "", dur: Math.floor(t.duration || 0), live: false,
  thumb: /^https:\/\//.test(t.artwork?.["150x150"] || "") ? t.artwork["150x150"] : "",
  link: /^\/[\w%./-]+$/.test(t.permalink || "") ? `https://audius.co${t.permalink}` : "https://audius.co",
});
const playable = (t) => t && AID.test(t.id || "") && t.is_streamable !== false && !t.is_stream_gated && t.access?.stream !== false && !t.is_delete;

export async function searchAudius(q, n = 8) {
  const seen = new Map();
  const run = async (text) => { for (const t of await searchRaw(text)) if (!seen.has(t.vid)) seen.set(t.vid, t); };
  await run(q);
  // Audius peka urutan kata ("judul artis" bisa kosong, "artis judul" ketemu), jadi coba urutan lain.
  const w = norm(q).split(" ");
  for (let k = 1; !seen.size && k < Math.min(w.length, 5); k++) {
    await run([...w.slice(-k), ...w.slice(0, -k)].join(" "));
    for (const [id, t] of seen) { const h = norm(`${t.title} ${t.channel}`); if (!w.every((x) => h.includes(x))) seen.delete(id); }
  }
  return [...seen.values()].slice(0, n);
}
const known = new Map(); // lagu yang baru saja dilihat, supaya menambah lagu tidak perlu bertanya dua kali
const note = (list) => { if (known.size > 1000) known.clear(); for (const t of list) known.set(t.vid, t); return list; };
const searchRaw = async (text) => note(((await get(`/tracks/search?limit=20&query=${encodeURIComponent(text)}`)) || []).filter(playable).map(toItem));

// Versi audio dari sebuah video YouTube, atau null bila tidak ada yang cukup yakin.
export async function audioVersion(title, channel) {
  const p = parseTitle(title, channel);
  if (!p.a.length || !p.b.length) return null;
  for (const text of p.queries) {
    const hit = bestMatch(p, await searchRaw(text));
    if (hit) return hit;
  }
  return null;
}
// Data lagu diambil ulang dari Audius saat ditambahkan, jadi judul dan gambar tidak bisa dipalsukan pengirim.
export async function audiusTracks(ids) {
  const out = new Map(ids.filter((x) => known.has(x)).map((x) => [x, known.get(x)]));
  ids = ids.filter((x) => !known.has(x));
  for (let i = 0; i < ids.length; i += 40) {
    const list = (await get(`/tracks?${ids.slice(i, i + 40).map((x) => `id=${x}`).join("&")}`)) || [];
    for (const t of [].concat(list)) if (playable(t)) out.set(t.id, toItem(t));
  }
  return out;
}
export async function resolveAudius(url) {
  const d = await get(`/resolve?url=${encodeURIComponent(url)}`);
  const one = Array.isArray(d) ? d[0] : d;
  if (!one) throw new Error("Link Audius tidak ditemukan.");
  if (one.playlist_name) {
    const list = (await get(`/playlists/${one.id}/tracks`)) || [];
    return { playlist: one.playlist_name, results: list.filter(playable).map(toItem) };
  }
  if (!playable(one)) throw new Error("Link itu bukan lagu yang bisa diputar.");
  return { results: [toItem(one)] };
}
