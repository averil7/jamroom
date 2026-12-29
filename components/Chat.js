"use client";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/lang";
import { COMMANDS } from "@/lib/commands";

const clockOf = (ms, lang) => new Date(ms).toLocaleTimeString(lang === "id" ? "id-ID" : "en-GB", { hour: "2-digit", minute: "2-digit" });

export default function Chat({ log, local, onSubmit }) {
  const { lang, t } = useLang();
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
    const msg = text.trim();
    if (!msg) return;
    atEnd.current = true; setText(""); setSel(0); onSubmit(msg);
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
      <h2>{t("chat.title")}</h2>
      <div className="log" ref={box} role="log" aria-live="polite" onScroll={(e) => { const b = e.currentTarget; atEnd.current = b.scrollHeight - b.scrollTop - b.clientHeight < 40; }}>
        {items.length === 0 && <p className="empty">{t("chat.a")} <b>/play</b> {t("chat.b")} <b>/lofi</b> {t("chat.c")}</p>}
        {items.map((x) => (
          <div className={"msg" + (x.bot ? " bot" : "") + (x.local ? " local" : "")} key={x.id}>
            <div className="who"><b>{x.bot ? "Jamroom" : x.by}</b>{x.bot && <span className="tag">bot</span>}<time>{clockOf(x.t, lang)}</time></div>
            <div className="txt">{x.k ? t(x.k, x.p) : x.text}</div>
            {x.local && <small>{t("chat.only")}</small>}
          </div>
        ))}
      </div>
      <form className="say" onSubmit={submit}>
        {hints.length > 0 && (
          <ul className="hints" role="listbox" aria-label={t("chat.opts")}>
            {hints.map((c, i) => (
              <li key={c.name} role="option" aria-selected={i === sel} className={i === sel ? "on" : ""} onMouseEnter={() => setSel(i)} onMouseDown={(e) => { e.preventDefault(); choose(c); }}>
                <b>/{c.name}</b> {c.args && <i>{t(c.args)}</i>}<span>{t(`cmd.${c.name}`)}</span>
              </li>
            ))}
          </ul>
        )}
        <input ref={input} value={text} maxLength={300} onChange={(e) => { setText(e.target.value); setSel(0); }} onKeyDown={key} placeholder={t("chat.ph")} aria-label={t("chat.label")} autoComplete="off" />
      </form>
    </>
  );
}
