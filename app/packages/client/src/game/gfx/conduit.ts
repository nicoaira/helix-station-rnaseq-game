/** Conduit art (ADR-0007, ADR-0011). Positions and sizes are art pixels, 16 per tile. */
import { col, Pix, ramp, type Ramp } from "./pixel";
import {
  CART_FRONT_ART, CART_SIDE_ART, DRIVE_BAM_ART, DRIVE_COUNTS_ART, DRIVE_RAW_ART, DRIVE_TRIMMED_ART,
  KMER_POSES, kmerRaster, paintPilot, RACK_ART, TABLE_ART,
} from "./pilot-conduit";
import type { KmerPose } from "./pilot-conduit";

export { KMER_POSES };
export type DriveKind = "raw" | "trimmed" | "bam" | "counts";
export const DRIVE_KINDS: readonly DriveKind[] = ["raw", "trimmed", "bam", "counts"];

const SH_NEAR = col("#2a1c26", 120);
const SH_FAR = col("#2a1c26", 62);
const SH_SOFT = col("#2a1c26", 32);

/** A soft oval floor shadow with a darker core, leaning right. */
function ovalShadow(p: Pix, cx: number, cy: number, rx: number, ry: number): void {
  p.ell(cx + 1, cy, rx, ry, SH_SOFT);
  p.ell(cx + 0.5, cy, Math.max(1, rx - 1.5), Math.max(0.6, ry - 0.5), SH_FAR);
}

// ---------------------------------------------------------------- data drives

const DRIVES = { raw: DRIVE_RAW_ART, trimmed: DRIVE_TRIMMED_ART, bam: DRIVE_BAM_ART, counts: DRIVE_COUNTS_ART };
export const DRIVE_W = DRIVE_RAW_ART.rows[0]!.length;
export const DRIVE_H = DRIVE_RAW_ART.rows.length;

/** The stage's data drive, with its own colour and glyph on the label window. */
export function drive(kind: DriveKind): Pix {
  return paintPilot(DRIVES[kind]);
}

export const COUNT_CARTRIDGE_W = 10;
export const COUNT_CARTRIDGE_H = 6;

/** The Command Deck's count cartridge (ADR-0019): the counts drive's colour and histogram in a smaller capsule. */
export function countCartridge(): Pix {
  const p = new Pix(COUNT_CARTRIDGE_W, COUNT_CARTRIDGE_H);
  const body = ramp("#ff9fb2");
  p.rrect(0, 0, 10, 6, body.d, 1);
  p.rect(1, 1, 8, 4, body.b);
  p.hl(1, 8, 1, body.l);
  p.px(1, 1, body.h);
  p.vl(1, 2, 4, body.l);
  p.hl(2, 8, 4, body.s);
  p.vl(8, 2, 4, body.s);
  p.rect(3, 1, 5, 3, col("#1e2440"));
  p.px(5, 1, col("#e6f5ff"));
  p.hl(4, 6, 2, col("#e6f5ff"));
  p.hl(3, 7, 3, col("#e6f5ff"));
  return p;
}

// ---------------------------------------------------------------- the courier cart

export const CART_W = 20;
export const CART_H = 15;
export const CART_WHEEL_Y = 13;
export const CART_VIEWS = ["side", "front"] as const;
export type CartView = (typeof CART_VIEWS)[number];

/** Vertical travel uses the straight-on view; horizontal travel mirrors the side view when facing left. */
export function cart(frame: number, view: CartView = "side"): Pix {
  const raster = view === "front" ? CART_FRONT_ART : CART_SIDE_ART;
  const art = paintPilot(raster, (hex) => (frame && (hex === "#16d9f9" || hex === "#04c9e4") ? col("#90f9fd") : undefined));
  const p = new Pix(CART_W, CART_H);
  ovalShadow(p, CART_W / 2, CART_WHEEL_Y + 0.5, art.w / 2, 1.4);
  return p.blit(art, Math.floor((p.w - art.w) / 2), CART_WHEEL_Y - art.h);
}

/** Drive's bottom edge, in pixels above the cart's floor anchor. */
export function cartCradleRise(view: CartView): number {
  return (view === "front" ? CART_FRONT_ART : CART_SIDE_ART).rows.length - 1;
}

// ---------------------------------------------------------------- sample rack

/** Canon sample tube colours: sensitive teal, resistant orange. */
export const TUBE_UNTRT = "#4fd1a5";
export const TUBE_TRT = "#ff9f5a";
const TUBE_RAMPS = [ramp(TUBE_UNTRT), ramp(TUBE_TRT)];
const DEFAULT_SAMPLE_MASK = 0b11001100;

export const RACK_W = RACK_ART.rows[0]!.length;
export const RACK_H = RACK_ART.rows.length;

/** Only the tube inks are recoloured; the glass, contour and rack keep the original palette. */
const TUBE_INKS: Readonly<Record<string, keyof Ramp>> = {
  "#02a68c": "b", "#02bead": "b", "#07b69b": "b", "#ffe123": "b", "#ffcd28": "l", "#fe9e0d": "b",
  "#008d79": "s", "#008072": "s", "#008e6a": "s", "#fe8b0a": "b", "#fe7b04": "s", "#fc6602": "s",
  "#00868b": "b", "#08d4b9": "l", "#1ef5dd": "h", "#009a96": "s", "#087784": "s", "#982c06": "d",
  "#fffb57": "h", "#ffb919": "l", "#00755b": "d", "#ab3c00": "d", "#ab0f0a": "d", "#632e1a": "d",
};

