"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { nowPlaying, positionAt } from "@/lib/playback";

let api;
const loadApi = () => (api ??= new Promise((ok, fail) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = document.createElement("script");
  s.src = "https://www.youtube.com/iframe_api";
  s.onerror = () => { api = null; fail(new Error("Pemutar YouTube gagal dimuat. Cek koneksi atau pemblokir iklan.")); };
  document.head.appendChild(s);
}));
const PLAYING = 1, ENDED = 0, PAUSED = 2, BUFFERING = 3;

/**
 * Menjaga pemutar YouTube resmi tetap sama dengan state room.
 * host: ref elemen pembungkus, room: state room, clock(): jam server, report(action, playId): lapor habis/gagal.
 */
export function usePlayer({ host, room, joined, clock, volume, report, onFail }) {
  const p = useRef(null), ready = useRef(false), loaded = useRef(null), wasPaused = useRef(false), stuck = useRef(0);
  const played = useRef(false), fails = useRef(0);
  const [dur, setDur] = useState(0);
  const [blocked, setBlocked] = useState(false); // browser menahan autoplay, atau pengguna menjeda videonya sendiri
  // YouTube menolak browser ini (biasanya meminta login), bukan videonya yang rusak.
  const [refused, setRefused] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef({});
  latest.current = { room, clock, volume, report, onFail };

  const sync = useCallback((tolerance = 1.2) => {
    if (!ready.current) return;
    const { room, clock } = latest.current, y = p.current, cur = room && nowPlaying(room);
    if (!cur) { if (loaded.current) { y.stopVideo(); loaded.current = null; setDur(0); } return; }
    const pos = positionAt(room, clock());
    if (loaded.current !== room.playId) {
      loaded.current = room.playId; stuck.current = 0; setDur(0); setBlocked(false); setRefused(false);
      const opt = { videoId: cur.vid, ...(cur.live || pos < 3 ? {} : { startSeconds: pos }) };
      room.paused ? y.cueVideoById(opt) : y.loadVideoById(opt);
      wasPaused.current = room.paused;
      return;
    }
    const st = y.getPlayerState();
    const live = cur.live || !!y.getVideoData?.()?.isLive; // siaran live tidak punya posisi bersama
    if (room.paused) { if (st === PLAYING || st === BUFFERING) y.pauseVideo(); if (!live && Math.abs(y.getCurrentTime() - pos) > tolerance) y.seekTo(pos, true); }
    else {
      if (wasPaused.current) y.playVideo();
      if (!live && (st === PLAYING || wasPaused.current) && Math.abs(y.getCurrentTime() - pos) > tolerance) y.seekTo(pos, true);
    }
    wasPaused.current = room.paused;
  }, []);

  // Buat pemutar saat pengguna bergabung, hancurkan saat keluar.
  useEffect(() => {
    if (!joined || !host.current) return;
    let dead = false;
    const el = document.createElement("div");
    host.current.replaceChildren(el);
    loadApi().then((YT) => {
      if (dead) return;
      p.current = new YT.Player(el, {
        width: "100%", height: "100%",
        playerVars: { playsinline: 1, controls: 0, rel: 0, disablekb: 1, origin: window.location.origin },
        events: {
          onReady: () => { if (dead) return; ready.current = true; p.current.setVolume(latest.current.volume); sync(); },
          onStateChange: (e) => {
            if (e.data === ENDED && loaded.current) latest.current.report("ended", loaded.current);
            if (e.data === PLAYING) { stuck.current = 0; fails.current = 0; played.current = true; setBlocked(false); setRefused(false); setDur(p.current.getDuration() || 0); }
          },
          onError: (e) => {
            if ([2, 100, 101, 150].includes(e.data)) {
              // Kode 150 dipakai YouTube untuk "video dilarang di-embed" dan juga "login dulu". Kalau browser ini
              // belum pernah berhasil memutar, atau gagal beruntun, anggap browsernya yang ditolak: jangan lewati
              // lagu, supaya tombol Sign in di video sempat diklik.
              fails.current++;
              if (!played.current || fails.current >= 3) setRefused(true);
              else latest.current.report("error", loaded.current);
            }
            else latest.current.onFail(`Pemutar YouTube bermasalah (kode ${e.data}). Coba muat ulang halaman.`);
          },
        },
      });
    }).catch((e) => latest.current.onFail(e.message));
    return () => { dead = true; ready.current = false; loaded.current = null; try { p.current?.destroy(); } catch {} p.current = null; host.current?.replaceChildren(); setBlocked(false); setRefused(false); setDur(0); };
  }, [joined, host, sync, attempt]);

  useEffect(() => { sync(); }, [room, sync]);
  useEffect(() => { if (ready.current) p.current.setVolume(volume); }, [volume]);

  // Koreksi berkala: samakan posisi, deteksi autoplay yang tertahan, ulangi laporan "habis" yang hilang.
  useEffect(() => {
    if (!joined) return;
    const t = setInterval(() => {
      if (!ready.current || !loaded.current) return;
      const { room, report } = latest.current, st = p.current.getPlayerState();
      setDur(p.current.getDuration() || 0);
      if (room.paused || room.playId !== loaded.current) return;
      if (st === PLAYING) { stuck.current = 0; sync(3); }
      else if (st === ENDED) { if (++stuck.current % 3 === 0) report("ended", loaded.current); }
      else if (st !== BUFFERING && ++stuck.current >= 2) setBlocked(true);
    }, 2500);
    return () => clearInterval(t);
  }, [joined, sync]);

  const unblock = () => { p.current?.playVideo(); setBlocked(false); stuck.current = 0; setTimeout(() => sync(1.2), 600); };
  // Muat ulang pemutar agar login YouTube yang baru ikut terbaca.
  const retry = useCallback(() => { fails.current = 0; setRefused(false); setAttempt((n) => n + 1); }, []);
  return { dur, blocked, unblock, refused, retry };
}
