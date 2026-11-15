/**
 * Pixel-art furniture and lab equipment in 3/4 top-down view (ADR-0011).
 *
 * All sizes are art pixels (16 per tile). A drawer returns a buffer of
 * (W + 2·pad) × (rise + D + 2) pixels whose floor footprint (W × D) starts at
 * (pad, rise): objects stand on the footprint's last row and rise up to
 * `rise` pixels above its first row. Bodies stay one pixel inside the
 * footprint so `Pix.outline()` has room; small items on worktops are painted
 * on their own layer and outlined separately.
 *
 * Palettes follow the world bible (§7): the Bench Deck lab is warm white
 * with teal accents, the Flow Deck industrial slate with amber, the
 * Observatory night-sky indigo with brass.
 */
import { PROP_KINDS, type PropKind } from "../map";
import { col, Pix, ramp, rng, shift, type C, type Ramp } from "./pixel";

export interface Drawer {
  /** Art pixels the sprite extends above the footprint's first row. */
  rise: number;
  /** Extra art pixels on the left and right of the footprint. */
  pad?: number;
  draw: (W: number, D: number) => Pix;
}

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
  indigo: "#3b3a78",
  brass: "#d2a84a",
  leaf: "#5fa25c",
  pot: "#e6dccb",
};
const c = (hex: string): C => col(hex);
const R = (hex: string): Ramp => ramp(hex);
const SHADOW = col("#2a1c26", 58);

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

// ---------------------------------------------------------------- primitives

/** New buffer for a prop and the coordinates of its footprint (left column, last row). */
function canvas(W: number, D: number, rise: number, pad: number): { p: Pix; x0: number; yb: number } {
  return { p: new Pix(W + 2 * pad, rise + D + 2), x0: pad, yb: rise + D - 1 };
}

/** Put `p` over a soft floor shadow (a flat ellipse). */
function shadowEll(p: Pix, cx: number, cy: number, rx: number, ry: number): Pix {
  const out = new Pix(p.w, p.h);
  out.ell(cx, cy, rx, ry, SHADOW);
  out.blit(p, 0, 0);
  return out;
}

/** Put `p` over a rectangular contact shadow (furniture standing against a wall). */
function shadowRect(p: Pix, x: number, y: number, w: number, h: number): Pix {
  const out = new Pix(p.w, p.h);
  out.rrect(x, y, w, h, SHADOW, 1);
  out.blit(p, 0, 0);
  return out;
}

/** Paint small objects on their own layer, outline them, and lay them on `p`. */
function items(p: Pix, draw: (L: Pix) => void): void {
  const L = new Pix(p.w, p.h);
  draw(L);
  L.outline();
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
  p.hl(x, x + w - 1, y0 + td - 1, top.l);
  p.vl(x + w - 1, y0 + 1, y0 + td - 1, top.s);
  p.rect(x, yb - h + 1, w, h, front.b);
  p.hl(x, x + w - 1, yb - h + 1, front.s);
  p.vl(x, yb - h + 2, yb - 1, front.l);
  p.vl(x + w - 1, yb - h + 1, yb, front.s);
  p.hl(x, x + w - 1, yb, front.d);
  return y0;
}

/** Cabinet doors across a front face (rows y0…y1), with small handles. */
function doors(p: Pix, x: number, w: number, y0: number, y1: number, front: Ramp, n: number): void {
  const dw = Math.floor(w / n);
  for (let i = 0; i < n; i++) {
    const dx = x + i * dw;
    const ww = i === n - 1 ? w - dw * (n - 1) : dw;
    p.vl(dx + ww - 1, y0, y1, front.s);
    p.hl(dx, dx + ww - 2, y0, front.l);
    const hx = dx + Math.floor(ww / 2) - 1;
    p.hl(hx, hx + 2, y0 + 2, c(HEX.handle));
  }
}

/** Lab bench: worktop (td deep) over cabinets (h tall, last row yb). Returns the worktop's first row. */
function bench(p: Pix, x: number, yb: number, w: number, td: number, h = 11): number {
  const top = R(HEX.benchTop);
  const front = R(HEX.benchFront);
  const y0 = box(p, x, yb, w, h, td, top, front);
  const fy = yb - h + 1;
  // worktop thickness, then doors, then the kick plate
  p.hl(x, x + w - 1, fy, top.s);
  p.hl(x, x + w - 1, fy + 1, top.d);
  doors(p, x + 1, w - 2, fy + 2, yb - 3, front, Math.max(1, Math.round(w / 16)));
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  p.hl(x, x + w - 1, yb - 2, shift(HEX.kick, 0.08));
  return y0;
}

// ---------------------------------------------------------------- worktop items (painted on an item layer)

function bottle(L: Pix, x: number, yb: number, body: string, cap: string): void {
  const B = R(body);
  L.rect(x, yb - 5, 4, 6, B.b);
  L.vl(x, yb - 5, yb, B.l);
  L.vl(x + 3, yb - 5, yb, B.s);
  L.hl(x + 1, x + 2, yb - 3, c("#fbf7ee"));
  L.rect(x + 1, yb - 7, 2, 2, B.b);
  L.hl(x + 1, x + 2, yb - 8, c(cap));
}

function pipetteStand(L: Pix, x: number, yb: number): void {
  const s = R(HEX.steel);
  L.rect(x, yb - 1, 9, 2, s.s);
  L.hl(x, x + 8, yb - 1, s.b);
  L.vl(x + 1, yb - 11, yb - 2, s.s);
  L.hl(x + 1, x + 8, yb - 10, s.b);
  for (const [i, top] of [[3, HEX.yellow], [5, HEX.teal], [7, HEX.purple]] as const) {
    L.vl(x + i, yb - 9, yb - 3, c("#f4f4f0"));
    L.px(x + i, yb - 9, c(top));
    L.px(x + i, yb - 8, c(top));
  }
}

function tubeRackItem(L: Pix, x: number, yb: number, caps: string[]): void {
  const w = caps.length * 2 + 1;
  const r = R("#7aa3c9");
  caps.forEach((cap, i) => {
    L.vl(x + 1 + i * 2, yb - 6, yb - 3, c("#f6f8fb"));
    L.px(x + 1 + i * 2, yb - 7, c(cap));
  });
  L.rect(x, yb - 3, w, 4, r.b);
  L.hl(x, x + w - 1, yb - 3, r.l);
  L.hl(x, x + w - 1, yb, r.s);
}

function iceBucket(L: Pix, x: number, yb: number): void {
  const b = R("#4f8fd6");
  L.rrect(x, yb - 4, 11, 5, b.b, 1);
  L.hl(x + 1, x + 9, yb, b.s);
  L.rect(x + 1, yb - 5, 9, 2, c("#f4fbff"));
  L.px(x + 3, yb - 5, c("#d7ecf7"));
  L.px(x + 7, yb - 5, c("#d7ecf7"));
  for (const [i, tc] of [[3, HEX.pink], [5, HEX.orange], [8, HEX.teal]] as const) {
    L.vl(x + i, yb - 8, yb - 6, c("#f6f8fb"));
    L.px(x + i, yb - 8, c(tc));
  }
}

function vortex(L: Pix, x: number, yb: number): void {
  const g = R("#9aa6b2");
  L.rect(x, yb - 3, 6, 4, g.b);
  L.hl(x, x + 5, yb - 3, g.l);
  L.rect(x + 2, yb - 5, 2, 2, c(HEX.navy));
  L.px(x + 4, yb - 1, c(HEX.green));
}

function miniFuge(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  L.rrect(x, yb - 4, 7, 5, w.b, 1);
  L.hl(x + 1, x + 5, yb - 4, w.l);
  L.hl(x, x + 6, yb - 1, R(HEX.steel).s);
  L.px(x + 3, yb - 3, c(HEX.steelDark));
}

function magRack(L: Pix, x: number, yb: number): void {
  const b = R("#3b5b9c");
  for (let i = 0; i < 3; i++) {
    L.vl(x + 2 + i * 2, yb - 6, yb - 3, c("#f6f8fb"));
    L.px(x + 2 + i * 2, yb - 6, c(HEX.pink));
  }
  L.rect(x, yb - 3, 8, 4, b.b);
  L.hl(x, x + 7, yb - 3, b.l);
  L.hl(x + 1, x + 6, yb - 1, c("#c9d3e0"));
}

