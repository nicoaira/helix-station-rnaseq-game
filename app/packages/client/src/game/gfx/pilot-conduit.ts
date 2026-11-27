// Native art-pixel data from the approved Conduit pilot; no runtime images or decoding.
import { col, Pix, type C } from "./pixel";

/** Native art-pixel raster. Dots are clear; other symbols index the palette. */
export interface PilotRaster {
  palette: readonly string[];
  rows: readonly string[];
}

const CODES = "123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

/** Paint an approved raster into a synchronous Pix buffer, optionally recolouring selected inks. */
export function paintPilot(art: PilotRaster, ink?: (hex: string, x: number, y: number) => C | undefined): Pix {
  const p = new Pix(art.rows[0]!.length, art.rows.length);
  art.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === ".") continue;
      const hex = art.palette[CODES.indexOf(row[x]!)]!;
      p.px(x, y, ink?.(hex, x, y) ?? col(hex));
    }
  });
  return p;
}

// Visible 28 × 21 crop of the edited rack8-c.png from the art pilot.
export const RACK_ART = {
  palette: ["#000000", "#000107", "#060100", "#02a68c", "#02bead", "#07b69b", "#ffe123", "#ffcd28", "#fe9e0d", "#008d79", "#008072", "#008e6a", "#fe8b0a", "#fe7b04", "#fc6602", "#fbfdfe", "#00180a", "#011118", "#040805", "#00868b", "#00050a", "#08d4b9", "#1ef5dd", "#009a96", "#087784", "#982c06", "#fffb57", "#ffb919", "#00755b", "#ab3c00", "#ab0f0a", "#060105", "#e6fcfb", "#b9fffe", "#632e1a", "#a5b3c6", "#97a5b9", "#b7c5d7", "#ffedef", "#8e99b0", "#1e1a25", "#d3daed", "#e7edf6", "#828ca2"],
  rows: [
    "....1221..111..331..1111....",
    "...1444411564117781197781...",
    "...1ABBB11CAA11DDE11EFFF1...",
    "....1111..111..111..2111....",
    "...12GG1.1GG1..2G1..2GG2....",
    "..26HIJ61LL2L1112111113111..",
    "..24MN4O1A65P1QDR881ESSE81..",
    "..1AABAJ1CAAT1UF8881FEFFF1..",
    "...11111.1111.W11111111111..",
    "...1GX11.LGY2.2GGG1.1GGZ2...",
    "...1X51111GML12XFF111G9F111.",
    "...1X51aa2G6Lb1GEE2a1GDE1ca1",
    "..1LX51aa2G4Le1GEE2a1GEF2ca1",
    ".Ja1XM1aa2Y61e1GDELa1GEF1ab1",
    "1acb11gccc11cccI11gcc111hbe1",
    "1bbbbbaaaaaaaaaaaaaaaabagii1",
    "1ehhhhhhhhhhhhhhhhhhhhhhiii1",
    "1bbbbbbbbbbbbbbbbbbbbbbbee1.",
    "1bbbbbbbbbbbbbbbbbbbbbbbe1..",
    ".1bbbbbbbbbbbbbbbbbbbbbb1...",
    "..J2WW11WW11WW3222211111....",
  ],
} satisfies PilotRaster;

export const TABLE_ART = {
  palette: ["#050505", "#000000", "#f6eddf", "#f2e8d7", "#040204", "#080808", "#d7c4b0", "#070508", "#0d0b10", "#7e818e", "#201d29", "#2c2836", "#525060", "#a7a8ac", "#bbc9d0", "#605f67", "#cbcbcb", "#686770", "#363341", "#3d3d3e", "#1e1d22"],
  rows: [
    "....11122222222222222222222222.....",
    "...1343333333333333333333333445....",
    "...1333333333333333333333333331....",
    "..144333333333333333333333333341...",
    "..133333333333333333333333333335...",
    ".64333333333333333333333333333341..",
    ".63333333333333333333333333333331..",
    "53333333333333333333333333333333356",
    "14444444444444444444444444444444456",
    "57777777777777777777777777777777756",
    "57777777777777777777777777777777711",
    "17777777777777777777777777777777716",
    "55558158888888889999999999995588221",
    ".6AAABAAAAAAAAAAAAAAAAAAAAAACDAA1..",
    ".1AAACAAAAAAAAAAAAAAAAAAAAAACDAA1..",
    ".6EEEBFFFFFFFFFFFFFFFFFFFFFFCGEE1..",
    ".6HEEBFFFFFFFFFFFFFFFFFFFFFFCIEH1..",
    ".6HEEBFFFFFFFFFFFFFFFFFFFFFFCGEH1..",
    ".6HEEBFFFFFFFFFFFFFFFFFFFFFFCIEH1..",
    ".6HEEBFFFFFFFFFFFFFFFFFFFFFFJIEH1..",
    ".6HEEBFFFFFFFFFFFFFFFFFFFFFFCIEH1..",
    ".6EEE522222222222222222122222KEE1..",
    ".1EEE5DL1.................1D5KEE1..",
    ".1EEE5DL1.................1D5KEE1..",
    ".1EEE251...................52KEE1..",
    ".1EEE6......................6KEE1..",
    ".1EEE6......................6KEE1..",
    ".11JJ6......................69L61..",
    ".1DDD6......................6LDD1..",
    "..251........................122...",
  ],
} satisfies PilotRaster;

