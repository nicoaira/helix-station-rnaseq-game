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

export const pcr: SceneDef = {
  legend: (L) => [...regionLegend(L), { color: "#54b6ff", label: L("pol", "DNA polymerase") }],
  render: (L) => {
    const r = rng(4);
    const icons = Array.from({ length: 32 }, (_, k) => ({ x: 70 + (k % 8) * 46, y: 120 + Math.floor(k / 8) * 34, j: r() * 6 - 3 }));
    return (
      <>
        <Defs />
        <Thermo x={46} y={60} text="98 °C" className="t98" opacity={0} />
        <Thermo x={46} y={60} text="60 °C" className="t60" opacity={0} />
        <Thermo x={46} y={60} text="72 °C" className="t72" opacity={0} />
        <g className="stage">
          <g className="mol">
            <g className="top">
              <SingleBar x={X0} y={TOP_Y} segments={LIBRARY} />
            </g>
            <g className="bot">
              <SingleBar x={X0} y={BOT_Y} segments={shadeSegs(LIBRARY, -0.25)} />
            </g>
            <Rungs x={X0} y0={TOP_Y} y1={BOT_Y} n={Math.floor(TOTAL / 7)} className="rungs" />
          </g>
          <LibraryTags x={X0} y={112} L={L} className="ptags" />
          <Primer x={X0} y={B_COPY} len={P5_LEN - 6} color={REGION.p5} dir={1} className="prim5" opacity={0} />
          <Primer x={X0 + TOTAL} y={T_COPY} len={P7_LEN - 6} color={REGION.p7} dir={-1} className="prim7" opacity={0} />
          <Label x={X0 + 34} y={B_COPY - 16} size={11.5} className="prim-l" opacity={0} color="#ffcf99">
            {L("primer5", "primer = P5")}
          </Label>
          <Label x={X0 + TOTAL - 50} y={T_COPY + 24} size={11.5} className="prim-l" opacity={0} color="#a8d8ff">
            {L("primer7", "primer = P7 (complement)")}
          </Label>
          <clipPath id="mk-g1">
            <rect className="grow1" x={X0} y={B_COPY - 10} width={P5_LEN} height={20} />
          </clipPath>
          <g clipPath="url(#mk-g1)" className="copy">
            <SingleBar x={X0} y={B_COPY} segments={LIBRARY} />
          </g>
          <clipPath id="mk-g2">
            <rect className="grow2" x={X0 + TOTAL - P7_LEN} y={T_COPY - 10} width={P7_LEN} height={20} />
          </clipPath>
          <g clipPath="url(#mk-g2)" className="copy">
            <SingleBar x={X0} y={T_COPY} segments={shadeSegs(LIBRARY, -0.25)} />
          </g>
          <Rungs x={X0} y0={T_TEMPLATE} y1={T_COPY} n={Math.floor(TOTAL / 7)} className="newr" opacity={0} />
          <Rungs x={X0} y0={B_COPY} y1={B_TEMPLATE} n={Math.floor(TOTAL / 7)} className="newr" opacity={0} />
          <Enzyme x={X0 + P5_LEN} y={B_COPY - 26} r={15} color="#54b6ff" className="pol1" opacity={0} seed={6} />
          <Enzyme x={X0 + TOTAL - P7_LEN} y={T_COPY + 26} r={15} color="#54b6ff" className="pol2" opacity={0} seed={8} />
          <Label x={480} y={300} size={15} className="x2" opacity={0}>
            {L("x2", "1 molecule → 2 molecules")}
          </Label>
        </g>
        <g className="cycles" opacity={0}>
          {icons.map((c, k) => (
            <g key={k} className={`ic ic${k}`} opacity={k === 0 ? 1 : 0}>
              <SingleBar x={c.x} y={c.y + c.j} segments={LIBRARY.map((s) => ({ ...s, len: s.len / 13 }))} width={4} />
              <SingleBar x={c.x} y={c.y + c.j + 6} segments={shadeSegs(LIBRARY, -0.25).map((s) => ({ ...s, len: s.len / 13 }))} width={4} />
            </g>
          ))}
          <g className="lonely">
            <SingleBar x={70} y={286} segments={[{ len: 5, color: REGION.p5 }, { len: 5, color: REGION.rd1 }, { len: 14, color: "#8b93a8" }]} width={4} />
            <Label x={104} y={290} anchor="start" size={10.5} color="#9aa6d6">
              {L("one_end", "adapter on one end only: not copied exponentially")}
            </Label>
          </g>
          <g className="counter-words" data-cycle={L("cycle", "cycle")} data-upto={L("up_to", "up to")} data-copies={L("copies", "copies")} />
          <Label x={230} y={90} size={14} className="counter">
            {L("cycle", "cycle")} 1
          </Label>
          <line x1={540} y1={300} x2={910} y2={300} stroke="#9aa6d6" />
          <line x1={540} y1={300} x2={540} y2={100} stroke="#9aa6d6" />
          <path className="curve" d="M540,298 C640,297 700,288 740,210 C770,150 792,120 910,116" stroke="#5ad1c8" strokeWidth={4} fill="none" />
          <Label x={725} y={322} size={11} color="#9aa6d6">
            {L("axis_cycles", "PCR cycle")}
          </Label>
          <Label x={905} y={106} size={11} anchor="end" color="#5ad1c8">
            {L("plateau", "plateau")}
          </Label>
          <Label x={526} y={200} size={11} color="#9aa6d6" anchor="end">
            {L("copies", "copies")}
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
    tl.to(q(".pol1, .pol2"), { opacity: 1, duration: 0.3 }, "s2+=0.2");
    tl.to(q(".grow1"), { attr: { width: TOTAL }, duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".grow2"), { attr: { x: X0, width: TOTAL }, duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".pol1"), { x: TOTAL - P5_LEN, duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".pol2"), { x: -(TOTAL - P7_LEN), duration: 2.4, ease: "none" }, "s2+=0.4");
    tl.to(q(".pol1, .pol2"), { opacity: 0, duration: 0.3 }, "s2+=2.8");
    tl.to(q(".newr"), { opacity: 1, duration: 0.5 }, "s2+=2.8");
    tl.to(q(".x2"), { opacity: 1, duration: 0.4 }, "s2+=2.9");
    tl.addLabel("s3");
    tl.to(q(".stage"), { opacity: 0, duration: 0.5 }, "s3");
    tl.to(q(".t72"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".cycles"), { opacity: 1, duration: 0.4 }, "s3+=0.4");
    tl.fromTo(q(".curve"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 3.0, ease: "none" }, "s3+=0.6");
    const counter = { c: 1 };
    tl.to(
      counter,
      {
        c: 20,
        duration: 3.0,
        ease: "none",
        onUpdate: () => {
          const c = Math.round(counter.c);
          const w = (q(".counter-words")[0] as SVGElement | undefined)?.dataset ?? {};
          for (const el of q(".counter")) el.textContent = `${w.cycle ?? "cycle"} ${c} · ${w.upto ?? "up to"} ${(2 ** c).toLocaleString("en")} ${w.copies ?? "copies"}`;
          const shown = Math.min(32, 2 ** Math.min(c, 5));
          q(".ic").forEach((el, k) => el.setAttribute("opacity", k < shown ? "1" : "0"));
        },
      },
      "s3+=0.6",
    );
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
        {Array.from({ length: 6 }, (_, k) => (
          <rect key={k} className="ix" x={602 + k * 24} y={142} width={20} height={20} rx={4} fill={REGION.index} fillOpacity={0.25 + ((k * 37) % 5) * 0.12} stroke={REGION.index} strokeWidth={1.6} opacity={0} />
        ))}
        <Label x={604} y={196} anchor="start" size={12.5} color={REGION.rd2}>
          {L("read2", "Read 2 (other end)")}
        </Label>
        {READ2.split("").map((b, k) => (
          <BaseBox key={k} x={612 + k * 24} y={222} b={b} className="r2" opacity={0} />
        ))}
        <g className="files" opacity={0}>
          <FileIcon x={640} y={256} name={`${FILE}_1.fastq.gz`} color={REGION.rd1} />
          <FileIcon x={790} y={256} name={`${FILE}_2.fastq.gz`} color={REGION.rd2} />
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

export const readthrough: SceneDef = {
  legend: regionLegend,
  render: (L) => {
    const insertStart = RX0 + 120;
    const letterX = (k: number) => insertStart + 4 + k * LETTER;
    return (
      <>
        <Defs />
        <g>
          <SingleBar x={RX0} y={252} segments={RT_SEGS} />
          <SingleBar x={RX0} y={268} segments={shadeSegs(RT_SEGS, -0.25)} />
          <Rungs x={RX0} y0={252} y1={268} n={Math.floor(RT_TOTAL / 7)} />
        </g>
        <LibraryTags x={RX0} y={316} L={L} segs={RT_SEGS.map((s, i) => ({ ...s, key: LIBRARY[i]!.key }))} />
        <Primer x={RX0 + 64} y={236} len={52} color={REGION.rd1} dir={1} className="rp" opacity={0} />
        <line className="readline" x1={insertStart} y1={236} x2={insertStart + READ_W} y2={236} stroke="#ffffff" strokeWidth={3} strokeDasharray={READ_W} strokeDashoffset={READ_W} />
        {INSERT_BASES.split("").map((b, k) => (
          <text key={k} className="ib" x={letterX(k)} y={200} fill={BASE[b]} fontSize={13} fontWeight={800} fontFamily="ui-monospace, Menlo, monospace" opacity={0}>
            {b}
          </text>
        ))}
        {ADAPTER.split("").map((b, k) => (
          <text key={k} className="ab" x={letterX(INSERT_BASES.length + k)} y={200} fill={REGION.rd2} fontSize={13} fontWeight={800} fontFamily="ui-monospace, Menlo, monospace" opacity={0}>
            {b}
          </text>
        ))}
        <Label x={letterX(0) - 6} y={176} anchor="start" size={12} className="rlab" opacity={0}>
          {L("read1", "Read 1 →")}
        </Label>
        <rect className="hl" x={letterX(INSERT_BASES.length) - 4} y={184} width={ADAPTER.length * LETTER + 6} height={22} rx={5} fill="none" stroke={REGION.rd2} strokeWidth={2} opacity={0} />
        <Label x={letterX(INSERT_BASES.length) + ADAPTER.length * (LETTER / 2)} y={168} size={12} className="hl" opacity={0} color={REGION.rd2}>
          {L("adapter_seq", "adapter sequence (Read 2 site)")}
        </Label>
        <g className="scissors" opacity={0} transform={`translate(${letterX(INSERT_BASES.length) - 4} 140)`}>
          <circle cx={-7} cy={-10} r={6} fill="none" stroke="#e05a5a" strokeWidth={3} />
          <circle cx={7} cy={-10} r={6} fill="none" stroke="#e05a5a" strokeWidth={3} />
          <line x1={-4} y1={-5} x2={6} y2={22} stroke="#dfe6ee" strokeWidth={3} />
          <line x1={4} y1={-5} x2={-6} y2={22} stroke="#dfe6ee" strokeWidth={3} />
        </g>
        <Tag x={letterX(9)} y={124} text={L("trimmed", "trimmed read")} color={REGION.insert} className="tr" opacity={0} />
        <Arrow x1={letterX(9)} y1={130} x2={letterX(9)} y2={150} color={REGION.insert} className="tr" opacity={0} />
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".rp, .rlab"), { opacity: 1, duration: 0.4 }, "s0");
    tl.to(q(".readline"), { strokeDashoffset: 0, duration: 2.4, ease: "none" }, "s0+=0.4");
    tl.to(q(".ib"), { opacity: 1, duration: 0.1, stagger: 0.09 }, "s0+=0.4");
    tl.to(q(".ab"), { opacity: 1, duration: 0.1, stagger: 0.09 }, `s0+=${0.4 + INSERT_BASES.length * 0.09}`);
    tl.addLabel("s1");
    tl.to(q(".hl"), { opacity: 1, duration: 0.4 }, "s1");
    tl.to(q(".ab"), { y: -3, duration: 0.2, yoyo: true, repeat: 3, stagger: 0.02 }, "s1+=0.4");
    tl.addLabel("s2");
    tl.to(q(".scissors"), { opacity: 1, duration: 0.3 }, "s2");
    tl.to(q(".scissors"), { y: 30, duration: 0.5, ease: "power2.in" }, "s2+=0.3");
    tl.to(q(".ab, .hl"), { y: 60, opacity: 0, duration: 0.8, stagger: 0.03, ease: "power2.in" }, "s2+=0.8");
    tl.to(q(".scissors"), { opacity: 0, duration: 0.3 }, "s2+=1.2");
    tl.to(q(".tr"), { opacity: 1, duration: 0.4 }, "s2+=1.4");
  },
};

export { TEMPLATE };
