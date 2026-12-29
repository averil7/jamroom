// Radio 24/7: siaran audio langsung dari stasiun radio internet. Tanpa video, tanpa login, tanpa API key.
// Semua alamat dicek berbunyi pada 29 Des 2026. Kalau satu stasiun mati, aplikasi pindah ke stasiun berikutnya.
export const STATIONS = [
  { id: "lofi", name: "Lofi Beats", desc: "Beat santai untuk belajar dan kerja", channel: "laut.fm", url: "https://lofi-beats.stream.laut.fm/lofi-beats" },
  { id: "chillhop", name: "Chillhop", desc: "Chillhop instrumental", channel: "I Love Music", url: "https://streams.ilovemusic.de/iloveradio17.mp3" },
  { id: "hunter", name: "Lofi Hunter", desc: "Lofi campuran dari Brasil", channel: "Hunter.FM", url: "https://live.hunter.fm/lofi_high" },
  { id: "hotmix", name: "Lofi Hotmix", desc: "Lofi hip hop", channel: "Hotmix Radio", url: "https://streaming.hotmixradio.com/hotmix-lofi-en-mp3" },
  { id: "klasik", name: "Lofi klasik", desc: "Lofi hip hop instrumental", channel: "laut.fm", url: "https://stream.laut.fm/lofi" },
  { id: "jazzhop", name: "Jazzhop", desc: "Beat jazz dan nu-jazz", channel: "SaFJEM Beats", url: "https://myradio24.org/beats" },
  { id: "jazz", name: "Kafe jazz", desc: "Smooth jazz dan lounge", channel: "Cafe Roma Lounge", url: "https://cafe-roma-lounge.stream.laut.fm/cafe-roma-lounge" },
  { id: "tidur", name: "Suara alam", desc: "Untuk tidur dan istirahat", channel: "Nature Radio Sleep", url: "https://az1.mediacp.eu/listen/natureradiosleep/radio.mp3" },
  { id: "vapor", name: "Vaporwave", desc: "Retro dan city pop", channel: "Nightwave Plaza", url: "https://radio.plaza.one/mp3" },
];
const slim = (s) => (s ? { id: s.id, name: s.name, channel: s.channel, url: s.url } : null);
// Stasiun yang akan dipakai bila aksi ini menyalakan atau memindahkan radio.
export function stationFor(room, b) {
  if (b.action === "radio") return slim(stationById(b.station));
  if (room.radio && ["skip", "ended", "error"].includes(b.action)) return slim(nextStation(room.radio.id));
  return slim(STATIONS[0]); // radio otomatis saat antrean habis
}
export const stationById = (id) => STATIONS.find((s) => s.id === id);
export const nextStation = (id) => STATIONS[(STATIONS.findIndex((s) => s.id === id) + 1) % STATIONS.length];
