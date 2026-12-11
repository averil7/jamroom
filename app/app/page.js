"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Home() {
  const r = useRouter();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function create() {
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/room", { method: "POST" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      r.push(`/room/${d.code}`);
    } catch (e) { setErr(e.message || "Gagal membuat room"); setBusy(false); }
  }
  async function join(e) {
    e.preventDefault(); setErr("");
    const c = code.trim().toUpperCase();
    const res = await fetch(`/api/room/${c}`);
    if (!res.ok) return setErr("Room tidak ditemukan. Cek lagi kodenya.");
    r.push(`/room/${c}`);
  }
  return (
    <main className="wrap">
      <section className="hero">
        <h1>Satu room,<br />satu playlist.</h1>
        <p className="lead">Buat room, bagikan kode 6 karakter, dan biarkan semua orang menambahkan lagu dari YouTube atau Spotify.</p>
      </section>
      <div className="panels">
        <div className="panel">
          <h2>Buat room baru</h2>
          <p className="empty">Kamu akan mendapat kode untuk dibagikan.</p>
          <button className="btn" onClick={create} disabled={busy}>{busy ? "Membuat…" : "Buat room"}</button>
        </div>
        <form className="panel" onSubmit={join}>
          <h2>Gabung dengan kode</h2>
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase())} placeholder="Contoh: K7M2QX" aria-label="Kode room" />
          <button className="btn" disabled={code.length !== 6}>Gabung room</button>
        </form>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <p className="credit">Dibuat oleh <a href="https://www.instagram.com/rayhnr_" target="_blank" rel="noopener noreferrer">Rayhan (@rayhnr_)</a></p>
    </main>
  );
}
