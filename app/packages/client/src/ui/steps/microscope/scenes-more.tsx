/**
 * Station explainers added at the instructor's request ("more slides and
 * animations for each step"): FASTQ anatomy (Launch Bay), spliced alignment
 * (Alignment Starfield), multiple testing (FDR Gate), building a volcano plot
 * (Volcano). Real data where it exists: the first record of HM27_sensitive_rep1_1 (simulated reads),
 * and the three example genes of the game's DESeq2 run (DATASET_INTRO: up, unchanged, down).
 */
import type { ReactElement } from "react";
import { DATASET_INTRO, FASTQ_HEADS } from "@ttt/content";
import { PRACTICE_LIBRARY, formatPadj } from "@ttt/shared";
import { BASE, Defs, GENE_ROLE, INK, Label, REGION, rng, shade, Tag } from "./kit";
import type { SceneDef } from "./types";

// ------------------------------------------------------------------ FASTQ anatomy

/** Read 1 of the practice tube (always made with Kit A). */
const FASTQ_FILE = `${PRACTICE_LIBRARY.replace(".kitA", "")}_1`;
const REC = (FASTQ_HEADS[`${PRACTICE_LIBRARY}_1`] ?? "").trim().split("\n").slice(0, 4);
const MONO = "ui-monospace, Menlo, Consolas, monospace";
/** Left edge of the record. The row labels end 22 units left of it; the widest ("② sequence") is 80 units wide and must stay on the stage. */
const FX = 116;
const FY = [96, 136, 176, 216];
/** Char width: 8.6 px at 14 px, narrower for long reads so that the record fits (100 bases: 8.0 px). */
const CHW = Math.min(8.6, 800 / Math.max(1, (REC[1] ?? "").length));
const FONT = Math.round((CHW / 8.6) * 14 * 10) / 10;
const phred = (c: string) => c.charCodeAt(0) - 33;
const qColor = (q: number) => (q >= 30 ? "#7bd389" : q >= 20 ? "#f7c948" : "#ff7a7a");
/**
 * The two bases boxed on the quality step, each above its quality character: the surest and the least sure base of
 * the read (the first of each), read from the record. How a character becomes a number is Phred's lesson in the QC
 * Observatory (instructor, 2026-11-27), so this scene does no decoding.
 */
const PAIRS = ((q: string) => {
  const qs = q.split("").map(phred);
  if (!qs.length) return [];
  return [
    { i: qs.indexOf(Math.max(...qs)), key: "sure", fallback: "base {n}, {b}: sure" },
    { i: qs.indexOf(Math.min(...qs)), key: "unsure", fallback: "base {n}, {b}: unsure" },
  ];
})(REC[3] ?? "");
/** Centre of the label under a boxed base: kept on the stage. */
const pairX = (i: number) => Math.min(860, Math.max(100, FX + i * CHW + CHW / 2));

