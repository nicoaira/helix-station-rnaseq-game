/**
 * Art for the Conduit (ADR-0007): the oversized data drive the trainee
 * carries between stations while the pipeline is run by hand, and the courier
 * cart that takes over once the pipeline is automated. Labels are file-format
 * names (FASTQ, BAM, SF), not translatable words.
 */
import { digits, ell, fs, gloss, type G, hgrad, line, rr, shade, shadow, vgrad } from "./paint";

export type DriveKind = "raw" | "trimmed" | "bam" | "counts";
export const DRIVE_KINDS: readonly DriveKind[] = ["raw", "trimmed", "bam", "counts"];
export const DRIVE_W = 18;
export const DRIVE_H = 30;

const DRIVE_LOOK: Record<DriveKind, { body: string; label: string }> = {
  raw: { body: "#5aa9ff", label: "FASTQ" },
  trimmed: { body: "#4fd1a5", label: "FASTQ" },
  bam: { body: "#b28dff", label: "BAM" },
  counts: { body: "#ff9fb2", label: "SF" },
};

/** A USB drive about half as tall as a trainee (drawn upright, plug at the bottom). */
export function drawDrive(g: G, kind: DriveKind): void {
  const { body, label } = DRIVE_LOOK[kind];
  const W = DRIVE_W;
  // metal plug
  rr(g, W / 2 - 4.5, 21, 9, 8.5, 1);
  fs(g, vgrad(g, 21, 30, [[0, "#e8edf5"], [1, "#9aa5b8"]]));
  rr(g, W / 2 - 2.6, 24, 1.8, 2.4, 0.4);
  fs(g, "#5b6475", null);
  rr(g, W / 2 + 0.8, 24, 1.8, 2.4, 0.4);
  fs(g, "#5b6475", null);
  // body
  rr(g, 1.5, 1, W - 3, 21.5, 3.2);
  fs(g, hgrad(g, 1.5, W - 1.5, [[0, shade(body, 0.18)], [0.6, body], [1, shade(body, -0.25)]]));
  gloss(g, 3.2, 2.6, 2, 13, 0.45);
  // label window
  rr(g, 3.4, 5.5, W - 6.8, 9.5, 1.4);
  fs(g, "#0e1630", "rgba(255,255,255,0.35)", 0.6);
  digits(g, label, W / 2, 10.4, label.length > 3 ? 3.5 : 5, "#e8f6ff");
  if (kind === "trimmed") {
    // a cut mark: the trimmed reads lost their ends
    line(g, [[4.6, 17.2], [W - 4.6, 17.2]], "rgba(14,22,48,0.75)", 0.9);
    line(g, [[W - 7.4, 15.6], [W - 4.6, 18.8]], "#0e1630", 0.9);
  }
  // activity light
  ell(g, W / 2, 18.6, 1.3, 1.3);
  fs(g, "#eaffd0", "rgba(14,22,48,0.6)", 0.5);
}

export const CART_W = 34;
export const CART_H = 30;

/** Courier cart of the Flow Engine: a low robot platform with a cradle for one drive (frame 0–1: wheel/eye blink). */
export function drawCart(g: G, frame: number): void {
  const W = CART_W;
  shadow(g, W / 2, 26.5, 15, 4.5, 0.28);
  // wheels
  for (const x of [7, W - 7]) {
    ell(g, x, 25, 4.2, 3.2);
    fs(g, "#232b3f");
    ell(g, x + (frame ? 0.9 : -0.9), 25, 1.3, 1);
    fs(g, "#8a94ab", null);
  }
  // chassis
  rr(g, 3, 13.5, W - 6, 10.5, 3.5);
  fs(g, vgrad(g, 13.5, 24, [[0, "#3c4c7a"], [1, "#27325a"]]));
  rr(g, 5, 15, W - 10, 2, 1);
  fs(g, "rgba(255,255,255,0.14)", null);
  // green running light (the Conduit colour)
  rr(g, 6, 20.3, W - 12, 1.8, 0.9);
  fs(g, frame ? "#a6ffd0" : "#5df2a4", null);
  // face plate with an eye
  rr(g, W / 2 - 6.5, 6.5, 13, 8.5, 2.6);
  fs(g, vgrad(g, 6.5, 15, [[0, "#e9eef8"], [1, "#b9c3d6"]]));
  rr(g, W / 2 - 4.6, 8.3, 9.2, 4.6, 1.6);
  fs(g, "#0e1630", null);
  ell(g, W / 2, 10.6, frame ? 2.4 : 2, frame ? 0.5 : 1.5);
  fs(g, "#5df2a4", null);
  // antenna
  line(g, [[W / 2, 6.5], [W / 2, 2.6]], "#8a94ab", 0.9);
  ell(g, W / 2, 2.2, 1.2, 1.2);
  fs(g, "#5df2a4", "#1c2436", 0.5);
}

/** Sample tube colours (same as the bench view): untreated teal, dexamethasone orange. */
export const TUBE_UNTRT = "#4fd1a5";
export const TUBE_TRT = "#ff9f5a";
export const RACK_W = 34;
export const RACK_H = 22;

