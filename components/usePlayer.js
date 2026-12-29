"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { audioUrl, nowPlaying, positionAt, upNext, waiting } from "@/lib/playback";

const ENDED = 0, PLAYING = 1, PAUSED = 2, BUFFERING = 3;

let api;
const loadApi = () => (api ??= new Promise((ok, fail) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  s.onerror = () => { api = null; fail(new Error("Pemutar YouTube gagal dimuat. Cek koneksi atau pemblokir iklan.")); };
  document.head.appendChild(s);
}));

// Dua mesin pemutar dengan antarmuka yang sama: <audio> untuk radio dan Audius, iframe resmi untuk YouTube.
// Elemen "rich" dilewatkan ke Web Audio supaya equalizer bisa membaca frekuensinya. Itu hanya boleh jika server
// audionya mengizinkan (CORS); kalau tidak, lagu diputar lewat elemen biasa tanpa data equalizer.
function audioEngine(on) {
  const plain = new Audio(), noCors = new Set();
  let rich = [], ctx = null, an = null, gain = null, bins = null;
  // iOS menghentikan Web Audio saat layar terkunci, jadi di sana tetap memakai elemen biasa.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  try {
    if (!ios && window.AudioContext) {
      ctx = new AudioContext(); an = ctx.createAnalyser(); gain = ctx.createGain();
      an.fftSize = 2048; an.smoothingTimeConstant = 0.72; bins = new Uint8Array(an.frequencyBinCount);
      an.connect(gain).connect(ctx.destination);
      // Dua elemen: satu memutar, satu lagi memuat lagu berikutnya supaya pergantian tanpa jeda.
      rich = [0, 1].map(() => { const el = new Audio(); el.crossOrigin = "anonymous"; ctx.createMediaElementSource(el).connect(an); return el; });
    }
  } catch { rich = []; }

  let a = plain, url = "", live = false, dead = false, from = 0;
  let primed = null, primeTimer = 0; // { url, el } yang sudah dimuat lebih awal
  const isRich = () => rich.includes(a);
  const start = (pos) => {
    from = pos; a.src = url;
    const el = a;
    if (pos) el.addEventListener("loadedmetadata", () => { el.currentTime = pos; }, { once: true });
  };
  const clear = (el) => { el.pause(); el.removeAttribute("src"); el.load(); };
  const toPlain = () => {
    const pos = live ? 0 : a.currentTime || from;
    noCors.add(url); clear(a); a = plain; start(pos); play();
  };
  const play = () => {
    if (isRich()) {
      ctx.resume().catch(() => {});
      const u = url;
      setTimeout(() => { if (!dead && isRich() && url === u && !a.paused && ctx.state !== "running") toPlain(); }, 1500);
    }
    const el = a;
    return el.play().catch((e) => { if (!dead && el === a && e.name === "NotAllowedError") on.blocked(); });
  };
  const unprime = () => { clearTimeout(primeTimer); if (primed) { const p = primed; primed = null; clear(p.el); } };
  for (const el of [plain, ...rich]) {
    el.preload = "auto";
    el.onplaying = () => el === a && on.playing();
    el.onended = () => el === a && url && on.ended();
    el.onerror = () => { if (primed?.el === el) { primed = null; return; } if (el !== a || !url || dead) return; isRich() && !noCors.has(url) ? toPlain() : on.error(); };
  }
  return {
    load(cur, pos, paused) {
      const old = url ? a : null, next = audioUrl(cur);
      live = cur.live; url = next;
      if (primed?.url === next) {
        a = primed.el; primed = null; clearTimeout(primeTimer); from = pos;
        if (pos && !live) a.currentTime = pos;
      } else {
        a = !rich.length || noCors.has(next) ? plain : rich.find((el) => el !== primed?.el);
        if (old === a) old.pause();
        start(live ? 0 : pos);
      }
      if (!paused) play();
      if (old && old !== a) clear(old);
    },
    // Muat lebih awal. Siaran radio dilepas lagi bila tidak jadi dipilih, supaya tidak menghabiskan data.
    prime(cur) {
      const u = audioUrl(cur);
      if (!u || !rich.length || noCors.has(u) || u === url || primed?.url === u) return;
      unprime();
      const el = rich.find((x) => x !== a);
      primed = { url: u, el }; el.src = u; el.load();
      if (cur.live) primeTimer = setTimeout(unprime, 8000);
    },
    play() { if (live) start(0); play(); }, // siaran live dimulai lagi dari detik sekarang
    pause: () => a.pause(),
    seek: (t) => { a.currentTime = t; },
    time: () => a.currentTime,
    dur: () => (Number.isFinite(a.duration) ? a.duration : 0),
    state: () => (a.ended ? ENDED : a.paused ? PAUSED : a.readyState < 3 ? BUFFERING : PLAYING),
    volume: (v) => { plain.volume = v / 100; if (gain) gain.gain.value = v / 100; },
    // Kekuatan n pita frekuensi (0 sampai 1), dari bass ke treble.
    levels(n) {
      if (!isRich() || ctx.state !== "running") return null;
      an.getByteFrequencyData(bins);
      const hz = ctx.sampleRate / an.fftSize, out = [];
      for (let i = 0; i < n; i++) {
        const lo = Math.floor((45 * Math.pow(12000 / 45, i / n)) / hz), hi = Math.max(lo + 1, Math.floor((45 * Math.pow(12000 / 45, (i + 1) / n)) / hz));
        let top = 0; for (let k = lo; k < hi && k < bins.length; k++) top = Math.max(top, bins[k]);
        out.push(Math.pow(top / 255, 1.6) * (0.8 + (0.35 * i) / n));
      }
      return out;
    },
    stop() { url = ""; clear(a); },
    destroy() { dead = true; unprime(); this.stop(); ctx?.close().catch(() => {}); },
  };
}
function youtubeEngine(host, on) {
  const el = document.createElement("div");
  host.replaceChildren(el);
  let y = null, ready = false, dead = false, vol = 80, pending = null, loaded = false;
  const opt = (cur, pos) => ({ videoId: cur.vid, ...(cur.live || !pos ? {} : { startSeconds: pos }) });
  const run = ([cur, pos, paused]) => { loaded = true; paused ? y.cueVideoById(opt(cur, pos)) : y.loadVideoById(opt(cur, pos)); };
  loadApi().then((YT) => {
    if (dead) return;
    y = new YT.Player(el, {
      width: "100%", height: "100%",
      playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1, origin: window.location.origin },
      events: {
        onReady: () => { if (dead) return; ready = true; y.setVolume(vol); if (pending) run(pending); pending = null; },
        onStateChange: (e) => { if (!loaded) return; if (e.data === ENDED) on.ended(); if (e.data === PLAYING) on.playing(); },
        onError: (e) => [2, 100, 101, 150].includes(e.data) ? on.error() : on.fail(`Pemutar YouTube bermasalah (kode ${e.data}). Coba muat ulang halaman.`),
      },
    });
  }).catch((e) => on.fail(e.message));
  return {
    load(...x) { ready ? run(x) : (pending = x); },
    play: () => { if (pending) pending[2] = false; else if (ready) y.playVideo(); },
    pause: () => { if (pending) pending[2] = true; else if (ready) y.pauseVideo(); },
    seek: (t) => ready && y.seekTo(t, true),
    time: () => (ready ? y.getCurrentTime() || 0 : 0),
    dur: () => (ready ? y.getDuration() || 0 : 0),
    state: () => (ready && !pending ? y.getPlayerState() : BUFFERING),
    isLive: () => !!(ready && y.getVideoData?.()?.isLive),
    volume: (v) => { vol = v; if (ready) y.setVolume(v); },
    stop() { loaded = false; pending = null; if (ready) y.stopVideo(); },
    destroy() { dead = true; try { y?.destroy(); } catch {} host.replaceChildren(); },
  };
}