export const CART_SIDE_ART = {
  palette: ["#060606", "#080808", "#030404", "#646578", "#2b2a38", "#505164", "#0a0a0b", "#242954", "#6f7083", "#484757", "#4d4b5b", "#273372", "#a6a6b0", "#a1a0ab", "#323b84", "#333e7d", "#4c507e", "#4d558a", "#3176af", "#16d9f9", "#3c3d5f", "#37476d", "#314f7c", "#020102", "#101014", "#23222b", "#434151", "#6b6978", "#393746", "#61626e"],
  rows: [
    "..12111113111323...",
    ".2455555555555567..",
    "1895ABBBBBAAAA59C7.",
    "284DDDDDEEEEEEE6FG2",
    "1HHHHHHHHHHHHHHIJK2",
    "3LLLLLLLLLLLLLLLMN2",
    ".O5PQ212221125PQ22.",
    ".7RSA7......1TUA7..",
    "..323........323...",
  ],
} satisfies PilotRaster;

export const CART_FRONT_ART = {
  palette: ["#161616", "#181718", "#191919", "#1d1c1e", "#545671", "#6e7286", "#6b7085", "#71758a", "#202021", "#5d617a", "#33334a", "#454960", "#43465d", "#5a5e76", "#1a1a1c", "#363950", "#35364e", "#555a71", "#75798c", "#323448", "#636680", "#393b52", "#383b55", "#33354e", "#04c9e4", "#90f9fd", "#00dbf1", "#395174", "#384b6e", "#141314", "#393739", "#3c3b3d", "#111112", "#484446"],
  rows: [
    "...11212333313...",
    "..4567788676659..",
    ".4ABCCCCDCCCCBEF.",
    "3AGHIJ88JJ887HKL2",
    "2MAEAAEEEIIEEEAG2",
    "1HGGGGNGOOGOHHGH1",
    "1MGHGMHPQROGHHHH1",
    "1F4FHHGSSTGHBFF21",
    ".UVV321133313WVX.",
    ".3YY9.......FYY1.",
    "..99.........99..",
  ],
} satisfies PilotRaster;

export const DRIVE_RAW_ART = {
  palette: ["#030404", "#000000", "#a3dffb", "#48affc", "#3a4570", "#1e2440", "#1f437b", "#e9ebec", "#7accfc", "#287ed6", "#e6f5ff", "#162b59", "#a9b0b9", "#c7d2d6", "#2a2f48", "#1d5fab", "#d0f9eb", "#5ab9f9", "#3296f0", "#888a97"],
  rows: [
    "..11222222222211......",
    ".13333333333333412222.",
    "1344566666644444788881",
    "194A6BBBB66C4444CDEFE1",
    "194G66BBBB6C4HI4CDEEE1",
    "1I446BBB66644444CDEFE1",
    "1A44666666644444CDEEE1",
    "1GJJJJJJJJJJJJJGCKKKK1",
    ".1GGGGGGGGGGGGGG12222.",
    "..12222222222211......",
  ],
} satisfies PilotRaster;

export const DRIVE_TRIMMED_ART = {
  palette: ["#030404", "#000000", "#97e3c9", "#4dd3a6", "#3a4570", "#1e2440", "#2b5e4d", "#e9ebec", "#76dcb9", "#41a180", "#ffd27a", "#e6f5ff", "#1f4437", "#a9b0b9", "#c7d2d6", "#2a2f48", "#328066", "#d0f9eb", "#5cd3ab", "#3dc497", "#888a97"],
  rows: [
    "..11222222222211......",
    ".13333333333333412222.",
    "1344566666644444788881",
    "194A6BCCCB6D4444DEFGF1",
    "194H6BCCCB6D4IJ4DEFFF1",
    "1J446BCCCB644444DEFGF1",
    "1A44666666644444DEFFF1",
    "1HKKKKKKKKKKKKKHDLLLL1",
    ".1HHHHHHHHHHHHHH12222.",
    "..12222222222211......",
  ],
} satisfies PilotRaster;

export const DRIVE_BAM_ART = {
  palette: ["#030404", "#000000", "#eee6fe", "#b28dff", "#3a4570", "#1e2440", "#4a2498", "#e9ebec", "#d4bfff", "#8255e2", "#e6f5ff", "#351a6e", "#a9b0b9", "#c7d2d6", "#2a2f48", "#5b21d4", "#d0f9eb", "#bd9efd", "#996cf7", "#888a97"],
  rows: [
    "..11222222222211......",
    ".13333333333333412222.",
    "1344566666644444788881",
    "194A6BBB666C4444CDEFE1",
    "194G66BBB66C4HI4CDEEE1",
    "1I44666BBB644444CDEFE1",
    "1A44666666644444CDEEE1",
    "1GJJJJJJJJJJJJJGCKKKK1",
    ".1GGGGGGGGGGGGGG12222.",
    "..12222222222211......",
  ],
} satisfies PilotRaster;

