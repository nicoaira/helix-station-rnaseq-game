/**
 * PCR, sequencing by synthesis and adapter read-through. The library keeps
 * its region colours from the ligation scene (F-LIB-015): primers are
 * coloured like the region they bind, so students can follow each part.
 */
import type { ReactElement } from "react";
import { Arrow, BASE, BaseBox, Defs, Enzyme, FileIcon, Glow, INK, Label, REGION, rng, SingleBar, shade, Tag, Thermo } from "./kit";
import { ADAPTER_READS, FASTQ_HEADS, LIBRARY_FILES } from "@ttt/content";
import { LIBRARY_INDEXES, PRACTICE_LIBRARY, SAMPLES, TRIM_EXAMPLES, trimRead } from "@ttt/shared";
import { libraryKey } from "../../../libraries";
import { animatePcrAmplification, animatePcrProportions, PcrAmplification, PcrProportions } from "./pcr-amplification";
import { LIBRARY, LibraryTags, regionLegend } from "./scenes-library";
import type { L, Q, SceneDef } from "./types";

type Seg = { len: number; color: string };

const TOTAL = LIBRARY.reduce((n, s) => n + s.len, 0);
const X0 = (960 - TOTAL) / 2;
const shadeSegs = (segs: Seg[], k: number): Seg[] => segs.map((s) => ({ ...s, color: shade(s.color, k) }));

/** The library files the scene ends with: the first record of each gives the letters read (simulated reads, ADR-0009). */
const FILE = PRACTICE_LIBRARY.replace(".kitA", "");
const firstRecord = (mate: 1 | 2) => (FASTQ_HEADS[`${PRACTICE_LIBRARY}_${mate}`] ?? "").split("\n");
/** First bases of read 1 and read 2 of that library, and read 1's quality characters. */
const READ1 = firstRecord(1)[1]?.slice(0, 13) || "TGGGCTCAAGCAA";
const QUAL1 = firstRecord(1)[3]?.slice(0, 13) || "FFFFFFFFFFFFF";
const READ2 = firstRecord(2)[1]?.slice(0, 13) || "NNNNNNNNNNNNN";
/** The letters of that library's index read: its first index (i7), as in the header of its FASTQ records (F-SIM-007). */
const INDEX1 = LIBRARY_INDEXES[FILE]?.i7 ?? "NNNNNNNN";

function Rungs({ x, y0, y1, n, className, opacity }: { x: number; y0: number; y1: number; n: number; className?: string; opacity?: number }): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      {Array.from({ length: n }, (_, k) => (
        <line key={k} x1={x + 4 + k * 7} y1={y0 + 3} x2={x + 4 + k * 7} y2={y1 - 3} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={2.4} />
      ))}
    </g>
  );
}

/** A short primer: coloured bar with an arrow head at its 3′ end. */
function Primer({ x, y, len, color, dir, className, opacity }: { x: number; y: number; len: number; color: string; dir: 1 | -1; className?: string; opacity?: number }): ReactElement {
  const x1 = x + dir * len;
  return (
    <g className={className} opacity={opacity}>
      <line x1={x} y1={y} x2={x1} y2={y} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <line x1={x} y1={y} x2={x1} y2={y} stroke={color} strokeWidth={5} strokeLinecap="round" />
      <polygon points={`${x1 + dir * 9},${y} ${x1 - dir * 1},${y - 6} ${x1 - dir * 1},${y + 6}`} fill={color} stroke={INK} strokeWidth={1.2} />
    </g>
  );
}

// ------------------------------------------------------------------ PCR

const TOP_Y = 150 - 8;
const BOT_Y = 150 + 8;
const SEP = 66; // how far the strands move apart when denatured
const T_TEMPLATE = TOP_Y - SEP; // top strand after denaturing
const B_TEMPLATE = BOT_Y + SEP; // bottom strand after denaturing
const T_COPY = T_TEMPLATE + 16; // new strand built on the top template (starts at the P7 primer)
const B_COPY = B_TEMPLATE - 16; // new strand built on the bottom template (starts at the P5 primer)
const P5_LEN = LIBRARY[0]!.len;
const P7_LEN = LIBRARY[LIBRARY.length - 1]!.len;

export const pcr: SceneDef = {
  render: (L) => {
    const W = 9;
    return (
      <>
        <Defs />
        <Thermo x={46} y={52} text="98 °C" className="t98" opacity={0} />
        <Thermo x={46} y={52} text="60 °C" className="t60" opacity={0} />
        <Thermo x={46} y={52} text="72 °C" className="t72" opacity={0} />
        <g className="stage">
          <g className="mol">
            <g className="top">
              <SingleBar x={X0} y={TOP_Y} segments={LIBRARY} width={W} />
              <Label x={X0 - 12} y={TOP_Y + 5} size={12} anchor="end" color={REGION.p5}>
                P5
              </Label>
              <Label x={X0 + TOTAL + 12} y={TOP_Y + 5} size={12} anchor="start" color={REGION.p7}>
                P7
              </Label>
            </g>
            <g className="bot">
              <SingleBar x={X0} y={BOT_Y} segments={shadeSegs(LIBRARY, -0.25)} width={W} />
              <Label x={X0 - 12} y={BOT_Y + 5} size={12} anchor="end" color={REGION.p5} className="end-b" opacity={0}>
                P5
              </Label>
              <Label x={X0 + TOTAL + 12} y={BOT_Y + 5} size={12} anchor="start" color={REGION.p7} className="end-b" opacity={0}>
                P7
              </Label>
            </g>
            <Rungs x={X0} y0={TOP_Y} y1={BOT_Y} n={Math.floor(TOTAL / 7)} className="rungs" />
          </g>
          <clipPath id="mk-g1">
            <rect className="grow1" x={X0} y={B_COPY - 12} width={P5_LEN} height={24} />
          </clipPath>
          <g clipPath="url(#mk-g1)" className="pcr-extension" opacity={0}>
            <SingleBar x={X0} y={B_COPY} segments={LIBRARY} width={W} />
          </g>
          <clipPath id="mk-g2">
            <rect className="grow2" x={X0 + TOTAL - P7_LEN} y={T_COPY - 12} width={P7_LEN} height={24} />
          </clipPath>
          <g clipPath="url(#mk-g2)" className="pcr-extension" opacity={0}>
            <SingleBar x={X0} y={T_COPY} segments={shadeSegs(LIBRARY, -0.25)} width={W} />
          </g>
          <Rungs x={X0} y0={T_TEMPLATE} y1={T_COPY} n={Math.floor(TOTAL / 7)} className="newr" opacity={0} />
          <Rungs x={X0} y0={B_COPY} y1={B_TEMPLATE} n={Math.floor(TOTAL / 7)} className="newr" opacity={0} />
          <Primer x={X0} y={B_COPY} len={P5_LEN - 6} color={REGION.p5} dir={1} className="prim5" opacity={0} />
          <Primer x={X0 + TOTAL} y={T_COPY} len={P7_LEN - 6} color={REGION.p7} dir={-1} className="prim7" opacity={0} />
          <Label x={X0 + 30} y={B_COPY - 18} size={12.5} className="prim-l" opacity={0} color="#ffcf99">
            {L("primer5", "P5 primer")}
          </Label>
          <Label x={X0 + TOTAL - 30} y={T_COPY + 28} size={12.5} className="prim-l" opacity={0} color="#a8d8ff">
            {L("primer7", "P7 primer")}
          </Label>
          {/* the two polymerases stay where their copy ended, with their name */}
          <Enzyme x={X0 + P5_LEN} y={B_COPY - 30} r={19} color="#7ad0ff" className="pol1" opacity={0} seed={6} />
          <Enzyme x={X0 + TOTAL - P7_LEN} y={T_COPY + 30} r={19} color="#7ad0ff" className="pol2" opacity={0} seed={8} />
          <Label x={X0 + TOTAL + 28} y={B_COPY - 26} size={12.5} anchor="start" className="pol-l" opacity={0} color="#bfe6ff">
            {L("pol", "DNA polymerase")}
          </Label>
          <Label x={480} y={322} size={17} className="x2" opacity={0}>
            {L("x2", "1 molecule → 2 molecules")}
          </Label>
        </g>

        <PcrAmplification L={L} />
        <PcrProportions L={L} />
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".t98"), { opacity: 1, duration: 0.3 }, "s0");
    tl.to(q(".rungs"), { opacity: 0, duration: 0.5 }, "s0+=0.3");
    tl.to(q(".top"), { y: -SEP, duration: 1.1, ease: "power2.inOut" }, "s0+=0.4");
    tl.to(q(".bot"), { y: SEP, duration: 1.1, ease: "power2.inOut" }, "s0+=0.4");
    tl.to(q(".end-b"), { opacity: 1, duration: 0.3 }, "s0+=1.2");
    tl.addLabel("s1");
    tl.to(q(".t98"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".t60"), { opacity: 1, duration: 0.3 }, "s1");
    tl.fromTo(q(".prim5"), { opacity: 0, y: -50 }, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" }, "s1+=0.3");
    tl.fromTo(q(".prim7"), { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.9, ease: "power2.out" }, "s1+=0.3");
    tl.to(q(".prim-l"), { opacity: 1, duration: 0.4 }, "s1+=1.0");
    tl.addLabel("s2");
    tl.to(q(".t60"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".t72"), { opacity: 1, duration: 0.3 }, "s2");
    tl.to(q(".prim-l"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".pol1, .pol2, .pol-l"), { opacity: 1, duration: 0.3 }, "s2+=0.2");
    tl.to(q(".pcr-extension"), { opacity: 1, duration: 0.15 }, "s2+=0.4");
    tl.to(q(".prim5, .prim7"), { opacity: 0, duration: 0.22 }, "s2+=0.43");
    tl.to(q(".grow1"), { attr: { width: TOTAL }, duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".grow2"), { attr: { x: X0, width: TOTAL }, duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".pol1"), { x: TOTAL - P5_LEN, duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".pol2"), { x: -(TOTAL - P7_LEN), duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".pol-l"), { opacity: 0, duration: 0.2 }, "s2+=0.5");
    tl.to(q(".newr"), { opacity: 1, duration: 0.5 }, "s2+=2.8");
    tl.to(q(".pol-l"), { opacity: 1, duration: 0.3 }, "s2+=2.9");
    tl.to(q(".x2"), { opacity: 1, duration: 0.4 }, "s2+=2.9");
    // 4: doubling
    tl.addLabel("s3");
    tl.to(q(".stage"), { opacity: 0, duration: 0.5 }, "s3");
    tl.to(q(".t72"), { opacity: 0, duration: 0.3 }, "s3");
    animatePcrAmplification(tl, q);
    // 5: the Gene A ratio before and after equal amplification
    tl.addLabel("s4");
    animatePcrProportions(tl, q);
  },
};

