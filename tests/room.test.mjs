import { test } from "node:test";
import assert from "node:assert/strict";
import { predict, nextPlayId, applyAudio, toConvert, apply, newRoom, wakeUp, publicRoom, normalize } from "../lib/room.js";
import { positionAt, nowPlaying, audioUrl, fmt } from "../lib/playback.js";
import { parse, parseTime, COMMANDS } from "../lib/commands.js";
import { parseTitle, bestMatch } from "../lib/match.js";
import { STATIONS } from "../lib/stations.js";
import { collectVideos, seconds } from "../lib/youtube.js";

const vid = (n) => `video${String(n).padStart(6, "0")}`;
const lofi = { id: "lofi", name: "Lofi", channel: "x", url: "https://contoh.id/lofi" };
function setup(n = 3) {
  const room = newRoom(1000);
  let now = 1000;
  const act = (action, extra = {}, ctx = {}) => apply(room, { action, ...extra }, { now, by: "A", member: "aaaaaa", admin: false, listeners: 1, station: null, ...ctx });
  if (n) act("add", { items: Array.from({ length: n }, (_, i) => ({ vid: vid(i), title: "L" + i, dur: 100 })) });
  return { room, act, at: (t) => (now = t) };
}

test("antrean maju, dan laporan ganda dari banyak browser diabaikan", () => {
  const { room, act } = setup();
  const id = room.playId;
  act("ended", { playId: id }); act("ended", { playId: id });
  assert.equal(room.current, 1);
});
test("posisi bersama: jeda, lanjut, seek", () => {
  const { room, act, at } = setup();
  at(11000); assert.equal(positionAt(room, 11000), 10);
  act("pause"); at(50000); assert.equal(positionAt(room, 50000), 10);
  act("resume"); assert.equal(positionAt(room, 52000), 12);
  act("seek", { pos: 60 }); assert.equal(positionAt(room, 51000), 61);
});
test("loop lagu, loop antrean, dan lagu rusak tidak membuat putaran tanpa akhir", () => {
  const { room, act } = setup(2);
  act("loop", { mode: "track" }); act("ended", { playId: room.playId }); assert.equal(room.current, 0);
  act("loop", { mode: "queue" }); act("skip"); act("skip"); assert.equal(room.current, 0);
  act("error", { playId: room.playId }); act("error", { playId: room.playId });
  assert.equal(nowPlaying(room), null);
});
test("gagal di satu perangkat tidak melompati lagu orang lain", () => {
  const { room, act } = setup();
  act("error", { playId: room.playId }, { listeners: 3 }); act("error", { playId: room.playId }, { listeners: 3 });
  assert.equal(room.current, 0);
  act("error", { playId: room.playId }, { listeners: 3, member: "bbbbbb" }); assert.equal(room.current, 1);
});
test("perangkat yang ditolak YouTube tidak menghabiskan antrean atau memutar stasiun tanpa henti", () => {
  const { room, act } = setup(20);
  for (let i = 0; i < 10 && !room.paused; i++) act("error", { playId: room.playId });
  assert.ok(room.paused); assert.equal(room.current, 2);
  const b = setup(0); b.act("radio", {}, { station: lofi });
  let n = 0; while (b.room.radio && n < 20) { n++; b.act("error", { playId: b.room.playId }, { station: { ...lofi, id: "s" + n } }); }
  assert.equal(n, 3);
});
test("radio menyimpan posisi playlist dan mengembalikannya", () => {
  const { room, act, at } = setup();
  at(31000); act("radio", {}, { station: lofi });
  assert.equal(audioUrl(nowPlaying(room)), lofi.url); assert.ok(nowPlaying(room).live);
  at(900000); act("radioOff");
  assert.equal(nowPlaying(room).title, "L0"); assert.equal(positionAt(room, 900000), 30);
});
test("lofi otomatis saat antrean habis; lagu baru langsung mengambil alih", () => {
  const { room, act } = setup(1);
  act("autoRadio", { on: true }); act("ended", { playId: room.playId }, { station: lofi });
  assert.ok(room.radio.auto);
  act("add", { item: { vid: vid(9), title: "Baru" } });
  assert.equal(room.radio, null); assert.equal(nowPlaying(room).title, "Baru");
});
test("room dikunci: aksi ditolak, skip lewat voting, DJ tetap bebas", () => {
  const { room, act } = setup(); room.locked = true;
  for (const a of ["pause", "clear", "radio", "stop", "jump"]) assert.equal(act(a, { index: 1 }).error, "locked");
  act("skip", {}, { listeners: 3 }); act("skip", {}, { listeners: 3 }); assert.equal(room.current, 0);
  act("skip", {}, { listeners: 3, member: "bbbbbb" }); assert.equal(room.current, 1);
  assert.deepEqual(act("skip", {}, { admin: true }), {}); assert.equal(room.current, 2);
});
test("hapus dan pindah lagu menjaga lagu yang sedang diputar", () => {
  const { room, act } = setup(4);
  act("jump", { index: 2 }); const id = room.queue[2].id;
  act("remove", { id: room.queue[0].id }); assert.equal(room.queue[room.current].id, id);
  act("move", { id: room.queue[2].id, to: 0 }); assert.equal(room.queue[room.current].id, id);
  act("remove", { id }); assert.equal(room.current, room.queue.length);
});
test("waktu tanpa pendengar tidak dihitung", () => {
  const { room } = setup();
  assert.equal(wakeUp(room, 21000, 30000), false);
  assert.ok(wakeUp(room, 21000, 1021000)); assert.equal(positionAt(room, 1021000), 20);
});
test("rahasia tidak bocor, input aneh ditolak, room lama tetap terbuka", () => {
  const { room, act } = setup();
  const pub = JSON.stringify(publicRoom(room));
  assert.ok(!pub.includes(room.secret) && !("pin" in publicRoom(room)));
  assert.ok(act("add", { item: { vid: "x\"><script>", title: "x" } }).error);
  assert.ok(act("tidakada").error);
  assert.equal(normalize({ queue: [], current: 0 }).loop, "off");
});
test("perintah dan waktu", () => {
  assert.deepEqual(parse("!p dewa 19"), { cmd: "play", typed: "p", arg: "dewa 19" });
  assert.equal(parse("halo semua"), null); assert.equal(parse("/ngawur").cmd, null);
  assert.equal(parseTime("1:30"), 90); assert.equal(parseTime("1:02:03"), 3723); assert.equal(parseTime("abc"), null);
  assert.equal(fmt(3723), "1:02:03"); assert.equal(new Set(COMMANDS.flatMap((c) => [c.name, ...(c.alias || [])])).size, COMMANDS.flatMap((c) => [c.name, ...(c.alias || [])]).length);
});
test("lagu audio, ganti sumber, dan pembaruan room lama", () => {
  const { room, act } = setup(2);
  assert.equal(audioUrl(nowPlaying(room)), null);
  const id = room.queue[0].id, au = { src: "au", vid: "0KJm4aM", title: "Hindia", channel: "HINDIA", dur: 134, link: "https://audius.co/x" };
  act("swap", { id, item: au });
  assert.match(audioUrl(nowPlaying(room)), /audius\.co\/v1\/tracks\/0KJm4aM\/stream/); assert.equal(room.queue[0].id, id); assert.equal(room.queue[0].artist, "HINDIA");
  assert.ok(act("add", { item: { src: "au", vid: "../x" } }).error);
  const old = normalize({ queue: [{ id: "a", vid: vid(1), bad: true }], current: 0, radio: { id: "lofi", vid: "rFZHOHl-L8A" } });
  assert.equal(old.radio, null); assert.equal(old.queue[0].bad, undefined);
});
test("antrean YouTube otomatis menjadi audio, yang tidak ada dilewati", () => {
  const { room, act } = setup(3); const [a, b, c] = room.queue.map((x) => x.id), ctx = { now: 5000, station: lofi };
  const au = (vid) => ({ src: "au", vid, title: vid, dur: 200 });
  assert.equal(toConvert(room, 9).length, 3);
  applyAudio(room, { [a]: null }, ctx); assert.equal(room.current, 1);
  applyAudio(room, { [b]: au("abc12"), [c]: null }, ctx);
  assert.equal(nowPlaying(room).vid, "abc12"); assert.equal(positionAt(room, 5000), 0); assert.equal(toConvert(room, 9).length, 0);
  assert.ok(act("jump", { index: 2 }).error);
  act("autoRadio", { on: true }); act("ended", { playId: room.playId }, { station: lofi }); assert.ok(room.radio);
  act("purge"); assert.deepEqual(room.queue.map((x) => x.id), [b]);
  act("audioOnly", { on: false }); assert.equal(toConvert(room, 9).length, 0);
});
// Contoh nyata dari hasil pencarian Audius, 29 Desember 2026.
test("pencocokan judul menolak remix, cover, dan lagu lain", () => {
  const m = (yt, title, channel, dur = 200, ch = "") => !!bestMatch(parseTitle(yt, ch), [{ title, channel, dur }]);
  assert.ok(m("Tenxi, Suisei & Jemsii - mejikuhibiniu (Official Music Video)", "mejikuhibiniu - Tenxi/Suisei/Jemsii", "Arif Project"));
  assert.ok(m("Celine Dion - My Heart Will Go On (Lyrics)", "Titanic • My Heart Will Go On • Celine Dion", "Delo9211"));
  assert.ok(m("Kepada Noor - Panji Sakti | Lirik Lagu", "Kepada Noor - Panji Sakti", "Arif Project"));
  assert.ok(m("ovg! - Virginity Syndrome", "Virginity Syndrome", "ovg!"));
  assert.ok(m("Slipping Through My Fingers", "Slipping Through My Fingers - ABBA", "x", 240, "ABBA"));
  assert.ok(!m("Chappell Roan - Good Luck, Babe! (Official Lyric Video)", "Chappell Roan - Good Luck, Babe! (PVRPLE. Recolor)", "PVRPLE."));
  assert.ok(!m("Alexander Rybak- Fairytale (Live Performance)", "fairytale - alexander rybak (slowed + reverb)", "x"));
  assert.ok(!m("Paramore: Misery Business [OFFICIAL VIDEO]", "Misery Business vs Pressure (Ben Snow vs Paramore)", "Rainier"));
  assert.ok(!m("ABBA - Gimme! Gimme! Gimme!", "ABBA - Gimme by miguel estrella", "Miguel Estrella | DJ & Producer"));
  assert.ok(!m("VOIS SUR TON CHEMIN (WHISNU SANTIKA EDIT)", "Vois sur ton chemin", "Mystic Hang", 115, "Whisnu Santika"));
  assert.ok(!m("ABBA - Gimme! Gimme! Gimme! (A Man After Midnight)", "Abba feat.DMX - Gimme Gimme Gimme", "disco"));
  assert.ok(!m("Wham! - Last Christmas (Lyrics)", "Wham! - Last Christmas (Partajin Version)", "Partajin"));
  assert.ok(m("Queen – Bohemian Rhapsody (Official Video Remastered)", "Queen - Bohemian Rhapsody (with lyrics)", "x"));
  assert.ok(!m("Gunslinger", "Gunslinger", "Epitome Music")); assert.ok(!m("Wham! - Last Christmas (Lyrics)", "Last Christmas (WHAM!/George Michael)", "Iration"));
});
test("semua stasiun memakai audio https dan bukan YouTube", () => {
  assert.equal(new Set(STATIONS.map((s) => s.id)).size, STATIONS.length);
  for (const s of STATIONS) { assert.match(s.url, /^https:\/\//); assert.doesNotMatch(s.url, /youtu/); }
});
// Bentuk data disalin dari jawaban asli YouTube, 29 Desember 2026.
test("membaca dua bentuk data YouTube", () => {
  const badge = (text) => ({ thumbnailViewModel: { overlays: [{ thumbnailBottomOverlayViewModel: { badges: [{ thumbnailBadgeViewModel: { text } }] } }] } });
  const lock = (contentId, title, text) => ({ lockupViewModel: { contentId, contentType: "LOCKUP_CONTENT_TYPE_VIDEO", contentImage: badge(text), metadata: { lockupMetadataViewModel: { title: { content: title }, metadata: { contentMetadataViewModel: { metadataRows: [{ metadataParts: [{ text: { content: "Lofi Girl" } }] }] } } } } } });
  const list = collectVideos({ a: [
    { videoRenderer: { videoId: "tQkEG30xYxA", title: { runs: [{ text: "Dewa 19 - Kangen" }] }, ownerText: { runs: [{ text: "Fafa" }] }, lengthText: { simpleText: "4:55" } } },
    { videoRenderer: { videoId: "rFZHOHl-L8A", title: { runs: [{ text: "lofi" }] }, badges: [{ metadataBadgeRenderer: { label: "LIVE" } }] } },
    lock("inmtIsvuLQ0", "cozy winter", "1:05:48"), lock("4t4AQ15yj1M", "christmas", "LIVE"),
    { lockupViewModel: { contentId: "PLxxxxxxxxx", contentType: "LOCKUP_CONTENT_TYPE_PLAYLIST" } },
  ] });
  assert.deepEqual(list.map((v) => [v.vid, v.dur, v.live]), [["tQkEG30xYxA", 295, false], ["rFZHOHl-L8A", 0, true], ["inmtIsvuLQ0", 3948, false], ["4t4AQ15yj1M", 0, true]]);
  assert.equal(seconds("LIVE"), 0);
});

test("tebakan browser sama persis dengan hasil server", () => {
  const { room } = setup(4); room.autoRadio = true;
  const steps = [{ action: "skip" }, { action: "jump", index: 3 }, { action: "ended" }, { action: "radioOff" }, { action: "pause" }, { action: "resume" }, { action: "radio" }, { action: "loop", mode: "queue" }, { action: "stop" }];
  for (const x of steps) {
    const b = { ...x, playId: room.playId, nid: nextPlayId(room.playId, x.action) }, ctx = { now: 9000, by: "A", member: "aaaaaa", admin: false, listeners: 1, station: lofi };
    const guess = predict(publicRoom(room), b, ctx);
    apply(room, b, ctx);
    const real = publicRoom(room), strip = ({ log, touched, ...r }) => r;
    assert.deepEqual(strip(guess), strip(real), x.action);
  }
  assert.equal(nextPlayId("abc", "ended"), nextPlayId("abc", "ended")); assert.notEqual(nextPlayId("abc", "jump"), nextPlayId("abc", "jump"));
  room.locked = true; assert.equal(predict(publicRoom(room), { action: "stop" }, { now: 1, admin: false }), null);
});

test("terjemahan: kedua bahasa punya kunci dan parameter yang sama, dan semua kunci yang dipakai ada", async () => {
  const { MSG, translate } = await import("../lib/i18n.js");
  const { COMMANDS } = await import("../lib/commands.js");
  const { STATIONS } = await import("../lib/stations.js");
  const { readFileSync, readdirSync, statSync } = await import("node:fs");
  assert.deepEqual(Object.keys(MSG.id).sort(), Object.keys(MSG.en).sort());
  const params = (v) => [...new Set([...String(v).matchAll(/\{(\w+)\}|p\.(\w+)/g)].map((m) => m[1] || m[2]))].sort();
  for (const k in MSG.en) if (typeof MSG.en[k] === "string" && typeof MSG.id[k] === "string") assert.deepEqual(params(MSG.id[k]), params(MSG.en[k]), k);
  for (const c of COMMANDS) { assert.ok(MSG.en[`cmd.${c.name}`], c.name); if (c.args?.startsWith("arg.")) assert.ok(MSG.en[c.args], c.args); }
  for (const s of STATIONS) assert.ok(MSG.en[`st.${s.id}`] && MSG.en[`std.${s.id}`], s.id);
  const files = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : [`${d}/${f}`]));
  const code = ["app", "components", "lib"].flatMap((d) => files(d)).filter((f) => f.endsWith(".js") && !f.endsWith("i18n.js")).map((f) => readFileSync(f, "utf8")).join("\n");
  const used = [...code.matchAll(/"((?:home|top|room|now|yt|tab|radio|voice|find|q|row|bar|loop|chat|arg|say|l|e|note|meta)\.[A-Za-z0-9.]+)"/g)].map((m) => m[1]).filter((k) => !/\.(js|css|png)$/.test(k));
  assert.ok(used.length > 150);
  for (const k of used) assert.ok(MSG.en[k], k);
  const literal = new Set(used), dynamic = /^(cmd|st|std|loop|l\.loop|tab|arg)\./;
  assert.deepEqual(Object.keys(MSG.en).filter((k) => k.includes(".") && !literal.has(k) && !dynamic.test(k)), []);
  assert.equal(translate("en", "l.radio", { by: "Al", st: "klasik" }), "Al turned on Classic Lofi. The queue is saved and can be resumed.");
  assert.equal(translate("id", "l.addMany", { by: "Al", n: 3 }), "Al menambahkan 3 lagu ke antrean.");
  assert.equal(translate("en", "l.addMany", { by: "Al", n: 1 }), "Al added 1 song to the queue.");
  assert.equal(translate("en", "Teks lama"), "Teks lama");
});
