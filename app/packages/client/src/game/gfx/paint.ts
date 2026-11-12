/**
 * Canvas painting helpers for the procedural art (no third-party assets).
 * All drawing is in world units; a canvas is created at RES pixels per unit
 * so sprites stay crisp at the camera zoom.
 */
export type G = CanvasRenderingContext2D;

let RES = 2;
export const getRes = (): number => RES;
export function setRes(r: number): void {
  RES = Math.max(1, Math.min(4, r));
}

export function makeCanvas(w: number, h: number, res = RES): [HTMLCanvasElement, G] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * res));
  c.height = Math.max(1, Math.ceil(h * res));
  const g = c.getContext("2d")!;
  g.scale(res, res);
  g.lineJoin = "round";
  g.lineCap = "round";
  return [c, g];
}

/** Ink colour for outlines. */
export const INK = "#1c2436";
export const LW = 1.05;

function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}
const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("");

/** Lighten (amt > 0) or darken (amt < 0) a hex colour; amt in -1..1. */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = parse(hex);
  if (amt >= 0) return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  return toHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function rr(g: G, x: number, y: number, w: number, h: number, r: number | number[]): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export function ell(g: G, cx: number, cy: number, rx: number, ry: number, rot = 0): void {
  g.beginPath();
  g.ellipse(cx, cy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}

/** Fill the current path, then outline it. */
export function fs(g: G, fill: string | CanvasGradient, stroke: string | null = INK, lw = LW): void {
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}

export function line(g: G, pts: Array<[number, number]>, color: string, lw: number): void {
  g.beginPath();
  g.moveTo(pts[0]![0], pts[0]![1]);
  for (const [x, y] of pts.slice(1)) g.lineTo(x, y);
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.stroke();
}

export function vgrad(g: G, y0: number, y1: number, stops: Array<[number, string]>): CanvasGradient {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) gr.addColorStop(t, c);
  return gr;
}

export function hgrad(g: G, x0: number, x1: number, stops: Array<[number, string]>): CanvasGradient {
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  for (const [t, c] of stops) gr.addColorStop(t, c);
  return gr;
}

/** Soft contact shadow on the floor. */
export function shadow(g: G, cx: number, cy: number, rx: number, ry: number, a = 0.22): void {
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rx);
  gr.addColorStop(0, `rgba(14,20,36,${a})`);
  gr.addColorStop(0.7, `rgba(14,20,36,${a * 0.6})`);
  gr.addColorStop(1, "rgba(14,20,36,0)");
  g.save();
  g.translate(cx, cy);
  g.scale(1, ry / rx);
  g.translate(-cx, -cy);
  g.beginPath();
  g.arc(cx, cy, rx, 0, Math.PI * 2);
  g.fillStyle = gr;
  g.fill();
  g.restore();
}

/** Deterministic pseudo-random numbers for texture detail. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Small glossy highlight stroke (top-left light). */
export function gloss(g: G, x: number, y: number, w: number, h: number, a = 0.5): void {
  g.save();
  g.globalAlpha = a;
  rr(g, x, y, w, h, Math.min(w, h) / 2);
  g.fillStyle = "#ffffff";
  g.fill();
  g.restore();
}

/** Tiny monospace label painted into a texture (numbers/units only; no words). */
export function digits(g: G, text: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center"): void {
  g.save();
  g.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y);
  g.restore();
}