// ------------------------------------------------------------------ sequencing by synthesis

const SURF = 318;
/** The lawn of oligos on the flow cell: two kinds side by side, drawn in the colours of P7 (even) and P5 (odd). */
const LAWN_X = Array.from({ length: 32 }, (_, k) => 70 + k * 15);
const OLIGO_H = 18;
/** The strands of a cluster stand on oligos of the P7 kind (their P7 end is at the surface): every second oligo. */
const CL_X = [6, 8, 10, 12, 14, 16, 18].map((k) => LAWN_X[k]!);
/** Where the library strand lands (the middle of the cluster), and the oligo of the other kind its free end bridges to. */
const LAND_X = CL_X[3]!;
const BRIDGE_X = LAWN_X[15]!;
const POL = "#7ad0ff";
/** The enlarged view of the place where the strand lands. */
const INSET = { x: LAND_X + 112, y: 246, r: 46 };
/** The zoom-out illustrates a flow-cell tile. The read-pair count is for the player's eight libraries. */
const TILE = { x: 52, y: 44, w: 496, h: 250 };
const DOTS = (() => {
  const r = rng(41);
  const out: Array<{ x: number; y: number; b: number }> = [];
  for (let gy = 0; gy < 12; gy++) for (let gx = 0; gx < 26; gx++) out.push({ x: TILE.x + 14 + gx * 18.6 + (r() - 0.5) * 9, y: TILE.y + 14 + gy * 20 + (r() - 0.5) * 9, b: Math.floor(r() * 4) });
  return out;
})();
const BASES = ["A", "C", "G", "T"] as const;
/** Read pairs of the eight libraries this class has (libraries.json), in millions; null until the files are in the game. */
function runMillions(): number | null {
  if (!LIBRARY_FILES) return null;
  let n = 0;
  for (const smp of SAMPLES) n += LIBRARY_FILES.libraries[libraryKey(smp)]?.read_pairs ?? 0;
  return n > 0 ? Math.round(n / 1e6) : null;
}
/** Template order from the surface up: P7, index, Read 2 site, insert, Read 1 site, P5 (free end). */
const TEMPLATE: Seg[] = [
  { len: 22, color: REGION.p7 },
  { len: 12, color: REGION.index },
  { len: 22, color: REGION.rd2 },
  { len: 80, color: REGION.insert },
  { len: 22, color: REGION.rd1 },
  { len: 22, color: REGION.p5 },
];
const T_LEN = TEMPLATE.reduce((n, s) => n + s.len, 0);
/**
 * A strand's surface end is the oligo it grew from, so every strand is drawn from the surface up, over its oligo:
 * the copies are as tall as the strand that landed (instructor's note, 2026-11-23).
 */
const FOOT = SURF - 1;
const STRAND_TOP = FOOT - T_LEN;
/** The clip rectangle of a strand that is being built: shut it shows the oligo end only, open the whole strand. */
const GROW_SHUT = { y: SURF - OLIGO_H, height: OLIGO_H + 5 };
const GROW_OPEN = { y: STRAND_TOP - 4, height: SURF + 4 - (STRAND_TOP - 4) };
/** After Read 2 resynthesis the cluster holds the partner strands, anchored at P5 (free end P7). */
const TEMPLATE2: Seg[] = [...TEMPLATE].reverse();
const segTop2 = (i: number) => FOOT - TEMPLATE2.slice(0, i + 1).reduce((n, s) => n + s.len, 0);
const segTop = (i: number) => FOOT - TEMPLATE.slice(0, i + 1).reduce((n, s) => n + s.len, 0);

function VStrand({ x, className, opacity, segs = TEMPLATE }: { x: number; className?: string; opacity?: number; segs?: Seg[] }): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      <SingleBar x={x} y={STRAND_TOP} segments={[...segs].reverse()} vertical width={5} />
    </g>
  );
}

/**
 * A strand that a polymerase builds from its oligo upwards. A clip rectangle (`clip`) uncovers it, so each region
 * appears when it is copied and keeps its size; scaling the strand showed every region from the first frame.
 */
function GrownStrand({ id, x, className, clip, segs, wrap }: { id: string; x: number; className: string; clip: string; segs?: Seg[]; wrap?: string }): ReactElement {
  return (
    <>
      <clipPath id={id}>
        <rect className={clip} x={x - 7} y={GROW_SHUT.y} width={14} height={GROW_SHUT.height} />
      </clipPath>
      <g className={wrap} clipPath={`url(#${id})`}>
        <VStrand x={x} className={className} opacity={0} segs={segs} />
      </g>
    </>
  );
}

type Pt = [number, number];
const pathOf = (pts: Pt[]): string => `M${pts.map((pt) => pt.map((v) => v.toFixed(1)).join(",")).join(" L")}`;
/** n + 1 points at equal distances along a line of points, so that what follows them moves at an even pace. */
function evenPoints(pts: Pt[], n: number): Pt[] {
  const run = [0];
  for (let k = 1; k < pts.length; k++) run.push(run[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]));
  const length = run[run.length - 1]!;
  return Array.from({ length: n + 1 }, (_, j) => {
    const at = (length * j) / n;
    const k = Math.min(pts.length - 1, Math.max(1, run.findIndex((r) => r >= at - 1e-6)));
    const f = (at - run[k - 1]!) / (run[k]! - run[k - 1]! || 1);
    return [pts[k - 1]![0] + (pts[k]![0] - pts[k - 1]![0]) * f, pts[k - 1]![1] + (pts[k]![1] - pts[k - 1]![1]) * f] as Pt;
  });
}

/**
 * Bridges. A strand bends over to the oligo of the other kind three places away; its free end comes down beside that
 * oligo (as the strand that landed lay beside its P7 oligo), BEND_W from its foot. The new strand is built from that
 * oligo along the outside of the bridge, PAIR_GAP away, so it is longer there by PAIR_EXTRA (half a circle).
 */
const BEND_W = BRIDGE_X - 7 - LAND_X;
const PAIR_GAP = 7;
const PAIR_EXTRA = PAIR_GAP * Math.PI;
const BEND_N = 60;
const PIECE = T_LEN / BEND_N;
/** How much of the half circle each of the BEND_N pieces of a strand turns: spread smoothly over its middle `span` units. */
function turnShares(span: number): number[] {
  const turn = Array.from({ length: BEND_N }, (_, i) => {
    const u = (i + 0.5) * PIECE - T_LEN / 2;
    return Math.abs(u) < span / 2 ? 1 + Math.cos((2 * Math.PI * u) / span) : 0;
  });
  const whole = turn.reduce((n, v) => n + v, 0);
  return turn.map((v) => v / whole);
}
/**
 * A strand standing on the oligo at x0, s from 0 (upright) to 1 (a bridge towards `side`). It is drawn as short
 * pieces from the surface, each turned a little further than the one before, so it keeps its length while it bends.
 * With `gap` it is the strand on the outside of a bridge: each piece is longer by its turn times the gap.
 */
function strandPoints(x0: number, side: 1 | -1, s: number, shares: number[], gap = 0): Pt[] {
  let x = x0;
  let y = FOOT;
  let angle = 0; // from straight up
  const pts: Pt[] = [[x, y]];
  for (const share of shares) {
    const step = s * Math.PI * share;
    const len = PIECE + gap * step;
    x += side * Math.sin(angle + step / 2) * len;
    y -= Math.cos(angle + step / 2) * len;
    angle += step;
    pts.push([x, y]);
  }
  return pts;
}
/** The spread of the bend that brings the free end down exactly BEND_W to the side of the foot. */
const TURN = (() => {
  let lo = 10;
  let hi = T_LEN - 2 * OLIGO_H;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (strandPoints(0, 1, 1, turnShares(mid))[BEND_N]![0] < BEND_W) lo = mid;
    else hi = mid;
  }
  return turnShares(lo);
})();
const BEND_STEPS = 24;
/** The shapes of a strand from upright (first) to bridge (last), as paths with the same number of points. */
const bendPaths = (x0: number, side: 1 | -1, gap = 0): string[] => Array.from({ length: BEND_STEPS + 1 }, (_, k) => pathOf(strandPoints(x0, side, k / BEND_STEPS, TURN, gap)));
/** A new strand built on a bridge, from the oligo at x0: its shapes (upright to paired), and the way of its polymerase. */
type Copy = { paths: string[]; pol: Pt[] };
function copyOn(x0: number, side: 1 | -1): Copy {
  const line = strandPoints(x0, side, 1, TURN, PAIR_GAP);
  const fromOligoTop: Pt[] = [[x0, SURF - OLIGO_H], ...line.filter((pt) => Math.abs(pt[0] - x0) > 0.05 || pt[1] < SURF - OLIGO_H - 0.05)];
  return { paths: bendPaths(x0, side, PAIR_GAP), pol: evenPoints(fromOligoTop, 20) };
}
/** The part of a new strand that is its oligo (already there before the polymerase starts), as a share of its length. */
const OLIGO_SHARE = (OLIGO_H - 1) / (T_LEN + PAIR_EXTRA);

/**
 * The strands whose making is drawn in full. The first copy (on the P7 oligo where the strand landed) bends right,
 * then left; its partner (on the P5 oligo three places to the right) is built on the first bridge and then bends
 * right. Two more strands are built on those two bridges of the second round.
 */
