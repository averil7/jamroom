"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { I } from "@/components/icons";
import Chat from "@/components/Chat";
import Equalizer from "@/components/Equalizer";
import Radio from "@/components/Radio";
import { LangSwitch, useLang } from "@/components/lang";
import { usePlayer } from "@/components/usePlayer";
import { COMMANDS, parse, parseTime } from "@/lib/commands";
import { STATIONS, findStation, stationFor } from "@/lib/stations";
import { nextPlayId, predict } from "@/lib/room";
import { searchAudius } from "@/lib/audius";
import { audioUrl, fmt, nowPlaying, positionAt, waiting } from "@/lib/playback";

const ls = {
  get: (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } },
  set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} },
};
const noImg = (e) => { e.currentTarget.style.visibility = "hidden"; }; // gambar gagal dimuat: kosongkan saja
// Situs lain tidak boleh membaca status login YouTube, jadi tombol login tampil selama YouTube belum berhasil memutar di browser ini.
const YT_LOGIN = "https://accounts.google.com/ServiceLogin?service=youtube&continue=" + encodeURIComponent("https://www.youtube.com/signin?action_handle_signin=true&next=%2F");
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);

export default function Room({ params }) {
  const code = use(params).code.toUpperCase();
  const { t, tx } = useLang();
  const [room, setRoom] = useState(null);
  const [missing, setMissing] = useState("");
  const [me, setMe] = useState("");
  const [name, setName] = useState("");
  const [token, setToken] = useState("");
  const [pin, setPin] = useState("");
  const [joined, setJoined] = useState(false);
  const [members, setMembers] = useState([]);
  const [tab, setTab] = useState("music");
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
    setName(ls.get("jr-name") || "Guest" + Math.floor(Math.random() * 90 + 10));
    setToken(ls.get(`jr-dj-${code}`));
    const v = parseInt(ls.get("jr-vol"), 10); if (v >= 0 && v <= 100) setVol(v);
  }, [code]);

  // e: kode pesan atau { key, p }. Diterjemahkan saat ditampilkan.
  const warn = useCallback((e) => { setNotice(e); clearTimeout(noticeT.current); noticeT.current = setTimeout(() => setNotice(""), 9000); }, []);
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
    } catch { return { ok: false, error: "e.net" }; }
  }, [code, accept]);

  // Layar dan musik berubah seketika memakai aturan yang sama dengan server; jawaban server menyusul dan menjadi acuan.
  const send = useCallback((body) => {
    const { name, token, me, room } = R.current;
    const b = { ...body, by: name.trim() || "Guest", me, nid: nextPlayId(body.playId || room?.playId, body.action) };
    const guess = room && predict(room, b, { now: clock(), by: b.by.slice(0, 20), member: me, admin: !!token, listeners: 1, station: stationFor(room, b) });
    if (guess) { R.current.room = guess; setRoom(guess); }
    pending.current++;
    const job = line.current.then(async () => {
      const d = await call("", { ...b, admin: token });
      pending.current--;
      if (!pending.current && server.current) setRoom(server.current);
      if (!d.ok) warn({ key: d.error, p: d.p });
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
        if (res.status === 404) return setMissing("room.gone");
        if (!res.ok) { if (!R.current.room) return setMissing({ key: d.error, p: d.p }); }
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

  if (missing) return <main className="wrap"><div className="homebar"><LangSwitch /></div><h1>{t("room.bad")}</h1><p className="lead">{tx(missing)}</p><Link className="btn" href="/">{t("room.back")}</Link></main>;
  if (!room) return <main className="wrap"><p className="lead">{t("room.opening", { code })}</p></main>;

  const cur = nowPlaying(room), isDJ = !!token, canControl = !room.locked || isDJ;
  const seekingAudio = waiting(room, cur), isYt = !!cur && !audioUrl(cur) && !seekingAudio;
  const missingAudio = room.audioOnly ? room.queue.filter((x) => x.na).length : 0;
  const live = !!cur?.live, dur = live ? 0 : realDur || cur?.dur || 0;
  const pos = cur && !live ? Math.min(positionAt(room, now || room.startedAt), dur || Infinity) : 0;
  const title = room.radio ? t(`st.${room.radio.id}`) : cur?.title;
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
      return res.ok ? d : { error: { key: d.error, p: d.p } };
    } catch (e) { return { error: e.key ? { key: e.key, p: e.p } : "e.find" }; }
  }
  async function search(text, from = src) {
    if (!text.trim() || loading) return;
    setLoading(true); setFound(null); setSrc(from);
    setFound({ ...(await find(text.trim(), from)), q: text.trim(), src: from });
    setLoading(false);
  }
  // Cari versi audio dari sebuah lagu YouTube, tanpa embel-embel di judulnya.
  function findAudio(song) {
    const title = song.title.replace(/[([][^)\]]*[)\]]/g, " ").replace(/\b(official|music|video|lyrics?|audio|mv|hd|4k)\b/gi, " ").replace(/\s+/g, " ").trim();
    setSwap(song); setTab("music"); setQ(title); search(title, "au");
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
    catch { warn({ key: "top.copyManual", p: { url: window.location.href } }); }
  }
  async function djLogin(e) {
    e.preventDefault();
    const d = await call("/admin", { action: "login", password: pw });
    if (!d.ok) return warn({ key: d.error, p: d.p });
    ls.set(`jr-dj-${code}`, d.token); setToken(d.token); setPin(d.pin); setPw(""); setDjOpen(false);
  }
  const dropDJ = () => { ls.set(`jr-dj-${code}`, ""); setToken(""); setPin(""); };
  async function djCall(action) {
    const d = await call("/admin", { action, token, by: name });
    if (d.status === 403) dropDJ();
    if (!d.ok) return warn({ key: d.error, p: d.p });
    if (d.pin) setPin(d.pin);
  }

  // Kotak chat: teks biasa = chat, diawali "/" atau "!" = perintah.
  async function run(input) {
    const c = parse(input);
    if (!c) return send({ action: "chat", text: input });
    const { cmd, arg } = c, n = parseInt(arg, 10), song = room.queue[n - 1];
    const need = (key, p) => tell(t(key, p));
    switch (cmd) {
      case "yt":
        if (room.audioOnly) return need("say.ytOff");
      // eslint-disable-next-line no-fallthrough
      case "play": {
        if (!arg) return room.paused ? send({ action: "resume" }) : need("say.playEx");
        const d = await find(arg, cmd === "yt" ? "yt" : "au");
        if (d.error) return tell(tx(d.error));
        if (!d.results.length) return need(room.audioOnly ? "say.noAudio" : "say.noAudioYt", { q: arg });
        return send({ action: "add", items: d.playlist ? d.results : [d.results[0]] });
      }
      case "skip": return cur ? skip() : need("say.nothing");
      case "seek": {
        const sec = parseTime(arg);
        if (sec === null) return need("say.seekEx");
        return live ? need("say.noSeek") : send({ action: "seek", pos: sec });
      }
      case "lofi": {
        const k = arg.toLowerCase(), s = k ? findStation(k) : STATIONS[0];
        if (/^(off|mati|stop)$/.test(k)) return send({ action: "radioOff" });
        return s ? station(s.id) : need("say.stations", { list: STATIONS.map((x) => x.alias?.[0] || x.id).join(", ") });
      }
      case "playlist": return room.radio ? send({ action: "radioOff" }) : need("say.radioOff");
      case "queue": {
        if (!room.queue.length) return need("say.qEmpty");
        const from = Math.min(room.current, room.queue.length - 1), part = room.queue.slice(from, from + 10), more = room.queue.length - from - 10;
        return tell(part.map((s, i) => `${from + i + 1}. ${s.title}${from + i === room.current ? `  ◄ ${t("say.now")}` : ""}`).join("\n") + (more > 0 ? `\n${t("say.more", { n: more })}` : ""));
      }
      case "np": return cur ? tell(`${title}\n${live ? t("say.live") : `${fmt(pos)} / ${fmt(dur)}`}${cur.by ? `, ${t("say.by", { by: cur.by })}` : ""}`) : need("say.nothing");
      case "loop": return send({ action: "loop", mode: arg.toLowerCase() || { off: "track", track: "queue", queue: "off" }[room.loop] });
      case "jump": return song ? send({ action: "jump", index: n - 1 }) : need("say.noNum");
      case "remove": return song ? send({ action: "remove", id: song.id }) : need("say.noNum");
      case "move": {
        const [a, b] = arg.split(/\s+/).map(Number);
        return room.queue[a - 1] && room.queue[b - 1] ? move(room.queue[a - 1].id, b - 1) : need("say.moveEx");
      }
      case "volume": return n >= 0 && n <= 100 ? (changeVol(n), need("say.vol", { n })) : need("say.volEx");
      case "join": return join();
      case "leave": return leave();
      case "help": return tell(COMMANDS.map((x) => `/${x.name}${x.args ? ` <${t(x.args)}>` : ""}: ${t(`cmd.${x.name}`)}`).join("\n"));
      case null: return need("say.unknown", { c: c.typed });
      default: return send({ action: cmd }); // pause, resume, shuffle, clear, stop
    }
  }

  const nextLabel = t(room.radio ? "bar.nextSt" : canControl ? "bar.next" : "bar.vote");
  const kw = filter.trim().toLowerCase();
  const shown = room.queue.map((s, i) => ({ s, i })).filter(({ s }) => !kw || s.title.toLowerCase().includes(kw) || s.by?.toLowerCase().includes(kw));

  return (
    <div className={"app" + (isYt && joined && !refused ? " docked" : "")}>
      <header className="top">
        <Link href="/" className="brand">Jamroom</Link>
        <button className="code" onClick={copy} title={t("top.copy")}>{code}</button>
        <span className="empty hint">{t(copied ? "top.copied" : "top.copyHint")}</span>
        {room.locked && <span className="badge">{t("top.locked")}</span>}
        <div className="dj">
          <LangSwitch />
          {isDJ ? (
            <>
              {pin ? <span className="empty">{t("top.pin")} <b>{pin}</b></span> : <button className="ghost" onClick={() => djCall("pin")}>{t("top.showPin")}</button>}
              <button className="btn alt" onClick={() => djCall(room.locked ? "unlock" : "lock")}>{t(room.locked ? "top.unlock" : "top.lock")}</button>
              <button className="ghost" onClick={dropDJ}>{t("top.dropDJ")}</button>
            </>
          ) : djOpen ? (
            <form onSubmit={djLogin}>
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder={t("top.pin")} title={t("top.pinWhere")} aria-label={t("top.pin")} autoFocus />
              <button className="btn" disabled={!pw}>{t("login")}</button>
              <button type="button" className="ghost" onClick={() => setDjOpen(false)}>{t("cancel")}</button>
            </form>
          ) : <button className="btn alt" onClick={() => setDjOpen(true)}>{t("top.beDJ")}</button>}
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
          <p className="state">{!cur ? t("now.none") : seekingAudio ? t("now.seeking") : room.paused ? t("now.paused") : room.radio ? <><span className="dot" />{t("tab.radio")}</> : t("now.playing")}</p>
          <h1>{cur ? title : t("now.empty")}</h1>
          <p className="empty">
            {!cur ? t("now.hint") : room.radio ? t("now.live", { ch: room.radio.channel }) : <>{cur.artist && <a href={cur.link} target="_blank" rel="noopener noreferrer">{cur.artist}</a>}{cur.artist ? " · " : ""}{t("now.by", { by: cur.by })}</>}
          </p>
          {room.locked && !isDJ && room.votes > 0 && <p className="empty">{t("now.votes", { n: room.votes })}</p>}
          {!joined && <button className="btn" onClick={join}>{t("now.join")}</button>}
          {joined && isYt && !refused && canControl && <button className="ghost flat" onClick={() => findAudio(cur)}>{t("now.fromYt")}</button>}
          {joined && refused && cur && (
            <div className="help" role="alert">
              <b>{t(firefox || loginTried ? "yt.held" : "yt.ask")}</b>
              {firefox ? (
                <ol>
                  <li>{t("yt.ff1")}</li>
                  <li>{t("yt.ff2")}</li>
                  <li>{t("yt.ff3")}</li>
                </ol>
              ) : loginTried ? <p>{t("yt.cookies")}</p>
                : <p>{t("yt.do")}</p>}
              <div>
                {!firefox && !loginTried && <button className="btn sm" onClick={loginYt}>{t("yt.login")}</button>}
                <button className="btn alt" onClick={retry}>{t("retry")}</button>
                <button className="ghost" onClick={skip}>{t("skip")}</button>
                {(firefox || loginTried) && <button className="ghost" onClick={loginYt}>{t("yt.notYet")}</button>}
              </div>
            </div>
          )}
          {joined && blocked && !refused && !room.paused && <button className="btn" onClick={unblock}>{t("now.unblock")}</button>}
          {room.radio && canControl && <button className="btn alt" onClick={() => send({ action: "radioOff" })}>{t("now.back")}</button>}
        </div>
      </section>

      <nav className="tabs" aria-label={t("tab.label")}>
        {["music", "radio", "chat"].map((k) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t(`tab.${k}`)}</button>)}
      </nav>

      <aside className={"side" + (tab === "radio" ? " show" : "")}>
        <Radio room={room} canControl={canControl} onStation={station} onPeek={(st) => prime({ ...st, live: true })} onOff={() => send({ action: "radioOff" })} onAuto={(on) => send({ action: "autoRadio", on })} />
        <section className="voice">
          <h2>{t("voice.title", { n: listeners })}</h2>
          <ul>
            {members.map((m) => <li key={m.id} className={m.on ? "" : "off"}><span className="av" aria-hidden="true">{m.name[0]?.toUpperCase()}</span><span className="nm">{m.name}{m.id === me ? ` (${t("voice.you")})` : ""}</span>{!m.on && <small>{t("voice.idle")}</small>}</li>)}
          </ul>
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onBlur={() => { ls.set("jr-name", name.trim()); beat(); }} placeholder={t("voice.name")} aria-label={t("voice.name")} />
          {joined && <button className="btn alt wide" onClick={leave}>{t("voice.leave")}</button>}
        </section>
      </aside>

      <main className={"music" + (tab === "music" ? " show" : "")}>
        <form className="search" onSubmit={(e) => { e.preventDefault(); setSwap(null); search(q); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(src === "au" ? "find.ph" : "find.phYt")} aria-label={t("find.label")} />
          <button className="btn" disabled={loading}>{t(loading ? "find.busy" : "find.go")}</button>
        </form>
        <div className="srcs" role="group" aria-label={t("find.src")}>
          {!room.audioOnly && <button aria-pressed={src === "au"} onClick={() => (q.trim() ? search(q, "au") : setSrc("au"))}>{t("find.audio")}</button>}
          {!room.audioOnly && <button aria-pressed={src === "yt"} onClick={() => (q.trim() ? search(q, "yt") : setSrc("yt"))}>YouTube</button>}
          <label><input type="checkbox" checked={!room.audioOnly} disabled={!canControl} onChange={(e) => allowYt(e.target.checked)} /> {t("find.allow")}</label>
          {!room.audioOnly && needLogin && <button onClick={loginYt}>{t("yt.login")}</button>}
        </div>
        {found && (
          <div className="results">
            <div className="rhead">
              <span className={found.error ? "err" : "empty"}>{tx(found.error) || (swap ? t("find.pick", { title: swap.title }) : tx(found.note)) || (found.playlist ? t("find.list", { name: found.playlist, n: found.results.length }) : found.results.length ? t("find.count", { n: found.results.length }) : t(found.src === "yt" ? "e.ytNone" : "find.none", { q: found.q }))}</span>
              {found.playlist && <button className="btn" onClick={() => add(found.results)}>{t("find.all")}</button>}
              {!found.error && !found.results.length && found.src === "au" && !swap && !room.audioOnly && <button className="btn alt" onClick={() => search(found.q, "yt")}>{t("find.yt")}</button>}
              <button className="ic" onClick={() => { setFound(null); setSwap(null); }} aria-label={t("find.close")}>{I.close}</button>
            </div>
            {found.results?.map((r) => (
              <div className="row" key={r.vid}>
                <img onError={noImg} src={r.thumb || undefined} alt="" />
                <div className="t"><b title={r.title}>{r.title}</b><small>{[r.channel, r.live ? "live" : r.dur ? fmt(r.dur) : ""].filter(Boolean).join(" · ")}</small></div>
                <button className="btn sm" onClick={() => add([r])}>{t(swap ? "find.swap" : "find.add")}</button>
              </div>
            ))}
          </div>
        )}
        <div className="qhead">
          <h2>{t("q.title", { n: room.queue.length })}</h2>
          {room.queue.length > 5 && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("q.filter")} aria-label={t("q.filter")} />}
          <button className="ghost" disabled={!canControl || room.queue.length < 2} onClick={() => send({ action: "clear" })}>{t("q.clear")}</button>
        </div>
        {room.audioOnly && left > 0 && <p className="conv">{t("q.seeking", { n: left })}</p>}
        {room.audioOnly && !left && missingAudio > 0 && (
          <p className="conv">
            {t("q.onlyYt", { n: missingAudio })}
            {canControl && <button className="ghost flat" onClick={() => { allowYt(true); if (needLogin) loginYt(); }}>{t(needLogin ? "q.loginPlay" : "q.playYt")}</button>}
            {canControl && <button className="ghost flat" onClick={() => send({ action: "purge" })}>{t("q.purge")}</button>}
          </p>
        )}
        {!room.queue.length && <p className="empty">{t("q.empty")}</p>}
        {kw && !shown.length && <p className="empty">{t("q.noMatch", { q: filter })}</p>}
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
                <div className="t"><b title={s.title}>{s.title}</b><small>{[s.bad ? t("row.bad") : isCur && room.radio ? t("row.wait") : "", s.src === "au" ? s.artist : !room.audioOnly ? "YouTube" : t(s.na ? "row.na" : "row.seek"), s.by, s.dur ? fmt(s.dur) : ""].filter(Boolean).join(" · ")}</small></div>
                {canControl && (
                  <div className="acts">
                    {(!isCur || room.radio) && !(room.audioOnly && s.na) && <button className="ghost" onPointerEnter={() => s.src === "au" && prime(s)} onClick={() => send({ action: "jump", index: i })}>{t("row.play")}</button>}
                    {s.src !== "au" && (s.na || !room.audioOnly) && <button className="ghost" title={t("row.pickHint")} onClick={() => findAudio(s)}>{t(s.na ? "row.pick" : "row.toAudio")}</button>}
                    {drg && <button className="ic" aria-label={t("row.up", { title: s.title })} disabled={i === 0} onClick={() => move(s.id, i - 1)}>{I.up}</button>}
                    {drg && <button className="ic" aria-label={t("row.down", { title: s.title })} disabled={i === room.queue.length - 1} onClick={() => move(s.id, i + 1)}>{I.down}</button>}
                    <button className="ic" aria-label={t("row.del", { title: s.title })} onClick={() => send({ action: "remove", id: s.id })}>{I.close}</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      <aside className={"chat" + (tab === "chat" ? " show" : "")}><Chat log={room.log} local={local} onSubmit={run} /></aside>

      {notice && <p className="toast" role="alert">{tx(notice)}</p>}

      <footer className="bar">
        <div className="btns">
          <button className="ic" aria-label={t("bar.shuffle")} title={t("bar.shuffle")} disabled={room.queue.length < 2 || !canControl} onClick={() => send({ action: "shuffle" })}>{I.shuffle}</button>
          <button className="ic" aria-label={t("bar.prev")} title={t("bar.prev")} disabled={room.current <= 0 || !!room.radio || !canControl} onClick={() => send({ action: "jump", index: room.current - 1 })}>{I.prev}</button>
          <button className="ic pp" aria-label={t(cur && !room.paused ? "bar.pause" : "bar.play")} disabled={!cur || !canControl} onClick={() => send({ action: room.paused ? "resume" : "pause" })}>{cur && !room.paused ? I.pause : I.play}</button>
          <button className="ic" aria-label={nextLabel} title={nextLabel} disabled={!cur} onClick={skip}>{I.next}</button>
          <button className={"ic loop" + (room.loop !== "off" ? " on" : "")} aria-label={t(`loop.${room.loop}`)} title={t(`loop.${room.loop}`)} disabled={!canControl} onClick={() => send({ action: "loop", mode: { off: "queue", queue: "track", track: "off" }[room.loop] })}>{I.loop}{room.loop === "track" && <sup>1</sup>}</button>
        </div>
        <div className="seek">
          {live ? <span className="livebar"><span className="dot" />LIVE</span> : (
            <>
              <span>{fmt(shownPos)}</span>
              <input type="range" min="0" max={dur || 1} step="1" value={Math.min(shownPos, dur || 1)} style={{ "--p": (dur ? (shownPos / dur) * 100 : 0) + "%" }} aria-label={t("bar.pos")} disabled={!cur || !dur || !canControl}
                onChange={(e) => setScrub(+e.target.value)}
                onPointerUp={() => { if (scrub !== null) { send({ action: "seek", pos: scrub }).then(() => setScrub(null)); } }}
                onKeyUp={() => { if (scrub !== null) { send({ action: "seek", pos: scrub }).then(() => setScrub(null)); } }} />
              <span>{fmt(dur)}</span>
            </>
          )}
        </div>
        <div className="vol">
          <button className="ic" aria-label={t(muted ? "bar.unmute" : "bar.mute")} onClick={() => setMuted(!muted)}>{muted || vol === 0 ? I.mute : I.vol}</button>
          <input type="range" min="0" max="100" value={muted ? 0 : vol} style={{ "--p": (muted ? 0 : vol) + "%" }} aria-label={t("bar.vol")} onChange={(e) => changeVol(+e.target.value)} />
        </div>
      </footer>
    </div>
  );
}
