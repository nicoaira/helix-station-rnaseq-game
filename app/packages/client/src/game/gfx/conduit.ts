/**
 * Pixel art for the Conduit (ADR-0007, ADR-0011): the data drive a trainee
 * holds overhead between stations while the pipeline is run by hand, the
 * tube rack carried during the wet lab, each team's sample table, the courier
 * cart that takes over once the pipeline is automated, and K-mer, the team
 * helper robot. Sizes are art pixels (16 per tile).
 */
import { col, Pix, ramp, shift, type C } from "./pixel";

export type DriveKind = "raw" | "trimmed" | "bam" | "counts";
export const DRIVE_KINDS: readonly DriveKind[] = ["raw", "trimmed", "bam", "counts"];

const SHADOW = col("#2a1c26", 64);
const c = (hex: string): C => col(hex);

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
  // body
  p.rrect(1, 1, 10, 7, B.b, 1);
  p.hl(2, 9, 1, B.l);
  p.px(2, 2, B.h);
  p.vl(10, 2, 6, B.s);
  p.hl(2, 9, 7, B.s);
  // metal plug with two contacts
  const m = ramp("#c9d0da");
  p.rect(11, 2, 2, 5, m.b);
  p.hl(11, 12, 2, m.l);
  p.hl(11, 12, 6, m.s);
  p.px(12, 3, c("#4a5262"));
  p.px(12, 5, c("#4a5262"));
  // label window with the content glyph
  p.rect(3, 2, 7, 5, c("#1e2440"));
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

// ---------------------------------------------------------------- the courier cart

export const CART_W = 20;
export const CART_H = 15;

/** Courier cart of the Flow Engine: a low robot platform with a cradle for one drive (frame 0–1: roll / blink). */
export function cart(frame: number): Pix {
  const p = new Pix(CART_W, CART_H);
  const body = ramp("#3c4c7a");
  // wheels
  for (const x of [3, 13]) {
    p.rect(x, 10, 4, 3, c("#262b3c"));
    p.px(x + (frame ? 2 : 1), 11, c("#8a94ab"));
  }
  // chassis
  p.rrect(1, 5, 18, 6, body.b, 1);
  p.hl(2, 17, 5, body.l);
  p.hl(2, 17, 10, body.s);
  p.vl(18, 6, 9, body.s);
  // green running light (the Conduit colour)
  p.hl(4, 15, 8, frame ? c("#a6ffd0") : c("#5df2a4"));
  // face plate with an eye, cradle forks on top
  p.rect(7, 2, 6, 3, c("#e2e8f2"));
  p.hl(8, 11, 3, c("#0e1630"));
  p.px(frame ? 10 : 9, 3, c("#5df2a4"));
  p.vl(3, 3, 4, c("#8a94ab"));
  p.vl(16, 3, 4, c("#8a94ab"));
  // antenna
  p.vl(10, 0, 1, c("#8a94ab"));
  p.outline();
  const out = new Pix(CART_W, CART_H);
  out.ell(10, 13, 9, 1.6, SHADOW);
  out.blit(p, 0, 0);
  return out;
}

// ---------------------------------------------------------------- sample tubes

/** Sample tube colours (same as the bench and the charts): sensitive teal, resistant orange. */
export const TUBE_UNTRT = "#4fd1a5";
export const TUBE_TRT = "#ff9f5a";

/** One sample tube, `w` 2 or 3 pixels wide, standing with its tip on row `yb`. */
function tube(p: Pix, x: number, yb: number, color: string, w: 2 | 3): void {
  const L = ramp(color);
  const glass = c("#f4f7ff");
  const glassS = c("#d6deee");
  // cap, clear upper body, liquid, conical tip
  p.hl(x, x + w - 1, yb - 7, L.s);
  p.hl(x, x + w - 1, yb - 6, L.b);
  p.hl(x, x + w - 1, yb - 5, glass);
  p.hl(x, x + w - 1, yb - 4, glass);
  p.px(x + w - 1, yb - 5, glassS);
  p.px(x + w - 1, yb - 4, glassS);
  p.hl(x, x + w - 1, yb - 3, L.l);
  p.hl(x, x + w - 1, yb - 2, L.b);
  p.px(x + w - 1, yb - 2, L.s);
  p.px(x + (w === 3 ? 1 : 0), yb - 1, L.b);
  if (w === 2) p.px(x + 1, yb - 1, L.s);
}

