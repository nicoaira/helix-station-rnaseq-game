/**
 * Pixel art for the Conduit (ADR-0007, ADR-0011): the data drive a trainee
 * holds overhead between stations while the pipeline is run by hand, the
 * tube rack carried during the wet lab, each team's sample table, the courier
 * cart that takes over once the pipeline is automated, and K-mer, the team
 * helper robot. Sizes are art pixels (16 per tile). Light comes from the
 * top-left; floor shadows are translucent and use the same three alpha
 * levels as the props.
 */
import { col, Pix, ramp, shift, type C } from "./pixel";

export type DriveKind = "raw" | "trimmed" | "bam" | "counts";
export const DRIVE_KINDS: readonly DriveKind[] = ["raw", "trimmed", "bam", "counts"];

const SH_NEAR = col("#2a1c26", 120);
const SH_FAR = col("#2a1c26", 62);
const SH_SOFT = col("#2a1c26", 32);
const c = (hex: string): C => col(hex);

/** A soft oval floor shadow with a darker core, leaning right. */
function ovalShadow(S: Pix, cx: number, cy: number, rx: number, ry: number): void {
  S.ell(cx + 1, cy, rx, ry, SH_SOFT);
  S.ell(cx + 0.5, cy, Math.max(1, rx - 1.5), Math.max(0.6, ry - 0.5), SH_FAR);
}

// ---------------------------------------------------------------- the data drive

export const DRIVE_W = 14;
export const DRIVE_H = 9;

/**
 * Body colour and a glyph on the label window, so the four contents differ
 * by shape as well as colour: raw reads (ragged lines), trimmed reads (even
 * lines between cut marks), aligned reads (staggered along a reference),
 * counts (a little histogram).
 */
const DRIVE_LOOK: Record<DriveKind, { body: string; glyph: string[] }> = {
  raw: { body: "#5aa9ff", glyph: ["1111.", ".1111", "111.."] },
  trimmed: { body: "#4fd1a5", glyph: ["21112", "21112", "21112"] },
  bam: { body: "#b28dff", glyph: ["111..", ".111.", "..111"] },
  counts: { body: "#ff9fb2", glyph: ["..1..", ".111.", "11111"] },
};

/** A chunky USB flash drive lying on its side, plug to the right. */
export function drive(kind: DriveKind): Pix {
  const p = new Pix(DRIVE_W, DRIVE_H);
  const { body, glyph } = DRIVE_LOOK[kind];
  const B = ramp(body);
  // body: lit top edge and left end, shaded underside and right end
  p.rrect(1, 1, 10, 7, B.b, 1);
  p.hl(2, 9, 1, B.l);
  p.px(2, 1, B.h);
  p.px(1, 2, B.l);
  p.vl(1, 3, 5, B.l);
  p.vl(10, 2, 6, B.s);
  p.hl(2, 9, 7, B.s);
  p.px(10, 6, B.d);
  // metal plug with two contacts
  const m = ramp("#c9d0da");
  p.rect(11, 2, 2, 5, m.b);
  p.hl(11, 12, 2, m.h);
  p.hl(11, 12, 6, m.s);
  p.px(12, 3, c("#4a5262"));
  p.px(12, 5, c("#4a5262"));
  // label window with the content glyph and a glint
  p.rect(3, 2, 7, 5, c("#1e2440"));
  p.px(3, 2, c("#3a4570"));
  const ink = c("#e6f5ff");
  const cut = c("#ffd27a");
  glyph.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === "1") p.px(4 + i, 3 + j, ink);
      else if (row[i] === "2") p.px(4 + i, 3 + j, cut);
    }
  });
  // activity light
  p.px(2, 6, c("#eaffd0"));
  p.outline();
  return p;
}

export const COUNT_CARTRIDGE_W = 10;
export const COUNT_CARTRIDGE_H = 6;

/**
 * The count cartridge (ADR-0019, decision 10): nf-core/rnaseq's gene counts in a capsule, sent along the glass tube
 * on the Command Deck to the second pipeline. The counts drive's colour and glyph, so it reads as the same data.
 */
