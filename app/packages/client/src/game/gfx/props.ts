/**
 * Pixel-art furniture and lab equipment in 3/4 top-down view (ADR-0011).
 *
 * All sizes are art pixels (16 per tile). A drawer returns a buffer of
 * (W + 2·pad) × (rise + D + 2) pixels whose floor footprint (W × D) starts at
 * (pad, rise). Objects stand on row rise + D − 2, so their outline takes the
 * footprint's last row and the two rows below it hold the contact shadow;
 * they rise up to `rise` pixels above the footprint's first row. Bodies stay
 * one pixel inside the footprint so `Pix.outline()` has room; small items on
 * worktops are painted on their own layer, outlined separately, and cast a
 * small shadow on the surface they stand on.
 *
 * Light comes from the top-left: lit edges left and on top, shade on the
 * right and below, contact shadows falling down and to the right (drawn
 * translucent, under the prop, inside its canvas).
 *
 * Palettes follow the world bible (§7): the Bench Deck lab is warm white
 * with teal accents, the Flow Deck industrial slate with amber, the
 * Observatory night-sky indigo with brass.
 */
import { PROP_KINDS, type PropKind } from "../map";
import { col, outlineOf, pack, Pix, ramp, rgbaOf, rng, shift, type C, type Ramp } from "./pixel";

export interface Drawer {
  /** Art pixels the sprite extends above the footprint's first row. */
  rise: number;
  /** Extra art pixels on the left and right of the footprint. */
  pad?: number;
  draw: (W: number, D: number) => Pix;
}

/**
 * Animation frame of the texture being painted: 0 is the still picture
 * (every drawer), 1.. are the extra frames of the props in PROP_ANIM. Set
 * only by drawPropFrame / consoleDeskFrame while they paint.
 */
let FRAME = 0;

// ---------------------------------------------------------------- palette

const HEX = {
  benchTop: "#efe8da",
  benchFront: "#b7d0cc",
  kick: "#6a7d83",
  handle: "#56666c",
  white: "#f1eee6",
  cool: "#e4ecee",
  steel: "#b6c0c9",
  steelDark: "#6e7886",
  wood: "#b8804f",
  woodDark: "#8a5a3b",
  woodBack: "#5e3a29",
  slate: "#566275",
  slateDark: "#3c4555",
  navy: "#2c3246",
  screen: "#1f3f4a",
  screenGlow: "#5ad1c8",
  teal: "#4fb8ad",
  orange: "#f08a4b",
  pink: "#f2a0b5",
  purple: "#9b87d6",
  blue: "#5b9bd5",
  yellow: "#f2c14e",
  green: "#78c07a",
  red: "#d9574f",
  glass: "#cde8f0",
  amber: "#b8682e",
  amberLamp: "#ffb347",
  indigo: "#3b3a78",
  brass: "#d2a84a",
  leaf: "#5fa25c",
  pot: "#e6dccb",
  soil: "#5a3d2b",
  led: "#7bf0a8",
};
const c = (hex: string): C => col(hex);
const R = (hex: string): Ramp => ramp(hex);
/**
 * The only translucent alpha levels props use (the art bible allows four per
 * texture): soft fringe, far shadow and glow, contact shadow, mist and sparkle.
 */
const A = { soft: 32, far: 62, near: 120, mist: 176 } as const;
const WHITE_A = (a: number): C => col("#ffffff", a);

// ---------------------------------------------------------------- tiny pixel digits (3 × 5)

const GLYPHS: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  "-": ["000", "000", "111", "000", "000"],
  ".": ["0", "0", "0", "0", "1"],
  "°": ["11", "11", "00", "00", "00"],
  C: ["111", "100", "100", "100", "111"],
};

/** Paint `text` (digits, '-', '.', '°', 'C') in a 3 × 5 pixel font with its top-left at (x, y). */
function digits(p: Pix, text: string, x: number, y: number, color: C): void {
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch];
    if (!g) {
      cx += 4;
      continue;
    }
    g.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === "1") p.px(cx + i, y + j, color);
    });
    cx += g[0]!.length + 1;
  }
}

// ---------------------------------------------------------------- shadows (light from the top-left)

const INK_HEX = "#2a1c26";
const shade = (a: number): C => col(INK_HEX, a);
/** Right under a base; the softer band beyond it; the faint outer fringe. */
const SH_NEAR = shade(A.near);
const SH_FAR = shade(A.far);
const SH_SOFT = shade(A.soft);

const inkCache = new Map<number, C>();
/**
 * Outline colour for a pixel of colour `t`: `outlineOf`, snapped to a coarse
 * grid of dark tints so busy worktops keep a small palette (pixel art uses a
 * handful of outline inks, not one per neighbouring colour).
 */
function ink(t: C): C {
  const [r, g, b] = rgbaOf(outlineOf(t));
  const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
  let o = inkCache.get(key);
  if (o === undefined) {
    o = pack((r >> 4) * 16 + 6, (g >> 4) * 16 + 6, (b >> 4) * 16 + 6);
    inkCache.set(key, o);
  }
  return o;
}

/** Paint shadows on a layer under `p` (translucent pixels stay translucent over the floor). */
function withShadow(p: Pix, paint: (S: Pix) => void): Pix {
  const S = new Pix(p.w, p.h);
  paint(S);
  S.blit(p, 0, 0);
  return S;
}

/**
 * Contact shadow of a box-shaped base whose outer columns (outline included)
 * are x0…x1 and whose outline row is `yo`: a dark band under the front edge
 * and a strip `depth` rows deep down the right side, each with a softer band.
 */
function boxSh(S: Pix, x0: number, x1: number, yo: number, depth: number): void {
  S.hl(x0 + 1, x1 + 1, yo + 1, SH_NEAR);
  S.vl(x1 + 1, yo - depth + 2, yo + 1, SH_NEAR);
  S.px(x1 + 1, yo - depth + 1, SH_FAR);
  S.hl(x0 + 2, x1 + 2, yo + 2, SH_FAR);
  S.vl(x1 + 2, yo - depth + 3, yo + 2, SH_FAR);
}

/** A soft oval floor shadow with a darker core, leaning right. */
function ovalSh(S: Pix, cx: number, cy: number, rx: number, ry: number): void {
  S.ell(cx + 1, cy, rx, ry, SH_SOFT);
  S.ell(cx + 0.5, cy, Math.max(1, rx - 1.5), Math.max(0.6, ry - 0.5), SH_FAR);
  S.ell(cx + 0.5, cy, Math.max(1, rx * 0.55), Math.max(0.5, ry * 0.4), SH_NEAR);
}

/** A small dark pad under a foot `w` pixels wide whose outline row is `yo`. */
function footSh(S: Pix, x: number, w: number, yo: number): void {
  S.hl(x - 1, x + w, yo + 1, SH_NEAR);
  S.px(x + w + 1, yo + 1, SH_FAR);
  S.px(x + w, yo, SH_NEAR);
  S.px(x + w + 1, yo, SH_FAR);
}

// ---------------------------------------------------------------- primitives

/** New buffer for a prop and the coordinates of its footprint's left column and of the row objects stand on. */
function canvas(W: number, D: number, rise: number, pad: number): { p: Pix; x0: number; yb: number } {
  return { p: new Pix(W + 2 * pad, rise + D + 2), x0: pad, yb: rise + D - 2 };
}

/**
 * Paint small objects on their own layer, outline them, and lay them on `p`.
 * Each casts a one-pixel shadow down and to the right on the surface under it
 * (only next to its lowest two rows, so tall items do not smear the wall).
 */
function items(p: Pix, draw: (L: Pix) => void): void {
  const L = new Pix(p.w, p.h);
  draw(L);
  L.outline(ink);
  const solid = (x: number, y: number) => L.get(x, y) >>> 24 === 255;
  const marks: number[] = [];
  for (let y = 1; y < p.h; y++)
    for (let x = 1; x < p.w; x++)
      if (!solid(x, y) && solid(x - 1, y - 1) && !solid(x - 1, y + 1) && p.get(x, y) >>> 24 === 255) marks.push(x, y);
  const sh = shade(A.far);
  for (let i = 0; i < marks.length; i += 2) p.px(marks[i]!, marks[i + 1]!, sh);
  p.blit(L, 0, 0);
}

/**
 * A box in 3/4 view: a top face `td` rows deep above a front face `h` rows
 * tall whose last row is `yb`; it spans x … x + w − 1. Returns the first
 * row of the top face.
 */
function box(p: Pix, x: number, yb: number, w: number, h: number, td: number, top: Ramp, front: Ramp): number {
  const y0 = yb - h - td + 1;
  p.rect(x, y0, w, td, top.b);
  p.hl(x, x + w - 1, y0, top.s);
  p.vl(x, y0 + 1, y0 + td - 1, top.l);
  p.vl(x + w - 1, y0 + 1, y0 + td - 1, top.s);
  p.hl(x + 1, x + w - 2, y0 + td - 1, top.l);
  p.px(x, y0 + td - 1, top.h);
  p.rect(x, yb - h + 1, w, h, front.b);
  p.hl(x, x + w - 1, yb - h + 1, front.s);
  p.vl(x, yb - h + 2, yb - 1, front.l);
  p.vl(x + w - 1, yb - h + 1, yb, front.s);
  p.hl(x, x + w - 1, yb, front.d);
  return y0;
}

/** A bevelled panel (lit top-left, shaded bottom-right) with an optional handle: h = drawer pull, l/r = door handle on that side. */
function panel(p: Pix, x0: number, y0: number, x1: number, y1: number, f: Ramp, handle: "h" | "l" | "r" | "-"): void {
  p.hl(x0, x1, y0, f.l);
  p.vl(x0, y0, y1, f.l);
  p.hl(x0 + 1, x1, y1, f.s);
  p.vl(x1, y0 + 1, y1, f.s);
  const hd = c(HEX.handle);
  const hh = c("#a9b4ba");
  const my = Math.floor((y0 + y1) / 2);
  if (handle === "h") {
    const hx = Math.floor((x0 + x1) / 2) - 1;
    p.hl(hx, hx + 2, my, hd);
    p.px(hx, my, hh);
  } else if (handle !== "-") {
    const hx = handle === "l" ? x0 + 2 : x1 - 2;
    p.vl(hx, my - 1, my + 1, hd);
    p.px(hx, my - 1, hh);
  }
}

/**
 * Cabinet fronts between rows y0…y1, one unit per ~16 pixels. `pattern`
 * gives each unit: l / r = a door with its handle on that side, w = two
 * drawers, o = an open bay with boxes stored under the worktop.
 */
function cabinets(p: Pix, x: number, w: number, y0: number, y1: number, f: Ramp, pattern: string): void {
  const n = Math.max(1, Math.round(w / 16));
  const uw = Math.floor(w / n);
  for (let i = 0; i < n; i++) {
    const ux = x + i * uw;
    const ww = i === n - 1 ? w - uw * (n - 1) : uw;
    if (i < n - 1) p.vl(ux + ww - 1, y0, y1, f.d);
    const a = ux + 1;
    const b = ux + ww - 2;
    const kind = pattern[i % pattern.length];
    if (kind === "w" && y1 - y0 >= 5) {
      const mid = y0 + Math.ceil((y1 - y0 + 1) / 2) - 1;
      panel(p, a, y0, b, mid, f, "h");
      panel(p, a, mid + 1, b, y1, f, "h");
    } else if (kind === "o") {
      // an open bay: dark recess, a lit shelf lip, two boxes stored inside
      p.rect(a, y0, b - a + 1, y1 - y0 + 1, shift(f.d, -0.12));
      p.hl(a, b, y0, shift(f.d, -0.22));
      const bx = R("#c9b48a");
      p.rect(a + 1, y1 - 3, 5, 4, bx.b);
      p.hl(a + 1, a + 5, y1 - 3, bx.l);
      p.vl(a + 5, y1 - 2, y1, bx.s);
      p.rect(a + 7, y1 - 2, 4, 3, c("#e8eef2"));
      p.hl(a + 7, a + 10, y1 - 2, c("#fbfdff"));
      p.px(a + 8, y1 - 1, c(HEX.blue));
    } else panel(p, a, y0, b, y1, f, kind === "l" ? "l" : "r");
  }
}

/** Diagonal light streaks across a glass pane (a wide band and a thin one), translucent white. */
function glare(p: Pix, x: number, y: number, w: number, h: number, at: number, a = 100): void {
  const hi = WHITE_A(a);
  const lo = WHITE_A(Math.round(a * 0.55));
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = i + j - at;
      if (k >= 0 && k <= 2) p.px(x + i, y + j, hi);
      else if (k === 5) p.px(x + i, y + j, lo);
    }
}

/** A tiny screw head: dark slot with a lit rim pixel. */
function screw(p: Pix, x: number, y: number, r: Ramp): void {
  p.px(x, y, r.s);
  p.px(x - 1, y - 1, r.h);
}

/** An LED with a lighter centre pixel and a faint halo on the surface around it. */
function led(p: Pix, x: number, y: number, hex: string): void {
  p.px(x, y, c(hex));
  p.px(x + 1, y, col(hex, A.near));
  p.px(x - 1, y, col(hex, A.far));
  p.px(x, y - 1, col(hex, A.far));
}

const BAYER = [0, 2, 3, 1];

/**
 * A shaded sphere (light from the top-left, in front) in five tones of
 * `rp`, lightly dithered at the steps. `tint` may recolour a pixel given its
 * tone level 0–4; `rim` lights the lower-right edge (reflected light).
 */
function sphere(p: Pix, cx: number, cy: number, r: number, rp: Ramp, tint?: (x: number, y: number, lvl: number) => C | 0, rim?: C): void {
  const tones = [rp.d, rp.s, rp.b, rp.l, rp.h];
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = (x + 0.5 - cx) / r;
      const dy = (y + 0.5 - cy) / r;
      const d2 = dx * dx + dy * dy;
      if (d2 > 1) continue;
      const nz = Math.sqrt(1 - d2);
      const i = -0.5 * dx - 0.62 * dy + 0.6 * nz + (BAYER[(x & 1) + 2 * (y & 1)]! / 4 - 0.375) * 0.12;
      const lvl = i > 0.86 ? 4 : i > 0.6 ? 3 : i > 0.3 ? 2 : i > 0.02 ? 1 : 0;
      let cc = tones[lvl]!;
      const t = tint?.(x, y, lvl);
      if (t) cc = t;
      if (rim && d2 > 0.78 && dx > 0.3 && dy > -0.35 && lvl <= 1) cc = rim;
      p.px(x, y, cc);
    }
}

/** Tone of column i of n across a vertical cylinder lit from the left (a reflected rim on the far right). */
function cylTone(i: number, n: number, rp: Ramp, rim?: C): C {
  const u = (i + 0.5) / n;
  if (u < 0.12) return rp.l;
  if (u < 0.3) return rp.h;
  if (u < 0.42) return rp.l;
  if (u < 0.62) return rp.b;
  if (u < 0.8) return rp.s;
  if (u < 0.92 || !rim) return rp.d;
  return rim;
}

/** Light the upper-left edge of a filled ellipse: the outer ring in `hi`, the ring inside it in `lo`. */
function litRim(p: Pix, cx: number, cy: number, rx: number, ry: number, hi: C, lo: C): void {
  for (let y = Math.floor(cy - ry); y <= cy; y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx * 0.4); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1.0001 || -dx * 0.6 - dy < 0.35) continue;
      const din = ((x + 0.5 - cx) / (rx - 1.2)) ** 2 + ((y + 0.5 - cy) / (ry - 1.2)) ** 2;
      const din2 = ((x + 0.5 - cx) / (rx - 2.4)) ** 2 + ((y + 0.5 - cy) / (ry - 2.4)) ** 2;
      if (din > 1) p.px(x, y, hi);
      else if (din2 > 1 && -dx * 0.6 - dy > 0.6) p.px(x, y, lo);
    }
}

// ---------------------------------------------------------------- lab bench

/**
 * Lab bench: a worktop `td` rows deep (back edge in shade, lit lip, rounded
 * slab edge) over cabinets `h` rows tall (see `cabinets`) and a recessed kick
 * plate; its last row is `yb`. Returns the worktop's first row.
 */
function bench(p: Pix, x: number, yb: number, w: number, td: number, h: number, pattern: string, seed: number): number {
  const top = R(HEX.benchTop);
  const front = R(HEX.benchFront);
  const kick = R(HEX.kick);
  const y0 = yb - h - td + 1;
  const fy = y0 + td;
  p.rect(x, y0, w, td, top.b);
  p.hl(x, x + w - 1, y0, top.s);
  p.vl(x, y0 + 1, fy - 1, top.l);
  p.vl(x + w - 1, y0 + 1, fy - 1, top.s);
  p.hl(x + 1, x + w - 2, fy - 1, top.h);
  // wear: small scuffs and a few lighter polish marks
  const r = rng(seed * 7 + w);
  for (let i = 0; i < Math.round((w * td) / 90); i++) {
    const sx = x + 2 + Math.floor(r() * (w - 5));
    const sy = y0 + 2 + Math.floor(r() * Math.max(1, td - 4));
    if (r() < 0.55) p.hl(sx, sx + 1, sy, shift(HEX.benchTop, -0.04));
    else p.px(sx, sy, top.l);
  }
  // the slab's front edge, then the cabinets in its shadow
  p.hl(x, x + w - 1, fy, top.l);
  p.hl(x, x + w - 1, fy + 1, top.s);
  p.px(x + w - 1, fy, top.s);
  const cy1 = yb - 2;
  p.rect(x, fy + 2, w, cy1 - fy - 1, front.b);
  p.hl(x, x + w - 1, fy + 2, front.d);
  p.vl(x + w - 1, fy + 3, cy1, front.s);
  cabinets(p, x, w, fy + 3, cy1, front, pattern);
  // recessed kick plate (the cabinets overhang it)
  p.rect(x + 1, yb - 1, w - 2, 2, kick.b);
  p.hl(x + 1, x + w - 2, yb - 1, kick.s);
  return y0;
}

// ---------------------------------------------------------------- worktop items (painted on an item layer)

type BottleKind = "white" | "amber" | "glass";

/** A 4-px reagent bottle: cap, neck, shoulders, label band, and in clear glass the liquid level. */
function bottle(L: Pix, x: number, yb: number, kind: BottleKind, cap: string, liquid = "#8fcbe6"): void {
  const B = R(kind === "white" ? "#f4f2ec" : kind === "amber" ? HEX.amber : HEX.glass);
  const K = R(cap);
  L.hl(x + 1, x + 2, yb - 8, K.l);
  L.px(x + 2, yb - 8, K.b);
  L.hl(x + 1, x + 2, yb - 7, K.s);
  L.hl(x + 1, x + 2, yb - 6, B.s);
  L.rect(x, yb - 5, 4, 6, B.b);
  L.hl(x + 1, x + 2, yb - 5, B.l);
  if (kind === "glass") {
    const Q = R(liquid);
    L.rect(x, yb - 2, 4, 3, Q.b);
    L.hl(x, x + 3, yb - 2, Q.l);
    L.vl(x + 3, yb - 1, yb, Q.s);
    L.vl(x + 3, yb - 4, yb - 3, B.s);
  } else {
    L.vl(x + 3, yb - 4, yb, B.s);
    L.hl(x, x + 2, yb - 3, c("#fbf7ee"));
    L.hl(x, x + 2, yb - 2, kind === "white" ? K.b : c("#e9e2d2"));
    L.px(x + 3, yb - 3, c("#d9d2c2"));
  }
  L.vl(x, yb - 4, yb - 1, kind === "amber" ? B.l : B.h);
  L.hl(x, x + 3, yb, kind === "glass" ? R(liquid).s : B.s);
}

