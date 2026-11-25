/**
 * Magic Microscope drawing kit: reusable SVG molecules (skill
 * `microscope-storyboard`). Everything is schematic, drawn in a 960 × 360
 * viewBox, with colours that stay the same across scenes:
 *  - bases A/C/G/T(U) in BASE,
 *  - library regions (P5, Read 1 site, insert, Read 2/index site, index, P7) in REGION,
 * and text labels next to every colour (colour is never the only signal).
 */
import type { ReactElement, ReactNode, SVGProps } from "react";

export const VW = 960;
export const VH = 360;

export const BASE: Record<string, string> = { A: "#7bd389", C: "#6ec6ff", G: "#f7c948", T: "#ff7a7a", U: "#ffa860" };

/** Library regions, in the order they appear on a finished library molecule (F-LIB-015). */
export const REGION = {
  p5: "#ff9f43",
  rd1: "#ffd84d",
  insert: "#5fd38d",
  rd2: "#c39bff",
  index: "#ff6fb1",
  p7: "#4fb3ff",
} as const;
export type Region = keyof typeof REGION;
export const REGION_ORDER: Region[] = ["p5", "rd1", "insert", "rd2", "index", "p7"];

/**
 * Colours of the three example genes by role, in the order of DATASET_INTRO.genes: up, unchanged, down.
 * Red, grey and blue, as on the volcano plot the students draw later (Charts.tsx); never the teal and
 * orange that mean "sensitive" and "resistant" everywhere in the game.
 */
export const GENE_ROLE = ["#ff7b72", "#c2c9dc", "#62a8ff"] as const;

export const INK = "#0b1020";
export const RNA_BACKBONE = "#e9f6ef";
export const DNA_BACKBONE = "#dfe8ff";
export const RRNA = "#a7adb8";

/** Deterministic pseudo-random numbers (no Math.random in drawings). */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function seq(n: number, seed: number, rna = false): string {
  const r = rng(seed);
  const letters = rna ? "ACGU" : "ACGT";
  let out = "";
  for (let i = 0; i < n; i++) out += letters[Math.floor(r() * 4)]!;
  return out;
}

export function complement(b: string): string {
  return ({ A: "T", T: "A", U: "A", C: "G", G: "C" } as Record<string, string>)[b] ?? "N";
}

export function shade(hex: string, amt: number): string {
  const h = hex.replace("#", "");
  const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return "#" + n.map((v) => f(v).toString(16).padStart(2, "0")).join("");
}

type Pt = [number, number];