export const fastq: SceneDef = {
  render: (L) => {
    const [h, seqL, plus, qual] = [REC[0] ?? "", REC[1] ?? "", REC[2] ?? "+", REC[3] ?? ""];
    // two labels closer than this would overlap: the second goes one row lower
    const close = PAIRS.length === 2 && Math.abs(pairX(PAIRS[0]!.i) - pairX(PAIRS[1]!.i)) < 170;
    return (
      <>
        <Defs />
        <Tag x={480} y={40} text={`zcat fastq/${FASTQ_FILE}.fastq.gz | head -n 4`} color="#5ad1c8" size={12} />
        <rect x={FX - 14} y={70} width={seqL.length * CHW + 28} height={166} rx={10} fill="#05070f" stroke="#2c3a6e" />
        <text className="ln ln0" x={FX} y={FY[0]} fontFamily={MONO} fontSize={13} fill="#9aa6d6" opacity={0}>
          {h}
        </text>
        <text className="ln ln1" x={FX} y={FY[1]} fontFamily={MONO} fontSize={FONT} fontWeight={700} opacity={0}>
          {seqL.split("").map((b, i) => (
            <tspan key={i} x={FX + i * CHW} fill={BASE[b] ?? "#c8d2e8"}>
              {b}
            </tspan>
          ))}
        </text>
        <text className="ln ln2" x={FX} y={FY[2]} fontFamily={MONO} fontSize={14} fill="#9aa6d6" opacity={0}>
          {plus}
        </text>
        <text className="ln ln3" x={FX} y={FY[3]} fontFamily={MONO} fontSize={FONT} fontWeight={700} opacity={0}>
          {qual.split("").map((c, i) => (
            <tspan key={i} x={FX + i * CHW} fill={qColor(phred(c))}>
              {c}
            </tspan>
          ))}
        </text>
        {/* step 3: line 4 is framed, and two bases are boxed together with the quality character below each */}
        <rect className="q4" x={FX - 6} y={FY[3]! - FONT - 1} width={qual.length * CHW + 12} height={FONT + 9} rx={4} fill="none" stroke="#ffd166" strokeWidth={1.6} opacity={0} />
        {PAIRS.map(({ i, key, fallback }, k) => {
          const q = phred(qual[i] ?? "!");
          const cx = pairX(i);
          const y = close && k === 1 ? 292 : 268;
          return (
            <g key={key} className={`pair pair-${key}`} opacity={0}>
              <rect x={FX + i * CHW - 2} y={FY[1]! - FONT - 1} width={CHW + 4} height={FY[3]! - FY[1]! + FONT + 8} rx={3} fill={qColor(q)} fillOpacity={0.14} stroke={qColor(q)} strokeWidth={1.6} />
              <line x1={FX + i * CHW + CHW / 2} y1={FY[3]! + 7} x2={cx} y2={y - 14} stroke={qColor(q)} strokeWidth={1.2} strokeDasharray="3 3" />
              <Label x={cx} y={y} size={13} color={qColor(q)}>
                {L(key, fallback).replace("{n}", String(i + 1)).replace("{b}", seqL[i] ?? "")}
              </Label>
            </g>
          );
        })}
        {[
          L("n1", "① name"),
          L("n2", "② sequence"),
          L("n3", "③ +"),
          L("n4", "④ quality"),
        ].map((t, i) => (
          <Label key={i} x={FX - 22} y={FY[i]! + 4} anchor="end" size={11.5} className={`num num${i}`} opacity={0} color="#ffd166">
            {t}
          </Label>
        ))}
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".ln"), { opacity: 1, duration: 0.35, stagger: 0.35 }, "s0");
    tl.to(q(".num"), { opacity: 1, duration: 0.35, stagger: 0.35 }, "s0+=0.2");
    tl.addLabel("s1");
    tl.to(q(".ln0, .ln2, .num0, .num2"), { opacity: 0.35, duration: 0.4 }, "s1");
    tl.to(q(".ln1"), { scale: 1.02, transformOrigin: "0% 50%", duration: 0.3, yoyo: true, repeat: 1 }, "s1+=0.3");
    // the last step: line 4 is framed, then each boxed base shows its quality character right below it
    tl.addLabel("s2");
    tl.to(q(".q4"), { opacity: 1, duration: 0.4 }, "s2");
    tl.to(q(".ln3"), { scale: 1.02, transformOrigin: "0% 50%", duration: 0.3, yoyo: true, repeat: 1 }, "s2+=0.2");
    tl.to(q(".pair"), { opacity: 1, duration: 0.4, stagger: 0.35 }, "s2+=0.6");
  },
};

// ------------------------------------------------------------------ spliced alignment

const GY = 262; // genome line
const EXONS = [
  { x0: 116, x1: 262 },
  { x0: 420, x1: 556 },
  { x0: 710, x1: 856 },
];
/** mRNA coordinates: exons joined, drawn above the genome. */
const MRNA_X0 = 266;
const MY = 84;
/** Exon colours: the same exon has the same green in the mRNA and in the genome, and carries its name in both. */
const EXON_COL = (k: number): string => shade(REGION.insert, -0.12 * k);
const READ_COL = "#f2f5ff";

