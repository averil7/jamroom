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
  const list = (await get(`/tracks/search?limit=20&query=${encodeURIComponent(q)}`)) || [];
  return list.filter(playable).map(toItem).slice(0, n);
}
// Data lagu diambil ulang dari Audius saat ditambahkan, jadi judul dan gambar tidak bisa dipalsukan pengirim.
export async function audiusTracks(ids) {
  const out = new Map();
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