export const DRIVE_COUNTS_ART = {
  palette: ["#030404", "#000000", "#fee6eb", "#ff9fb2", "#3a4570", "#1e2440", "#9f263e", "#e9ebec", "#ffd1da", "#e4617b", "#e6f5ff", "#731b2c", "#a9b0b9", "#c7d2d6", "#2a2f48", "#dd2247", "#d0f9eb", "#fdb0bf", "#f77b94", "#888a97"],
  rows: [
    "..11222222222211......",
    ".13333333333333412222.",
    "1344566666644444788881",
    "194A666B666C4444CDEFE1",
    "194G66BBB66C4HI4CDEEE1",
    "1I446BBBBB644444CDEFE1",
    "1A44666666644444CDEEE1",
    "1GJJJJJJJJJJJJJGCKKKK1",
    ".1GGGGGGGGGGGGGG12222.",
    "..12222222222211......",
  ],
} satisfies PilotRaster;

// The edited K-mer variants share a base. Patches are [row-major index, palette symbol];
// each one restores the corresponding original 16 × 18 frame without resampling.
const KMER_BASE = {
  palette: ["#000400", "#000404", "#0a0e13", "#006944", "#003a27", "#020000", "#000005", "#000000", "#005a7c", "#018163", "#03b6aa", "#00cbac", "#0fd8c3", "#078592", "#39fdfd", "#0a0007", "#02cbcd", "#15435f", "#0bafc6", "#020003", "#00040d", "#0a1e25", "#080404", "#82ffff", "#00251f", "#009b90", "#009c5f", "#060013", "#008753", "#00bf7c", "#01d7a5", "#009973", "#005536", "#0063cf", "#54ffed", "#00d4f1", "#f0ffff"],
  rows: [
    ".......123......",
    ".......141......",
    ".......151......",
    "........2.......",
    ".....6789888....",
    "....7ABCDEF8....",
    "...GDFBDDHAB2...",
    "..3IDJKL28DHM3..",
    ".N37D6FLLO8HPL1.",
    "GA3LD8F72O8HPLQ8",
    "7RLLD2682LSCPLQ8",
    "6TNLTUVVVVVW27E8",
    ".8.N5X4444448.8.",
    "....37211288....",
    ".....7SDMJ8.....",
    "......FYZJ......",
    "......aFFa......",
    ".......aa.......",
  ],
} satisfies PilotRaster;

const KMER_PATCHES = {
  "open-long-off": [],
  "closed-long-bright": [[8, "F"], [23, "D"], [24, "b"], [25, "D"], [134, "L"], [137, "L"], [150, "E"], [153, "E"]],
  "closed-long-off": [[41, "."], [134, "L"], [137, "L"], [150, "E"], [153, "E"]],
  "closed-long-on": [[24, "O"], [134, "L"], [137, "L"], [150, "E"], [153, "E"]],
  "closed-short-bright": [[8, "F"], [23, "D"], [24, "b"], [25, "D"], [134, "L"], [137, "L"], [150, "E"], [153, "E"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "closed-short-off": [[134, "L"], [137, "L"], [150, "E"], [153, "E"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "closed-short-on": [[24, "O"], [134, "L"], [137, "L"], [150, "E"], [153, "E"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "half-long-bright": [[8, "F"], [23, "D"], [24, "b"], [25, "D"], [134, "L"], [137, "L"], [150, "J"], [153, "J"]],
  "half-long-off": [[134, "L"], [137, "L"], [150, "J"], [153, "J"]],
  "half-long-on": [[24, "O"], [134, "L"], [137, "L"], [150, "J"], [153, "J"]],
  "half-short-bright": [[8, "F"], [23, "D"], [24, "b"], [25, "D"], [134, "L"], [137, "L"], [150, "J"], [153, "J"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "half-short-off": [[134, "L"], [137, "L"], [150, "J"], [153, "J"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "half-short-on": [[24, "O"], [134, "L"], [137, "L"], [150, "J"], [153, "J"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "open-long-bright": [[8, "F"], [23, "D"], [24, "b"], [25, "D"]],
  "open-long-on": [[24, "O"]],
  "open-short-bright": [[8, "F"], [23, "D"], [24, "b"], [25, "D"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "open-short-off": [[262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
  "open-short-on": [[24, "O"], [262, "."], [263, "a"], [264, "a"], [265, "."], [279, "."], [280, "."]],
} as const;

export type KmerPose = keyof typeof KMER_PATCHES;
export const KMER_POSES = Object.keys(KMER_PATCHES) as KmerPose[];

export function kmerRaster(pose: KmerPose): PilotRaster {
  const w = KMER_BASE.rows[0]!.length;
  const rows = [...KMER_BASE.rows];
  for (const [i, symbol] of KMER_PATCHES[pose]) {
    const y = Math.floor(i / w);
    const x = i % w;
    const row = rows[y]!;
    rows[y] = row.slice(0, x) + symbol + row.slice(x + 1);
  }
  return { palette: KMER_BASE.palette, rows };
}