/** A 3-px bottle for crowded shelves: cap, body, label or liquid. */
function vial(L: Pix, x: number, yb: number, kind: BottleKind, cap: string, h = 5): void {
  const B = R(kind === "white" ? "#f4f2ec" : kind === "amber" ? HEX.amber : HEX.glass);
  const K = R(cap);
  L.hl(x, x + 2, yb - h, K.b);
  L.px(x, yb - h, K.l);
  L.rect(x, yb - h + 1, 3, h, B.b);
  L.vl(x, yb - h + 1, yb, B.l);
  L.vl(x + 2, yb - h + 1, yb, B.s);
  if (kind === "glass") L.hl(x, x + 2, yb - 1, c("#8fcbe6"));
  else L.hl(x, x + 1, yb - Math.floor(h / 2), kind === "amber" ? c("#f3ead8") : K.l);
}

/** A pipette stand: base plate, post and rail with three pipettes (coloured plungers, white bodies, thin shafts). */
function pipetteStand(L: Pix, x: number, yb: number): void {
  const s = R("#7d8796");
  L.rect(x, yb - 1, 11, 2, s.b);
  L.hl(x, x + 10, yb - 1, s.l);
  L.hl(x + 1, x + 10, yb, s.s);
  L.vl(x, yb - 12, yb - 2, s.b);
  L.vl(x + 1, yb - 12, yb - 2, s.s);
  L.px(x, yb - 12, s.h);
  L.hl(x + 1, x + 10, yb - 10, s.b);
  L.hl(x + 2, x + 10, yb - 9, s.d);
  for (const [i, top, len] of [[3, HEX.yellow, 9], [6, HEX.blue, 10], [9, HEX.orange, 8]] as const) {
    const px = x + i - 1;
    L.vl(px, yb - 13, yb - 12, c(top));
    L.px(px + 1, yb - 12, shift(top, -0.15));
    L.vl(px, yb - 11, yb - 13 + len - 3, c("#f6f6f2"));
    L.vl(px + 1, yb - 11, yb - 13 + len - 3, c("#cbd0d6"));
    L.vl(px, yb - 13 + len - 2, yb - 13 + len, c("#9aa3ad"));
  }
}

/** A pipette lying on the worktop, tip to the right. */
function pipetteLying(L: Pix, x: number, yb: number, cap: string): void {
  L.hl(x, x + 1, yb, c(cap));
  L.hl(x + 2, x + 6, yb, c("#f6f6f2"));
  L.hl(x + 2, x + 6, yb + 1, c("#cbd0d6"));
  L.hl(x + 7, x + 9, yb + 1, c("#9aa3ad"));
}

/** Tubes in a rack: coloured caps, clear bodies, a rack whose front shows the rows of holes. */
function tubeRackItem(L: Pix, x: number, yb: number, caps: string[]): void {
  const n = caps.length;
  const w = n * 3 + 1;
  const r = R("#8fb4d6");
  caps.forEach((cap, i) => {
    const tx = x + 1 + i * 3;
    const K = R(cap);
    L.px(tx, yb - 7, K.l);
    L.px(tx + 1, yb - 7, K.b);
    L.hl(tx, tx + 1, yb - 6, K.s);
    L.px(tx, yb - 5, c("#f6f8fb"));
    L.px(tx + 1, yb - 5, c("#d4dbe6"));
    L.px(tx, yb - 4, K.l);
    L.px(tx + 1, yb - 4, K.b);
  });
  L.rect(x, yb - 3, w, 4, r.b);
  L.hl(x, x + w - 1, yb - 3, r.h);
  L.hl(x + 1, x + w - 1, yb, r.s);
  L.vl(x + w - 1, yb - 2, yb, r.s);
  for (let i = 0; i < n; i++) L.px(x + 1 + i * 3, yb - 1, r.s);
}

function iceBucket(L: Pix, x: number, yb: number): void {
  const b = R("#4f8fd6");
  // ice heaped above the rim, tubes stuck in it
  for (const [i, tc] of [[3, HEX.pink], [6, HEX.orange], [8, HEX.teal]] as const) {
    L.vl(x + i, yb - 8, yb - 6, c("#f6f8fb"));
    L.px(x + i, yb - 8, c(tc));
  }
  L.hl(x + 2, x + 9, yb - 6, c("#f4fbff"));
  L.hl(x + 1, x + 10, yb - 5, c("#e2f1fa"));
  for (const i of [2, 5, 9]) L.px(x + i, yb - 6, c("#cfe6f4"));
  L.px(x + 4, yb - 5, c("#ffffff"));
  // the bucket: lit rim, front face, shaded right side and base
  L.hl(x, x + 11, yb - 4, b.l);
  L.rect(x, yb - 3, 12, 4, b.b);
  L.vl(x, yb - 3, yb - 1, b.l);
  L.vl(x + 11, yb - 3, yb, b.s);
  L.hl(x + 1, x + 11, yb, b.s);
  L.hl(x + 3, x + 7, yb - 2, c("#fbfdff"));
}

function vortex(L: Pix, x: number, yb: number): void {
  const g = R("#dfe3e8");
  // the rubber cup with a tube pressed in it
  L.px(x + 3, yb - 8, c(HEX.pink));
  L.vl(x + 3, yb - 7, yb - 6, c("#f6f8fb"));
  L.hl(x + 1, x + 5, yb - 5, c("#3a3f4a"));
  L.px(x + 1, yb - 5, c("#5c6372"));
  L.hl(x + 2, x + 4, yb - 4, c("#2c3038"));
  L.rect(x, yb - 3, 7, 4, g.b);
  L.hl(x, x + 6, yb - 3, g.h);
  L.vl(x + 6, yb - 2, yb, g.s);
  L.hl(x + 1, x + 6, yb, g.s);
  L.px(x + 1, yb - 1, c(HEX.steelDark));
  L.px(x + 5, yb - 1, c(HEX.led));
}

function miniFuge(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  // clear domed lid over the rotor
  L.hl(x + 2, x + 5, yb - 6, c("#d7ecf5"));
  L.hl(x + 1, x + 6, yb - 5, c("#bcdbe6"));
  L.px(x + 2, yb - 6, c("#ffffff"));
  L.hl(x + 3, x + 4, yb - 5, c("#7d8a99"));
  L.rect(x, yb - 4, 8, 5, w.b);
  L.hl(x, x + 7, yb - 4, w.h);
  L.vl(x + 7, yb - 3, yb, w.s);
  L.hl(x + 1, x + 7, yb, w.s);
  L.hl(x + 1, x + 6, yb - 3, w.s);
  L.px(x + 2, yb - 1, c(HEX.blue));
}

function magRack(L: Pix, x: number, yb: number): void {
  const b = R("#3b5b9c");
  for (let i = 0; i < 3; i++) {
    const tx = x + 1 + i * 3;
    L.hl(tx, tx + 1, yb - 7, c(HEX.pink));
    L.px(tx + 1, yb - 7, shift(HEX.pink, -0.15));
    L.px(tx, yb - 6, c("#f6f8fb"));
    L.px(tx + 1, yb - 6, c("#d4dbe6"));
    L.px(tx, yb - 5, c("#8a6a4a"));
    L.px(tx + 1, yb - 5, c("#6d5038"));
  }
  L.rect(x, yb - 4, 9, 5, b.b);
  L.hl(x, x + 8, yb - 4, b.h);
  L.vl(x + 8, yb - 3, yb, b.s);
  L.hl(x, x + 8, yb, b.s);
  // the magnet strip
  L.hl(x + 1, x + 7, yb - 2, c("#d6dee8"));
  L.px(x + 1, yb - 2, c("#ffffff"));
}

/** A tip box: closed (coloured lid) or open (a grid of tips). */
function tipBox(L: Pix, x: number, yb: number, lid: string, open: boolean): void {
  const l = R(lid);
  L.rect(x, yb - 3, 8, 4, c("#e8eef2"));
  L.vl(x + 7, yb - 3, yb, c("#c5cfd6"));
  L.hl(x, x + 7, yb, c("#c5cfd6"));
  if (open) {
    L.rect(x, yb - 5, 8, 2, c("#f4f7fa"));
    for (let i = 0; i < 4; i++) {
      L.px(x + 1 + i * 2, yb - 5, l.b);
      L.px(x + i * 2, yb - 4, l.s);
    }
  } else {
    L.rect(x, yb - 5, 8, 2, l.b);
    L.hl(x, x + 7, yb - 5, l.l);
    L.px(x, yb - 5, l.h);
    for (let i = 1; i < 7; i += 2) L.px(x + i, yb - 4, l.s);
  }
  L.hl(x + 1, x + 4, yb - 2, c("#fbfdff"));
}

function gloveBox(L: Pix, x: number, yb: number): void {
  const p = R(HEX.purple);
  L.hl(x + 2, x + 4, yb - 5, c("#fbfbff"));
  L.px(x + 3, yb - 6, c("#fbfbff"));
  L.px(x + 4, yb - 5, c("#dcd8f0"));
  L.rect(x, yb - 4, 8, 5, p.b);
  L.hl(x, x + 7, yb - 4, p.l);
  L.hl(x + 2, x + 5, yb - 4, p.d);
  L.vl(x + 7, yb - 3, yb, p.s);
  L.hl(x + 1, x + 7, yb, p.s);
  L.hl(x + 1, x + 3, yb - 2, c("#e9e2f8"));
}

function beaker(L: Pix, x: number, yb: number, liquid: string): void {
  const Q = R(liquid);
  L.rect(x, yb - 5, 5, 6, c(HEX.glass));
  L.hl(x - 1, x, yb - 5, c("#e9f6fb"));
  L.hl(x + 1, x + 4, yb - 5, c("#e9f6fb"));
  L.rect(x, yb - 2, 5, 3, Q.b);
  L.hl(x, x + 4, yb - 2, Q.l);
  L.vl(x + 4, yb - 1, yb, Q.s);
  L.vl(x + 4, yb - 4, yb - 3, c("#a9cad6"));
  L.px(x + 3, yb - 4, c("#93b4c2"));
  L.vl(x + 1, yb - 4, yb - 3, c("#ffffff"));
}

function flask(L: Pix, x: number, yb: number, liquid: string): void {
  const g = c(HEX.glass);
  const Q = R(liquid);
  L.hl(x + 2, x + 4, yb - 8, c("#e9f6fb"));
  L.rect(x + 2, yb - 7, 3, 3, g);
  L.hl(x + 1, x + 5, yb - 4, g);
  L.hl(x, x + 6, yb - 3, g);
  L.rect(x, yb - 2, 7, 3, Q.b);
  L.hl(x, x + 6, yb - 2, Q.l);
  L.vl(x + 6, yb - 2, yb, Q.s);
  L.hl(x + 1, x + 6, yb, Q.s);
  L.px(x + 4, yb - 6, c("#a9cad6"));
  L.vl(x + 2, yb - 6, yb - 5, c("#ffffff"));
  L.px(x + 1, yb - 1, Q.h);
}

/** An upright microscope: wide foot with the lamp, curved arm, stage with a slide, turret, head and eyepieces. */
function microscope(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  const d = R("#3a4256");
  L.rect(x, yb - 1, 10, 2, w.b);
  L.hl(x, x + 9, yb - 1, w.h);
  L.hl(x + 1, x + 9, yb, w.s);
  L.px(x + 3, yb - 1, c("#ffe9a6"));
  // arm
  L.rect(x + 6, yb - 11, 2, 10, w.b);
  L.vl(x + 8, yb - 10, yb - 2, w.s);
  L.vl(x + 6, yb - 10, yb - 2, w.l);
  L.px(x + 8, yb - 5, c(HEX.steelDark));
  L.px(x + 9, yb - 5, c(HEX.steel));
  // stage and slide
  L.hl(x + 1, x + 7, yb - 5, d.b);
  L.hl(x + 1, x + 7, yb - 4, d.s);
  L.hl(x + 2, x + 4, yb - 6, c("#e6f4f8"));
  L.px(x + 3, yb - 6, c("#e88aa8"));
  // turret and objectives
  L.hl(x + 3, x + 5, yb - 8, c(HEX.steel));
  L.px(x + 3, yb - 7, c(HEX.steelDark));
  L.px(x + 5, yb - 7, c(HEX.steelDark));
  // head and eyepieces
  L.rect(x + 2, yb - 11, 6, 3, w.b);
  L.hl(x + 2, x + 7, yb - 11, w.h);
  L.hl(x + 3, x + 7, yb - 9, w.s);
  L.px(x + 3, yb - 12, d.b);
  L.px(x + 2, yb - 13, d.l);
  L.px(x + 5, yb - 12, d.b);
  L.px(x + 4, yb - 13, d.l);
}

function laptop(L: Pix, x: number, yb: number): void {
  const bez = R("#2c3246");
  L.rect(x + 1, yb - 8, 9, 7, bez.b);
  L.hl(x + 1, x + 9, yb - 8, bez.l);
  L.rect(x + 2, yb - 7, 7, 5, c(HEX.screen));
  for (const [i, h] of [[3, 1], [4, 3], [5, 2], [7, 4]] as const) L.vl(x + i, yb - 3 - h + 1, yb - 3, c(HEX.screenGlow));
  L.px(x + 2, yb - 7, c("#3f6f78"));
  L.px(x + 3, yb - 7, c("#2f5a64"));
  L.rect(x, yb - 1, 11, 2, c("#c9d1d9"));
  L.hl(x, x + 10, yb - 1, c("#e2e8ee"));
  for (let i = 2; i < 9; i += 2) L.px(x + i, yb, c("#aeb7c1"));
}

function notebook(L: Pix, x: number, yb: number, cover = HEX.green): void {
  const k = R(cover);
  L.rect(x, yb - 3, 8, 4, c("#fbf6e9"));
  L.vl(x, yb - 3, yb, k.b);
  L.vl(x + 1, yb - 3, yb, k.s);
  L.hl(x + 3, x + 6, yb - 2, c("#c9c2b2"));
  L.hl(x + 3, x + 5, yb, c("#c9c2b2"));
  L.vl(x + 7, yb - 3, yb, c("#e6dcc6"));
  // a pen across it
  L.line(x + 4, yb - 4, x + 7, yb - 1, c("#3b5b9c"));
}

/** A thermocycler: white base with display, vents and LED; a coloured heated lid with latch, or the lid raised over the well block. */
function thermocycler(L: Pix, x: number, yb: number, accent: string, open: boolean): void {
  const w = R("#eceef0");
  const a = R(accent);
  L.rect(x, yb - 5, 13, 6, w.b);
  L.vl(x, yb - 5, yb - 1, w.l);
  L.vl(x + 12, yb - 5, yb, w.s);
  L.hl(x + 1, x + 12, yb, w.s);
  L.rect(x + 2, yb - 4, 5, 3, c(HEX.screen));
  L.hl(x + 3, x + 5, yb - 3, c(HEX.screenGlow));
  L.px(x + 3, yb - 2, c(HEX.screenGlow));
  for (const vx of [9, 11]) L.vl(x + vx, yb - 4, yb - 2, w.s);
  L.px(x + 8, yb - 2, c(open ? HEX.yellow : HEX.led));
  if (open) {
    // lid raised at the back, its grey heating plate facing us; the silver well block with tubes
    L.rect(x + 1, yb - 12, 11, 5, a.s);
    L.hl(x + 1, x + 11, yb - 12, a.l);
    L.rect(x + 2, yb - 11, 9, 3, c("#9aa3ad"));
    L.hl(x + 2, x + 10, yb - 11, c("#b9c1ca"));
    L.rect(x + 1, yb - 7, 11, 2, c("#c9d1d9"));
    for (let i = 0; i < 5; i++) {
      L.px(x + 2 + i * 2, yb - 7, c("#7d8794"));
      L.px(x + 3 + i * 2, yb - 6, c("#7d8794"));
    }
    for (const [i, tc] of [[2, HEX.orange], [4, HEX.orange], [6, HEX.teal], [8, HEX.teal]] as const) L.px(x + i, yb - 8, c(tc));
  } else {
    L.rect(x, yb - 9, 13, 4, a.b);
    L.hl(x + 1, x + 11, yb - 9, a.h);
    L.vl(x, yb - 8, yb - 6, a.l);
    L.vl(x + 12, yb - 8, yb - 6, a.s);
    L.hl(x, x + 12, yb - 6, a.s);
    L.hl(x + 5, x + 7, yb - 7, c("#3a3f4a"));
    L.px(x + 5, yb - 7, c("#6c7282"));
  }
}

/** The size-trace instrument: a white unit with a screen showing a peak, a sample bay and a status light. */
function qcInstrument(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  L.rect(x, yb - 9, 14, 10, w.b);
  L.hl(x, x + 13, yb - 9, w.h);
  L.vl(x, yb - 8, yb - 1, w.l);
  L.vl(x + 13, yb - 8, yb, w.s);
  L.hl(x + 1, x + 13, yb, w.s);
  L.rect(x + 2, yb - 7, 6, 5, c(HEX.screen));
  L.hl(x + 2, x + 7, yb - 3, c("#2f5a64"));
  L.line(x + 3, yb - 3, x + 4, yb - 6, c(HEX.screenGlow));
  L.line(x + 5, yb - 5, x + 6, yb - 3, c(HEX.screenGlow));
  L.rect(x + 9, yb - 6, 3, 4, c("#cfd7de"));
  L.hl(x + 9, x + 11, yb - 6, c("#3a3f4a"));
  L.px(x + 10, yb - 4, c(HEX.blue));
  L.px(x + 11, yb - 8, c(HEX.led));
}

function qubit(L: Pix, x: number, yb: number): void {
  const g = R("#cfd6dd");
  L.hl(x + 4, x + 6, yb - 5, c("#3a3f4a"));
  L.px(x + 4, yb - 5, c("#5c6372"));
  L.rect(x, yb - 4, 8, 5, g.b);
  L.hl(x, x + 7, yb - 4, g.h);
  L.vl(x + 7, yb - 3, yb, g.s);
  L.hl(x + 1, x + 7, yb, g.s);
  L.rect(x + 1, yb - 3, 4, 2, c(HEX.screen));
  L.hl(x + 2, x + 3, yb - 2, c(HEX.screenGlow));
  L.px(x + 6, yb - 2, c(HEX.yellow));
}

