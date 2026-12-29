"use client";
import { useEffect, useRef } from "react";

const N = 24;
/**
 * Batang equalizer. levels(n) memberi data frekuensi asli dari lagu, atau null bila tidak tersedia
 * (YouTube tidak membuka data audionya); saat itu dipakai pola tiruan yang khas untuk tiap lagu.
 */
export default function Equalizer({ levels, playing, seed }) {
  const ref = useRef(null), live = useRef({});
  live.current = { levels, playing, seed };
  useEffect(() => {
    const c = ref.current, g = c.getContext("2d"), now = new Array(N).fill(0);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf, size = "", grad;
    const fake = (seed, t) => {
      let h = 7; for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) % 9973;
      const bpm = 84 + (h % 56), beat = Math.pow(1 - ((t * bpm) / 60) % 1, 2);
      return Array.from({ length: N }, (_, i) => {
        const wave = 0.5 + 0.5 * Math.sin(t * (1.7 + ((h + i * 37) % 23) / 9) + i * 1.9 + h);
        const slope = 1 - (i / N) * 0.55;
        return slope * (0.18 + 0.42 * wave + 0.4 * beat * (i < N / 3 ? 1 : 0.35));
      });
    };
    const draw = (ms) => {
      raf = requestAnimationFrame(draw);
      const { levels, playing, seed } = live.current, w = c.clientWidth, h = c.clientHeight, r = window.devicePixelRatio || 1;
      if (!w || !h) return;
      if (size !== `${w}x${h}x${r}`) {
        size = `${w}x${h}x${r}`; c.width = w * r; c.height = h * r;
        grad = g.createLinearGradient(0, h, 0, 0); grad.addColorStop(0, "#1ed760"); grad.addColorStop(1, "#b9ffcf");
      }
      const want = !playing ? null : calm ? new Array(N).fill(0.35) : levels(N) || fake(seed, ms / 1000);
      g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = grad;
      const step = w / N, bar = Math.max(2, step * 0.62);
      for (let i = 0; i < N; i++) {
        const v = want ? Math.min(1, want[i]) : 0;
        now[i] += (v - now[i]) * (v > now[i] ? 0.55 : 0.14); // naik cepat, turun pelan
        const y = Math.max(3, now[i] * h);
        g.fillRect(i * step + (step - bar) / 2, h - y, bar, y);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="eqz" aria-hidden="true" />;
}
