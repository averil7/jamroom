// Keterangan tiap perintah ada di lib/i18n.js (cmd.*). args "arg.*" juga diterjemahkan di sana.
// Perintah ala bot musik. Bisa diawali "/" atau "!".
export const COMMANDS = [
  { name: "play", args: "arg.q", alias: ["p"] },
  { name: "yt", args: "arg.q", alias: ["youtube"] },
  { name: "skip", alias: ["s", "next"] },
  { name: "pause" },
  { name: "resume", alias: ["unpause"] },
  { name: "lofi", args: "arg.st", alias: ["radio", "247"] },
  { name: "playlist", alias: ["radiooff"] },
  { name: "queue", alias: ["q"] },
  { name: "np", alias: ["nowplaying"] },
  { name: "loop", args: "off | track | queue", alias: ["repeat"] },
  { name: "shuffle" },
  { name: "seek", args: "1:30" },
  { name: "jump", args: "arg.n" },
  { name: "remove", args: "arg.n", alias: ["rm"] },
  { name: "move", args: "arg.move" },
  { name: "clear" },
  { name: "stop" },
  { name: "volume", args: "0-100", alias: ["vol"] },
  { name: "join" },
  { name: "leave", alias: ["dc", "disconnect"] },
  { name: "help" },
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
