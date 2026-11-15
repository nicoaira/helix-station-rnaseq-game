/**
 * Pixel-art environment (ADR-0011): floors, wall faces, blast doors, wall
 * decorations, floor decals, wall-mounted stations, objective markers and the
 * starfield. All sizes are art pixels (16 per tile); textures.ts registers
 * them and the scene shows them at 2 world units per art pixel.
 *
 * Palettes follow the lore (world bible §7): the Bench Deck lab is warm white
 * with cyan accents, the Flow Deck industrial slate with amber, the
 * Observatory night-sky indigo with brass.
 */
import type { DecalKind, FloorKind, Theme, WallDecorKind } from "../map";
import { col, mixC, Pix, ramp, rng, shift, type C } from "./pixel";

const K = col;

/** Size of one floor repeat, art pixels. */
export const FLOOR_PATTERN: Record<FloorKind, number> = { lab: 32, flow: 32, obs: 32, stars: 96, council: 32 };

// ---------------------------------------------------------------- tiny pixel glyphs (3 × 5)

const GLYPHS: Record<string, string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "5": ["###", "#..", "###", "..#", "###"],
  ".": ["...", "...", "...", "...", ".#."],
  "<": ["..#", ".#.", "#..", ".#.", "..#"],
  p: ["...", "##.", "#.#", "##.", "#.."],
  a: ["...", ".##", "#.#", "#.#", ".##"],
  d: ["..#", ".##", "#.#", "#.#", ".##"],
  j: ["..#", "...", "..#", "#.#", ".#."],
};

function glyphAdvance(ch: string): number {
  return ch === " " || ch === "." ? 2 : 4;
}

function text(p: Pix, s: string, x: number, y: number, c: C): void {
  for (const ch of s) {
    const g = GLYPHS[ch];
    if (g) p.stamp(g, { "#": c }, ch === "." ? x - 1 : x, y);
    x += glyphAdvance(ch);
  }
}

function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += glyphAdvance(ch);
  return w - 1;
}

// ---------------------------------------------------------------- floors

export function floor(kind: FloorKind): Pix {
  const S = FLOOR_PATTERN[kind];
  const p = new Pix(S, S);
  const r = rng(kind.length * 97 + S);
  switch (kind) {
    case "lab": {
      const tiles = [K("#ece6d8"), K("#e2ebe4")];
      for (let ty = 0; ty < 2; ty++)
        for (let tx = 0; tx < 2; tx++) {
          const base = tiles[(tx + ty) % 2]!;
          const x0 = tx * 16;
          const y0 = ty * 16;
          p.rect(x0, y0, 16, 16, base);
          p.hl(x0 + 1, x0 + 14, y0 + 1, shift(base, 0.04));
          p.vl(x0 + 1, y0 + 1, y0 + 14, shift(base, 0.03));
          p.hl(x0 + 1, x0 + 15, y0 + 15, shift(base, -0.04));
          p.vl(x0 + 15, y0 + 1, y0 + 15, shift(base, -0.04));
          p.hl(x0, x0 + 15, y0, K("#cfc5b2"));
          p.vl(x0, y0, y0 + 15, K("#cfc5b2"));
          for (let i = 0; i < 3; i++) p.px(x0 + 3 + Math.floor(r() * 10), y0 + 3 + Math.floor(r() * 10), shift(base, -0.05));
        }
      break;
    }
    case "flow": {
      const base = K("#5b6777");
      for (let ty = 0; ty < 2; ty++)
        for (let tx = 0; tx < 2; tx++) {
          const x0 = tx * 16;
          const y0 = ty * 16;
          const b = (tx + ty) % 2 ? shift(base, -0.02) : base;
          p.rect(x0, y0, 16, 16, b);
          p.hl(x0 + 1, x0 + 14, y0 + 1, K("#6e7a89"));
          p.vl(x0 + 1, y0 + 1, y0 + 14, K("#687483"));
          p.hl(x0 + 1, x0 + 15, y0 + 15, K("#4b5564"));
          p.vl(x0 + 15, y0 + 1, y0 + 15, K("#4b5564"));
          p.hl(x0, x0 + 15, y0, K("#3a424f"));
          p.vl(x0, y0, y0 + 15, K("#3a424f"));
          for (const [rx, ry] of [[3, 3], [12, 3], [3, 12], [12, 12]] as const) {
            p.px(x0 + rx, y0 + ry, K("#8e9aa7"));
            p.px(x0 + rx + 1, y0 + ry + 1, K("#454f5d"));
          }
          for (let yy = 5; yy <= 10; yy += 2) for (let xx = 5 + (yy % 4 === 1 ? 1 : 0); xx <= 10; xx += 2) p.px(x0 + xx, y0 + yy, K("#667282"));
        }
      break;
    }
    case "obs": {
      p.rect(0, 0, S, S, K("#2e3161"));
      p.dither(0, 0, S, S, K("#2b2e5b"));
      for (const [cx, cy, gold] of [[8, 8, false], [24, 24, true]] as const) {
        const arm = K("#3e4282");
        p.hl(cx - 2, cx + 2, cy, arm);
        p.vl(cx, cy - 2, cy + 2, arm);
        p.px(cx, cy, gold ? K("#c9a14a") : K("#5a5fa6"));
      }
      for (const [cx, cy] of [[24, 8], [8, 24]] as const) p.px(cx, cy, K("#45498c"));
      break;
    }
    case "stars": {
      p.rect(0, 0, S, S, K("#181a36"));
      for (let i = 0; i < 6; i++) {
        const cx = r() * S;
        const cy = r() * S;
        for (let k = 0; k < 40; k++) {
          const a = r() * Math.PI * 2;
          const d = r() * 9;
          p.px(Math.floor(cx + Math.cos(a) * d + S) % S, Math.floor(cy + Math.sin(a) * d * 0.6 + S) % S, K("#202452"));
        }
      }
      for (let i = 0; i < 70; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), r() > 0.5 ? K("#4b5094") : K("#363a72"));
      for (let i = 0; i < 14; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), K("#d9defa"));
      for (let i = 0; i < 4; i++) {
        const x = 4 + Math.floor(r() * (S - 8));
        const y = 4 + Math.floor(r() * (S - 8));
        p.px(x, y, K("#ffffff"));
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.px(x + dx, y + dy, K("#8f97d6"));
      }
      break;
    }
    case "council": {
      const planks = [K("#b07a4f"), K("#a57148"), K("#ba845a"), K("#9e6b44")];
      for (let row = 0; row < S / 4; row++) {
        const off = row % 2 ? 8 : 0;
        for (let k = -1; k < S / 16 + 1; k++) {
          const x0 = k * 16 + off;
          const c = planks[(((row * 3 + k + 7) % planks.length) + planks.length) % planks.length]!;
          for (let x = x0; x < x0 + 16; x++) {
            const xx = ((x % S) + S) % S;
            p.vl(xx, row * 4, row * 4 + 3, c);
            p.px(xx, row * 4, shift(c, 0.06));
            p.px(xx, row * 4 + 3, K("#6e4630"));
          }
          const ex = ((x0 % S) + S) % S;
          p.vl(ex, row * 4, row * 4 + 2, K("#7d5236"));
          p.px((((x0 + 5 + (row % 3) * 3) % S) + S) % S, row * 4 + 1, shift(c, -0.08));
        }
      }
      break;
    }
  }
  return p;
}