/** Smooth path through points (Catmull–Rom → cubic Bézier). */
export function smooth(pts: Pt[], closed = false): string {
  if (pts.length < 2) return "";
  const p = closed ? [pts[pts.length - 1]!, ...pts, pts[0]!, pts[1]!] : [pts[0]!, ...pts, pts[pts.length - 1]!];
  let d = `M${pts[0]![0].toFixed(1)},${pts[0]![1].toFixed(1)}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1]!, p[i]!, p[i + 1]!, p[i + 2]!];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return closed ? d + "Z" : d;
}

/** Points with tangents at equal arc length along a polyline. */
export function resample(pts: Pt[], spacing: number): Array<{ x: number; y: number; tx: number; ty: number }> {
  const out: Array<{ x: number; y: number; tx: number; ty: number }> = [];
  let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len === 0) continue;
    const tx = (x1 - x0) / len;
    const ty = (y1 - y0) / len;
    let d = carry;
    while (d <= len) {
      out.push({ x: x0 + tx * d, y: y0 + ty * d, tx, ty });
      d += spacing;
    }
    carry = d - len;
  }
  return out;
}

/** A gentle wave from (x, y) of the given length, as dense points. */
export function wavePts(x: number, y: number, len: number, amp = 6, period = 60, phase = 0, vertical = false): Pt[] {
  const pts: Pt[] = [];
  for (let d = 0; d <= len; d += 3) {
    const w = amp * Math.sin((d / period) * Math.PI * 2 + phase);
    pts.push(vertical ? [x + w, y + d] : [x + d, y + w]);
  }
  return pts;
}

// ------------------------------------------------------------------ defs

export function Defs(): ReactElement {
  return (
    <defs>
      <radialGradient id="mk-bead" cx="35%" cy="30%" r="75%">
        <stop offset="0" stopColor="#d9b28a" />
        <stop offset="0.45" stopColor="#9a6b45" />
        <stop offset="1" stopColor="#4a2f1c" />
      </radialGradient>
      <radialGradient id="mk-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mk-cell" cx="45%" cy="40%" r="70%">
        <stop offset="0" stopColor="#1f4a6e" stopOpacity="0.9" />
        <stop offset="1" stopColor="#123049" stopOpacity="0.85" />
      </radialGradient>
      <radialGradient id="mk-nucleus" cx="40%" cy="35%" r="70%">
        <stop offset="0" stopColor="#3b3a8f" />
        <stop offset="1" stopColor="#24235e" />
      </radialGradient>
      <linearGradient id="mk-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9fd8ff" stopOpacity="0.45" />
        <stop offset="1" stopColor="#2a4b7a" stopOpacity="0.85" />
      </linearGradient>
      <linearGradient id="mk-heat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff9f43" stopOpacity="0" />
        <stop offset="1" stopColor="#ff6b3d" stopOpacity="0.55" />
      </linearGradient>
      <filter id="mk-soft" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
      <filter id="mk-shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#000" floodOpacity="0.45" />
      </filter>
    </defs>
  );
}

// ------------------------------------------------------------------ text

/**
 * Text in a scene must be readable on a 1280 × 720 laptop and on the class
 * projector: every label is drawn a little larger than the size its scene
 * asks for, and never below 13 units (about 14 px on the laptop).
 */
export function textSize(size: number): number {
  return Math.max(13, Math.round(size * 1.15 * 10) / 10);
}

export function Label({ x, y, children, size = 13, color = "#e8ecff", anchor = "middle", weight = 600, className, opacity }: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  className?: string;
  opacity?: number;
}): ReactElement {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      fontSize={textSize(size)}
      fontWeight={weight}
      fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
      textAnchor={anchor}
      stroke={INK}
      strokeWidth={3.4}
      paintOrder="stroke"
      strokeLinejoin="round"
      className={className}
      opacity={opacity}
    >
      {children}
    </text>
  );
}

/** Rounded pill with text, e.g. a region name. */
/** Width of a Tag's pill for a text (stage units). */
export const tagWidth = (text: string, asked = 12): number => Math.max(28, text.length * textSize(asked) * 0.56 + 14);

export function Tag({ x, y, text, color, className, opacity, size: asked = 12 }: { x: number; y: number; text: string; color: string; className?: string; opacity?: number; size?: number }): ReactElement {
  const size = textSize(asked);
  const w = tagWidth(text, asked);
  return (
    <g className={className} opacity={opacity}>
      <rect x={x - w / 2} y={y - size - 2} width={w} height={size + 8} rx={(size + 8) / 2} fill={INK} fillOpacity={0.82} stroke={color} strokeWidth={1.6} />
      <text x={x} y={y + 1} fill="#f2f5ff" fontSize={size} fontWeight={700} fontFamily="system-ui, sans-serif" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

// ------------------------------------------------------------------ strands

/**
 * A single nucleic-acid strand drawn as a backbone with base "pegs".
 * `pts` is the backbone (dense points); pegs point to the side `side` (±1).
 */
export function Strand({ pts, bases, backbone = RNA_BACKBONE, side = 1, spacing = 9, peg = 8, width = 3.6, className, pegColor, cap, tailFrom }: {
  pts: Pt[];
  bases: string;
  backbone?: string;
  side?: 1 | -1;
  spacing?: number;
  peg?: number;
  width?: number;
  className?: string;
  /** Force one colour for all pegs (e.g. a region colour). */
  pegColor?: string;
  /** Draw a 5′ cap at the start (mRNA). */
  cap?: boolean;
  /** Index from which the pegs belong to the poly(A) tail (drawn as A). */
  tailFrom?: number;
}): ReactElement {
  const at = resample(pts, spacing);
  return (
    <g className={className}>
      <path d={smooth(pts)} fill="none" stroke={INK} strokeWidth={width + 2.6} strokeLinecap="round" />
      {at.map((p, i) => {
        const b = tailFrom !== undefined && i >= tailFrom ? "A" : bases[i % bases.length]!;
        const nx = -p.ty * side;
        const ny = p.tx * side;
        return (
          <line
            key={i}
            x1={p.x + nx * 2}
            y1={p.y + ny * 2}
            x2={p.x + nx * peg}
            y2={p.y + ny * peg}
            stroke={pegColor ?? BASE[b] ?? "#ccc"}
            strokeWidth={3.4}
            strokeLinecap="round"
          />
        );
      })}
      <path d={smooth(pts)} fill="none" stroke={backbone} strokeWidth={width} strokeLinecap="round" />
      {cap && <circle cx={pts[0]![0]} cy={pts[0]![1]} r={5.2} fill="#e05aa0" stroke={INK} strokeWidth={1.6} />}
    </g>
  );
}

export interface Segment {
  len: number;
  color: string;
  key?: string;
}

/**
 * A straight double-stranded molecule (ladder) with coloured regions.
 * Top strand at y − gap/2, bottom strand at y + gap/2, base pairs as rungs.
 */
export function Duplex({ x, y, segments, gap = 16, rungs = true, className, strandClass, seed = 7, rungMode = "bases" }: {
  x: number;
  y: number;
  segments: Segment[];
  gap?: number;
  rungs?: boolean;
  className?: string;
  /** Prefix for per-strand classes: `${strandClass}-top` / `${strandClass}-bot` (to animate them apart). */
  strandClass?: string;
  seed?: number;
  rungMode?: "bases" | "region";
}): ReactElement {
  const total = segments.reduce((n, s) => n + s.len, 0);
  const s = seq(Math.ceil(total / 7) + 2, seed);
  const top = y - gap / 2;
  const bot = y + gap / 2;
  let cx = x;
  const segEls: ReactElement[] = [];
  const rungEls: ReactElement[] = [];
  let k = 0;
  segments.forEach((sg, si) => {
    const x0 = cx;
    const x1 = cx + sg.len;
    if (rungs)
      for (let rx = x0 + 3.5; rx < x1 - 1; rx += 7, k++) {
        const b = s[k % s.length]!;
        const c1 = rungMode === "bases" ? BASE[b]! : shade(sg.color, 0.35);
        const c2 = rungMode === "bases" ? BASE[complement(b)]! : shade(sg.color, 0.15);
        rungEls.push(
          <g key={`r${si}-${rx}`} className="rung">
            <line x1={rx} y1={top + 2} x2={rx} y2={y} stroke={c1} strokeWidth={2.8} strokeLinecap="round" />
            <line x1={rx} y1={y} x2={rx} y2={bot - 2} stroke={c2} strokeWidth={2.8} strokeLinecap="round" />
          </g>,
        );
      }
    segEls.push(
      <g key={`s${si}`}>
        <line x1={x0} y1={top} x2={x1} y2={top} stroke={sg.color} strokeWidth={5.5} strokeLinecap={si === 0 ? "round" : "butt"} className={strandClass ? `${strandClass}-top-seg` : undefined} />
        <line x1={x0} y1={bot} x2={x1} y2={bot} stroke={shade(sg.color, -0.25)} strokeWidth={5.5} strokeLinecap={si === segments.length - 1 ? "round" : "butt"} className={strandClass ? `${strandClass}-bot-seg` : undefined} />
      </g>,
    );
    cx = x1;
  });
  return (
    <g className={className}>
      <g className="rungs">{rungEls}</g>
      {segEls}
    </g>
  );
}

/** One straight strand with coloured regions (for denatured / single-stranded library DNA). */
export function SingleBar({ x, y, segments, className, width = 5.5, flip = false, vertical = false }: {
  x: number;
  y: number;
  segments: Segment[];
  className?: string;
  width?: number;
  flip?: boolean;
  vertical?: boolean;
}): ReactElement {
  let p = 0;
  const segs = flip ? [...segments].reverse() : segments;
  const total = segs.reduce((n, sg) => n + sg.len, 0);
  const first = segs[0];
  const last = segs[segs.length - 1];
  // Regions meet with straight edges (a rounded cap in the middle of a strand looked like a break: instructor's note,
  // 2026-11-23). Only the two ends of the strand are rounded, with a dot of the end region's colour; a thin dark
  // outline under the whole strand holds its regions together as one molecule.
  return (
    <g className={className}>
      {vertical ? (
        <line x1={x} y1={y} x2={x} y2={y + total} stroke={INK} strokeWidth={width + 2.4} strokeLinecap="round" opacity={0.75} />
      ) : (
        <line x1={x} y1={y} x2={x + total} y2={y} stroke={INK} strokeWidth={width + 2.4} strokeLinecap="round" opacity={0.75} />
      )}
      {first && <circle cx={x} cy={y} r={width / 2} fill={first.color} />}
      {last && <circle cx={vertical ? x : x + total} cy={vertical ? y + total : y} r={width / 2} fill={last.color} />}
      {segs.map((sg, i) => {
        const a = p;
        p += sg.len;
        return vertical ? (
          <line key={i} x1={x} y1={y + a} x2={x} y2={y + p} stroke={sg.color} strokeWidth={width} strokeLinecap="butt" />
        ) : (
          <line key={i} x1={x + a} y1={y} x2={x + p} y2={y} stroke={sg.color} strokeWidth={width} strokeLinecap="butt" />
        );
      })}
    </g>
  );
}

/** A double helix (2D projection): two sine backbones that cross, base pairs between them. */
export function Helix({ x, y, len, color = DNA_BACKBONE, amp = 10, period = 52, seed = 3, className, back }: {
  x: number;
  y: number;
  len: number;
  color?: string;
  amp?: number;
  period?: number;
  seed?: number;
  className?: string;
  back?: string;
}): ReactElement {
  const a: Pt[] = [];
  const b: Pt[] = [];
  for (let d = 0; d <= len; d += 2) {
    const s = Math.sin((d / period) * Math.PI * 2);
    a.push([x + d, y + amp * s]);
    b.push([x + d, y - amp * s]);
  }
  const s = seq(Math.ceil(len / 6) + 1, seed);
  const rungs: ReactElement[] = [];
  for (let d = 4, k = 0; d < len - 2; d += 6.5, k++) {
    const sn = Math.sin((d / period) * Math.PI * 2);
    const ya = y + amp * sn;
    const yb = y - amp * sn;
    if (Math.abs(ya - yb) < 3) continue;
    const base = s[k % s.length]!;
    rungs.push(
      <g key={d}>
        <line x1={x + d} y1={ya} x2={x + d} y2={(ya + yb) / 2} stroke={BASE[base]} strokeWidth={2.4} strokeLinecap="round" />
        <line x1={x + d} y1={(ya + yb) / 2} x2={x + d} y2={yb} stroke={BASE[complement(base)]} strokeWidth={2.4} strokeLinecap="round" />
      </g>,
    );
  }
  return (
    <g className={className}>
      <path d={smooth(b)} fill="none" stroke={INK} strokeWidth={6.4} strokeLinecap="round" />
      <path d={smooth(b)} fill="none" stroke={back ?? shade(color, -0.35)} strokeWidth={3.8} strokeLinecap="round" />
      {rungs}
      <path d={smooth(a)} fill="none" stroke={INK} strokeWidth={6.4} strokeLinecap="round" />
      <path d={smooth(a)} fill="none" stroke={color} strokeWidth={3.8} strokeLinecap="round" />
    </g>
  );
}

// ------------------------------------------------------------------ objects

const DISH_CELL_OUTLINE = "M-14,0 Q0,-6.5 14,0 Q0,6.5 -14,0 Z";

/** A tapered cell with an oval nucleus, viewed from above in a culture dish. */
export function DishCell({ x, y, angle, scale = 1, highlight }: {
  x: number;
  y: number;
  angle: number;
  scale?: number;
  highlight?: { color: string; className: string };
}): ReactElement {
  return (
    <g className="dish-cell" transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <path d={DISH_CELL_OUTLINE} fill="#1f4a6e" stroke="#86c5ea" strokeWidth={1} />
      <ellipse cx={0} cy={0} rx={3.4} ry={2.3} fill="#6a66d6" />
      {highlight && <path d={DISH_CELL_OUTLINE} fill="none" stroke={highlight.color} strokeWidth={2.2} opacity={0} className={highlight.className} />}
    </g>
  );
}

export function Bead({ cx, cy, r, oligos, className }: { cx: number; cy: number; r: number; oligos: Array<{ angle: number; len: number; className?: string }>; className?: string }): ReactElement {
  return (
    <g className={className}>
      {oligos.map((o, i) => {
        const a = (o.angle * Math.PI) / 180;
        const x0 = cx + Math.cos(a) * r;
        const y0 = cy + Math.sin(a) * r;
        const pts: Pt[] = [];
        for (let d = 0; d <= o.len; d += 2) pts.push([x0 + Math.cos(a) * d, y0 + Math.sin(a) * d]);
        return <Strand key={i} pts={pts} bases="T" backbone={DNA_BACKBONE} side={1} spacing={8} peg={7} className={o.className} />;
      })}
      <circle cx={cx} cy={cy} r={r} fill="url(#mk-bead)" stroke="#2a1a0e" strokeWidth={2} filter="url(#mk-shadow)" />
      <ellipse cx={cx - r * 0.35} cy={cy - r * 0.4} rx={r * 0.32} ry={r * 0.18} fill="#ffffff" opacity={0.35} transform={`rotate(-25 ${cx - r * 0.35} ${cy - r * 0.4})`} />
    </g>
  );
}

/** A soft protein blob (enzyme) with a name. */
export function Enzyme({ x, y, r = 24, color, label, className, seed = 1, opacity }: { x: number; y: number; r?: number; color: string; label?: string; className?: string; seed?: number; opacity?: number }): ReactElement {
  const rr = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const k = 0.82 + rr() * 0.3;
    pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.85]);
  }
  return (
    <g className={className} opacity={opacity}>
      <path d={smooth(pts, true)} fill={color} fillOpacity={0.92} stroke={shade(color, -0.45)} strokeWidth={2} filter="url(#mk-shadow)" />
      <ellipse cx={x - r * 0.3} cy={y - r * 0.32} rx={r * 0.35} ry={r * 0.2} fill="#fff" opacity={0.3} />
      {label && (
        <Label x={x} y={y + r + 15} size={12}>
          {label}
        </Label>
      )}
    </g>
  );
}

/** Steroid skeleton (dexamethasone): three hexagons and a pentagon. */
/** A small-molecule drug (HXS-6014): two fused rings and a side chain, drawn in amber. Schematic, not its structure. */
export function DrugMol({ x, y, s = 1, className }: { x: number; y: number; s?: number; className?: string }): ReactElement {
  const ring = (cx: number, cy: number, r: number, n: number, turn: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((Math.PI * 2) / n) * i + turn;
      return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
    }).join(" ");
  return (
    <g className={className} transform={`translate(${x} ${y}) scale(${s})`}>
      <polygon points={ring(-4.5, 0, 5.2, 6, Math.PI / 6)} fill="#ffd166" fillOpacity={0.3} stroke="#ffd166" strokeWidth={1.6} />
      <polygon points={ring(4.4, 0, 4.4, 5, Math.PI)} fill="#ffd166" fillOpacity={0.3} stroke="#ffd166" strokeWidth={1.6} />
      <path d="M8.6,0 L13.5,-3.2 L17.8,-0.6" fill="none" stroke="#ffd166" strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={17.8} cy={-0.6} r={1.6} fill="#ffd166" />
    </g>
  );
}

export function Steroid({ x, y, s = 1, className }: { x: number; y: number; s?: number; className?: string }): ReactElement {
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
    }).join(" ");
  const pent = (cx: number, cy: number, r: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = ((Math.PI * 2) / 5) * i - Math.PI / 2 + 0.3;
      return `${cx + Math.cos(a) * r},${cy + Math.sin(a) * r}`;
    }).join(" ");
  const r = 5.2;
  return (
    <g className={className} transform={`translate(${x} ${y}) scale(${s})`}>
      <g fill="#fff1c9" fillOpacity={0.25} stroke="#ffd166" strokeWidth={1.6} strokeLinejoin="round">
        <polygon points={hex(-9, 3, r)} />
        <polygon points={hex(0, -2.2, r)} />
        <polygon points={hex(9, 3, r)} />
        <polygon points={pent(17.6, -1.5, 4.6)} />
      </g>
    </g>
  );
}

/** Eppendorf-style tube. */
export function Tube({ x, y, fill = "#5fd38d", label, className }: { x: number; y: number; fill?: string; label?: string; className?: string }): ReactElement {
  return (
    <g className={className}>
      <path d={`M${x - 14},${y} L${x + 14},${y} L${x + 12},${y + 38} Q${x},${y + 60} ${x - 12},${y + 38} Z`} fill="#dfe9f5" fillOpacity={0.25} stroke="#dfe9f5" strokeWidth={2} />
      <path d={`M${x - 12.5},${y + 22} L${x + 12.5},${y + 22} L${x + 11.6},${y + 38} Q${x},${y + 58} ${x - 11.6},${y + 38} Z`} fill={fill} fillOpacity={0.55} />
      <rect x={x - 17} y={y - 7} width={34} height={8} rx={3} fill="#dfe9f5" />
      {label && (
        <Label x={x} y={y + 76} size={11}>
          {label}
        </Label>
      )}
    </g>
  );
}

/** A FASTQ-style file icon. */
export function FileIcon({ x, y, name, color = "#6ec6ff", className }: { x: number; y: number; name: string; color?: string; className?: string }): ReactElement {
  return (
    <g className={className}>
      <path d={`M${x},${y} h30 l10,10 v40 h-40 Z`} fill="#16213c" stroke={color} strokeWidth={2} />
      <path d={`M${x + 30},${y} v10 h10`} fill="none" stroke={color} strokeWidth={2} />
      {[16, 24, 32, 40].map((dy, i) => (
        <line key={dy} x1={x + 6} y1={y + dy} x2={x + (i % 2 ? 26 : 32)} y2={y + dy} stroke={i % 2 ? "#9aa6d6" : color} strokeWidth={2} />
      ))}
      <Label x={x + 20} y={y + 66} size={10.5}>
        {name}
      </Label>
    </g>
  );
}

/** A coloured letter box (base call). */
export function BaseBox({ x, y, b, className, opacity }: { x: number; y: number; b: string; className?: string; opacity?: number }): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      <rect x={x - 10} y={y - 15} width={20} height={22} rx={4} fill={BASE[b] ?? "#888"} fillOpacity={0.22} stroke={BASE[b] ?? "#888"} strokeWidth={1.6} />
      <text x={x} y={y + 2} fill={BASE[b] ?? "#eee"} fontSize={15} fontWeight={800} fontFamily="ui-monospace, Menlo, Consolas, monospace" textAnchor="middle">
        {b}
      </text>
    </g>
  );
}

export function Glow({ cx, cy, r, color, className, opacity = 0 }: { cx: number; cy: number; r: number; color: string; className?: string; opacity?: number }): ReactElement {
  return <circle cx={cx} cy={cy} r={r} fill={color} filter="url(#mk-soft)" className={className} opacity={opacity} />;
}

export function Arrow({ x1, y1, x2, y2, color = "#9aa6d6", className, width = 2.4, opacity }: { x1: number; y1: number; x2: number; y2: number; color?: string; className?: string; width?: number; opacity?: number }): ReactElement {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 9;
  const p1 = `${x2 - Math.cos(a - 0.45) * h},${y2 - Math.sin(a - 0.45) * h}`;
  const p2 = `${x2 - Math.cos(a + 0.45) * h},${y2 - Math.sin(a + 0.45) * h}`;
  return (
    <g className={className} opacity={opacity}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${p1} ${p2}`} fill={color} />
    </g>
  );
}

/** Thermometer badge with a temperature. */
export function Thermo({ x, y, text, className, opacity }: { x: number; y: number; text: string; className?: string; opacity?: number }): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      <rect x={x - 5} y={y - 26} width={10} height={30} rx={5} fill="#16213c" stroke="#e8ecff" strokeWidth={1.6} />
      <circle cx={x} cy={y + 8} r={8} fill="#ff6b3d" stroke="#e8ecff" strokeWidth={1.6} />
      <rect x={x - 2} y={y - 18} width={4} height={24} rx={2} fill="#ff6b3d" />
      <Label x={x + 14} y={y + 4} anchor="start" size={14}>
        {text}
      </Label>
    </g>
  );
}

/** Thin wrapper to keep scene SVG tidy. */
export function G(props: SVGProps<SVGGElement> & { children?: ReactNode }): ReactElement {
  return <g {...props} />;
}