/** Menjaga pemutar tetap sama dengan state room. clock(): jam server, report(action, playId): lapor habis/gagal. */
export function usePlayer({ host, room, joined, clock, volume, report, onFail }) {
  const engines = useRef({}), active = useRef(null), loaded = useRef(null), wasPaused = useRef(false), stuck = useRef(0), drops = useRef(0);
  const played = useRef(false), fails = useRef(0); // khusus YouTube
  const [dur, setDur] = useState(0);
  const [blocked, setBlocked] = useState(false); // browser menahan autoplay, atau pengguna menjeda sendiri
  const [refused, setRefused] = useState(false); // YouTube menolak browser ini
  const [ytOk, setYtOk] = useState(true); // YouTube pernah berhasil memutar di browser ini
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({});
  latest.current = { room, clock, volume, report, onFail };

  const remember = (ok) => { setYtOk(ok); try { localStorage.setItem("jr-yt", ok ? "1" : "0"); } catch {} };
  useEffect(() => { try { setYtOk(localStorage.getItem("jr-yt") === "1"); } catch {} }, []);

  const engine = useCallback((kind) => {
    const say = (action) => loaded.current && latest.current.report(action, loaded.current);
    const mine = (fn) => () => { if (active.current === kind && loaded.current) fn(); };
    const on = {
      playing: mine(() => { stuck.current = 0; setBlocked(false); if (kind === "yt") { fails.current = 0; played.current = true; setRefused(false); remember(true); } setDur(engines.current[kind].dur()); }),
      blocked: mine(() => setBlocked(true)),
      fail: (m) => latest.current.onFail(m),
      ended: mine(() => (kind === "audio" && nowPlaying(latest.current.room)?.live ? dropped() : say("ended"))),
      error: mine(() => {
        if (kind === "audio") return nowPlaying(latest.current.room)?.live ? dropped() : say("error");
        // Kode 150 dipakai YouTube untuk "dilarang di-embed" dan juga "login dulu". Kalau browser ini belum pernah
        // berhasil, atau gagal beruntun, anggap browsernya yang ditolak dan jangan lewati lagu untuk semua orang.
        if (!played.current || ++fails.current >= 3) { setRefused(true); remember(false); } else say("error");
      }),
    };
    // Siaran radio kadang terputus: sambung ulang 3 kali sebelum menyerah.
    const dropped = () => {
      const id = loaded.current;
      if (++drops.current > 3) return say("error");
      setTimeout(() => { if (loaded.current === id && !latest.current.room.paused) engines.current.audio?.play(); }, 1500 * drops.current);
    };
    if (!engines.current[kind]) {
      engines.current[kind] = kind === "audio" ? audioEngine(on) : youtubeEngine(host.current, on);
      engines.current[kind].volume(latest.current.volume);
    }
    return engines.current[kind];
  }, [host]);

  const mark = useRef(0);
  const sync = useCallback((tolerance = 1.2) => {
    if (!engines.current.audio) return;
    const { room, clock } = latest.current, found = room && nowPlaying(room), cur = found && !waiting(room, found) ? found : null;
    const old = engines.current[active.current];
    if (!cur) { if (loaded.current) { old?.stop(); loaded.current = null; setDur(0); setRefused(false); setBlocked(false); } return; }
    const pos = positionAt(room, clock()), kind = audioUrl(cur) ? "audio" : "yt";
    if (loaded.current !== room.playId) {
      if (active.current !== kind) old?.stop();
      active.current = kind; loaded.current = room.playId; mark.current = room.startedAt; wasPaused.current = room.paused;
      stuck.current = 0; drops.current = 0; setDur(0); setBlocked(false); setRefused(false);
      engine(kind).load(cur, pos < 3 ? 0 : pos, room.paused);
      return;
    }
    const e = engine(kind), st = e.state(), live = cur.live || e.isLive?.();
    // Beda kecil (jam server, chat baru) jangan sampai membuat lagu meloncat; loncat hanya saat posisi sengaja diubah.
    if (Math.abs(room.startedAt - mark.current) < 1000 && room.paused === wasPaused.current) tolerance = Math.max(tolerance, 2.5);
    mark.current = room.startedAt;
    const resumed = wasPaused.current && !room.paused;
    if (room.paused && (st === PLAYING || st === BUFFERING)) e.pause();
    if (resumed) e.play();
    if (!live && (room.paused || resumed || st === PLAYING) && Math.abs(e.time() - pos) > tolerance) e.seek(pos);
    wasPaused.current = room.paused;
  }, [engine]);

  // Mulai saat pengguna bergabung, hentikan saat keluar.
  useEffect(() => {
    if (!joined) return;
    engine("audio"); sync();
    return () => {
      for (const e of Object.values(engines.current)) e.destroy();
      engines.current = {}; active.current = null; loaded.current = null;
      setBlocked(false); setRefused(false); setDur(0);
    };
  }, [joined, engine, sync, attempt]);

  useEffect(() => { sync(); }, [room, sync]);
  useEffect(() => { for (const e of Object.values(engines.current)) e.volume(volume); }, [volume]);

  // Koreksi berkala: samakan posisi, sambung ulang radio yang macet, ulangi laporan "habis" yang hilang.
  useEffect(() => {
    if (!joined) return;
    const t = setInterval(() => {
      const e = engines.current[active.current], { room, report, clock } = latest.current;
      if (!e || !loaded.current) return;
      setDur(e.dur());
      if (room.paused || room.playId !== loaded.current) return;
      const st = e.state(), live = nowPlaying(room)?.live;
      if (st === PLAYING) { stuck.current = 0; if (!room.radio) { const n = upNext(room); if (n) engines.current.audio?.prime(n); } if (clock() - room.startedAt > 60e3) drops.current = 0; sync(3); }
      else if (st === ENDED) { if (++stuck.current % 3 === 0 && !live) report("ended", loaded.current); }
      else if (st === BUFFERING) { if (live && active.current === "audio" && ++stuck.current % 6 === 0) e.play(); }
      else if (++stuck.current >= 3 && !(live && drops.current)) setBlocked(true);
    }, 2500);
    return () => clearInterval(t);
  }, [joined, sync]);

  const unblock = () => { engines.current[active.current]?.play(); setBlocked(false); stuck.current = 0; setTimeout(() => sync(1.2), 600); };
  const retry = useCallback(() => { fails.current = 0; setAttempt((n) => n + 1); }, []); // muat ulang agar login YouTube terbaca
  const prime = useCallback((cur) => engines.current.audio?.prime(cur), []);
  const levels = useCallback((n) => engines.current[active.current]?.levels?.(n) || null, []);
  return { dur, blocked, unblock, refused, retry, ytOk, levels, prime };
}