// ---------------------------------------------------------------- walls

interface WallPal {
  upper: string;
  seam: string;
  rail: string;
  lower: string;
  base: string;
  cap: string;
  capEdge: string;
  floor: string;
}

const WALL: Record<Theme, WallPal> = {
  lab: { upper: "#d4e9e2", seam: "#bcd8cf", rail: "#5ea69d", lower: "#ece3cf", base: "#8b7866", cap: "#56606b", capEdge: "#7d8a95", floor: "#e8e2d4" },
  flow: { upper: "#525e6e", seam: "#434e5c", rail: "#e3ae46", lower: "#454f5e", base: "#2c323d", cap: "#2b303a", capEdge: "#4a5361", floor: "#5b6777" },
  obs: { upper: "#36356a", seam: "#2c2b59", rail: "#c9a14a", lower: "#2b2a55", base: "#1c1b3a", cap: "#1c1b39", capEdge: "#3d3b74", floor: "#2e3161" },
};

/** Colours the scene uses for wall caps (the tops of walls seen from above). */
export function wallColors(theme: Theme): { cap: string; capEdge: string } {
  return { cap: WALL[theme].cap, capEdge: WALL[theme].capEdge };
}

/** Repeating 16 × 32 wall face. */
export function wallFace(theme: Theme): Pix {
  const c = WALL[theme];
  const p = new Pix(16, 32);
  const up = ramp(c.upper);
  const lo = ramp(c.lower);
  const rail = ramp(c.rail);
  const base = ramp(c.base);
  p.rect(0, 0, 16, 20, up.b);
  p.hl(0, 15, 0, up.d);
  p.hl(0, 15, 1, up.s);
  p.vl(15, 2, 19, K(c.seam));
  p.vl(0, 2, 19, up.l);
  p.rect(0, 20, 16, 9, lo.b);
  p.vl(15, 23, 28, lo.s);
  p.vl(0, 23, 28, lo.l);
  p.rect(0, 29, 16, 3, base.b);
  p.hl(0, 15, 29, base.l);
  p.hl(0, 15, 31, base.s);
  if (theme === "flow") {
    for (let x = 0; x < 16; x++) for (let y = 20; y < 23; y++) p.px(x, y, (x + y) % 6 < 3 ? rail.b : K("#2e3440"));
    p.hl(0, 15, 23, K("#3a424f"));
    for (const [rx, ry] of [[2, 4], [13, 4], [2, 16], [13, 16]] as const) {
      p.px(rx, ry, K("#7c889a"));
      p.px(rx + 1, ry + 1, K("#3d4756"));
    }
    p.hl(1, 14, 26, lo.s);
  } else {
    p.hl(0, 15, 20, rail.l);
    p.hl(0, 15, 21, rail.b);
    p.hl(0, 15, 22, rail.s);
    if (theme === "lab") {
      p.frame(3, 24, 10, 4, lo.s);
      p.hl(4, 11, 24, lo.d);
    } else {
      const r = rng(31);
      for (let i = 0; i < 4; i++) p.px(1 + Math.floor(r() * 14), 3 + Math.floor(r() * 15), K("#5a59a0"));
      p.vl(7, 24, 28, lo.s);
    }
  }
  return p;
}

