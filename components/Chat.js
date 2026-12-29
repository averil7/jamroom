"use client";
import { useEffect, useRef, useState } from "react";
import { COMMANDS } from "@/lib/commands";

const jam = (t) => new Date(t).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

export default function Chat({ log, local, onSubmit }) {
  const [text, setText] = useState("");
  const [sel, setSel] = useState(0);
  const box = useRef(null), input = useRef(null), atEnd = useRef(true);
  const items = [...log, ...local].sort((a, b) => a.t - b.t);
  const m = text.match(/^[/!]([a-z0-9]*)$/i);
  const hints = m ? COMMANDS.filter((c) => c.name.startsWith(m[1].toLowerCase()) || c.alias?.some((a) => a === m[1].toLowerCase())) : [];
  const last = items.at(-1)?.id;
  useEffect(() => { if (atEnd.current && box.current) box.current.scrollTop = box.current.scrollHeight; }, [last]);

  const choose = (c) => { setText(`/${c.name}${c.args ? " " : ""}`); setSel(0); input.current?.focus(); };
  function submit(e) {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    atEnd.current = true; setText(""); setSel(0); onSubmit(t);
  }
  function key(e) {
    if (!hints.length) return;
    const c = hints[Math.min(sel, hints.length - 1)], exact = text.slice(1).toLowerCase() === c.name;
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((sel + 1) % hints.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((sel - 1 + hints.length) % hints.length); }
    else if (e.key === "Tab" || (e.key === "Enter" && !exact)) { e.preventDefault(); choose(c); }
    else if (e.key === "Escape") setText("");
  }
  return (
    <>
      <h2>Chat dan perintah</h2>
      <div className="log" ref={box} role="log" aria-live="polite" onScroll={(e) => { const b = e.currentTarget; atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 40; }}>
        {items.length === 0 && <p className="empty">Ketik <b>/play</b> judul lagu, atau <b>/lofi</b> untuk radio 24/7. Pesan biasa terkirim sebagai chat.</p>}
        {items.map((x) => (
          <div className={"msg" + (x.bot ? " bot" : "") + (x.local ? " local" : "")} key={x.id}>
            <div className="who"><b>{x.bot ? "Jamroom" : x.by}</b>{x.bot && <span className="tag">bot</span>}<time>{jam(x.t)}</time></div>
            <div className="txt">{x.text}</div>
            {x.local && <small>Hanya kamu yang melihat ini</small>}
          </div>
        ))}
      </div>
      <form className="say" onSubmit={submit}>
        {hints.length > 0 && (
          <ul className="hints" role="listbox" aria-label="Pilihan perintah">
            {hints.map((c, i) => (
              <li key={c.name} role="option" aria-selected={i === sel} className={i === sel ? "on" : ""} onMouseEnter={() => setSel(i)} onMouseDown={(e) => { e.preventDefault(); choose(c); }}>
                <b>/{c.name}</b> {c.args && <i>{c.args}</i>}<span>{c.help}</span>
              </li>
            ))}
          </ul>
        )}
        <input ref={input} value={text} maxLength={300} onChange={(e) => { setText(e.target.value); setSel(0); }} onKeyDown={key} placeholder="Tulis pesan atau /perintah" aria-label="Tulis pesan atau perintah" autoComplete="off" />
      </form>
    </>
  );
}