function tipBox(L: Pix, x: number, yb: number, lid: string): void {
  const l = R(lid);
  L.rect(x, yb - 3, 7, 4, c("#e8eef2"));
  L.vl(x + 6, yb - 3, yb, c("#c5cfd6"));
  L.rect(x, yb - 5, 7, 2, l.b);
  L.hl(x, x + 6, yb - 5, l.l);
  for (let i = 1; i < 6; i += 2) L.px(x + i, yb - 4, l.s);
}

function gloveBox(L: Pix, x: number, yb: number): void {
  const p = R(HEX.purple);
  L.rect(x, yb - 3, 7, 4, p.b);
  L.hl(x, x + 6, yb - 3, p.l);
  L.vl(x + 6, yb - 3, yb, p.s);
  L.rect(x + 2, yb - 5, 3, 2, c("#fbfbff"));
}

function beaker(L: Pix, x: number, yb: number, liquid: string): void {
  L.rect(x, yb - 5, 5, 6, c(HEX.glass));
  L.rect(x, yb - 2, 5, 3, c(liquid));
  L.hl(x, x + 4, yb - 2, shift(liquid, 0.12));
  L.vl(x + 1, yb - 4, yb - 3, c("#ffffff"));
}

function flask(L: Pix, x: number, yb: number, liquid: string): void {
  const g = c(HEX.glass);
  L.rect(x + 2, yb - 7, 2, 3, g);
  L.hl(x + 1, x + 4, yb - 4, g);
  L.hl(x, x + 5, yb - 3, g);
  L.rect(x, yb - 2, 6, 3, c(liquid));
  L.hl(x, x + 5, yb - 2, shift(liquid, 0.12));
  L.px(x + 2, yb - 6, c("#ffffff"));
}

function microscope(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  const d = c(HEX.navy);
  L.rect(x, yb - 1, 8, 2, w.s);
  L.hl(x, x + 7, yb - 1, w.b);
  L.vl(x + 6, yb - 10, yb - 2, w.b);
  L.vl(x + 7, yb - 9, yb - 2, w.s);
  L.hl(x + 1, x + 5, yb - 4, d);
  L.rect(x + 3, yb - 9, 3, 3, w.b);
  L.px(x + 4, yb - 6, c(HEX.steelDark));
  L.rect(x + 2, yb - 12, 2, 3, d);
  L.px(x + 3, yb - 12, c("#4c5a78"));
}

function laptop(L: Pix, x: number, yb: number): void {
  L.rect(x, yb - 7, 10, 6, c(HEX.navy));
  L.rect(x + 1, yb - 6, 8, 4, c(HEX.screen));
  for (const [i, h] of [[2, 1], [3, 2], [4, 3], [6, 2], [7, 3]] as const) L.vl(x + i, yb - 3 - h + 1, yb - 3, c(HEX.screenGlow));
  L.rect(x - 1, yb - 1, 12, 2, c("#c9d1d9"));
  L.hl(x - 1, x + 10, yb - 1, c("#e2e8ee"));
}

function notebook(L: Pix, x: number, yb: number): void {
  L.rect(x, yb - 3, 7, 4, c("#fbf6e9"));
  L.vl(x, yb - 3, yb, c(HEX.green));
  L.hl(x + 2, x + 5, yb - 2, c("#c9c2b2"));
  L.hl(x + 2, x + 4, yb, c("#c9c2b2"));
}

function thermocycler(L: Pix, x: number, yb: number, accent: string): void {
  const w = R(HEX.white);
  const a = R(accent);
  L.rect(x, yb - 5, 12, 6, w.b);
  L.vl(x + 11, yb - 5, yb, w.s);
  L.hl(x, x + 11, yb, w.s);
  L.rect(x, yb - 8, 12, 3, a.b);
  L.hl(x, x + 11, yb - 8, a.l);
  L.hl(x + 1, x + 10, yb - 6, a.s);
  L.rect(x + 2, yb - 3, 5, 2, c(HEX.screen));
  L.hl(x + 3, x + 5, yb - 2, c(HEX.screenGlow));
  L.px(x + 9, yb - 2, c(HEX.green));
}

function qcInstrument(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  L.rect(x, yb - 8, 13, 9, w.b);
  L.hl(x, x + 12, yb - 8, w.l);
  L.vl(x + 12, yb - 7, yb, w.s);
  L.rect(x + 2, yb - 6, 6, 4, c(HEX.screen));
  L.line(x + 3, yb - 3, x + 5, yb - 5, c(HEX.screenGlow));
  L.px(x + 6, yb - 4, c(HEX.screenGlow));
  L.rect(x + 9, yb - 5, 2, 3, c("#d6dde3"));
  L.px(x + 10, yb - 7, c(HEX.green));
}

function qubit(L: Pix, x: number, yb: number): void {
  const g = R("#cfd6dd");
  L.rect(x, yb - 4, 7, 5, g.b);
  L.hl(x, x + 6, yb - 4, g.l);
  L.rect(x + 1, yb - 3, 3, 2, c(HEX.screen));
  L.px(x + 2, yb - 2, c(HEX.screenGlow));
  L.px(x + 5, yb - 2, c(HEX.yellow));
}

function benchFuge(L: Pix, x: number, yb: number): void {
  const w = R(HEX.white);
  L.rrect(x, yb - 6, 10, 7, w.b, 2);
  L.hl(x + 2, x + 7, yb - 6, w.l);
  L.ell(x + 5, yb - 3.5, 3, 1.5, c("#7d8a99"));
  L.hl(x, x + 9, yb, w.s);
  L.px(x + 8, yb - 1, c(HEX.green));
}

function smallBox(L: Pix, x: number, yb: number, color: string, w = 6, h = 4): void {
  const b = R(color);
  L.rect(x, yb - h + 1, w, h, b.b);
  L.hl(x, x + w - 1, yb - h + 1, b.l);
  L.vl(x + w - 1, yb - h + 2, yb, b.s);
}

/** A monitor on a short stand whose foot rests on row `yb`. */
function monitor(L: Pix, x: number, yb: number, w: number, h: number, screen: string, glow: string, seed: number): void {
  const bez = R("#323a4d");
  L.rect(x, yb - h - 1, w, h, bez.b);
  L.hl(x, x + w - 1, yb - h - 1, bez.l);
  L.rect(x + 1, yb - h, w - 2, h - 2, c(screen));
  const r = rng(seed);
  for (let y = yb - h + 1; y < yb - 2; y += 2) {
    const len = 2 + Math.floor(r() * (w - 5));
    L.hl(x + 2, x + 1 + len, y, c(glow));
  }
  L.vl(x + Math.floor(w / 2), yb - 1, yb, bez.s);
  L.hl(x + Math.floor(w / 2) - 2, x + Math.floor(w / 2) + 2, yb, bez.b);
}

// ---------------------------------------------------------------- lab furniture

function labBench(W: number, D: number, rise: number, pad: number, place: (L: Pix, x: number, yMid: number, w: number, yFront: number) => void): Pix {
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const td = D - 7;
  const x = x0 + 1;
  const w = W - 2;
  const top = bench(p, x, yb, w, td);
  // a reagent riser along the back edge of the worktop
  const rs = R("#d6e5e2");
  p.rect(x + 2, top - 3, w - 4, 4, rs.b);
  p.hl(x + 2, x + w - 3, top - 3, rs.l);
  p.hl(x + 2, x + w - 3, top, rs.s);
  p.outline();
  items(p, (L) => {
    const caps = [HEX.blue, HEX.teal, HEX.red, HEX.yellow, HEX.purple, HEX.green];
    const r = rng(W + rise);
    for (let bx = x + 5; bx < x + w - 6; bx += 4 + Math.floor(r() * 4)) {
      if (r() < 0.25) continue;
      const amber = r() < 0.3;
      L.rect(bx, top - 7, 2, 3, c(amber ? HEX.amber : "#f6f4ee"));
      L.px(bx + 1, top - 6, amber ? shift(HEX.amber, -0.15) : c("#d9d6cc"));
      L.hl(bx, bx + 1, top - 8, c(caps[Math.floor(r() * caps.length)]!));
    }
    place(L, x, top + Math.floor(td * 0.55), w, top + td - 3);
  });
  return shadowRect(p, x0, yb, W, 3);
}