/** A benchtop centrifuge: rounded white body, a lid window over the rotor, display and start button. */
function benchFuge(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  L.rrect(x, yb - 7, 11, 8, w.b, 2);
  L.hl(x + 2, x + 8, yb - 7, w.h);
  L.vl(x, yb - 5, yb - 2, w.l);
  L.vl(x + 10, yb - 5, yb - 1, w.s);
  L.hl(x + 2, x + 9, yb, w.s);
  L.ell(x + 5.5, yb - 4.5, 3, 1.5, c("#9fb8c4"));
  L.ring(x + 5.5, yb - 4.5, 3, 1.5, c("#6d7a88"));
  L.px(x + 4, yb - 5, c("#d9eef5"));
  L.hl(x + 2, x + 4, yb - 1, c(HEX.screen));
  L.px(x + 3, yb - 1, c(HEX.screenGlow));
  L.px(x + 8, yb - 1, c(HEX.led));
}

/** A kit box with a lit top edge, shaded side and a label stripe. */
function smallBox(L: Pix, x: number, yb: number, color: string, w = 6, h = 4): void {
  const b = R(color);
  L.rect(x, yb - h + 1, w, h, b.b);
  L.hl(x, x + w - 1, yb - h + 1, b.l);
  L.vl(x + w - 1, yb - h + 2, yb, b.s);
  L.hl(x, x + w - 2, yb, b.s);
  if (h >= 4 && w >= 5) {
    L.hl(x + 1, x + w - 3, yb - h + 3, c("#fbf7ee"));
    L.px(x + 1, yb - h + 3, b.d);
  }
}

/** A monitor on a short stand whose foot rests on row `yb`: bevelled bezel, glowing lines of text, a glare pixel. */
function monitor(L: Pix, x: number, yb: number, w: number, h: number, screen: string, glow: string, seed: number): void {
  const bez = R("#323a4d");
  L.rect(x, yb - h - 1, w, h, bez.b);
  L.hl(x, x + w - 1, yb - h - 1, bez.l);
  L.vl(x + w - 1, yb - h, yb - 2, bez.s);
  L.rect(x + 1, yb - h, w - 2, h - 2, c(screen));
  const r = rng(seed);
  const g = R(glow);
  let last = { y: yb - h + 1, end: x + 2 };
  for (let y = yb - h + 1; y < yb - 2; y += 2) {
    const ind = r() < 0.3 ? 2 : 0;
    const len = 2 + Math.floor(r() * (w - 6 - ind));
    L.hl(x + 2 + ind, x + 1 + ind + len, y, g.b);
    L.px(x + 2 + ind, y, g.l);
    last = { y, end: x + 2 + ind + len };
  }
  // a cursor blinking after the last line
  if (FRAME % 2 === 1 && last.end < x + w - 2) L.px(last.end, last.y, g.h);
  L.px(x + w - 3, yb - h + 1, g.h);
  L.px(x + 1, yb - h, shift(screen, 0.12));
  L.vl(x + Math.floor(w / 2), yb - 1, yb, bez.s);
  L.hl(x + Math.floor(w / 2) - 2, x + Math.floor(w / 2) + 2, yb, bez.b);
  L.px(x + Math.floor(w / 2) + 3, yb - 2, c(HEX.led));
}

/** A keyboard and mouse in front of the monitors. */
function keyboard(L: Pix, x: number, yb: number, w: number): void {
  L.rect(x, yb - 1, w, 2, c("#d5dbe2"));
  L.hl(x, x + w - 1, yb - 1, c("#eef2f5"));
  for (let i = 1; i < w - 1; i += 2) L.px(x + i, yb, c("#aeb7c1"));
  L.rect(x + w + 2, yb - 1, 2, 2, c("#d5dbe2"));
  L.px(x + w + 2, yb - 1, c("#eef2f5"));
}

// ---------------------------------------------------------------- lab furniture

/**
 * An island lab bench: worktop and cabinets (`pattern`, see `cabinets`), a
 * service spine along the back edge with sockets, gas taps and bottles, and
 * the equipment laid out by `place(L, x, yBack, w, yFront)`.
 */
function labBench(W: number, D: number, rise: number, pattern: string, seed: number, place: (L: Pix, x: number, y: number, w: number, yf: number) => void): Pix {
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const td = D - 8;
  const x = x0 + 1;
  const w = W - 2;
  const top = bench(p, x, yb, w, td, 12, pattern, seed);
  const tp = R(HEX.benchTop);
  const rs = R("#cfe0dc");
  const sx0 = x + 2;
  const sx1 = x + w - 3;
  p.rect(sx0, top - 3, sx1 - sx0 + 1, 5, rs.b);
  p.hl(sx0, sx1, top - 3, rs.h);
  p.hl(sx0, sx1, top - 2, rs.l);
  p.hl(sx0, sx1, top + 1, rs.s);
  p.vl(sx1, top - 2, top + 1, rs.s);
  p.hl(sx0 + 1, sx1 + 1, top + 2, tp.s);
  for (let sx = sx0 + 5; sx + 7 < sx1; sx += 15) {
    p.hl(sx, sx + 2, top - 1, c("#fbfaf4"));
    p.hl(sx, sx + 2, top, c("#e3e4dc"));
    p.px(sx, top, c("#6d757e"));
    p.px(sx + 2, top, c("#6d757e"));
    p.px(sx + 6, top - 1, c("#f0c35a"));
    p.px(sx + 6, top, c("#9a6b2a"));
  }
  p.outline();
  items(p, (L) => {
    const rr = rng(seed + 3);
    const caps = [HEX.blue, HEX.teal, HEX.red, HEX.yellow, HEX.purple, HEX.green];
    for (let bx = sx0 + 2; bx < sx1 - 5; bx += 4 + Math.floor(rr() * 5)) {
      if (rr() < 0.3) continue;
      const k = rr();
      vial(L, bx, top - 4, k < 0.45 ? "white" : k < 0.75 ? "amber" : "glass", caps[Math.floor(rr() * caps.length)]!, 4 + Math.floor(rr() * 3));
    }
    place(L, x, top + Math.floor(td * 0.45), w, top + td - 3);
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, td));
}

/** Lay items left to right from `x` with gaps; returns a function that places one item of width `wd`. */
function row(x: number): (wd: number, f: (x: number) => void, gap?: number) => void {
  let cx = x;
  return (wd, f, gap = 3) => {
    f(cx);
    cx += wd + gap;
  };
}

function benchPrep(W: number, D: number): Pix {
  return labBench(W, D, 17, "rlwolrwl", 1, (L, x, y, _w, yf) => {
    const put = row(x + 3);
    put(11, (px) => pipetteStand(L, px, y));
    put(16, (px) => tubeRackItem(L, px, y + 1, [HEX.teal, HEX.teal, HEX.orange, HEX.orange, HEX.pink]));
    put(4, (px) => bottle(L, px, y - 1, "white", HEX.blue), 1);
    put(4, (px) => bottle(L, px, y - 1, "amber", "#3a2e2e"));
    put(12, (px) => iceBucket(L, px, y + 2));
    put(7, (px) => vortex(L, px, y));
    put(8, (px) => miniFuge(L, px, y + 1));
    put(9, (px) => magRack(L, px, y));
    put(8, (px) => tipBox(L, px, y + 1, HEX.blue, false));
    put(8, (px) => gloveBox(L, px, y));
    put(5, (px) => beaker(L, px, y - 1, "#d8f0f8"));
    // front row
    notebook(L, x + 16, yf);
    tipBox(L, x + 50, yf, HEX.yellow, true);
    pipetteLying(L, x + 70, yf - 1, HEX.yellow);
    beaker(L, x + 96, yf, "#f5d58a");
  });
}

function benchScope(W: number, D: number): Pix {
  return labBench(W, D, 18, "lrwlorwr", 2, (L, x, y, _w, yf) => {
    const put = row(x + 3);
    put(10, (px) => microscope(L, px, y + 1));
    put(7, (px) => flask(L, px, y, "#7fd29a"), 2);
    put(7, (px) => flask(L, px, y - 1, "#b9a2f0"));
    put(5, (px) => beaker(L, px, y + 1, "#f5a9a0"), 5);
    put(11, (px) => benchFuge(L, px, y + 1), 5);
    put(11, (px) => laptop(L, px, y), 5);
    put(4, (px) => bottle(L, px, y - 1, "white", HEX.blue), 1);
    put(4, (px) => bottle(L, px, y - 1, "glass", HEX.red, "#f2a3a3"), 1);
    put(4, (px) => bottle(L, px, y - 1, "amber", "#3a2e2e"), 4);
    put(16, (px) => tubeRackItem(L, px, y + 1, [HEX.purple, HEX.purple, HEX.pink, HEX.pink, HEX.teal]));
    // front row
    notebook(L, x + 38, yf, HEX.blue);
    tipBox(L, x + 60, yf, HEX.blue, false);
    gloveBox(L, x + 84, yf);
  });
}

function benchPcr(W: number, D: number): Pix {
  return labBench(W, D, 17, "rwlr", 3, (L, x, y, _w, yf) => {
    const put = row(x + 3);
    put(13, (px) => thermocycler(L, px, y + 1, HEX.orange, false));
    put(13, (px) => thermocycler(L, px, y + 1, "#e0605a", true));
    put(13, (px) => tubeRackItem(L, px, y + 1, [HEX.orange, HEX.orange, HEX.teal, HEX.teal]));
    put(8, (px) => miniFuge(L, px, y));
    // front row
    notebook(L, x + 10, yf);
    iceBucket(L, x + 25, yf);
    tipBox(L, x + 44, yf, HEX.blue, true);
  });
}

function wallBenchQc(W: number, D: number): Pix {
  const rise = 22;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const td = D - 9;
  const x = x0 + 1;
  const w = W - 2;
  const top = bench(p, x, yb, w, td, 10, "rlr", 4);
  // wall shelf with brackets
  const wd = R(HEX.wood);
  p.rect(x + 2, 9, w - 4, 2, wd.b);
  p.hl(x + 2, x + w - 3, 9, wd.h);
  p.hl(x + 2, x + w - 3, 10, wd.s);
  p.px(x + w - 3, 9, wd.l);
  for (const bx of [x + 5, x + w - 7]) {
    p.vl(bx, 11, 13, wd.d);
    p.px(bx + 1, 11, wd.d);
  }
  p.outline();
  items(p, (L) => {
    bottle(L, x + 4, 8, "white", HEX.blue);
    bottle(L, x + 9, 8, "white", HEX.blue);
    bottle(L, x + 14, 8, "amber", "#3a2e2e");
    smallBox(L, x + 21, 8, HEX.yellow, 8, 5);
    smallBox(L, x + 31, 8, "#7fb6e0", 7, 4);
    bottle(L, x + 40, 8, "glass", HEX.red, "#f2a3a3");
    const y = top + Math.floor(td * 0.7);
    qcInstrument(L, x + 3, y);
    qubit(L, x + 20, y);
    laptop(L, x + 31, y);
  });
  return withShadow(p, (S) => {
    S.hl(x + 3, x + w - 2, 12, SH_FAR);
    boxSh(S, x - 1, x + w, yb + 1, td);
  });
}

function fumeHood(W: number, D: number): Pix {
  const rise = 30;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const body = R(HEX.cool);
  const s = R(HEX.steel);
  const top = 6;
  // exhaust duct with ribs
  const dx0 = x + 15;
  for (let i = 0; i < 12; i++) p.vl(dx0 + i, 1, top - 1, cylTone(i, 12, s));
  for (const ry of [2, 4]) p.hl(dx0, dx0 + 11, ry, s.s);
  // casing
  p.rect(x, top, w, yb - top + 1, body.b);
  p.hl(x, x + w - 1, top, body.h);
  p.vl(x, top + 1, yb, body.l);
  p.vl(x + w - 1, top, yb, body.s);
  // header: vents, alarm light, airflow display
  p.rect(x + 1, top + 1, w - 2, 6, body.s);
  p.hl(x + 1, x + w - 2, top + 6, body.d);
  for (let i = 0; i < 6; i++) p.vl(x + 3 + i * 2, top + 2, top + 4, body.d);
  p.rect(x + w - 15, top + 1, 13, 6, c(HEX.navy));
  p.hl(x + w - 15, x + w - 3, top + 1, c("#3d4560"));
  digits(p, "0.5", x + w - 13, top + 1, c("#7bf0a8"));
  p.px(x + w - 18, top + 3, c(HEX.led));
  p.px(x + w - 18, top + 4, c("#3f9a6a"));
  // the opening: lit interior with baffle slots and a work surface
  const oy0 = top + 8;
  const oy1 = yb - 14;
  p.rect(x + 2, oy0, w - 4, oy1 - oy0 + 1, c("#3c4a55"));
  p.hl(x + 2, x + w - 3, oy0, c("#cfe3ea"));
  p.hl(x + 2, x + w - 3, oy0 + 1, c("#6d808c"));
  for (let bx = x + 6; bx < x + w - 6; bx += 6) p.vl(bx, oy0 + 3, oy1 - 5, c("#33404a"));
  p.rect(x + 2, oy1 - 3, w - 4, 4, c("#6b7a86"));
  p.hl(x + 2, x + w - 3, oy1 - 3, c("#8c9ba6"));
  p.vl(x + 2, oy0, oy1, c("#2f3a44"));
  p.vl(x + w - 3, oy0, oy1, c("#6d808c"));
  // sash: tinted glass with glare, a handle bar across its bottom
  for (let y = oy0; y < oy0 + 7; y++) for (let xx = x + 2; xx < x + w - 2; xx++) p.px(xx, y, col("#cfe8f2", A.far));
  glare(p, x + 2, oy0, w - 4, 7, 6, 110);
  glare(p, x + 2, oy0, w - 4, 7, 27, 80);
  p.hl(x + 1, x + w - 2, oy0 + 7, s.l);
  p.hl(x + 1, x + w - 2, oy0 + 8, s.s);
  p.hl(x + Math.floor(w / 2) - 5, x + Math.floor(w / 2) + 4, oy0 + 7, s.h);
  // airfoil sill
  p.hl(x + 1, x + w - 2, oy1 + 1, body.h);
  p.hl(x + 1, x + w - 2, oy1 + 2, body.s);
  // base cabinet: a yellow flammables door and a grey door
  const fy = yb - 11;
  p.hl(x, x + w - 1, fy, body.d);
  const yl = R(HEX.yellow);
  const half = Math.floor(w / 2);
  p.rect(x + 2, fy + 2, half - 3, 7, yl.b);
  panel(p, x + 2, fy + 2, x + half - 2, fy + 8, yl, "r");
  const tx = x + Math.floor(w / 4);
  const ink = c("#2a2430");
  p.px(tx, fy + 3, ink);
  p.hl(tx - 1, tx + 1, fy + 4, ink);
  p.hl(tx - 2, tx + 2, fy + 5, ink);
  p.px(tx, fy + 4, yl.b);
  p.rect(x + half + 1, fy + 2, half - 3, 7, body.b);
  panel(p, x + half + 1, fy + 2, x + w - 3, fy + 8, body, "l");
  p.rect(x + 1, yb - 1, w - 2, 2, c(HEX.kick));
  p.hl(x + 1, x + w - 2, yb - 1, shift(HEX.kick, -0.15));
  p.outline();
  items(p, (L) => {
    flask(L, x + 6, oy1 - 1, "#8fd3a0");
    flask(L, x + 14, oy1 - 1, "#f2a3a3");
    bottle(L, x + 26, oy1 - 1, "amber", "#3a2e2e");
    beaker(L, x + 34, oy1 - 1, "#cdb8f5");
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 4));
}

function fridge(W: number, D: number): Pix {
  const rise = 26;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const body = R("#dfeaec");
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 35, 4, R(HEX.white), body) + 4;
  // header: display and a power light
  p.rect(x + 7, fy + 2, 15, 7, c(HEX.navy));
  p.hl(x + 7, x + 21, fy + 2, c("#3d4560"));
  digits(p, "4°C", x + 9, fy + 3, c("#9fe8ff"));
  p.px(x + 25, fy + 4, c(HEX.led));
  p.hl(x + 1, x + w - 2, fy + 9, body.s);
  // two glass doors with bottles on shelves
  const gy0 = fy + 10;
  const gy1 = yb - 4;
  const half = Math.floor(w / 2);
  const r = rng(11);
  const colors = [HEX.teal, HEX.orange, HEX.pink, HEX.purple, HEX.blue, HEX.yellow, HEX.green];
  for (const [i, dx] of [[0, x + 1], [1, x + half]] as const) {
    const dw = half - 1;
    p.rect(dx, gy0, dw, gy1 - gy0 + 1, c("#f6f9fa"));
    p.vl(dx + dw - 1, gy0, gy1, body.s);
    p.hl(dx, dx + dw - 1, gy1, body.s);
    const gx = dx + 1;
    const gw = dw - 2;
    p.rect(gx, gy0 + 1, gw, gy1 - gy0 - 1, c("#a9cfdc"));
    p.hl(gx, gx + gw - 1, gy0 + 1, c("#d8f1f8"));
    for (let sy = gy0 + 6; sy < gy1; sy += 6) {
      p.hl(gx, gx + gw - 1, sy, c("#eef7fa"));
      p.hl(gx, gx + gw - 1, sy + 1, c("#8fb7c6"));
      for (let bx = gx + 1; bx < gx + gw - 1; bx += 2) {
        if (r() < 0.2) continue;
        const bh = 2 + Math.floor(r() * 3);
        const k = colors[Math.floor(r() * colors.length)]!;
        p.vl(bx, sy - bh, sy - 1, c(k));
        p.px(bx, sy - bh, shift(k, 0.18));
      }
    }
    glare(p, gx, gy0 + 1, gw, gy1 - gy0 - 1, 3 + i * 4, 90);
  }
  // handles by the centre seam
  for (const hx of [x + half - 2, x + half + 1]) {
    p.vl(hx, gy0 + 4, gy0 + 13, c(HEX.handle));
    p.px(hx, gy0 + 4, c("#a9b4ba"));
  }
  // vent grille in the kick plate
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  for (let vx = x + 3; vx < x + w - 3; vx += 2) p.px(vx, yb - 1, c("#46555b"));
  p.hl(x, x + w - 1, yb - 2, shift(HEX.kick, 0.1));
  p.outline();
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 4));
}

