import { searchVideos, videoInfo, playlistVideos } from "@/lib/youtube";
import { route, json } from "@/lib/http";
export const dynamic = "force-dynamic";
const YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:\S*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/;
const YT_LIST = /youtube\.com\/playlist\?(?:\S*&)?list=([\w-]{10,60})/;

export const GET = route(async (req) => {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 300);
  if (!q) return json({ results: [] });
  const list = q.match(YT_LIST);
  if (list) {
    const p = await playlistVideos(list[1]);
    return json({ results: p.list, playlist: p.title });
  }
  const yt = q.match(YT_ID);
  if (yt) return json({ results: [await videoInfo(yt[1])] });
  if (/open\.spotify\.com/.test(q)) {
    if (!/\/track\//.test(q)) return json({ error: "Dari Spotify, hanya link satu lagu yang didukung (bukan album atau playlist)." }, 400);
    const o = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(q.split("?")[0])}`, { signal: AbortSignal.timeout(8000) });
    if (!o.ok) return json({ error: "Link Spotify tidak valid" }, 400);
    const { title } = await o.json();
    return json({ results: await searchVideos(`${title} audio`, 5), note: `Dari Spotify: "${title}". Pilih versi YouTube-nya.` });
  }
  return json({ results: await searchVideos(q) });
});
