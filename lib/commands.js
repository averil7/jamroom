// Perintah ala bot musik. Bisa diawali "/" atau "!".
export const COMMANDS = [
  { name: "play", args: "judul atau link", help: "Cari lagu lalu masukkan ke antrean", alias: ["p"] },
  { name: "yt", args: "judul atau link", help: "Cari di YouTube (video tampil, bisa minta login)", alias: ["youtube"] },
  { name: "skip", help: "Lewati lagu ini (voting jika room dikunci)", alias: ["s", "next"] },
  { name: "pause", help: "Jeda untuk semua orang" },
  { name: "resume", help: "Lanjutkan musik", alias: ["unpause"] },
  { name: "lofi", args: "nama stasiun", help: "Nyalakan radio 24/7", alias: ["radio", "247"] },
  { name: "playlist", help: "Matikan radio, kembali ke antrean", alias: ["radiooff"] },
  { name: "queue", help: "Lihat antrean", alias: ["q"] },
  { name: "np", help: "Lagu yang sedang diputar", alias: ["nowplaying"] },
  { name: "loop", args: "off | track | queue", help: "Ulangi lagu atau antrean", alias: ["repeat"] },
  { name: "shuffle", help: "Acak antrean" },
  { name: "seek", args: "1:30", help: "Lompat ke waktu tertentu" },
  { name: "jump", args: "nomor", help: "Putar lagu nomor tertentu" },
  { name: "remove", args: "nomor", help: "Hapus lagu dari antrean", alias: ["rm"] },
  { name: "move", args: "dari ke", help: "Pindahkan urutan lagu" },
  { name: "clear", help: "Kosongkan antrean, lagu ini tetap jalan" },
  { name: "stop", help: "Hentikan musik dan hapus semua antrean" },
  { name: "volume", args: "0-100", help: "Volume di perangkatmu saja", alias: ["vol"] },
  { name: "join", help: "Mulai mendengarkan" },
  { name: "leave", help: "Berhenti mendengarkan", alias: ["dc", "disconnect"] },
  { name: "help", help: "Daftar semua perintah" },
];
export function parse(input) {
  const m = input.trim().match(/^[/!]([a-z0-9]+)(?:\s+([\s\S]*))?$/i);
  if (!m) return null;
  const n = m[1].toLowerCase(), c = COMMANDS.find((x) => x.name === n || x.alias?.includes(n));
  return { cmd: c?.name || null, typed: n, arg: (m[2] || "").trim() };
}
export function parseTime(s) {
  if (!/^\d+(:\d{1,2}){0,2}$/.test(s)) return null;
  return s.split(":").reduce((a, n) => a * 60 + Number(n), 0);
}