function benchPrep(W: number, D: number): Pix {
  return labBench(W, D, 17, 1, (L, x, y, w, yf) => {
    const at = (f: number) => x + Math.round(f * w);
    pipetteStand(L, at(0.03), y);
    tubeRackItem(L, at(0.12), y + 1, [HEX.teal, HEX.teal, HEX.orange, HEX.orange, HEX.pink]);
    bottle(L, at(0.23), y - 2, "#f4f2ec", HEX.blue);
    bottle(L, at(0.27), y - 2, HEX.amber, "#3a2e2e");
    iceBucket(L, at(0.33), y + 2);
    vortex(L, at(0.44), y);
    miniFuge(L, at(0.51), y + 1);
    magRack(L, at(0.59), y);
    tipBox(L, at(0.67), y + 1, HEX.blue);
    smallBox(L, at(0.75), y - 1, "#2f6a5a", 8, 3);
    smallBox(L, at(0.83), y + 1, HEX.yellow, 7, 4);
    gloveBox(L, at(0.9), y);
    beaker(L, at(0.965), y - 1, "#d8f0f8");
    // front row
    notebook(L, at(0.16), yf);
    tipBox(L, at(0.47), yf, HEX.yellow);
    L.hl(at(0.62), at(0.62) + 7, yf - 1, c("#f4f4f0"));
    L.px(at(0.62), yf - 1, c(HEX.teal));
    beaker(L, at(0.79), yf, "#f5d58a");
  });
}

function benchScope(W: number, D: number): Pix {
  return labBench(W, D, 18, 1, (L, x, y, w, yf) => {
    const at = (f: number) => x + Math.round(f * w);
    microscope(L, at(0.06), y + 1);
    flask(L, at(0.16), y, "#7fd29a");
    flask(L, at(0.21), y - 2, "#b9a2f0");
    beaker(L, at(0.27), y + 1, "#f5a9a0");
    benchFuge(L, at(0.4), y + 1);
    laptop(L, at(0.58), y);
    bottle(L, at(0.71), y - 1, "#f4f2ec", HEX.blue);
    bottle(L, at(0.75), y - 1, "#f4f2ec", HEX.blue);
    bottle(L, at(0.79), y - 1, HEX.amber, "#3a2e2e");
    tubeRackItem(L, at(0.87), y + 1, [HEX.purple, HEX.purple, HEX.pink, HEX.pink, HEX.teal]);
    // front row
    notebook(L, at(0.33), yf);
    tipBox(L, at(0.5), yf, HEX.blue);
    gloveBox(L, at(0.68), yf);
  });
}

function benchPcr(W: number, D: number): Pix {
  return labBench(W, D, 17, 1, (L, x, y, w, yf) => {
    const at = (f: number) => x + Math.round(f * w);
    thermocycler(L, at(0.05), y + 1, HEX.orange);
    thermocycler(L, at(0.27), y + 1, "#e0605a");
    tubeRackItem(L, at(0.56), y + 1, [HEX.orange, HEX.orange, HEX.teal, HEX.teal]);
    miniFuge(L, at(0.74), y);
    tipBox(L, at(0.85), y + 1, HEX.blue);
    // front row
    notebook(L, at(0.2), yf);
    iceBucket(L, at(0.4), yf);
  });
}

function wallBenchQc(W: number, D: number): Pix {
  const rise = 22;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const td = D - 9;
  const top = bench(p, x0 + 1, yb, W - 2, td, 9);
  // wall shelf with brackets
  const wd = R(HEX.wood);
  p.rect(x0 + 3, 9, W - 6, 2, wd.b);
  p.hl(x0 + 3, x0 + W - 4, 9, wd.l);
  p.hl(x0 + 3, x0 + W - 4, 10, wd.s);
  for (const bx of [x0 + 6, x0 + W - 8]) p.vl(bx, 11, 13, wd.d);
  p.outline();
  items(p, (L) => {
    bottle(L, x0 + 6, 8, "#f4f2ec", HEX.blue);
    bottle(L, x0 + 11, 8, "#f4f2ec", HEX.blue);
    bottle(L, x0 + 16, 8, HEX.amber, "#3a2e2e");
    smallBox(L, x0 + 23, 8, HEX.yellow, 8, 4);
    smallBox(L, x0 + 33, 8, "#7fb6e0", 7, 3);
    bottle(L, x0 + 41, 8, "#f4f2ec", HEX.red);
    const y = top + Math.floor(td * 0.7);
    qcInstrument(L, x0 + 4, y);
    qubit(L, x0 + 20, y);
    laptop(L, x0 + 32, y);
  });
  return shadowRect(p, x0, yb, W, 3);
}

function fumeHood(W: number, D: number): Pix {
  const rise = 30;
  const { p, x0, yb } = canvas(W, D, rise, 1);
  const x = x0 + 1;
  const w = W - 2;
  const body = R(HEX.cool);
  const top = 6;
  // casing
  p.rect(x, top, w, yb - top + 1, body.b);
  p.hl(x, x + w - 1, top, body.l);
  p.vl(x + w - 1, top, yb, body.s);
  p.vl(x, top + 1, yb, body.l);
  // header with the airflow display
  p.rect(x + 1, top + 1, w - 2, 6, body.s);
  p.rect(x + w - 14, top + 1, 12, 7, c(HEX.navy));
  digits(p, "0.5", x + w - 12, top + 2, c("#7bf0a8"));
  // exhaust duct
  const s = R(HEX.steel);
  p.rect(x + 16, 1, 12, top - 1, s.b);
  p.vl(x + 27, 1, top - 1, s.s);
  p.hl(x + 16, x + 27, 1, s.l);
  // the opening: dark interior behind a glass sash
  const oy0 = top + 8;
  const oy1 = yb - 13;
  p.rect(x + 2, oy0, w - 4, oy1 - oy0 + 1, c("#3c4a55"));
  p.rect(x + 2, oy1 - 3, w - 4, 4, c("#55636e"));
  p.hl(x + 2, x + w - 3, oy0 + 6, c(HEX.yellow));
  p.hl(x + 2, x + w - 3, oy0 + 7, shift(HEX.yellow, -0.2));
  for (let y = oy0; y < oy0 + 6; y++) for (let xx = x + 2; xx < x + w - 2; xx++) if ((xx + y) % 9 === 0) p.px(xx, y, c("#8fb4c4"));
  // base cabinet: yellow safety door and a grey door
  const fy = yb - 12;
  p.hl(x, x + w - 1, fy, body.d);
  const yl = R(HEX.yellow);
  const half = Math.floor(w / 2);
  p.rect(x + 2, fy + 2, half - 3, 8, yl.b);
  p.hl(x + 2, x + half - 2, fy + 2, yl.l);
  const tx = x + Math.floor(w / 4);
  p.px(tx, fy + 4, c("#2a2430"));
  p.hl(tx - 1, tx + 1, fy + 5, c("#2a2430"));
  p.hl(tx - 2, tx + 2, fy + 6, c("#2a2430"));
  p.rect(x + half + 1, fy + 2, half - 3, 8, body.s);
  p.hl(x + half + 4, x + half + 7, fy + 4, c(HEX.handle));
  p.hl(x, x + w - 1, yb, body.d);
  p.outline();
  items(p, (L) => {
    flask(L, x + 7, oy1 - 1, "#8fd3a0");
    flask(L, x + 14, oy1 - 1, "#f2a3a3");
    bottle(L, x + 27, oy1 - 1, HEX.amber, "#3a2e2e");
    beaker(L, x + 34, oy1 - 1, "#cdb8f5");
  });
  return shadowRect(p, x0, yb, W, 3);
}

