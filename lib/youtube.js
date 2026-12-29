// Pencarian YouTube TANPA API key.
// Memakai endpoint yang sama dengan situs youtube.com. Ini bukan API resmi, jadi formatnya
// bisa berubah. Kalau itu terjadi, cukup perbaiki file ini; menempel link video tetap jalan (oEmbed).
import { stationById } from "./stations.js";

const YT = "https://www.youtube.com";
const LIVE_ONLY = "EgJAAQ==";
const LIVE_TAB = "EgdzdHJlYW1z8gYECgJ6AA==";
export const VID = /^[\w-]{11}$/;
export const thumbOf = (vid) => `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`;

async function get(url, init = {}) {
  return fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(8000) });
}
async function inner(endpoint, body) {
  const res = await get(`${YT}/youtubei/v1/${endpoint}?prettyPrint=false`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: "2.20261222.00.00", hl: "en", gl: "ID" } }, ...body }),
  });
  if (!res.ok) throw new Error(`YouTube menolak permintaan (${res.status}). Coba lagi, atau tempel link videonya.`);
  return res.json();
}

// Cadangan pencarian: baca data yang tertanam di halaman hasil YouTube.
async function searchPage(q) {
  const res = await get(`${YT}/results?search_query=${encodeURIComponent(q)}&hl=en`);
  const m = (await res.text()).match(/var ytInitialData\s*=\s*(\{.+?\});<\/script>/s);
  if (!m) throw new Error("YouTube sedang menolak pencarian. Coba lagi nanti, atau tempel link videonya.");
  return JSON.parse(m[1]);
}

const text = (t) => t?.simpleText ?? t?.content ?? t?.runs?.map((r) => r.text).join("") ?? "";
export const seconds = (s) => (/^\d+(:\d{1,2}){1,2}$/.test(s || "") ? s.split(":").reduce((a, n) => a * 60 + +n, 0) : 0);
function badges(o, out = []) {
  if (Array.isArray(o)) o.forEach((x) => badges(x, out));
  else if (o && typeof o === "object") for (const k in o) k === "thumbnailBadgeViewModel" ? out.push(o[k].text || "") : badges(o[k], out);
  return out;
}

// YouTube memakai dua bentuk data: videoRenderer (hasil cari) dan lockupViewModel (channel & playlist).
export function collectVideos(root) {
  const out = [], seen = new Set();
  const push = (v) => { if (VID.test(v.vid || "") && v.title && !seen.has(v.vid)) { seen.add(v.vid); out.push({ ...v, thumb: thumbOf(v.vid) }); } };
  (function walk(o) {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== "object") return;
    for (const k in o) {
      const v = o[k];
      if (k === "videoRenderer" || k === "playlistVideoRenderer") {
        const live = JSON.stringify([v.badges, v.thumbnailOverlays]).includes('"LIVE"');
        push({ vid: v.videoId, title: text(v.title), channel: text(v.ownerText || v.shortBylineText), dur: live ? 0 : seconds(text(v.lengthText)), live });
      } else if (k === "lockupViewModel") {
        if (v.contentType && v.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") continue;
        const m = v.metadata?.lockupMetadataViewModel, b = badges(v.contentImage), live = b.includes("LIVE");
        push({ vid: v.contentId, title: text(m?.title), channel: text(m?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0]?.text), dur: live ? 0 : seconds(b.find((x) => seconds(x))), live });
      } else walk(v);
    }
  })(root);
  return out;
}

const cache = new Map();
async function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await fn();
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  cache.set(key, { value, until: Date.now() + ttl });
  return value;
}

export const searchVideos = (q, n = 8) =>
  cached(`s:${q.toLowerCase()}`, 10 * 60e3, async () => {
    const list = collectVideos(await inner("search", { query: q }).catch(() => searchPage(q)));
    if (!list.length) throw new Error("Tidak ada hasil. Coba kata kunci lain, atau tempel link videonya.");
    return list;
  }).then((l) => l.slice(0, n));

export const playlistVideos = (id) =>
  cached(`p:${id}`, 10 * 60e3, async () => {
    const d = await inner("browse", { browseId: "VL" + id });
    const list = collectVideos(d.contents);
    if (!list.length) throw new Error("Playlist kosong, privat, atau tidak ditemukan.");
    return { title: d.metadata?.playlistMetadataRenderer?.title || "Playlist YouTube", list };
  });

// oEmbed = layanan resmi YouTube tanpa key. Statusnya bukan 200 jika video hilang atau dilarang di-embed.
export async function videoInfo(vid) {
  const res = await get(`${YT}/oembed?url=${encodeURIComponent(`${YT}/watch?v=${vid}`)}&format=json`);
  if (res.status === 401 || res.status === 403) throw new Error("Pemilik video ini tidak mengizinkan pemutaran di luar YouTube.");
  if (!res.ok) throw new Error("Video tidak ditemukan atau privat.");
  const d = await res.json();
  return { vid, title: d.title, channel: d.author_name || "", dur: 0, live: false, thumb: thumbOf(vid) };
}
const playable = (vid) => videoInfo(vid).then(() => true, () => false);

// Mencari ID live terbaru sebuah stasiun: halaman Live channel -> pencarian -> ID cadangan.
export async function resolveStation(id, exclude = []) {
  const s = stationById(id);
  if (!s) return null;
  const re = new RegExp(s.match, "i");
  const pick = (list) => list.find((v) => v.live && re.test(v.title) && !exclude.includes(v.vid));
  const asRadio = (vid) => ({ id: s.id, name: s.name, channel: s.channel, vid });
  const sources = [
    () => cached(`c:${s.channelId}`, 5 * 60e3, async () => collectVideos((await inner("browse", { browseId: s.channelId, params: LIVE_TAB })).contents)),
    () => cached(`l:${s.id}`, 5 * 60e3, async () => collectVideos(await inner("search", { query: `${s.channel} ${s.match.replace(/\.\*/g, " ")}`, params: LIVE_ONLY })).filter((v) => v.channel === s.channel)),
  ];
  for (const src of sources) {
    const hit = pick(await src().catch(() => []));
    if (hit && (await playable(hit.vid))) return asRadio(hit.vid);
  }
  return exclude.includes(s.fallback) ? null : asRadio(s.fallback);
}