// ---------------------------------------------------------------- doors

function hazard(p: Pix, x: number, y: number, w: number, h: number, period = 6): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.px(x + i, y + j, (i + j) % period < period / 2 ? K("#e9b54a") : K("#2e3440"));
}

/** Side door (a gap in a vertical wall), 16 × len·16. */
export function sideDoor(len: number, open: boolean, theme: Theme): Pix {
  const H = len * 16;
  const c = WALL[theme];
  const p = new Pix(16, H);
  const fl = ramp(c.floor);
  p.rect(0, 0, 16, H, fl.b);
  p.vl(0, 0, H - 1, fl.s);
  p.vl(15, 0, H - 1, fl.s);
  const post = ramp(c.cap);
  for (const y of [0, H - 3]) {
    p.rect(0, y, 16, 3, post.b);
    p.hl(0, 15, y, post.l);
    p.hl(0, 15, y + 2, post.d);
  }
  if (open) {
    p.rect(2, 3, 12, 1, K("#3a404d"));
    p.rect(2, H - 4, 12, 1, K("#3a404d"));
    const ch = mixC(fl.b, K("#5ad1c8"), 0.45);
    for (let y = 7; y < H - 7; y += 6) {
      p.px(6, y, ch).px(7, y + 1, ch).px(6, y + 2, ch);
      p.px(9, y, ch).px(10, y + 1, ch).px(9, y + 2, ch);
    }
    p.rect(6, 0, 4, 1, K("#7bd389"));
    return p;
  }
  p.rect(2, 3, 12, H - 6, K("#3a404d"));
  hazard(p, 3, 4, 10, H - 8);
  p.hl(3, 12, 4, K("#f7d27a"));
  p.vl(7, 3, H - 4, K("#1d2129"));
  p.vl(8, 3, H - 4, K("#4a5160"));
  p.rect(6, 0, 4, 1, K("#ff6b6b"));
  return p;
}

/** Door through a bottom wall: the cap row plus the 2-row face of the room below; len·16 × 48. */
export function bottomDoor(len: number, open: boolean, theme: Theme): Pix {
  const W = len * 16;
  const c = WALL[theme];
  const p = new Pix(W, 48);
  const fl = ramp(c.floor);
  const post = ramp(c.cap);
  const lintel = ramp(c.capEdge);
  p.rect(0, 0, W, 48, fl.b);
  for (let y = 3; y < 48; y += 4) p.hl(1, W - 2, y, fl.s);
  p.rect(0, 16, 3, 32, post.b);
  p.rect(W - 3, 16, 3, 32, post.b);
  p.vl(0, 16, 47, post.l);
  p.vl(W - 1, 16, 47, post.d);
  p.rect(0, 14, W, 4, lintel.b);
  p.hl(0, W - 1, 14, lintel.l);
  p.hl(0, W - 1, 17, post.d);
  if (open) {
    p.rect(W / 2 - 3, 15, 6, 1, K("#7bd389"));
    const ch = mixC(fl.b, K("#5ad1c8"), 0.5);
    for (const y of [26, 34])
      for (let i = 0; i < 4; i++) {
        p.px(W / 2 - 4 + i, y + i, ch);
        p.px(W / 2 + 3 - i, y + i, ch);
      }
    return p;
  }
  p.rect(2, 2, W - 4, 11, K("#2b313c"));
  for (let x = 4; x < W - 4; x += 4) p.vl(x, 3, 11, K("#3e4655"));
  p.hl(2, W - 3, 2, K("#4a5363"));
  p.rect(3, 18, W - 6, 30, K("#3a404d"));
  hazard(p, 4, 19, W - 8, 28, 8);
  p.hl(4, W - 5, 19, K("#f7d27a"));
  p.vl(W / 2 - 1, 18, 47, K("#1d2129"));
  p.vl(W / 2, 18, 47, K("#4a5160"));
  p.rect(W / 2 - 3, 15, 6, 1, K("#ff6b6b"));
  return p;
}