function fridge(W: number, D: number): Pix {
  const rise = 26;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const body = R("#dfeaec");
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 35, 4, R(HEX.white), body) + 4;
  // display
  p.rect(x + 8, fy + 2, 14, 7, c(HEX.navy));
  digits(p, "4°C", x + 10, fy + 3, c("#9fe8ff"));
  // two glass doors with bottles on shelves
  const gy0 = fy + 10;
  const gy1 = yb - 3;
  const half = Math.floor(w / 2);
  const r = rng(11);
  const colors = [HEX.teal, HEX.orange, HEX.pink, HEX.purple, HEX.blue, HEX.yellow, HEX.green];
  for (const dx of [x + 1, x + half]) {
    const dw = half - 1;
    p.rect(dx, gy0, dw, gy1 - gy0 + 1, c("#bcdbe6"));
    for (let sy = gy0 + 6; sy <= gy1; sy += 6) {
      p.hl(dx, dx + dw - 1, sy, c("#e9f3f6"));
      for (let bx = dx + 1; bx < dx + dw - 1; bx += 2) if (r() > 0.25) p.vl(bx, sy - 3, sy - 1, c(colors[Math.floor(r() * colors.length)]!));
    }
    p.px(dx + 1, gy0 + 1, c("#ffffff"));
  }
  p.vl(x + half - 1, gy0 + 4, gy0 + 12, c(HEX.handle));
  p.vl(x + half + 1, gy0 + 4, gy0 + 12, c(HEX.handle));
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  p.outline();
  return shadowRect(p, x0, yb, W, 3);
}

function freezer(W: number, D: number): Pix {
  const rise = 26;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const body = R("#e9eef3");
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 35, 4, R(HEX.white), body) + 4;
  p.rect(x + 7, fy + 2, 16, 7, c(HEX.navy));
  digits(p, "-80", x + 10, fy + 3, c("#8fd0ff"));
  // door seam, handle, snowflake
  p.hl(x + 1, x + w - 2, fy + 10, body.s);
  p.vl(x + w - 4, fy + 14, fy + 24, c(HEX.handle));
  p.vl(x + w - 5, fy + 14, fy + 24, shift(HEX.handle, 0.2));
  const sx = x + 8;
  const sy = fy + 18;
  const ice = c("#6fb7f0");
  p.vl(sx, sy - 3, sy + 3, ice);
  p.hl(sx - 3, sx + 3, sy, ice);
  p.px(sx - 2, sy - 2, ice);
  p.px(sx + 2, sy + 2, ice);
  p.px(sx + 2, sy - 2, ice);
  p.px(sx - 2, sy + 2, ice);
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  p.outline();
  return shadowRect(p, x0, yb, W, 3);
}

function sink(W: number, D: number): Pix {
  const rise = 10;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const top = bench(p, x0 + 1, yb, W - 2, 7, 10);
  const s = R(HEX.steel);
  // basin set into the worktop
  p.rect(x0 + 8, top + 1, 15, 5, s.s);
  p.rect(x0 + 9, top + 2, 13, 3, s.d);
  p.hl(x0 + 9, x0 + 21, top + 4, s.b);
  // faucet
  p.vl(x0 + 15, top - 6, top, s.b);
  p.vl(x0 + 16, top - 6, top, s.s);
  p.hl(x0 + 15, x0 + 20, top - 7, s.b);
  p.hl(x0 + 15, x0 + 20, top - 6, s.s);
  p.px(x0 + 20, top - 5, s.d);
  p.outline();
  items(p, (L) => {
    bottle(L, x0 + 25, top + 4, "#f6c7d5", "#f4f2ec");
  });
  return shadowRect(p, x0, yb, W, 3);
}

function shelf(W: number, D: number): Pix {
  const rise = 28;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const s = R(HEX.steel);
  const x = x0 + 1;
  const w = W - 2;
  const levels = [3, 13, 23, 33, yb - 2];
  const r = rng(5);
  // back panel, posts and shelves
  p.rect(x + 1, 3, w - 2, yb - 3, c("#d9dee2"));
  for (const L of levels) {
    p.hl(x, x + w - 1, L, s.l);
    p.hl(x, x + w - 1, L + 1, s.s);
  }
  p.vl(x, 2, yb, s.s);
  p.vl(x + w - 1, 2, yb, s.d);
  p.outline();
  items(p, (Lr) => {
    for (let k = 1; k < levels.length; k++) {
      const base = levels[k]! - 1;
      let bx = x + 2;
      while (bx < x + w - 5) {
        const kind = r();
        if (kind < 0.45) {
          bottle(Lr, bx, base, r() > 0.5 ? "#f4f2ec" : HEX.amber, [HEX.blue, HEX.red, HEX.teal][Math.floor(r() * 3)]!);
          bx += 5;
        } else if (kind < 0.8) {
          smallBox(Lr, bx, base, [HEX.yellow, HEX.green, "#7fb6e0", HEX.orange][Math.floor(r() * 4)]!, 5, 4 + Math.floor(r() * 2));
          bx += 6;
        } else bx += 3;
      }
    }
  });
  return shadowRect(p, x0, yb, W, 3);
}

function filing(W: number, D: number): Pix {
  const rise = 14;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const body = R("#e6e1d6");
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 18, 4, R(HEX.white), body) + 4;
  for (let i = 0; i < 3; i++) {
    const dy = fy + 1 + i * 6;
    p.hl(x + 1, x + w - 2, dy, body.l);
    p.hl(x + 1, x + w - 2, dy + 5, body.s);
    p.hl(x + Math.floor(w / 2) - 2, x + Math.floor(w / 2) + 1, dy + 2, c(HEX.handle));
  }
  p.outline();
  items(p, (L) => {
    [HEX.red, HEX.blue, HEX.green, HEX.yellow].forEach((cc, i) => {
      const b = R(cc);
      L.rect(x + 3 + i * 3, fy - 10, 3, 9, b.b);
      L.px(x + 4 + i * 3, fy - 8, c("#fbf6e9"));
      L.vl(x + 5 + i * 3, fy - 10, fy - 2, b.s);
    });
    // a mug
    L.rect(x + w - 9, fy - 5, 4, 4, c(HEX.teal));
    L.px(x + w - 5, fy - 4, c(HEX.teal));
  });
  return shadowRect(p, x0, yb, W, 3);
}

function coatRack(W: number, D: number): Pix {
  const rise = 24;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const x = x0 + 1;
  const w = W - 2;
  const frame = R("#8fb1ad");
  const fy = box(p, x, yb, w, 34, 4, R("#a9c8c3"), frame) + 4;
  // open wardrobe: dark interior, rail, two white coats
  p.rect(x + 2, fy + 2, w - 4, 28, c("#465761"));
  p.hl(x + 2, x + w - 3, fy + 3, c(HEX.steel));
  const coat = R(HEX.white);
  for (const cx of [x + 7, x + 20]) {
    p.px(cx + 1, fy + 4, c(HEX.steelDark));
    p.rect(cx - 3, fy + 5, 8, 22, coat.b);
    p.vl(cx + 4, fy + 6, fy + 26, coat.s);
    p.vl(cx - 3, fy + 6, fy + 26, coat.s);
    p.vl(cx + 1, fy + 8, fy + 26, coat.s);
    p.px(cx, fy + 5, c(HEX.teal));
    p.px(cx + 2, fy + 5, c(HEX.teal));
    p.px(cx - 1, fy + 14, coat.d);
  }
  p.hl(x + 2, x + w - 3, yb - 3, frame.s);
  p.outline();
  items(p, (L) => {
    const t = R(HEX.teal);
    L.rect(x + 10, 1, 10, 3, t.b);
    L.hl(x + 10, x + 19, 1, t.l);
  });
  return shadowRect(p, x0, yb, W, 3);
}