const X_LEFT = LAWN_X[9]!;
const X_RIGHT = LAWN_X[18]!;
const FIRST_RIGHT = bendPaths(LAND_X, 1);
const FIRST_LEFT = bendPaths(LAND_X, -1);
const PARTNER = copyOn(BRIDGE_X, -1);
const PARTNER_RIGHT = bendPaths(BRIDGE_X, 1);
const COPY_LEFT = copyOn(X_LEFT, 1);
const COPY_RIGHT = copyOn(X_RIGHT, -1);
const BENT = FIRST_RIGHT[BEND_STEPS]!;
/** The later rounds: which strands of the cluster appear in the third round (w1) and after it (w2). "" = drawn in full above. */
const WAVE_P7 = ["w2", "w1", "w2", "", "w1", "w2", ""];
const WAVE_P5 = ["w2", "", "w1", "w2", "", "w1", "w2"];

/**
 * Where each region lies along a strand, as shares of its length: [start, length]. On the outside of a bridge the
 * insert takes the extra length, so the regions of the two legs stay level.
 */
function regionShares(segs: Seg[], extra = 0): Array<[number, number]> {
  const total = T_LEN + extra;
  let at = 0;
  return segs.map((sg) => {
    const len = sg.len + (sg.color === REGION.insert ? extra : 0);
    const part: [number, number] = [at / total, len / total];
    at += len;
    return part;
  });
}
/** One dash of that length at that place (the path's length counts as 1; the gap is longer than the path). */
const dashOf = ([at, len]: [number, number]) => ({ "stroke-dasharray": `${len.toFixed(4)} 2`, "stroke-dashoffset": (len + 2 - at).toFixed(4) });

/**
 * A strand drawn along a path, with its regions in order from the start of the path: it can bend (the path changes).
 * It looks like a SingleBar: only the two ends of the strand are rounded (drawn first, so the regions between cover
 * the inner caps).
 */
function PathStrand({ d, segs, extra = 0, className, opacity }: { d: string; segs: Seg[]; extra?: number; className?: string; opacity?: number }): ReactElement {
  const parts = regionShares(segs, extra);
  const last = segs.length - 1;
  const order = [0, last, ...segs.map((_, i) => i).filter((i) => i > 0 && i < last)];
  return (
    <g className={className} opacity={opacity}>
      <path d={d} fill="none" stroke={INK} strokeWidth={7.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />
      {order.map((i) => {
        const dash = dashOf(parts[i]!);
        return <path key={i} className={`seg${i}`} d={d} pathLength={1} fill="none" stroke={segs[i]!.color} strokeWidth={5} strokeLinejoin="round" strokeLinecap={i === 0 || i === last ? "round" : "butt"} strokeDasharray={dash["stroke-dasharray"]} strokeDashoffset={dash["stroke-dashoffset"]} />;
      })}
    </g>
  );
}

/**
 * A strand built on a bridge. A mask uncovers it only as far as its polymerase has come (`-draw`); when the two
 * strands come apart the mask is opened (`-whole`) and the strand is free to stand up.
 */
function NewStrand({ name, kind, copy, segs, wrap }: { name: string; kind: string; copy: Copy; segs: Seg[]; wrap?: string }): ReactElement {
  const paired = copy.paths[BEND_STEPS]!;
  return (
    <>
      <mask id={`sbs-${name}`} maskUnits="userSpaceOnUse" x={0} y={0} width={960} height={360}>
        <path className={`${name}-draw`} d={paired} pathLength={1} fill="none" stroke="#ffffff" strokeWidth={12} strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - OLIGO_SHARE} />
        <rect className={`${name}-whole`} x={0} y={0} width={960} height={360} fill="#ffffff" opacity={0} />
      </mask>
      <g className={wrap} mask={`url(#sbs-${name})`}>
        <PathStrand className={`${kind} ${name}`} d={paired} segs={segs} extra={PAIR_EXTRA} opacity={0} />
      </g>
    </>
  );
}

/** The four short lines that show an end paired with an oligo, between x and x + 5. */
function PairTicks({ x }: { x: number }): ReactElement {
  return (
    <>
      {[3, 7, 11, 15].map((dy) => (
        <line key={dy} x1={x} y1={SURF - dy} x2={x + 5} y2={SURF - dy} stroke="#e8ecff" strokeWidth={1.4} />
      ))}
    </>
  );
}