export function countCartridge(): Pix {
  const p = new Pix(COUNT_CARTRIDGE_W, COUNT_CARTRIDGE_H);
  const { body, glyph } = DRIVE_LOOK.counts;
  const B = ramp(body);
  p.rrect(0, 0, 10, 6, B.d, 1);
  p.rect(1, 1, 8, 4, B.b);
  p.hl(1, 8, 1, B.l);
  p.px(1, 1, B.h);
  p.vl(1, 2, 4, B.l);
  p.hl(2, 8, 4, B.s);
  p.vl(8, 2, 4, B.s);
  // label window with the counts glyph
  p.rect(3, 1, 5, 3, c("#1e2440"));
  glyph.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === "1") p.px(3 + i, 1 + j, c("#e6f5ff"));
  });
  return p;
}

// ---------------------------------------------------------------- the courier cart

export const CART_W = 20;
export const CART_H = 15;

/** Courier cart of the Flow Engine: a low robot platform with a cradle for one drive (frame 0–1: roll / blink). */
export function cart(frame: number): Pix {
  const p = new Pix(CART_W, CART_H);
  const body = ramp("#3c4c7a");
  const tyre = ramp("#2c3242");
  // wheels: tyre, lit hub, a spoke that turns
  for (const x of [3, 13]) {
    p.rect(x, 10, 4, 3, tyre.b);
    p.hl(x, x + 3, 12, tyre.d);
    p.px(x + 1, 10, tyre.l);
    p.px(x + (frame ? 2 : 1), 11, c("#8a94ab"));
  }
  // chassis: lit top edge, shaded skirt, bumper
  p.rrect(1, 5, 18, 6, body.b, 1);
  p.hl(2, 17, 5, body.l);
  p.hl(2, 6, 5, body.h);
  p.vl(1, 6, 9, body.l);
  p.hl(2, 17, 10, body.s);
  p.vl(18, 6, 9, body.s);
  p.hl(1, 18, 9, body.d);
  // green running light (the Conduit colour)
  p.hl(4, 15, 8, frame ? c("#a6ffd0") : c("#5df2a4"));
  p.px(4, 8, c("#e6fff2"));
  // face plate with an eye, cradle forks on top
  p.rect(7, 2, 6, 3, c("#e2e8f2"));
  p.hl(7, 12, 2, c("#ffffff"));
  p.hl(8, 11, 3, c("#0e1630"));
  p.px(frame ? 10 : 9, 3, c("#5df2a4"));
  p.vl(3, 3, 4, c("#8a94ab"));
  p.vl(16, 3, 4, c("#8a94ab"));
  p.px(3, 3, c("#c9d1e0"));
  p.px(16, 3, c("#c9d1e0"));
  // antenna
  p.vl(10, 0, 1, c("#8a94ab"));
  p.outline();
  const out = new Pix(CART_W, CART_H);
  ovalShadow(out, 10, 13.5, 9, 1.4);
  out.blit(p, 0, 0);
  return out;
}

// ---------------------------------------------------------------- sample tubes

/** Sample tube colours (same as the bench and the charts): sensitive teal, resistant orange. */
export const TUBE_UNTRT = "#4fd1a5";
export const TUBE_TRT = "#ff9f5a";

/**
 * One sample tube `w` (2 or 3) pixels wide whose lowest visible row is `yb`:
 * a coloured cap (lit, with its hinge), a clear band of empty tube, then the
 * coloured sample. The conical tip is hidden in the rack.
 */
