/**
 * Library-prep scenes, in the order of the airway kit (TruSeq RNA v2,
 * F-LIB-014): poly(A) capture → fragmentation + cDNA → adapter ligation.
 * Adapter regions keep the same colours here, in PCR and in sequencing (F-LIB-015).
 */
import type { ReactElement } from "react";
import { BASE, complement, Defs, DNA_BACKBONE, Duplex, Enzyme, Glow, Helix, INK, Label, REGION, type Region, RRNA, rng, seq, shade, smooth, Strand, Tag, Thermo, wavePts } from "./kit";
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

/** Vertical mRNA: 5′ cap at the top, coding body, then a straight poly(A) tail. */
function VerticalMrna({ seed, body = 112, tail = 42 }: { seed: number; body?: number; tail?: number }): ReactElement {
  const pts = wavePts(0, 0, body, 7, 70, seed, true);
  const tailPts: Pt[] = [];
  for (let d = 0; d <= tail; d += 2) tailPts.push([0, body + d]);
  return (
    <g>
      <Strand pts={pts} bases={seq(20, seed * 5, true)} side={-1} spacing={9} peg={7} cap />
      <Strand pts={tailPts} bases="A" side={-1} spacing={8} peg={7} />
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

const BEAD = { cx: 480, cy: 288, r: 54 };
const OLIGO_X = [444, 480, 516];
const surfaceY = (x: number) => BEAD.cy - Math.sqrt(BEAD.r ** 2 - (x - BEAD.cx) ** 2);
/** How far the magnet pulls the bead (and the mRNAs on it): up to the wall of the tube. */
const PULL = 212;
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
  { at: [150, 40], cell: 0 },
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
          <Label x={WALL_X - 52} y={24} size={11}>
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
          {[-160, -140, -40, -20, 15, 165].map((a) => {
            const ar = (a * Math.PI) / 180;
            const x0 = BEAD.cx + Math.cos(ar) * BEAD.r;
            const y0 = BEAD.cy + Math.sin(ar) * BEAD.r;
            const pts: Pt[] = [];
            for (let d = 0; d <= 40; d += 2) pts.push([x0 + Math.cos(ar) * d, y0 + Math.sin(ar) * d]);
            return <Strand key={a} pts={pts} bases="T" backbone={DNA_BACKBONE} side={1} spacing={8} peg={7} />;
          })}
          {OLIGO_X.map((x) => {
            const y0 = surfaceY(x);
            const pts: Pt[] = [];
            for (let d = 0; d <= 52; d += 2) pts.push([x, y0 - d]);
            // bases point left, towards the poly(A) tail that docks beside this oligo
            return <Strand key={x} pts={pts} bases="T" backbone={DNA_BACKBONE} side={-1} spacing={8} peg={7} />;
          })}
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
              data-tx={OLIGO_X[i]! - 15 - x}
              data-ty={surfaceY(OLIGO_X[i]!) - 52 - 112 - y}
              data-dx={CELLS[cell]![0] - x}
              data-dy={CELLS[cell]![1] - y - 77}
            >
              <VerticalMrna seed={i + 2} />
            </g>
          </g>
        ))}
        <g className="pairs" opacity={0}>
          {OLIGO_X.map((x) =>
            [8, 16, 24, 32, 40].map((d) => <line key={`${x}-${d}`} x1={x - 8} y1={surfaceY(x) - 52 + d} x2={x - 6} y2={surfaceY(x) - 52 + d} stroke="#ffffff" strokeWidth={2} />),
          )}
        </g>
        {CELLS.map(([cx, cy], i) => (
          <Cell key={i} cx={cx} cy={cy} label={i === 0 ? L("cell", "cell") : undefined} />
        ))}
        <Label x={150 + 18} y={30} size={12} className="lbl-m" opacity={0}>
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
    q(".mrna").forEach((el, i) => tl.to(el, { x: d(el, "data-tx"), y: d(el, "data-ty"), duration: 1.5, ease: "power2.inOut" }, `s1+=${0.7 + i * 0.2}`));
    tl.to(q(".pairs"), { opacity: 1, duration: 0.4 }, "s1+=2.5");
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
    tl.to(q(".pairs"), { opacity: 0, duration: 0.4 }, "s4+=0.6");
    tl.to(q(".mrna"), { y: "-=86", duration: 1.2, ease: "power2.out", stagger: 0.15 }, "s4+=0.8");
    tl.to(q(".bead, .magnet, .wall"), { opacity: 0.4, duration: 0.6 }, "s4+=0.9");
  },
};

// ------------------------------------------------------------------ cDNA synthesis

