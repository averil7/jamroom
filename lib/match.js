// Mencocokkan judul video YouTube dengan lagu di Audius. Sengaja ketat: lebih baik tidak ketemu
// daripada diam-diam mengganti lagu dengan remix atau cover.
const NOISE = /\b(official|music|musik|video|vidio|lyrics?|lirik|lagu|audio|mv|m v|hd|hq|4k|upgrade|remaster(ed)?|visuali[sz]er|full song|clip|klip|original|resmi|new|version|with)\b/g;
const VARIANT = ["remix", "cover", "karaoke", "slowed", "sped", "nightcore", "instrumental", "live", "mashup", "edit", "flip", "bootleg", "reverb", "dj", "parody", "parodi", "screwed", "chopped", "lofi", "lo", "acoustic", "akustik", "koplo", "bounce", "mix", "vip", "refix", "rework", "8d", "piano", "guitar", "type", "beat", "snippet", "demo", "preview", "drill", "house", "techno", "dnb", "jersey", "phonk", "hardstyle", "redo", "recolor", "loop", "mixtape", "medley", "tribute", "challenge", "vs"];
const plain = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’`]/g, "");
export const norm = (s) => plain(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (s) => norm(s).replace(NOISE, " ").split(/\s+/).filter(Boolean);
const noFeat = (s) => s.replace(/[([]?\b(ft|feat|featuring)\b\.?[^)\]|-]*[)\]]?/gi, " ");
const noBrackets = (s) => s.replace(/[([【][^)\]】]*[)\]】]/g, " ");
const lead = (s) => s.split(/\s*(?:,|&|\s[x×]\s)\s*/i)[0]; // artis pertama saja, sisanya sering ditulis berbeda

/** a dan b: kata-kata di kedua sisi "Artis - Judul" (urutannya kadang terbalik, jadi keduanya wajib cocok). */
export function parseTitle(title, channel = "") {
  const t = noFeat(noBrackets(title)).split(/\||\/\//)[0].replace(/\s+/g, " ").trim();
  const m = t.match(/^(.+?)(?:\s[-–—~]+\s?|\s?[-–—]\s|:\s)(.+)$/);
  const left = m ? m[1] : channel.replace(/\s*-\s*topic$|vevo$/i, "").replace(/\b(official|channel|tv)\b/gi, "");
  const right = m ? m[2] : t;
  const a = words(lead(left)), b = words(right);
  const full = words(left);
  return { a, b, version: /version/i.test(title), known: new Set(words(`${title} ${channel}`)), queries: [[...full, ...b].join(" "), [...b, ...a].join(" ")] };
}
function same(p, item) {
  const own = words(item.title), title = words(noFeat(item.title)), have = new Set([...title, ...words(item.channel || "")]);
  if (!p.a.length || !p.b.length || ![...p.a, ...p.b].every((w) => have.has(w))) return false;
  if (!p.b.some((w) => title.includes(w))) return false;
  if (VARIANT.some((v) => own.includes(v) !== p.known.has(v))) return false; // remix hanya cocok dengan remix, cover dengan cover
  const guest = norm(item.title).match(/\b(?:ft|feat|featuring)\b (.+)$/); // "ABBA feat. DMX" bukan lagu ABBA yang asli
  if (guest && !p.known.has(words(guest[1])[0])) return false;
  if (/\b(?!official|original|album|full)\p{L}+ version\b/u.test(norm(item.title)) && !p.version) return false;
  if (item.dur && (item.dur < 90 || item.dur > 720)) return false;
  return title.filter((w) => !p.known.has(w)).length <= 1;
}
export const bestMatch = (p, list) => list.find((x) => same(p, x)) || null;