function tube(p: Pix, x: number, yb: number, color: string, w: 2 | 3): void {
  const L = ramp(color);
  const glass = c("#f4f7ff");
  const glassS = c("#cdd6e8");
  p.hl(x, x + w - 1, yb - 6, L.l);
  p.px(x, yb - 6, L.h);
  p.hl(x, x + w - 1, yb - 5, L.s);
  p.px(x + w, yb - 5, L.d);
  p.hl(x, x + w - 1, yb - 4, glass);
  p.px(x + w - 1, yb - 4, glassS);
  p.hl(x, x + w - 1, yb - 3, L.l);
  p.hl(x, x + w - 1, yb - 2, L.b);
  p.hl(x, x + w - 1, yb - 1, L.b);
  p.px(x + w - 1, yb - 2, L.s);
  p.px(x + w - 1, yb - 1, L.s);
  p.hl(x, x + w - 1, yb, L.s);
  p.px(x, yb - 3, c("#ffffff"));
}

export const RACK_W = 18;
export const RACK_H = 11;

/** Four sample tubes in a small carry rack; `mask` bit i set = tube i is resistant (orange). */
export function tubeRack(mask: number): Pix {
  const p = new Pix(RACK_W, RACK_H);
  for (let i = 0; i < 4; i++) tube(p, 2 + i * 4, 7, mask & (1 << i) ? TUBE_TRT : TUBE_UNTRT, 3);
  // the rack: a pale plastic bar with dark holes between the tubes, on two feet
  const r = ramp("#b9cde2");
  p.rect(1, 7, 16, 2, r.b);
  p.hl(1, 16, 7, r.h);
  p.hl(1, 16, 8, r.s);
  p.vl(16, 7, 8, r.d);
  for (let i = 0; i < 4; i++) p.px(3 + i * 4, 8, r.d);
  p.rect(2, 9, 2, 1, r.d);
  p.rect(14, 9, 2, 1, r.d);
  p.outline();
  return p;
}

// ---------------------------------------------------------------- sample tables

export const TABLE_W = 32;
export const TABLE_RISE = 15;
export const TABLE_H = TABLE_RISE + 16;

/**
 * A team's sample table in 3/4 view with a rack of eight tubes, four
 * sensitive and four resistant (`tubes` = how many are still on it: 8, or 0
 * once the team has taken them, leaving the rack's empty holes). `color` is
 * the team colour on the apron (null = no team yet). The footprint
 * (32 × 16) starts at (0, TABLE_RISE).
 */
