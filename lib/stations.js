// Daftar radio 24/7. ID live YouTube bisa berubah kapan saja, jadi `match` dipakai untuk
// mencari ID terbaru di halaman Live channel-nya. `fallback` hanya cadangan (dicek 29 Des 2026).
const LOFI_GIRL = { channel: "Lofi Girl", channelId: "UCSJ4gkVC6NrvII8umztf0Ow" };
export const STATIONS = [
  { id: "lofi", name: "Lofi belajar", desc: "Beat santai untuk belajar dan kerja", match: "lofi hip hop radio.*study", fallback: "rFZHOHl-L8A", ...LOFI_GIRL },
  { id: "sleep", name: "Lofi tidur", desc: "Lebih pelan, untuk istirahat", match: "lofi hip hop radio.*sleep", fallback: "JD-kMIpDfnY", ...LOFI_GIRL },
  { id: "jazz", name: "Jazz lofi", desc: "Jazz ringan ala kafe", match: "jazz lofi radio", fallback: "E2vONfzoyRI", ...LOFI_GIRL },
  { id: "hujan", name: "Lofi hujan", desc: "Mellow, cocok saat hujan", match: "sad lofi radio", fallback: "CwPCy1GLS38", ...LOFI_GIRL },
  { id: "asia", name: "Lofi Asia", desc: "Lofi bernuansa Asia", match: "asian lofi radio", fallback: "1Tl2FtV06qo", ...LOFI_GIRL },
  { id: "house", name: "Lofi house", desc: "Tempo sedikit lebih cepat", match: "lofi house radio", fallback: "3PFJ9SETS4M", ...LOFI_GIRL },
  { id: "piano", name: "Piano tenang", desc: "Piano untuk fokus", match: "piano radio", fallback: "N0snMcR6aaA", ...LOFI_GIRL },
  { id: "ambient", name: "Synth ambient", desc: "Ambient luar angkasa", match: "synth ambient radio", fallback: "GSfT7H87zq4", ...LOFI_GIRL },
];
export const stationById = (id) => STATIONS.find((s) => s.id === id);
export const nextStation = (id) => STATIONS[(STATIONS.findIndex((s) => s.id === id) + 1) % STATIONS.length];
