/**
 * The title screen's backdrop: a small pixel-art view from Helix Station —
 * night sky with twinkling stars, a planet rising at the bottom, a moon —
 * painted at 1/4 resolution into a canvas that CSS scales up crisply
 * (`image-rendering: pixelated`). Seeded, so it looks the same every time;
 * stars twinkle only without reduced motion.
 */
import { useEffect, useRef } from "react";
import { useStore } from "../store";

const SCALE = 4;

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Bands of night sky, dithered where they meet (no gradients). */
const SKY = ["#140f26", "#191334", "#1f1840", "#261d4a", "#2e2253"];

function paint(g: CanvasRenderingContext2D, w: number, h: number, tick: number): void {
  const band = Math.ceil(h / SKY.length);
  SKY.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, i * band, w, band + 1);
    if (i > 0) {
      g.fillStyle = SKY[i - 1]!;
      for (let x = 0; x < w; x += 2) g.fillRect(x + ((i * band) % 2), i * band, 1, 1);
    }
  });
  // stars: a few bright crosses, many dim dots
  const r = rng(20261115);
  const n = Math.round((w * h) / 90);
  for (let k = 0; k < n; k++) {
    const x = Math.floor(r() * w);
    const y = Math.floor(r() * h * 0.82);
    const big = r() > 0.94;
    const phase = r() * 6.28;
    const lit = 0.55 + 0.45 * Math.sin(tick / 700 + phase);
    g.fillStyle = big ? `rgba(255,244,214,${lit})` : `rgba(200,206,255,${0.35 + 0.4 * lit})`;
    g.fillRect(x, y, 1, 1);
    if (big) {
      g.fillStyle = `rgba(255,244,214,${0.45 * lit})`;
      g.fillRect(x - 1, y, 1, 1);
      g.fillRect(x + 1, y, 1, 1);
      g.fillRect(x, y - 1, 1, 1);
      g.fillRect(x, y + 1, 1, 1);
    }
  }
  // the moon, upper right
  const mx = Math.round(w * 0.84);
  const my = Math.round(h * 0.18);
  const mr = Math.max(5, Math.round(h * 0.045));
  for (let y = -mr; y <= mr; y++)
    for (let x = -mr; x <= mr; x++) {
      if (x * x + y * y > mr * mr) continue;
      const shade = x + y > mr * 0.6 ? "#c9b7a0" : "#f3e6c8";
      g.fillStyle = shade;
      g.fillRect(mx + x, my + y, 1, 1);
    }
  g.fillStyle = "#d8c7aa";
  g.fillRect(mx - 2, my - 1, 2, 2);
  g.fillRect(mx + 1, my + 2, 1, 1);
  // the planet rising at the bottom: ocean, continents, a lit rim
  const px = Math.round(w * 0.3);
  const pr = Math.round(Math.max(w, h) * 0.55);
  const py = Math.round(h + pr * 0.72);
  for (let y = py - pr; y < h; y++)
    for (let x = Math.max(0, px - pr); x < Math.min(w, px + pr); x++) {
      const dx = x - px;
      const dy = y - py;
      const d = dx * dx + dy * dy;
      if (d > pr * pr) continue;
      const edge = pr * pr - d < pr * 3.2;
      const land = Math.sin(dx * 0.07) + Math.cos(dy * 0.11 + dx * 0.03) > 1.05;
      const dark = dx > pr * 0.15;
      let c = land ? (dark ? "#3c6b45" : "#5c9a58") : dark ? "#244a7a" : "#2f6aa8";
      if (edge) c = "#8fd3ff";
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    }
}

export function TitleBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useStore((s) => s.ui.reducedMotion);
  useEffect(() => {
    const c = ref.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    let raf = 0;
    let last = 0;
    const size = () => {
      c.width = Math.ceil(window.innerWidth / SCALE);
      c.height = Math.ceil(window.innerHeight / SCALE);
      paint(g, c.width, c.height, performance.now());
    };
    size();
    const loop = (now: number) => {
      if (now - last > 120) {
        last = now;
        paint(g, c.width, c.height, now);
      }
      raf = requestAnimationFrame(loop);
    };
    if (!reduced) raf = requestAnimationFrame(loop);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [reduced]);
  return <canvas ref={ref} className="title-backdrop" aria-hidden />;
}
