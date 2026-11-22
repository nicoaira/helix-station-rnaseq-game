/**
 * PCR, sequencing by synthesis and adapter read-through. The library keeps
 * its region colours from the ligation scene (F-LIB-015): primers are
 * coloured like the region they bind, so students can follow each part.
 */
import type { ReactElement } from "react";
import { Arrow, BASE, BaseBox, Defs, Enzyme, FileIcon, Glow, INK, Label, REGION, rng, SingleBar, shade, Tag, Thermo } from "./kit";
import { ADAPTER_READS, FASTQ_HEADS } from "@ttt/content";
import { PRACTICE_LIBRARY } from "@ttt/shared";
import { LIBRARY, LibraryTags, regionLegend } from "./scenes-library";
import type { SceneDef } from "./types";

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

/** Small library molecule (both strands) for the doubling picture. */
function MiniMol({ x, y, k = 9, oneEnd = false }: { x: number; y: number; k?: number; oneEnd?: boolean }): ReactElement {
  const segs = oneEnd
    ? [
        { len: 64 / k, color: REGION.p5 },
        { len: 64 / k, color: REGION.rd1 },
        { len: 200 / k, color: REGION.insert },
        { len: 158 / k, color: "#6b7390" },
      ]
    : LIBRARY.map((sg) => ({ ...sg, len: sg.len / k }));
  return (
    <g>
      <SingleBar x={x} y={y} segments={segs} width={5} />
      <SingleBar x={x} y={y + 7} segments={shadeSegs(segs, -0.25)} width={5} />
    </g>
  );
}

/** Molecules on screen after each cycle of the doubling picture: 1, 2, 4, 8, 16. */
const DOUBLING = [1, 2, 4, 8, 16];
const COL_X = [86, 196, 326, 496, 706];

