"use client";
import { useState } from "react";
import { STATIONS } from "@/lib/stations";

export default function Radio({ room, canControl, busy, onStation, onLink, onOff, onAuto }) {
  const [link, setLink] = useState("");
  const on = room.radio;
  return (
    <section className="radio">
      <h2>Radio 24/7</h2>
      <p className="empty">Bosan dengan playlist? Pilih siaran lofi. Antreanmu tetap tersimpan.</p>
      <ul>
        {STATIONS.map((s) => {
          const active = on?.id === s.id;
          return (
            <li key={s.id}>
              <button className={"st" + (active ? " on" : "")} aria-pressed={active} disabled={!canControl || !!busy} onClick={() => (active ? onOff() : onStation(s.id))}>
                <span className={"eq" + (active && !room.paused ? " run" : "")} aria-hidden="true"><i /><i /><i /></span>
                <span><b>{s.name}</b><small>{busy === s.id ? "Mencari siaran…" : active ? "Menyala. Klik untuk mematikan" : s.desc}</small></span>
              </button>
            </li>
          );
        })}
      </ul>
      <label className="check">
        <input type="checkbox" checked={room.autoRadio} disabled={!canControl} onChange={(e) => onAuto(e.target.checked)} />
        <span>Nyalakan lofi otomatis saat antrean habis</span>
      </label>
      <form onSubmit={(e) => { e.preventDefault(); if (link.trim()) { onLink(link.trim()); setLink(""); } }}>
        <input value={link} onChange={(e) => setLink(e.target.value)} disabled={!canControl} placeholder="Link live YouTube lain" aria-label="Link live YouTube lain" />
        <button className="btn alt" disabled={!link.trim() || !canControl}>Putar</button>
      </form>
    </section>
  );
}