// ---------------------------------------------------------------- wall decorations (W × 32)

const GLARE = (K("#ffffff") & 0x00ffffff) | (40 << 24);

function spaceView(p: Pix, x: number, y: number, w: number, h: number, seed: number, planet: "mars" | "earth" | null): void {
  p.rect(x, y, w, h, K("#121638"));
  p.dither(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), K("#1a1f4a"));
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 22; i++) p.px(x + Math.floor(r() * w), y + Math.floor(r() * h), r() > 0.8 ? K("#ffffff") : K("#7f88c8"));
  if (planet === "mars") {
    const px = x + w - 7;
    const py = y + 5;
    p.ell(px, py, 3, 3, K("#d0784a"));
    p.px(px - 1, py - 2, K("#f2b48a"));
    p.px(px + 1, py + 1, K("#9c4f33"));
  } else if (planet === "earth") {
    const sub = new Pix(w, h);
    const cx = w * 0.6;
    const cy = h + 14;
    sub.ell(cx, cy, 34, 20, K("#3a78cf"));
    sub.ell(cx - 10, cy - 15, 9, 3, K("#5fae6a"));
    sub.ell(cx + 9, cy - 17, 6, 2, K("#5fae6a"));
    sub.ell(cx + 20, cy - 12, 4, 2, K("#79c07a"));
    sub.ell(cx - 2, cy - 18, 5, 1, K("#eef6ff"));
    sub.ring(cx, cy, 34, 20, K("#a6dcff"));
    p.blit(sub, x, y);
  }
  for (let i = 0; i < Math.min(w, h) - 4; i++) if (i % 3 !== 2) p.px(x + 3 + i, y + h - 3 - i, GLARE);
}

function framedWindow(p: Pix, W: number, seed: number, planet: "mars" | "earth" | null): void {
  const fr = ramp("#7c889a");
  p.rrect(1, 3, W - 2, 22, fr.b, 2);
  p.hl(3, W - 4, 3, fr.l);
  p.hl(2, W - 3, 24, fr.s);
  spaceView(p, 3, 5, W - 6, 18, seed, planet);
  p.rect(2, 25, W - 4, 2, K("#a4afbd"));
  p.hl(2, W - 3, 26, K("#7c889a"));
}

function paper(p: Pix, x: number, y: number, w: number, h: number, bg = "#fbf6ea"): void {
  const pr = ramp(bg);
  p.rect(x, y, w, h, pr.b);
  p.vl(x + w - 1, y + 1, y + h - 1, pr.s);
  p.hl(x + 1, x + w - 1, y + h - 1, pr.s);
  p.px(x + Math.floor(w / 2), y, K("#d9534f"));
}