function waterCooler(W: number, D: number): Pix {
  const rise = 12;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const x = x0 + 3;
  const fy = box(p, x, yb, 10, 13, 3, R(HEX.white), R("#e8e6e0")) + 3;
  p.rect(x + 2, fy + 3, 6, 3, c(HEX.navy));
  p.px(x + 3, fy + 4, c(HEX.red));
  p.px(x + 6, fy + 4, c(HEX.blue));
  p.hl(x + 2, x + 7, fy + 9, c("#c7c3ba"));
  // the water jug
  const j = R("#8ccbef");
  p.rrect(x + 1, fy - 13, 8, 10, j.b, 2);
  p.vl(x + 2, fy - 11, fy - 6, j.h);
  p.vl(x + 8, fy - 12, fy - 5, j.s);
  p.hl(x + 2, x + 7, fy - 7, j.s);
  p.rect(x + 3, fy - 3, 4, 1, j.s);
  p.outline();
  return shadowEll(p, x0 + 8, yb + 1, 6, 1.5);
}

function plant(W: number, D: number, tall: boolean): Pix {
  const rise = tall ? 20 : 6;
  const pad = 3;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const pot = R(HEX.pot);
  // pot
  p.hl(cx - 5, cx + 4, yb - 6, pot.l);
  p.hl(cx - 5, cx + 4, yb - 5, pot.b);
  for (let y = yb - 4; y <= yb; y++) p.hl(cx - 4, cx + 3, y, pot.b);
  p.hl(cx - 4, cx + 3, yb - 3, c(HEX.teal));
  p.vl(cx + 3, yb - 4, yb, pot.s);
  p.hl(cx - 4, cx + 3, yb, pot.s);
  p.hl(cx - 4, cx + 3, yb - 6, c("#6b4a32"));
  const lf = R(HEX.leaf);
  const r = rng(tall ? 7 : 3);
  if (tall) {
    // snake-plant blades
    const blades: Array<[number, number, number]> = [[-3, 26, -1], [-1, 31, 0], [1, 28, 1], [3, 22, 1], [-5, 18, -1], [0, 20, 0]];
    for (const [dx, h, lean] of blades) {
      for (let k = 0; k < h; k++) {
        const bx = cx + dx + Math.round((lean * k) / 14);
        const y = yb - 7 - k;
        const wdt = k > h - 4 ? 1 : 2;
        p.hl(bx, bx + wdt - 1, y, k % 5 === 2 ? lf.l : lf.b);
        if (wdt === 2) p.px(bx + 1, y, lf.s);
      }
    }
  } else {
    // a round leafy plant: back leaves dark, front leaves light, each lit from the top-left
    const leaves: Array<[number, number, number, number, number]> = [
      [-4, -13, 3, 2.5, -1], [4, -13, 3, 2.5, -1], [0, -16, 3, 2.5, -1],
      [-5, -9, 3, 2.5, 0], [5, -9, 3, 2.5, 0], [-2, -12, 3, 2.5, 0], [2, -11, 3, 2.5, 0], [0, -8, 3, 2, 1],
    ];
    for (const [dx, dy, rx, ry, tone] of leaves) {
      const base = tone < 0 ? lf.s : tone > 0 ? lf.l : lf.b;
      p.ell(cx + dx, yb + dy, rx, ry, base);
      p.hl(cx + dx - 1, cx + dx, yb + dy - 2, tone < 0 ? lf.b : lf.h);
      p.px(cx + dx + 1, yb + dy + 1, tone < 0 ? lf.d : lf.s);
    }
    void r;
  }
  p.outline();
  return shadowEll(p, cx, yb + 1, 5, 1.5);
}

function cylinders(W: number, D: number): Pix {
  const rise = 22;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  for (const [dx, hex, top] of [[2, "#9aa3ad", 4], [9, "#4f9a6a", 6]] as const) {
    const g = R(hex);
    const x = x0 + dx;
    p.rrect(x, top + 2, 6, yb - top - 1, g.b, 2);
    p.vl(x + 1, top + 4, yb - 2, g.l);
    p.vl(x + 5, top + 4, yb - 1, g.s);
    p.hl(x + 1, x + 4, yb, g.s);
    // valve
    p.rect(x + 2, top, 2, 2, c(HEX.steelDark));
    p.hl(x + 1, x + 4, top - 1, c("#3a3f4a"));
    p.hl(x + 1, x + 4, top + 7, shift(hex, 0.2));
  }
  // safety strap
  p.hl(x0 + 1, x0 + 15, 18, c(HEX.yellow));
  p.hl(x0 + 1, x0 + 15, 19, shift(HEX.yellow, -0.25));
  p.outline();
  return shadowEll(p, x0 + 8, yb + 1, 7, 1.5);
}

function serverRack(W: number, D: number): Pix {
  const rise = 26;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const x = x0 + 1;
  const w = W - 2;
  const fy = box(p, x, yb, w, 36, 3, R("#3e465a"), R(HEX.navy)) + 3;
  const r = rng(13);
  const leds = [c("#7bf0a8"), c("#7cc4ff"), c("#ffcf5a")];
  for (let y = fy + 1; y < yb - 2; y += 3) {
    p.hl(x + 1, x + w - 2, y, c("#3a4258"));
    p.hl(x + 1, x + w - 2, y + 1, c("#262b3c"));
    for (let k = 0; k < 3; k++) if (r() > 0.35) p.px(x + 2 + k * 2, y + 1, leds[Math.floor(r() * leds.length)]!);
    p.hl(x + w - 6, x + w - 3, y + 1, c("#4b5571"));
  }
  p.outline();
  return shadowRect(p, x0, yb, W, 3);
}

function tableRound(W: number, D: number): Pix {
  const rise = 8;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + W / 2;
  const cy = rise + 10;
  const top = R("#e3c79a");
  p.ell(cx, yb - 1, 8, 2, c(HEX.steelDark));
  p.rect(cx - 2, cy + 8, 4, yb - cy - 9, c("#5b5f6e"));
  p.ell(cx, cy + 2, 22, 10, top.s);
  p.ell(cx, cy, 22, 10, top.b);
  p.ring(cx, cy, 18, 8, top.l);
  p.outline();
  const mx = Math.round(cx);
  items(p, (L) => {
    laptop(L, mx + 2, cy + 1);
    // tablet showing a bar chart
    L.rect(mx - 11, cy - 2, 9, 5, c(HEX.navy));
    L.rect(mx - 10, cy - 1, 7, 3, c(HEX.screen));
    L.hl(mx - 9, mx - 5, cy, c(HEX.yellow));
    L.rect(mx - 16, cy + 3, 3, 3, c(HEX.red));
    notebook(L, mx - 7, cy + 6);
  });
  return shadowEll(p, cx, yb, 14, 2);
}

function chair(W: number, D: number, facing: "left" | "right" | "up"): Pix {
  const rise = 8;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cu = R("#4f78b8");
  const base = c("#3d4250");
  const cx = x0 + 8;
  // star base, post
  p.hl(cx - 5, cx + 4, yb - 1, base);
  p.px(cx - 5, yb, base);
  p.px(cx + 4, yb, base);
  p.px(cx, yb, base);
  p.vl(cx, yb - 5, yb - 2, c("#6c7282"));
  if (facing === "up") {
    p.rect(cx - 5, yb - 9, 10, 4, cu.b);
    p.hl(cx - 5, cx + 4, yb - 6, cu.s);
    p.rect(cx - 4, yb - 18, 8, 9, cu.b);
    p.hl(cx - 3, cx + 2, yb - 18, cu.l);
    p.vl(cx + 3, yb - 17, yb - 10, cu.s);
  } else {
    const back = facing === "left" ? 1 : -1;
    p.rect(cx - 5, yb - 9, 10, 3, cu.b);
    p.hl(cx - 5, cx + 4, yb - 9, cu.l);
    p.hl(cx - 5, cx + 4, yb - 7, cu.s);
    const bx = back > 0 ? cx + 3 : cx - 5;
    p.rect(bx, yb - 18, 3, 10, cu.b);
    p.vl(bx + (back > 0 ? 2 : 0), yb - 17, yb - 9, cu.s);
    p.px(bx + 1, yb - 17, cu.l);
  }
  p.outline();
  return shadowEll(p, cx, yb + 1, 5, 1.2);
}