export const pcr: SceneDef = {
  render: (L) => {
    const W = 9;
    // each column holds the molecules present after that cycle, stacked in up to two sub-columns
    const cols = DOUBLING.map((n, c) => Array.from({ length: n }, (_, k) => ({ x: COL_X[c]! + Math.floor(k / 8) * 64, y: 96 + (k % 8) * 21 })));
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
          <LibraryTags x={X0} y={108} L={L} className="ptags" />
          <Primer x={X0} y={B_COPY} len={P5_LEN - 6} color={REGION.p5} dir={1} className="prim5" opacity={0} />
          <Primer x={X0 + TOTAL} y={T_COPY} len={P7_LEN - 6} color={REGION.p7} dir={-1} className="prim7" opacity={0} />
          <Label x={X0 + 30} y={B_COPY - 18} size={12.5} className="prim-l" opacity={0} color="#ffcf99">
            {L("primer5", "P5 primer")}
          </Label>
          <Label x={X0 + TOTAL - 30} y={T_COPY + 28} size={12.5} className="prim-l" opacity={0} color="#a8d8ff">
            {L("primer7", "P7 primer")}
          </Label>
          <clipPath id="mk-g1">
            <rect className="grow1" x={X0} y={B_COPY - 12} width={P5_LEN} height={24} />
          </clipPath>
          <g clipPath="url(#mk-g1)" className="copy">
            <SingleBar x={X0} y={B_COPY} segments={LIBRARY} width={W} />
          </g>
          <clipPath id="mk-g2">
            <rect className="grow2" x={X0 + TOTAL - P7_LEN} y={T_COPY - 12} width={P7_LEN} height={24} />
          </clipPath>
          <g clipPath="url(#mk-g2)" className="copy">
            <SingleBar x={X0} y={T_COPY} segments={shadeSegs(LIBRARY, -0.25)} width={W} />
          </g>
          <Rungs x={X0} y0={T_TEMPLATE} y1={T_COPY} n={Math.floor(TOTAL / 7)} className="newr" opacity={0} />
          <Rungs x={X0} y0={B_COPY} y1={B_TEMPLATE} n={Math.floor(TOTAL / 7)} className="newr" opacity={0} />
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

        {/* 4: the doubling, cycle by cycle; and a fragment with one adapter that cannot keep up */}
        <g className="cycles" opacity={0}>
          <Tag x={150} y={44} text={L("both_ends", "adapters on both ends")} color={REGION.insert} size={13} />
          {cols.map((col, c) => (
            <g key={c} className={`col col${c}`} opacity={c === 0 ? 1 : 0}>
              <Label x={COL_X[c]! + (col.length > 8 ? 60 : 28)} y={78} size={12.5} color="#9aa6d6">
                {c === 0 ? L("start", "start") : `${L("cycle", "cycle")} ${c}`}
              </Label>
              {col.map((m, k) => (
                <MiniMol key={k} x={m.x} y={m.y} />
              ))}
              <Label x={COL_X[c]! + (col.length > 8 ? 60 : 28)} y={292} size={17}>
                {String(col.length)}
              </Label>
            </g>
          ))}
          {[0, 1, 2, 3].map((c) => (
            <Label key={c} x={(COL_X[c]! + COL_X[c + 1]!) / 2 + 26} y={292} size={14} color="#ffd84d" className={`x2s x2s${c}`} opacity={0}>
              × 2
            </Label>
          ))}
          <g className="counter-words" data-cycle={L("cycle", "cycle")} data-upto={L("up_to", "up to")} data-copies={L("copies", "copies")} />
          <Label x={900} y={48} size={14} anchor="end" className="counter" opacity={0} color="#ffd84d">
            …
          </Label>
          <g className="lonely" opacity={0}>
            <line x1={60} y1={312} x2={900} y2={312} stroke="#3a4a86" strokeWidth={1.5} />
            <MiniMol x={86} y={330} oneEnd />
            <Label x={170} y={340} anchor="start" size={13} color="#b9c2e6">
              {L("one_end", "adapter on one end only: not copied exponentially")}
            </Label>
          </g>
        </g>

        {/* 5: the amount of library over the cycles, and where kits stop */}
        <g className="curvebox" opacity={0}>
          <rect className="band" x={470} y={60} width={120} height={240} fill="#5fd38d" fillOpacity={0.16} stroke="#5fd38d" strokeOpacity={0.6} strokeDasharray="6 5" />
          <Label x={530} y={48} size={14} color="#8be0a9" className="band-l">
            {L("kits_stop", "kits stop here")}
          </Label>
          <line x1={180} y1={300} x2={820} y2={300} stroke="#9aa6d6" strokeWidth={2} />
          <line x1={180} y1={300} x2={180} y2={56} stroke="#9aa6d6" strokeWidth={2} />
          <path className="curve" d="M180,297 C380,296 470,280 540,190 C590,120 640,92 820,88" stroke="#5ad1c8" strokeWidth={5} fill="none" strokeLinecap="round" />
          <Label x={500} y={326} size={13.5} color="#9aa6d6">
            {L("axis_cycles", "PCR cycle")}
          </Label>
          <Label x={166} y={180} size={13.5} color="#9aa6d6" anchor="end">
            {L("copies", "copies")}
          </Label>
          <Label x={740} y={72} size={14} color="#5ad1c8">
            {L("plateau", "plateau")}
          </Label>
          <Label x={300} y={250} size={13} color="#b9c2e6" className="early-l">
            {L("too_few", "too few cycles: not enough library")}
          </Label>
          <Label x={640} y={150} size={13} anchor="start" color="#ffb38a" className="late-l">
            {L("too_many", "too many: reagents run low, bias grows")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".t98"), { opacity: 1, duration: 0.3 }, "s0");
    tl.to(q(".ptags"), { opacity: 0, duration: 0.4 }, "s0");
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
    tl.to(q(".cycles"), { opacity: 1, duration: 0.4 }, "s3+=0.4");
    [1, 2, 3, 4].forEach((c) => {
      tl.to(q(`.x2s${c - 1}`), { opacity: 1, duration: 0.25 }, `s3+=${(0.5 + c * 0.75).toFixed(2)}`);
      tl.to(q(`.col${c}`), { opacity: 1, duration: 0.4 }, `s3+=${(0.7 + c * 0.75).toFixed(2)}`);
    });
    tl.to(q(".counter"), { opacity: 1, duration: 0.3 }, "s3+=4.1");
    const counter = { c: 4 };
    tl.to(
      counter,
      {
        c: 10,
        duration: 1.6,
        ease: "none",
        onUpdate: () => {
          const c = Math.round(counter.c);
          const w = (q(".counter-words")[0] as SVGElement | undefined)?.dataset ?? {};
          for (const el of q(".counter")) el.textContent = `${w.cycle ?? "cycle"} ${c}: ${w.upto ?? "up to"} ${(2 ** c).toLocaleString("en")}`;
        },
      },
      "s3+=4.2",
    );
    tl.to(q(".lonely"), { opacity: 1, duration: 0.5 }, "s3+=5.9");
    // 5: the curve, the plateau, and where kits stop
    tl.addLabel("s4");
    tl.to(q(".cycles"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".curvebox"), { opacity: 1, duration: 0.4 }, "s4+=0.3");
    tl.fromTo(q(".band, .band-l, .early-l, .late-l"), { opacity: 0 }, { opacity: 0, duration: 0.01 }, "s4");
    tl.fromTo(q(".curve"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 2.6, ease: "none" }, "s4+=0.6");
    tl.to(q(".early-l"), { opacity: 1, duration: 0.4 }, "s4+=1.4");
    tl.to(q(".late-l"), { opacity: 1, duration: 0.4 }, "s4+=3.0");
    tl.to(q(".band, .band-l"), { opacity: 1, duration: 0.5 }, "s4+=3.5");
  },
};

