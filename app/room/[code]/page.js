"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";

const I = {
  play: <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>,
  pause: <svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z" /></svg>,
  next: <svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6zm10-12h2v12h-2z" /></svg>,
  prev: <svg viewBox="0 0 24 24"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" /></svg>,
  shuffle: <svg viewBox="0 0 24 24"><path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04z" /></svg>,
  vol: <svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0014 7.97v8.05A4.5 4.5 0 0016.5 12z" /></svg>,
};
// Jeda pengecekan playlist (milidetik). Naikkan angkanya untuk menghemat kuota Redis.
const POLL_ACTIVE = 5000;
const POLL_HIDDEN = 30000;
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export default function Room({ params }) {
  const code = params.code.toUpperCase();
  const [room, setRoom] = useState({ queue: [], current: 0 });
  const [missing, setMissing] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const [vol, setVol] = useState(80);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState("");
  const [showTop, setShowTop] = useState(false);
  const [dragId, setDragId] = useState(null);
  const [overId, setOverId] = useState(null);
  const [adminToken, setAdminToken] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [adminErr, setAdminErr] = useState("");
  const [notice, setNotice] = useState("");
  const player = useRef(null);
  const ready = useRef(false);
  const loaded = useRef(null);
  const seeking = useRef(false);
  const listRef = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const tokenRef = useRef("");
  tokenRef.current = adminToken;
  const isAdmin = !!adminToken;
  const canControl = !room.locked || isAdmin;

  useEffect(() => { setAdminToken(localStorage.getItem(`jr-admin-${code}`) || ""); }, [code]);

  useEffect(() => { setName(localStorage.getItem("jr-name") || "Tamu" + Math.floor(Math.random() * 90 + 10)); }, []);

  const send = useCallback(async (body) => {
    const res = await fetch(`/api/room/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, admin: tokenRef.current }) });
    if (res.ok) setRoom(await res.json());
    else if (res.status === 403) {
      const d = await res.json().catch(() => null);
      if (d?.room) setRoom(d.room);
      if (tokenRef.current) { localStorage.removeItem(`jr-admin-${code}`); setAdminToken(""); }
      setNotice("Room dikunci. Hanya admin yang bisa melakukan ini.");
      setTimeout(() => setNotice(""), 3500);
    }
  }, [code]);

  async function adminLogin(e) {
    e.preventDefault(); setAdminErr("");
    const res = await fetch(`/api/room/${code}/admin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "login", password: pw }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return setAdminErr(d.error || "Gagal masuk");
    localStorage.setItem(`jr-admin-${code}`, d.token);
    setAdminToken(d.token); setAdminOpen(false); setPw("");
  }
  async function toggleLock() {
    const res = await fetch(`/api/room/${code}/admin`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: room.locked ? "unlock" : "lock", token: adminToken }) });
    if (res.ok) setRoom((await res.json()).room);
    else { localStorage.removeItem(`jr-admin-${code}`); setAdminToken(""); }
  }
  function adminLogout() { localStorage.removeItem(`jr-admin-${code}`); setAdminToken(""); }

  useEffect(() => {
    let stop = false, running = false, timer;
    const tick = async () => {
      if (running) return;
      running = true;
      try {
        const res = await fetch(`/api/room/${code}`, { cache: "no-store" });
        if (res.status === 404) { running = false; return setMissing(true); }
        if (res.ok && !stop) setRoom(await res.json());
      } catch {}
      running = false;
      if (!stop) timer = setTimeout(tick, document.hidden ? POLL_HIDDEN : POLL_ACTIVE);
    };
    const onVis = () => { if (!document.hidden) { clearTimeout(timer); tick(); } };
    document.addEventListener("visibilitychange", onVis);
    tick();
    return () => { stop = true; clearTimeout(timer); document.removeEventListener("visibilitychange", onVis); };
  }, [code]);

  useEffect(() => {
    const init = () => {
      player.current = new window.YT.Player("yt", {
        height: "200", width: "200",
        playerVars: { playsinline: 1, controls: 0, rel: 0 },
        events: {
          onReady: () => { ready.current = true; player.current.setVolume(80); sync(); },
          onStateChange: (e) => {
            setPlaying(e.data === 1 || e.data === 3);
            if (e.data === 0) send({ action: "next", from: roomRef.current.current, auto: true });
          },
        },
      });
    };
    if (window.YT?.Player) init();
    else {
      window.onYouTubeIframeAPIReady = init;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(s);
    }
  }, [send]);

  useEffect(() => {
    const t = setInterval(() => {
      if (!ready.current || seeking.current) return;
      setPos(player.current.getCurrentTime?.() || 0);
      setDur(player.current.getDuration?.() || 0);
    }, 500);
    return () => clearInterval(t);
  }, []);

  function sync() {
    if (!ready.current) return;
    const cur = roomRef.current.queue[roomRef.current.current];
    if (cur && loaded.current !== cur.id) { loaded.current = cur.id; player.current.loadVideoById(cur.vid); setPos(0); }
    if (!cur) { loaded.current = null; player.current.stopVideo(); setPlaying(false); setPos(0); setDur(0); }
  }
  useEffect(sync, [room]);

  const toggle = () => { if (!ready.current) return; playing ? player.current.pauseVideo() : player.current.playVideo(); };
  const seek = (v) => { setPos(v); player.current?.seekTo(v, true); };
  const changeVol = (v) => { setVol(v); player.current?.setVolume(v); };

  async function search(e) {
    e.preventDefault();
    if (!q.trim()) return;
    setLoading(true); setErr(""); setNote(""); setResults([]);
    const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
    const d = await res.json();
    setLoading(false);
    if (!res.ok) return setErr(d.error);
    setResults(d.results); setNote(d.note || "");
    if (!d.results.length) setErr("Tidak ada hasil.");
  }
  function add(item) {
    localStorage.setItem("jr-name", name);
    send({ action: "add", item, by: name });
    setResults([]); setQ(""); setNote("");
  }
  function move(id, to) {
    const q2 = roomRef.current.queue.slice();
    const from = q2.findIndex((x) => x.id === id);
    if (!canControl || from < 0 || to < 0 || to >= q2.length || from === to) return;
    const curId = q2[roomRef.current.current]?.id;
    const [item] = q2.splice(from, 1);
    q2.splice(to, 0, item);
    setRoom({ ...roomRef.current, queue: q2, current: curId ? q2.findIndex((x) => x.id === curId) : roomRef.current.current });
    send({ action: "move", id, to });
  }
  function copy() { navigator.clipboard?.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  if (missing) return <main className="wrap"><h1>Room tidak ada</h1><p className="lead">Room mungkin sudah kedaluwarsa.</p><Link className="btn" href="/">Kembali</Link></main>;
  const cur = room.queue[room.current];
  const pct = dur ? (pos / dur) * 100 : 0;
  const kw = filter.trim().toLowerCase();
  const shown = room.queue.map((song, idx) => ({ song, idx })).filter(({ song }) => !kw || song.title.toLowerCase().includes(kw) || (song.by || "").toLowerCase().includes(kw));
  return (
    <>
      <main className="wrap room">
        <div className="bar">
          <Link href="/" className="btn alt">Beranda</Link>
          <div className="adm">
            {room.locked && <span className="badge">Room dikunci</span>}
            {isAdmin ? (
              <>
                <button className="btn alt" onClick={toggleLock}>{room.locked ? "Buka kunci" : "Kunci room"}</button>
                <button className="ghost" onClick={adminLogout}>Keluar admin</button>
              </>
            ) : (
              <button className="btn alt" onClick={() => setAdminOpen((o) => !o)}>Admin</button>
            )}
          </div>
          <div>
            <span className="empty">{copied ? "Kode disalin" : "Kode room"} </span>
            <span className="code" onClick={copy} title="Klik untuk menyalin">{code}</span>
          </div>
        </div>

        {adminOpen && !isAdmin && (
          <form className="adminform" onSubmit={adminLogin}>
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password admin" aria-label="Password admin" autoFocus />
            <button className="btn" disabled={!pw}>Masuk</button>
            {adminErr && <span className="err" role="alert">{adminErr}</span>}
          </form>
        )}
        {notice && <p className="err" role="alert">{notice}</p>}
        <form onSubmit={search}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Namamu" aria-label="Namamu" style={{ maxWidth: 220 }} />
          <div className="search">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul lagu, link YouTube, atau link Spotify" aria-label="Cari lagu" />
            <button className="btn" disabled={loading}>{loading ? "Mencari…" : "Cari"}</button>
          </div>
        </form>
        {err && <p className="err" role="alert">{err}</p>}
        {note && <p className="empty">{note}</p>}
        {results.length > 0 && (
          <div className="panel results">
            {results.map((r) => (
              <div className="row" key={r.vid}>
                <img src={r.thumb} alt="" />
                <div className="t"><b>{r.title}</b></div>
                <button className="btn" onClick={() => add(r)}>Tambah</button>
              </div>
            ))}
          </div>
        )}

        <section className="queue">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>Antrean · {room.queue.length} lagu</h2>
          <button className="btn alt" disabled={room.queue.length < 2 || !canControl} onClick={() => send({ action: "shuffle" })}>Acak</button>
        </div>
        {room.queue.length === 0 && <p className="empty">Antrean masih kosong. Cari lagu lalu tekan Tambah.</p>}
        {room.queue.length > 0 && (
          <div className="filter">
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Cari lagu di antrean…" aria-label="Cari lagu di antrean" />
            {filter && <button className="ghost" onClick={() => setFilter("")} aria-label="Hapus pencarian">Hapus</button>}
          </div>
        )}
        {kw && <p className="empty">{shown.length} dari {room.queue.length} lagu cocok{shown.length === 0 ? ". Tidak ada lagu yang cocok." : ""}</p>}
        <div className="qlist" ref={listRef} onScroll={(e) => setShowTop(e.currentTarget.scrollTop > 400)}>
        {shown.map(({ song: s, idx: i }) => (
          <div
            className={"row" + (i === room.current ? " cur" : "") + (overId === s.id && dragId !== s.id ? " over" : "")}
            key={s.id}
            draggable={!kw && canControl}
            onDragStart={(e) => { setDragId(s.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", s.id); }}
            onDragOver={(e) => { if (dragId) { e.preventDefault(); if (overId !== s.id) setOverId(s.id); } }}
            onDrop={(e) => { e.preventDefault(); if (dragId && dragId !== s.id) move(dragId, i); setDragId(null); setOverId(null); }}
            onDragEnd={() => { setDragId(null); setOverId(null); }}
          >
            {!kw && canControl && <span className="grip" title="Seret untuk memindahkan" aria-hidden="true">⠿</span>}
            <span className="n">{i === room.current && playing ? "♪" : i + 1}</span>
            <img src={s.thumb} alt="" draggable={false} />
            <div className="t"><b>{s.title}</b><small>{i < room.current ? "Sudah diputar · " : ""}Ditambah {s.by}</small></div>
            {canControl && i !== room.current && <button className="ghost" onClick={() => send({ action: "jump", index: i })}>Putar</button>}
            {canControl && room.current < room.queue.length && i !== room.current && i !== room.current + 1 && (
              <button className="ghost" title="Putar setelah lagu ini" onClick={() => move(s.id, i < room.current ? room.current : room.current + 1)}>Berikutnya</button>
            )}
            {!kw && canControl && <button className="ghost" aria-label={`Naikkan ${s.title}`} disabled={i === 0} onClick={() => move(s.id, i - 1)}>▲</button>}
            {!kw && canControl && <button className="ghost" aria-label={`Turunkan ${s.title}`} disabled={i === room.queue.length - 1} onClick={() => move(s.id, i + 1)}>▼</button>}
            {canControl && <button className="ghost" onClick={() => send({ action: "remove", id: s.id })} aria-label={`Hapus ${s.title}`}>Hapus</button>}
          </div>
        ))}
        </div>
        </section>
      </main>

      {showTop && (
        <button className="to-top" onClick={() => listRef.current?.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Kembali ke atas" title="Kembali ke atas">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 7l-7 7 1.4 1.4L12 9.8l5.6 5.6L19 14z" /></svg>
        </button>
      )}

      <div className="yt-hidden" aria-hidden="true"><div id="yt" /></div>

      <footer className="player-bar">
        <div className="np">
          {cur ? <img src={cur.thumb} alt="" /> : <img alt="" />}
          <div style={{ minWidth: 0 }}>
            <b>{cur ? cur.title : "Belum ada lagu"}</b>
            <small className="empty">{cur ? `Ditambah ${cur.by}` : "Tambahkan lagu untuk mulai"}</small>
          </div>
        </div>
        <div className="ctrl">
          <div className="btns">
            <button className="ic" aria-label="Acak antrean" title="Acak antrean" disabled={room.queue.length < 2 || !canControl} onClick={() => send({ action: "shuffle" })}>{I.shuffle}</button>
            <button className="ic" aria-label="Sebelumnya" disabled={room.current <= 0 || !canControl} onClick={() => send({ action: "jump", index: room.current - 1 })}>{I.prev}</button>
            <button className="ic pp" aria-label={playing ? "Jeda" : "Putar"} disabled={!cur} onClick={toggle}>{playing ? I.pause : I.play}</button>
            <button className="ic" aria-label="Berikutnya" disabled={!cur || !canControl} onClick={() => send({ action: "next", from: room.current })}>{I.next}</button>
          </div>
          <div className="seek">
            <span>{fmt(pos)}</span>
            <input type="range" min="0" max={dur || 1} step="1" value={Math.min(pos, dur || 1)} style={{ "--p": pct + "%" }} aria-label="Posisi lagu" disabled={!cur}
              onPointerDown={() => (seeking.current = true)} onPointerUp={() => (seeking.current = false)}
              onChange={(e) => seek(+e.target.value)} />
            <span>{fmt(dur)}</span>
          </div>
        </div>
        <div className="vol">
          <span className="ic">{I.vol}</span>
          <input type="range" min="0" max="100" value={vol} style={{ "--p": vol + "%" }} aria-label="Volume" onChange={(e) => changeVol(+e.target.value)} />
        </div>
      </footer>
    </>
  );
}