export function wallDecor(kind: WallDecorKind, W: number): Pix {
  const p = new Pix(W, 32);
  switch (kind) {
    case "board":
      return board(W);
    case "airlock": {
      const cx = W / 2;
      hazard(p, 3, 28, W - 6, 3);
      const rim = ramp("#8f99a8");
      p.ell(cx, 15, 13, 13, rim.s);
      p.ell(cx, 14.5, 12, 12, rim.b);
      p.ring(cx, 14.5, 12, 12, rim.l);
      p.ell(cx, 15, 9, 9, rim.s);
      p.ell(cx, 15, 5, 5, K("#1b2148"));
      p.px(cx - 2, 13, K("#ffffff"));
      p.px(cx + 1, 16, K("#8f97d6"));
      p.px(cx - 3, 12, K("#5c66a8"));
      for (let a = 0; a < 8; a++) p.px(Math.round(cx + Math.cos((a * Math.PI) / 4) * 10.5 - 0.5), Math.round(15 + Math.sin((a * Math.PI) / 4) * 10.5 - 0.5), rim.d);
      p.rect(W - 6, 3, 3, 2, K("#7bd389"));
      return p;
    }
    case "window":
      framedWindow(p, W, W * 7 + 1, W >= 32 ? "mars" : null);
      return p;
    case "window_earth":
      framedWindow(p, W, W * 7 + 3, "earth");
      return p;
    case "poster_dogma":
      paper(p, 2, 4, 12, 17);
      for (let x = 4; x <= 11; x++) {
        p.px(x, 6 + (x % 2), K("#3f7fd1"));
        p.px(x, 8 - (x % 2), K("#e07a3c"));
      }
      p.hl(7, 8, 10, K("#8a8f9c"));
      for (let x = 4; x <= 11; x++) p.px(x, 12 + (x % 2), K("#e07a3c"));
      p.hl(7, 8, 15, K("#8a8f9c"));
      for (const [x, y, c] of [[4, 17, "#7bd389"], [6, 18, "#f2c14e"], [8, 17, "#b28dff"], [10, 18, "#7bd389"]] as const) p.hl(x, x + 1, y, K(c));
      return p;
    case "poster_pcr":
      paper(p, 2, 4, 12, 17);
      p.vl(4, 6, 18, K("#5b5f6e"));
      p.hl(4, 12, 18, K("#5b5f6e"));
      for (const [x, y] of [[5, 17], [6, 17], [7, 17], [8, 16], [9, 15], [10, 13], [10, 12], [11, 10], [11, 9], [12, 7]] as const) p.px(x, y, K("#e0622e"));
      return p;
    case "poster_safety":
      paper(p, 2, 4, 12, 17, "#f3f8ff");
      p.rect(4, 7, 8, 5, K("#3f7fd1"));
      p.rect(5, 8, 2, 2, K("#cfe9ff"));
      p.rect(9, 8, 2, 2, K("#cfe9ff"));
      p.hl(7, 8, 9, K("#2b5ea0"));
      p.hl(4, 11, 15, K("#3f7fd1"));
      p.hl(5, 10, 17, K("#9fb4cf"));
      return p;
    case "clock":
      p.ell(8, 11, 6, 6, K("#4a3e48"));
      p.ell(8, 11, 5, 5, K("#fbf8f0"));
      p.vl(8, 7, 11, K("#3a2e3a"));
      p.hl(8, 10, 11, K("#3a2e3a"));
      for (const [x, y] of [[8, 6], [13, 11], [8, 15], [3, 11]] as const) p.px(x, y, K("#8a7d86"));
      p.px(8, 6, K("#d9534f"));
      return p;
    case "eyewash": {
      const g = ramp("#3fa36b");
      p.rect(3, 5, 10, 10, g.b);
      p.hl(3, 12, 5, g.l);
      p.hl(3, 12, 14, g.s);
      p.hl(5, 10, 9, K("#ffffff"));
      p.hl(6, 9, 8, K("#ffffff"));
      p.hl(6, 9, 10, K("#ffffff"));
      p.hl(7, 8, 9, g.d);
      return p;
    }
    case "pipes": {
      const pipes = [
        { y: 5, c: "#8d97a6" },
        { y: 11, c: "#5fb3a8" },
        { y: 17, c: "#b8754a" },
      ];
      for (const pp of pipes) {
        const r = ramp(pp.c);
        p.hl(0, W - 1, pp.y, r.l);
        p.hl(0, W - 1, pp.y + 1, r.b);
        p.hl(0, W - 1, pp.y + 2, r.s);
        p.hl(0, W - 1, pp.y + 3, r.d);
      }
      for (let x = 6; x < W; x += 16)
        for (const pp of pipes) {
          p.rect(x, pp.y - 1, 2, 6, K("#3a404d"));
          p.px(x, pp.y - 1, K("#5d6575"));
        }
      for (const [x, y] of [[Math.floor(W * 0.3), 4], [Math.floor(W * 0.75), 16]] as const) {
        p.ring(x + 0.5, y + 2.5, 2.5, 2.5, K("#d9534f"));
        p.px(x, y + 2, K("#ff9a8f"));
      }
      return p;
    }
    case "vault": {
      const st = ramp("#7f8a9b");
      p.rect(2, 2, W - 4, 27, st.b);
      p.frame(2, 2, W - 4, 27, st.d);
      p.hl(3, W - 4, 3, st.l);
      for (const [x, y] of [[4, 4], [W - 6, 4], [4, 26], [W - 6, 26]] as const) p.px(x, y, st.h);
      const cx = W / 2;
      p.ring(cx, 15.5, 8, 8, st.d);
      p.ring(cx, 15.5, 7, 7, st.l);
      for (let a = 0; a < 6; a++) p.line(cx - 0.5, 15, cx - 0.5 + Math.cos((a * Math.PI) / 3) * 6, 15 + Math.sin((a * Math.PI) / 3) * 6, st.d);
      p.rect(cx - 2, 14, 3, 3, K("#f2c14e"));
      return p;
    }
    case "dome_window": {
      const fr = ramp("#3a3870");
      const cx = W / 2;
      const glass = new Pix(W, 32);
      glass.ell(cx, 16, W / 2 - 2, 14, 1);
      glass.rect(2, 16, W - 4, 13, 1);
      const view = new Pix(W, 32);
      spaceView(view, 0, 0, W, 32, 77, null);
      for (let x = 0; x < W; x++) {
        const h = 23 + Math.round(Math.sin(x / 5) * 2 + Math.sin(x / 2.3));
        for (let y = h; y < 32; y++) view.px(x, y, y === h ? K("#4fae86") : K("#2f7a64"));
      }
      for (let y = 0; y < 32; y++) for (let x = 0; x < W; x++) if (glass.get(x, y)) p.px(x, y, view.get(x, y));
      p.outline(fr.b);
      p.outline(fr.d);
      p.hl(1, W - 2, 29, fr.l);
      return p;
    }
    case "star_chart": {
      const sx = W / 48;
      p.rect(2, 3, W - 4, 23, K("#7a6236"));
      p.rect(3, 4, W - 6, 21, K("#141838"));
      p.hl(2, W - 3, 3, K("#c9a14a"));
      const stars: Array<[number, number]> = [[8, 8], [15, 13], [22, 9], [30, 15], [38, 7], [12, 20], [26, 21], [40, 20]];
      const links: Array<[number, number]> = [[0, 1], [1, 2], [2, 4], [1, 5], [3, 6], [3, 7], [2, 3]];
      for (const [a, b] of links) p.line(stars[a]![0] * sx, stars[a]![1], stars[b]![0] * sx, stars[b]![1], K("#4f6bb8"));
      for (const [x, y] of stars) {
        p.px(x * sx, y, K("#ffffff"));
        p.px(x * sx + 1, y, K("#9fb2ff"));
      }
      return p;
    }
    case "fish_ladder": {
      const st = ramp("#7e8798");
      const steps = 4;
      const sw = Math.round(W / steps);
      for (let i = 0; i < steps; i++) {
        const top = 6 + i * 5;
        const x0 = i * sw;
        p.rect(x0, top, sw, 32 - top, st.b);
        p.vl(x0, top, 31, st.l);
        p.hl(x0, x0 + sw - 1, top, K("#7fd0ff"));
        p.hl(x0, x0 + sw - 1, top + 1, K("#4aa3d9"));
        if (i < steps - 1) for (let y = top + 2; y < top + 7; y++) p.px(x0 + sw - 1, y, y % 2 ? K("#9fdcff") : K("#4aa3d9"));
      }
      for (const [x, y] of [[Math.round(sw * 0.6), 3], [Math.round(sw * 2.4), 8]] as const) {
        p.hl(x, x + 2, y, K("#f08a7a"));
        p.px(x + 1, y - 1, K("#ffb3a3"));
        p.px(x - 1, y - 1, K("#e06a5a"));
        p.px(x - 1, y + 1, K("#e06a5a"));
      }
      return p;
    }
    case "gate_arch": {
      const gold = ramp("#d8a940");
      const cx = W / 2;
      p.rect(3, 10, 5, 22, gold.b);
      p.rect(W - 8, 10, 5, 22, gold.b);
      p.vl(3, 10, 31, gold.l);
      p.vl(W - 4, 10, 31, gold.d);
      const arch = new Pix(W, 32);
      arch.ell(cx, 14, cx - 3, 12, 1);
      const hole = new Pix(W, 32);
      hole.ell(cx, 15, cx - 8, 9, 1);
      for (let y = 0; y < 16; y++) for (let x = 0; x < W; x++) if (arch.get(x, y) && !hole.get(x, y)) p.px(x, y, y < 5 ? gold.l : gold.b);
      p.rect(8, 15, W - 16, 17, K("#f3e6c4"));
      p.dither(8, 15, W - 16, 17, K("#efe0b6"));
      p.hl(8, W - 9, 31, K("#d9c99f"));
      const label = "padj < 0.05";
      const tw = textWidth(label);
      p.rect(Math.round(cx - tw / 2 - 2), 1, tw + 4, 8, K("#5b3f1c"));
      text(p, label, Math.round(cx - tw / 2), 2, K("#ffe08a"));
      return p;
    }
  }
  return p;
}