export const sbs: SceneDef = {
  legend: (L) => [...regionLegend(L), { color: "#ffffff", label: L("block", "blocked fluorescent base") }],
  render: (L) => {
    const lawn = LAWN_X;
    const millions = runMillions();
    const yRd1 = segTop(4) + 11; // middle of the Read 1 site
    const yRd2 = segTop(2) + 11;
    const yRd2b = segTop2(3) + 11; // Read 2 site on the partner strands
    return (
      <>
        <Defs />
        <rect x={50} y={SURF} width={500} height={22} rx={5} fill="url(#mk-glass)" stroke="#9fd8ff" strokeWidth={1.4} />
        <Label x={300} y={SURF + 36} size={11} color="#9fd8ff">
          {L("flowcell", "flow cell surface: P5 and P7 oligos")}
        </Label>
        {lawn.map((x, k) => (
          <line key={x} x1={x} y1={SURF} x2={x} y2={SURF - OLIGO_H} stroke={k % 2 ? REGION.p5 : REGION.p7} strokeWidth={4} strokeLinecap="round" />
        ))}
        {/* the library strand lands beside an oligo of the P7 kind: its P7 end pairs with it, base by base */}
        <g className="free">
          <SingleBar x={LAND_X + 7} y={40} segments={[...TEMPLATE].reverse()} vertical width={5} />
        </g>
        <g className="pairs" opacity={0}>
          {[3, 7, 11, 15].map((dy) => (
            <line key={dy} x1={LAND_X + 1} y1={SURF - dy} x2={LAND_X + 6} y2={SURF - dy} stroke="#e8ecff" strokeWidth={1.4} />
          ))}
        </g>
        {/* the same place, enlarged: the strand's P7 end lies along an oligo of the P7 kind, paired base by base */}
        <g className="inset" opacity={0}>
          <line x1={LAND_X + 13} y1={SURF - 10} x2={INSET.x - INSET.r + 6} y2={INSET.y + 16} stroke="#9aa6d6" strokeWidth={1.4} strokeDasharray="4 3" />
          <circle cx={INSET.x} cy={INSET.y} r={INSET.r} fill="#0f1730" stroke="#9fd8ff" strokeWidth={1.8} />
          <rect x={INSET.x - 30} y={INSET.y + 28} width={60} height={7} rx={2} fill="url(#mk-glass)" stroke="#9fd8ff" strokeWidth={1} />
          <line x1={INSET.x - 9} y1={INSET.y + 28} x2={INSET.x - 9} y2={INSET.y - 12} stroke={REGION.p7} strokeWidth={9} strokeLinecap="round" />
          <line x1={INSET.x + 9} y1={INSET.y - 10} x2={INSET.x + 9} y2={INSET.y - 36} stroke={REGION.index} strokeWidth={9} />
          <line x1={INSET.x + 9} y1={INSET.y + 26} x2={INSET.x + 9} y2={INSET.y - 10} stroke={REGION.p7} strokeWidth={9} strokeLinecap="round" />
          {[20, 12, 4, -4].map((dy) => (
            <line key={dy} x1={INSET.x - 4} y1={INSET.y + dy} x2={INSET.x + 4} y2={INSET.y + dy} stroke="#e8ecff" strokeWidth={1.8} />
          ))}
          <Label x={INSET.x + INSET.r + 10} y={INSET.y - 8} size={11.4} color={REGION.p7} anchor="start">
            {L("p7_end", "the strand's P7 end,")}
          </Label>
          <Label x={INSET.x + INSET.r + 10} y={INSET.y + 10} size={11.4} color={REGION.p7} anchor="start">
            {L("p7_oligo", "paired with a P7 oligo")}
          </Label>
        </g>
        {/* the cluster of the later rounds: strands of both kinds, each built from its oligo upwards */}
        {CL_X.map((x, k) => (WAVE_P7[k] ? <GrownStrand key={k} id={`sbs-cl-${k}`} x={x} className={`cl ${WAVE_P7[k]}`} clip={`${WAVE_P7[k]}-clip`} /> : null))}
        {CL_X.map((x, k) => (WAVE_P5[k] ? <GrownStrand key={k} id={`sbs-clb-${k}`} x={x + 15} segs={TEMPLATE2} className={`clb ${WAVE_P5[k]}`} clip={`${WAVE_P5[k]}-clip`} wrap="clb-wrap" /> : null))}
        {/* the first copy: built along the strand that landed (same regions at the same heights). Then it bends over
            until its free P5 end lies along an oligo of the P5 kind: a bridge */}
        <clipPath id="sbs-copy1">
          <rect className="copy1-clip" x={LAND_X - 7} y={GROW_SHUT.y} width={14} height={GROW_SHUT.height} />
        </clipPath>
        <g clipPath="url(#sbs-copy1)">
          <PathStrand className="cl copy1" d={FIRST_RIGHT[0]!} segs={TEMPLATE} opacity={0} />
        </g>
        {/* its partner, built on that bridge from the P5 oligo; then the two strands built on the bridges of the second round */}
        <NewStrand name="copy2" kind="clb" copy={PARTNER} segs={TEMPLATE2} wrap="clb-wrap" />
        <NewStrand name="copy3" kind="clb" copy={COPY_LEFT} segs={TEMPLATE2} wrap="clb-wrap" />
        <NewStrand name="copy4" kind="cl" copy={COPY_RIGHT} segs={TEMPLATE} />
        <g className="pairs2" opacity={0}>
          <PairTicks x={BRIDGE_X - 6} />
        </g>
        <g className="pairs3" opacity={0}>
          <PairTicks x={X_LEFT + 1} />
          <PairTicks x={X_RIGHT - 6} />
        </g>
        {/* Read 2: the strands of the cluster bridge again */}
        <PathStrand className="bridge" d={BENT} segs={TEMPLATE} opacity={0} />
        {CL_X.map((x, k) => (
          <g key={`b${k}`}>
            {/* the partner strands stand on the oligos of the other kind (P5), one step to the right */}
            <GrownStrand id={`sbs-partner-${k}`} x={x + 15} segs={TEMPLATE2} className="partner" clip="partner-clip" />
            <line className="p3" x1={x + 22} y1={yRd2b - 10} x2={x + 22} y2={yRd2b + 12} stroke={REGION.rd2} strokeWidth={4} opacity={0} />
            <line className="g3" x1={x + 22} y1={yRd2b + 12} x2={x + 22} y2={yRd2b + 12 + 78} stroke="#ffffff" strokeWidth={3} strokeDasharray="78" strokeDashoffset="78" opacity={0.9} />
          </g>
        ))}
        <g className="cluster-glow">
          <Glow cx={LAND_X} cy={170} r={96} color="#ffffff" className="flash" />
        </g>
        {/* the enzyme that copies DNA: it starts at an oligo and builds the new strand along the old one */}
        <g className="pol" opacity={0}>
          <Enzyme x={LAND_X} y={SURF - OLIGO_H} r={11} color={POL} seed={6} />
        </g>
        <g className="pol2" opacity={0}>
          <Enzyme x={LAND_X} y={SURF - OLIGO_H} r={11} color={POL} seed={6} />
        </g>
        <g className="pol-name" opacity={0}>
          <Enzyme x={CL_X[6]! + 110} y={150} r={11} color={POL} seed={6} />
          <Label x={CL_X[6]! + 110} y={178} size={11.4} color={POL}>
            {L("polymerase", "DNA polymerase")}
          </Label>
          <Label x={CL_X[6]! + 110} y={195} size={11.4} color="#c3ccd7">
            {L("copies", "made every copy")}
          </Label>
        </g>
        {CL_X.map((x, k) => (
          <g key={k}>
            <line className="p1" x1={x + 7} y1={yRd1 - 10} x2={x + 7} y2={yRd1 + 12} stroke={REGION.rd1} strokeWidth={4} opacity={0} />
            <line className="g1" x1={x + 7} y1={yRd1 + 12} x2={x + 7} y2={yRd1 + 12 + 78} stroke="#ffffff" strokeWidth={3} strokeDasharray="78" strokeDashoffset="78" opacity={0.9} />
            <line className="p2" x1={x + 7} y1={yRd2 - 10} x2={x + 7} y2={yRd2 + 12} stroke={REGION.rd2} strokeWidth={4} opacity={0} />
            <line className="g2" x1={x + 7} y1={yRd2 + 12} x2={x + 7} y2={yRd2 + 24} stroke={REGION.index} strokeWidth={3} strokeDasharray="12" strokeDashoffset="12" />
          </g>
        ))}
        <g className="nuc" opacity={0}>
          {["C", "A", "T", "G"].map((b, k) => (
            <g key={b} transform={`translate(${420 + k * 30} ${120 + (k % 2) * 26})`}>
              <circle r={8} fill={BASE[b]} stroke={INK} strokeWidth={1.4} />
              <rect x={-4} y={-14} width={8} height={5} rx={1.5} fill="#c3ccd7" />
            </g>
          ))}
          <Label x={465} y={186} size={10.5} color="#c3ccd7">
            {L("nucs", "fluorescent bases, each with a removable block")}
          </Label>
        </g>
        <g className="zoom" opacity={0}>
          <rect x={40} y={20} width={520} height={334} fill="#0b1020" />
          <rect x={TILE.x} y={TILE.y} width={TILE.w} height={TILE.h} rx={8} fill="#0a1230" stroke="#9fd8ff" strokeWidth={1.4} />
          {[0, 1, 2].map((f) => (
            <g key={f} className={`zf zf${f}`} opacity={f === 0 ? 1 : 0}>
              {DOTS.map((d, i) => (
                <circle key={i} cx={d.x} cy={d.y} r={3.4} fill={BASE[BASES[(d.b + f * (1 + (i % 3))) % 4]!]} />
              ))}
              <Label x={TILE.x + TILE.w - 10} y={TILE.y - 8} size={11.4} color="#c3ccd7" anchor="end">
                {`${L("cycle", "cycle")} ${f + 1}`}
              </Label>
            </g>
          ))}
          <Label x={TILE.x + 4} y={TILE.y - 8} size={11.4} color="#9fd8ff" anchor="start">
            {L("tile", "a small part of the flow cell: each dot is one cluster")}
          </Label>
          <Label x={TILE.x + TILE.w / 2} y={TILE.y + TILE.h + 24} size={12.2}>
            {millions ? L("clusters_n", "this run: about {n} million clusters, all read at the same time").replace("{n}", String(millions)) : L("clusters", "millions of clusters, all read at the same time")}
          </Label>
          <Label x={TILE.x + TILE.w / 2} y={TILE.y + TILE.h + 44} size={11.4} color="#c3ccd7">
            {L("colour", "the colour of a dot in one cycle = the base its cluster just added")}
          </Label>
        </g>
        {/* each read's title appears with its own step (instructor's note, 2026-11-24), not all three from the start */}
        <Label x={604} y={44} anchor="start" size={12.5} color={REGION.rd1} className="rt-read1" opacity={0}>
          {L("read1", "Read 1")}
        </Label>
        {READ1.split("").map((b, k) => (
          <BaseBox key={k} x={612 + k * 24} y={70} b={b} className={`r1 r1-${k}`} opacity={0} />
        ))}
        <text className="q1" x={602} y={102} fill="#9aa6d6" fontSize={15} fontFamily="ui-monospace, Menlo, monospace" opacity={0}>
          {QUAL1.split("").map((c, k) => (
            <tspan key={k} x={606 + k * 24}>
              {c}
            </tspan>
          ))}
        </text>
        <Label x={604} y={132} anchor="start" size={12.5} color={REGION.index} className="rt-index" opacity={0}>
          {L("indexread", "Index read: which sample?")}
        </Label>
        {/* the index read: the 8 letters of the library's first index (F-SIM-007), drawn like the bases of the other reads */}
        {INDEX1.split("").map((b, k) => (
          <BaseBox key={k} x={612 + k * 24} y={157} b={b} className="ix" opacity={0} />
        ))}
        <Label x={604} y={196} anchor="start" size={12.5} color={REGION.rd2} className="rt-read2" opacity={0}>
          {L("read2", "Read 2 (other end)")}
        </Label>
        {READ2.split("").map((b, k) => (
          <BaseBox key={k} x={612 + k * 24} y={222} b={b} className="r2" opacity={0} />
        ))}
        <g className="files" opacity={0}>
          <Label x={604} y={292} anchor="start" size={12.5}>
            {FILE}
          </Label>
          <FileIcon x={770} y={256} name="…_1.fastq.gz" color={REGION.rd1} />
          <FileIcon x={868} y={256} name="…_2.fastq.gz" color={REGION.rd2} />
        </g>
      </>
    );
  },
  build: (tl, q) => {
    // 1: the strand lands beside an oligo of the P7 kind; its P7 end (blue) pairs with it
    tl.addLabel("s0");
    tl.fromTo(q(".free"), { y: -40, opacity: 0 }, { y: STRAND_TOP - 40, opacity: 1, duration: 1.4, ease: "power2.in" }, "s0");
    tl.to(q(".pairs"), { opacity: 1, duration: 0.4 }, "s0+=1.4");
    tl.to(q(".inset"), { opacity: 1, duration: 0.5 }, "s0+=1.7");
    // 2: bridge amplification. A polymerase copies the strand, starting from the oligo: the copy is fixed to the
    //    surface and the original is washed away. The copy bends over to an oligo of the other kind (a bridge) and is
    //    copied again; and so on, until a cluster of copies stands where one strand landed.
    const up = SURF - OLIGO_H;
    const at = (label: string, t: number) => `${label}+=${t.toFixed(2)}`;
    /** A strand changes shape through the given paths (bending over, or standing up again). */
    const morph = (strand: string, paths: string[], label: string, t: number, duration: number) =>
      tl.to(q(`${strand} path`), { keyframes: paths.slice(1).map((d) => ({ attr: { d }, ease: "none" })), duration, ease: "power1.inOut" }, at(label, t));
    /** A polymerase builds a new strand on a bridge, from the oligo: the end of the new strand is where the polymerase is. */
    const copyBridge = (pol: string, name: string, copy: Copy, label: string, t: number, duration: number) => {
      tl.set(q(pol), { x: copy.pol[0]![0] - LAND_X, y: 0 }, at(label, t));
      tl.to(q(`${pol}, .${name}`), { opacity: 1, duration: 0.2 }, at(label, t));
      tl.to(q(pol), { keyframes: copy.pol.slice(1).map(([x, y]) => ({ x: x - LAND_X, y: y - up, ease: "none" })), duration, ease: "none" }, at(label, t + 0.2));
      // as an attribute: GSAP rounds a CSS length in px to a whole number, and this offset is a share of the path
      tl.to(q(`.${name}-draw`), { attr: { "stroke-dashoffset": 0 }, duration, ease: "none" }, at(label, t + 0.2));
      tl.to(q(pol), { opacity: 0, duration: 0.2 }, at(label, t + 0.2 + duration));
    };
    /** The two strands of a bridge come apart and stand up. The new one, no longer on the outside, takes its own length and regions. */
    const comeApart = (template: string, bridge: string[], name: string, copy: Copy, segs: Seg[], label: string, t: number, duration: number) => {
      tl.set(q(`.${name}-whole`), { opacity: 1 }, at(label, t));
      morph(template, [...bridge].reverse(), label, t, duration);
      morph(`.${name}`, [...copy.paths].reverse(), label, t, duration);
      regionShares(segs).forEach((part, i) => tl.to(q(`.${name} .seg${i}`), { attr: dashOf(part), duration, ease: "power1.inOut" }, at(label, t)));
    };

    // 2: a bridge forms. A polymerase copies the strand, starting from the oligo: the copy is fixed to the surface
    //    and the original is washed away. The copy bends over to an oligo of the other kind and is copied in turn.
    tl.addLabel("s1");
    tl.to(q(".inset"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".pol, .copy1"), { opacity: 1, duration: 0.3 }, "s1");
    // the copy is uncovered from the oligo upwards, just under the polymerase: region after region, up to the template's end
    tl.to(q(".copy1-clip"), { attr: GROW_OPEN, duration: 1.3, ease: "none" }, "s1+=0.3");
    tl.to(q(".pol"), { y: STRAND_TOP - up, duration: 1.3, ease: "none" }, "s1+=0.3");
    tl.to(q(".free, .pairs"), { opacity: 0, duration: 0.4 }, "s1+=1.7");
    tl.to(q(".pol"), { opacity: 0, duration: 0.2 }, "s1+=1.8");
    // the copy bends over, slowly enough to follow: its free end swings down beside an oligo of the P5 kind and pairs with it
    tl.set(q(".copy1-clip"), { attr: { x: 0, y: 0, width: 960, height: 360 } }, "s1+=2.2");
    morph(".copy1", FIRST_RIGHT, "s1", 2.2, 2.4);
    tl.to(q(".pairs2"), { opacity: 1, duration: 0.4 }, "s1+=4.6");
    copyBridge(".pol", "copy2", PARTNER, "s1", 5.2, 2.0);
    tl.to(q(".pol-name"), { opacity: 1, duration: 0.4 }, "s1+=7.6");

    // 3: clusters grow. The two strands come apart and stand up, each on its own oligo; both bend over again, to
    //    other oligos, and are copied: four strands. The later rounds are shown as new strands only.
    tl.addLabel("s2");
    tl.to(q(".pairs2"), { opacity: 0, duration: 0.3 }, "s2");
    comeApart(".copy1", FIRST_RIGHT, "copy2", PARTNER, TEMPLATE2, "s2", 0.2, 1.5);
    morph(".copy1", FIRST_LEFT, "s2", 2.1, 2.0);
    morph(".copy2", PARTNER_RIGHT, "s2", 2.1, 2.0);
    tl.to(q(".pairs3"), { opacity: 1, duration: 0.4 }, "s2+=4.1");
    copyBridge(".pol", "copy3", COPY_LEFT, "s2", 4.6, 1.8);
    copyBridge(".pol2", "copy4", COPY_RIGHT, "s2", 4.6, 1.8);
    tl.to(q(".pairs3"), { opacity: 0, duration: 0.3 }, "s2+=6.8");
    comeApart(".copy1", FIRST_LEFT, "copy3", COPY_LEFT, TEMPLATE2, "s2", 7.0, 1.3);
    comeApart(".copy2", PARTNER_RIGHT, "copy4", COPY_RIGHT, TEMPLATE, "s2", 7.0, 1.3);
    // the four strands stand for a moment (one, two, four) before the later rounds fill the cluster
    for (const [wave, t, each] of [["w1", 9.0, 0.12], ["w2", 10.1, 0.08]] as const) {
      tl.to(q(`.${wave}`), { opacity: 1, duration: 0.2, stagger: each }, at("s2", t));
      tl.to(q(`.${wave}-clip`), { attr: GROW_OPEN, duration: 0.7, ease: "none", stagger: each }, at("s2", t));
    }

    // 4: one kind stays. The strands that stand on oligos of the P5 kind are cut off and washed away.
    tl.addLabel("s3");
    tl.to(q(".pol-name"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".clb-wrap"), { y: -34, opacity: 0, duration: 1.0, ease: "power1.in", stagger: 0.08 }, "s3+=0.5");

    // 5: Read 1, the first base
    tl.addLabel("s4");
    tl.to(q(".p1"), { opacity: 1, duration: 0.5 }, "s4");
    tl.to(q(".rt-read1"), { opacity: 1, duration: 0.4 }, "s4");
    tl.to(q(".nuc"), { opacity: 1, duration: 0.4 }, "s4+=0.4");
    flash(tl, q, 0, "s4+=1.0");
    tl.addLabel("s5");
    for (let k = 1; k < READ1.length; k++) flash(tl, q, k, `s5+=${(k - 1) * 0.32}`, 0.28);
    tl.to(q(".g1"), { strokeDashoffset: 0, duration: (READ1.length - 1) * 0.32, ease: "none" }, "s5");
    tl.to(q(".q1"), { opacity: 1, duration: 0.5 }, `s5+=${READ1.length * 0.32}`);
    // 7: zoom out: one tile of the flow cell, every dot a cluster, all read in the same cycle
    tl.addLabel("s6");
    tl.to(q(".zoom"), { opacity: 1, duration: 0.6 }, "s6");
    tl.to(q(".zf0"), { opacity: 0, duration: 0.25 }, "s6+=1.5");
    tl.to(q(".zf1"), { opacity: 1, duration: 0.25 }, "s6+=1.5");
    tl.to(q(".zf1"), { opacity: 0, duration: 0.25 }, "s6+=2.6");
    tl.to(q(".zf2"), { opacity: 1, duration: 0.25 }, "s6+=2.6");
    // 8: the index read
    tl.addLabel("s7");
    tl.to(q(".zoom"), { opacity: 0, duration: 0.5 }, "s7");
    tl.to(q(".p1, .g1, .nuc"), { opacity: 0, duration: 0.4 }, "s7");
    tl.to(q(".p2"), { opacity: 1, duration: 0.4 }, "s7+=0.5");
    tl.to(q(".rt-index"), { opacity: 1, duration: 0.4 }, "s7+=0.5");
    tl.to(q(".g2"), { strokeDashoffset: 0, duration: 1.4, ease: "none" }, "s7+=0.9");
    tl.to(q(".ix"), { opacity: 1, duration: 0.2, stagger: 0.22 }, "s7+=0.9");
    // 9: Read 2 resynthesis: each strand bridges again to a P5 oligo, its partner is rebuilt, the original is cut away
    tl.addLabel("s8");
    tl.to(q(".p2, .g2"), { opacity: 0, duration: 0.3 }, "s8");
    tl.to(q(".bridge"), { opacity: 1, duration: 0.4 }, "s8+=0.3");
    tl.to(q(".partner"), { opacity: 1, duration: 0.2, stagger: { each: 0.08, from: "center" } }, "s8+=0.7");
    tl.to(q(".partner-clip"), { attr: GROW_OPEN, duration: 0.6, ease: "none", stagger: { each: 0.08, from: "center" } }, "s8+=0.7");
    tl.to(q(".bridge"), { opacity: 0, duration: 0.3 }, "s8+=1.1");
    tl.to(q(".cl"), { opacity: 0, duration: 0.5 }, "s8+=1.6");
    tl.to(q(".p3"), { opacity: 1, duration: 0.4 }, "s8+=2.2");
    tl.to(q(".rt-read2"), { opacity: 1, duration: 0.4 }, "s8+=2.2");
    tl.to(q(".g3"), { strokeDashoffset: 0, duration: 2.0, ease: "none" }, "s8+=2.6");
    tl.to(q(".r2"), { opacity: 1, duration: 0.18, stagger: 0.15 }, "s8+=2.6");
    tl.to(q(".files"), { opacity: 1, duration: 0.6 }, "s8+=4.8");
  },
};