const RNA_X0 = 120;
const RNA_X1 = 840;
const CUT = [360, 600];
const BIG = { x0: 210, x1: 750, y: 140 };
const GAP = 26; // distance between paired backbones (RNA above, cDNA below)
const PEG = 13; // spacing of pegs on the zoomed fragment
const fragBases = seq(Math.round((BIG.x1 - BIG.x0) / PEG) + 1, 77, true);
const cdnaBases = fragBases
  .split("")
  .map((b) => complement(b))
  .join("");
const secondBases = fragBases.replace(/U/g, "T");
/** RNase H nicks; the 5′-most RNA piece stays paired and primes DNA polymerase I. */
const RNA_PRIMER_END = 286;
const PRIMERS = [
  { x0: 280, x1: 345 },
  { x0: 540, x1: 605 },
];

export const cdna: SceneDef = {
  legend: (L) => [
    { color: "#e9f6ef", label: L("rna", "RNA (U instead of T)") },
    { color: DNA_BACKBONE, label: L("dna", "DNA (cDNA)") },
    { color: BASE.A!, label: "A" },
    { color: BASE.C!, label: "C" },
    { color: BASE.G!, label: "G" },
    { color: BASE.T!, label: "T" },
    { color: BASE.U!, label: "U" },
  ],
  render: (L) => {
    const longPts = (a: number, b: number) => wavePts(a, 92, b - a, 6, 80, (a / 80) * Math.PI * 2);
    const sub = (a: number, b: number) => fragBases.slice(Math.round((a - BIG.x0) / PEG), Math.round((b - BIG.x0) / PEG) + 1);
    const yC = BIG.y + GAP;
    return (
      <>
        <Defs />
        <rect className="heat" x={0} y={0} width={960} height={180} fill="url(#mk-heat)" transform="scale(1,-1) translate(0,-180)" opacity={0} />
        <Thermo x={58} y={64} text="94 °C" className="thermo" opacity={0} />
        <Label x={110} y={150} size={11.5} anchor="start" className="ions" opacity={0} color="#ffe08a">
          {L("ions", "+ divalent metal ions")}
        </Label>
        {[0, 1, 2].map((k) => {
          const a = [RNA_X0, CUT[0]!, CUT[1]!][k]!;
          const b = [CUT[0]!, CUT[1]!, RNA_X1][k]!;
          return (
            <g key={k} className={`piece p${k}`}>
              <Strand pts={longPts(a + (k ? 4 : 0), b - (k < 2 ? 4 : 0))} bases={seq(30, 90 + k, true)} spacing={9} peg={7} cap={k === 0} tailFrom={k === 2 ? 22 : undefined} />
            </g>
          );
        })}
        {CUT.map((x) => (
          <g key={x} className="spark" opacity={0} transform={`translate(${x} 92)`}>
            <path d="M0,-16 L4,-4 L16,0 L4,4 L0,16 L-4,4 L-16,0 L-4,-4 Z" fill="#ffe08a" />
          </g>
        ))}
        <g className="big" opacity={0}>
          <Label x={BIG.x0 - 12} y={BIG.y + 4} size={12} anchor="end" color="#bfe6cf" className="lab-rna">
            {L("rna5", "RNA 5′")}
          </Label>
          <StraightStrand x0={BIG.x0} x1={BIG.x1} y={BIG.y} bases={fragBases} side={1} backbone="#e9f6ef" spacing={PEG} className="rna-strand" />
          <g className="rna-nick" opacity={0}>
            {[290, 410, 520, 650].map((x) => (
              <path key={x} d={`M${x - 6},${BIG.y - 10} l12,20`} stroke="#ff9f43" strokeWidth={3.4} />
            ))}
          </g>
        </g>
        {PRIMERS.map((p, i) => (
          <g key={i} className="hexamer" opacity={0}>
            <StraightStrand x0={p.x1} x1={p.x0} y={yC} bases={sub(p.x0, p.x1).split("").map(complement).reverse().join("")} side={1} backbone="#ffd166" spacing={PEG} />
          </g>
        ))}
        <Label x={PRIMERS[1]!.x1 + 10} y={yC + 24} size={11} anchor="start" className="hexamer" opacity={0} color="#ffd166">
          {L("hexamer", "random hexamer")}
        </Label>
        <clipPath id="mk-c1">
          <rect className="clip1" x={BIG.x1} y={yC - 14} width={0} height={34} />
        </clipPath>
        <g clipPath="url(#mk-c1)" className="cdna1">
          <StraightStrand x0={BIG.x0} x1={BIG.x1} y={yC} bases={cdnaBases} side={-1} backbone={DNA_BACKBONE} spacing={PEG} />
        </g>
        <Label x={BIG.x0 - 12} y={yC + 4} size={12} anchor="end" color="#dfe8ff" className="lab-cdna" opacity={0}>
          {L("cdna_lab", "cDNA")}
        </Label>
        <g className="rna-primer" opacity={0}>
          <StraightStrand x0={BIG.x0} x1={RNA_PRIMER_END - 4} y={BIG.y} bases={fragBases} side={1} backbone="#e9f6ef" spacing={PEG} />
          <Label x={(BIG.x0 + RNA_PRIMER_END) / 2 + 2} y={BIG.y - 30} size={10.5} color="#bfe6cf">
            {L("rna_primer", "RNA piece = primer")}
          </Label>
        </g>
        <clipPath id="mk-c2">
          <rect className="clip2" x={RNA_PRIMER_END} y={BIG.y - 18} width={0} height={30} />
        </clipPath>
        <g clipPath="url(#mk-c2)" className="second">
          <StraightStrand x0={BIG.x0} x1={BIG.x1} y={BIG.y} bases={secondBases} side={1} backbone="#f7d9ff" spacing={PEG} />
        </g>
        <Label x={BIG.x0 - 12} y={BIG.y - 14} size={12} anchor="end" color="#f7d9ff" className="lab-second" opacity={0}>
          {L("second", "2nd strand")}
        </Label>
        <Enzyme x={BIG.x1 - 125} y={yC + 44} r={20} color="#b28dff" label={L("rt", "reverse transcriptase")} className="rt" opacity={0} seed={3} />
        <Enzyme x={BIG.x0 + 70} y={BIG.y - 46} r={18} color="#ff9f43" label={L("rnaseh", "RNase H")} className="rnaseh" opacity={0} seed={5} />
        <Enzyme x={RNA_PRIMER_END + 10} y={BIG.y - 58} r={20} color="#54b6ff" label={L("pol1", "DNA polymerase I")} className="pol" opacity={0} seed={7} />
        <g className="ds" opacity={0}>
          <Helix x={BIG.x0 + 10} y={BIG.y + GAP / 2} len={BIG.x1 - BIG.x0 - 20} amp={12} period={56} color={REGION.insert} seed={8} />
          <Label x={(BIG.x0 + BIG.x1) / 2} y={BIG.y + GAP / 2 + 46} size={12.5}>
            {L("dscdna", "double-stranded cDNA")}
          </Label>
        </g>
        <g className="ends" opacity={0}>
          {[
            [BIG.x1 - 10 + 14, BIG.y + GAP / 2 - 12],
            [BIG.x0 + 10 - 14, BIG.y + GAP / 2 + 12],
          ].map(([x, y], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={10} fill={BASE.A} stroke={INK} strokeWidth={1.6} />
              <text x={x} y={y! + 4.5} fontSize={12.5} fontWeight={800} fill={INK} textAnchor="middle" fontFamily="system-ui">
                A
              </text>
            </g>
          ))}
          <Label x={BIG.x1 + 30} y={BIG.y - 20} size={12} anchor="start">
            {L("atail", "single A on each 3′ end")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    // 1: fragmentation
    tl.addLabel("s0");
    tl.to(q(".heat, .thermo, .ions"), { opacity: 1, duration: 0.5 }, "s0");
    tl.to(q(".spark"), { opacity: 1, scale: 1.4, transformOrigin: "50% 50%", duration: 0.3, yoyo: true, repeat: 3 }, "s0+=0.5");
    tl.to(q(".p0"), { x: -26, rotation: -4, transformOrigin: "100% 50%", duration: 0.7 }, "s0+=1.2");
    tl.to(q(".p2"), { x: 26, rotation: 4, transformOrigin: "0% 50%", duration: 0.7 }, "s0+=1.2");
    // 2: random hexamers bind the (zoomed) fragment
    tl.addLabel("s1");
    tl.to(q(".heat, .thermo, .ions"), { opacity: 0, duration: 0.4 }, "s1");
    tl.to(q(".p0, .p2"), { opacity: 0, y: -40, duration: 0.6 }, "s1");
    tl.to(q(".p1"), { opacity: 0, y: 40, scale: 1.3, transformOrigin: "50% 50%", duration: 0.6 }, "s1");
    tl.to(q(".big"), { opacity: 1, duration: 0.6 }, "s1+=0.4");
    tl.fromTo(q(".hexamer"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.2, ease: "power2.out" }, "s1+=0.9");
    // 3: reverse transcriptase builds the first cDNA strand (growing towards the RNA's 5′ end)
    tl.addLabel("s2");
    tl.to(q(".rt, .lab-cdna"), { opacity: 1, duration: 0.3 }, "s2");
    tl.fromTo(q(".clip1"), { attr: { x: PRIMERS[1]!.x0, width: 0 } }, { attr: { x: BIG.x0 - 6, width: PRIMERS[1]!.x0 - BIG.x0 + 6 }, duration: 2.6, ease: "none" }, "s2+=0.2");
    tl.fromTo(q(".rt"), { x: 0 }, { x: -(BIG.x1 - 125 - BIG.x0) + 10, duration: 2.6, ease: "none" }, "s2+=0.2");
    tl.to(q(".clip1"), { attr: { width: BIG.x1 - BIG.x0 + 12 }, duration: 0.4 }, "s2+=2.8");
    tl.to(q(".hexamer"), { opacity: 0, duration: 0.3 }, "s2+=2.8");
    tl.to(q(".rt"), { opacity: 0, duration: 0.3 }, "s2+=2.9");
    // 4: RNase H nicks the RNA; the leftover 5′ piece primes DNA polymerase I, which builds the second strand
    tl.addLabel("s3");
    tl.to(q(".rnaseh"), { opacity: 1, duration: 0.3 }, "s3");
    tl.to(q(".rna-nick"), { opacity: 1, duration: 0.3 }, "s3+=0.3");
    tl.to(q(".rnaseh"), { x: 330, duration: 1.2, ease: "none" }, "s3+=0.3");
    tl.set(q(".rna-primer"), { opacity: 1 }, "s3+=1.3"); // this piece stays paired
    tl.to(q(".rna-strand, .lab-rna"), { opacity: 0, y: -16, duration: 0.8 }, "s3+=1.3");
    tl.to(q(".rna-nick, .rnaseh"), { opacity: 0, duration: 0.3 }, "s3+=1.6");
    tl.to(q(".pol, .lab-second"), { opacity: 1, duration: 0.3 }, "s3+=1.9");
    tl.fromTo(q(".clip2"), { attr: { width: 0 } }, { attr: { width: BIG.x1 - RNA_PRIMER_END + 10 }, duration: 2.0, ease: "none" }, "s3+=2.2");
    tl.to(q(".pol"), { x: BIG.x1 - RNA_PRIMER_END - 50, duration: 2.0, ease: "none" }, "s3+=2.2");
    tl.to(q(".pol"), { opacity: 0, duration: 0.3 }, "s3+=4.2");
    tl.to(q(".second, .cdna1, .lab-second, .lab-cdna, .big, .rna-primer"), { opacity: 0, duration: 0.6 }, "s3+=4.4");
    tl.to(q(".ds"), { opacity: 1, duration: 0.6 }, "s3+=4.6");
    // 5: end repair + A-tailing
    tl.addLabel("s4");
    tl.fromTo(q(".ends"), { opacity: 0, scale: 0.5, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(2)" }, "s4+=0.3");
  },
};

// ------------------------------------------------------------------ adapter ligation

type Seg = { len: number; color: string; key?: Region };

/** One single-stranded adapter arm from (x,y) along an angle, coloured by region. */
function Arm({ x, y, angle, segs, className }: { x: number; y: number; angle: number; segs: Seg[]; className?: string }): ReactElement {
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
          <g key={i}>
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
/** Y-adapter on the left: universal strand on top (P5 + Read 1 site, 3′ T), index strand below. */
function YAdapter({ side, className }: { side: "left" | "right"; className?: string }): ReactElement {
  const left = side === "left";
  const s = left ? -1 : 1;
  const xJ = left ? INS.x0 - 12 : INS.x1 + 12; // stem end facing the insert
  const xS = xJ + s * STEM; // stem end facing away
  const yTop = INS.y - 9;
  const yBot = INS.y + 9;
  // stem colours: the Read 1 site pairs with the start of the Read 2/index site
  const topStem = left ? REGION.rd1 : REGION.rd2;
  const botStem = left ? REGION.rd2 : REGION.rd1;
  const universalArm: Seg[] = [
    { len: 46, color: REGION.rd1, key: "rd1" },
    { len: 70, color: REGION.p5, key: "p5" },
  ];
  const indexArm: Seg[] = [
    { len: 36, color: REGION.rd2, key: "rd2" },
    { len: 26, color: REGION.index, key: "index" },
    { len: 60, color: REGION.p7, key: "p7" },
  ];
  const up = left ? 214 : -34; // arm angles (degrees)
  const down = left ? 146 : 34;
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
      <Arm x={xS} y={yTop} angle={up} segs={left ? universalArm : indexArm} />
      <Arm x={xS} y={yBot} angle={down} segs={left ? indexArm : universalArm} />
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
        <Tag x={150} y={86} text={regionLabel(L, "p5")} color={REGION.p5} />
        <Tag x={250} y={112} text={L("rd1_short", "Read 1 site")} color={REGION.rd1} />
        <Tag x={265} y={250} text={L("rd2_short", "Read 2 site")} color={REGION.rd2} />
        <Tag x={196} y={282} text={regionLabel(L, "index")} color={REGION.index} />
        <Tag x={128} y={318} text={regionLabel(L, "p7")} color={REGION.p7} />
        <Tag x={812} y={86} text={regionLabel(L, "p7")} color={REGION.p7} />
        <Tag x={818} y={318} text={regionLabel(L, "p5")} color={REGION.p5} />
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
