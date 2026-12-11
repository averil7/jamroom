import { NextResponse } from "next/server";
const YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/;
const thumb = (v) => `https://i.ytimg.com/vi/${v}/mqdefault.jpg`;
async function ytSearch(q, n = 6) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY belum diisi");
  const u = new URL("https://www.googleapis.com/youtube/v3/search");
  u.search = new URLSearchParams({ part: "snippet", type: "video", videoEmbeddable: "true", maxResults: String(n), q, key });
  const res = await fetch(u);
  const d = await res.json();
  if (!res.ok) throw new Error(d.error?.message || "Pencarian YouTube gagal");
  return d.items.map((i) => ({ vid: i.id.videoId, title: decode(i.snippet.title), thumb: i.snippet.thumbnails?.medium?.url || thumb(i.id.videoId) }));
}
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
export async function GET(req) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json({ results: [] });
  try {
    const yt = q.match(YT_ID);
    if (yt) {
      const o = await fetch(`https://www.youtube.com/oembed?url=https://youtu.be/${yt[1]}&format=json`);
      const d = o.ok ? await o.json() : {};
      return NextResponse.json({ results: [{ vid: yt[1], title: d.title || "Video YouTube", thumb: thumb(yt[1]) }] });
    }
    if (/open\.spotify\.com/.test(q)) {
      const o = await fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(q.split("?")[0])}`);
      if (!o.ok) throw new Error("Link Spotify tidak valid");
      const d = await o.json();
      return NextResponse.json({ results: await ytSearch(d.title + " audio", 5), note: `Dari Spotify: "${d.title}". Pilih versi YouTube-nya.` });
    }
    return NextResponse.json({ results: await ytSearch(q) });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
