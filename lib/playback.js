// Dipakai server dan browser. Posisi lagu dihitung dari jam server, jadi semua orang mendengar bagian yang sama.
export const positionAt = (room, now) => (room.paused ? room.pausedPos : Math.max(0, (now - room.startedAt) / 1000));
export function nowPlaying(room) {
  if (room.radio) return { ...room.radio, title: room.radio.title || room.radio.name, thumb: `https://i.ytimg.com/vi/${room.radio.vid}/mqdefault.jpg`, live: !room.radio.custom || !!room.radio.live, isRadio: true };
  return room.queue[room.current] || null;
}
export const fmt = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, d = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${d}` : `${m}:${d}`;
};