function stool(W: number, D: number): Pix {
  const rise = 4;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const s = R("#7a8296");
  const top = yb - 12;
  for (const [fx, lx] of [[cx - 5, cx - 3], [cx + 4, cx + 2], [cx, cx]] as const) p.line(lx, top + 3, fx, yb, s.s);
  p.hl(cx - 3, cx + 3, yb - 5, s.b);
  p.ell(cx + 0.5, top + 1.5, 5, 2.5, s.b);
  p.hl(cx - 3, cx + 3, top, s.l);
  p.hl(cx - 4, cx + 4, top + 3, s.d);
  p.outline();
  return shadowEll(p, cx, yb + 1, 5, 1.2);
}

function deskMonitors(W: number, D: number, screen = HEX.screen, glow = HEX.screenGlow, top = HEX.wood, front = HEX.woodDark): Pix {
  const rise = 14;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const x = x0 + 1;
  const w = W - 2;
  const y0 = box(p, x, yb, w, 7, 9, R(top), R(front));
  // the dark knee space between the legs
  p.rect(x + 4, yb - 5, w - 8, 6, c("#3a2c2a"));
  p.hl(x + 4, x + w - 5, yb - 5, c("#2c2122"));
  p.outline();
  items(p, (L) => {
    const n = Math.max(1, Math.round(w / 16));
    const mw = 12;
    const gap = Math.floor((w - n * mw) / (n + 1));
    for (let i = 0; i < n; i++) monitor(L, x + gap + i * (mw + gap), y0 + 2, mw, 10, screen, glow, 17 + i);
    L.rect(x + Math.floor(w / 2) - 6, y0 + 5, 12, 2, c("#d5dbe2"));
    L.hl(x + Math.floor(w / 2) - 6, x + Math.floor(w / 2) + 5, y0 + 5, c("#eef2f5"));
    L.rect(x + w - 6, y0 + 4, 2, 3, c(HEX.red));
  });
  return shadowRect(p, x0, yb, W, 3);
}

function binBio(W: number, D: number): Pix {
  const rise = 2;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const x = x0 + 3;
  const y = R(HEX.yellow);
  const r = R(HEX.red);
  p.rect(x, yb - 10, 10, 11, y.b);
  p.vl(x, yb - 9, yb, y.l);
  p.vl(x + 9, yb - 10, yb, y.s);
  p.hl(x, x + 9, yb, y.s);
  p.rect(x - 1, yb - 13, 12, 3, r.b);
  p.hl(x - 1, x + 10, yb - 13, r.l);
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
  return shadowEll(p, x0 + 8, yb + 1, 6, 1.4);
}

function bin(W: number, D: number): Pix {
  const rise = 1;
  const pad = 1;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const g = R("#9aa4ae");
  const x = x0 + 4;
  for (let i = 0; i < 11; i++) {
    const inset = i > 7 ? 1 : 0;
    p.hl(x + inset, x + 7 - inset, yb - i, g.b);
  }
  p.vl(x + 2, yb - 8, yb - 1, g.s);
  p.vl(x + 5, yb - 8, yb - 1, g.s);
  p.hl(x - 1, x + 8, yb - 11, g.l);
  p.hl(x - 1, x + 8, yb - 12, g.l);
  p.hl(x, x + 7, yb - 12, c("#5c6470"));
  p.outline();
  return shadowEll(p, x0 + 8, yb + 1, 5, 1.2);
}

function bookshelf(W: number, D: number): Pix {
  const rise = 30;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const x = x0 + 1;
  const w = W - 2;
  const wd = R(HEX.woodDark);
  const fy = box(p, x, yb, w, 41, 3, R(HEX.wood), wd) + 3;
  p.rect(x + 2, fy + 2, w - 4, yb - fy - 4, c(HEX.woodBack));
  const r = rng(29);
  const books = ["#c0504d", "#4f81bd", "#9bbb59", "#f2c14e", "#8064a2", "#4bacc6", "#e07a5f", "#d9d2c0"];
  for (let s = 0; s < 4; s++) {
    const base = fy + 10 + s * 10;
    p.hl(x + 1, x + w - 2, base, wd.l);
    p.hl(x + 1, x + w - 2, base + 1, wd.s);
    let bx = x + 2;
    while (bx < x + w - 4) {
      if (r() < 0.08) {
        bx += 3;
        continue;
      }
      const bw = r() > 0.7 ? 3 : 2;
      const bh = 6 + Math.floor(r() * 3);
      const b = R(books[Math.floor(r() * books.length)]!);
      p.rect(bx, base - bh, bw, bh, b.b);
      p.vl(bx + bw - 1, base - bh, base - 1, b.s);
      p.px(bx, base - bh + 2, b.l);
      bx += bw;
    }
  }
  p.outline();
  return shadowRect(p, x0, yb, W, 3);
}

function crates(W: number, D: number): Pix {
  const rise = 10;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const top = R("#6b778a");
  const front = R(HEX.slate);
  const crate = (x: number, b: number, w: number) => {
    const fy = box(p, x, b, w, 11, 6, top, front) + 6;
    p.rect(x + 2, fy + 3, w - 4, 3, c("#2c4a52"));
    p.hl(x + 3, x + w - 4, fy + 4, c(HEX.screenGlow));
    p.px(x + 1, fy + 1, c(HEX.yellow));
    p.px(x + w - 2, fy + 1, c(HEX.yellow));
  };
  crate(x0 + 1, yb, 15);
  crate(x0 + 16, yb, 15);
  crate(x0 + 4, yb - 17, 15);
  p.outline();
  return shadowRect(p, x0, yb, W, 3);
}

function telescope(W: number, D: number): Pix {
  const rise = 10;
  const pad = 3;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 15;
  const my = yb - 14;
  const leg = c("#4a4f60");
  p.line(cx, my, cx - 8, yb, leg);
  p.line(cx + 1, my, cx + 9, yb, leg);
  p.line(cx, my, cx + 1, yb - 2, leg);
  p.rect(cx - 1, my - 2, 4, 3, c(HEX.steelDark));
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
    for (let k = -rad; k <= rad; k++) p.px(tx, ty + k, k === -rad ? tube.l : k === rad ? tube.s : tube.b);
  }
  const brass = R(HEX.brass);
  p.rect(x2 - 2, y2 - 4, 3, 9, brass.b);
  p.vl(x2, y2 - 3, y2 + 3, c("#2a3550"));
  p.rect(x1 - 1, y1 - 2, 3, 4, brass.s);
  p.outline();
  return shadowEll(p, cx, yb + 1, 10, 2);
}

function shears(W: number, D: number): Pix {
  const rise = 36;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const x = x0 + 1;
  const w = W - 2;
  // the mill: a dark machine with hazard stripes and blue windows
  const ty = box(p, x, yb, w, 12, 16, R("#5f6a7d"), R(HEX.slateDark));
  for (let i = 0; i < 4; i++) {
    const wx = x + 4 + i * 15;
    p.rect(wx, ty + 5, 10, 3, c("#22314a"));
    p.hl(wx + 1, wx + 8, ty + 6, c("#6ec6ff"));
  }
  const fy = yb - 11;
  for (let y = fy + 1; y < yb - 1; y++) for (let xx = x + 1; xx < x + w - 1; xx++) if (Math.floor((xx + y) / 3) % 2 === 0) p.px(xx, y, c(HEX.yellow));
  p.outline();
  // giant shears standing in the machine
  items(p, (L) => {
    const cx = x0 + Math.floor(W / 2);
    const blade = R("#dfe5ea");
    const pivotY = 24;
    const bottom = ty + 8;
    for (const side of [-1, 1]) {
      for (let y = 12; y <= bottom; y++) {
        const t = (y - 12) / (bottom - 12);
        const bx = Math.round(cx + side * (6 - 12 * t));
        const wdt = y < pivotY ? 2 : Math.max(1, 3 - Math.floor(((y - pivotY) / (bottom - pivotY)) * 3));
        L.hl(bx, bx + wdt - 1, y, side < 0 ? blade.b : blade.s);
        L.px(bx, y, blade.l);
      }
      const hx = cx + side * 8;
      L.ring(hx + 0.5, 7.5, 4.5, 5, c("#d94f4f"));
      L.ring(hx + 0.5, 7.5, 3.5, 4, c("#e8706a"));
    }
    L.rect(cx - 1, pivotY - 1, 3, 3, c(HEX.steelDark));
    L.px(cx, pivotY, c("#eef2f6"));
  });
  return shadowRect(p, x0, yb, W, 3);
}

