"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LangSwitch, useLang } from "@/components/lang";

export default function Home() {
  const { t, tx } = useLang();
  const r = useRouter();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function create() {
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/room", { method: "POST" });
      const d = await res.json();
      if (!res.ok) return setErr({ key: d.error, p: d.p }), setBusy(false);
      try { localStorage.setItem(`jr-dj-${d.code}`, d.token); } catch {}
      r.push(`/room/${d.code}`);
    } catch { setErr("e.net"); setBusy(false); }
  }
  async function join(e) {
    e.preventDefault(); setErr("");
    const c = code.trim().toUpperCase();
    try {
      const res = await fetch(`/api/room/${c}`);
      if (!res.ok) return setErr("e.noRoom");
      r.push(`/room/${c}`);
    } catch { setErr("e.net"); }
  }
  return (
    <main className="wrap">
      <div className="homebar"><LangSwitch /></div>
      <section className="hero">
        <h1>{t("home.h1a")}<br />{t("home.h1b")}</h1>
        <p className="lead">{t("home.lead")}</p>
      </section>
      <div className="panels">
        <div className="panel">
          <h2>{t("home.new")}</h2>
          <p className="empty">{t("home.newHint")}</p>
          <button className="btn" onClick={create} disabled={busy}>{t(busy ? "home.creating" : "home.create")}</button>
        </div>
        <form className="panel" onSubmit={join}>
          <h2>{t("home.joinT")}</h2>
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase())} placeholder={t("home.ex")} aria-label={t("home.code")} />
          <button className="btn" disabled={code.length !== 6}>{t("home.join")}</button>
        </form>
      </div>
      {err && <p className="err" role="alert">{tx(err)}</p>}
      <p className="credit">{t("home.by")} <a href="https://www.instagram.com/rayhnr_" target="_blank" rel="noopener noreferrer">Rayhan (@rayhnr_)</a></p>
    </main>
  );
}