export const RACK_W = 18;
export const RACK_H = 11;

/** Four sample tubes in a small carry rack; `mask` bit i set = tube i is resistant (orange). */
export function tubeRack(mask: number): Pix {
  const p = new Pix(RACK_W, RACK_H);
  for (let i = 0; i < 4; i++) tube(p, 2 + i * 4, 9, mask & (1 << i) ? TUBE_TRT : TUBE_UNTRT, 3);
  // rack bar across the tubes
  const r = ramp("#3b4a6b");
  p.rect(1, 6, 16, 2, r.b);
  p.hl(1, 16, 6, r.l);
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
 * once the team has taken them). `color` is the team colour (null = no team
 * yet). The footprint (32 × 16) starts at (0, TABLE_RISE).
 */
export function tubeTable(color: string | null, tubes: number): Pix {
  const p = new Pix(TABLE_W, TABLE_H);
  const top = ramp("#f1ede4");
  const front = ramp("#c8d0da");
  const yb = TABLE_H - 2;
  // legs
  p.rect(2, yb - 6, 2, 7, front.s);
  p.rect(TABLE_W - 4, yb - 6, 2, 7, front.s);
  // front skirt (team colour band) and top
  p.rect(1, 20, TABLE_W - 2, 5, front.b);
  p.hl(1, TABLE_W - 2, 20, front.s);
  p.hl(1, TABLE_W - 2, 24, front.d);
  if (color) {
    const t = ramp(color);
    p.hl(1, TABLE_W - 2, 21, t.l);
    p.hl(1, TABLE_W - 2, 22, t.b);
    p.hl(1, TABLE_W - 2, 23, t.s);
  }
  p.rect(1, 12, TABLE_W - 2, 8, top.b);
  p.hl(1, TABLE_W - 2, 12, top.s);
  p.hl(1, TABLE_W - 2, 19, top.l);
  p.vl(TABLE_W - 2, 13, 19, top.s);
  // rack block
  const r = ramp("#3b4a6b");
  p.rect(4, 15, 24, 3, r.b);
  p.hl(4, 27, 15, r.l);
  p.outline();
  if (tubes > 0) {
    const L = new Pix(TABLE_W, TABLE_H);
    for (let i = 0; i < Math.min(8, tubes); i++) tube(L, 4 + i * 3, 16, i < 4 ? TUBE_UNTRT : TUBE_TRT, 2);
    L.outline();
    p.blit(L, 0, 0);
    // the rack's front edge stays in front of the tubes
    p.hl(4, 27, 16, r.s);
    p.hl(4, 27, 17, r.b);
  } else for (let i = 0; i < 8; i++) p.px(4 + i * 3, 16, c("#1a2036"));
  const out = new Pix(TABLE_W, TABLE_H);
  out.rrect(1, yb, TABLE_W - 2, 2, SHADOW, 1);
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
  // round body
  p.rrect(1, 3, 10, 8, t.b, 2);
  p.hl(3, 8, 3, t.l);
  p.vl(10, 5, 8, t.s);
  p.hl(3, 8, 10, t.s);
  // face plate and eyes
  p.rect(3, 5, 6, 3, c("#eef3fb"));
  if (frame) {
    p.hl(4, 4, 6, c("#1e2440"));
    p.hl(7, 7, 6, c("#1e2440"));
  } else {
    p.vl(4, 5, 6, c("#1e2440"));
    p.vl(7, 5, 6, c("#1e2440"));
  }
  // little thruster
  p.hl(5, 6, 11, shift(color, -0.3));
  p.outline();
  const out = new Pix(KMER_W, KMER_H);
  out.ell(6, 14, 3.5, 1, SHADOW);
  out.blit(p, 0, 0);
  return out;
}