// ------------------------------------------------------------------ sequencing by synthesis

const SURF = 318;
const CL_X = [190, 214, 238, 262, 286, 310, 334];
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
/** After Read 2 resynthesis the cluster holds the partner strands, anchored at P5 (free end P7). */
const TEMPLATE2: Seg[] = [...TEMPLATE].reverse();
const segTop2 = (i: number) => SURF - 18 - TEMPLATE2.slice(0, i + 1).reduce((n, s) => n + s.len, 0);
const segTop = (i: number) => SURF - 18 - TEMPLATE.slice(0, i + 1).reduce((n, s) => n + s.len, 0);

function VStrand({ x, className, opacity, segs = TEMPLATE }: { x: number; className?: string; opacity?: number; segs?: Seg[] }): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      <SingleBar x={x} y={SURF - 18 - T_LEN} segments={[...segs].reverse()} vertical width={5} />
    </g>
  );
}

export const sbs: SceneDef = {
  legend: (L) => [...regionLegend(L), { color: "#ffffff", label: L("block", "blocked fluorescent base") }],
  render: (L) => {
    const lawn = Array.from({ length: 32 }, (_, k) => 70 + k * 15);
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
          <line key={x} x1={x} y1={SURF} x2={x} y2={SURF - 18} stroke={k % 2 ? REGION.p5 : REGION.p7} strokeWidth={4} strokeLinecap="round" />
        ))}
        <g className="free">
          <SingleBar x={CL_X[3]!} y={40} segments={[...TEMPLATE].reverse()} vertical width={5} />
        </g>
        <path className="bridge" d={`M${CL_X[3]},${SURF - 18} C${CL_X[3]},${SURF - 160} ${CL_X[3]! + 60},${SURF - 160} ${CL_X[3]! + 60},${SURF - 18}`} fill="none" stroke={REGION.insert} strokeWidth={5} opacity={0} />
        {CL_X.map((x, k) => (
          <VStrand key={k} x={x} className={`cl cl${k}`} opacity={0} />
        ))}
        {CL_X.map((x, k) => (
          <g key={`b${k}`}>
            <VStrand x={x + 12} segs={TEMPLATE2} className="cl2" opacity={0} />
            <line className="p3" x1={x + 19} y1={yRd2b - 10} x2={x + 19} y2={yRd2b + 12} stroke={REGION.rd2} strokeWidth={4} opacity={0} />
            <line className="g3" x1={x + 19} y1={yRd2b + 12} x2={x + 19} y2={yRd2b + 12 + 78} stroke="#ffffff" strokeWidth={3} strokeDasharray="78" strokeDashoffset="78" opacity={0.9} />
          </g>
        ))}
        <g className="cluster-glow">
          <Glow cx={262} cy={170} r={90} color="#ffffff" className="flash" />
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
        <Label x={604} y={44} anchor="start" size={12.5} color={REGION.rd1}>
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
        <Label x={604} y={132} anchor="start" size={12.5} color={REGION.index}>
          {L("indexread", "Index read: which sample?")}
        </Label>
        {/* the index read: 8 bases (F-SIM-007) */}
        {Array.from({ length: 8 }, (_, k) => (
          <rect key={k} className="ix" x={602 + k * 24} y={142} width={20} height={20} rx={4} fill={REGION.index} fillOpacity={0.25 + ((k * 37) % 5) * 0.12} stroke={REGION.index} strokeWidth={1.6} opacity={0} />
        ))}
        <Label x={604} y={196} anchor="start" size={12.5} color={REGION.rd2}>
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
    tl.addLabel("s0");
    tl.fromTo(q(".free"), { y: -40, opacity: 0 }, { y: SURF - 18 - T_LEN - 40, opacity: 1, duration: 1.4, ease: "power2.in" }, "s0");
    tl.addLabel("s1");
    tl.to(q(".bridge"), { opacity: 1, duration: 0.5 }, "s1");
    tl.to(q(".free"), { opacity: 0, duration: 0.4 }, "s1+=0.5");
    tl.to(q(".bridge"), { opacity: 0, duration: 0.4 }, "s1+=1.2");
    tl.fromTo(q(".cl"), { opacity: 0, scaleY: 0.2, transformOrigin: "50% 100%" }, { opacity: 1, scaleY: 1, duration: 0.6, stagger: { each: 0.12, from: "center" } }, "s1+=0.8");
    tl.addLabel("s2");
    tl.to(q(".p1"), { opacity: 1, duration: 0.5 }, "s2");
    tl.to(q(".nuc"), { opacity: 1, duration: 0.4 }, "s2+=0.4");
    flash(tl, q, 0, "s2+=1.0");
    tl.addLabel("s3");
    for (let k = 1; k < READ1.length; k++) flash(tl, q, k, `s3+=${(k - 1) * 0.32}`, 0.28);
    tl.to(q(".g1"), { strokeDashoffset: 0, duration: (READ1.length - 1) * 0.32, ease: "none" }, "s3");
    tl.to(q(".q1"), { opacity: 1, duration: 0.5 }, `s3+=${READ1.length * 0.32}`);
    tl.addLabel("s4");
    tl.to(q(".p1, .g1, .nuc"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".p2"), { opacity: 1, duration: 0.4 }, "s4+=0.4");
    tl.to(q(".g2"), { strokeDashoffset: 0, duration: 1.4, ease: "none" }, "s4+=0.8");
    tl.to(q(".ix"), { opacity: 1, duration: 0.2, stagger: 0.22 }, "s4+=0.8");
    // Read 2 resynthesis: each strand bridges again to a P5 oligo, its partner is rebuilt, the original is cut away
    tl.addLabel("s5");
    tl.to(q(".p2, .g2"), { opacity: 0, duration: 0.3 }, "s5");
    tl.to(q(".bridge"), { opacity: 1, duration: 0.4 }, "s5+=0.3");
    tl.fromTo(q(".cl2"), { opacity: 0, scaleY: 0.2, transformOrigin: "50% 100%" }, { opacity: 1, scaleY: 1, duration: 0.6, stagger: { each: 0.08, from: "center" } }, "s5+=0.7");
    tl.to(q(".bridge"), { opacity: 0, duration: 0.3 }, "s5+=1.1");
    tl.to(q(".cl"), { opacity: 0, duration: 0.5 }, "s5+=1.6");
    tl.to(q(".p3"), { opacity: 1, duration: 0.4 }, "s5+=2.2");
    tl.to(q(".g3"), { strokeDashoffset: 0, duration: 2.0, ease: "none" }, "s5+=2.6");
    tl.to(q(".r2"), { opacity: 1, duration: 0.18, stagger: 0.15 }, "s5+=2.6");
    tl.to(q(".files"), { opacity: 1, duration: 0.6 }, "s5+=4.8");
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