export function tubeTable(color: string | null, tubes: number): Pix {
  const p = new Pix(TABLE_W, TABLE_H);
  const top = ramp("#f1ede4");
  const front = ramp("#c8d0da");
  const leg = ramp("#9aa4b4");
  const yb = TABLE_H - 4;
  // legs with darker foot caps and a cross bar
  for (const lx of [2, TABLE_W - 4]) {
    p.vl(lx, 23, yb, leg.l);
    p.vl(lx + 1, 23, yb, leg.s);
    p.hl(lx, lx + 1, yb, leg.d);
  }
  p.hl(4, TABLE_W - 5, 25, leg.s);
  // the top: back edge in shade, lit left edge and front lip, then the rounded slab edge
  p.rect(1, 11, TABLE_W - 2, 7, top.b);
  p.hl(1, TABLE_W - 2, 11, top.s);
  p.vl(1, 12, 17, top.l);
  p.vl(TABLE_W - 2, 12, 17, top.s);
  p.hl(2, TABLE_W - 3, 17, top.h);
  p.hl(1, TABLE_W - 2, 18, top.l);
  p.hl(1, TABLE_W - 2, 19, top.s);
  // apron: the team colour band, or a plain panel with an empty name card
  p.rect(1, 20, TABLE_W - 2, 3, front.b);
  p.hl(1, TABLE_W - 2, 20, front.d);
  p.vl(TABLE_W - 2, 21, 22, front.s);
  if (color) {
    const t = ramp(color);
    p.hl(1, TABLE_W - 2, 21, t.l);
    p.hl(1, TABLE_W - 2, 22, t.s);
    p.hl(2, 6, 21, t.h);
  } else {
    p.rect(12, 21, 8, 2, c("#f6f4ee"));
    p.hl(13, 18, 22, c("#d9d6cc"));
  }
  // the rack: pale plastic, a top face with eight holes, a front face with a label strip
  const r = ramp("#a9c8e4");
  p.rect(4, 12, 24, 2, r.l);
  p.hl(4, 27, 12, r.h);
  for (let i = 0; i < 8; i++) {
    p.px(5 + i * 3, 12, c("#2a3550"));
    p.px(6 + i * 3, 12, c("#2a3550"));
    p.px(5 + i * 3, 13, c("#4a5f86"));
    p.px(6 + i * 3, 13, c("#4a5f86"));
  }
  p.outline();
  const L = new Pix(TABLE_W, TABLE_H);
  for (let i = 0; i < Math.min(8, tubes); i++) tube(L, 5 + i * 3, 13, i < 4 ? TUBE_UNTRT : TUBE_TRT, 2);
  if (tubes > 0) {
    L.outline();
    p.blit(L, 0, 0);
  }
  // the rack's front face stays in front of the tubes
  p.rect(4, 14, 24, 3, r.b);
  p.hl(4, 27, 14, r.l);
  p.hl(4, 27, 16, r.s);
  p.vl(27, 14, 16, r.s);
  p.px(3, 14, r.o);
  p.px(28, 14, r.o);
  p.vl(3, 15, 16, r.o);
  p.vl(28, 15, 16, r.o);
  p.hl(7, 12, 15, c("#f6f8fb"));
  p.hl(19, 24, 15, c("#f6f8fb"));
  p.px(7, 15, c(TUBE_UNTRT));
  p.px(19, 15, c(TUBE_TRT));
  const out = new Pix(TABLE_W, TABLE_H);
  // shadow under the top between the legs, darker at the back, and small pads under the feet
  out.rect(3, 23, TABLE_W - 5, 4, SH_SOFT);
  out.rect(4, 22, TABLE_W - 7, 2, SH_FAR);
  for (const lx of [2, TABLE_W - 4]) {
    out.hl(lx - 1, lx + 2, yb + 2, SH_NEAR);
    out.px(lx + 2, yb + 1, SH_NEAR);
    out.px(lx + 3, yb + 1, SH_FAR);
  }
  out.blit(p, 0, 0);
  return out;
}

// ---------------------------------------------------------------- K-mer

export const KMER_W = 12;
export const KMER_H = 15;

/** K-mer, a team's hovering helper robot, in the team colour (frame 1 = blink). */
export function kmer(color: string, frame: number): Pix {
  const p = new Pix(KMER_W, KMER_H);
  const t = ramp(color);
  // antenna
  p.vl(6, 1, 2, c("#8a94ab"));
  p.px(6, 0, frame ? c("#ffffff") : t.h);
  // round body: lit upper left, shaded lower right
  p.rrect(1, 3, 10, 8, t.b, 2);
  p.hl(3, 8, 3, t.l);
  p.px(3, 4, t.h);
  p.px(2, 5, t.l);
  p.vl(1, 5, 8, t.l);
  p.vl(10, 5, 8, t.s);
  p.hl(3, 8, 10, t.s);
  p.px(9, 9, t.s);
  p.px(9, 10, t.d);
  // face plate and eyes
  p.rect(3, 5, 6, 3, c("#eef3fb"));
  p.hl(3, 8, 7, c("#d3dcea"));
  if (frame) {
    p.hl(4, 4, 6, c("#1e2440"));
    p.hl(7, 7, 6, c("#1e2440"));
  } else {
    p.vl(4, 5, 6, c("#1e2440"));
    p.vl(7, 5, 6, c("#1e2440"));
    p.px(4, 5, c("#4a5a8a"));
    p.px(7, 5, c("#4a5a8a"));
  }
  // little thruster
  p.hl(5, 6, 11, shift(color, -0.3));
  p.outline();
  const out = new Pix(KMER_W, KMER_H);
  ovalShadow(out, 6, 14, 3.5, 1);
  // the thruster's glow under the body
  out.hl(5, 6, 13, col(color, 62));
  out.blit(p, 0, 0);
  return out;
}