function genomeGlobe(W: number, D: number): Pix {
  const rise = 8;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 16;
  // base
  box(p, cx - 7, yb, 14, 5, 4, R("#3d4152"), R("#2c2f3d"));
  p.vl(cx, yb - 12, yb - 9, c(HEX.brass));
  // the globe
  const cy = 15;
  const g = R("#6fa8dc");
  p.ell(cx, cy, 12, 12, g.b);
  p.ell(cx + 2, cy + 2, 9, 9, g.s);
  p.ell(cx - 1, cy - 1, 9, 9, g.b);
  p.ell(cx - 4, cy - 5, 3, 2, g.l);
  // chromosome bands: coloured dashes along latitude lines
  ["#f08a4b", "#78c07a", "#f2c14e", "#e86a9a", "#9b87d6"].forEach((bc, i) => {
    const y = cy - 8 + i * 4;
    const half = Math.round(Math.sqrt(Math.max(0, 144 - (y - cy) ** 2))) - 1;
    for (let xx = cx - half; xx <= cx + half; xx++) if ((xx + i * 2) % 5 < 3) p.px(xx, y, c(bc));
  });
  // brass meridian
  p.ring(cx, cy, 13, 13, c(HEX.brass));
  p.outline();
  return shadowEll(p, cx, yb + 1, 9, 1.5);
}

function river(W: number, D: number): Pix {
  const rise = 1;
  const { p, x0, yb } = canvas(W, D, rise, 0);
  const water = R("#3f84bf");
  const bank = R("#7d8796");
  const y0 = rise;
  p.rect(x0, y0, W, D, water.b);
  // banks
  p.hl(x0, x0 + W - 1, y0 - 1, bank.l);
  p.hl(x0, x0 + W - 1, y0, bank.b);
  p.hl(x0, x0 + W - 1, y0 + 1, bank.s);
  p.hl(x0, x0 + W - 1, y0 + 2, water.d);
  p.hl(x0, x0 + W - 1, y0 + 3, water.s);
  p.hl(x0, x0 + W - 1, yb - 1, bank.l);
  p.hl(x0, x0 + W - 1, yb, bank.b);
  p.hl(x0, x0 + W - 1, yb + 1, bank.s);
  // ripples
  const r = rng(41);
  for (let i = 0; i < W / 5; i++) {
    const rx = x0 + Math.floor(r() * (W - 6));
    const ry = y0 + 5 + Math.floor(r() * (D - 9));
    p.hl(rx, rx + 2 + Math.floor(r() * 3), ry, r() > 0.6 ? water.h : water.l);
  }
  // salmon swimming upstream (to the left)
  const fish = R("#f08a6a");
  for (const [fx, fy] of [[20, 9], [58, 20], [97, 12], [131, 23], [166, 15]] as const) {
    const x = x0 + fx;
    const y = y0 + fy;
    p.hl(x - 1, x + 6, y + 3, water.s);
    p.hl(x + 1, x + 5, y, fish.b);
    p.hl(x, x + 6, y + 1, fish.b);
    p.hl(x + 1, x + 5, y + 2, fish.s);
    p.px(x + 7, y, fish.s);
    p.px(x + 7, y + 2, fish.s);
    p.px(x + 1, y + 1, c("#2a1c26"));
    p.hl(x + 2, x + 4, y, fish.l);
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
  // plinth
  p.rect(cx - 7, yb - 3, 14, 4, stone.s);
  p.hl(cx - 7, cx + 6, yb - 3, brass.b);
  // shaft
  p.rect(cx - 5, 9, 10, yb - 12, stone.b);
  p.vl(cx - 4, 10, yb - 4, stone.l);
  p.vl(cx + 3, 10, yb - 4, stone.s);
  p.vl(cx + 4, 10, yb - 4, stone.d);
  for (const by of [16, 30]) p.hl(cx - 5, cx + 4, by, brass.b);
  // capital and glowing orb
  p.rect(cx - 6, 6, 12, 3, brass.b);
  p.hl(cx - 6, cx + 5, 6, brass.l);
  p.ell(cx, 3.5, 3, 2.5, c("#cdb8ff"));
  p.px(cx - 1, 2, c("#ffffff"));
  p.outline();
  return shadowEll(p, cx, yb + 1, 7, 1.5);
}

function volcanoModel(W: number, D: number): Pix {
  const rise = 12;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 24;
  const rock = R("#7a4a36");
  const peak = 16;
  const base = yb - 1;
  for (let y = peak; y <= base; y++) {
    const t = (y - peak) / (base - peak);
    const half = Math.round(4 + t * 19);
    p.hl(cx - half, cx + half, y, rock.b);
    p.hl(cx - half, cx - half + Math.max(1, Math.round(half * 0.35)), y, rock.l);
    p.hl(cx + half - Math.max(1, Math.round(half * 0.3)), cx + half, y, rock.s);
  }
  p.hl(cx - 23, cx + 23, yb, rock.d);
  // crater and lava streams
  const lava = R("#ff8a3d");
  p.hl(cx - 3, cx + 3, peak, lava.h);
  p.hl(cx - 4, cx + 4, peak + 1, lava.b);
  for (const [sx, slope] of [[-2, -0.35], [1, 0.25], [3, 0.6]] as const) {
    for (let k = 0; k < 24; k++) {
      const x = Math.round(cx + sx + slope * k);
      const y = peak + 2 + k;
      if (y > base - 2) break;
      p.px(x, y, k % 6 < 4 ? lava.b : c("#ffd36b"));
    }
  }
  p.outline();
  // glow and smoke above the crater
  const out = shadowEll(p, cx, yb + 1, 22, 2);
  out.ell(cx, peak - 2, 6, 3, col("#ffb347", 70));
  for (const [dx, dy, r] of [[-2, 9, 3], [2, 5, 3.5], [-1, 1.5, 2.5]] as const) out.ell(cx + dx, dy, r, r * 0.8, col("#d9d4cc", 150));
  return out;
}

function councilTable(W: number, D: number): Pix {
  const rise = 3;
  const pad = 2;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + W / 2;
  const cy = rise + D / 2 - 3;
  const t = R("#2f3370");
  p.ell(cx, cy + 3, W / 2 - 2, D / 2 - 5, t.d);
  p.ell(cx, cy, W / 2 - 2, D / 2 - 5, t.b);
  p.ell(cx - 4, cy - 2, W / 2 - 12, D / 2 - 10, t.l);
  p.ell(cx, cy, W / 2 - 10, D / 2 - 9, t.b);
  p.ring(cx, cy, W / 2 - 9, D / 2 - 8, c(HEX.brass));
  // a small screen at each seat
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const sx = Math.round(cx + Math.cos(a) * (W / 2 - 6));
    const sy = Math.round(cy + Math.sin(a) * (D / 2 - 8));
    p.rect(sx - 2, sy - 1, 4, 2, c("#9fd8ff"));
  }
  p.outline();
  return shadowEll(p, cx, yb, W / 2 - 4, 2.5);
}