function freezer(W: number, D: number): Pix {
  const rise = 26;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const body = R("#e9eef3");
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 35, 4, R(HEX.white), body) + 4;
  // display with keypad and alarm light
  p.rect(x + 6, fy + 2, 16, 7, c(HEX.navy));
  p.hl(x + 6, x + 21, fy + 2, c("#3d4560"));
  digits(p, "-80", x + 9, fy + 3, c("#8fd0ff"));
  for (let i = 0; i < 3; i++) p.px(x + 24 + (i % 2), fy + 3 + i * 2, c("#9aa6b4"));
  p.px(x + 26, fy + 3, c("#ff7a6b"));
  // the door: gasket seam, lever handle, lock
  const dy0 = fy + 10;
  const dy1 = yb - 4;
  p.hl(x + 1, x + w - 2, dy0, body.d);
  panel(p, x + 1, dy0 + 1, x + w - 2, dy1, body, "-");
  p.rect(x + w - 6, dy0 + 4, 2, 11, c(HEX.handle));
  p.vl(x + w - 6, dy0 + 4, dy0 + 14, c("#a9b4ba"));
  p.hl(x + w - 7, x + w - 5, dy0 + 4, c(HEX.handle));
  p.hl(x + w - 7, x + w - 5, dy0 + 14, c(HEX.handle));
  p.px(x + w - 5, dy0 + 17, c("#3a3f4a"));
  // an inventory sticker and the snowflake sign
  p.rect(x + 4, dy1 - 7, 8, 5, c("#fbf7ee"));
  p.hl(x + 5, x + 10, dy1 - 6, c(HEX.blue));
  p.hl(x + 5, x + 8, dy1 - 4, c("#c9c2b2"));
  const sx = x + 8;
  const sy = dy0 + 7;
  const ice = c("#6fb7f0");
  p.vl(sx, sy - 3, sy + 3, ice);
  p.hl(sx - 3, sx + 3, sy, ice);
  for (const [a, b] of [[-2, -2], [2, 2], [2, -2], [-2, 2]] as const) p.px(sx + a, sy + b, ice);
  p.px(sx, sy, c("#d3ebfa"));
  // frost: a rime along the door seam with short icicles, crystals on the top edge, drifts in the lower corners
  const fr = rng(83);
  const f1 = c("#f7fcff");
  const f2 = c("#b8dcf3");
  const f3 = c("#8fc3e8");
  for (let xx = x + 1; xx < x + w - 1; xx++) {
    p.px(xx, dy0 + 1, fr() < 0.5 ? f1 : f2);
    if (fr() < 0.35) p.px(xx, dy0 + 2, f2);
    if (fr() < 0.12) {
      p.px(xx, dy0 + 2, f1);
      p.px(xx, dy0 + 3, f3);
    }
    if (fr() < 0.3) p.px(xx, dy0 - 1, f2);
    if (fr() < 0.35) p.px(xx, fy - 4, fr() < 0.5 ? f1 : f2);
  }
  for (const [cx0, dir] of [[x + 1, 1], [x + w - 2, -1]] as const)
    for (let k = 0; k < 6; k++)
      for (let j = 0; j <= 5 - k; j++) if (fr() < 0.75) p.px(cx0 + dir * j, dy1 - k, j + k >= 4 ? f2 : (j + k) % 2 ? f3 : f1);
  p.px(x + w - 9, dy0 + 6, f1);
  p.px(x + w - 9, dy0 + 5, f2);
  p.px(x + w - 10, dy0 + 6, f2);
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  for (let vx = x + 3; vx < x + w - 3; vx += 2) p.px(vx, yb - 1, c("#46555b"));
  p.hl(x, x + w - 1, yb - 2, shift(HEX.kick, 0.1));
  p.outline();
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 4));
}

function sink(W: number, D: number): Pix {
  const rise = 12;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const td = 7;
  const top = bench(p, x, yb, w, td, 10, "lr", 5);
  const s = R(HEX.steel);
  // basin set into the worktop: rim, inner walls, drain
  p.rect(x + 6, top + 1, 15, 5, s.l);
  p.rect(x + 7, top + 2, 13, 3, s.d);
  p.hl(x + 7, x + 19, top + 4, s.s);
  p.vl(x + 19, top + 2, top + 4, s.s);
  p.px(x + 13, top + 3, c("#3a3f4a"));
  p.hl(x + 7, x + 9, top + 2, s.b);
  // gooseneck faucet with two lever taps
  const fx = x + 13;
  p.vl(fx, top - 6, top, s.b);
  p.vl(fx + 1, top - 6, top, s.s);
  p.px(fx, top - 6, s.h);
  p.hl(fx, fx + 4, top - 7, s.l);
  p.hl(fx + 1, fx + 4, top - 6, s.s);
  p.px(fx + 4, top - 5, s.d);
  p.px(fx - 3, top - 1, c("#e36a5e"));
  p.px(fx - 3, top, s.s);
  p.px(fx + 4, top - 1, c("#6aa6e8"));
  p.px(fx + 4, top, s.s);
  p.outline();
  items(p, (L) => {
    // soap pump and a wash bottle
    const sp = R("#f6c7d5");
    L.rect(x + 23, top + 1, 3, 4, sp.b);
    L.vl(x + 23, top + 1, top + 4, sp.l);
    L.vl(x + 25, top + 1, top + 4, sp.s);
    L.px(x + 24, top, c("#f4f2ec"));
    L.hl(x + 24, x + 25, top - 1, c("#f4f2ec"));
    L.rect(x + 2, top + 2, 3, 4, c("#f4f2ec"));
    L.vl(x + 4, top + 2, top + 5, c("#d9d6cc"));
    L.px(x + 3, top + 1, c(HEX.red));
    L.line(x + 3, top, x + 5, top - 2, c("#d9d6cc"));
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, td));
}

function shelf(W: number, D: number): Pix {
  const rise = 28;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const s = R(HEX.steel);
  const x = x0 + 1;
  const w = W - 2;
  const levels = [3, 13, 23, 33, yb - 1];
  const r = rng(5);
  // back panel, shelves, posts
  p.rect(x + 1, 3, w - 2, yb - 3, c("#d3d9de"));
  for (let y = 4; y < yb; y += 3) p.hl(x + 2, x + w - 3, y, c("#ccd3d9"));
  for (const L of levels) {
    p.hl(x, x + w - 1, L, s.h);
    p.hl(x, x + w - 1, L + 1, s.s);
    if (L > 3) p.hl(x + 1, x + w - 2, L - 1, c("#bcc4cb"));
  }
  p.vl(x, 2, yb, s.l);
  p.vl(x + w - 1, 2, yb, s.d);
  p.vl(x + 1, 2, yb, s.s);
  p.outline();
  items(p, (Lr) => {
    for (let k = 1; k < levels.length; k++) {
      const base = levels[k]! - 1;
      let bx = x + 2;
      while (bx < x + w - 5) {
        const kind = r();
        if (kind < 0.42) {
          bottle(Lr, bx, base, r() > 0.5 ? "white" : r() > 0.5 ? "amber" : "glass", [HEX.blue, HEX.red, HEX.teal][Math.floor(r() * 3)]!, ["#8fcbe6", "#f5d58a", "#b9a2f0"][Math.floor(r() * 3)]);
          bx += 5;
        } else if (kind < 0.78) {
          smallBox(Lr, bx, base, [HEX.yellow, HEX.green, "#7fb6e0", HEX.orange][Math.floor(r() * 4)]!, 5, 4 + Math.floor(r() * 2));
          bx += 6;
        } else if (kind < 0.9) {
          vial(Lr, bx, base, "amber", "#3a2e2e", 4);
          bx += 4;
        } else bx += 3;
      }
    }
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 4));
}

function filing(W: number, D: number): Pix {
  const rise = 14;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const body = R("#e6e1d6");
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 18, 4, R(HEX.white), body) + 4;
  for (let i = 0; i < 3; i++) {
    const dy = fy + 1 + i * 6;
    panel(p, x + 1, dy, x + w - 2, dy + 5, body, "-");
    const mx = x + Math.floor(w / 2);
    p.rect(mx - 3, dy + 1, 6, 2, c("#fbf7ee"));
    p.hl(mx - 2, mx + 1, dy + 1, c("#c9c2b2"));
    p.hl(mx - 2, mx + 1, dy + 3, c(HEX.handle));
    p.px(mx - 2, dy + 3, c("#a9b4ba"));
  }
  p.outline();
  items(p, (L) => {
    [HEX.red, HEX.blue, HEX.green, HEX.yellow].forEach((cc, i) => {
      const b = R(cc);
      const bx = x + 3 + i * 3;
      L.rect(bx, fy - 10, 3, 9, b.b);
      L.vl(bx, fy - 10, fy - 2, b.l);
      L.vl(bx + 2, fy - 10, fy - 2, b.s);
      L.px(bx + 1, fy - 8, c("#fbf6e9"));
      L.px(bx + 1, fy - 7, c("#fbf6e9"));
      L.px(bx + 1, fy - 4, b.d);
    });
    // a leaning binder and a mug
    const g = R("#8064a2");
    L.line(x + 15, fy - 2, x + 18, fy - 9, g.b);
    L.line(x + 16, fy - 2, x + 19, fy - 9, g.s);
    const m = R(HEX.teal);
    L.rect(x + w - 9, fy - 5, 4, 4, m.b);
    L.vl(x + w - 9, fy - 5, fy - 2, m.l);
    L.hl(x + w - 9, x + w - 6, fy - 5, c("#5a3d2b"));
    L.px(x + w - 5, fy - 4, m.s);
    L.px(x + w - 5, fy - 3, m.s);
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 4));
}

function coatRack(W: number, D: number): Pix {
  const rise = 24;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const frame = R("#8fb1ad");
  const fy = box(p, x, yb, w, 34, 4, R("#a9c8c3"), frame) + 4;
  // open wardrobe: dark interior with a lit back edge, rail, two lab coats
  p.rect(x + 2, fy + 2, w - 4, 28, c("#465761"));
  p.hl(x + 2, x + w - 3, fy + 2, c("#36444d"));
  p.vl(x + 2, fy + 3, fy + 29, c("#3b4a53"));
  p.hl(x + 2, x + w - 3, fy + 3, c(HEX.steel));
  p.hl(x + 3, x + 5, fy + 3, c("#e6edf2"));
  const coat = R(HEX.white);
  for (const cx of [x + 7, x + 20]) {
    p.px(cx + 1, fy + 4, c(HEX.steelDark));
    p.rect(cx - 3, fy + 5, 8, 22, coat.b);
    p.vl(cx - 3, fy + 6, fy + 26, coat.l);
    p.vl(cx + 4, fy + 6, fy + 26, coat.s);
    p.vl(cx + 1, fy + 8, fy + 26, coat.s);
    p.vl(cx + 2, fy + 9, fy + 26, coat.d);
    p.hl(cx - 3, cx + 4, fy + 26, coat.s);
    // collar, buttons, pocket and badge
    p.px(cx, fy + 5, c(HEX.teal));
    p.px(cx + 2, fy + 5, c(HEX.teal));
    p.px(cx, fy + 6, coat.s);
    p.px(cx + 2, fy + 6, coat.s);
    for (const by of [11, 15, 19]) p.px(cx + 1, fy + by, c("#c9ccd2"));
    p.hl(cx - 2, cx, fy + 18, coat.s);
    p.px(cx + 3, fy + 10, c(HEX.blue));
  }
  // safety goggles on a hook
  p.px(x + 14, fy + 4, c(HEX.steelDark));
  p.line(x + 13, fy + 5, x + 12, fy + 7, c("#3a3f4a"));
  p.line(x + 15, fy + 5, x + 16, fy + 7, c("#3a3f4a"));
  p.hl(x + 12, x + 16, fy + 8, c("#9fd8ff"));
  p.px(x + 12, fy + 8, c("#e9f6fb"));
  p.px(x + 14, fy + 8, c("#3a3f4a"));
  p.hl(x + 2, x + w - 3, yb - 3, frame.s);
  p.outline();
  items(p, (L) => {
    const t = R(HEX.teal);
    L.rect(x + 9, 0, 11, 4, t.b);
    L.hl(x + 9, x + 19, 0, t.l);
    L.vl(x + 19, 1, 3, t.s);
    L.rect(x + 12, 1, 5, 2, c("#fbfbff"));
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 4));
}

function waterCooler(W: number, D: number): Pix {
  const rise = 12;
  const { p, x0, yb } = canvas(W, D, rise, 1);
  const x = x0 + 3;
  const fy = box(p, x, yb, 10, 13, 3, R(HEX.white), R("#e8e6e0")) + 3;
  // taps panel, drip tray
  p.rect(x + 2, fy + 3, 6, 3, c(HEX.navy));
  p.px(x + 3, fy + 4, c(HEX.red));
  p.px(x + 6, fy + 4, c(HEX.blue));
  p.hl(x + 2, x + 7, fy + 9, c("#c7c3ba"));
  p.hl(x + 2, x + 7, fy + 10, c("#9f9a8f"));
  // the water jug: tinted water, a lighter band above the level, a bubble and highlight
  const j = R("#8ccbef");
  p.rrect(x + 1, fy - 13, 8, 10, j.b, 2);
  p.hl(x + 2, x + 7, fy - 12, c("#d6eefa"));
  p.vl(x + 2, fy - 11, fy - 6, j.h);
  p.vl(x + 8, fy - 12, fy - 5, j.s);
  p.hl(x + 2, x + 7, fy - 7, j.s);
  p.px(x + 5, fy - 9, c("#e9f7ff"));
  p.px(x + 6, fy - 6, c("#e9f7ff"));
  p.rect(x + 3, fy - 3, 4, 1, j.s);
  // cup holder on the side
  p.rect(x + 10, fy + 1, 2, 5, c("#f4f2ec"));
  p.vl(x + 11, fy + 1, fy + 5, c("#d9d6cc"));
  p.outline();
  return withShadow(p, (S) => boxSh(S, x - 1, x + 12, yb + 1, 3));
}

function plant(W: number, D: number, tall: boolean): Pix {
  const rise = tall ? 25 : 6;
  const pad = 3;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const pot = R(HEX.pot);
  const lf = R(HEX.leaf);
  const soil = R(HEX.soil);
  // pot: lit rim, rim shadow, soil, teal band, shaded right side
  const top = yb - 6;
  p.hl(cx - 5, cx + 4, top, pot.h);
  p.hl(cx - 5, cx + 4, top + 1, pot.b);
  p.hl(cx - 4, cx + 3, top, soil.b);
  p.px(cx - 2, top, soil.l);
  p.px(cx + 1, top, soil.l);
  p.px(cx + 3, top, soil.s);
  for (let y = top + 2; y <= yb; y++) p.hl(cx - 4, cx + 3, y, pot.b);
  p.hl(cx - 4, cx + 3, top + 2, pot.s);
  p.vl(cx - 4, top + 3, yb - 1, pot.l);
  p.vl(cx + 3, top + 2, yb, pot.s);
  p.vl(cx + 2, top + 3, yb, shift(HEX.pot, -0.06));
  p.hl(cx - 4, cx + 3, top + 4, c(HEX.teal));
  p.hl(cx - 4, cx + 3, top + 5, shift(HEX.teal, -0.15));
  p.px(cx + 3, top + 4, shift(HEX.teal, -0.2));
  p.hl(cx - 4, cx + 3, yb, pot.s);
  if (tall) {
    // snake-plant blades: pale margins, cross-banding, darker backs
    const blades: Array<[number, number, number, number]> = [[-5, 18, -1, 0], [-3, 26, -1, 1], [3, 22, 1, 0], [-1, 31, 0, 1], [1, 28, 1, 1], [0, 20, 0, 2]];
    for (const [dx, h, lean, tone] of blades) {
      const main = tone === 0 ? lf.s : tone === 1 ? lf.b : lf.l;
      // a gentle sway: the upper part of each blade bends a pixel on frames 1 and 3
      const sway = FRAME === 1 ? 1 : FRAME === 3 ? -1 : 0;
      for (let k = 0; k < h; k++) {
        const bx = cx + dx + Math.round((lean * k) / 14) + (k > h - 6 ? sway : 0);
        const y = top - 1 - k;
        const wdt = k > h - 4 ? 1 : 2;
        const band = k % 6 === 3 || k % 6 === 4;
        p.px(bx, y, band ? shift(main, -0.08) : main);
        if (wdt === 2) p.px(bx + 1, y, band ? shift(lf.d, -0.05) : lf.d);
        if (k === h - 1) p.px(bx, y, lf.h);
      }
    }
  } else {
    // a round leafy plant: back leaves dark, front leaves light, each lit from the top-left with a vein
    const leaves: Array<[number, number, number, number, number]> = [
      [-4, -13, 3, 2.5, -1], [4, -13, 3, 2.5, -1], [0, -16, 3, 2.5, -1],
      [-5, -9, 3, 2.5, 0], [5, -9, 3, 2.5, 0], [-2, -12, 3, 2.5, 0], [2, -11, 3, 2.5, 0], [0, -8, 3, 2, 1],
    ];
    for (const [dx, dy, rx, ry, tone] of leaves) {
      // the top leaves sway a pixel on frames 1 and 3
      const lx = cx + dx + (dy <= -12 ? (FRAME === 1 ? 1 : FRAME === 3 ? -1 : 0) : 0);
      const ly = yb + dy;
      p.ell(lx, ly, rx, ry, tone < 0 ? lf.d : tone > 0 ? lf.b : lf.s);
      p.ell(lx - 0.5, ly - 0.5, rx - 0.8, ry - 0.7, tone < 0 ? lf.s : tone > 0 ? lf.l : lf.b);
      p.hl(lx - 2, lx - 1, ly - 2, tone < 0 ? lf.b : lf.h);
      p.line(lx - 1, ly, lx + 1, ly + 1, tone < 0 ? lf.d : lf.s);
    }
  }
  p.outline();
  return withShadow(p, (S) => ovalSh(S, cx, yb + 1.5, 6, 1.6));
}

function cylinders(W: number, D: number): Pix {
  const rise = 22;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  for (const [dx, hex, top, band] of [[2, "#9aa3ad", 4, HEX.white], [9, "#4f9a6a", 6, HEX.white]] as const) {
    const g = R(hex);
    const x = x0 + dx;
    // shoulder, body (cylinder shading), foot ring
    p.hl(x + 1, x + 4, top + 2, g.l);
    p.hl(x + 2, x + 3, top + 2, g.h);
    for (let i = 0; i < 6; i++) p.vl(x + i, top + 3, yb - 1, cylTone(i, 6, g));
    p.hl(x + 1, x + 4, yb, g.d);
    // label band with a coloured stripe
    p.hl(x, x + 5, top + 8, c(band));
    p.hl(x, x + 5, top + 9, shift(band, -0.1));
    p.hl(x + 1, x + 3, top + 9, c(hex === "#4f9a6a" ? HEX.green : HEX.blue));
    p.px(x + 5, top + 8, shift(band, -0.2));
    // valve, handwheel and a small gauge
    p.rect(x + 2, top, 2, 2, c(HEX.steelDark));
    p.px(x + 2, top, c(HEX.steel));
    p.hl(x + 1, x + 4, top - 1, c("#3a3f4a"));
    p.px(x + 1, top - 1, c("#6c7282"));
    p.px(x + 4, top + 1, c("#f4f2ec"));
    p.px(x + 5, top + 1, c("#c9c2b2"));
  }
  // safety chain strap
  p.hl(x0 + 1, x0 + 15, 18, c(HEX.yellow));
  p.hl(x0 + 1, x0 + 15, 19, shift(HEX.yellow, -0.25));
  for (let i = 1; i < 15; i += 3) p.px(x0 + i, 18, shift(HEX.yellow, 0.12));
  p.outline();
  return withShadow(p, (S) => {
    ovalSh(S, x0 + 8, yb + 1.5, 8, 1.6);
    footSh(S, x0 + 3, 4, yb + 1);
    footSh(S, x0 + 10, 4, yb + 1);
  });
}