/** Eight tubes, back row then front row, left to right. Bit i marks a resistant sample. */
export function tubeRack(mask: number): Pix {
  return paintPilot(RACK_ART, (hex, x, y) => {
    const tone = TUBE_INKS[hex];
    if (!tone) return undefined;
    const column = x <= 7 ? 0 : x <= 12 ? 1 : x <= 18 ? 2 : 3;
    const i = column + (y < 4 ? 0 : 4);
    return TUBE_RAMPS[(mask >> i) & 1]![tone];
  });
}

/** The rack's front apron is unchanged; without tubes both rows of sockets are visible. */
function emptyRack(): Pix {
  const p = new Pix(RACK_W, 13);
  const rim = col("#1e1a25");
  p.rect(3, 1, 23, 6, rim);
  p.rect(1, 5, 26, 3, rim);
  p.rect(4, 2, 21, 4, col("#d3daed"));
  p.rect(2, 4, 24, 3, col("#b7c5d7"));
  for (const x of [5, 11, 17, 22]) {
    p.hl(x - 1, x + 1, 2, col("#394455"));
    p.hl(x - 1, x + 1, 3, col("#728196"));
    p.hl(x - 1, x + 1, 5, col("#394455"));
    p.hl(x - 1, x + 1, 6, col("#728196"));
  }
  return p.blit(paintPilot(RACK_ART).crop(0, 15, RACK_W, 6), 0, 7);
}

// ---------------------------------------------------------------- sample table

/** The 32 × 16 ground footprint stays put; the solid top overhangs by two pixels on each side. */
export const TABLE_PAD = 2;
export const TABLE_W = 32 + 2 * TABLE_PAD;
export const TABLE_RISE = 30;
export const TABLE_H = TABLE_RISE + 16;

export function tubeTable(tubes: number, mask = DEFAULT_SAMPLE_MASK): Pix {
  const p = new Pix(TABLE_W, TABLE_H);
  const table = paintPilot(TABLE_ART);
  const tableX = Math.floor((p.w - table.w) / 2);
  const feet = TABLE_H - 4;
  const top = feet + 1 - table.h;
  p.rect(4, feet - 5, TABLE_W - 8, 5, SH_SOFT);
  for (const x of [tableX + 2, tableX + table.w - 6]) {
    p.hl(x, x + 4, feet + 1, SH_NEAR);
    p.hl(x + 1, x + 5, feet + 2, SH_FAR);
  }
  p.blit(table, tableX, top);
  const rack = tubes > 0 ? tubeRack(mask) : emptyRack();
  return p.blit(rack, Math.floor((p.w - rack.w) / 2), top + 9 - rack.h);
}

// ---------------------------------------------------------------- K-mer

export const KMER_W = 16;
export const KMER_H = 19;
export const KMER_FRAME_MS = 120;

/** Pilot GIF's 24-beat cadence; cycle spark levels through the blink over three loops. */
export const KMER_IDLE: readonly KmerPose[] = (["off", "on", "bright"] as const).flatMap((blink) => {
  const flame = ["off", "off", "off", "on", "bright", "bright", "on", "off", "off", "off", "off", "off", "on", "bright", "bright", "on"] as const;
  return Array.from({ length: 24 }, (_, i): KmerPose => {
    const eyes = i === 17 || i === 20 ? "half" : i === 18 || i === 19 ? "closed" : "open";
    const antenna = i % 2 === 0 ? "long" : "short";
    return `${eyes}-${antenna}-${eyes === "open" ? (flame[i] ?? "off") : blink}`;
  });
});

const KMER_SHELL: Readonly<Record<string, keyof Ramp>> = {
  "#005a7c": "d", "#018163": "s", "#03b6aa": "b", "#00cbac": "l", "#0fd8c3": "l",
  "#078592": "s", "#39fdfd": "h", "#02cbcd": "l", "#15435f": "d", "#0bafc6": "b",
  "#009b90": "b", "#009c5f": "b", "#008753": "s", "#00bf7c": "b", "#01d7a5": "l",
  "#009973": "b", "#005536": "d", "#006944": "d",
};

/** K-mer in the chosen colour; keep the face, antenna and thruster readable in their original inks. */
export function kmer(color: string, frame: number): Pix {
  const tint = ramp(color);
  const art = paintPilot(kmerRaster(KMER_POSES[frame] ?? KMER_POSES[0]!), (hex, x, y) => {
    const tone = KMER_SHELL[hex];
    const face = x >= 5 && x <= 10 && y >= 7 && y <= 10;
    return !face && y >= 4 && y <= 13 && tone ? tint[tone] : undefined;
  });
  const p = new Pix(KMER_W, KMER_H);
  ovalShadow(p, 7.5, 18, 3.5, 1);
  return p.blit(art, 0, 0);
}