/** The usual case, drawn above the short insert: an insert longer than the 100 bases read. */
const LONG_SEGS: Seg[] = [
  { len: 50, color: REGION.p5 },
  { len: 50, color: REGION.rd1 },
  { len: 440, color: REGION.insert },
  { len: 50, color: REGION.rd2 },
  { len: 24, color: REGION.index },
  { len: 50, color: REGION.p7 },
];
const LONG_TOTAL = LONG_SEGS.reduce((n, sg) => n + sg.len, 0);
const LX0 = (960 - LONG_TOTAL) / 2;
const LONG_READ = 250; // the 100 bases read, at this panel's scale

export const readthrough: SceneDef = {
  render: (L) => {
    const insertStart = RX0 + 120;
    const letterX = (k: number) => insertStart + 4 + k * LETTER;
    const longIns = LX0 + 100;
    const readEnd = letterX(INSERT_BASES.length + ADAPTER.length) + 2;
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
          <Primer x={LX0 + 54} y={82} len={40} color={REGION.rd1} dir={1} className="lp" opacity={0} />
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

        {/* the special case: an insert shorter than the read */}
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
        <rect className="hl" x={letterX(INSERT_BASES.length) - 4} y={190} width={ADAPTER.length * LETTER + 6} height={22} rx={5} fill="none" stroke={REGION.rd2} strokeWidth={2} opacity={0} />
        <Label x={letterX(INSERT_BASES.length) + ADAPTER.length * (LETTER / 2)} y={184} size={12.5} className="hl" opacity={0} color={REGION.rd2}>
          {L("adapter_seq", "adapter sequence (Read 2 site)")}
        </Label>
        <g className="scissors" opacity={0} transform={`translate(${letterX(INSERT_BASES.length) - 4} 150)`}>
          <circle cx={-7} cy={-10} r={6} fill="none" stroke="#e05a5a" strokeWidth={3} />
          <circle cx={7} cy={-10} r={6} fill="none" stroke="#e05a5a" strokeWidth={3} />
          <line x1={-4} y1={-5} x2={6} y2={22} stroke="#dfe6ee" strokeWidth={3} />
          <line x1={4} y1={-5} x2={-6} y2={22} stroke="#dfe6ee" strokeWidth={3} />
        </g>
        <Tag x={letterX(INSERT_BASES.length / 2)} y={182} text={L("trimmed", "trimmed read")} color={REGION.insert} className="tr" opacity={0} size={12.5} />
      </>
    );
  },
  build: (tl, q) => {
    // 1: the usual case
    tl.addLabel("s0");
    tl.to(q(".lp"), { opacity: 1, duration: 0.4 }, "s0");
    tl.to(q(".longline"), { strokeDashoffset: 0, duration: 1.8, ease: "none" }, "s0+=0.4");
    tl.to(q(".ruler"), { opacity: 1, duration: 0.5 }, "s0+=2.2");
    // 2: a short insert: the read runs on into the adapter
    tl.addLabel("s1");
    tl.to(q(".long"), { opacity: 0.4, duration: 0.4 }, "s1");
    tl.to(q(".short"), { opacity: 1, duration: 0.5 }, "s1");
    tl.to(q(".rp, .rlab"), { opacity: 1, duration: 0.4 }, "s1+=0.5");
    tl.to(q(".readline"), { strokeDashoffset: 0, duration: 2.4, ease: "none" }, "s1+=0.9");
    tl.to(q(".ib"), { opacity: 1, duration: 0.1, stagger: 0.045 }, "s1+=0.9");
    tl.to(q(".ab"), { opacity: 1, duration: 0.1, stagger: 0.06 }, `s1+=${(0.9 + INSERT_BASES.length * 0.045).toFixed(2)}`);
    tl.to(q(".rlab"), { opacity: 0, duration: 0.2 }, "s1+=3.4");
    tl.to(q(".hl, .onward"), { opacity: 1, duration: 0.4 }, "s1+=3.5");
    tl.to(q(".ab"), { y: -3, duration: 0.2, yoyo: true, repeat: 3, stagger: 0.02 }, "s1+=3.9");
    // 3: Trim Galore cuts the adapter off
    tl.addLabel("s2");
    tl.to(q(".scissors"), { opacity: 1, duration: 0.3 }, "s2");
    tl.to(q(".scissors"), { y: 30, duration: 0.5, ease: "power2.in" }, "s2+=0.3");
    tl.to(q(".ab, .hl, .onward"), { y: 60, opacity: 0, duration: 0.8, stagger: 0.03, ease: "power2.in" }, "s2+=0.8");
    tl.to(q(".scissors"), { opacity: 0, duration: 0.3 }, "s2+=1.2");
    tl.to(q(".tr"), { opacity: 1, duration: 0.4 }, "s2+=1.4");
  },
};

export { TEMPLATE };