function flash(tl: gsap.core.Timeline, q: (s: string) => Element[], k: number, at: string, dur = 0.6): void {
  const b = READ1[k]!;
  tl.set(q(".flash"), { attr: { fill: BASE[b] } }, at);
  tl.to(q(".flash"), { opacity: 0.6, duration: dur / 2, yoyo: true, repeat: 1 }, at);
  tl.to(q(`.r1-${k}`), { opacity: 1, duration: dur / 2 }, at);
}

// ------------------------------------------------------------------ adapter read-through

/** The read of HM27_sensitive_rep1_1 with the shortest insert among the examples (content/data/fastq/adapter_reads.json): insert bases, then the adapter. */
const RT_READ = ADAPTER_READS?.files[`${PRACTICE_LIBRARY}_1`]?.examples[0];
const INSERT_BASES = RT_READ ? RT_READ.seq.slice(0, RT_READ.adapter_at) : "GGAGGTAAGCTCCGTGGGCCTCTCCGGACTGTCATACTCA";
const ADAPTER = "AGATCGGAAGAGC"; // start of the TruSeq read-through sequence (F-LIB-015, F-TRIM-002)
const LETTER = 8; // px per base in this scene
const INS_W = INSERT_BASES.length * LETTER + 8;
const AD_W = ADAPTER.length * LETTER + 8;
const RT_SEGS: Seg[] = [
  { len: 60, color: REGION.p5 },
  { len: 60, color: REGION.rd1 },
  { len: INS_W, color: REGION.insert },
  { len: AD_W, color: REGION.rd2 },
  { len: 30, color: REGION.index },
  { len: 60, color: REGION.p7 },
];
const RT_TOTAL = RT_SEGS.reduce((n, s) => n + s.len, 0);
const RX0 = (960 - RT_TOTAL) / 2;
const READ_W = INS_W + AD_W - 4; // Read 1 runs through the insert and on into the adapter

/**
 * The two drawings at the top, at one scale (2.5 units per base; adapters about as long as in a TruSeq-type library):
 * the usual case, an insert longer than the 100 bases read, and right below it the same molecule with a short insert
 * (instructor's note, 2026-11-24). There the 100 bases end in the adapter.
 */
