"use client";
import { useLang } from "@/components/lang";
import { STATIONS } from "@/lib/stations";

export default function Radio({ room, canControl, onStation, onPeek, onOff, onAuto }) {
  const { t } = useLang(), on = room.radio;
  return (
    <section className="radio">
      <h2>{t("tab.radio")}</h2>
      <p className="empty">{t("radio.hint")}</p>
      <ul>
        {STATIONS.map((s) => {
          const active = on?.id === s.id;
          return (
            <li key={s.id}>
              <button className={"st" + (active ? " on" : "")} aria-pressed={active} disabled={!canControl} onPointerEnter={() => canControl && !active && onPeek(s)} onClick={() => (active ? onOff() : onStation(s.id))}>
                <span className={"eq" + (active && !room.paused ? " run" : "")} aria-hidden="true"><i /><i /><i /></span>
                <span><b>{t(`st.${s.id}`)}</b><small>{t(active ? "radio.on" : `std.${s.id}`)}</small></span>
              </button>
            </li>
          );
        })}
      </ul>
      <label className="check">
        <input type="checkbox" checked={room.autoRadio} disabled={!canControl} onChange={(e) => onAuto(e.target.checked)} />
        <span>{t("radio.auto")}</span>
      </label>
    </section>
  );
}
