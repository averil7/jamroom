"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";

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
  const player = useRef(null);
  const ready = useRef(false);
  const loaded = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => { setName(localStorage.getItem("jr-name") || "Tamu" + Math.floor(Math.random() * 90 + 10)); }, []);

  const send = useCallback(async (body) => {
    const res = await fetch(`/api/room/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) setRoom(await res.json());
  }, [code]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch(`/api/room/${code}`, { cache: "no-store" });
        if (res.status === 404) return setMissing(true);
        if (res.ok && !stop) setRoom(await res.json());
      } catch {}
    };
    tick();
    const t = setInterval(tick, 2500);
    return () => { stop = true; clearInterval(t); };
  }, [code]);

  useEffect(() => {
    const init = () => {
      player.current = new window.YT.Player("yt", {
        playerVars: { playsinline: 1, rel: 0 },
        events: {
          onReady: () => { ready.current = true; sync(); },
          onStateChange: (e) => { if (e.data === 0) send({ action: "next", from: roomRef.current.current }); },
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

  function sync() {
    if (!ready.current) return;
    const cur = roomRef.current.queue[roomRef.current.current];
    if (cur && loaded.current !== cur.id) { loaded.current = cur.id; player.current.loadVideoById(cur.vid); }
    if (!cur) loaded.current = null;
  }
  useEffect(sync, [room]);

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

  if (missing) return <main className="wrap"><h1>Room tidak ada</h1><p className="lead">Room mungkin sudah kedaluwarsa.</p><Link className="btn" href="/">Kembali</Link></main>;
  const cur = room.queue[room.current];
  return (
    <main className="wrap">
      <div className="bar">
        <Link href="/" className="btn alt">Beranda</Link>
        <div>
          <small>Kode room — klik untuk salin</small><br />
          <span className="code" onClick={() => navigator.clipboard?.writeText(code)} title="Salin kode">{code}</span>
        </div>
      </div>
      <div className="grid">
        <section>
          <div className="player"><div id="yt" /></div>
          <div className="now">{cur ? cur.title : "Belum ada lagu. Tambahkan dari kolom di samping."}</div>
          <button className="btn" onClick={() => player.current?.playVideo()} disabled={!cur}>Putar</button>{" "}
          <button className="btn alt" onClick={() => send({ action: "next", from: room.current })} disabled={!cur}>Lewati</button>
        </section>
        <section>
          <form className="panel" onSubmit={search}>
            <h2>Tambah lagu</h2>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Namamu" aria-label="Namamu" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul lagu, link YouTube, atau link Spotify" aria-label="Cari lagu" />
            <button className="btn pink" disabled={loading}>{loading ? "Mencari…" : "Cari"}</button>
            {err && <p className="err" role="alert">{err}</p>}
            {note && <p className="empty">{note}</p>}
            {results.map((r) => (
              <div className="row" key={r.vid}>
                <img src={r.thumb} alt="" />
                <div className="t"><b>{r.title}</b></div>
                <button type="button" className="btn" onClick={() => add(r)}>Tambah</button>
              </div>
            ))}
          </form>
          <h2 style={{ marginTop: 24 }}>Antrean ({room.queue.length})</h2>
          {room.queue.length === 0 && <p className="empty">Antrean kosong.</p>}
          {room.queue.map((s, i) => (
            <div className={"row" + (i === room.current ? " cur" : "")} key={s.id}>
              <img src={s.thumb} alt="" />
              <div className="t"><b>{s.title}</b><small>{i < room.current ? "Sudah diputar · " : ""}Ditambah {s.by}</small></div>
              {i !== room.current && <button className="ghost" onClick={() => send({ action: "jump", index: i })} aria-label="Putar sekarang">Putar</button>}
              <button className="ghost" onClick={() => send({ action: "remove", id: s.id })} aria-label="Hapus">Hapus</button>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