const PER_BASE = 2.5;
const LEFT_AD: Seg[] = [
  { len: 60, color: REGION.p5 },
  { len: 85, color: REGION.rd1 },
];
const RIGHT_AD: Seg[] = [
  { len: 85, color: REGION.rd2 },
  { len: 20, color: REGION.index },
  { len: 55, color: REGION.p7 },
];
const LEFT_W = LEFT_AD.reduce((n, sg) => n + sg.len, 0);
const LONG_SEGS: Seg[] = [...LEFT_AD, { len: 440, color: REGION.insert }, ...RIGHT_AD];
const MID_INS = INSERT_BASES.length * PER_BASE;
const MID_SEGS: Seg[] = [...LEFT_AD, { len: MID_INS, color: REGION.insert }, ...RIGHT_AD];
const LONG_TOTAL = LONG_SEGS.reduce((n, sg) => n + sg.len, 0);
const LX0 = (960 - LONG_TOTAL) / 2;
const LONG_READ = 100 * PER_BASE; // the 100 bases read, at this scale
/** How far the second drawing sits below the first; it moves up into the first one's place when the close-up comes. */
const MID_DY = 120;

/** The same read as a FASTQ record, before and after trimming (the last step). */
const RT_HEADER = RT_READ?.header ?? "@A00001:1:H7SIMDSXX:1:1101:3064:1438 1:N:0:CCGCGGTT+CTAGCGCT";
const RT_SEQ = RT_READ?.seq ?? INSERT_BASES + ADAPTER;
const RT_QUAL = RT_READ?.qual ?? "F".repeat(RT_SEQ.length);
const FQ = { w: 458, h: 132, y: 112, ch: 7.8, font: 13, left: 14, right: 488 };
/** Characters of a record line that fit in a block; a longer line ends in "…". */
const FQ_CHARS = Math.floor((FQ.w - 24) / FQ.ch) - 1;
const ADAPTER_INK = "#d9c2ff"; // the adapter's bases in the raw record: the Read 2 site's purple, lighter

/** One FASTQ record in a box: name, bases, "+", quality characters. Bases and qualities from `cut` on belong to the adapter. */
function FastqRecord({ x, title, count, seq, qual, cut, className }: { x: number; title: string; count: string; seq: string; qual: string; cut: number; className: string }): ReactElement {
  const clip = (t: string) => (t.length > FQ_CHARS ? `${t.slice(0, FQ_CHARS)}…` : t);
  const tx = x + 12;
  const line = (k: number) => FQ.y + 26 + k * 26;
  const mono = { style: { fontFamily: "ui-monospace, Menlo, Consolas, monospace" }, fontSize: FQ.font } as const;
  const shown = Math.min(seq.length, FQ_CHARS);
  const adapterChars = Math.max(0, shown - cut);
  return (
    <g className={className} opacity={0}>
      <Label x={x + 4} y={FQ.y - 12} anchor="start" size={12.5} color="#cfe0ff">
        {title}
      </Label>
      <rect x={x} y={FQ.y} width={FQ.w} height={FQ.h} rx={8} fill="#05070f" stroke="#2c3a6e" strokeWidth={1.4} />
      {adapterChars > 0 &&
        [1, 3].map((k) => <rect key={k} className="fq-adapter-bg" x={tx + cut * FQ.ch - 2} y={line(k) - 14} width={(adapterChars + (seq.length > shown ? 1 : 0)) * FQ.ch + 4} height={19} rx={4} fill={REGION.rd2} fillOpacity={0.22} />)}
      <text x={tx} y={line(0)} fill="#9aa6d6" {...mono}>
        {clip(RT_HEADER)}
      </text>
      <text className="fq-seq" y={line(1)} fontWeight={700} textAnchor="middle" {...mono}>
        {seq
          .slice(0, shown)
          .split("")
          .map((c, i) => (
            <tspan key={i} x={tx + (i + 0.5) * FQ.ch} fill={i >= cut ? ADAPTER_INK : "#dfe8f5"} className={i >= cut ? "fq-adapter" : undefined}>
              {c}
            </tspan>
          ))}
        {seq.length > shown && (
          <tspan x={tx + (shown + 0.5) * FQ.ch} fill={ADAPTER_INK}>
            …
          </tspan>
        )}
      </text>
      <text x={tx} y={line(2)} fill="#9aa6d6" {...mono}>
        +
      </text>
      <text className="fq-qual" y={line(3)} textAnchor="middle" {...mono}>
        {qual
          .slice(0, shown)
          .split("")
          .map((c, i) => (
            <tspan key={i} x={tx + (i + 0.5) * FQ.ch} fill={i >= cut ? ADAPTER_INK : "#c8d2e8"}>
              {c}
            </tspan>
          ))}
        {qual.length > shown && (
          <tspan x={tx + (shown + 0.5) * FQ.ch} fill={ADAPTER_INK}>
            …
          </tspan>
        )}
      </text>
      <Label x={x + 4} y={FQ.y + FQ.h + 22} anchor="start" size={12.5} color={cut < seq.length ? REGION.rd2 : REGION.insert}>
        {count}
      </Label>
    </g>
  );
}

// ------------------------------------------------------------------ trimming many reads (steps 6–10 of the read-through scene)

/**
 * Six made-up reads, whole (100 bases), each with its quality bars (instructor's note on the single route,
 * 2026-11-25: merge the trimming scene into this one; show clear poor 3′ ends on some reads; cut in Trim Galore's
 * order: quality, then adapter, then reads now too short). The cuts are trimRead's, Trim Galore's rules.
 */
const TR = { left: 92, top: 98, row: 40, cw: 8, font: 12.5 };
const TR_ROWS = TRIM_EXAMPLES.map((r) => ({ ...r, t: trimRead(r.seq, r.qual) }));
type TrRow = (typeof TR_ROWS)[number];
const trX = (i: number) => TR.left + i * TR.cw;
const trQ = (c: string) => c.charCodeAt(0) - 33;
const trColor = (c: string) => (trQ(c) >= 30 ? "#7bd389" : trQ(c) >= 20 ? "#f7c948" : "#ff7a7a");
/** Bar height also encodes quality, so colour is not the only signal. */
const trHeight = (c: string) => 1.5 + (Math.min(Math.max(trQ(c), 0), 41) / 41) * 10;
const TR_INK = "#dfe8f5";
/** Tint behind the poor 3′ ends: the red of the quality key. */
const TR_LOW = "#ff7a7a";
/** Strike line left over a cut part, which stays as a faded ghost so students can see what went. */
const TR_STRIKE = "#ff9f9f";

/** Letters and quality bars of bases [a, b) of one read. */
function TrPart({ r, y, a, b, ink }: { r: TrRow; y: number; a: number; b: number; ink: string }): ReactElement {
  const idx = Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
  return (
    <>
      <text y={y} fontSize={TR.font} fontWeight={700} textAnchor="middle" style={{ fontFamily: "ui-monospace, Menlo, Consolas, monospace" }}>
        {idx.map((i) => (
          <tspan key={i} x={trX(i) + TR.cw / 2} fill={ink}>
            {r.seq[i]}
          </tspan>
        ))}
      </text>
      {idx.map((i) => (
        <rect key={i} x={trX(i) + 0.6} y={y + 16 - trHeight(r.qual[i]!)} width={TR.cw - 1.2} height={trHeight(r.qual[i]!)} fill={trColor(r.qual[i]!)} />
      ))}
    </>
  );
}

/** A small pair of scissors over a cut, with a dashed line through the read. */
function TrScissors({ x, y, className }: { x: number; y: number; className: string }): ReactElement {
  return (
    <g className={className} opacity={0} transform={`translate(${x} ${y})`}>
      <line x1={0} y1={-14} x2={0} y2={20} stroke="#ff5f5f" strokeWidth={1.6} strokeDasharray="3 2" />
      <g transform="translate(0 -22)" fill="none" stroke="#ff5f5f" strokeWidth={1.5}>
        <circle cx={-3} cy={-3} r={2.4} />
        <circle cx={3} cy={-3} r={2.4} />
        <line x1={-1.6} y1={-1.2} x2={3.6} y2={6.5} />
        <line x1={1.6} y1={-1.2} x2={-3.6} y2={6.5} />
      </g>
    </g>
  );
}