export const align: SceneDef = {
  render: (L) => {
    const exLen = EXONS.map((e) => e.x1 - e.x0);
    const mx = (k: number) => MRNA_X0 + exLen.slice(0, k).reduce((a, b) => a + b, 0);
    // reads drawn in mRNA coordinates; reads 2 and 4 cross an exon junction
    const reads = [
      { m0: 24, len: 70, ex: [[0, 24, 94]] as Array<[number, number, number]> },
      { m0: exLen[0]! - 36, len: 70, ex: [[0, exLen[0]! - 36, exLen[0]!], [1, 0, 34]] as Array<[number, number, number]> },
      { m0: exLen[0]! + 54, len: 70, ex: [[1, 54, 124]] as Array<[number, number, number]> },
      { m0: exLen[0]! + exLen[1]! - 26, len: 70, ex: [[1, exLen[1]! - 26, exLen[1]!], [2, 0, 44]] as Array<[number, number, number]> },
    ];
    const lane = (i: number) => (i % 2) * 17;
    return (
      <>
        <Defs />
        {/* the mature mRNA: exons joined */}
        <Label x={MRNA_X0 - 14} y={MY + 5} anchor="end" size={13.5} color="#bfeacb">
          {L("mrna", "mRNA")}
        </Label>
        {EXONS.map((e, k) => (
          <g key={k}>
            <rect x={mx(k)} y={MY - 12} width={exLen[k]!} height={24} rx={4} fill={EXON_COL(k)} stroke={INK} strokeWidth={1.5} />
            <text x={mx(k) + exLen[k]! / 2} y={MY + 5} fill={INK} fontSize={14} fontWeight={800} fontFamily="system-ui, sans-serif" textAnchor="middle">
              {`${L("exon_short", "exon")} ${k + 1}`}
            </text>
          </g>
        ))}
        <Label x={mx(3) + 14} y={MY + 5} anchor="start" size={12.5} color="#9aa6d6" className="reads-l" opacity={0}>
          {L("reads_from", "← reads come from the mRNA")}
        </Label>
        {reads.map((r, i) => (
          <rect key={i} className={`rm rm${i}`} x={MRNA_X0 + r.m0} y={MY - 42 - lane(i)} width={r.len} height={11} rx={5.5} fill={READ_COL} stroke={INK} strokeWidth={1} opacity={0} />
        ))}
        {/* the genome: the same exons, far apart */}
        <Label x={102} y={GY + 5} anchor="end" size={13.5} color="#9aa6d6">
          {L("genome", "genome")}
        </Label>
        <line x1={110} y1={GY} x2={880} y2={GY} stroke="#5a6780" strokeWidth={4} />
        {EXONS.map((e, k) => (
          <g key={k}>
            <rect x={e.x0} y={GY - 14} width={e.x1 - e.x0} height={28} rx={4} fill={EXON_COL(k)} stroke={INK} strokeWidth={1.5} />
            <text x={(e.x0 + e.x1) / 2} y={GY + 5} fill={INK} fontSize={14} fontWeight={800} fontFamily="system-ui, sans-serif" textAnchor="middle">
              {`${L("exon_short", "exon")} ${k + 1}`}
            </text>
          </g>
        ))}
        {[0, 1].map((k) => (
          <Label key={k} x={(EXONS[k]!.x1 + EXONS[k + 1]!.x0) / 2} y={GY + 24} size={12.5} color="#9aa6d6">
            {L("intron_l", "intron")}
          </Label>
        ))}
        {reads.map((r, i) => (
          <g key={i} className={`rg rg${i}`} opacity={0}>
            {r.ex.map(([k, a, b], j) => (
              <rect key={j} x={EXONS[k]!.x0 + a} y={GY - 44 - lane(i)} width={b - a} height={11} rx={5.5} fill={READ_COL} stroke={INK} strokeWidth={1} />
            ))}
            {r.ex.length > 1 && (
              <path
                d={`M${EXONS[r.ex[0]![0]]!.x0 + r.ex[0]![2]},${GY - 39 - lane(i)} Q${(EXONS[r.ex[0]![0]]!.x1 + EXONS[r.ex[1]![0]]!.x0) / 2},${GY - 112 - lane(i)} ${EXONS[r.ex[1]![0]]!.x0},${GY - 39 - lane(i)}`}
                fill="none"
                stroke="#ffd166"
                strokeWidth={2.4}
                strokeDasharray="6 5"
              />
            )}
          </g>
        ))}
        <Label x={(EXONS[0]!.x1 + EXONS[1]!.x0) / 2} y={GY - 112} size={13} color="#ffd166" className="split-l" opacity={0}>
          {L("split", "split read: jumps the intron")}
        </Label>
        <Label x={EXONS[0]!.x0 + 60} y={GY - 78} size={12.5} className="whole-l" opacity={0}>
          {L("whole", "inside one exon: placed in one piece")}
        </Label>
        {/* counting: every read placed on the gene adds one */}
        <g className="counts" opacity={0}>
          <rect x={300} y={312} width={360} height={36} rx={10} fill="#0d1a33" stroke="#5ad1c8" strokeWidth={2} />
          <Label x={316} y={336} anchor="start" size={14.5}>
            {L("count", "reads placed on this gene:")}
          </Label>
          <Label x={632} y={338} anchor="end" size={20} color="#5ad1c8" className="count-n">
            0
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".rm"), { opacity: 1, duration: 0.3, stagger: 0.15 }, "s0+=0.3");
    tl.to(q(".reads-l"), { opacity: 1, duration: 0.4 }, "s0+=1.0");
    tl.addLabel("s1");
    [0, 2].forEach((i, k) => {
      tl.to(q(`.rg${i}`), { opacity: 1, duration: 0.5 }, `s1+=${k * 0.4}`);
      tl.from(q(`.rg${i}`), { y: -178, duration: 0.9, ease: "power2.inOut" }, `s1+=${k * 0.4}`);
      tl.to(q(`.rm${i}`), { opacity: 0.25, duration: 0.4 }, `s1+=${k * 0.4}`);
    });
    tl.to(q(".whole-l"), { opacity: 1, duration: 0.4 }, "s1+=1.2");
    tl.addLabel("s2");
    tl.to(q(".whole-l"), { opacity: 0, duration: 0.3 }, "s2");
    [1, 3].forEach((i, k) => {
      tl.to(q(`.rg${i}`), { opacity: 1, duration: 0.5 }, `s2+=${k * 0.5}`);
      tl.from(q(`.rg${i}`), { y: -178, duration: 0.9, ease: "power2.inOut" }, `s2+=${k * 0.5}`);
      tl.to(q(`.rm${i}`), { opacity: 0.25, duration: 0.4 }, `s2+=${k * 0.5}`);
    });
    tl.to(q(".split-l"), { opacity: 1, duration: 0.4 }, "s2+=1.2");
    // counting: the counter ticks once per read
    tl.addLabel("s3");
    tl.to(q(".counts"), { opacity: 1, duration: 0.4 }, "s3");
    const n = { v: 0 };
    tl.to(n, { v: 4, duration: 1.6, ease: "steps(4)", onUpdate: () => q(".count-n").forEach((el) => (el.textContent = String(Math.round(n.v)))) }, "s3+=0.4");
    [0, 1, 2, 3].forEach((i) => tl.to(q(`.rg${i} rect`), { attr: { fill: "#5ad1c8" }, duration: 0.2, yoyo: true, repeat: 1 }, `s3+=${(0.4 + i * 0.4).toFixed(2)}`));
  },
};

