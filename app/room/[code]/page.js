"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { I } from "@/components/icons";
import Chat from "@/components/Chat";
import Equalizer from "@/components/Equalizer";
import Radio from "@/components/Radio";
import { usePlayer } from "@/components/usePlayer";
import { COMMANDS, parse, parseTime } from "@/lib/commands";
import { STATIONS, stationFor } from "@/lib/stations";
import { nextPlayId, predict } from "@/lib/room";
import { searchAudius } from "@/lib/audius";
import { audioUrl, fmt, nowPlaying, positionAt, waiting } from "@/lib/playback";

const ls = {
  get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} },
};
const LOOP = { off: "Loop mati", track: "Ulangi lagu", queue: "Ulangi antrean" };
const noImg = (e) => { e.currentTarget.style.visibility = "hidden"; }; // gambar gagal dimuat: kosongkan saja
// Situs lain tidak boleh membaca status login YouTube, jadi tombol login tampil selama YouTube belum berhasil memutar di browser ini.
const YT_LOGIN = "https://accounts.google.com/ServiceLogin?service=youtube&continue=" + encodeURIComponent("https://www.youtube.com/signin?action_handle_signin=true&next=%2F");
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);

export default function Room({ params }) {
  const code = use(params).code.toUpperCase();
  const [room, setRoom] = useState(null);
  const [missing, setMissing] = useState("");
  const [me, setMe] = useState("");
  const [name, setName] = useState("");
  const [token, setToken] = useState("");
  const [pin, setPin] = useState("");
  const [joined, setJoined] = useState(false);
  const [members, setMembers] = useState([]);
  const [tab, setTab] = useState("musik");
  const [q, setQ] = useState("");
  const [found, setFound] = useState(null);
  const [src, setSrc] = useState("au"); // au = Audius (audio saja), yt = YouTube
  const [swap, setSwap] = useState(null); // lagu YouTube yang sedang dicarikan versi audionya
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [local, setLocal] = useState([]);
  const [filter, setFilter] = useState("");
  const [vol, setVol] = useState(80);
  const [muted, setMuted] = useState(false);
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const [djOpen, setDjOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(0);
  const [scrub, setScrub] = useState(null);

  const host = useRef(null), offset = useRef(0), bestRtt = useRef(Infinity), pollMs = useRef(1500), idleMs = useRef(1500), others = useRef(0), noticeT = useRef(0);
  const R = useRef({}); // nilai terbaru untuk dipakai di dalam timer
  R.current = { room, name, token, me, joined };
  const clock = useCallback(() => Date.now() + offset.current, []);

  useEffect(() => {
    let id = ls.get("jr-id"); if (!id) ls.set("jr-id", (id = rid()));
    setMe(id);
    setName(ls.get("jr-name") || "Tamu" + Math.floor(Math.random() * 90 + 10));
    setToken(ls.get(`jr-dj-${code}`));
    const v = parseInt(ls.get("jr-vol"), 10); if (v >= 0 && v <= 100) setVol(v);
  }, [code]);

  const warn = useCallback((t) => { setNotice(t); clearTimeout(noticeT.current); noticeT.current = setTimeout(() => setNotice(""), 9000); }, []);
  const tell = useCallback((text) => setLocal((l) => [...l.slice(-15), { id: rid(), t: clock(), text, bot: true, local: true }]), [clock]);

  // server: state terakhir dari server. pending: jumlah aksi yang sudah tampil di layar tetapi belum dijawab server.
  const server = useRef(null), pending = useRef(0), line = useRef(Promise.resolve());
  // Terima state dari server; abaikan jawaban lama yang datang terlambat.
  const accept = useCallback((d, t0) => {
    const t1 = Date.now();
    if (d.now && t1 - t0 <= bestRtt.current + 20) { bestRtt.current = Math.min(bestRtt.current, t1 - t0); offset.current = d.now - (t0 + t1) / 2; }
    if (d.poll) pollMs.current = d.poll;
    if (d.idle) idleMs.current = d.idle;
    if (d.room && !(server.current?.v > d.room.v)) { server.current = d.room; if (!pending.current) setRoom(d.room); }
  }, []);

  const call = useCallback(async (path, body) => {
    const t0 = Date.now();
    try {
      const res = await fetch(`/api/room/${code}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json();
      accept({ room: d.room }, t0);
      return { ok: res.ok, status: res.status, ...d };
    } catch { return { ok: false, error: "Tidak bisa menghubungi server. Cek koneksimu." }; }
  }, [code, accept]);

  // Layar dan musik berubah seketika memakai aturan yang sama dengan server; jawaban server menyusul dan menjadi acuan.
  const send = useCallback((body) => {
    const { name, token, me, room } = R.current;
    const b = { ...body, by: name.trim() || "Anonim", me, nid: nextPlayId(body.playId || room?.playId, body.action) };
    const guess = room && predict(room, b, { now: clock(), by: b.by.slice(0, 20), member: me, admin: !!token, listeners: 1, station: stationFor(room, b) });
    if (guess) { R.current.room = guess; setRoom(guess); }
    pending.current++;
    const job = line.current.then(async () => {
      const d = await call("", { ...b, admin: token });
      pending.current--;
      if (!pending.current && server.current) setRoom(server.current);
      if (!d.ok) warn(d.error === "locked" ? "Room dikunci. Hanya DJ yang bisa melakukan ini." : d.error);
      return d.ok;
    });
    line.current = job; // satu per satu, supaya klik beruntun tetap berurutan
    return job;
  }, [call, warn, clock]);

  // Ambil state room secara berkala.
  useEffect(() => {
    let stop = false, timer;
    const tick = async () => {
      clearTimeout(timer);
      const t0 = Date.now();
      try {
        const res = await fetch(`/api/room/${code}?v=${server.current?.v ?? ""}`, { cache: "no-store" });
        const d = await res.json();
        if (stop) return;
        if (res.status === 404) return setMissing("Kode ini salah, atau room sudah tidak dipakai lebih dari 7 hari.");
        if (!res.ok) { if (!R.current.room) return setMissing(d.error); }
        else accept(d, t0);
      } catch {}
      if (!stop) timer = setTimeout(tick, document.hidden && !R.current.joined ? 30000 : others.current ? pollMs.current : idleMs.current);
    };
    const vis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", vis);
    tick();
    return () => { stop = true; clearTimeout(timer); document.removeEventListener("visibilitychange", vis); };
  }, [code, accept]);

  // Kabari server bahwa kita ada di sini.
  const beat = useCallback(async () => {
    const { name, me, joined } = R.current;
    if (!me) return;
    const d = await call("/presence", { me, name, on: joined });
    if (d.ok) { setMembers(d.members); others.current = d.members.filter((m) => m.id !== me).length; }
  }, [call]);
  const loadedRoom = !!room;
  useEffect(() => {
    if (!me || !loadedRoom) return;
    beat();
    const t = setInterval(beat, pollMs.current < 1500 ? 6000 : 25000);
    const bye = () => navigator.sendBeacon?.(`/api/room/${code}/presence`, new Blob([JSON.stringify({ me, leave: true })], { type: "application/json" }));
    window.addEventListener("pagehide", bye);
    return () => { clearInterval(t); window.removeEventListener("pagehide", bye); };
  }, [me, joined, loadedRoom, beat, code]);

  useEffect(() => { const t = setInterval(() => setNow(clock()), 500); return () => clearInterval(t); }, [clock]);

  // Ganti lagu YouTube ke versi audio, sedikit demi sedikit, mulai dari lagu yang sedang giliran.
  const left = room?.audioOnly ? room.queue.filter((x) => x.src !== "au" && !x.na).length : 0;
  useEffect(() => {
    if (!left) return;
    let stop = false, t;
    let last = -1;
    const go = async () => { const d = await call("", { action: "convert" }); if (!stop && d.left !== 0) t = setTimeout(go, d.ok && d.left !== last ? 1200 : 9000); last = d.left; };
    go();
    return () => { stop = true; clearTimeout(t); };
  }, [left > 0, call]); // eslint-disable-line

  const report = useCallback((action, playId) => { if (R.current.room?.playId === playId) send({ action, playId }); }, [send]);
  const { dur: realDur, blocked, unblock, refused, retry, ytOk, levels, prime } = usePlayer({ host, room, joined, clock, volume: muted ? 0 : vol, report, onFail: warn });

  // Setelah kembali dari halaman login, coba putar lagi dengan sendirinya.
  const loginAt = useRef(0);
  // Sudah login tetapi tetap ditolak = browser menahan cookie YouTube di dalam situs lain. Login ulang tidak akan membantu.
  const [loginTried, setLoginTried] = useState(false);
  const [firefox, setFirefox] = useState(false);
  useEffect(() => { setLoginTried(ls.get("jr-yt-login") === "1"); setFirefox(/Firefox\//.test(navigator.userAgent)); }, []);
  const loginYt = () => { loginAt.current = Date.now(); ls.set("jr-yt-login", "1"); setLoginTried(true); window.open(YT_LOGIN, "_blank", "noopener"); };
  useEffect(() => {
    const back = () => { if (!document.hidden && loginAt.current && Date.now() - loginAt.current > 3000) { loginAt.current = 0; if (refused) retry(); } };
    window.addEventListener("focus", back); document.addEventListener("visibilitychange", back);
    return () => { window.removeEventListener("focus", back); document.removeEventListener("visibilitychange", back); };
  }, [refused, retry]);

  if (missing) return <main className="wrap"><h1>Room tidak bisa dibuka</h1><p className="lead">{missing}</p><Link className="btn" href="/">Kembali ke beranda</Link></main>;
  if (!room) return <main className="wrap"><p className="lead">Membuka room {code}…</p></main>;

  const cur = nowPlaying(room), isDJ = !!token, canControl = !room.locked || isDJ;
  const seekingAudio = waiting(room, cur), isYt = !!cur && !audioUrl(cur) && !seekingAudio;
  const missingAudio = room.audioOnly ? room.queue.filter((x) => x.na).length : 0;
  const live = !!cur?.live, dur = live ? 0 : realDur || cur?.dur || 0;
  const pos = cur && !live ? Math.min(positionAt(room, now || room.startedAt), dur || Infinity) : 0;
  const shownPos = scrub ?? pos;
  const needLogin = !ytOk && !loginTried && !firefox;
  const listeners = members.filter((m) => m.on).length;

  const changeVol = (v) => { setVol(v); setMuted(false); ls.set("jr-vol", String(v)); };
  const join = () => setJoined(true), leave = () => setJoined(false);
  const skip = () => send({ action: "skip", playId: room.playId });

  async function find(text, from = "au") {
    try {
      if (from === "au" && !/https?:\/\//.test(text)) return { results: await searchAudius(text) }; // langsung ke Audius, tanpa lewat server
      const res = await fetch(`/api/search?src=${from}&q=${encodeURIComponent(text)}`), d = await res.json();
      return res.ok ? d : { error: d.error };
    } catch { return { error: "Pencarian gagal. Cek koneksimu." }; }
  }
  async function search(text, from = src) {
    if (!text.trim() || loading) return;
    setLoading(true); setFound(null); setSrc(from);
    setFound({ ...(await find(text.trim(), from)), q: text.trim(), src: from });
    setLoading(false);
  }
  // Cari versi audio dari sebuah lagu YouTube, tanpa embel-embel di judulnya.
  function findAudio(song) {
    const t = song.title.replace(/[([][^)\]]*[)\]]/g, " ").replace(/\b(official|music|video|lyrics?|audio|mv|hd|4k)\b/gi, " ").replace(/\s+/g, " ").trim();
    setSwap(song); setTab("musik"); setQ(t); search(t, "au");
  }
  const allowYt = (on) => { setSrc("au"); setFound(null); send({ action: "audioOnly", on: !on }); };
  async function add(items) {
    const ok = await send(swap ? { action: "swap", id: swap.id, item: items[0] } : { action: "add", items });
    if (ok) { setFound(null); setQ(""); setSwap(null); }
  }
  const station = (id) => send({ action: "radio", station: id });
  function move(id, to) {
    const list = room.queue.slice(), from = list.findIndex((x) => x.id === id);
    if (!canControl || from < 0 || to < 0 || to >= list.length || from === to) return;
    send({ action: "move", id, to });
  }
  async function copy() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1500); }
    catch { warn(`Salin manual: ${window.location.href}`); }
  }
  async function djLogin(e) {
    e.preventDefault();
    const d = await call("/admin", { action: "login", password: pw });
    if (!d.ok) return warn(d.error);
    ls.set(`jr-dj-${code}`, d.token); setToken(d.token); setPin(d.pin); setPw(""); setDjOpen(false);
  }
  const dropDJ = () => { ls.set(`jr-dj-${code}`, ""); setToken(""); setPin(""); };
  async function djCall(action) {
    const d = await call("/admin", { action, token, by: name });
    if (d.status === 403) dropDJ();
    if (!d.ok) return warn(d.error);
    if (d.pin) setPin(d.pin);
  }

  // Kotak chat: teks biasa = chat, diawali "/" atau "!" = perintah.
  async function run(input) {
    const c = parse(input);
    if (!c) return send({ action: "chat", text: input });
    const { cmd, arg } = c, n = parseInt(arg, 10), song = room.queue[n - 1];
    const need = (t) => tell(t);
    switch (cmd) {
      case "yt":
        if (room.audioOnly) return need("YouTube dimatikan supaya tidak ada video dan login. Pakai /play, atau centang \"Izinkan YouTube\" di bawah kotak pencarian.");
      // eslint-disable-next-line no-fallthrough
      case "play": {
        if (!arg) return room.paused ? send({ action: "resume" }) : need("Tulis judulnya, contoh: /play dewa 19 kangen");
        const d = await find(arg, cmd === "yt" ? "yt" : "au");
        if (d.error || !d.results.length) return tell(d.error || `"${arg}" tidak punya versi audio gratis. Coba tulis artis lalu judulnya${room.audioOnly ? "." : `, atau /yt ${arg}`}`);
        return send({ action: "add", items: d.playlist ? d.results : [d.results[0]] });
      }
      case "skip": return cur ? skip() : need("Tidak ada lagu yang sedang diputar.");
      case "seek": {
        const t = parseTime(arg);
        if (t === null) return need("Contoh: /seek 1:30");
        return live ? need("Siaran live tidak bisa digeser.") : send({ action: "seek", pos: t });
      }
      case "lofi": {
        const k = arg.toLowerCase(), s = !k ? STATIONS[0] : STATIONS.find((x) => x.id === k || x.name.toLowerCase().includes(k));
        if (/^(off|mati|stop)$/.test(k)) return send({ action: "radioOff" });
        return s ? station(s.id) : need("Stasiun: " + STATIONS.map((x) => x.id).join(", "));
      }
      case "playlist": return room.radio ? send({ action: "radioOff" }) : need("Radio sedang mati.");
      case "queue": {
        if (!room.queue.length) return need("Antrean kosong.");
        const from = Math.min(room.current, room.queue.length - 1), part = room.queue.slice(from, from + 10);
        return need(part.map((s, i) => `${from + i + 1}. ${s.title}${from + i === room.current ? "  ◄ sekarang" : ""}`).join("\n") + (room.queue.length > from + 10 ? `\n…dan ${room.queue.length - from - 10} lagu lagi` : ""));
      }
      case "np": return need(cur ? `${cur.title}\n${live ? "Siaran live" : `${fmt(pos)} / ${fmt(dur)}`}${cur.by ? `, diminta ${cur.by}` : ""}` : "Tidak ada lagu yang sedang diputar.");
      case "loop": return send({ action: "loop", mode: arg.toLowerCase() || { off: "track", track: "queue", queue: "off" }[room.loop] });
      case "jump": return song ? send({ action: "jump", index: n - 1 }) : need("Nomor lagu tidak ada di antrean.");
      case "remove": return song ? send({ action: "remove", id: song.id }) : need("Nomor lagu tidak ada di antrean.");
      case "move": {
        const [a, b] = arg.split(/\s+/).map(Number);
        return room.queue[a - 1] && room.queue[b - 1] ? move(room.queue[a - 1].id, b - 1) : need("Contoh: /move 5 2");
      }
      case "volume": return n >= 0 && n <= 100 ? (changeVol(n), need(`Volume kamu: ${n}%`)) : need("Contoh: /volume 50");
      case "join": return join();
      case "leave": return leave();
      case "help": return need(COMMANDS.map((x) => `/${x.name}${x.args ? ` <${x.args}>` : ""}: ${x.help}`).join("\n"));
      case null: return need(`Perintah "${c.typed}" tidak ada. Ketik /help untuk daftarnya.`);
      default: return send({ action: cmd }); // pause, resume, shuffle, clear, stop
    }
  }

  const kw = filter.trim().toLowerCase();
  const shown = room.queue.map((s, i) => ({ s, i })).filter(({ s }) => !kw || s.title.toLowerCase().includes(kw) || s.by?.toLowerCase().includes(kw));

  return (
    <div className={"app" + (isYt && joined && !refused ? " docked" : "")}>
      <header className="top">
        <Link href="/" className="brand">Jamroom</Link>
        <button className="code" onClick={copy} title="Klik untuk menyalin link room">{code}</button>
        <span className="empty hint">{copied ? "Link disalin" : "Klik kode untuk menyalin link"}</span>
        {room.locked && <span className="badge">Dikunci</span>}
        <div className="dj">
          {isDJ ? (
            <>
              {pin ? <span className="empty">PIN DJ <b>{pin}</b></span> : <button className="ghost" onClick={() => djCall("pin")}>Lihat PIN DJ</button>}
              <button className="btn alt" onClick={() => djCall(room.locked ? "unlock" : "lock")}>{room.locked ? "Buka kunci" : "Kunci room"}</button>
              <button className="ghost" onClick={dropDJ}>Lepas DJ</button>
            </>
          ) : djOpen ? (
            <form onSubmit={djLogin}>
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="PIN DJ" title="PIN ada di layar pembuat room, tombol Lihat PIN DJ" aria-label="PIN DJ" autoFocus />
              <button className="btn" disabled={!pw}>Masuk</button>
              <button type="button" className="ghost" onClick={() => setDjOpen(false)}>Batal</button>
            </form>
          ) : <button className="btn alt" onClick={() => setDjOpen(true)}>Jadi DJ</button>}
        </div>
      </header>

      <section className="stage">
        {/* YouTube mewajibkan pemutarnya terlihat, minimal 200x200. Letaknya di pojok; panggung utama milik equalizer. */}
        <div className={"video" + (refused ? " wide" : " dock")} hidden={!isYt || !joined}><div className="yt" ref={host} /></div>
        {!(isYt && joined && refused) && (
          <div className="viz">
            {cur?.thumb && <img key={cur.thumb} onError={noImg} src={cur.thumb} alt="" />}
            <Equalizer levels={levels} playing={joined && !!cur && !room.paused && !seekingAudio && !blocked} seed={cur?.vid || cur?.id || ""} />
          </div>
        )}
        <div className="info">
          <p className="state">{!cur ? "Tidak ada musik" : seekingAudio ? "Mencari versi audio…" : room.paused ? "Dijeda" : room.radio ? <><span className="dot" />Radio 24/7</> : "Sedang diputar"}</p>
          <h1>{cur ? cur.title : "Antrean kosong"}</h1>
          <p className="empty">
            {!cur ? "Cari lagu di bawah, atau nyalakan radio lofi." : room.radio ? `Siaran langsung ${room.radio.channel}` : <>{cur.artist && <a href={cur.link} target="_blank" rel="noopener noreferrer">{cur.artist}</a>}{cur.artist ? " · " : ""}Diminta {cur.by}</>}
          </p>
          {room.locked && !isDJ && room.votes > 0 && <p className="empty">{room.votes} suara untuk melewati lagu ini</p>}
          {!joined && <button className="btn" onClick={join}>Gabung dan dengarkan</button>}
          {joined && isYt && !refused && canControl && <button className="ghost flat" onClick={() => findAudio(cur)}>Lagu ini dari YouTube. Cari versi audio</button>}
          {joined && refused && cur && (
            <div className="help" role="alert">
              <b>{firefox || loginTried ? "Browser menahan login YouTube-mu di situs ini" : "YouTube meminta login"}</b>
              {firefox ? (
                <ol>
                  <li>Klik ikon perisai di kiri alamat situs.</li>
                  <li>Matikan Enhanced Tracking Protection (Perlindungan Pelacakan) untuk situs ini. Halaman dimuat ulang sendiri.</li>
                  <li>Klik Gabung dan dengarkan.</li>
                </ol>
              ) : loginTried ? <p>Izinkan cookie pihak ketiga untuk situs ini di pengaturan browser, lalu muat ulang halaman.</p>
                : <p>Login ke YouTube, lalu kembali ke tab ini. Lagunya dicoba lagi otomatis.</p>}
              <div>
                {!firefox && !loginTried && <button className="btn sm" onClick={loginYt}>Login YouTube</button>}
                <button className="btn alt" onClick={retry}>Coba lagi</button>
                <button className="ghost" onClick={skip}>Lewati</button>
                {(firefox || loginTried) && <button className="ghost" onClick={loginYt}>Belum login? Login YouTube</button>}
              </div>
            </div>
          )}
          {joined && blocked && !refused && !room.paused && <button className="btn" onClick={unblock}>Lanjutkan di perangkat ini</button>}
          {room.radio && canControl && <button className="btn alt" onClick={() => send({ action: "radioOff" })}>Kembali ke playlist</button>}
        </div>
      </section>

      <nav className="tabs" aria-label="Bagian room">
        {[["musik", "Musik"], ["radio", "Radio 24/7"], ["chat", "Chat"]].map(([k, v]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{v}</button>)}
      </nav>

      <aside className={"side" + (tab === "radio" ? " show" : "")}>
        <Radio room={room} canControl={canControl} onStation={station} onPeek={(st) => prime({ ...st, live: true })} onOff={() => send({ action: "radioOff" })} onAuto={(on) => send({ action: "autoRadio", on })} />
        <section className="voice">
          <h2>Mendengarkan · {listeners}</h2>
          <ul>
            {members.map((m) => <li key={m.id} className={m.on ? "" : "off"}><span className="av" aria-hidden="true">{m.name[0]?.toUpperCase()}</span><span className="nm">{m.name}{m.id === me ? " (kamu)" : ""}</span>{!m.on && <small>belum gabung</small>}</li>)}
          </ul>
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onBlur={() => { ls.set("jr-name", name.trim()); beat(); }} placeholder="Namamu" aria-label="Namamu" />
          {joined && <button className="btn alt wide" onClick={leave}>Berhenti mendengarkan</button>}
        </section>
      </aside>

      <main className={"music" + (tab === "musik" ? " show" : "")}>
        <form className="search" onSubmit={(e) => { e.preventDefault(); setSwap(null); search(q); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={src === "au" ? "Artis dan judul lagu, atau link YouTube, Spotify, Audius" : "Judul lagu atau link YouTube"} aria-label="Cari lagu" />
          <button className="btn" disabled={loading}>{loading ? "Mencari…" : "Cari"}</button>
        </form>
        <div className="srcs" role="group" aria-label="Sumber lagu">
          {!room.audioOnly && <button aria-pressed={src === "au"} onClick={() => (q.trim() ? search(q, "au") : setSrc("au"))}>Audio saja</button>}
          {!room.audioOnly && <button aria-pressed={src === "yt"} onClick={() => (q.trim() ? search(q, "yt") : setSrc("yt"))}>YouTube</button>}
          <label><input type="checkbox" checked={!room.audioOnly} disabled={!canControl} onChange={(e) => allowYt(e.target.checked)} /> Izinkan YouTube (pemutar kecil di pojok)</label>
          {!room.audioOnly && needLogin && <button onClick={loginYt}>Login YouTube</button>}
        </div>
        {found && (
          <div className="results">
            <div className="rhead">
              <span className={found.error ? "err" : "empty"}>{found.error || (swap ? `Pilih pengganti untuk "${swap.title}"` : found.note) || (found.playlist ? `${found.playlist} · ${found.results.length} lagu` : found.results.length ? `${found.results.length} hasil` : `"${found.q}" tidak punya versi audio gratis. Coba tulis artis lalu judulnya.`)}</span>
              {found.playlist && <button className="btn" onClick={() => add(found.results)}>Tambah semua</button>}
              {!found.error && !found.results.length && found.src === "au" && !swap && !room.audioOnly && <button className="btn alt" onClick={() => search(found.q, "yt")}>Cari di YouTube</button>}
              <button className="ic" onClick={() => { setFound(null); setSwap(null); }} aria-label="Tutup hasil pencarian">{I.close}</button>
            </div>
            {found.results?.map((r) => (
              <div className="row" key={r.vid}>
                <img onError={noImg} src={r.thumb || undefined} alt="" />
                <div className="t"><b title={r.title}>{r.title}</b><small>{[r.channel, r.live ? "live" : r.dur ? fmt(r.dur) : ""].filter(Boolean).join(" · ")}</small></div>
                <button className="btn sm" onClick={() => add([r])}>{swap ? "Ganti" : "Tambah"}</button>
              </div>
            ))}
          </div>
        )}
        <div className="qhead">
          <h2>Antrean · {room.queue.length} lagu</h2>
          {room.queue.length > 5 && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Saring antrean" aria-label="Saring antrean" />}
          <button className="ghost" disabled={!canControl || room.queue.length < 2} onClick={() => send({ action: "clear" })}>Kosongkan</button>
        </div>
        {room.audioOnly && left > 0 && <p className="conv">Mencari versi audio… {left} lagu lagi</p>}
        {room.audioOnly && !left && missingAudio > 0 && (
          <p className="conv">
            {missingAudio} lagu hanya ada di YouTube, jadi dilewati.
            {canControl && <button className="ghost flat" onClick={() => { allowYt(true); if (needLogin) loginYt(); }}>{needLogin ? "Login YouTube untuk memutarnya" : "Putar lewat YouTube"}</button>}
            {canControl && <button className="ghost flat" onClick={() => send({ action: "purge" })}>Hapus dari antrean</button>}
          </p>
        )}
        {!room.queue.length && <p className="empty">Belum ada lagu. Cari di atas, lalu tekan Tambah.</p>}
        {kw && !shown.length && <p className="empty">Tidak ada lagu yang cocok dengan "{filter}".</p>}
        <div className="qlist">
          {shown.map(({ s, i }) => {
            const isCur = i === room.current, drg = !kw && canControl;
            return (
              <div key={s.id} className={"row" + (isCur ? " cur" : (room.audioOnly && s.na) || i < room.current ? " past" : "") + (over === s.id && drag !== s.id ? " over" : "")} draggable={drg}
                onDragStart={(e) => { setDrag(s.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", s.id); }}
                onDragOver={(e) => { if (drag) { e.preventDefault(); if (over !== s.id) setOver(s.id); } }}
                onDrop={(e) => { e.preventDefault(); if (drag && drag !== s.id) move(drag, i); setDrag(null); setOver(null); }}
                onDragEnd={() => { setDrag(null); setOver(null); }}>
                <span className="n">{isCur && !room.radio ? "♪" : i + 1}</span>
                <img onError={noImg} src={s.thumb || undefined} alt="" draggable={false} />
                <div className="t"><b title={s.title}>{s.title}</b><small>{s.bad ? "Tidak bisa diputar · " : isCur && room.radio ? "Menunggu radio selesai · " : ""}{s.src === "au" ? (s.artist ? `${s.artist} · ` : "") : !room.audioOnly ? "YouTube · " : s.na ? "Tidak ada versi audio · " : "Mencari versi audio · "}{s.by}{s.dur ? ` · ${fmt(s.dur)}` : ""}</small></div>
                {canControl && (
                  <div className="acts">
                    {(!isCur || room.radio) && !(room.audioOnly && s.na) && <button className="ghost" onPointerEnter={() => s.src === "au" && prime(s)} onClick={() => send({ action: "jump", index: i })}>Putar</button>}
                    {s.src !== "au" && (s.na || !room.audioOnly) && <button className="ghost" title="Pilih sendiri versi audionya" onClick={() => findAudio(s)}>{s.na ? "Pilih manual" : "Ke audio"}</button>}
                    {drg && <button className="ic" aria-label={`Naikkan ${s.title}`} disabled={i === 0} onClick={() => move(s.id, i - 1)}>{I.up}</button>}
                    {drg && <button className="ic" aria-label={`Turunkan ${s.title}`} disabled={i === room.queue.length - 1} onClick={() => move(s.id, i + 1)}>{I.down}</button>}
                    <button className="ic" aria-label={`Hapus ${s.title}`} onClick={() => send({ action: "remove", id: s.id })}>{I.close}</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      <aside className={"chat" + (tab === "chat" ? " show" : "")}><Chat log={room.log} local={local} onSubmit={run} /></aside>

      {notice && <p className="toast" role="alert">{notice}</p>}

      <footer className="bar">
        <div className="btns">
          <button className="ic" aria-label="Acak antrean" title="Acak antrean" disabled={room.queue.length < 2 || !canControl} onClick={() => send({ action: "shuffle" })}>{I.shuffle}</button>
          <button className="ic" aria-label="Lagu sebelumnya" title="Lagu sebelumnya" disabled={room.current <= 0 || !!room.radio || !canControl} onClick={() => send({ action: "jump", index: room.current - 1 })}>{I.prev}</button>
          <button className="ic pp" aria-label={cur && !room.paused ? "Jeda" : "Putar"} disabled={!cur || !canControl} onClick={() => send({ action: room.paused ? "resume" : "pause" })}>{cur && !room.paused ? I.pause : I.play}</button>
          <button className="ic" aria-label={room.radio ? "Stasiun berikutnya" : canControl ? "Lagu berikutnya" : "Voting untuk melewati"} title={room.radio ? "Stasiun berikutnya" : canControl ? "Lagu berikutnya" : "Voting untuk melewati"} disabled={!cur} onClick={skip}>{I.next}</button>
          <button className={"ic loop" + (room.loop !== "off" ? " on" : "")} aria-label={LOOP[room.loop]} title={LOOP[room.loop]} disabled={!canControl} onClick={() => send({ action: "loop", mode: { off: "queue", queue: "track", track: "off" }[room.loop] })}>{I.loop}{room.loop === "track" && <sup>1</sup>}</button>
        </div>
        <div className="seek">
          {live ? <span className="livebar"><span className="dot" />LIVE</span> : (
            <>
              <span>{fmt(shownPos)}</span>
              <input type="range" min="0" max={dur || 1} step="1" value={Math.min(shownPos, dur || 1)} style={{ "--p": (dur ? (shownPos / dur) * 100 : 0) + "%" }} aria-label="Posisi lagu" disabled={!cur || !dur || !canControl}
                onChange={(e) => setScrub(+e.target.value)}
                onPointerUp={() => { if (scrub !== null) { send({ action: "seek", pos: scrub }).then(() => setScrub(null)); } }}
                onKeyUp={() => { if (scrub !== null) { send({ action: "seek", pos: scrub }).then(() => setScrub(null)); } }} />
              <span>{fmt(dur)}</span>
            </>
          )}
        </div>
        <div className="vol">
          <button className="ic" aria-label={muted ? "Bunyikan" : "Bisukan"} onClick={() => setMuted(!muted)}>{muted || vol === 0 ? I.mute : I.vol}</button>
          <input type="range" min="0" max="100" value={muted ? 0 : vol} style={{ "--p": (muted ? 0 : vol) + "%" }} aria-label="Volume di perangkatmu" onChange={(e) => changeVol(+e.target.value)} />
        </div>
      </footer>
    </div>
  );
}