function TrimMany({ L }: { L: L }): ReactElement {
  const chips = [L("tr_step1", "1 · quality"), L("tr_step2", "2 · adapter"), L("tr_step3", "3 · length")];
  const key = [
    { color: "#7bd389", label: L("q30", "quality ≥ 30") },
    { color: "#f7c948", label: L("q20", "quality 20–29") },
    { color: "#ff7a7a", label: L("qlow", "quality < 20") },
  ];
  return (
    <g className="multi" opacity={0}>
      <Label x={TR.left} y={26} anchor="start" size={13} color="#cfe0ff">
        {L("tr_title", "six made-up reads, 100 bases each; under each base, its quality")}
      </Label>
      {key.map((k, i) => (
        <g key={k.label}>
          <rect x={TR.left + i * 130} y={42} width={12} height={12} rx={2} fill={k.color} />
          <Label x={TR.left + i * 130 + 18} y={52} anchor="start" size={11.5} color="#9aa6d6">
            {k.label}
          </Label>
        </g>
      ))}
      {chips.map((c, i) => (
        <g key={c} className={`tr-chip tr-chip${i}`} opacity={0.3}>
          <rect x={590 + i * 104} y={36} width={96} height={24} rx={12} fill="#16213c" stroke="#ff9f9f" strokeWidth={1.6} />
          <Label x={638 + i * 104} y={53} size={12} color="#ffd1d1">
            {c}
          </Label>
        </g>
      ))}
      {TR_ROWS.map((r, i) => {
        const y = TR.top + i * TR.row;
        const hasLow = r.t.afterQuality < r.seq.length;
        const hasAd = r.t.adapterAt !== null;
        return (
          <g key={i} className={`tr-row tr-row${i}`}>
            <Label x={TR.left - 12} y={y} anchor="end" size={11.5} color="#9aa6d6">
              {L("tr_read", "#{n}").replace("{n}", String(i + 1))}
            </Label>
            <TrPart r={r} y={y} a={0} b={r.t.keep} ink={TR_INK} />
            {hasAd && (
              <g className={`tr-ad tr-ad${i}`}>
                <rect className="tr-adhl" x={trX(r.t.keep) - 1} y={y - 12} width={(r.t.afterQuality - r.t.keep) * TR.cw + 2} height={30} rx={3} fill={REGION.rd2} fillOpacity={0.3} opacity={0} />
                <TrPart r={r} y={y} a={r.t.keep} b={r.t.afterQuality} ink={TR_INK} />
              </g>
            )}
            {hasLow && (
              <g className={`tr-lq tr-lq${i}`}>
                <rect className="tr-lqhl" x={trX(r.t.afterQuality) - 1} y={y - 12} width={(r.seq.length - r.t.afterQuality) * TR.cw + 2} height={30} rx={3} fill={TR_LOW} fillOpacity={0.22} opacity={0} />
                <TrPart r={r} y={y} a={r.t.afterQuality} b={r.seq.length} ink={TR_INK} />
              </g>
            )}
            {/* the adapter's strike line keeps its purple, so the caption's "(purple)" still holds once the part is a ghost */}
            {hasAd && <line className={`tr-x tr-adx${i}`} x1={trX(r.t.keep)} y1={y - 4} x2={trX(r.t.afterQuality)} y2={y - 4} stroke={REGION.rd2} strokeWidth={2} opacity={0} />}
            {hasLow && <line className={`tr-x tr-lqx${i}`} x1={trX(r.t.afterQuality)} y1={y - 4} x2={trX(r.seq.length)} y2={y - 4} stroke={TR_STRIKE} strokeWidth={1.6} opacity={0} />}
            {hasLow && <TrScissors x={trX(r.t.afterQuality)} y={y - 4} className={`tr-scq tr-scq${i}`} />}
            {hasAd && <TrScissors x={trX(r.t.keep)} y={y - 4} className={`tr-sca tr-sca${i}`} />}
            {r.t.tooShort && (
              <g className="tr-short" opacity={0}>
                <line x1={TR.left - 4} y1={y - 4} x2={trX(r.t.keep) + 4} y2={y - 4} stroke="#ff5f5f" strokeWidth={2.2} />
                <Label x={trX(r.t.keep) + 14} y={y} anchor="start" size={12} color="#ff9f9f">
                  {L("tr_short", "{n} bases left: under 20, so the pair is removed").replace("{n}", String(r.t.keep))}
                </Label>
              </g>
            )}
          </g>
        );
      })}
      <g className="tr-files" opacity={0}>
        <FileIcon x={200} y={286} name="…_1_val_1.fq.gz" color={REGION.insert} />
        <FileIcon x={460} y={286} name="…_1.fastq.gz_trimming_report.txt" color="#9aa6d6" />
        <FileIcon x={720} y={286} name="…_1_val_1_fastqc.html" color="#ffd166" />
      </g>
    </g>
  );
}

/** Steps 6–10: the six reads, then Trim Galore's three steps in order, then the new files. Starts at label `s5`. */
/** Opacity of a cut part left on screen as a ghost. */
const GHOST = 0.3;

function buildTrimMany(tl: Parameters<SceneDef["build"]>[0], q: Q): void {
  tl.addLabel("s5");
  tl.to(q(".fq"), { opacity: 0, duration: 0.4 }, "s5");
  tl.to(q(".multi"), { opacity: 1, duration: 0.4 }, "s5+=0.4");
  tl.from(q(".tr-row"), { opacity: 0, x: -20, duration: 0.4, stagger: 0.12 }, "s5+=0.5");
  // step 1 of Trim Galore: the poor 3′ ends
  tl.addLabel("s6");
  tl.to(q(".tr-chip0"), { opacity: 1, duration: 0.3 }, "s6");
  tl.to(q(".tr-lqhl"), { opacity: 1, duration: 0.5 }, "s6+=0.2");
  TR_ROWS.forEach((r, i) => {
    if (r.t.afterQuality >= r.seq.length) return;
    const at = `s6+=${(1.0 + i * 0.3).toFixed(2)}`;
    tl.to(q(`.tr-scq${i}`), { opacity: 1, duration: 0.2 }, at);
    // the cut part stays as a faded, struck-through ghost until the new file is written
    tl.to(q(`.tr-lq${i}`), { opacity: GHOST, duration: 0.5 }, `${at}+=0.3`);
    tl.to(q(`.tr-lqx${i}`), { opacity: 1, duration: 0.3 }, `${at}+=0.5`);
    tl.to(q(`.tr-scq${i}`), { opacity: 0, duration: 0.2 }, `${at}+=0.8`);
  });
  // step 2: the adapter, from where it starts (also a single final A)
  tl.addLabel("s7");
  tl.to(q(".tr-chip0"), { opacity: 0.55, duration: 0.3 }, "s7");
  tl.to(q(".tr-chip1"), { opacity: 1, duration: 0.3 }, "s7");
  tl.to(q(".tr-adhl"), { opacity: 1, duration: 0.5 }, "s7+=0.2");
  TR_ROWS.forEach((r, i) => {
    if (r.t.adapterAt === null) return;
    const at = `s7+=${(1.0 + i * 0.3).toFixed(2)}`;
    tl.to(q(`.tr-sca${i}`), { opacity: 1, duration: 0.2 }, at);
    tl.to(q(`.tr-ad${i}`), { opacity: GHOST, duration: 0.5 }, `${at}+=0.3`);
    tl.to(q(`.tr-adx${i}`), { opacity: 1, duration: 0.3 }, `${at}+=0.5`);
    tl.to(q(`.tr-sca${i}`), { opacity: 0, duration: 0.2 }, `${at}+=0.8`);
  });
  // step 3: a read now under 20 bases goes, with its mate
  tl.addLabel("s8");
  tl.to(q(".tr-chip1"), { opacity: 0.55, duration: 0.3 }, "s8");
  tl.to(q(".tr-chip2"), { opacity: 1, duration: 0.3 }, "s8");
  // the too-short read's ghosts go first: its label is written over where they were
  TR_ROWS.forEach((r, i) => {
    if (r.t.tooShort) tl.to(q(`.tr-lq${i}, .tr-ad${i}, .tr-lqx${i}, .tr-adx${i}`), { opacity: 0, duration: 0.3 }, "s8");
  });
  tl.to(q(".tr-short"), { opacity: 1, duration: 0.4 }, "s8+=0.4");
  // the new files hold only the kept bases: the ghosts go, and removed pairs leave no gap
  tl.addLabel("s9");
  tl.to(q(".tr-lq, .tr-ad, .tr-x"), { opacity: 0, duration: 0.4 }, "s9");
  let written = 0;
  TR_ROWS.forEach((r, i) => {
    if (r.t.tooShort) {
      tl.to(q(`.tr-row${i}`), { opacity: 0, duration: 0.4 }, "s9");
      return;
    }
    if (written !== i) tl.to(q(`.tr-row${i}`), { y: (written - i) * TR.row, duration: 0.6, ease: "power2.inOut" }, "s9+=0.3");
    written++;
  });
  tl.to(q(".tr-chip"), { opacity: 0.3, duration: 0.3 }, "s9");
  tl.to(q(".tr-files"), { opacity: 1, duration: 0.6 }, "s9+=0.6");
}

