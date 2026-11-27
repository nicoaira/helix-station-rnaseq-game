/**
 * Pixel-art toolkit (ADR-0011). Every world texture is painted one art pixel
 * at a time into an RGBA buffer: no antialiasing, no gradients, no canvas
 * paths. Phaser then scales the art up with nearest-neighbour sampling.
 *
 * - 1 art pixel = PX world units; a 32-unit tile is 16 × 16 art pixels.
 * - Colours come from hue-shifted ramps (shadows lean blue-violet,
 *   highlights lean warm), like hand-made pixel art.
 * - `outline()` adds the dark contour around a silhouette after painting,
 *   tinted by the colour it borders (selective outlining).
 *
 * Pure TypeScript except `toCanvas` (DOM), so painters can be unit-tested.
 */

/** World units per art pixel. */
export const PX = 2;

/** A packed colour: 0xAABBGGRR (the byte order of ImageData on little-endian machines); 0 = transparent. */
export type C = number;

const hexCache = new Map<string, C>();

/** "#rrggbb" (or "#rgb") → packed colour, with optional alpha 0–255. */
export function col(hex: string, a = 255): C {
  const key = hex + a;
  const hit = hexCache.get(key);
  if (hit !== undefined) return hit;
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  const c = (((a & 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  hexCache.set(key, c);
  return c;
}

export function rgbaOf(c: C): [number, number, number, number] {
  return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255, (c >>> 24) & 255];
}

export function pack(r: number, g: number, b: number, a = 255): C {
  const cl = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return ((cl(a) << 24) | (cl(b) << 16) | (cl(g) << 8) | cl(r)) >>> 0;
}

export function hexOf(c: C): string {
  const [r, g, b] = rgbaOf(c);
  return "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
}

export function alpha(c: C, a: number): C {
  return ((c & 0x00ffffff) | ((Math.round(a) & 255) << 24)) >>> 0;
}

/** Linear mix of two colours (t = 0 → a, 1 → b). */
export function mixC(a: C, b: C, t: number): C {
  const x = rgbaOf(a);
  const y = rgbaOf(b);
  return pack(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t, x[3] + (y[3] - x[3]) * t);
}

// ------------------------------------------------------------------ HSL ramps

export function toHsl(c: C): [number, number, number] {
  const [r0, g0, b0] = rgbaOf(c);
  const r = r0 / 255;
  const g = g0 / 255;
  const b = b0 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

export function fromHsl(h: number, s: number, l: number, a = 255): C {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const k = (n: number) => (n + h / 30) % 12;
  const f = (n: number) => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return pack(f(0) * 255, f(8) * 255, f(4) * 255, a);
}

/** Move hue `h` towards `target` by at most `amt` degrees. */
function towards(h: number, target: number, amt: number): number {
  let d = target - h;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return h + Math.sign(d) * Math.min(Math.abs(d), amt);
}

/**
 * Shift a colour's lightness by `dl` (−1…1) with pixel-art hue shifting:
 * darker leans towards blue-violet, lighter towards warm yellow.
 */
export function shift(c: C | string, dl: number): C {
  const cc = typeof c === "string" ? col(c) : c;
  const [h, s, l] = toHsl(cc);
  if (dl < 0) {
    const amt = Math.min(1, -dl / 0.4);
    return fromHsl(s < 0.06 ? h : towards(h, 255, 22 * amt), Math.min(1, s * (1 + 0.15 * amt) + 0.04 * amt), l + dl, (cc >>> 24) & 255);
  }
  const amt = Math.min(1, dl / 0.3);
  return fromHsl(s < 0.06 ? h : towards(h, 50, 14 * amt), s * (1 - 0.12 * amt), l + dl * (1 - l * 0.35), (cc >>> 24) & 255);
}

/** A colour ramp: outline, dark, shadow, base, light, highlight. */
export interface Ramp {
  o: C;
  d: C;
  s: C;
  b: C;
  l: C;
  h: C;
}

const rampCache = new Map<string, Ramp>();

export function ramp(hex: string): Ramp {
  const hit = rampCache.get(hex);
  if (hit) return hit;
  const b = col(hex);
  const [, , l] = toHsl(b);
  // very dark bases (black hair) get gentler steps so the darkest tones stay above the outline
  const k = l < 0.22 ? Math.max(0.25, (l / 0.22) * 0.55) : 1;
  const r: Ramp = {
    o: outlineOf(b),
    d: shift(b, -0.24 * k),
    s: shift(b, -0.12 * k),
    b,
    l: shift(b, l > 0.85 ? 0.04 : 0.1),
    h: shift(b, l > 0.85 ? 0.08 : 0.2),
  };
  rampCache.set(hex, r);
  return r;
}

/** The warm near-black every outline leans towards. */
export const INK = col("#2a1c26");

/** Outline colour for a pixel of colour `c`: much darker, tinted by `c`. */
export function outlineOf(c: C): C {
  const [h, s, l] = toHsl(c);
  const dark = fromHsl(towards(h, 280, 30), Math.min(0.55, s * 0.7 + 0.1), Math.max(0.02, Math.min(0.24, l * 0.3)));
  return l < 0.25 ? dark : mixC(dark, INK, 0.45);
}

// ------------------------------------------------------------------ buffer

export class Pix {
  readonly d: Uint32Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint32Array(Math.max(1, w * h));
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number): C {
    x = Math.floor(x);
    y = Math.floor(y);
    return this.inside(x, y) ? this.d[y * this.w + x]! : 0;
  }

  /** Set one pixel (0 = no-op; use `erase` to clear). Translucent colours blend over what is there. */
  px(x: number, y: number, c: C): this {
    x = Math.floor(x);
    y = Math.floor(y);
    if (!c || !this.inside(x, y)) return this;
    const a = c >>> 24;
    const i = y * this.w + x;
    if (a === 255) this.d[i] = c;
    else {
      const under = this.d[i]!;
      const ua = under >>> 24;
      if (ua === 0) this.d[i] = c;
      else {
        const t = a / 255;
        const m = mixC(under, c, t);
        this.d[i] = alpha(m, Math.max(ua, a));
      }
    }
    return this;
  }

  erase(x: number, y: number): this {
    if (this.inside(x, y)) this.d[y * this.w + x] = 0;
    return this;
  }

  rect(x: number, y: number, w: number, h: number, c: C): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    return this;
  }

  /** 1-pixel rectangle border. */
  frame(x: number, y: number, w: number, h: number, c: C): this {
    this.hl(x, x + w - 1, y, c);
    this.hl(x, x + w - 1, y + h - 1, c);
    this.vl(x, y, y + h - 1, c);
    this.vl(x + w - 1, y, y + h - 1, c);
    return this;
  }

  /** Horizontal line from x0 to x1 inclusive. */
  hl(x0: number, x1: number, y: number, c: C): this {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.px(x, y, c);
    return this;
  }

  /** Vertical line from y0 to y1 inclusive. */
  vl(x: number, y0: number, y1: number, c: C): this {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.px(x, y, c);
    return this;
  }

  /** Bresenham line. */
  line(x0: number, y0: number, x1: number, y1: number, c: C): this {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
    return this;
  }

  /** Filled ellipse centred on (cx, cy) — use .5 centres for even sizes. */
  ell(cx: number, cy: number, rx: number, ry: number, c: C): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1.0001) this.px(x, y, c);
      }
    return this;
  }

  /** 1-pixel ellipse contour (the outer ring of `ell`). */
  ring(cx: number, cy: number, rx: number, ry: number, c: C): this {
    const inEll = (x: number, y: number) => {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      return dx * dx + dy * dy <= 1.0001;
    };
    for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) + 1; y++)
      for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++)
        if (inEll(x, y) && (!inEll(x - 1, y) || !inEll(x + 1, y) || !inEll(x, y - 1) || !inEll(x, y + 1))) this.px(x, y, c);
    return this;
  }

  /** Rectangle with its four corner pixels cut (r = 1) or rounded more (r = 2). */
  rrect(x: number, y: number, w: number, h: number, c: C, r = 1): this {
    for (let j = 0; j < h; j++) {
      let inset = 0;
      if (r >= 1 && (j === 0 || j === h - 1)) inset = r;
      else if (r >= 2 && (j === 1 || j === h - 2)) inset = 1;
      this.hl(x + inset, x + w - 1 - inset, y + j, c);
    }
    return this;
  }

  /** Checkerboard dither: every other pixel of the rectangle. */
  dither(x: number, y: number, w: number, h: number, c: C, phase = 0): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i + y + j + phase) % 2 === 0) this.px(x + i, y + j, c);
    return this;
  }

  /**
   * Paint a character grid: each character of `rows` looks up a colour in
   * `pal` (missing or "." = transparent). `flip` mirrors it horizontally.
   */
  stamp(rows: readonly string[], pal: Record<string, C | undefined>, x: number, y: number, flip = false): this {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i]!;
        if (ch === "." || ch === " ") continue;
        const c = pal[ch];
        if (c) this.px(flip ? x + row.length - 1 - i : x + i, y + j, c);
      }
    });
    return this;
  }

  /** Copy another buffer onto this one (alpha-aware), optionally mirrored. */
  blit(src: Pix, x: number, y: number, flip = false): this {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        const c = src.d[j * src.w + i]!;
        if (c) this.px(x + (flip ? src.w - 1 - i : i), y + j, c);
      }
    return this;
  }

  /** Recolour every pixel of colour `from`. */
  swap(from: C, to: C): this {
    for (let i = 0; i < this.d.length; i++) if (this.d[i] === from) this.d[i] = to;
    return this;
  }

  /** Apply `fn` to every opaque pixel (e.g. tint a hologram). */
  map(fn: (c: C, x: number, y: number) => C): this {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        const c = this.d[i]!;
        if (c >>> 24) this.d[i] = fn(c, x, y);
      }
    return this;
  }

  /**
   * Draw a contour around every opaque pixel: transparent pixels that touch
   * one (4-neighbourhood, or 8 with `diag`) take `color`, or the darkened
   * colour of the pixel they touch. Translucent pixels (shadows) are ignored.
   */
  outline(color?: C | ((touching: C) => C), diag = false): this {
    const src = this.d.slice();
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x]! >>> 24 === 255;
    const nb = diag
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
      : [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (solid(x, y)) continue;
        for (const [dx, dy] of nb) {
          if (!solid(x + dx!, y + dy!)) continue;
          const touching = src[(y + dy!) * this.w + x + dx!]!;
          const c = color === undefined ? outlineOf(touching) : typeof color === "function" ? color(touching) : color;
          this.d[y * this.w + x] = c;
          break;
        }
      }
    return this;
  }

  clone(): Pix {
    const p = new Pix(this.w, this.h);
    p.d.set(this.d);
    return p;
  }

  /** A new buffer cut out of this one. */
  crop(x: number, y: number, w: number, h: number): Pix {
    const p = new Pix(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.d[j * w + i] = this.get(x + i, y + j);
    return p;
  }

  /** Bounding box of the opaque pixels (null when empty). */
  bounds(): { x0: number; y0: number; x1: number; y1: number } | null {
    let x0 = this.w;
    let y0 = this.h;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++)
        if (this.d[y * this.w + x]! >>> 24) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
    return x1 < 0 ? null : { x0, y0, x1, y1 };
  }

  /** A canvas holding this buffer, each art pixel `scale` × `scale` screen pixels (DOM only). */
  toCanvas(scale = 1): HTMLCanvasElement {
    const c = document.createElement("canvas");
    c.width = this.w;
    c.height = this.h;
    const g = c.getContext("2d")!;
    const img = g.createImageData(this.w, this.h);
    new Uint32Array(img.data.buffer).set(this.d);
    g.putImageData(img, 0, 0);
    if (scale === 1) return c;
    const big = document.createElement("canvas");
    big.width = this.w * scale;
    big.height = this.h * scale;
    const bg = big.getContext("2d")!;
    bg.imageSmoothingEnabled = false;
    bg.drawImage(c, 0, 0, big.width, big.height);
    return big;
  }

  toDataURL(scale = 1): string {
    return this.toCanvas(scale).toDataURL("image/png");
  }
}

/** Lay out several equally sized frames in a grid (row-major). */
export function sheet(frames: Pix[][], fw: number, fh: number): Pix {
  const rows = frames.length;
  const cols = Math.max(...frames.map((r) => r.length));
  const out = new Pix(cols * fw, rows * fh);
  frames.forEach((row, j) => row.forEach((f, i) => out.blit(f, i * fw, j * fh)));
  return out;
}

/** Deterministic pseudo-random numbers for texture detail. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Soft ground shadow (a translucent ellipse; drawn after `outline`). */
export function groundShadow(p: Pix, cx: number, cy: number, rx: number, ry: number, a = 70): void {
  p.ell(cx, cy, rx, ry, col("#2a1c26", a));
}
