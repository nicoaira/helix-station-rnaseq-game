/**
 * Library-prep scenes, in the order of the airway kit (TruSeq RNA v2,
 * F-LIB-014): poly(A) capture → fragmentation + cDNA → adapter ligation.
 * Adapter regions keep the same colours here, in PCR and in sequencing (F-LIB-015).
 */
import type { ReactElement } from "react";
import { BASE, complement, Defs, tagWidth, DNA_BACKBONE, RNA_BACKBONE, Duplex, Enzyme, Glow, Helix, INK, Label, REGION, type Region, RRNA, rng, seq, shade, smooth, Strand, Tag, Thermo, wavePts } from "./kit";
import type { L, SceneDef } from "./types";

type Pt = [number, number];

// ------------------------------------------------------------------ helpers

/** Ribosomal RNA: a grey strand folded into stem-loops (no poly(A) tail). */
function RRna({ x, y, k = 3, seed = 1, className }: { x: number; y: number; k?: number; seed?: number; className?: string }): ReactElement {
  const r = rng(seed);
  const pts: Pt[] = [[x - 18, y + 8]];
  const rungs: ReactElement[] = [];
  for (let i = 0; i < k; i++) {
    const sx = x + i * 30;
    const h = 26 + r() * 16;
    pts.push([sx, y], [sx, y - h], [sx + 5, y - h - 7], [sx + 10, y - h], [sx + 10, y], [sx + 20, y + 4]);
    for (let d = 6; d < h - 4; d += 7) rungs.push(<line key={`${i}-${d}`} x1={sx + 1.5} y1={y - d} x2={sx + 8.5} y2={y - d} stroke={shade(RRNA, 0.35)} strokeWidth={2.6} strokeLinecap="round" />);
  }
  pts.push([x + k * 30 + 8, y + 10]);
  return (
    <g className={className}>
      <path d={smooth(pts)} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      {rungs}
      <path d={smooth(pts)} fill="none" stroke={RRNA} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A straight strand from a list of bases, pegs to one side; used for growing copies. */
function StraightStrand({ x0, x1, y, bases, side, backbone, className, spacing = 10 }: { x0: number; x1: number; y: number; bases: string; side: 1 | -1; backbone: string; className?: string; spacing?: number }): ReactElement {
  const pts: Pt[] = [];
  const dir = x1 >= x0 ? 1 : -1;
  for (let x = x0; dir > 0 ? x <= x1 : x >= x1; x += 2 * dir) pts.push([x, y]);
  return <Strand pts={pts} bases={bases} side={side} backbone={backbone} spacing={spacing} peg={8} className={className} />;
}

// ------------------------------------------------------------------ poly(A) capture

const BEAD = { cx: 480, cy: 288, r: 70 };
/**
 * The poly(A) tail and the oligo-dT are written in letters (A, T), not drawn as coloured pegs (instructor's note,
 * 2026-11-24: "put the As, and put the Ts in the beads"). Letters are 13 units high, so the rows are 13 apart:
 * `pairs` rows, the first one `start` below the oligo's free tip. `gap` is the distance between the two backbones
 * when a tail is docked, `letter` the distance of a letter's centre from its backbone.
 */
const CAPTURE = { body: 84, tail: 66, oligo: 72, spacing: 13, start: 8, pairs: 5, gap: 36, letter: 9 };
const OLIGO_X = [422, 480, 538];
const surfaceY = (x: number) => BEAD.cy - Math.sqrt(BEAD.r ** 2 - (x - BEAD.cx) ** 2);
/**
 * The free tips of the three catching oligos are level (the outer two are longer): a docked tail hangs beside its
 * oligo, towards the middle of the bead, and must end above the bead's surface there.
 */
const oligoTipY = (_x: number) => BEAD.cy - BEAD.r - CAPTURE.oligo;
/** Where the letters sit along a tail or an oligo, measured from the oligo's free tip (= the start of a docked tail). */
const ROWS = Array.from({ length: CAPTURE.pairs }, (_, i) => CAPTURE.start + i * CAPTURE.spacing);
/** The bead's other oligo-dT strands, which catch nothing in the drawing: angles (degrees) kept clear of the three that do. */
const SPARE_OLIGOS = [-170, 170, 150, -10, 10, 30];

/** One base written as its letter, in the base's colour. */
function BaseLetter({ x, y, b }: { x: number; y: number; b: string }): ReactElement {
  return (
    <text x={x} y={y + 4.7} fontSize={13} fontWeight={800} fontFamily="ui-monospace, Menlo, Consolas, monospace" textAnchor="middle" fill={BASE[b] ?? "#ccc"} stroke={INK} strokeWidth={2.6} paintOrder="stroke">
      {b}
    </text>
  );
}

/** A straight stretch of one base, its letters beside the backbone: the poly(A) tail, and the oligo-dT of the bead. */
function CaptureStrand({ from, to, b, side, backbone, rows, className }: { from: Pt; to: Pt; b: string; side: 1 | -1; backbone: string; rows: number[]; className?: string }): ReactElement {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const tx = (to[0] - from[0]) / len;
  const ty = (to[1] - from[1]) / len;
  const nx = -ty * side;
  const ny = tx * side;
  return (
    <g className={className}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={INK} strokeWidth={6.2} strokeLinecap="round" />
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={backbone} strokeWidth={3.6} strokeLinecap="round" />
      {rows
        .filter((d) => d <= len)
        .map((d) => (
          <BaseLetter key={d} x={from[0] + tx * d + nx * CAPTURE.letter} y={from[1] + ty * d + ny * CAPTURE.letter} b={b} />
        ))}
    </g>
  );
}

/** Vertical mRNA: 5′ cap at the top, coding body, then a straight poly(A) tail: one molecule, one backbone. */
function VerticalMrna({ seed }: { seed: number }): ReactElement {
  // the wave of the body dies out over its last third, so the backbone runs straight into the tail (it used to end
  // beside the tail, which then looked like a separate strand facing the other way)
  const body: Pt[] = wavePts(0, 0, CAPTURE.body, 7, 70, seed, true).map(([x, y]) => [x * Math.min(1, (CAPTURE.body - y) / 36), y]);
  const join: Pt[] = [...body.slice(-4), [0, CAPTURE.body + 6]];
  return (
    <g>
      <CaptureStrand className="polya-tail" from={[0, CAPTURE.body]} to={[0, CAPTURE.body + CAPTURE.tail]} b="A" side={-1} backbone={RNA_BACKBONE} rows={ROWS} />
      <Strand pts={body} bases={seq(20, seed * 5, true)} side={-1} spacing={9} peg={7} cap />
      {/* the backbone drawn once more across the join, over the two outlines */}
      <path className="polya-join" d={join.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y}`).join(" ")} fill="none" stroke={RNA_BACKBONE} strokeWidth={3.6} />
    </g>
  );
}

/** How far the magnet pulls the bead (and the mRNAs on it): up to the wall of the tube. */
const PULL = 196; // the bead's outermost oligo ends just short of the wall
const WALL_X = 790;
/** Three cells of the sample; lysis bursts them and their RNA spills out. */
const CELLS: Pt[] = [
  [205, 185],
  [480, 150],
  [755, 185],
];
/** Ribosomal RNAs afloat after lysis: x, y, stem-loops, seed, the cell each came from, and whether it must make room for the bead later. */
const RRNAS: Array<{ x: number; y: number; k: number; seed: number; cell: number; right?: boolean }> = [
  { x: 150, y: 250, k: 3, seed: 1, cell: 0 },
  { x: 270, y: 120, k: 2, seed: 2, cell: 0 },
  { x: 700, y: 250, k: 3, seed: 3, cell: 2, right: true },
  { x: 690, y: 118, k: 2, seed: 4, cell: 2, right: true },
];
const MRNA_STARTS: Array<{ at: Pt; cell: number }> = [
  { at: [108, 40], cell: 0 },
  { at: [610, 20], cell: 1 },
  { at: [820, 60], cell: 2 },
];

/** A cell before lysis: membrane, nucleus and a few RNAs inside; `frag` pieces fly apart when it bursts. */
function Cell({ cx, cy, label }: { cx: number; cy: number; label?: string }): ReactElement {
  const rx = 92;
  const ry = 74;
  const frags = [20, 80, 140, 200, 260, 320].map((a) => {
    const a0 = (a * Math.PI) / 180;
    const a1 = ((a + 34) * Math.PI) / 180;
    const p = (t: number): Pt => [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
    const [x0, y0] = p(a0);
    const [x1, y1] = p(a1);
    const mid = (a0 + a1) / 2;
    return { d: `M${x0.toFixed(1)},${y0.toFixed(1)} A${rx},${ry} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`, dx: Math.cos(mid) * 60, dy: Math.sin(mid) * 48 };
  });
  return (
    <g>
      <g className="cell">
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#ffd9a8" fillOpacity={0.5} stroke="#e0a063" strokeWidth={4} />
        <ellipse cx={cx - 18} cy={cy + 6} rx={34} ry={28} fill="#b79be8" fillOpacity={0.55} stroke="#6f55b0" strokeWidth={2.5} />
        {/* RNA inside the cell, drawn small: it is set free by the lysis */}
        {[
          [38, -30],
          [44, 22],
          [-52, -34],
        ].map(([dx, dy], k) => (
          <path key={k} d={`M${cx + dx! - 16},${cy + dy!} q8,-10 16,0 t16,0`} fill="none" stroke={k === 2 ? BASE.A! : RRNA} strokeWidth={3} strokeLinecap="round" />
        ))}
        {label && (
          <Label x={cx} y={cy + ry + 18} size={12}>
            {label}
          </Label>
        )}
      </g>
      {frags.map((f, k) => (
        <path key={k} className="frag" d={f.d} fill="none" stroke="#c98a4b" strokeWidth={4} strokeLinecap="round" opacity={0} data-dx={f.dx} data-dy={f.dy} />
      ))}
    </g>
  );
}

export const polya: SceneDef = {
  legend: (L) => [
    { color: BASE.A!, label: L("tail", "poly(A) tail (A)") },
    { color: BASE.T!, label: L("oligo", "oligo-dT on the bead (T)") },
    { color: RRNA, label: L("rrna", "ribosomal RNA (no tail)") },
  ],
  render: (L) => {
    return (
      <>
        <Defs />
        <rect className="heat" x={0} y={200} width={960} height={160} fill="url(#mk-heat)" opacity={0} />
        <rect className="lysis" x={0} y={0} width={960} height={360} fill="#9fd8ff" opacity={0} />
        <g className="wash" opacity={0}>
          {[70, 140, 210, 290].map((y, i) => (
            <line key={i} x1={-40} y1={y} x2={160} y2={y} stroke="#9fd8ff" strokeOpacity={0.35} strokeWidth={6} strokeLinecap="round" className="streak" />
          ))}
        </g>
        {/* the wall of the tube and the magnet outside it: shown when the magnet is switched on */}
        <g className="wall" opacity={0}>
          <rect x={WALL_X} y={-10} width={9} height={380} fill="#dfe8ff" fillOpacity={0.55} stroke={INK} strokeWidth={1.5} />
          <Label x={WALL_X + 60} y={24} size={11}>
            {L("wall", "wall of the tube")}
          </Label>
        </g>
        <g className="magnet" opacity={0}>
          <rect x={WALL_X + 14} y={214} width={84} height={64} rx={4} fill="#e05a5a" stroke={INK} strokeWidth={2} />
          <rect x={WALL_X + 14} y={278} width={84} height={64} rx={4} fill="#c3ccd7" stroke={INK} strokeWidth={2} />
          <Label x={WALL_X + 56} y={252} size={13}>
            N
          </Label>
          <Label x={WALL_X + 56} y={316} size={13}>
            S
          </Label>
          <Label x={WALL_X + 56} y={200} size={11}>
            {L("magnet", "magnet")}
          </Label>
        </g>
        {RRNAS.map((r, i) => (
          <g key={i} className={`rrna ${r.right ? "rrna-right" : ""}`} data-dx={CELLS[r.cell]![0] - r.x - r.k * 15} data-dy={CELLS[r.cell]![1] - r.y + 14}>
            <RRna x={r.x} y={r.y} k={r.k} seed={r.seed} />
          </g>
        ))}
        <g className="bead">
          {SPARE_OLIGOS.map((a) => {
            const ar = (a * Math.PI) / 180;
            const from: Pt = [BEAD.cx + Math.cos(ar) * BEAD.r, BEAD.cy + Math.sin(ar) * BEAD.r];
            const to: Pt = [from[0] + Math.cos(ar) * 40, from[1] + Math.sin(ar) * 40];
            return <CaptureStrand key={a} from={from} to={to} b="T" side={1} backbone={DNA_BACKBONE} rows={[9, 22, 35]} />;
          })}
          {/* The letters are counted from the free tip, so the As and the Ts stand on the same rows when a tail is docked. */}
          {OLIGO_X.map((x) => (
            <CaptureStrand key={x} className="polya-oligo" from={[x, oligoTipY(x)]} to={[x, surfaceY(x)]} b="T" side={1} backbone={DNA_BACKBONE} rows={ROWS} />
          ))}
          <circle cx={BEAD.cx} cy={BEAD.cy} r={BEAD.r} fill="url(#mk-bead)" stroke="#2a1a0e" strokeWidth={2} filter="url(#mk-shadow)" />
          <ellipse cx={BEAD.cx - 18} cy={BEAD.cy - 22} rx={16} ry={9} fill="#fff" opacity={0.3} />
          <Label x={BEAD.cx} y={BEAD.cy + 8} size={12}>
            {L("bead", "magnetic bead")}
          </Label>
        </g>
        {MRNA_STARTS.map(({ at: [x, y], cell }, i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g
              className={`mrna mrna${i}`}
              data-tx={OLIGO_X[i]! - CAPTURE.gap - x}
              data-ty={oligoTipY(OLIGO_X[i]!) - CAPTURE.body - y}
              data-dx={CELLS[cell]![0] - x}
              data-dy={CELLS[cell]![1] - y - 77}
            >
              <VerticalMrna seed={i + 2} />
            </g>
          </g>
        ))}
        <g className="pairs" opacity={0}>
          {/* one short bond between each A and its T */}
          {OLIGO_X.map((x) =>
            ROWS.map((d) => {
              const y = oligoTipY(x) + d;
              return <line key={`${x}-${d}`} x1={x - CAPTURE.gap + CAPTURE.letter + 6} y1={y} x2={x - CAPTURE.letter - 6} y2={y} stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round" />;
            }),
          )}
        </g>
        {CELLS.map(([cx, cy], i) => (
          <Cell key={i} cx={cx} cy={cy} label={i === 0 ? L("cell", "cell") : undefined} />
        ))}
        <Label x={MRNA_STARTS[0]!.at[0] + 22} y={30} size={12} className="lbl-m" opacity={0}>
          {L("mrna", "mRNA")}
        </Label>
        <Label x={190} y={292} size={12} className="lbl-r" opacity={0}>
          {L("rrna_short", "rRNA")}
        </Label>
        <Thermo x={60} y={70} text={L("warm", "warm")} className="thermo" opacity={0} />
      </>
    );
  },
  build: (tl, q) => {
    const d = (el: Element, k: string) => Number(el.getAttribute(k));
    // ---- s0: lysis. The cells burst; their RNA spreads into the liquid.
    tl.addLabel("s0");
    tl.to(q(".lysis"), { opacity: 0.28, duration: 0.35, yoyo: true, repeat: 1 }, "s0");
    tl.to(q(".cell"), { scale: 1.12, transformOrigin: "50% 50%", duration: 0.35, ease: "power1.in" }, "s0+=0.35");
    tl.to(q(".cell"), { opacity: 0, duration: 0.25 }, "s0+=0.7");
    q(".frag").forEach((el) => tl.fromTo(el, { opacity: 1, x: 0, y: 0 }, { opacity: 0, x: d(el, "data-dx"), y: d(el, "data-dy"), duration: 0.8, ease: "power2.out", immediateRender: false }, "s0+=0.7"));
    // every RNA starts inside its cell (small, unseen) and ends where it floats
    [...q(".rrna"), ...q(".mrna")].forEach((el, i) =>
      tl.fromTo(el, { opacity: 0, scale: 0.15, x: d(el, "data-dx"), y: d(el, "data-dy"), transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, x: 0, y: 0, duration: 1.0, ease: "power2.out", immediateRender: true }, `s0+=${0.75 + i * 0.05}`),
    );
    tl.to(q(".lbl-m, .lbl-r"), { opacity: 1, duration: 0.4 }, "s0+=1.9");
    tl.to(q(".rrna"), { opacity: 0.55, duration: 0.25, yoyo: true, repeat: 1 }, "s0+=2.1");
    // ---- s1: the beads are added (none were there before), then the poly(A) tails pair with their oligo-dT
    tl.addLabel("s1");
    tl.to(q(".lbl-m"), { opacity: 0, duration: 0.3 }, "s1");
    tl.fromTo(q(".bead"), { opacity: 0, y: -70 }, { opacity: 1, y: 0, duration: 0.7, ease: "bounce.out", immediateRender: true }, "s1");
    tl.to(q(".mrna"), {
      x: (_i, el: Element) => d(el, "data-tx"), y: (_i, el: Element) => d(el, "data-ty"),
      duration: 1.5, stagger: 0.2, ease: "power2.inOut",
    }, "s1+=0.7");
    tl.to(q(".pairs"), { opacity: 1, duration: 0.4 }, ">");
    // ---- s2: the magnet is switched on: bead and mRNAs go to the wall; RNA without a tail stays in the liquid
    tl.addLabel("s2");
    tl.to(q(".wall, .magnet"), { opacity: 1, duration: 0.4 }, "s2");
    tl.to(q(".lbl-r"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".rrna-right"), { x: "-=265", duration: 1.0, ease: "power1.inOut" }, "s2+=0.2");
    tl.to(q(".bead, .pairs"), { x: PULL, duration: 1.1, ease: "power2.in" }, "s2+=0.4");
    tl.to(q(".mrna"), { x: `+=${PULL}`, duration: 1.1, ease: "power2.in" }, "s2+=0.4");
    // ---- s3: the liquid is taken away, and the tail-less RNA with it; the magnet keeps the bead
    tl.addLabel("s3");
    tl.to(q(".wash"), { opacity: 1, duration: 0.2 }, "s3");
    tl.fromTo(q(".streak"), { x: 900 }, { x: -260, duration: 1.4, stagger: 0.12, ease: "none" }, "s3");
    tl.to(q(".rrna"), { x: "-=640", opacity: 0, duration: 1.5, ease: "power1.in", stagger: 0.1 }, "s3+=0.2");
    tl.to(q(".wash"), { opacity: 0, duration: 0.3 }, "s3+=1.7");
    // ---- s4: warming melts the A–T pairs
    tl.addLabel("s4");
    tl.to(q(".heat, .thermo"), { opacity: 1, duration: 0.6 }, "s4");
    tl.to(q(".pairs"), { opacity: 0, duration: 0.2 }, "s4+=0.6");
    // the tails rise clear of the Ts (the last A ends above the first T) and the 5′ caps stay on the stage
    tl.to(q(".mrna"), { y: "-=56", duration: 1.2, ease: "power2.out", stagger: 0.15 }, "s4+=0.8");
    tl.to(q(".bead, .magnet, .wall"), { opacity: 0.4, duration: 0.6 }, "s4+=0.9");
  },
};

// ------------------------------------------------------------------ cDNA synthesis

/** RNA is drawn warm (amber backbone), DNA cool (blue): the two never share a colour, and each strand carries its name. */
const RNA_COL = "#ffb866";
const DNA_COL = "#6fa8ff";
const DNA2_COL = "#a6ccff";
const RNA_X0 = 110;
const RNA_X1 = 850;
const CUT = [356, 604];
/** The magnified fragment: one letter box per base, RNA above, the DNA copy below. */
const BIG = { x0: 136, y: 148 };
const PEG = 24;
const NB = 30;
const BIG_X1 = BIG.x0 + (NB - 1) * PEG;
const GAP = 66; // distance between the two backbones
const yC = BIG.y + GAP;
const fragBases = seq(NB, 77, true);
const cdnaBases = fragBases
  .split("")
  .map((b) => complement(b))
  .join("");
const secondBases = fragBases.replace(/U/g, "T");
/**
 * RNase H nicks; the 5′-most RNA piece (the first RNA_PRIMER_N bases) stays paired and primes DNA polymerase I.
 * It is not replaced by DNA (F-LIB-021): it goes when the ends are made blunt, with the first-strand bases under it.
 */
const RNA_PRIMER_N = 5;
/** Two random hexamers: the base positions they pair with. */
const PRIMERS = [
  { i0: 6, i1: 11 },
  // the second one pairs with the fragment's last six bases: a primer is extended only at its 3′ end
  { i0: NB - 6, i1: NB - 1 },
];
/** Where RNase H nicks the RNA (before these bases). */
const NICKS = [RNA_PRIMER_N, 11, 18, 24];
const bx = (i: number): number => BIG.x0 + i * PEG;

/** A straight strand of letter boxes on a backbone: `side` 1 = letters below the backbone, −1 = above. */
function LetterStrand({ bases, from = 0, y, side, backbone, className }: { bases: string; from?: number; y: number; side: 1 | -1; backbone: string; className?: string }): ReactElement {
  const x0 = bx(from) - PEG / 2 + 1;
  const x1 = bx(from + bases.length - 1) + PEG / 2 - 1;
  return (
    <g className={className}>
      <line x1={x0} y1={y} x2={x1} y2={y} stroke={INK} strokeWidth={10} strokeLinecap="round" />
      {bases.split("").map((b, k) => {
        const x = bx(from + k);
        const top = side === 1 ? y + 4 : y - 28;
        return (
          <g key={k}>
            <rect x={x - 10} y={top} width={20} height={24} rx={4} fill={shade(BASE[b] ?? "#888", -0.55)} stroke={BASE[b] ?? "#888"} strokeWidth={1.6} />
            <text x={x} y={top + 18} fill={BASE[b] ?? "#eee"} fontSize={17} fontWeight={800} fontFamily="ui-monospace, Menlo, Consolas, monospace" textAnchor="middle">
              {b}
            </text>
          </g>
        );
      })}
      <line x1={x0} y1={y} x2={x1} y2={y} stroke={backbone} strokeWidth={7} strokeLinecap="round" />
    </g>
  );
}

export const cdna: SceneDef = {
  render: (L) => {
    const longPts = (a: number, b: number) => wavePts(a, 150, b - a, 10, 104, (a / 104) * Math.PI * 2);
    const xP = bx(RNA_PRIMER_N - 1) + PEG / 2;
    return (
      <>
        <Defs />
        {/* 1: the whole mRNA, heat and metal ions */}
        <rect className="heat" x={0} y={0} width={960} height={230} fill="url(#mk-heat)" transform="scale(1,-1) translate(0,-230)" opacity={0} />
        <Thermo x={56} y={52} text="94 °C" className="thermo" opacity={0} />
        <Label x={130} y={56} size={13} anchor="start" className="ions" opacity={0} color="#ffe08a">
          {L("ions", "+ divalent metal ions")}
        </Label>
        <g className="whole">
          {[0, 1, 2].map((k) => {
            const a = [RNA_X0, CUT[0]!, CUT[1]!][k]!;
            const b = [CUT[0]!, CUT[1]!, RNA_X1][k]!;
            return (
              <g key={k} className={`piece p${k}`}>
                <Strand pts={longPts(a + (k ? 5 : 0), b - (k < 2 ? 5 : 0))} bases={seq(30, 90 + k, true)} backbone={RNA_COL} spacing={12} peg={13} width={6} cap={k === 0} tailFrom={k === 2 ? 13 : undefined} />
              </g>
            );
          })}
          <Tag x={RNA_X0 + 62} y={108} text={L("mrna_lab", "one mRNA")} color={RNA_COL} className="lab-whole" />
          <Label x={RNA_X1 - 50} y={198} size={12} color={BASE.A} className="lab-whole">
            {L("polya_tail", "poly(A) tail")}
          </Label>
        </g>
        {CUT.map((x) => (
          <g key={x} className="spark" opacity={0} transform={`translate(${x} 150)`}>
            <path d="M0,-20 L5,-5 L20,0 L5,5 L0,20 L-5,5 L-20,0 L-5,-5 Z" fill="#ffe08a" />
          </g>
        ))}
        <g className="frag-note" opacity={0}>
          {[0, 1, 2].map((k) => {
            const a = [RNA_X0, CUT[0]!, CUT[1]!][k]! + (k - 1) * 28 + 8;
            const b = [CUT[0]!, CUT[1]!, RNA_X1][k]! + (k - 1) * 28 - 8;
            return <path key={k} d={`M${a},222 v9 h${b - a} v-9`} fill="none" stroke="#ffe08a" strokeWidth={2} />;
          })}
          <Label x={480} y={262} size={15} color="#ffe08a">
            {L("fragments", "short fragments: the size the sequencer can read")}
          </Label>
        </g>

        {/* 2–4: one fragment, magnified: RNA above, DNA below */}
        <g className="big" opacity={0}>
          <LetterStrand bases={fragBases} y={BIG.y} side={1} backbone={RNA_COL} className="rna-strand" />
          <g className="rna-nick" opacity={0}>
            {NICKS.map((i) => (
              <path key={i} d={`M${bx(i) - PEG / 2 - 6},${BIG.y - 13} l12,26`} stroke="#ff7a3d" strokeWidth={4} strokeLinecap="round" />
            ))}
          </g>
          <g className="lab-rna">
            <Tag x={66} y={BIG.y + 5} text={L("rna_tag", "RNA")} color={RNA_COL} size={14} />
            <Label x={BIG.x0 - 16} y={BIG.y - 14} size={12} color={RNA_COL}>
              5′
            </Label>
            <Label x={BIG_X1 + 16} y={BIG.y - 14} size={12} color={RNA_COL}>
              3′
            </Label>
          </g>
        </g>
        {PRIMERS.map((p, i) => (
          <g key={i} className="hexamer" opacity={0}>
            <LetterStrand bases={cdnaBases.slice(p.i0, p.i1 + 1)} from={p.i0} y={yC} side={-1} backbone="#ffd84d" />
          </g>
        ))}
        <g className="hexamer hex-lab" opacity={0}>
          <Label x={(bx(PRIMERS[0]!.i0) + bx(PRIMERS[0]!.i1)) / 2} y={yC + 28} size={13} color="#ffd84d">
            {L("hexamer", "random hexamer")}
          </Label>
          <Label x={(bx(PRIMERS[1]!.i0) + bx(PRIMERS[1]!.i1)) / 2} y={yC + 28} size={13} color="#ffd84d">
            {L("hexamer", "random hexamer")}
          </Label>
        </g>
        <clipPath id="mk-c1">
          <rect className="clip1" x={BIG_X1 + PEG} y={yC - 32} width={0} height={44} />
        </clipPath>
        <g clipPath="url(#mk-c1)" className="cdna1">
          {/* the bases under the RNA primer piece are trimmed off when the ends are made blunt */}
          <LetterStrand bases={cdnaBases.slice(0, RNA_PRIMER_N)} y={yC} side={-1} backbone={DNA_COL} className="cdna-end" />
          <LetterStrand bases={cdnaBases.slice(RNA_PRIMER_N)} from={RNA_PRIMER_N} y={yC} side={-1} backbone={DNA_COL} />
        </g>
        <g className="lab-cdna" opacity={0}>
          <Tag x={66} y={yC + 5} text={L("dna_tag", "DNA")} color={DNA_COL} size={14} />
          <Label x={BIG.x0 - 16} y={yC + 22} size={12} color={DNA_COL} className="lab-left">
            3′
          </Label>
          <Label x={BIG_X1 + 16} y={yC + 22} size={12} color={DNA_COL}>
            5′
          </Label>
        </g>
        {/* the RNA pieces RNase H leaves: they drift away, except the one that primes the second strand */}
        <g className="rna-bits" opacity={0}>
          {NICKS.map((a, k) => [a, NICKS[k + 1] ?? NB] as const).map(([a, b], k) => (
            <g key={k} className={`rna-bit rb${k}`}>
              <LetterStrand bases={fragBases.slice(a, b)} from={a} y={BIG.y} side={1} backbone={RNA_COL} />
            </g>
          ))}
        </g>
        <g className="rna-primer" opacity={0}>
          <LetterStrand bases={fragBases.slice(0, RNA_PRIMER_N)} y={BIG.y} side={1} backbone={RNA_COL} />
          <Label x={BIG.x0 - 4} y={BIG.y - 34} size={12} anchor="start" color={RNA_COL} className="lab-primer">
            {L("rna_primer", "RNA piece = primer")}
          </Label>
        </g>
        <clipPath id="mk-c2">
          <rect className="clip2" x={xP} y={BIG.y - 14} width={0} height={46} />
        </clipPath>
        <g clipPath="url(#mk-c2)" className="second">
          <LetterStrand bases={secondBases} y={BIG.y} side={1} backbone={DNA2_COL} />
        </g>
        <g className="lab-second" opacity={0}>
          <Tag x={66} y={BIG.y + 5} text={L("dna_tag", "DNA")} color={DNA2_COL} size={14} />
          <Label x={bx(RNA_PRIMER_N) - 4} y={BIG.y - 14} size={12} color={DNA2_COL}>
            5′
          </Label>
          <Label x={BIG_X1 + 16} y={BIG.y - 14} size={12} color={DNA2_COL}>
            3′
          </Label>
        </g>
        {/* the enzymes stay on the picture, with their names, where their work ended */}
        <Enzyme x={bx(PRIMERS[1]!.i0) - 4} y={yC + 46} r={27} color="#b28dff" label={L("rt", "reverse transcriptase")} className="rt" opacity={0} seed={3} />
        <Enzyme x={bx(3)} y={BIG.y - 70} r={23} color="#ff9f43" label={L("rnaseh", "RNase H")} className="rnaseh" opacity={0} seed={5} />
        <Enzyme x={xP + 60} y={BIG.y - 72} r={27} color="#54b6ff" label={L("pol1", "DNA polymerase I")} className="pol" opacity={0} seed={7} />
        <Label x={560} y={yC + 96} size={16} className="note-1st" opacity={0} color="#cfe0ff">
          {L("first_note", "a DNA copy of the RNA: the first cDNA strand")}
        </Label>
        <Label x={480} y={yC + 96} size={17} className="note-ds" opacity={0}>
          {L("dscdna", "double-stranded cDNA")}
        </Label>
        {/* 5: a single A on each 3′ end */}
        <g className="ends" opacity={0}>
          {[
            [BIG_X1 + PEG + 2, BIG.y + 16],
            [bx(RNA_PRIMER_N) - PEG - 2, yC - 16],
          ].map(([x, y], i) => (
            <g key={i}>
              <rect x={x! - 11} y={y! - 13} width={22} height={26} rx={4} fill={BASE.A} stroke={INK} strokeWidth={2} />
              <text x={x} y={y! + 6.5} fontSize={19} fontWeight={800} fill={INK} textAnchor="middle" fontFamily="ui-monospace, Menlo, Consolas, monospace">
                A
              </text>
            </g>
          ))}
          <Label x={480} y={BIG.y - 44} size={15} color={BASE.A}>
            {L("atail", "single A on each 3′ end")}
          </Label>
          <path d={`M${590},${BIG.y - 40} L${BIG_X1 + PEG - 6},${BIG.y + 2}`} stroke={BASE.A} strokeWidth={1.8} fill="none" />
          <path d={`M${370},${BIG.y - 40} Q${bx(RNA_PRIMER_N) - 70},${BIG.y - 30} ${bx(RNA_PRIMER_N) - PEG - 2},${yC - 32}`} stroke={BASE.A} strokeWidth={1.8} fill="none" />
        </g>
      </>
    );
  },
  build: (tl, q) => {
    const xP = bx(RNA_PRIMER_N - 1) + PEG / 2;
    // 1: fragmentation
    tl.addLabel("s0");
    tl.to(q(".heat, .thermo, .ions"), { opacity: 1, duration: 0.5 }, "s0");
    tl.to(q(".spark"), { opacity: 1, scale: 1.4, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: 3 }, "s0+=0.5");
    tl.to(q(".lab-whole"), { opacity: 0, duration: 0.3 }, "s0+=1.0");
    tl.to(q(".p0"), { x: -28, rotation: -3, transformOrigin: "100% 50%", duration: 0.7 }, "s0+=1.2");
    tl.to(q(".p2"), { x: 28, rotation: 3, transformOrigin: "0% 50%", duration: 0.7 }, "s0+=1.2");
    tl.to(q(".frag-note"), { opacity: 1, duration: 0.5 }, "s0+=1.9");
    // 2: random hexamers pair with the (magnified) fragment
    tl.addLabel("s1");
    tl.to(q(".heat, .thermo, .ions, .frag-note"), { opacity: 0, duration: 0.4 }, "s1");
    tl.to(q(".p0, .p2"), { opacity: 0, y: -40, duration: 0.6 }, "s1");
    tl.to(q(".p1"), { opacity: 0, scale: 1.4, transformOrigin: "50% 50%", duration: 0.6 }, "s1");
    tl.to(q(".big"), { opacity: 1, duration: 0.6 }, "s1+=0.4");
    tl.fromTo(q(".hexamer"), { opacity: 0, y: 46 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.25, ease: "power2.out" }, "s1+=0.9");
    // 3: reverse transcriptase builds the first DNA strand (towards the RNA's 5′ end) and stays where it ends
    tl.addLabel("s2");
    tl.to(q(".rt, .lab-cdna"), { opacity: 1, duration: 0.3 }, "s2");
    tl.to(q(".hex-lab"), { opacity: 0, duration: 0.3 }, "s2");
    const start = bx(PRIMERS[1]!.i0) - PEG / 2;
    tl.fromTo(q(".clip1"), { attr: { x: start, width: 0 } }, { attr: { x: BIG.x0 - PEG, width: start - BIG.x0 + PEG }, duration: 2.6, ease: "none" }, "s2+=0.3");
    tl.fromTo(q(".rt"), { x: 0 }, { x: BIG.x0 + 30 - (bx(PRIMERS[1]!.i0) - 4), duration: 2.6, ease: "none" }, "s2+=0.3");
    tl.to(q(".clip1"), { attr: { width: BIG_X1 - BIG.x0 + 3 * PEG }, duration: 0.5 }, "s2+=2.9");
    tl.to(q(".hexamer"), { opacity: 0, duration: 0.3 }, "s2+=3.0");
    tl.to(q(".note-1st"), { opacity: 1, duration: 0.4 }, "s2+=3.1");
    // 4: RNase H nicks the RNA, the pieces leave; one piece primes DNA polymerase I, which builds the second strand
    tl.addLabel("s3");
    tl.to(q(".rt, .note-1st"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".rnaseh"), { opacity: 1, duration: 0.3 }, "s3");
    tl.to(q(".rna-nick"), { opacity: 1, duration: 0.3 }, "s3+=0.4");
    tl.to(q(".rnaseh"), { x: bx(26) - bx(3), duration: 1.2, ease: "none" }, "s3+=0.3");
    tl.set(q(".rna-primer, .rna-bits"), { opacity: 1 }, "s3+=1.5");
    tl.set(q(".rna-strand, .rna-nick"), { opacity: 0 }, "s3+=1.5");
    tl.to(q(".rnaseh"), { opacity: 0, duration: 0.3 }, "s3+=1.6");
    q(".rna-bit").forEach((el, k) => tl.to(el, { y: -70 - k * 6, x: (k - 1.5) * 22, rotation: (k - 1.5) * 5, transformOrigin: "50% 50%", opacity: 0, duration: 1.1, ease: "power1.in" }, `s3+=${(1.6 + k * 0.12).toFixed(2)}`));
    tl.to(q(".lab-rna"), { opacity: 0, duration: 0.4 }, "s3+=1.6");
    tl.to(q(".pol, .lab-second"), { opacity: 1, duration: 0.3 }, "s3+=2.5");
    tl.fromTo(q(".clip2"), { attr: { width: 0 } }, { attr: { width: BIG_X1 + PEG - xP }, duration: 2.2, ease: "none" }, "s3+=2.8");
    tl.to(q(".pol"), { x: BIG_X1 - xP - 100, duration: 2.2, ease: "none" }, "s3+=2.8");
    // the RNA piece the polymerase started from is not replaced (F-LIB-021): it stays, with its name
    tl.to(q(".note-ds"), { opacity: 1, duration: 0.4 }, "s3+=5.1");
    // 5: the ends are made blunt (the RNA piece and the bases under it go), then a single A on each 3′ end
    tl.addLabel("s4");
    tl.to(q(".pol"), { opacity: 0, duration: 0.3 }, "s4");
    tl.to(q(".rna-primer, .cdna-end, .lab-left"), { opacity: 0, y: -14, duration: 0.6 }, "s4+=0.2");
    tl.fromTo(q(".ends"), { opacity: 0, scale: 0.6, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(2)" }, "s4+=0.9");
  },
};

// ------------------------------------------------------------------ adapter ligation

type Seg = { len: number; color: string; key?: Region };
type Side = "left" | "right";

/** One single-stranded adapter arm from (x,y) along an angle, coloured by region. */
function Arm({ x, y, angle, segs, className, side }: { x: number; y: number; angle: number; segs: Seg[]; className?: string; side?: Side }): ReactElement {
  const a = (angle * Math.PI) / 180;
  let d = 0;
  return (
    <g className={className}>
      {segs.map((s, i) => {
        const x0 = x + Math.cos(a) * d;
        const y0 = y + Math.sin(a) * d;
        d += s.len;
        const x1 = x + Math.cos(a) * d;
        const y1 = y + Math.sin(a) * d;
        return (
          <g key={i} className={s.key ? "arm-seg" : undefined} data-region={s.key} data-side={side}>
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={INK} strokeWidth={8.5} strokeLinecap="round" />
            <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={s.color} strokeWidth={5.6} strokeLinecap={i === segs.length - 1 ? "round" : "butt"} />
          </g>
        );
      })}
    </g>
  );
}

const INS = { x0: 360, x1: 600, y: 180 };
const STEM = 70;
/** The two single-stranded arms of a Y-adapter, from the stem outwards. */
const UNIVERSAL_ARM: Seg[] = [
  { len: 46, color: REGION.rd1, key: "rd1" },
  { len: 70, color: REGION.p5, key: "p5" },
];
const INDEX_ARM: Seg[] = [
  { len: 36, color: REGION.rd2, key: "rd2" },
  { len: 26, color: REGION.index, key: "index" },
  { len: 60, color: REGION.p7, key: "p7" },
];

/** A Y-adapter joined to the insert: the two ends of its stem, and where its two arms start and point. */
function yGeometry(side: Side) {
  const left = side === "left";
  const xJ = left ? INS.x0 - 12 : INS.x1 + 12; // stem end facing the insert
  const xS = xJ + (left ? -1 : 1) * STEM; // stem end facing away
  const yTop = INS.y - 9;
  const yBot = INS.y + 9;
  const arms = [
    { y: yTop, angle: left ? 214 : -34, segs: left ? UNIVERSAL_ARM : INDEX_ARM },
    { y: yBot, angle: left ? 146 : 34, segs: left ? INDEX_ARM : UNIVERSAL_ARM },
  ];
  return { left, xJ, xS, yTop, yBot, arms };
}

/** The middle of a region's segment on the arms of a joined adapter: where the leader of its name starts. */
function armRegionMid(side: Side, key: Region): { x: number; y: number } {
  const g = yGeometry(side);
  for (const arm of g.arms) {
    let d = 0;
    for (const seg of arm.segs) {
      if (seg.key === key) {
        const a = (arm.angle * Math.PI) / 180;
        return { x: g.xS + Math.cos(a) * (d + seg.len / 2), y: arm.y + Math.sin(a) * (d + seg.len / 2) };
      }
      d += seg.len;
    }
  }
  throw new Error(`no ${key} on the arms of the ${side} adapter`);
}

/**
 * Where each region's name sits once the adapters are joined: the centre of its pill, beside its own segment
 * (instructor's note, 2026-11-24: the names were shifted one region outwards). The index is a short stretch between
 * two longer ones, so its name goes inside the Y, where nothing else is near.
 */
const ADAPTER_TAGS: Array<{ side: Side; key: Region; x: number; y: number }> = [
  { side: "left", key: "p5", x: 228, y: 100 },
  { side: "left", key: "rd1", x: 318, y: 146 },
  { side: "left", key: "rd2", x: 318, y: 214 },
  { side: "left", key: "index", x: 205, y: 196 },
  { side: "left", key: "p7", x: 222, y: 268 },
  { side: "right", key: "p7", x: 741, y: 94 },
  { side: "right", key: "p5", x: 732, y: 260 },
];

/** Y-adapter on the left: universal strand on top (P5 + Read 1 site, 3′ T), index strand below. */
function YAdapter({ side, className }: { side: Side; className?: string }): ReactElement {
  const { left, xJ, xS, yTop, yBot, arms } = yGeometry(side);
  // stem colours: the Read 1 site pairs with the start of the Read 2/index site
  const topStem = left ? REGION.rd1 : REGION.rd2;
  const botStem = left ? REGION.rd2 : REGION.rd1;
  const tX = left ? xJ + 6 : xJ - 6; // the 3′ T overhang, on the universal strand
  const tY = left ? yTop : yBot;
  return (
    <g className={className}>
      {[yTop, yBot].map((y, i) => (
        <g key={i}>
          <line x1={xS} y1={y} x2={xJ} y2={y} stroke={INK} strokeWidth={8.5} strokeLinecap="round" />
          <line x1={xS} y1={y} x2={xJ} y2={y} stroke={i === 0 ? topStem : botStem} strokeWidth={5.6} />
        </g>
      ))}
      {Array.from({ length: 9 }, (_, k) => {
        const x = Math.min(xS, xJ) + 5 + k * 7.5;
        return <line key={k} x1={x} y1={yTop + 3} x2={x} y2={yBot - 3} stroke="#ffffff" strokeOpacity={0.55} strokeWidth={2.4} />;
      })}
      {arms.map((arm, i) => (
        <Arm key={i} x={xS} y={arm.y} angle={arm.angle} segs={arm.segs} side={side} />
      ))}
      <g className="tover">
        <circle cx={tX} cy={tY} r={8.5} fill={BASE.T} stroke={INK} strokeWidth={1.6} />
        <text x={tX} y={tY + 4.5} fontSize={11.5} fontWeight={800} fill={INK} textAnchor="middle" fontFamily="system-ui">
          T
        </text>
      </g>
    </g>
  );
}

function regionLabel(L: L, r: Region): string {
  const fallback: Record<Region, string> = { p5: "P5", rd1: "Read 1 primer site", insert: "insert (cDNA)", rd2: "Read 2 / index primer site", index: "index", p7: "P7" };
  return L(r, fallback[r]);
}

export function regionLegend(L: L) {
  return (["p5", "rd1", "insert", "rd2", "index", "p7"] as Region[]).map((r) => ({ color: REGION[r], label: regionLabel(L, r) }));
}

/** The finished library molecule, used here and in PCR / sequencing scenes. */
export const LIBRARY: Seg[] = [
  { len: 64, color: REGION.p5, key: "p5" },
  { len: 64, color: REGION.rd1, key: "rd1" },
  { len: 200, color: REGION.insert, key: "insert" },
  { len: 64, color: REGION.rd2, key: "rd2" },
  { len: 30, color: REGION.index, key: "index" },
  { len: 64, color: REGION.p7, key: "p7" },
];

export function LibraryTags({ x, y, L, segs = LIBRARY, className, size = 11 }: { x: number; y: number; L: L; segs?: Seg[]; className?: string; size?: number }): ReactElement {
  let p = x;
  return (
    <g className={className}>
      {segs.map((s, i) => {
        const cx = p + s.len / 2;
        p += s.len;
        const label = s.key ? regionLabel(L, s.key) : "";
        const short = s.key === "rd1" ? L("rd1_short", "Read 1 site") : s.key === "rd2" ? L("rd2_short", "Read 2 site") : label;
        return <Tag key={i} x={cx} y={y + (i % 2 ? 0 : -24)} text={short} color={s.color} size={size} />;
      })}
    </g>
  );
}

export const ligation: SceneDef = {
  legend: regionLegend,
  render: (L) => (
    <>
      <Defs />
      <g className="insert">
        <Helix x={INS.x0} y={INS.y} len={INS.x1 - INS.x0} amp={9} period={48} color={REGION.insert} seed={5} />
        {[
          [INS.x1 + 6, INS.y - 9],
          [INS.x0 - 6, INS.y + 9],
        ].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={8.5} fill={BASE.A} stroke={INK} strokeWidth={1.6} />
            <text x={x} y={y! + 4.5} fontSize={11.5} fontWeight={800} fill={INK} textAnchor="middle" fontFamily="system-ui">
              A
            </text>
          </g>
        ))}
        <Label x={(INS.x0 + INS.x1) / 2} y={INS.y + 38} size={12} color="#bfeacb">
          {L("insert", "insert (cDNA)")}
        </Label>
      </g>
      <g className="adL" transform="translate(-150 0)">
        <YAdapter side="left" />
      </g>
      <g className="adR" transform="translate(150 0)">
        <YAdapter side="right" />
      </g>
      <Enzyme x={INS.x0 - 6} y={INS.y} r={16} color="#ff6fb1" className="ligase" opacity={0} seed={2} />
      <Enzyme x={INS.x1 + 6} y={INS.y} r={16} color="#ff6fb1" className="ligase" opacity={0} seed={4} />
      <Label x={INS.x0 - 6} y={INS.y + 44} size={11} className="ligase-l" opacity={0}>
        {L("ligase", "DNA ligase")}
      </Label>
      <g className="tags" opacity={0}>
        {ADAPTER_TAGS.map((tg) => {
          const text = tg.key === "rd1" ? L("rd1_short", "Read 1 site") : tg.key === "rd2" ? L("rd2_short", "Read 2 site") : regionLabel(L, tg.key);
          const mid = armRegionMid(tg.side, tg.key);
          // a short leader from the region to the nearest edge of its name
          const half = tagWidth(text) / 2 - 8;
          const ex = Math.max(tg.x - half, Math.min(tg.x + half, mid.x));
          const ey = tg.y + (mid.y > tg.y ? 11 : -11);
          return (
            <g key={`${tg.side}-${tg.key}`} data-side={tg.side} data-region={tg.key}>
              <line x1={mid.x} y1={mid.y} x2={ex} y2={ey} stroke={REGION[tg.key]} strokeWidth={1.6} strokeLinecap="round" />
              <Tag x={tg.x} y={tg.y + 5} text={text} color={REGION[tg.key]} />
            </g>
          );
        })}
      </g>
      <g className="samples" opacity={0}>
        {[0, 1, 2].map((k) => {
          const x = 250 + k * 170;
          const r = rng(k + 3);
          return (
            <g key={k}>
              <Duplex x={x} y={330} segments={[{ len: 18, color: REGION.p5 }, { len: 16, color: REGION.rd1 }, { len: 50, color: REGION.insert }, { len: 16, color: REGION.rd2 }, { len: 24, color: REGION.index }, { len: 18, color: REGION.p7 }]} gap={10} rungs={false} />
              {Array.from({ length: 6 }, (_, j) => (r() > 0.45 ? <rect key={j} x={x + 100 + j * 4} y={322} width={2.6} height={16} fill={INK} /> : null))}
              <Label x={x + 71} y={316} size={11}>
                {`${L("sample", "sample")} ${k + 1}`}
              </Label>
            </g>
          );
        })}
      </g>
      <g className="final" opacity={0}>
        <Duplex x={213} y={330} segments={LIBRARY} gap={12} rungMode="region" />
        <LibraryTags x={213} y={312} L={L} />
      </g>
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".insert"), { opacity: 0.2, duration: 0.5 }, "s0");
    tl.to(q(".adL"), { x: -40, duration: 1.2, ease: "power2.out" }, "s0+=0.3");
    tl.to(q(".adR"), { x: 40, duration: 1.2, ease: "power2.out" }, "s0+=0.3");
    tl.addLabel("s1");
    tl.to(q(".adL, .adR"), { x: 0, duration: 0.8, ease: "power2.inOut" }, "s1");
    tl.to(q(".tover"), { scale: 1.5, transformOrigin: "50% 50%", duration: 0.25, yoyo: true, repeat: 1 }, "s1+=0.8");
    tl.to(q(".ligase, .ligase-l"), { opacity: 1, duration: 0.3 }, "s1+=1.2");
    tl.to(q(".ligase"), { scale: 1.2, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: 3 }, "s1+=1.4");
    tl.to(q(".ligase, .ligase-l"), { opacity: 0, duration: 0.4 }, "s1+=2.6");
    tl.addLabel("s2");
    tl.to(q(".tags"), { opacity: 1, duration: 0.6 }, "s2");
    tl.addLabel("s3");
    tl.to(q(".samples"), { opacity: 1, duration: 0.6 }, "s3");
    tl.addLabel("s4");
    tl.to(q(".samples, .tags"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".final"), { opacity: 1, duration: 0.8 }, "s4+=0.3");
    tl.from(q(".final"), { y: 20, duration: 0.8, ease: "power2.out" }, "s4+=0.3");
  },
};

export { Glow };
