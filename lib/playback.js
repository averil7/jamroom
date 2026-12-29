// Dipakai server dan browser. Posisi lagu dihitung dari jam server, jadi semua orang mendengar bagian yang sama.
export const positionAt = (room, now) => (room.paused ? room.pausedPos : Math.max(0, (now - room.startedAt) / 1000));
export function nowPlaying(room) {
  if (room.radio) return { ...room.radio, title: room.radio.name, live: true, isRadio: true };
  return room.queue[room.current] || null;
}
// Alamat audio langsung, atau null kalau lagunya hanya bisa lewat pemutar video YouTube.
export const audioUrl = (cur) => cur?.url || (cur?.src === "au" ? `https://api.audius.co/v1/tracks/${cur.vid}/stream?app_name=jamroom` : null);
// Lagu YouTube yang masih dicarikan versi audionya.
export const waiting = (room, cur) => !!cur && !!room.audioOnly && !audioUrl(cur);
export const fmt = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, d = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${d}` : `${m}:${d}`;
};