function serverRack(W: number, D: number): Pix {
  const rise = 26;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 36, 3, R("#3e465a"), R(HEX.navy)) + 3;
  // top vents
  for (let vx = x + 2; vx < x + w - 2; vx += 2) p.px(vx, fy - 2, c("#2a3040"));
  const r = rng(13);
  const leds = ["#7bf0a8", "#7cc4ff", "#ffcf5a"];
  for (let y = fy + 1; y < yb - 2; y += 3) {
    p.hl(x + 1, x + w - 2, y, c("#3a4258"));
    p.hl(x + 1, x + w - 2, y + 1, c("#262b3c"));
    p.px(x + 1, y, c("#4b5571"));
    for (let k = 0; k < 3; k++)
      if (r() > 0.35) {
        const led = leds[Math.floor(r() * leds.length)]!;
        // a third of the LEDs blink out of step with each other
        const off = FRAME > 0 && (k + y + FRAME) % 3 === 0;
        p.px(x + 2 + k * 2, y + 1, off ? c("#2c3346") : c(led));
      }
    p.hl(x + w - 6, x + w - 3, y + 1, c("#4b5571"));
    p.px(x + w - 6, y + 1, c("#6a7594"));
  }
  // a door handle and a faint glass glare
  p.vl(x + w - 2, fy + 10, fy + 18, c("#8a94ab"));
  p.px(x + w - 2, fy + 10, c("#c9d1e0"));
  glare(p, x + 1, fy, w - 2, yb - fy - 2, 4, 30);
  p.outline();
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 3));
}

/** Stacked flight displays with six panes and a row of status lights. */
function telemetryBank(W: number, D: number): Pix {
  const { p, x0, yb } = canvas(W, D, 22, 2);
  const shell = R("#536b83");
  const fascia = R("#323c56");
  const x = x0 + 1;
  const width = W - 2;
  const top = box(p, x, yb, width, 31, 4, shell, fascia);
  const paneWidth = 12;
  const signals = [R("#70ced9"), R("#bba8eb"), R("#eead75")];
  p.rrect(x + 2, top + 5, width - 4, 25, fascia.d);
  for (let pane = 0; pane < 6; pane++) {
    const column = pane % 3;
    const row = Math.floor(pane / 3);
    const left = x + 4 + column * (paneWidth + 1);
    const ceiling = top + 6 + row * 11;
    const signal = signals[(column + row) % signals.length]!;
    p.rrect(left, ceiling, paneWidth, 10, c("#10192b"));
    p.hl(left + 1, left + paneWidth - 2, ceiling, fascia.l);
    for (let i = 0; i < 4; i++) {
      const level = 1 + (i * (pane + 2) + pane) % 5;
      const bar = left + 2 + i * 2;
      p.vl(bar, ceiling + 8 - level, ceiling + 7, signal.s);
      p.px(bar, ceiling + 8 - level, signal.h);
    }
    p.px(left + 9, ceiling + 2, pane === FRAME ? signal.h : signal.d);
  }
  p.hl(x + 5, x + width - 6, yb - 4, shell.s);
  for (let i = 0; i < 5; i++) p.rect(x + 8 + i * 6, yb - 4, 3, 2, i === FRAME ? signals[0]!.h : shell.d);
  p.outline(ink);
  return withShadow(p, (S) => boxSh(S, x - 1, x + width, yb + 1, 4));
}

/** A low navigation table projects an orbital map over its glass surface. */
function hologramTable(W: number, D: number): Pix {
  const { p, x0, yb } = canvas(W, D, 29, 2);
  const cx = x0 + W / 2;
  const shell = R("#496682");
  const trim = R("#80c6d0");
  box(p, x0 + 9, yb, W - 18, 10, 3, shell, shell);
  p.ell(cx, yb - 10, 22, 8, shell.s);
  p.ell(cx, yb - 13, 22, 8, shell.b);
  p.ring(cx, yb - 13, 22, 8, shell.l);
  p.ell(cx, yb - 13, 18, 6, c("#1a3649"));
  p.ring(cx, yb - 13, 18, 6, trim.b);
  p.ring(cx, yb - 13, 12, 4, trim.d);
  p.hl(cx - 7, cx + 6, yb - 3, shell.d);
  for (const side of [-1, 1]) p.px(cx + side * 14, yb - 10, trim.h);
  p.outline(ink);
  const out = withShadow(p, (S) => ovalSh(S, cx, yb + 1.5, 21, 2.5));

  const mapY = yb - 36;
  const dim = col("#57afc6", A.far);
  const grid = col("#75dce9", A.mist);
  const star = col("#d6f9ff", A.mist);
  out.ell(cx, mapY, 14, 12, col("#5ccbde", A.soft));
  out.ring(cx, mapY, 14, 12, grid);
  out.ring(cx, mapY, 6, 12, dim);
  out.ring(cx, mapY, 14, 5, grid);
  out.line(cx - 17, yb - 13, cx - 11, mapY + 6, dim);
  out.line(cx + 17, yb - 13, cx + 11, mapY + 6, dim);
  out.line(cx - 9, mapY - 4, cx - 2, mapY + 2, grid).line(cx - 2, mapY + 2, cx + 6, mapY - 5, grid);
  for (const [dx, dy] of [[-9, -4], [-2, 2], [6, -5], [8, 5], [0, -8]] as const) out.px(cx + dx, mapY + dy, star);
  const satelliteX = cx + [11, 7, 2, -4][FRAME % 4]!;
  out.px(satelliteX, mapY + 3, star);
  out.px(satelliteX - 1, mapY + 3, grid);
  out.px(satelliteX, mapY + 2, grid);
  return out;
}

/** Glass-sided compute core with a suspended stack of illuminated rings. */
function computeCore(W: number, D: number): Pix {
  const { p, x0, yb } = canvas(W, D, 30, 2);
  const cx = x0 + W / 2;
  const shell = R("#566984");
  const quartz = R("#a893ef");
  const glass = R("#2d3d5f");
  p.ell(cx, yb - 5, 15, 6, shell.s);
  p.ell(cx, yb - 8, 15, 6, shell.b);
  p.ring(cx, yb - 8, 15, 6, shell.l);
  p.rrect(cx - 11, 8, 22, yb - 18, glass.d, 2);
  p.rect(cx - 8, 11, 16, yb - 22, glass.b);
  p.ell(cx, 9, 11, 4, shell.l);
  p.ell(cx, 8, 7, 2, shell.s);
  p.hl(cx - 4, cx + 3, 8, quartz.b);
  p.vl(cx - 11, 12, yb - 13, shell.l);
  p.vl(cx + 10, 12, yb - 13, shell.s);
  p.vl(cx - 1, 13, yb - 16, quartz.d);
  p.vl(cx, 12, yb - 16, quartz.h);
  for (let ring = 0; ring < 5; ring++) {
    const y = 17 + ring * 6;
    p.ell(cx, y, 7, 2.5, quartz.d);
    p.ring(cx, y, 7, 2.5, ring === FRAME ? quartz.h : quartz.b);
    p.hl(cx - 3, cx + 2, y, glass.s);
  }
  p.vl(cx - 8, 13, yb - 14, shell.h);
  p.vl(cx + 8, 15, yb - 14, shell.b);
  p.rrect(cx - 7, yb - 12, 14, 8, shell.d);
  p.hl(cx - 4, cx + 3, yb - 10, glass.b);
  for (let light = 0; light < 4; light++) p.px(cx - 4 + light * 2, yb - 8, light === FRAME ? quartz.h : quartz.s);
  p.outline(ink);
  return withShadow(p, (S) => ovalSh(S, cx, yb + 1, 14, 2.5));
}

function tableRound(W: number, D: number): Pix {
  const rise = 8;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + W / 2;
  const cy = rise + 9;
  const top = R("#e3c79a");
  // pedestal: foot disc and column
  p.ell(cx, yb - 1, 8, 2, c(HEX.steelDark));
  p.hl(cx - 6, cx + 2, yb - 2, c("#8a94a2"));
  const col0 = R("#5b5f6e");
  for (let i = 0; i < 4; i++) p.vl(cx - 2 + i, cy + 8, yb - 2, cylTone(i, 4, col0));
  // top: edge thickness, face, a lit rim and wood grain
  p.ell(cx, cy + 2, 22, 10, top.s);
  p.ell(cx, cy + 2.5, 21, 9, top.d);
  p.ell(cx, cy + 1.5, 22, 10, top.s);
  p.ell(cx, cy, 22, 10, top.b);
  p.ring(cx, cy, 20, 9, shift("#e3c79a", -0.03));
  const r = rng(61);
  for (let i = 0; i < 9; i++) {
    const gx = Math.round(cx - 15 + r() * 26);
    const gy = Math.round(cy - 6 + r() * 11);
    p.hl(gx, gx + 2 + Math.floor(r() * 3), gy, shift("#e3c79a", -0.05));
  }
  litRim(p, cx, cy, 22, 10, top.h, top.l);
  p.outline();
  const mx = Math.round(cx);
  items(p, (L) => {
    laptop(L, mx + 2, cy + 1);
    // tablet showing a bar chart, a mug, a notebook
    L.rect(mx - 11, cy - 3, 9, 5, c(HEX.navy));
    L.rect(mx - 10, cy - 2, 7, 3, c(HEX.screen));
    L.vl(mx - 9, cy - 1, cy, c(HEX.yellow));
    L.vl(mx - 7, cy - 2, cy, c(HEX.screenGlow));
    L.vl(mx - 5, cy, cy, c(HEX.pink));
    const m = R(HEX.red);
    L.rect(mx - 17, cy + 2, 3, 3, m.b);
    L.vl(mx - 17, cy + 2, cy + 4, m.l);
    L.hl(mx - 17, mx - 15, cy + 2, c("#5a3d2b"));
    L.px(mx - 14, cy + 3, m.s);
    notebook(L, mx - 7, cy + 6);
  });
  return withShadow(p, (S) => {
    ovalSh(S, cx + 1, yb + 1.5, 15, 2.2);
    S.ell(cx + 3, cy + 12, 16, 3, SH_SOFT);
  });
}

function chair(W: number, D: number, facing: "left" | "right" | "up"): Pix {
  const rise = 8;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cu = R("#4f78b8");
  const base = R("#3d4250");
  const cx = x0 + 8;
  // five-star base on castors, gas lift
  p.hl(cx - 4, cx + 3, yb - 1, base.b);
  p.hl(cx - 3, cx + 2, yb - 1, base.l);
  for (const fx of [cx - 5, cx, cx + 4]) p.px(fx, yb, base.d);
  p.vl(cx, yb - 5, yb - 2, c("#9aa3ad"));
  p.vl(cx - 1, yb - 5, yb - 2, c("#c9d1d9"));
  if (facing === "up") {
    p.rect(cx - 5, yb - 9, 10, 4, cu.b);
    p.hl(cx - 5, cx + 4, yb - 6, cu.s);
    p.rect(cx - 4, yb - 18, 8, 9, cu.b);
    p.hl(cx - 3, cx + 2, yb - 18, cu.h);
    p.vl(cx - 4, yb - 17, yb - 10, cu.l);
    p.vl(cx + 3, yb - 17, yb - 10, cu.s);
    p.hl(cx - 3, cx + 2, yb - 13, cu.s);
    p.hl(cx - 4, cx + 3, yb - 9, cu.d);
  } else {
    const back = facing === "left" ? 1 : -1;
    p.rect(cx - 5, yb - 9, 10, 3, cu.b);
    p.hl(cx - 5, cx + 4, yb - 9, cu.l);
    p.hl(cx - 4, cx - 1, yb - 9, cu.h);
    p.hl(cx - 5, cx + 4, yb - 7, cu.s);
    const bx = back > 0 ? cx + 3 : cx - 5;
    p.rect(bx, yb - 18, 3, 10, cu.b);
    p.vl(bx + (back > 0 ? 2 : 0), yb - 17, yb - 9, cu.s);
    p.vl(bx + (back > 0 ? 0 : 2), yb - 17, yb - 10, cu.l);
    p.px(bx + 1, yb - 17, cu.h);
    p.px(bx + 1, yb - 12, cu.s);
  }
  p.outline();
  return withShadow(p, (S) => {
    ovalSh(S, cx, yb + 1, 5, 1.2);
    for (const fx of [cx - 5, cx, cx + 4]) footSh(S, fx, 1, yb + 1);
  });
}

/**
 * A three-seat sofa seen from the front: a tall back, two arms, three seat
 * cushions and two scatter cushions. The trainees' corner by the water cooler.
 */
function sofa(W: number, D: number): Pix {
  const rise = 9;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const fab = R("#6fa7a0");
  const seat = R("#84b8b0");
  const leg = R("#6b4a36");
  // feet
  for (const fx of [x + 2, x + w - 4]) p.rect(fx, yb - 1, 2, 2, leg.b);
  // back
  p.rrect(x + 3, yb - 20, w - 6, 12, fab.b, 2);
  p.hl(x + 5, x + w - 6, yb - 20, fab.h);
  p.hl(x + 4, x + w - 5, yb - 19, fab.l);
  p.hl(x + 4, x + w - 5, yb - 10, fab.s);
  // the back is three panels: two stitched seams
  for (const sx of [x + Math.round(w / 3), x + Math.round((2 * w) / 3)]) p.vl(sx, yb - 18, yb - 11, fab.s);
  // seat: top face, then the front band
  p.rect(x + 3, yb - 9, w - 6, 5, seat.b);
  p.hl(x + 3, x + w - 4, yb - 9, seat.h);
  p.hl(x + 3, x + w - 4, yb - 5, seat.s);
  for (const sx of [x + Math.round(w / 3), x + Math.round((2 * w) / 3)]) {
    p.vl(sx, yb - 9, yb - 5, seat.s);
    p.px(sx + 1, yb - 9, seat.h);
  }
  p.rect(x + 3, yb - 4, w - 6, 3, fab.s);
  p.hl(x + 3, x + w - 4, yb - 2, fab.d);
  // arms: rounded tops, lit on the left
  for (const ax of [x, x + w - 4]) {
    p.rrect(ax, yb - 14, 4, 13, fab.b, 1);
    p.hl(ax + 1, ax + 2, yb - 14, fab.h);
    p.vl(ax, yb - 13, yb - 3, fab.l);
    p.vl(ax + 3, yb - 13, yb - 2, fab.s);
    p.hl(ax, ax + 3, yb - 2, fab.d);
  }
  p.outline();
  items(p, (L) => {
    // scatter cushions: a cream one leaning on the left arm, an amber one on the right
    const cream = R("#f0e2c4");
    L.rrect(x + 5, yb - 14, 7, 6, cream.b, 1);
    L.hl(x + 6, x + 10, yb - 14, cream.h);
    L.hl(x + 6, x + 10, yb - 9, cream.s);
    L.px(x + 8, yb - 12, cream.s);
    const amber = R("#e2a54a");
    L.rrect(x + w - 13, yb - 13, 7, 5, amber.b, 1);
    L.hl(x + w - 12, x + w - 8, yb - 13, amber.h);
    L.hl(x + w - 12, x + w - 8, yb - 9, amber.s);
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 3));
}

/** A low wooden table with two mugs (one still steaming) and an open journal. */
function coffeeTable(W: number, D: number): Pix {
  const rise = 4;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 2;
  const w = W - 4;
  const top = R("#c8935f");
  const leg = R("#8a5a3b");
  for (const fx of [x + 1, x + w - 3]) p.rect(fx, yb - 4, 2, 5, leg.b);
  for (const fx of [x + 1, x + w - 3]) p.vl(fx + 1, yb - 4, yb, leg.s);
  const ty = yb - 12;
  p.rrect(x, ty, w, 8, top.b, 1);
  p.hl(x + 1, x + w - 2, ty, top.h);
  p.vl(x, ty + 1, ty + 6, top.l);
  // grain, then the slab's front edge
  for (const [gx, gy, gl] of [[4, 2, 6], [14, 4, 5], [7, 5, 4], [18, 2, 5]] as const) p.hl(x + gx, x + gx + gl, ty + gy, top.s);
  p.hl(x, x + w - 1, ty + 7, top.d);
  p.outline();
  items(p, (L) => {
    // an open journal with a figure, two mugs
    L.rect(x + 3, ty + 2, 9, 4, c("#fbf6ea"));
    L.vl(x + 7, ty + 2, ty + 5, c("#cfc5b2"));
    L.hl(x + 4, x + 6, ty + 3, c("#9aa6b4"));
    L.px(x + 9, ty + 3, c(HEX.orange));
    L.px(x + 10, ty + 4, c(HEX.teal));
    const mugs: Array<[number, string, boolean]> = [[x + w - 12, HEX.teal, true], [x + w - 6, "#e9e2d0", false]];
    for (const [mx, hex, hot] of mugs) {
      const m = R(hex);
      L.rect(mx, ty + 2, 3, 3, m.b);
      L.vl(mx, ty + 2, ty + 4, m.l);
      L.hl(mx, mx + 2, ty + 2, c("#5a3d2b"));
      L.px(mx + 3, ty + 3, m.s);
      if (hot) {
        // steam: two wisps that drift (frames), never opaque
        const k = FRAME % 4;
        L.px(mx + 1 + (k === 1 ? 1 : 0), ty - 1 - (k % 2), WHITE_A(A.mist));
        L.px(mx + (k === 2 ? 1 : 0) + (k === 3 ? 2 : 0), ty - 3 - (k > 1 ? 1 : 0), WHITE_A(A.near));
      }
    }
  });
  return withShadow(p, (S) => {
    boxSh(S, x - 1, x + w, yb + 1, 2);
    S.hl(x + 3, x + w - 2, yb - 3, SH_SOFT);
  });
}

/**
 * The insulated box the Earth team's cells travelled in: a white foam shipper
 * with a blue lid band, a cold-chain label and frost drifting off the lid.
 */