export const readthrough: SceneDef = {
  render: (L) => {
    const insertStart = RX0 + 120;
    const letterX = (k: number) => insertStart + 4 + k * LETTER;
    const longIns = LX0 + LEFT_W;
    const readEnd = letterX(INSERT_BASES.length + ADAPTER.length) + 2;
    const cutX = letterX(INSERT_BASES.length) - 4;
    const nBases = (n: number) => L("n_bases", "{n} bases").replace("{n}", String(n));
    return (
      <>
        <Defs />
        {/* the usual case: the insert is longer than the read */}
        <g className="long">
          <Label x={LX0} y={30} anchor="start" size={13.5} color="#cfe0ff">
            {L("usual", "most fragments: the insert is longer than the read")}
          </Label>
          <SingleBar x={LX0} y={98} segments={LONG_SEGS} width={7} />
          <SingleBar x={LX0} y={110} segments={shadeSegs(LONG_SEGS, -0.25)} width={7} />
          <Primer x={longIns - 46} y={82} len={40} color={REGION.rd1} dir={1} className="lp" opacity={0} />
          <line className="longline" x1={longIns} y1={82} x2={longIns + LONG_READ} y2={82} stroke="#ffffff" strokeWidth={3.5} strokeDasharray={LONG_READ} strokeDashoffset={LONG_READ} />
          <g className="ruler" opacity={0}>
            <path d={`M${longIns},66 v-8 h${LONG_READ} v8`} fill="none" stroke="#ffd84d" strokeWidth={1.8} />
            <Label x={longIns + LONG_READ / 2} y={52} size={13} color="#ffd84d">
              {L("hundred", "the 100 bases read")}
            </Label>
            <line x1={longIns + LONG_READ} y1={70} x2={longIns + LONG_READ} y2={118} stroke="#ffd84d" strokeWidth={1.6} strokeDasharray="4 3" />
            <Label x={longIns + LONG_READ + 12} y={86} anchor="start" size={13} color={REGION.insert}>
              {L("ends_inside", "the read ends inside the insert")}
            </Label>
          </g>
        </g>

        {/* the same drawing with a short insert, right below: the 100 bases read reach into the adapter */}
        <g className="mid" opacity={0}>
          <Label x={LX0} y={30 + MID_DY} anchor="start" size={13.5} color="#cfe0ff">
            {L("shorter", "some fragments: the insert is shorter than the read")}
          </Label>
          <SingleBar x={LX0} y={98 + MID_DY} segments={MID_SEGS} width={7} />
          <SingleBar x={LX0} y={110 + MID_DY} segments={shadeSegs(MID_SEGS, -0.25)} width={7} />
          {/* the part of the read that lies in the adapter */}
          <rect className="over" x={longIns + MID_INS} y={90 + MID_DY} width={LONG_READ - MID_INS} height={28} rx={5} fill={REGION.rd2} fillOpacity={0.22} stroke={REGION.rd2} strokeWidth={1.8} opacity={0} />
          <Primer x={longIns - 46} y={82 + MID_DY} len={40} color={REGION.rd1} dir={1} className="mp" opacity={0} />
          <line className="midline" x1={longIns} y1={82 + MID_DY} x2={longIns + LONG_READ} y2={82 + MID_DY} stroke="#ffffff" strokeWidth={3.5} strokeDasharray={LONG_READ} strokeDashoffset={LONG_READ} />
          <g className="mruler" opacity={0}>
            <path d={`M${longIns},${66 + MID_DY} v-8 h${LONG_READ} v8`} fill="none" stroke="#ffd84d" strokeWidth={1.8} />
            <Label x={longIns + LONG_READ / 2} y={52 + MID_DY} size={13} color="#ffd84d">
              {L("hundred", "the 100 bases read")}
            </Label>
            <line x1={longIns + MID_INS} y1={70 + MID_DY} x2={longIns + MID_INS} y2={124 + MID_DY} stroke={REGION.insert} strokeWidth={1.6} strokeDasharray="4 3" />
            <Label x={longIns + LONG_READ + 34} y={86 + MID_DY} anchor="start" size={13} color={REGION.rd2}>
              {L("runs_into", "the read runs on into the adapter")}
            </Label>
          </g>
        </g>

        {/* the close-up of that short insert, base by base */}
        <g className="detail">
          <g className="short" opacity={0}>
            <Label x={RX0} y={154} anchor="start" size={13.5} color="#cfe0ff">
              {L("special", "this fragment: an insert of only {n} bases").replace("{n}", String(INSERT_BASES.length))}
            </Label>
            <SingleBar x={RX0} y={254} segments={RT_SEGS} width={7} />
            <SingleBar x={RX0} y={268} segments={shadeSegs(RT_SEGS, -0.25)} width={7} />
            <Rungs x={RX0} y0={254} y1={268} n={Math.floor(RT_TOTAL / 7)} />
            <LibraryTags x={RX0} y={322} L={L} segs={RT_SEGS.map((sg, i) => ({ ...sg, key: LIBRARY[i]!.key }))} />
          </g>
          <Primer x={RX0 + 64} y={238} len={52} color={REGION.rd1} dir={1} className="rp" opacity={0} />
          <line className="readline" x1={insertStart} y1={238} x2={insertStart + READ_W} y2={238} stroke="#ffffff" strokeWidth={3.5} strokeDasharray={READ_W} strokeDashoffset={READ_W} />
          {INSERT_BASES.split("").map((b, k) => (
            <text key={k} className="ib" x={letterX(k)} y={206} fill={BASE[b]} fontSize={13.5} fontWeight={800} fontFamily="ui-monospace, Menlo, monospace" opacity={0}>
              {b}
            </text>
          ))}
          {ADAPTER.split("").map((b, k) => (
            <text key={k} className="ab" x={letterX(INSERT_BASES.length + k)} y={206} fill={REGION.rd2} fontSize={13.5} fontWeight={800} fontFamily="ui-monospace, Menlo, monospace" opacity={0}>
              {b}
            </text>
          ))}
          {/* the read goes on to base 100, further into the adapter: drawn faded */}
          <g className="onward" opacity={0}>
            <line x1={readEnd} y1={201} x2={900} y2={201} stroke={REGION.rd2} strokeWidth={3} strokeDasharray="3 6" opacity={0.6} />
            <Label x={904} y={224} anchor="end" size={12} color={REGION.rd2}>
              {L("to_100", "… and on, to base 100")}
            </Label>
          </g>
          <Label x={letterX(0) - 6} y={184} anchor="start" size={12.5} className="rlab" opacity={0}>
            {L("read1", "Read 1 →")}
          </Label>
          <rect className="hl" x={cutX} y={190} width={ADAPTER.length * LETTER + 6} height={22} rx={5} fill="none" stroke={REGION.rd2} strokeWidth={2} opacity={0} />
          <Label x={letterX(INSERT_BASES.length) + ADAPTER.length * (LETTER / 2)} y={184} size={12.5} className="hl" opacity={0} color={REGION.rd2}>
            {L("adapter_seq", "adapter sequence (Read 2 site)")}
          </Label>
          {/* The scissors start above the place of the cut and come down onto the letters. The outer group holds their
              place; the inner one is animated (animating the placed group itself replaced its place: they flew upwards). */}
          <g transform={`translate(${cutX} 150)`}>
            <g className="scissors" opacity={0}>
              <circle cx={-7} cy={-10} r={6} fill="none" stroke="#e05a5a" strokeWidth={3} />
              <circle cx={7} cy={-10} r={6} fill="none" stroke="#e05a5a" strokeWidth={3} />
              <line x1={-4} y1={-5} x2={6} y2={22} stroke="#dfe6ee" strokeWidth={3} />
              <line x1={4} y1={-5} x2={-6} y2={22} stroke="#dfe6ee" strokeWidth={3} />
            </g>
          </g>
          <Tag x={letterX(INSERT_BASES.length / 2)} y={182} text={L("trimmed", "trimmed read")} color={REGION.insert} className="tr" opacity={0} size={12.5} />
        </g>

        {/* the same read in the two files */}
        <FastqRecord className="fq fq-raw" x={FQ.left} title={`${L("raw_file", "before trimming")}: ${FILE}_1.fastq.gz`} count={nBases(RT_SEQ.length)} seq={RT_SEQ} qual={RT_QUAL} cut={INSERT_BASES.length} />
        <FastqRecord
          className="fq fq-trimmed"
          x={FQ.right}
          title={`${L("trimmed_file", "after trimming")}: ${FILE}_1_val_1.fq.gz`}
          count={nBases(INSERT_BASES.length)}
          seq={RT_SEQ.slice(0, INSERT_BASES.length)}
          qual={RT_QUAL.slice(0, INSERT_BASES.length)}
          cut={INSERT_BASES.length}
        />

        {/* steps 6–10: Trim Galore on many reads, in its order (quality, adapter, length) */}
        <TrimMany L={L} />
      </>
    );
  },
  build: (tl, q) => {
    // 1: the usual case
    tl.addLabel("s0");
    tl.to(q(".lp"), { opacity: 1, duration: 0.4 }, "s0");
    tl.to(q(".longline"), { strokeDashoffset: 0, duration: 1.8, ease: "none" }, "s0+=0.4");
    tl.to(q(".ruler"), { opacity: 1, duration: 0.5 }, "s0+=2.2");
    // 2: the same drawing with a short insert: the 100 bases read reach into the adapter
    tl.addLabel("s1");
    tl.to(q(".long"), { opacity: 0.5, duration: 0.4 }, "s1");
    tl.to(q(".mid"), { opacity: 1, duration: 0.5 }, "s1");
    tl.to(q(".mp"), { opacity: 1, duration: 0.4 }, "s1+=0.5");
    tl.to(q(".midline"), { strokeDashoffset: 0, duration: 1.8, ease: "none" }, "s1+=0.9");
    tl.to(q(".mruler"), { opacity: 1, duration: 0.5 }, "s1+=2.7");
    tl.to(q(".over"), { opacity: 1, duration: 0.4 }, "s1+=3.0");
    // 3: the close-up. The first drawing leaves, the second moves into its place, and its insert is shown base by base
    tl.addLabel("s2");
    tl.to(q(".long"), { opacity: 0, duration: 0.4 }, "s2");
    tl.to(q(".mid"), { y: -MID_DY, opacity: 0.5, duration: 0.6, ease: "power2.inOut" }, "s2");
    tl.fromTo(q(".detail"), { scale: 0.3, svgOrigin: `${LX0 + LEFT_W + MID_INS / 2} 104` }, { scale: 1, duration: 0.7, ease: "power2.out", immediateRender: false }, "s2+=0.5");
    tl.to(q(".short"), { opacity: 1, duration: 0.5 }, "s2+=0.5");
    tl.to(q(".rp, .rlab"), { opacity: 1, duration: 0.4 }, "s2+=1.2");
    tl.to(q(".readline"), { strokeDashoffset: 0, duration: 2.4, ease: "none" }, "s2+=1.6");
    tl.to(q(".ib"), { opacity: 1, duration: 0.1, stagger: 0.045 }, "s2+=1.6");
    tl.to(q(".ab"), { opacity: 1, duration: 0.1, stagger: 0.06 }, `s2+=${(1.6 + INSERT_BASES.length * 0.045).toFixed(2)}`);
    tl.to(q(".rlab"), { opacity: 0, duration: 0.2 }, "s2+=4.1");
    tl.to(q(".hl, .onward"), { opacity: 1, duration: 0.4 }, "s2+=4.2");
    tl.to(q(".ab"), { y: -3, duration: 0.2, yoyo: true, repeat: 3, stagger: 0.02 }, "s2+=4.6");
    // 4: Trim Galore cuts the adapter off: the scissors come down onto the letters, where the adapter starts
    tl.addLabel("s3");
    tl.to(q(".scissors"), { opacity: 1, duration: 0.3 }, "s3");
    tl.to(q(".scissors"), { y: 46, duration: 0.5, ease: "power2.in" }, "s3+=0.3");
    tl.to(q(".ab, .hl, .onward"), { y: 60, opacity: 0, duration: 0.8, stagger: 0.03, ease: "power2.in" }, "s3+=0.8");
    tl.to(q(".scissors"), { opacity: 0, duration: 0.3 }, "s3+=1.2");
    tl.to(q(".tr"), { opacity: 1, duration: 0.4 }, "s3+=1.4");
    // 5: the same read in the raw and in the trimmed FASTQ file
    tl.addLabel("s4");
    tl.to(q(".mid, .detail"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".fq-raw"), { opacity: 1, duration: 0.5 }, "s4+=0.4");
    tl.to(q(".fq-adapter-bg"), { fillOpacity: 0.5, duration: 0.3, yoyo: true, repeat: 3 }, "s4+=1.0");
    tl.to(q(".fq-trimmed"), { opacity: 1, duration: 0.5 }, "s4+=1.6");
    // 6–10: the same rules on six reads
    buildTrimMany(tl, q);
  },
};

export { TEMPLATE };