// ------------------------------------------------------------------ multiple testing

const NX = 25;
const NY = 16; // 400 dots; each stands for 50 genes = 20,000 genes

export const fdr: SceneDef = {
  render: (L) => {
    const r = rng(17);
    const dots = Array.from({ length: NX * NY }, (_, k) => ({ x: 52 + (k % NX) * 22, y: 52 + Math.floor(k / NX) * 18, u: r() }));
    // 20 of 400 (5%) pass p < 0.05 by chance; with BH almost none survive. In the last step 40 real changes are
    // added: padj < 0.05 calls many of them but not all (power is limited, F-DE-006), and 1 false call among 25 (4%).
    const sorted = dots.map((d, k) => [d.u, k] as const).sort((a, b) => a[0] - b[0]);
    const fp = new Set(sorted.slice(0, 20).map(([, k]) => k));
    const fpKept = new Set(sorted.slice(0, 1).map(([, k]) => k));
    const realList = sorted.slice(380).map(([, k]) => k).concat(sorted.slice(340, 360).map(([, k]) => k));
    const real = new Set(realList);
    const called = new Set(realList.filter((_, i) => i % 5 < 3)); // 24 of 40
    // the longest note ("1 false dot is reported too (dashed ring)") must end inside the 960-wide picture: the
    // viewer is exactly that wide on large screens, and the class slides always are (ADR-0030)
    const TX = 618;
    return (
      <>
        <Defs />
        {dots.map((d, k) => (
          <circle key={k} cx={d.x} cy={d.y} r={6.5} fill="#5a6780" stroke="#ffffff" strokeWidth={0} className={[fp.has(k) ? "fp" : "", fpKept.has(k) ? "fpk" : "", real.has(k) ? "real" : "", called.has(k) ? "called" : real.has(k) ? "missed" : ""].join(" ")} />
        ))}
        {/* what each kind of dot means is written beside a sample of it (no colour key to match); a dot is 50 genes,
            and the notes say so in words, not as "400 dots × 50 genes" (instructor's notes, 2026-12-01) */}
        <g className="t1" opacity={0}>
          <circle cx={TX} cy={62} r={6.5} fill="#5a6780" />
          <Label x={TX + 16} y={67} anchor="start" size={14}>
            {L("t1", "1 dot = 50 genes")}
          </Label>
          <Label x={TX + 16} y={87} anchor="start" size={12.5} color="#c9d1ee">
            {L("t1b", "400 dots = 20,000 genes, one test each")}
          </Label>
          <Label x={TX + 16} y={105} anchor="start" size={12.5} color="#9aa6d6">
            {L("t1c", "no gene truly changes")}
          </Label>
        </g>
        <g className="t2" opacity={0}>
          <circle cx={TX} cy={124} r={8} fill="#ff7a7a" />
          <Label x={TX + 16} y={129} anchor="start" size={14} color="#ffb0b0">
            {L("t2", "p < 0.05 by chance: 20 dots")}
          </Label>
          <Label x={TX + 16} y={149} anchor="start" size={12.5} color="#ffb0b0">
            {L("t2b", "≈ 1,000 genes, all false discoveries")}
          </Label>
        </g>
        <g className="t3" opacity={0}>
          <circle cx={TX} cy={186} r={7} fill="none" stroke="#ff7a7a" strokeWidth={2} />
          <Label x={TX + 16} y={191} anchor="start" size={14} color="#8be0a9">
            {L("t3", "after adjustment: padj < 0.05")}
          </Label>
          <Label x={TX + 16} y={211} anchor="start" size={12.5} color="#8be0a9">
            {L("t3b", "almost none of them pass now")}
          </Label>
        </g>
        <g className="t4" opacity={0}>
          <circle cx={TX} cy={62} r={6.5} fill="#ffd166" />
          <Label x={TX + 16} y={67} anchor="start" size={14} color="#ffd166">
            {L("t4", "now 40 dots truly change")}
          </Label>
          <circle cx={TX} cy={124} r={8} fill="#ffd166" stroke="#ffffff" strokeWidth={2.4} />
          <Label x={TX + 16} y={129} anchor="start" size={14}>
            {L("t5", "padj < 0.05 reports 24 of them")}
          </Label>
          <circle cx={TX} cy={186} r={6.5} fill="#8a7432" />
          <Label x={TX + 16} y={191} anchor="start" size={14} color="#d9c27a">
            {L("t6", "16 real changes are missed")}
          </Label>
        </g>
        {/* the last step: the false one among the reported, and the share that padj controls */}
        <g className="t5g" opacity={0}>
          <circle cx={TX} cy={236} r={8} fill="#ff7a7a" stroke="#ffffff" strokeWidth={2.4} strokeDasharray="2.5 2" />
          <Label x={TX + 16} y={241} anchor="start" size={14} color="#ffb0b0">
            {L("t5b", "1 false dot is reported too (dashed ring)")}
          </Label>
          <Label x={TX} y={284} anchor="start" size={14.5} color="#8be0a9">
            {L("t7", "false among the reported: 1 in 25 (4%)")}
          </Label>
          <Label x={TX} y={306} anchor="start" size={12.5} color="#8be0a9">
            {L("t7b", "padj < 0.05 keeps this at 5% or less, on average")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q("circle:not(g circle)"), { scale: 0, transformOrigin: "50% 50%", duration: 0.25, stagger: { each: 0.002, from: "random" } }, "s0");
    tl.to(q(".t1"), { opacity: 1, duration: 0.4 }, "s0+=0.6");
    tl.addLabel("s1");
    tl.to(q(".fp"), { attr: { fill: "#ff7a7a" }, scale: 1.25, transformOrigin: "50% 50%", duration: 0.3, stagger: 0.05 }, "s1");
    tl.to(q(".t2"), { opacity: 1, duration: 0.4 }, "s1+=0.4");
    // after the adjustment the chance hits no longer pass: they stay on the picture as empty rings
    tl.addLabel("s2");
    tl.to(q(".fp"), { attr: { fill: "#232a44", stroke: "#ff7a7a", "stroke-width": 1.8 }, scale: 1, duration: 0.5, stagger: 0.03 }, "s2");
    tl.to(q(".t3"), { opacity: 1, duration: 0.4 }, "s2+=0.5");
    // a new situation: some genes truly change. The first three notes leave (their 5% is a different 5%).
    tl.addLabel("s3");
    tl.to(q(".t1, .t2, .t3"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".fp"), { attr: { fill: "#5a6780", "stroke-width": 0 }, duration: 0.3 }, "s3");
    tl.to(q(".real"), { attr: { fill: "#ffd166" }, duration: 0.3, stagger: 0.03 }, "s3+=0.4");
    // padj < 0.05 reports (white ring) many of the real changes; the rest of the real changes are missed
    tl.to(q(".called"), { attr: { stroke: "#ffffff", "stroke-width": 2.4 }, scale: 1.25, transformOrigin: "50% 50%", duration: 0.3, stagger: 0.03 }, "s3+=1.8");
    tl.to(q(".missed"), { attr: { fill: "#8a7432" }, duration: 0.5 }, "s3+=2.8");
    tl.to(q(".t4"), { opacity: 1, duration: 0.4 }, "s3+=3.0");
    // one step of its own for the false one among the reported (dashed: not colour alone) and for the share
    tl.addLabel("s4");
    tl.to(q(".fpk"), { attr: { fill: "#ff7a7a", stroke: "#ffffff", "stroke-width": 2.4, "stroke-dasharray": "2.5 2" }, scale: 1.6, transformOrigin: "50% 50%", duration: 0.4 }, "s4+=0.2");
    tl.to(q(".fpk"), { scale: 1.25, duration: 0.4 }, "s4+=0.9");
    tl.to(q(".t5g"), { opacity: 1, duration: 0.4 }, "s4+=0.6");
  },
};

// ------------------------------------------------------------------ building a volcano plot

const VX0 = 320;
const VX1 = 920;
const VY0 = 316;
const VY1 = 40;
const LFC_MAX = 6;
const NLP_MAX = 320;
const vx = (lfc: number) => VX0 + ((lfc + LFC_MAX) / (2 * LFC_MAX)) * (VX1 - VX0);
/**
 * The vertical axis is compressed towards the top (a square-root scale), so that the strongest genes of the
 * dataset (padj down to 1e-300) fit on the picture without flattening everything else; the scene says so.
 */
const vy = (nlp: number) => VY0 - Math.sqrt(Math.min(nlp, NLP_MAX) / NLP_MAX) * (VY0 - VY1);

export const volcano: SceneDef = {
  render: (L) => {
    const genes = DATASET_INTRO.genes;
    // up, unchanged, down: the three genes of the sample scene, named only on the Command Deck (act34 `results_screen`)
    const names = [L("gene_a", "Gene A"), L("gene_b", "Gene B"), L("gene_c", "Gene C")];
    const r = rng(23);
    const bg = Array.from({ length: 260 }, () => {
      const lfc = (r() + r() + r() - 1.5) * 2.6;
      const nlp = Math.max(0, Math.abs(lfc) * (2 + r() * 9) + (r() - 0.5) * 3);
      return { lfc, nlp };
    });
    return (
      <>
        <Defs />
        <g className="table">
          <rect x={14} y={60} width={284} height={146} rx={8} fill="#0f1733" stroke="#2c3a6e" />
          <text x={28} y={88} fill="#9aa6d6" fontSize={13.5} fontFamily={MONO} style={{ whiteSpace: "pre" }}>
            {"gene     log2FC   padj"}
          </text>
          {genes.map((g, i) => (
            <text key={g.symbol} className={`row row${i}`} x={28} y={120 + i * 30} fill={GENE_ROLE[i]} fontSize={14.5} fontWeight={700} fontFamily={MONO} style={{ whiteSpace: "pre" }}>
              {`${String(names[i]).padEnd(8)} ${g.log2fc.toFixed(2).padStart(6)}   ${formatPadj(g.padj)}`}
            </text>
          ))}
        </g>
        <g className="axes" opacity={0}>
          <line x1={VX0} y1={VY0} x2={VX1} y2={VY0} stroke="#9aa6d6" strokeWidth={2} />
          <line x1={vx(0)} y1={VY0} x2={vx(0)} y2={VY1} stroke="#9aa6d6" strokeDasharray="2 4" />
          <Label x={(VX0 + VX1) / 2} y={VY0 + 26} size={12} color="#9aa6d6">
            {L("xax", "log2 fold change (← down · up →)")}
          </Label>
          <Label x={vx(0) + 8} y={VY1 + 4} size={12} color="#9aa6d6" anchor="start">
            {L("yax", "−log10 padj ↑")}
          </Label>
        </g>
        <g className="bg" opacity={0}>
          {bg.map((p, i) => (
            <circle key={i} cx={vx(p.lfc)} cy={vy(p.nlp)} r={3} fill="#9aa6d6" fillOpacity={0.5} />
          ))}
        </g>
        {genes.map((g, i) => {
          const nlp = -Math.log10(g.padj);
          return (
            <g key={g.symbol} className={`pt pt${i}`} data-fx={28 + 60 - vx(g.log2fc)} data-fy={116 + i * 30 - vy(nlp)} opacity={0}>
              <circle cx={vx(g.log2fc)} cy={vy(nlp)} r={8} fill={GENE_ROLE[i]} stroke={INK} strokeWidth={1.5} />
              {/* a gene at the bottom of the plot: its name sits above the padj threshold line, not across it */}
              <Label x={vx(g.log2fc) + (g.log2fc < 0 ? -10 : 10)} y={vy(nlp) - (nlp < 3 ? 27 : 10)} anchor={g.log2fc < 0 ? "end" : "start"} size={12} color={GENE_ROLE[i]}>
                {names[i]}
              </Label>
            </g>
          );
        })}
        <g className="thr" opacity={0}>
          <line x1={VX0} y1={vy(-Math.log10(0.05))} x2={VX1} y2={vy(-Math.log10(0.05))} stroke="#ffd166" strokeDasharray="6 4" />
          <line x1={vx(-1)} y1={VY0} x2={vx(-1)} y2={VY1} stroke="#ffd166" strokeDasharray="6 4" />
          <line x1={vx(1)} y1={VY0} x2={vx(1)} y2={VY1} stroke="#ffd166" strokeDasharray="6 4" />
          <Label x={VX1} y={vy(-Math.log10(0.05)) - 8} anchor="end" size={12} color="#ffd166">
            {L("thr", "padj < 0.05 and |log2FC| > 1")}
          </Label>
          <Label x={vx(-1) - 8} y={VY1 + 34} anchor="end" size={12} color="#ffd166">
            {L("thr_l", "down: worth a look")}
          </Label>
          <Label x={vx(1) + 8} y={VY1 + 34} anchor="start" size={12} color="#ffd166">
            {L("thr_r", "up: worth a look")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".axes"), { opacity: 1, duration: 0.6 }, "s0");
    tl.addLabel("s1");
    q(".pt").forEach((el, i) => {
      tl.fromTo(
        el,
        { opacity: 0, x: Number(el.getAttribute("data-fx")), y: Number(el.getAttribute("data-fy")) },
        { opacity: 1, x: 0, y: 0, duration: 1.1, ease: "power2.inOut" },
        `s1+=${i * 0.35}`,
      );
    });
    tl.addLabel("s2");
    tl.to(q(".bg"), { opacity: 1, duration: 0.8 }, "s2");
    tl.addLabel("s3");
    tl.to(q(".thr"), { opacity: 1, duration: 0.6 }, "s3");
  },
};