// ---------------------------------------------------------------- floor decals

export function decal(kind: DecalKind, W: number, D: number): Pix {
  const p = new Pix(W, D);
  const cx = W / 2;
  const cy = D / 2;
  switch (kind) {
    case "pad":
      p.ring(cx, cy, W / 2 - 1, D / 2 - 1, K("#7fc9bf"));
      p.ring(cx, cy, W / 2 - 2, D / 2 - 2, K("#a6dcd4"));
      for (let a = 0; a < 16; a += 2) {
        const t = (a / 16) * Math.PI * 2;
        p.px(cx + Math.cos(t) * (W / 2 - 7) - 0.5, cy + Math.sin(t) * (D / 2 - 7) - 0.5, K("#8fd2c8"));
      }
      return p;
    case "hazard_box":
      for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) if (x < 2 || y < 2 || x >= W - 2 || y >= D - 2) p.px(x, y, (x + y) % 6 < 3 ? K("#e9b54a") : K("#4a4038"));
      return p;
    case "rug_round": {
      const r = ramp("#7fb0c4");
      p.ell(cx, cy, W / 2 - 1, D / 2 - 1, r.s);
      p.ell(cx, cy, W / 2 - 3, D / 2 - 3, r.b);
      p.ring(cx, cy, W / 2 - 6, D / 2 - 6, r.l);
      p.ring(cx, cy, W / 2 - 10, D / 2 - 9, r.s);
      p.ell(cx, cy, W / 2 - 16, D / 2 - 14, r.l);
      p.ring(cx, cy, W / 2 - 16, D / 2 - 14, mixC(r.l, K("#f2c14e"), 0.5));
      for (let y = Math.floor(cy) - 3; y <= cy + 3; y += 2) {
        p.px(0, y, K("#e8dfc8"));
        p.px(W - 1, y, K("#e8dfc8"));
      }
      return p;
    }
    case "dais":
      p.ell(cx, cy, W / 2 - 1, D / 2 - 1, K("#3d3b7a"));
      p.ring(cx, cy, W / 2 - 1, D / 2 - 1, K("#7d74c9"));
      p.ring(cx, cy, W / 2 - 6, D / 2 - 6, K("#a99be6"));
      p.ring(cx, cy, W / 2 - 11, D / 2 - 11, K("#7d74c9"));
      p.ell(cx, cy, 3, 3, K("#c9bdf5"));
      return p;
    case "holo_pad":
      p.ell(cx, cy, W / 2 - 1, D / 2 - 1, K("#273042"));
      p.ring(cx, cy, W / 2 - 1, D / 2 - 1, K("#5ad1c8"));
      p.ring(cx, cy, W / 2 - 5, D / 2 - 5, K("#3b8a87"));
      p.dither(Math.floor(cx - 8), Math.floor(cy - 3), 16, 6, K("#3f9e9a"));
      return p;
  }
  return p;
}

