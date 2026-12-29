"use client";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { DEFAULT_LANG, LANGS, translate } from "@/lib/i18n";

let current = null;
const listeners = new Set();
const read = () => {
  if (current) return current;
  try { const v = localStorage.getItem("jr-lang"); if (v in LANGS) return (current = v); } catch {}
  return (current = DEFAULT_LANG);
};
const setLang = (l) => { current = l; try { localStorage.setItem("jr-lang", l); } catch {} listeners.forEach((f) => f()); };
const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };

export function useLang() {
  const lang = useSyncExternalStore(subscribe, read, () => DEFAULT_LANG);
  const t = useCallback((key, p) => translate(lang, key, p), [lang]);
  // Untuk kesalahan: { key, p } dari server atau pustaka, atau teks biasa.
  const tx = useCallback((e) => (!e ? "" : typeof e === "string" ? translate(lang, e) : translate(lang, e.key, e.p)), [lang]);
  return { lang, t, tx };
}

// Judul tab dan atribut bahasa halaman ikut pilihan bahasa.
export function LangMeta() {
  const { lang, t } = useLang();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <title>{t("meta.title")}</title>;
}

export function LangSwitch() {
  const { lang, t } = useLang();
  return (
    <div className="lang" role="group" aria-label={t("lang")}>
      {Object.entries(LANGS).map(([k, name]) => <button key={k} type="button" lang={k} title={name} aria-label={name} aria-pressed={lang === k} onClick={() => setLang(k)}>{k.toUpperCase()}</button>)}
    </div>
  );
}