function cryoShipper(W: number, D: number): Pix {
  const rise = 8;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const foam = R("#e9eef2");
  const lid = R("#f6f9fb");
  const fy = box(p, x, yb, w, 12, 7, lid, foam) + 7;
  // lid: a blue band round the rim and two straps over the top
  const band = R("#4f8fc7");
  p.hl(x, x + w - 1, fy, band.b);
  p.hl(x, x + w - 1, fy + 1, band.s);
  for (const sx of [x + 6, x + w - 8]) {
    p.vl(sx, fy - 6, fy + 11, band.b);
    p.vl(sx + 1, fy - 6, fy + 11, band.s);
    p.px(sx, fy - 6, band.l);
  }
  // cold-chain label: a pale plate with the temperature, and an orange hazard square
  p.rect(x + 10, fy + 4, 15, 7, c("#fbfdff"));
  p.frame(x + 10, fy + 4, 15, 7, c("#9fb4c6"));
  digits(p, "-80", x + 12, fy + 5, c("#2f5f8f"));
  p.rect(x + w - 6, fy + 4, 4, 4, c(HEX.orange));
  p.px(x + w - 5, fy + 5, c("#fff1c9"));
  // frost on the lid's back edge
  for (const fx of [x + 3, x + 11, x + 12, x + 19, x + w - 4]) p.px(fx, fy - 6, c("#ffffff"));
  p.outline();
  // cold mist rolling off the lid (drifts between frames)
  const k = FRAME % 4;
  for (const [mx, my, a] of [[5, -9, A.near], [13, -10, A.mist], [14, -9, A.near], [21, -9, A.near], [9, -11, A.far], [18, -11, A.far]] as const)
    p.px(x + mx + ((k + mx) % 3 === 0 ? 1 : 0), fy + my - (k === 2 || (k === 1 && mx % 2) ? 1 : 0), WHITE_A(a));
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 3));
}

function stool(W: number, D: number): Pix {
  const rise = 4;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const s = R("#7a8296");
  const seat = R("#4f5a74");
  const top = yb - 12;
  const feet: Array<[number, number]> = [[cx - 5, cx - 3], [cx + 4, cx + 2], [cx, cx]];
  for (const [fx, lx] of feet) p.line(lx, top + 3, fx, yb, s.s);
  p.line(cx - 4, yb - 1, cx - 3, top + 4, s.l);
  // foot ring and seat cushion
  p.hl(cx - 3, cx + 3, yb - 5, s.b);
  p.px(cx - 3, yb - 5, s.h);
  p.ell(cx + 0.5, top + 1.5, 5, 2.5, seat.b);
  p.hl(cx - 3, cx + 3, top, seat.l);
  p.hl(cx - 2, cx, top, seat.h);
  p.hl(cx - 4, cx + 4, top + 3, seat.d);
  p.px(cx + 4, top + 2, seat.s);
  p.outline();
  return withShadow(p, (S) => {
    ovalSh(S, cx, yb + 1, 5, 1.2);
    for (const [fx] of feet) footSh(S, fx, 1, yb + 1);
  });
}

function deskMonitors(W: number, D: number, screen = HEX.screen, glow = HEX.screenGlow, top = HEX.wood, front = HEX.woodDark): Pix {
  const rise = 14;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const fr = R(front);
  const y0 = box(p, x, yb, w, 7, 9, R(top), fr);
  // wood grain on the top, a modesty panel, the dark knee space between the legs
  const r = rng(W);
  for (let i = 0; i < Math.round(w / 6); i++) {
    const gx = x + 2 + Math.floor(r() * (w - 6));
    p.hl(gx, gx + 2 + Math.floor(r() * 3), y0 + 2 + Math.floor(r() * 6), shift(top, -0.05));
  }
  p.rect(x + 4, yb - 5, w - 8, 6, c("#3a2c2a"));
  p.hl(x + 4, x + w - 5, yb - 5, c("#2c2122"));
  p.vl(x + 3, yb - 5, yb, fr.d);
  p.vl(x + w - 4, yb - 5, yb, fr.l);
  // a cable dropping into the knee space
  p.vl(x + w - 8, yb - 4, yb - 1, c("#1d1617"));
  p.outline();
  items(p, (L) => {
    const n = Math.max(1, Math.round(w / 16));
    const mw = 12;
    const gap = Math.floor((w - n * mw) / (n + 1));
    for (let i = 0; i < n; i++) monitor(L, x + gap + i * (mw + gap), y0 + 2, mw, 10, screen, glow, 17 + i);
    keyboard(L, x + Math.floor(w / 2) - 6, y0 + 6, 12);
    const m = R(HEX.red);
    L.rect(x + w - 6, y0 + 4, 3, 3, m.b);
    L.vl(x + w - 6, y0 + 4, y0 + 6, m.l);
    L.hl(x + w - 6, x + w - 4, y0 + 4, c("#5a3d2b"));
    L.px(x + w - 3, y0 + 5, m.s);
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 9));
}

function binBio(W: number, D: number): Pix {
  const rise = 2;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const x = x0 + 3;
  const y = R(HEX.yellow);
  const r = R(HEX.red);
  for (let i = 0; i < 10; i++) p.vl(x + i, yb - 10, yb, cylTone(i, 10, y));
  p.hl(x, x + 9, yb, y.s);
  p.rect(x - 1, yb - 13, 12, 3, r.b);
  p.hl(x - 1, x + 10, yb - 13, r.l);
  p.hl(x, x + 3, yb - 13, r.h);
  p.hl(x - 1, x + 10, yb - 11, r.s);
  p.hl(x + 3, x + 6, yb - 14, r.s);
  // biohazard mark
  const k = c("#2a2430");
  const mx = x + 4;
  const my = yb - 6;
  p.px(mx, my - 2, k);
  p.px(mx + 1, my - 2, k);
  p.px(mx - 2, my + 1, k);
  p.px(mx - 1, my + 2, k);
  p.px(mx + 2, my + 2, k);
  p.px(mx + 3, my + 1, k);
  p.rect(mx, my, 2, 1, k);
  p.outline();
  return withShadow(p, (S) => ovalSh(S, x0 + 8, yb + 1.5, 6, 1.4));
}

function bin(W: number, D: number): Pix {
  const rise = 1;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const g = R("#9aa4ae");
  const x = x0 + 4;
  for (let i = 0; i < 11; i++) {
    const inset = i > 7 ? 1 : 0;
    for (let j = inset; j <= 7 - inset; j++) p.px(x + j, yb - i, cylTone(j, 8, g));
  }
  p.vl(x + 2, yb - 8, yb - 1, g.s);
  p.vl(x + 5, yb - 8, yb - 1, g.d);
  p.hl(x - 1, x + 8, yb - 11, g.l);
  p.hl(x - 1, x + 8, yb - 12, g.l);
  p.hl(x, x + 2, yb - 12, g.h);
  p.hl(x, x + 7, yb - 12, c("#5c6470"));
  p.px(x, yb - 12, c("#7c8590"));
  // foot pedal
  p.hl(x + 2, x + 5, yb + 1 - 1, g.d);
  p.outline();
  return withShadow(p, (S) => ovalSh(S, x0 + 8, yb + 1.5, 5, 1.2));
}

function bookshelf(W: number, D: number): Pix {
  const rise = 30;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const wd = R(HEX.woodDark);
  const fy = box(p, x, yb, w, 41, 3, R(HEX.wood), wd) + 3;
  p.rect(x + 2, fy + 2, w - 4, yb - fy - 4, c(HEX.woodBack));
  p.vl(x + 2, fy + 2, yb - 3, shift(HEX.woodBack, -0.08));
  // grain on the side boards
  for (let y = fy + 3; y < yb - 2; y += 5) {
    p.px(x, y, wd.b);
    p.px(x + w - 1, y + 2, wd.d);
  }
  const r = rng(29);
  const books = ["#c0504d", "#4f81bd", "#9bbb59", "#f2c14e", "#8064a2", "#4bacc6", "#e07a5f", "#d9d2c0", "#2f6a5a"];
  for (let sIdx = 0; sIdx < 4; sIdx++) {
    const base = fy + 9 + sIdx * 10;
    p.hl(x + 1, x + w - 2, base, wd.l);
    p.hl(x + 1, x + w - 2, base + 1, wd.s);
    p.hl(x + 2, x + w - 3, base - 1, shift(HEX.woodBack, -0.12));
    let bx = x + 2;
    while (bx < x + w - 4) {
      const roll = r();
      if (roll < 0.06) {
        bx += 3;
        continue;
      }
      if (roll < 0.11 && bx < x + w - 10) {
        // a horizontal stack
        for (let k = 0; k < 3; k++) {
          const b = R(books[Math.floor(r() * books.length)]!);
          p.hl(bx, bx + 5 - (k % 2), base - 1 - k * 2, b.b);
          p.hl(bx, bx + 5 - (k % 2), base - 2 - k * 2, b.l);
        }
        bx += 7;
        continue;
      }
      if (roll < 0.15 && bx < x + w - 8) {
        // a leaning book
        const b = R(books[Math.floor(r() * books.length)]!);
        p.line(bx, base - 1, bx + 3, base - 7, b.b);
        p.line(bx + 1, base - 1, bx + 4, base - 7, b.s);
        bx += 5;
        continue;
      }
      if (sIdx === 0 && roll > 0.97 && bx < x + w - 10) {
        // a small DNA model on a stand
        for (let k = 0; k < 7; k++) {
          const ph = Math.round(Math.sin(k * 0.9) * 1.5);
          p.px(bx + 2 + ph, base - 2 - k, c(HEX.orange));
          p.px(bx + 2 - ph, base - 2 - k, c(HEX.blue));
        }
        p.hl(bx, bx + 4, base - 1, c(HEX.steelDark));
        bx += 6;
        continue;
      }
      const bw = r() > 0.7 ? 3 : 2;
      const bh = 6 + Math.floor(r() * 3);
      const b = R(books[Math.floor(r() * books.length)]!);
      p.rect(bx, base - bh, bw, bh, b.b);
      p.vl(bx + bw - 1, base - bh, base - 1, b.s);
      p.vl(bx, base - bh, base - 1, b.l);
      if (r() < 0.6) p.hl(bx, bx + bw - 1, base - bh + 1, r() < 0.5 ? c("#e9d58a") : b.d);
      if (r() < 0.4) p.hl(bx, bx + bw - 1, base - 3, b.d);
      bx += bw;
    }
  }
  p.outline();
  items(p, (L) => {
    // on top (the wall face ends just above): a stack of books lying flat and a box file
    const py = fy - 1;
    ["#4f81bd", "#c0504d", "#e9d58a"].forEach((bk, k) => {
      const b = R(bk);
      L.hl(x + 4 + k, x + 12 - k, py - k, b.b);
      L.px(x + 4 + k, py - k, b.l);
      L.px(x + 12 - k, py - k, b.s);
    });
    smallBox(L, x + w - 14, py, "#c9b48a", 9, 3);
  });
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 3));
}

/**
 * Launch Bay: the dock where the FASTQ cartridges land, two per sample (read 1
 * above, read 2 below), in tube order. Labels carry the canon tube colours
 * (sensitive teal, resistant orange); a status light blinks under each.
 */
function cartridgeRack(W: number, D: number): Pix {
  const rise = 30;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const x = x0 + 1;
  const w = W - 2;
  const body = R(HEX.slate);
  const fy = box(p, x, yb, w, 41, 3, R("#6b778a"), body) + 3;
  // header: a dark strip with a row of amber stencil marks and a small status screen
  p.rect(x + 2, fy + 2, w - 4, 4, c(HEX.slateDark));
  p.hl(x + 2, x + w - 3, fy + 2, c("#2a303c"));
  for (let i = 0; i < 5; i++) p.rect(x + 4 + i * 4, fy + 3, 2, 2, c(HEX.amberLamp));
  p.rect(x + w - 20, fy + 3, 16, 2, c("#1f363c"));
  p.hl(x + w - 19, x + w - 19 + ((FRAME * 4) % 13), fy + 3, c(HEX.screenGlow));
  screw(p, x + 2, fy + 1, body);
  screw(p, x + w - 3, fy + 1, body);
  const tubes = ["#4fd1a5", "#4fd1a5", "#ff9f5a", "#ff9f5a", "#4fd1a5", "#4fd1a5", "#ff9f5a", "#ff9f5a"];
  const shell = R("#c9d2dc");
  for (let bay = 0; bay < 2; bay++) {
    const by = fy + 8 + bay * 15;
    // the bay: a dark recess with a shaded upper edge and a lit shelf lip
    p.rect(x + 2, by, w - 4, 13, c("#1d222c"));
    p.hl(x + 2, x + w - 3, by, c("#12151c"));
    p.hl(x + 2, x + w - 3, by + 13, body.l);
    p.hl(x + 2, x + w - 3, by + 14, body.d);
    for (let k = 0; k < 8; k++) {
      const sx = x + 4 + k * 7;
      const label = R(tubes[k]!);
      // a chunky cartridge: light shell, coloured label, one or two pips for read 1 / read 2
      p.rect(sx, by + 2, 5, 10, shell.b);
      p.hl(sx, sx + 4, by + 2, shell.h);
      p.vl(sx, by + 3, by + 11, shell.l);
      p.vl(sx + 4, by + 3, by + 11, shell.s);
      p.hl(sx, sx + 4, by + 11, shell.d);
      p.rect(sx + 1, by + 4, 3, 4, label.b);
      p.hl(sx + 1, sx + 3, by + 4, label.l);
      p.hl(sx + 1, sx + 3, by + 7, label.s);
      p.px(sx + 1, by + 9, c("#56616f"));
      if (bay === 1) p.px(sx + 3, by + 9, c("#56616f"));
      // status light on the shelf lip: a few blink out of step
      const off = FRAME > 0 && (k * 3 + bay * 5 + FRAME) % 4 === 0;
      p.px(sx + 2, by + 13, off ? c("#2c3346") : c(HEX.led));
    }
  }
  // plinth
  p.hl(x + 1, x + w - 2, yb - 2, body.s);
  p.hl(x + 1, x + w - 2, yb - 1, c(HEX.slateDark));
  p.outline();
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 3));
}

function crates(W: number, D: number): Pix {
  const rise = 10;
  const { p, x0, yb } = canvas(W, D, rise, 2);
  const top = R("#6b778a");
  const front = R(HEX.slate);
  const amber = R(HEX.amberLamp);
  const crate = (x: number, b: number, w: number, seed: number) => {
    const fy = box(p, x, b, w, 11, 6, top, front) + 6;
    // lid seam and corner caps on the top, a glowing label window, rivets, stencil stripes
    p.hl(x + 2, x + w - 3, fy - 3, top.s);
    for (const cxx of [x, x + w - 2]) {
      p.rect(cxx, fy, 2, 3, amber.s);
      p.px(cxx, fy, amber.l);
      p.rect(cxx, b - 2, 2, 3, amber.d);
    }
    p.rect(x + 3, fy + 3, w - 6, 3, c("#2c4a52"));
    p.hl(x + 4, x + w - 5, fy + 4, c(HEX.screenGlow));
    p.px(x + 4, fy + 4, c("#c6fff7"));
    p.px(x + 3, fy + 3, c("#1f363c"));
    for (let i = 0; i < 3; i++) p.px(x + 4 + i * 2 + (seed % 2), fy + 8, c("#8a96aa"));
    screw(p, x + 3, fy + 1, front);
    screw(p, x + w - 4, fy + 1, front);
  };
  crate(x0 + 1, yb, 15, 0);
  crate(x0 + 16, yb, 15, 1);
  crate(x0 + 4, yb - 17, 15, 2);
  p.outline();
  return withShadow(p, (S) => boxSh(S, x0, x0 + 31, yb + 1, 6));
}

// ---------------------------------------------------------------- centrepieces

function telescope(W: number, D: number): Pix {
  const rise = 10;
  const pad = 3;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 15;
  const my = yb - 14;
  const leg = R("#5a4a3c");
  const brass = R(HEX.brass);
  // tripod: three wooden legs with brass feet, a spreader
  const feet: Array<[number, number]> = [[cx - 8, yb], [cx + 9, yb], [cx + 1, yb - 2]];
  p.line(cx + 1, my, cx + 1, yb - 2, leg.s);
  p.line(cx, my, cx - 8, yb, leg.b);
  p.line(cx - 1, my + 1, cx - 8, yb - 1, leg.l);
  p.line(cx + 1, my, cx + 9, yb, leg.s);
  p.line(cx + 2, my, cx + 10, yb - 1, leg.d);
  for (const [fx, fy] of feet) p.px(fx, fy, brass.s);
  p.hl(cx - 3, cx + 4, my + 7, leg.s);
  // mount head
  p.rect(cx - 1, my - 2, 4, 3, brass.b);
  p.hl(cx - 1, cx + 2, my - 2, brass.h);
  p.px(cx + 2, my, brass.d);
  // the tube, eyepiece low on the left, objective high on the right
  const tube = R("#eef0f2");
  const x1 = x0 + 4;
  const y1 = my + 2;
  const x2 = x0 + W - 2;
  const y2 = rise - 6;
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
  for (let i = 0; i <= n; i++) {
    const tx = Math.round(x1 + ((x2 - x1) * i) / n);
    const ty = Math.round(y1 + ((y2 - y1) * i) / n);
    const rad = 1 + Math.floor((i / n) * 2);
    for (let k = -rad; k <= rad; k++) {
      const tone = k === -rad ? tube.h : k === -rad + 1 ? tube.l : k === rad ? tube.d : k === rad - 1 && rad > 1 ? tube.s : tube.b;
      p.px(tx, ty + k, tone);
    }
    // brass bands
    if (i === Math.round(n * 0.35) || i === Math.round(n * 0.7)) for (let k = -rad; k <= rad; k++) p.px(tx, ty + k, k === -rad ? brass.h : k === rad ? brass.s : brass.b);
  }
  // finder scope riding on top
  const fx0 = Math.round(x1 + (x2 - x1) * 0.45);
  const fy0 = Math.round(y1 + (y2 - y1) * 0.45) - 4;
  p.line(fx0, fy0, fx0 + 6, fy0 - 3, c("#3a4256"));
  p.px(fx0 + 6, fy0 - 3, c("#9fd8ff"));
  // objective ring and lens, eyepiece
  p.rect(x2 - 2, y2 - 4, 3, 9, brass.b);
  p.vl(x2 - 2, y2 - 4, y2 + 4, brass.h);
  p.vl(x2, y2 - 3, y2 + 4, brass.s);
  p.vl(x2, y2 - 3, y2 + 3, c("#2a3550"));
  p.px(x2, y2 - 2, c("#9fd8ff"));
  p.rect(x1 - 1, y1 - 2, 3, 4, brass.s);
  p.px(x1 - 1, y1 - 2, brass.l);
  p.px(x1 - 2, y1, c("#3a4256"));
  p.outline();
  return withShadow(p, (S) => {
    ovalSh(S, cx + 1, yb + 1, 10, 1.6);
    for (const [fx, fy] of feet) footSh(S, fx, 1, fy + 1);
  });
}