// ---------------------------------------------------------------- background & markers

export function starfield(S: number): Pix {
  const p = new Pix(S, S);
  p.rect(0, 0, S, S, K("#0c0e24"));
  const r = rng(42);
  for (let i = 0; i < 3; i++) {
    const cx = r() * S;
    const cy = r() * S;
    for (let k = 0; k < 90; k++) {
      const a = r() * Math.PI * 2;
      const d = r() * 14;
      p.px(Math.floor(cx + Math.cos(a) * d + S) % S, Math.floor(cy + Math.sin(a) * d * 0.7 + S) % S, K("#14173a"));
    }
  }
  for (let i = 0; i < 60; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), r() > 0.6 ? K("#6c74b8") : K("#3a4080"));
  for (let i = 0; i < 12; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), K("#e8ecff"));
  for (let i = 0; i < 3; i++) {
    const x = 3 + Math.floor(r() * (S - 6));
    const y = 3 + Math.floor(r() * (S - 6));
    p.px(x, y, K("#ffffff"));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.px(x + dx, y + dy, K("#7f88c8"));
  }
  return p;
}

/** Golden "next objective" marker: a floating diamond. */
export function marker(): Pix {
  const p = new Pix(13, 14);
  const g = ramp("#f2c14e");
  const rows = [
    ".....h.....",
    "....hhl....",
    "...hhlll...",
    "..hhllbbb..",
    ".hllbbbbbs.",
    "hlbbbbbbbss",
    ".lbbbbbbss.",
    "..bbbbbss..",
    "...bbsss...",
    "....sss....",
    ".....s.....",
  ];
  p.stamp(rows, { h: g.h, l: g.l, b: g.b, s: g.s }, 1, 1);
  p.outline(K("#5a3a12"));
  return p;
}

/** Screen-edge pointer toward an off-screen objective (points right; rotated at runtime). */
export function arrow(): Pix {
  const p = new Pix(12, 12);
  const g = ramp("#f2c14e");
  const rows = [
    "....l.....",
    "....ll....",
    "lllllbl...",
    "bbbbbbbb..",
    "bbbbbbbbb.",
    "bbbbbbbbs.",
    "sssssbs...",
    "....ss....",
    "....s.....",
  ];
  p.stamp(rows, { l: g.l, b: g.b, s: g.s }, 1, 1);
  p.outline(K("#5a3a12"));
  return p;
}

/** Floor ring under the station to use next (pulsed by the scene). */
export function ring(): Pix {
  const p = new Pix(20, 10);
  p.ring(10, 5, 9.5, 4.5, K("#f2c14e"));
  p.ring(10, 5, 8.5, 3.5, (K("#ffe08a") & 0x00ffffff) | (130 << 24));
  return p;
}

// ---------------------------------------------------------------- wall-mounted stations

