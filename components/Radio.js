"use client";
import { STATIONS } from "@/lib/stations";

export default function Radio({ room, canControl, onStation, onPeek, onOff, onAuto }) {
  const on = room.radio;
  return (
    <section className="radio">
      <h2>Radio 24/7</h2>
      <p className="empty">Bosan dengan playlist? Pilih siaran, audio saja. Antreanmu tetap tersimpan.</p>
      <ul>
        {STATIONS.map((s) => {
          const active = on?.id === s.id;
          return (
            <li key={s.id}>
              <button className={"st" + (active ? " on" : "")} aria-pressed={active} disabled={!canControl} onPointerEnter={() => canControl && !active && onPeek(s)} onClick={() => (active ? onOff() : onStation(s.id))}>
                <span className={"eq" + (active && !room.paused ? " run" : "")} aria-hidden="true"><i /><i /><i /></span>
                <span><b>{s.name}</b><small>{active ? "Menyala. Klik untuk mematikan" : s.desc}</small></span>
              </button>
            </li>
          );
        })}
      </ul>
      <label className="check">
        <input type="checkbox" checked={room.autoRadio} disabled={!canControl} onChange={(e) => onAuto(e.target.checked)} />
        <span>Nyalakan lofi otomatis saat antrean habis</span>
      </label>
    </section>
  );
}