/** Four oversized sample tubes in a rack (each about a third of a trainee tall); `mask` bit i set = tube i is treated. */
export function drawTubeRack(g: G, mask: number): void {
  for (let i = 0; i < 4; i++) {
    const x = 2.5 + i * 7.6;
    const color = mask & (1 << i) ? TUBE_TRT : TUBE_UNTRT;
    // cap
    rr(g, x - 0.6, 0.8, 7.2, 3.4, 1.4);
    fs(g, shade(color, -0.25));
    // body: a conical 1.5 mL tube
    g.beginPath();
    g.moveTo(x, 4);
    g.lineTo(x + 6, 4);
    g.lineTo(x + 6, 12.5);
    g.lineTo(x + 3, 19.5);
    g.lineTo(x, 12.5);
    g.closePath();
    fs(g, "#f4f7ff");
    g.beginPath();
    g.moveTo(x + 0.5, 8);
    g.lineTo(x + 5.5, 8);
    g.lineTo(x + 5.5, 12.4);
    g.lineTo(x + 3, 18.4);
    g.lineTo(x + 0.5, 12.4);
    g.closePath();
    fs(g, color, null);
    gloss(g, x + 1, 5, 1, 5.5, 0.5);
  }
  // rack bar
  rr(g, 0.8, 11.2, RACK_W - 1.6, 3, 1.2);
  fs(g, "rgba(40,52,84,0.92)");
}

export const TABLE_W = 64;
export const TABLE_RISE = 30;
export const TABLE_H = TABLE_RISE + 32;

/**
 * A team's sample table in 3/4 view: a rack of eight oversized tubes, four
 * untreated and four treated (`tubes` = how many are still on it: 8, or 0 once
 * the team has taken them). `color` is the team colour (null = no team yet).
 */
export function drawTubeTable(g: G, color: string | null, tubes: number): void {
  const top = TABLE_RISE - 6;
  shadow(g, TABLE_W / 2, TABLE_H - 3, 30, 5, 0.25);
  // legs and front
  rr(g, 3, top + 8, TABLE_W - 6, 22, 2.5);
  fs(g, vgrad(g, top + 8, top + 30, [[0, "#c9d2e2"], [1, "#9aa5ba"]]));
  if (color) {
    rr(g, 3, top + 19, TABLE_W - 6, 5, 1.5);
    fs(g, color, "rgba(14,22,48,0.55)", 0.6);
  }
  // table top
  rr(g, 1, top, TABLE_W - 2, 11, 3);
  fs(g, vgrad(g, top, top + 11, [[0, "#f4f7fb"], [1, "#dfe6f1"]]));
  // rack
  rr(g, 6, top - 1, TABLE_W - 12, 5, 1.6);
  fs(g, "#33405f");
  for (let i = 0; i < 8; i++) {
    const x = 8.2 + i * 6.05;
    rr(g, x + 0.6, top, 4, 2.2, 1);
    fs(g, "#0e1630", null);
    if (i >= tubes) continue;
    const c = i < 4 ? TUBE_UNTRT : TUBE_TRT;
    rr(g, x - 0.4, top - 19, 6, 3, 1.2);
    fs(g, shade(c, -0.25));
    g.beginPath();
    g.moveTo(x, top - 16);
    g.lineTo(x + 5.2, top - 16);
    g.lineTo(x + 5.2, top - 7);
    g.lineTo(x + 2.6, top - 0.5);
    g.lineTo(x, top - 7);
    g.closePath();
    fs(g, "#f4f7ff");
    g.beginPath();
    g.moveTo(x + 0.5, top - 12);
    g.lineTo(x + 4.7, top - 12);
    g.lineTo(x + 4.7, top - 7.2);
    g.lineTo(x + 2.6, top - 1.6);
    g.lineTo(x + 0.5, top - 7.2);
    g.closePath();
    fs(g, c, null);
  }
}

export const KMER_W = 22;
export const KMER_H = 26;

/** K-mer, a team's hovering helper robot, in the team colour (frame 0–1: blink). */
export function drawKmer(g: G, color: string, frame: number): void {
  const W = KMER_W;
  shadow(g, W / 2, 24.5, 7, 2.2, 0.22);
  // antenna
  line(g, [[W / 2, 5], [W / 2, 1.8]], "#8a94ab", 0.9);
  ell(g, W / 2, 1.6, 1.3, 1.3);
  fs(g, frame ? "#ffffff" : color, "#1c2436", 0.5);
  // body
  rr(g, 3, 4.5, W - 6, 13.5, 5);
  fs(g, vgrad(g, 4.5, 18, [[0, shade(color, 0.3)], [1, shade(color, -0.12)]]));
  gloss(g, 5, 6, 1.6, 6, 0.45);
  // visor
  rr(g, 5.2, 7.2, W - 10.4, 6.4, 2.6);
  fs(g, "#0e1630", "rgba(255,255,255,0.3)", 0.5);
  for (const x of [W / 2 - 2.6, W / 2 + 2.6]) {
    ell(g, x, 10.4, 1.25, frame ? 0.35 : 1.25);
    fs(g, "#aef7ff", null);
  }
  // little arms and the hover jet
  rr(g, 1.2, 10, 2.4, 4.6, 1.2);
  fs(g, shade(color, -0.3));
  rr(g, W - 3.6, 10, 2.4, 4.6, 1.2);
  fs(g, shade(color, -0.3));
  rr(g, W / 2 - 3.2, 17.6, 6.4, 2.6, 1.2);
  fs(g, "#33405f");
  ell(g, W / 2, 21.2, frame ? 1.6 : 2.2, frame ? 1.1 : 1.5);
  fs(g, "rgba(174,247,255,0.75)", null);
}