function keyPedestal(W: number, D: number): Pix {
  const rise = 14;
  const pad = 3;
  const { p, x0, yb } = canvas(W, D, rise, pad);
  const cx = x0 + 8;
  const s = R(HEX.indigo);
  const brass = R(HEX.brass);
  p.rect(cx - 4, rise - 1, 8, yb - rise + 2, s.b);
  p.vl(cx - 3, rise, yb - 1, s.l);
  p.vl(cx + 3, rise, yb, s.s);
  p.rect(cx - 6, rise - 3, 12, 3, brass.b);
  p.hl(cx - 6, cx + 5, rise - 3, brass.l);
  p.rect(cx - 6, yb - 1, 12, 2, s.d);
  p.outline();
  // the floating key in a soft halo
  const out = shadowEll(p, cx, yb + 1, 6, 1.5);
  out.ell(cx, 6, 7, 5, col("#ffe08a", 60));
  const k = new Pix(out.w, out.h);
  const gold = R("#f2c14e");
  k.ring(cx - 3.5, 6, 2.5, 2.5, gold.b);
  k.hl(cx - 1, cx + 5, 6, gold.b);
  k.hl(cx - 1, cx + 5, 5, gold.l);
  k.vl(cx + 3, 7, 8, gold.s);
  k.vl(cx + 5, 7, 9, gold.s);
  k.outline();
  out.blit(k, 0, 0);
  return out;
}

// ---------------------------------------------------------------- registry

export const PROP_DRAWERS: Record<PropKind, Drawer> = {
  coat_rack: { rise: 24, draw: coatRack },
  water_cooler: { rise: 12, draw: waterCooler },
  plant: { rise: 6, pad: 3, draw: (W, D) => plant(W, D, false) },
  plant_tall: { rise: 20, pad: 3, draw: (W, D) => plant(W, D, true) },
  filing: { rise: 14, draw: filing },
  fume_hood: { rise: 30, pad: 1, draw: fumeHood },
  fridge: { rise: 26, draw: fridge },
  freezer: { rise: 26, draw: freezer },
  sink: { rise: 10, draw: sink },
  shelf: { rise: 28, draw: shelf },
  wall_bench_qc: { rise: 22, draw: wallBenchQc },
  cylinders: { rise: 22, pad: 2, draw: cylinders },
  server_rack: { rise: 26, draw: serverRack },
  bench_prep: { rise: 17, pad: 1, draw: benchPrep },
  bench_scope: { rise: 18, pad: 1, draw: benchScope },
  bench_pcr: { rise: 17, pad: 1, draw: benchPcr },
  table_round: { rise: 8, pad: 2, draw: tableRound },
  chair_l: { rise: 8, pad: 1, draw: (W, D) => chair(W, D, "left") },
  chair_r: { rise: 8, pad: 1, draw: (W, D) => chair(W, D, "right") },
  chair_up: { rise: 8, pad: 1, draw: (W, D) => chair(W, D, "up") },
  stool: { rise: 4, pad: 1, draw: stool },
  desk_monitors: { rise: 14, draw: (W, D) => deskMonitors(W, D) },
  bin_bio: { rise: 2, pad: 1, draw: binBio },
  bin: { rise: 1, pad: 1, draw: bin },
  bookshelf: { rise: 30, draw: bookshelf },
  crates: { rise: 10, draw: crates },
  telescope: { rise: 10, pad: 3, draw: telescope },
  shears: { rise: 36, pad: 2, draw: shears },
  genome_globe: { rise: 8, pad: 2, draw: genomeGlobe },
  river: { rise: 1, draw: river },
  control_desk: { rise: 14, draw: (W, D) => deskMonitors(W, D, "#24204a", "#b9a7ff", "#7c82a0", "#4f5470") },
  pillar: { rise: 32, pad: 2, draw: pillar },
  volcano_model: { rise: 12, pad: 2, draw: volcanoModel },
  council_table: { rise: 3, pad: 2, draw: councilTable },
  key_pedestal: { rise: 14, pad: 3, draw: keyPedestal },
};

/** Footprint of a prop kind in art pixels (16 per tile). */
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
  const yb = SEQ_RISE + D;
  const body = R("#eef0f3");
  const top = box(p, x, yb, w, 40, 12, R("#f7f8fa"), body);
  const fy = top + 12;
  // top: flow-cell bay and a violet status strip along the front edge
  p.rect(x + 5, top + 3, w - 10, 6, body.s);
  p.rect(x + 7, top + 4, w - 14, 4, c("#c9d1db"));
  p.hl(x + 7, x + w - 8, top + 4, c("#dfe5ec"));
  p.hl(x, x + w - 1, fy, c("#9b8cff"));
  p.hl(x, x + w - 1, fy + 1, c("#6e62c9"));
  // a darker side panel gives the body some volume
  p.rect(x + w - 6, fy + 2, 5, yb - fy - 4, body.s);
  p.vl(x + w - 6, fy + 2, yb - 3, body.d);
  // front: the Lumen's eye (left) and the lane display (right)
  const ex = x + 4;
  const ey = fy + 5;
  p.rrect(ex, ey, 22, 18, c("#1b1f3a"), 1);
  const glow = [c("#c9bcff"), c("#ddd3ff"), c("#f0ebff"), c("#ddd3ff")][lit % 4]!;
  p.ell(ex + 11, ey + 9, 7, 7, c("#3e3486"));
  p.ell(ex + 11, ey + 9, 5, 5, c("#5b4bb5"));
  p.ell(ex + 11, ey + 9, 3, 3, c("#9b8cff"));
  p.ell(ex + 11, ey + 9, 1.5, 1.5, glow);
  p.px(ex + 9, ey + 7, c("#ffffff"));
  const dx = x + 30;
  const dw = w - 38;
  p.rect(dx, ey, dw, 8, c("#1b1f3a"));
  for (let i = 0; i < Math.floor((dw - 2) / 2); i++) p.vl(dx + 1 + i * 2, ey + 2, ey + 5, (i + lit) % 4 === 0 ? c("#c9bcff") : c("#6e62c9"));
  // the four base colours (A, C, G, T lane lights)
  ["#7bd389", "#6ec6ff", "#ffd166", "#ff8c69"].forEach((b, i) => {
    const on = (lit + i) % 4 !== 3;
    p.rect(dx + i * 6, ey + 11, 4, 3, on ? c(b) : shift(b, -0.3));
    if (on) p.px(dx + i * 6, ey + 11, shift(b, 0.15));
  });
  // reagent drawer with a handle
  p.rect(x + 4, yb - 11, w - 12, 7, body.l);
  p.hl(x + 4, x + w - 9, yb - 11, body.s);
  p.hl(x + 4, x + w - 9, yb - 5, body.s);
  p.hl(x + Math.floor(w / 2) - 7, x + Math.floor(w / 2) + 3, yb - 8, c(HEX.steelDark));
  p.rect(x, yb - 2, w, 3, c(HEX.kick));
  p.outline();
  return shadowRect(p, 1, yb, W, 3);
}

/** Art pixels the console desk sprite extends above its footprint. */
export const CONSOLE_RISE = 40;

/**
 * A terminal console: a steel desk with monitors and a status lamp.
 * Canvas (W + 2) × (CONSOLE_RISE + D + 2), footprint at (1, CONSOLE_RISE).
 */
export function consoleDesk(W: number, D: number): Pix {
  const p = new Pix(W + 2, CONSOLE_RISE + D + 2);
  const x = 2;
  const w = W - 2;
  const yb = CONSOLE_RISE + D;
  const top = box(p, x, yb, w, 7, 9, R("#9aa6b4"), R(HEX.slate));
  p.rect(x + 4, yb - 5, w - 8, 6, c("#2c3342"));
  p.hl(x + 4, x + w - 5, yb - 5, c("#232836"));
  p.outline();
  items(p, (L) => {
    const n = Math.max(1, Math.round(w / 15));
    const mw = 13;
    const gap = Math.floor((w - n * mw) / (n + 1));
    for (let i = 0; i < n; i++) monitor(L, x + gap + i * (mw + gap), top + 2, mw, 11, HEX.screen, HEX.screenGlow, 31 + i * 7);
    L.rect(x + Math.floor(w / 2) - 7, top + 5, 14, 2, c("#c9d1d9"));
    L.hl(x + Math.floor(w / 2) - 7, x + Math.floor(w / 2) + 6, top + 5, c("#e6ecf1"));
    L.vl(x + w - 4, top - 18, top + 1, c(HEX.steelDark));
    L.rect(x + w - 5, top - 21, 3, 3, c("#7bf0a8"));
  });
  return shadowRect(p, 1, yb, W, 3);
}