function shears(W: number, D: number): Pix {
  const rise = 36;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const x = x0 + 1;
  const w = W - 2;
  const top = R("#5f6a7d");
  const fr = R(HEX.slateDark);
  const amber = R(HEX.amberLamp);
  // the mill: a dark machine with panel seams, blue windows, rivets, amber lamps and hazard stripes
  const ty = box(p, x, yb, w, 12, 16, top, fr);
  for (let i = 1; i < 4; i++) p.vl(x + i * 16 - 1, ty + 1, ty + 14, top.s);
  for (let i = 0; i < 4; i++) {
    const wx = x + 3 + i * 15;
    p.rect(wx, ty + 5, 10, 4, c("#22314a"));
    p.hl(wx + 1, wx + 8, ty + 6, c("#6ec6ff"));
    p.px(wx + 1, ty + 6, c("#d9f1ff"));
    p.hl(wx + 1, wx + 8, ty + 7, c("#3f78b0"));
    p.hl(wx, wx + 9, ty + 9, top.l);
  }
  for (const rx of [x + 2, x + w - 3]) for (const ry of [ty + 2, ty + 12]) screw(p, rx, ry, top);
  // the slot the blades work in
  const cxs = x0 + Math.floor(W / 2);
  p.rect(cxs - 6, ty + 1, 12, 3, c("#1d2330"));
  p.hl(cxs - 6, cxs + 5, ty + 4, top.l);
  const fy = yb - 11;
  for (let y = fy + 1; y < yb - 1; y++) for (let xx = x + 1; xx < x + w - 1; xx++) if (Math.floor((xx + y) / 3) % 2 === 0) p.px(xx, y, c(HEX.yellow));
  p.hl(x + 1, x + w - 2, fy + 1, shift(HEX.yellow, 0.1));
  p.hl(x + 1, x + w - 2, yb - 1, fr.d);
  // amber warning lamps on the front corners
  for (const lx of [x + 3, x + w - 6]) {
    p.rect(lx, fy - 1, 3, 2, amber.b);
    p.px(lx, fy - 1, amber.h);
    p.px(lx + 2, fy, amber.s);
  }
  p.outline();
  // giant shears standing in the machine
  items(p, (L) => {
    const cx = cxs;
    const blade = R("#dfe5ea");
    const pivotY = 24;
    const bottom = ty + 3;
    const red = R("#d94f4f");
    for (const side of [-1, 1]) {
      // shank (2 px) above the pivot, then a broad blade tapering to its point, edge lit, back shaded
      for (let y = 12; y <= bottom; y++) {
        const t = (y - 12) / (bottom - 12);
        const bx = Math.round(cx + side * (6 - 12 * t));
        const below = y >= pivotY;
        const wdt = below ? Math.max(1, Math.round(4 - ((y - pivotY) / (bottom - pivotY)) * 3.4)) : 2;
        const x0b = side < 0 ? bx - (wdt - 2) : bx;
        for (let k = 0; k < wdt; k++) {
          const edge = side < 0 ? k === 0 : k === wdt - 1;
          const back = side < 0 ? k === wdt - 1 : k === 0;
          L.px(x0b + k, y, edge ? blade.h : back && wdt > 2 ? blade.s : side < 0 ? blade.l : blade.b);
        }
        if (below && wdt >= 3) L.px(side < 0 ? x0b + wdt - 1 : x0b, y, blade.d);
      }
      // handle ring: thick, lit top-left, shaded bottom-right, with a finger rest
      const hx = cx + side * 8 + 0.5;
      for (let yy = 1; yy <= 14; yy++)
        for (let xx = Math.floor(hx - 6); xx <= Math.ceil(hx + 6); xx++) {
          const dx = (xx + 0.5 - hx) / 5;
          const dy = (yy + 0.5 - 7.5) / 6;
          const d = dx * dx + dy * dy;
          const di = ((xx + 0.5 - hx) / 3.1) ** 2 + ((yy + 0.5 - 7.5) / 3.4) ** 2;
          if (d > 0.93 || di <= 1) continue;
          const lit = -dx - dy;
          L.px(xx, yy, lit > 0.75 ? red.h : lit > 0.2 ? red.l : lit > -0.45 ? red.b : lit > -1 ? red.s : red.d);
        }
    }
    // brass pivot screw and a glint on the left blade
    const br = R(HEX.brass);
    L.ell(cx + 0.5, pivotY + 0.5, 2.5, 2.5, br.b);
    L.px(cx - 1, pivotY - 1, br.h);
    L.px(cx, pivotY - 1, br.l);
    L.px(cx + 1, pivotY + 1, br.s);
    L.px(cx + 2, pivotY, br.s);
    L.px(cx, pivotY, br.d);
  });
  // a four-point sparkle off the blade
  const sx = x0 + Math.floor(W / 2) - 3;
  p.px(sx, 33, WHITE_A(A.mist));
  p.px(sx, 31, WHITE_A(A.near));
  p.px(sx, 35, WHITE_A(A.near));
  p.px(sx - 2, 33, WHITE_A(A.near));
  p.px(sx + 2, 33, WHITE_A(A.near));
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 16));
}

function genomeGlobe(W: number, D: number): Pix {
  const rise = 8;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 16;
  const brass = R(HEX.brass);
  // base with a brass top trim and rivets
  const by = box(p, cx - 7, yb, 14, 5, 4, R("#3d4152"), R("#2c2f3d"));
  p.hl(cx - 7, cx + 6, by + 3, brass.b);
  p.hl(cx - 7, cx - 2, by + 3, brass.h);
  screw(p, cx - 5, yb - 2, R("#2c2f3d"));
  screw(p, cx + 4, yb - 2, R("#2c2f3d"));
  p.vl(cx, yb - 12, yb - 9, brass.b);
  p.vl(cx + 1, yb - 12, yb - 9, brass.s);
  // the globe: shaded sphere with chromosome bands along latitudes and a cool rim light
  const cy = 15;
  const g = R("#6fa8dc");
  const bands = ["#f08a4b", "#78c07a", "#f2c14e", "#e86a9a", "#9b87d6"];
  sphere(p, cx, cy, 12, g, (xx, yy, lvl) => {
    for (let i = 0; i < bands.length; i++) {
      const by0 = cy - 8 + i * 4;
      const bend = Math.round(((xx - cx) / 12) ** 2 * 1.5);
      if (yy === by0 + bend && (xx + i * 2 + FRAME) % 5 < 3) {
        const br = R(bands[i]!);
        return lvl >= 3 ? br.l : lvl === 2 ? br.b : lvl === 1 ? br.s : br.d;
      }
    }
    return 0;
  }, c("#a9d8f5"));
  p.px(cx - 6, cy - 7, c("#ffffff"));
  p.px(cx - 5, cy - 7, g.h);
  // brass meridian: lit on the upper left, shaded lower right, with axis pins
  for (let yy = cy - 14; yy <= cy + 14; yy++)
    for (let xx = cx - 14; xx <= cx + 14; xx++) {
      const dx = (xx + 0.5 - cx) / 13;
      const dy = (yy + 0.5 - cy) / 13;
      const d = dx * dx + dy * dy;
      if (d > 1.0001) continue;
      const din = ((xx + 0.5 - cx) / 12) ** 2 + ((yy + 0.5 - cy) / 12) ** 2;
      if (din <= 1.0001 && !(xx > cx - 3 && xx < cx + 3 && Math.abs(yy - cy) > 10)) continue;
      if (din <= 1.0001) continue;
      const lit = -dx - dy;
      p.px(xx, yy, lit > 0.9 ? brass.h : lit > 0 ? brass.l : lit > -0.9 ? brass.b : brass.s);
    }
  p.px(cx, cy - 13, brass.h);
  p.px(cx, cy + 13, brass.s);
  p.outline();
  return withShadow(p, (S) => ovalSh(S, cx, yb + 1.5, 10, 1.6));
}

function river(W: number, D: number): Pix {
  const rise = 1;
  const { p, x0 } = canvas(W, D, rise, 0);
  const yb = rise + D - 1;
  const water = R("#3f84bf");
  const bank = R("#7d8796");
  const y0 = rise;
  // water: deeper in the middle, lighter towards the banks
  p.rect(x0, y0, W, D, water.b);
  p.rect(x0, y0 + 10, W, D - 18, shift("#3f84bf", -0.04));
  p.rect(x0, y0 + 13, W, D - 24, water.s);
  // banks: stone edge with lit tops and dark joints, foam where water meets them
  p.hl(x0, x0 + W - 1, y0 - 1, bank.h);
  p.hl(x0, x0 + W - 1, y0, bank.b);
  p.hl(x0, x0 + W - 1, y0 + 1, bank.s);
  p.hl(x0, x0 + W - 1, y0 + 2, water.d);
  p.hl(x0, x0 + W - 1, y0 + 3, water.s);
  p.hl(x0, x0 + W - 1, yb - 1, bank.l);
  p.hl(x0, x0 + W - 1, yb, bank.b);
  p.hl(x0, x0 + W - 1, yb + 1, bank.s);
  for (let bx = x0 + 5; bx < x0 + W; bx += 9) {
    p.px(bx, y0, bank.d);
    p.px(bx + 4, yb, bank.d);
    p.px(bx + 1, y0 - 1, bank.l);
  }
  const r = rng(41);
  // the current flows right (downstream): foam and ripples drift with the frame
  const drift = FRAME * 2;
  for (let fx = x0; fx < x0 + W; fx++) {
    const sx = x0 + ((fx - x0 + drift) % W);
    if (r() < 0.45) p.px(sx, y0 + 4, water.l);
    if (r() < 0.5) p.px(sx, yb - 2, r() < 0.5 ? water.h : water.l);
  }
  // ripples
  for (let i = 0; i < W / 5; i++) {
    const rx = x0 + ((Math.floor(r() * (W - 6)) + drift) % (W - 6));
    const ry = y0 + 6 + Math.floor(r() * (D - 11));
    const len = 2 + Math.floor(r() * 3);
    p.hl(rx, rx + len, ry, r() > 0.6 ? water.h : water.l);
    p.hl(rx + 1, rx + len - 1, ry + 1, water.d);
  }
  // salmon swimming upstream (to the left): dark back, pink-silver flank, belly highlight, fins, a wake
  const fish = R("#f08a6a");
  for (const [n, [fx, fy]] of ([[20, 9], [58, 20], [97, 12], [131, 23], [166, 15]] as const).entries()) {
    // each salmon holds against the current, edging forward and back
    const x = x0 + fx - [0, 1, 2, 1][(FRAME + n) % 4]!;
    const y = y0 + fy;
    p.hl(x - 1, x + 7, y + 3, water.d);
    p.hl(x + 12, x + 14, y + 1, water.h);
    p.hl(x + 12, x + 16, y + 2, water.l);
    // back (darker, with a dorsal fin), flank with the eye, light belly, forked tail
    p.hl(x + 1, x + 6, y, fish.s);
    p.hl(x + 2, x + 5, y, shift("#f08a6a", -0.28));
    p.px(x + 4, y - 1, fish.s);
    p.hl(x, x + 7, y + 1, fish.b);
    p.hl(x + 1, x + 6, y + 2, fish.l);
    p.hl(x + 2, x + 4, y + 2, fish.h);
    p.px(x + 1, y + 1, c("#2a1c26"));
    p.px(x, y + 1, fish.s);
    p.px(x + 3, y + 1, shift("#f08a6a", 0.08));
    p.px(x + 8, y + 1, fish.s);
    p.px(x + 9, y, fish.s);
    p.px(x + 9, y + 2, fish.s);
    p.px(x + 10, y - 1, fish.b);
    p.px(x + 10, y + 3, fish.b);
  }
  return p;
}

function pillar(W: number, D: number): Pix {
  const rise = 32;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const stone = R(HEX.indigo);
  const brass = R(HEX.brass);
  const rim = c("#8f86e0");
  // stepped plinth
  p.rect(cx - 7, yb - 2, 14, 3, stone.s);
  p.hl(cx - 7, cx + 6, yb - 2, stone.l);
  p.hl(cx - 7, cx + 6, yb, stone.d);
  p.rect(cx - 6, yb - 4, 12, 2, stone.b);
  p.hl(cx - 6, cx + 5, yb - 4, brass.b);
  p.hl(cx - 6, cx - 2, yb - 4, brass.h);
  // fluted shaft
  for (let i = 0; i < 10; i++) {
    const tone = cylTone(i, 10, stone, rim);
    p.vl(cx - 5 + i, 9, yb - 5, tone);
    if (i % 3 === 1 && i < 8) p.vl(cx - 5 + i, 11, yb - 7, shift(tone, -0.06));
  }
  for (const by of [16, 30]) {
    p.hl(cx - 5, cx + 4, by, brass.b);
    p.hl(cx - 4, cx - 2, by, brass.h);
    p.hl(cx + 2, cx + 4, by, brass.s);
    p.hl(cx - 5, cx + 4, by + 1, stone.d);
  }
  // capital and the glowing orb
  p.rect(cx - 6, 6, 12, 3, brass.b);
  p.hl(cx - 6, cx + 5, 6, brass.h);
  p.hl(cx - 6, cx + 5, 8, brass.s);
  p.px(cx + 5, 7, brass.s);
  sphere(p, cx, 3.5, 3, R("#b9a3ff"));
  p.px(cx - 1, 2, c("#ffffff"));
  p.outline();
  const out = withShadow(p, (S) => ovalSh(S, cx, yb + 1.5, 8, 1.6));
  // halo and sparkle around the orb
  out.ring(cx, 3.5, FRAME % 2 ? 5.5 : 5, FRAME % 2 ? 4.5 : 4, col("#cdb8ff", A.far));
  out.px(FRAME < 2 ? cx + 4 : cx - 5, FRAME < 2 ? 0 : 1, WHITE_A(A.mist));
  return out;
}

function volcanoModel(W: number, D: number): Pix {
  const rise = 12;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 24;
  const rock = R("#7a4a36");
  const peak = 16;
  const base = yb - 1;
  const r = rng(77);
  const tones = [rock.h, rock.l, rock.b, rock.s, rock.d];
  // the cone in five tones across, lit from the left, with strata
  for (let y = peak; y <= base; y++) {
    const t = (y - peak) / (base - peak);
    const half = Math.round(4 + t * 19);
    for (let xx = cx - half; xx <= cx + half; xx++) {
      const u = (xx - (cx - half)) / (2 * half + 1);
      const v = u + (BAYER[(xx & 1) + 2 * (y & 1)]! / 4 - 0.375) * 0.06;
      const lvl = v < 0.06 ? 1 : v < 0.2 ? 0 : v < 0.42 ? 1 : v < 0.62 ? 2 : v < 0.84 ? 3 : 4;
      p.px(xx, y, tones[lvl]!);
    }
  }
  for (let sy = peak + 8; sy < base - 2; sy += 7) {
    let yy = sy;
    const t = (sy - peak) / (base - peak);
    const half = Math.round(4 + t * 19);
    for (let xx = cx - half + 1; xx < cx + half; xx++) {
      if (r() < 0.25) yy += r() < 0.5 ? -1 : 1;
      yy = Math.max(sy - 1, Math.min(sy + 1, yy));
      const u = (xx - (cx - half)) / (2 * half + 1);
      p.px(xx, yy, u < 0.42 ? rock.b : rock.d);
    }
  }
  // boulders at the foot
  for (const [bx, bw] of [[-20, 3], [-12, 2], [15, 3], [8, 2]] as const) {
    p.ell(cx + bx, base - 1, bw, 1.5, rock.s);
    p.px(cx + bx - 1, base - 2, rock.l);
  }
  p.hl(cx - 23, cx + 23, yb, rock.d);
  // crater rim and lava pool
  const lava = R("#ff8a3d");
  p.hl(cx - 4, cx + 4, peak - 1, rock.l);
  p.hl(cx - 3, cx + 3, peak, c(FRAME % 2 ? "#fff0b8" : "#ffe08a"));
  p.hl(cx - 4, cx + 4, peak + 1, lava.h);
  p.px(cx - 4, peak + 1, rock.l);
  p.px(cx + 4, peak + 1, rock.s);
  // lava streams: bright core, orange edges, cooling crust lower down
  for (const [sx, slope] of [[-2, -0.35], [1, 0.25], [3, 0.6]] as const) {
    for (let k = 0; k < 26; k++) {
      const xx = Math.round(cx + sx + slope * k);
      const y = peak + 2 + k;
      if (y > base - 3) break;
      const cool = k > 17;
      p.px(xx, y, cool ? lava.s : (k - FRAME * 2 + 24) % 6 < 4 ? lava.b : c("#ffd36b"));
      if (!cool) {
        p.px(xx + 1, y, lava.s);
        if (k % 3 === 0) p.px(xx - 1, y, lava.l);
      }
    }
  }
  p.outline();
  // glow, embers and smoke above the crater
  const out = withShadow(p, (S) => {
    ovalSh(S, cx + 1, yb + 1, 23, 2);
  });
  out.ell(cx, peak - 1, 7, 3, col(HEX.amberLamp, A.far));
  out.ell(cx, peak, 4, 2, col("#ffd36b", A.far));
  for (const [ex, ey] of [[-3, 11], [2, 9], [5, 12], [-1, 6]] as const) {
    // embers rise and fade in a loop
    const y = ey - FRAME * 2 < 3 ? ey - FRAME * 2 + 8 : ey - FRAME * 2;
    out.px(cx + ex, y, c(y < 8 ? "#ff8a3d" : "#ffd36b"));
  }
  const puff = FRAME === 1 || FRAME === 2 ? 0.5 : 0;
  for (const [dx, dy, rr] of [[-2, 9, 3], [2, 5, 3.5], [-1, 1.5, 2.5]] as const) {
    out.ell(cx + dx + puff, dy - puff, rr, rr * 0.8, col("#cfc8bf", A.mist));
    out.ell(cx + dx - 0.7 + puff, dy - 0.6 - puff, rr * 0.6, rr * 0.45, col("#f1ece4", A.mist));
  }
  return out;
}