/** The sample-design whiteboard: the 8 tubes sketched in two kits (blue box, orange box). */
export function board(W: number): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#c4cad3");
  p.rect(1, 3, W - 2, 22, fr.b);
  p.hl(1, W - 2, 3, fr.l);
  p.hl(1, W - 2, 24, fr.s);
  p.rect(3, 5, W - 6, 18, K("#fbfbf6"));
  const colors = [K("#2b6cb0"), K("#e0622e")];
  const half = (W - 6) / 2;
  for (let k = 0; k < 2; k++) {
    const x0 = Math.round(3 + k * half + 2);
    const bw = Math.round(half - 6);
    for (let x = x0; x < x0 + bw; x++) if (x % 2 === 0) p.px(x, 7, colors[k]!).px(x, 20, colors[k]!);
    for (let y = 7; y <= 20; y++) if (y % 2 === 0) p.px(x0, y, colors[k]!).px(x0 + bw - 1, y, colors[k]!);
    const step = Math.max(4, Math.floor((bw - 6) / 4));
    for (let i = 0; i < 4; i++) {
      const tx = x0 + 3 + i * step;
      p.vl(tx, 10, 16, colors[k]!);
      p.vl(tx + 2, 10, 16, colors[k]!);
      p.px(tx + 1, 17, colors[k]!);
      p.hl(tx - 1, tx + 3, 10, colors[k]!);
    }
  }
  const mx = Math.round(W / 2);
  p.hl(mx - 2, mx + 2, 13, K("#3f9a5c"));
  p.px(mx + 1, 12, K("#3f9a5c")).px(mx + 1, 14, K("#3f9a5c"));
  p.rect(5, 25, W - 10, 2, K("#9aa6b6"));
  for (const [x, c] of [[mx - 6, "#2b6cb0"], [mx - 1, "#e0622e"], [mx + 4, "#3f9a5c"]] as const) p.hl(x, x + 3, 24, K(c));
  return p;
}

function screen(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, K("#2a2f45"));
  p.rect(x + 1, y + 1, w - 2, h - 2, K("#11152e"));
}

/** The MultiQC wall: a big display of small QC panels; `frame` animates the panels. */
export function screenWall(W: number, frame: number): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#3a3f5c");
  p.rect(1, 1, W - 2, 28, fr.b);
  p.hl(1, W - 2, 1, fr.l);
  p.hl(1, W - 2, 28, fr.d);
  const cols = 4;
  const pw = Math.floor((W - 6) / cols);
  const r = rng(5 + frame);
  for (let row = 0; row < 2; row++)
    for (let c = 0; c < cols; c++) {
      const x = 3 + c * pw;
      const y = 3 + row * 13;
      screen(p, x, y, pw - 2, 12);
      const ix = x + 2;
      const iy = y + 2;
      const iw = pw - 6;
      if (c === 0) {
        for (let b = 0; b < iw; b += 2) {
          const hgt = 2 + Math.floor((Math.sin(b * 0.7 + row) * 0.5 + 0.5) * 5) + (r() > 0.7 ? 1 : 0);
          p.vl(ix + b, iy + 8 - hgt, iy + 7, b === 0 && row === 0 ? K("#f2c14e") : K("#5ad1c8"));
        }
      } else if (c === 1) {
        for (let b = 0; b < iw; b++) p.px(ix + b, iy + 2 + Math.round((b / iw) * 3 + Math.sin(b / 2 + frame) * 0.6), K("#7bd389"));
      } else if (c === 2) {
        for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < iw; xx++) p.px(ix + xx, iy + yy, (xx * 3 + yy * 5 + frame) % 7 < 3 ? K("#9b7cf0") : K("#4b3f8f"));
      } else {
        for (let k = 0; k < 6; k++) p.px(ix + Math.floor(r() * iw), iy + Math.floor(r() * 7), k % 2 ? K("#ff9f5a") : K("#6ec6ff"));
      }
    }
  return p;
}

/** The volcano-plot screen: grey cloud of genes, blue down, orange up, a threshold line. */
export function volcanoScreen(W: number): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#3a3f5c");
  p.rect(1, 2, W - 2, 26, fr.b);
  p.hl(1, W - 2, 2, fr.l);
  screen(p, 3, 4, W - 6, 22);
  const cx = W / 2;
  p.hl(5, W - 6, 18, K("#3a4066"));
  const r = rng(9);
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * (W - 14);
    const y = 24 - Math.abs(x) * 0.42 * (0.6 + r() * 0.6) - r() * 3;
    const c = y < 18 ? (x < 0 ? K("#6ec6ff") : K("#ff9f5a")) : K("#8a8fa8");
    p.px(Math.round(cx + x), Math.round(Math.max(6, y)), c);
  }
  return p;
}