function councilTable(W: number, D: number): Pix {
  const rise = 3;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + W / 2;
  const cy = rise + D / 2 - 1;
  const rx = W / 2 - 2;
  const ry = D / 2 - 5;
  const t = R("#2f3370");
  const brass = R(HEX.brass);
  // edge band (thickness) with a brass trim, then the top: lit towards the upper left, shaded lower right
  p.ell(cx, cy + 4, rx, ry, t.d);
  p.ell(cx, cy + 3, rx, ry, brass.s);
  p.ell(cx, cy + 2, rx, ry, t.s);
  for (let yy = Math.floor(cy - ry); yy <= cy + ry; yy++)
    for (let xx = Math.floor(cx - rx); xx <= cx + rx; xx++) {
      const dx = (xx + 0.5 - cx) / rx;
      const dy = (yy + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1.0001) continue;
      const lit = -dx * 0.55 - dy + (BAYER[(xx & 1) + 2 * (yy & 1)]! / 4 - 0.375) * 0.12;
      p.px(xx, yy, lit > 0.75 ? t.l : lit < -0.7 ? t.s : t.b);
    }
  litRim(p, cx, cy, rx, ry, t.h, t.l);
  // brass inlay ring, lit on the upper left
  for (let yy = Math.floor(cy - ry); yy <= cy + ry; yy++)
    for (let xx = Math.floor(cx - rx); xx <= cx + rx; xx++) {
      const dx = (xx + 0.5 - cx) / (rx - 7);
      const dy = (yy + 0.5 - cy) / (ry - 6);
      const d = dx * dx + dy * dy;
      const di = ((xx + 0.5 - cx) / (rx - 8)) ** 2 + ((yy + 0.5 - cy) / (ry - 7)) ** 2;
      if (d <= 1.0001 && di > 1.0001) p.px(xx, yy, -dx - dy > 0.6 ? brass.h : -dx - dy > -0.6 ? brass.b : brass.s);
    }
  // a constellation inlaid in the top: brass stars joined by faint lines
  const stars: Array<[number, number]> = [[-30, -4], [-22, 2], [-12, -3], [-4, 5], [10, -5], [18, 2], [28, -2], [34, 4]];
  for (let i = 0; i + 1 < stars.length; i++) {
    if (i === 3) continue;
    const [ax, ay] = stars[i]!;
    const [bx, by] = stars[i + 1]!;
    p.line(Math.round(cx + ax), Math.round(cy + ay), Math.round(cx + bx), Math.round(cy + by), t.l);
  }
  for (const [sx, sy] of stars) {
    p.px(Math.round(cx + sx), Math.round(cy + sy), brass.h);
    p.px(Math.round(cx + sx) + 1, Math.round(cy + sy), brass.s);
  }
  // hologram emitter at the centre: a brass collar round a glowing lens
  p.ell(cx, cy, 5, 2.2, brass.s);
  p.ell(cx, cy - 0.5, 4.5, 1.8, brass.b);
  p.hl(Math.round(cx) - 3, Math.round(cx) - 1, Math.round(cy) - 2, brass.h);
  p.ell(cx, cy - 0.5, 2.5, 1, c("#2a7fa8"));
  p.hl(Math.round(cx) - 1, Math.round(cx), Math.round(cy) - 1, c("#7fe6ff"));
  p.px(Math.round(cx) - 1, Math.round(cy) - 1, c("#e6fbff"));
  // a small screen at each seat, glowing
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const sx = Math.round(cx + Math.cos(a) * (rx - 4));
    const sy = Math.round(cy + Math.sin(a) * (ry - 3));
    p.rect(sx - 2, sy - 1, 4, 2, c("#9fd8ff"));
    p.hl(sx - 2, sx + 1, sy - 1, c("#d8f2ff"));
    p.px(sx + 1, sy, c("#5aa9e6"));
  }
  p.outline();
  const out = withShadow(p, (S) => {
    S.ell(cx + 2, cy + ry + 4, rx - 2, 3.2, SH_SOFT);
    S.ell(cx + 1.5, cy + ry + 3.5, rx - 6, 2.4, SH_FAR);
  });
  // a faint beam of light rising from the lens
  out.rect(Math.round(cx) - 2, Math.round(cy) - 7, 4, 6, col("#7fe6ff", A.soft));
  out.rect(Math.round(cx) - 1, Math.round(cy) - 6, 2, 5, col("#bff3ff", A.far));
  return out;
}

function keyPedestal(W: number, D: number): Pix {
  const rise = 14;
  const pad = 3;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const s = R(HEX.indigo);
  const brass = R(HEX.brass);
  for (let i = 0; i < 8; i++) p.vl(cx - 4 + i, rise - 1, yb - 2, cylTone(i, 8, s, c("#8f86e0")));
  p.hl(cx - 4, cx + 3, rise + 6, brass.b);
  p.hl(cx - 3, cx - 1, rise + 6, brass.h);
  p.rect(cx - 6, rise - 3, 12, 3, brass.b);
  p.hl(cx - 6, cx + 5, rise - 3, brass.h);
  p.hl(cx - 6, cx + 5, rise - 1, brass.s);
  p.rect(cx - 6, yb - 1, 12, 2, s.d);
  p.hl(cx - 6, cx + 5, yb - 1, s.s);
  p.hl(cx - 5, cx + 4, yb - 2, brass.b);
  p.outline();
  // the floating key in a soft halo, with a sparkle
  const out = withShadow(p, (S) => ovalSh(S, cx, yb + 1.5, 7, 1.5));
  out.ell(cx, 6, 7, 5, col("#ffe08a", A.soft));
  out.ell(cx, 6, 4, 3, col("#ffe08a", A.far));
  const k = new Pix(out.w, out.h);
  const gold = R("#f2c14e");
  // a classic key, hand-placed: an open round bow, a lit shaft, two teeth
  k.stamp(
    [
      ".hll.........",
      "l...g........",
      "l...gllllllll",
      "g...gssssssgs",
      ".gsg....s.s..",
      "........s.s..",
    ],
    { h: gold.h, l: gold.l, g: gold.b, s: gold.s },
    cx - 7,
    2,
  );
  k.outline();
  out.blit(k, 0, 0);
  // a sparkle that hops around the key
  const [sx, sy] = ([[6, 2], [6, 2], [-6, 5], [1, 1]] as const)[FRAME % 4]!;
  out.px(cx + sx, sy, WHITE_A(A.mist));
  if (FRAME % 4 !== 1) {
    out.px(cx + sx, sy - 1, WHITE_A(A.near));
    out.px(cx + sx + 1, sy, WHITE_A(A.near));
    out.px(cx + sx - 1, sy, WHITE_A(A.near));
    out.px(cx + sx, sy + 1, WHITE_A(A.near));
  }
  return out;
}

// ---------------------------------------------------------------- registry

export const PROP_DRAWERS: Record<PropKind, Drawer> = {
  coat_rack: { rise: 24, pad: 2, draw: coatRack },
  water_cooler: { rise: 12, pad: 1, draw: waterCooler },
  plant: { rise: 6, pad: 3, draw: (W, D) => plant(W, D, false) },
  plant_tall: { rise: 25, pad: 3, draw: (W, D) => plant(W, D, true) },
  filing: { rise: 14, pad: 2, draw: filing },
  fume_hood: { rise: 30, pad: 2, draw: fumeHood },
  fridge: { rise: 26, pad: 2, draw: fridge },
  freezer: { rise: 26, pad: 2, draw: freezer },
  sink: { rise: 12, pad: 2, draw: sink },
  shelf: { rise: 28, pad: 2, draw: shelf },
  wall_bench_qc: { rise: 22, pad: 2, draw: wallBenchQc },
  cylinders: { rise: 22, pad: 2, draw: cylinders },
  server_rack: { rise: 26, pad: 2, draw: serverRack },
  bench_prep: { rise: 17, pad: 2, draw: benchPrep },
  bench_scope: { rise: 18, pad: 2, draw: benchScope },
  bench_pcr: { rise: 17, pad: 2, draw: benchPcr },
  table_round: { rise: 8, pad: 2, draw: tableRound },
  chair_l: { rise: 8, pad: 1, draw: (W, D) => chair(W, D, "left") },
  chair_r: { rise: 8, pad: 1, draw: (W, D) => chair(W, D, "right") },
  chair_up: { rise: 8, pad: 1, draw: (W, D) => chair(W, D, "up") },
  stool: { rise: 4, pad: 1, draw: stool },
  sofa: { rise: 9, pad: 2, draw: sofa },
  coffee_table: { rise: 4, pad: 2, draw: coffeeTable },
  cryo_shipper: { rise: 8, pad: 2, draw: cryoShipper },
  desk_monitors: { rise: 14, pad: 2, draw: (W, D) => deskMonitors(W, D) },
  bin_bio: { rise: 2, pad: 1, draw: binBio },
  bin: { rise: 1, pad: 1, draw: bin },
  bookshelf: { rise: 30, pad: 2, draw: bookshelf },
  cartridge_rack: { rise: 30, pad: 2, draw: cartridgeRack },
  crates: { rise: 10, pad: 2, draw: crates },
  telescope: { rise: 10, pad: 3, draw: telescope },
  shears: { rise: 36, pad: 2, draw: shears },
  genome_globe: { rise: 8, pad: 2, draw: genomeGlobe },
  river: { rise: 1, draw: river },
  control_desk: { rise: 14, pad: 2, draw: (W, D) => deskMonitors(W, D, "#24204a", "#b9a7ff", "#7c82a0", "#4f5470") },
  telemetry_bank: { rise: 22, pad: 2, draw: telemetryBank },
  hologram_table: { rise: 29, pad: 2, draw: hologramTable },
  compute_core: { rise: 30, pad: 2, draw: computeCore },
  pillar: { rise: 32, pad: 2, draw: pillar },
  volcano_model: { rise: 12, pad: 2, draw: volcanoModel },
  council_table: { rise: 3, pad: 2, draw: councilTable },
  key_pedestal: { rise: 14, pad: 3, draw: keyPedestal },
};

/** Footprint of a prop kind in art pixels (16 per tile). */
/** Props with a looping idle animation: number of frames and frames per second. */
export const PROP_ANIM: Partial<Record<PropKind, { frames: number; fps: number }>> = {
  server_rack: { frames: 4, fps: 3 },
  cartridge_rack: { frames: 4, fps: 2 },
  coffee_table: { frames: 4, fps: 3 },
  cryo_shipper: { frames: 4, fps: 3 },
  plant: { frames: 4, fps: 1.5 },
  plant_tall: { frames: 4, fps: 1.5 },
  desk_monitors: { frames: 2, fps: 2 },
  control_desk: { frames: 2, fps: 2 },
  telemetry_bank: { frames: 4, fps: 2 },
  hologram_table: { frames: 4, fps: 2 },
  compute_core: { frames: 4, fps: 2 },
  genome_globe: { frames: 5, fps: 4 },
  river: { frames: 4, fps: 4 },
  volcano_model: { frames: 4, fps: 5 },
  pillar: { frames: 4, fps: 3 },
  key_pedestal: { frames: 4, fps: 3 },
};

/** One frame of a prop (frame 0 is the still picture `PROP_DRAWERS[kind].draw` paints). */
export function drawPropFrame(kind: PropKind, frame: number): Pix {
  const { W, D } = propSize(kind);
  FRAME = frame;
  try {
    return PROP_DRAWERS[kind].draw(W, D);
  } finally {
    FRAME = 0;
  }
}

export function propSize(kind: PropKind): { W: number; D: number } {
  const k = PROP_KINDS[kind];
  return { W: k.w * 16, D: k.d * 16 };
}

// ---------------------------------------------------------------- station machines

/** Art pixels the Lumen sequencer sprite extends above its footprint. */
export const SEQ_RISE = 45;

/**
 * The Lumen sequencer: a big white instrument with a glowing optical eye and
 * four base-colour lane lights. Canvas (W + 2) × (SEQ_RISE + D + 2),
 * footprint at (1, SEQ_RISE); `lit` 0–3 animates the lights.
 */
export function sequencer(W: number, D: number, lit: number): Pix {
  const p = new Pix(W + 2, SEQ_RISE + D + 2);
  const x = 2;
  const w = W - 2;
  const yb = SEQ_RISE + D - 2;
  const body = R("#eef0f3");
  const tp = R("#f7f8fa");
  const top = box(p, x, yb, w, 40, 12, tp, body);
  const fy = top + 12;
  // top: flow-cell bay under a tinted glass lid, vents, a status strip along the front edge
  p.rect(x + 5, top + 3, w - 10, 6, body.s);
  p.rect(x + 7, top + 4, w - 14, 4, c("#c9d1db"));
  p.hl(x + 7, x + w - 8, top + 4, c("#dfe5ec"));
  p.rect(x + 12, top + 5, 10, 2, c("#6e62c9"));
  p.hl(x + 12, x + 21, top + 5, c("#9b8cff"));
  glare(p, x + 7, top + 4, w - 14, 4, 4, 90);
  for (let vx = x + w - 12; vx < x + w - 4; vx += 2) p.vl(vx, top + 1, top + 2, body.s);
  const strip = [c("#9b8cff"), c("#b3a7ff"), c("#c9bcff"), c("#b3a7ff")][lit % 4]!;
  p.hl(x, x + w - 1, fy, strip);
  p.hl(x, x + w - 1, fy + 1, c("#6e62c9"));
  p.px(x + 3 + ((lit * 13) % (w - 6)), fy, c("#f0ebff"));
  // a darker side panel with a vent grille gives the body some volume
  p.rect(x + w - 6, fy + 2, 5, yb - fy - 4, body.s);
  p.vl(x + w - 6, fy + 2, yb - 3, body.d);
  p.vl(x + w - 5, fy + 2, yb - 3, body.l);
  for (let vy = fy + 5; vy < fy + 20; vy += 2) p.hl(x + w - 4, x + w - 3, vy, body.d);
  // panel seams and screws
  p.vl(x + 28, fy + 2, yb - 13, body.s);
  for (const [sx, sy] of [[x + 2, fy + 3], [x + w - 8, fy + 3], [x + 2, yb - 13], [x + w - 8, yb - 13]] as const) screw(p, sx, sy, body);
  // front: the Lumen's eye (left) and the lane display (right)
  const ex = x + 4;
  const ey = fy + 5;
  p.rrect(ex - 1, ey - 1, 24, 20, c("#c9d1db"), 2);
  p.hl(ex, ex + 21, ey - 1, c("#ffffff"));
  p.rrect(ex, ey, 22, 18, c("#1b1f3a"), 1);
  const glow = [c("#c9bcff"), c("#ddd3ff"), c("#f0ebff"), c("#ddd3ff")][lit % 4]!;
  p.ell(ex + 11, ey + 9, 7.5, 7.5, c("#2d2766"));
  p.ring(ex + 11, ey + 9, 7.5, 7.5, c("#4a4196"));
  p.ell(ex + 11, ey + 9, 6, 6, c("#3e3486"));
  p.ell(ex + 11, ey + 9, 4.5, 4.5, c("#5b4bb5"));
  p.ell(ex + 11, ey + 9, 3, 3, c("#9b8cff"));
  p.ell(ex + 11, ey + 9, 1.5, 1.5, glow);
  p.px(ex + 8, ey + 6, c("#ffffff"));
  p.px(ex + 9, ey + 6, c("#d9d1ff"));
  p.px(ex + 8, ey + 7, c("#d9d1ff"));
  p.px(ex + 14, ey + 13, c("#7a6ad8"));
  const dx = x + 30;
  const dw = w - 38;
  p.rect(dx - 1, ey - 1, dw + 2, 10, c("#c9d1db"));
  p.rect(dx, ey, dw, 8, c("#1b1f3a"));
  for (let i = 0; i < Math.floor((dw - 2) / 2); i++) p.vl(dx + 1 + i * 2, ey + 2, ey + 5, (i + lit) % 4 === 0 ? c("#c9bcff") : c("#6e62c9"));
  p.hl(dx, dx + dw - 1, ey, c("#2a2f52"));
  // the four base colours (A, C, G, T lane lights)
  ["#7bd389", "#6ec6ff", "#ffd166", "#ff8c69"].forEach((b, i) => {
    const on = (lit + i) % 4 !== 3;
    p.rect(dx + i * 6, ey + 11, 4, 3, on ? c(b) : shift(b, -0.3));
    if (on) {
      p.px(dx + i * 6, ey + 11, shift(b, 0.18));
      p.hl(dx + i * 6, dx + i * 6 + 3, ey + 14, col(b, A.far));
    }
  });
  // reagent drawer with a handle
  p.rect(x + 4, yb - 11, w - 12, 7, body.l);
  p.hl(x + 4, x + w - 9, yb - 11, body.h);
  p.hl(x + 4, x + w - 9, yb - 5, body.s);
  p.vl(x + w - 9, yb - 10, yb - 5, body.s);
  const hx0 = x + Math.floor(w / 2) - 7;
  p.hl(hx0, hx0 + 10, yb - 8, c(HEX.steelDark));
  p.hl(hx0, hx0 + 10, yb - 9, c("#c3ccd4"));
  p.px(hx0, yb - 9, c("#ffffff"));
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  p.hl(x, x + w - 1, yb - 2, shift(HEX.kick, -0.12));
  p.outline();
  return withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 12));
}

/** Art pixels the console desk sprite extends above its footprint. */
export const CONSOLE_RISE = 40;

/**
 * A terminal console: a steel desk with monitors, a keyboard and a status
 * lamp, amber trim (the Flow Deck accent). Canvas (W + 2) × (CONSOLE_RISE + D + 2),
 * footprint at (1, CONSOLE_RISE).
 */
export function consoleDesk(W: number, D: number): Pix {
  const p = new Pix(W + 2, CONSOLE_RISE + D + 2);
  const x = 2;
  const w = W - 2;
  const yb = CONSOLE_RISE + D - 2;
  const fr = R(HEX.slate);
  const top = box(p, x, yb, w, 7, 9, R("#9aa6b4"), fr);
  // amber trim along the desk's front edge, then the knee space between the legs
  const amber = R(HEX.amberLamp);
  p.hl(x, x + w - 1, yb - 6, amber.s);
  p.hl(x + 1, x + 6, yb - 6, amber.l);
  p.rect(x + 4, yb - 5, w - 8, 6, c("#2c3342"));
  p.hl(x + 4, x + w - 5, yb - 5, c("#232836"));
  p.vl(x + 3, yb - 5, yb, fr.d);
  p.vl(x + w - 4, yb - 5, yb, fr.l);
  p.vl(x + w - 9, yb - 4, yb - 1, c("#171b24"));
  for (const sx of [x + 1, x + w - 2]) screw(p, sx, yb - 3, fr);
  p.outline();
  items(p, (L) => {
    const n = Math.max(1, Math.round(w / 15));
    const mw = 13;
    const gap = Math.floor((w - n * mw) / (n + 1));
    for (let i = 0; i < n; i++) monitor(L, x + gap + i * (mw + gap), top + 2, mw, 11, HEX.screen, HEX.screenGlow, 31 + i * 7);
    keyboard(L, x + Math.floor(w / 2) - 7, top + 6, 14);
    // status lamp on a pole
    L.vl(x + w - 4, top - 18, top + 1, c(HEX.steelDark));
    L.vl(x + w - 5, top - 18, top + 1, c("#9aa3ad"));
    L.rect(x + w - 6, top - 22, 4, 4, c("#5df2a4"));
    L.hl(x + w - 6, x + w - 3, top - 22, c("#b9ffd9"));
    L.px(x + w - 6, top - 21, c("#ffffff"));
    L.vl(x + w - 3, top - 21, top - 19, c("#2fb877"));
  });
  const out = withShadow(p, (S) => boxSh(S, x - 1, x + w, yb + 1, 9));
  // the lamp's glow
  out.ell(x + w - 4, top - 20, 4, 4, col("#5df2a4", A.soft));
  return out;
}

/** One frame of the console desk (its monitors' cursors blink): frames 0–1. */
export function consoleDeskFrame(W: number, D: number, frame: number): Pix {
  FRAME = frame;
  try {
    return consoleDesk(W, D);
  } finally {
    FRAME = 0;
  }
}
