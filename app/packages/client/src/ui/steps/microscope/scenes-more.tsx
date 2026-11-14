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
const FX = 70;
const FY = [96, 136, 176, 216];
/** Char width: 8.6 px at 14 px, narrower for long reads so that the record fits (100 bases: 8.0 px). */
const CHW = Math.min(8.6, 800 / Math.max(1, (REC[1] ?? "").length));
const FONT = Math.round((CHW / 8.6) * 14 * 10) / 10;
/** Quality characters we decode: the first base, then the first base of each other quality character (index in the string). */
const DECODE = ((q: string) => {
  const out = [0];
  for (let i = 1; i < q.length && out.length < 4; i++) if (!out.some((j) => q[j] === q[i])) out.push(i);
  return out;
})(REC[3] ?? "");
/** Centre of the k-th decoding box. */
const boxX = (k: number) => 480 + (k - (DECODE.length - 1) / 2) * 200;
const phred = (c: string) => c.charCodeAt(0) - 33;

export const fastq: SceneDef = {
  legend: (L) => [
    { color: "#9aa6d6", label: L("l1", "line 1: name") },
    { color: BASE.A!, label: L("l2", "line 2: bases") },
    { color: "#ffd166", label: L("l4", "line 4: quality") },
  ],
  render: (L) => {
    const [h, seqL, plus, qual] = [REC[0] ?? "", REC[1] ?? "", REC[2] ?? "+", REC[3] ?? ""];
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
            <tspan key={i} x={FX + i * CHW} fill={phred(c) >= 30 ? "#7bd389" : phred(c) >= 20 ? "#f7c948" : "#ff7a7a"} className={DECODE.includes(i) ? `qc qc${i}` : undefined}>
              {c}
            </tspan>
          ))}
        </text>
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
        {DECODE.map((i, k) => {
          const c = qual[i] ?? "F";
          const q = phred(c);
          const x = FX + i * CHW + 4;
          return (
            <g key={i} className="dec" opacity={0}>
              <line x1={x} y1={FY[3]! + 6} x2={boxX(k)} y2={262} stroke="#9aa6d6" strokeWidth={1} strokeDasharray="3 3" />
              <rect x={boxX(k) - 70} y={262} width={140} height={46} rx={8} fill="#0f1733" stroke={q >= 30 ? "#7bd389" : q >= 20 ? "#f7c948" : "#ff7a7a"} />
              <text x={boxX(k)} y={281} fill="#e8ecff" fontSize={13} fontFamily={MONO} textAnchor="middle" fontWeight={700}>
                {`'${c}' ${c.charCodeAt(0)}−33 = Q${q}`}
              </text>
              <text className="perr" x={boxX(k)} y={299} fill="#9aa6d6" fontSize={11.5} fontFamily={MONO} textAnchor="middle" opacity={0}>
                {q >= 10 ? `1 error in ${Math.round(10 ** (q / 10)).toLocaleString("en")}` : `${Math.round(10 ** (-q / 10) * 100)}% error`}
              </text>
            </g>
          );
        })}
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
    tl.addLabel("s2");
    tl.to(q(".dec"), { opacity: 1, duration: 0.4, stagger: 0.25 }, "s2");
    tl.addLabel("s3");
    tl.to(q(".perr"), { opacity: 1, duration: 0.4, stagger: 0.2 }, "s3");
  },
};

// ------------------------------------------------------------------ spliced alignment

const GY = 250; // genome line
const EXONS = [
  { x0: 120, x1: 250 },
  { x0: 420, x1: 540 },
  { x0: 720, x1: 850 },
];
/** mRNA coordinates: exons joined, drawn above the genome. */
const MRNA_X0 = 240;
const MY = 92;

export const align: SceneDef = {
  legend: (L) => [
    { color: REGION.insert, label: L("exon", "exon (in the mRNA)") },
    { color: "#5a6780", label: L("intron", "intron (spliced out)") },
    { color: "#e8ecff", label: L("read", "read") },
  ],
  render: (L) => {
    const exLen = EXONS.map((e) => e.x1 - e.x0);
    const mx = (k: number) => MRNA_X0 + exLen.slice(0, k).reduce((a, b) => a + b, 0);
    // reads drawn in mRNA coordinates; read 2 crosses the exon 1|2 junction
    const reads = [
      { m0: 20, len: 60, ex: [[0, 20, 80]] as Array<[number, number, number]> },
      { m0: exLen[0]! - 30, len: 60, ex: [[0, exLen[0]! - 30, exLen[0]!], [1, 0, 30]] as Array<[number, number, number]> },
      { m0: exLen[0]! + 50, len: 60, ex: [[1, 50, 110]] as Array<[number, number, number]> },
      { m0: exLen[0]! + exLen[1]! - 20, len: 60, ex: [[1, exLen[1]! - 20, exLen[1]!], [2, 0, 40]] as Array<[number, number, number]> },
    ];
    return (
      <>
        <Defs />
        <Label x={MRNA_X0 - 12} y={MY + 4} anchor="end" size={12} color="#bfeacb">
          {L("mrna", "mRNA / reads")}
        </Label>
        {EXONS.map((e, k) => (
          <rect key={k} x={mx(k)} y={MY - 8} width={exLen[k]!} height={16} rx={3} fill={shade(REGION.insert, -0.1 * k)} stroke={INK} strokeWidth={1.2} />
        ))}
        {reads.map((r, i) => (
          <rect key={i} className={`rm rm${i}`} x={MRNA_X0 + r.m0} y={MY - 34 - (i % 2) * 14} width={r.len} height={8} rx={4} fill="#e8ecff" opacity={0} />
        ))}
        <Label x={100} y={GY + 4} anchor="end" size={12} color="#9aa6d6">
          {L("genome", "genome")}
        </Label>
        <line x1={110} y1={GY} x2={880} y2={GY} stroke="#5a6780" strokeWidth={3} />
        {EXONS.map((e, k) => (
          <rect key={k} x={e.x0} y={GY - 10} width={e.x1 - e.x0} height={20} rx={3} fill={shade(REGION.insert, -0.1 * k)} stroke={INK} strokeWidth={1.2} />
        ))}
        <Label x={(EXONS[0]!.x1 + EXONS[1]!.x0) / 2} y={GY + 30} size={11} color="#9aa6d6">
          {L("intron_l", "intron")}
        </Label>
        <Label x={(EXONS[1]!.x1 + EXONS[2]!.x0) / 2} y={GY + 30} size={11} color="#9aa6d6">
          {L("intron_l", "intron")}
        </Label>
        {reads.map((r, i) => (
          <g key={i} className={`rg rg${i}`} opacity={0}>
            {r.ex.map(([k, a, b], j) => (
              <rect key={j} x={EXONS[k]!.x0 + a} y={GY - 34 - (i % 2) * 14} width={b - a} height={8} rx={4} fill="#e8ecff" />
            ))}
            {r.ex.length > 1 && (
              <path
                d={`M${EXONS[r.ex[0]![0]]!.x0 + r.ex[0]![2]},${GY - 30 - (i % 2) * 14} Q${(EXONS[r.ex[0]![0]]!.x1 + EXONS[r.ex[1]![0]]!.x0) / 2},${GY - 90 - (i % 2) * 14} ${EXONS[r.ex[1]![0]]!.x0},${GY - 30 - (i % 2) * 14}`}
                fill="none"
                stroke="#ffd166"
                strokeWidth={2}
                strokeDasharray="5 4"
              />
            )}
          </g>
        ))}
        <Label x={(EXONS[0]!.x1 + EXONS[1]!.x0) / 2} y={GY - 100} size={11.5} color="#ffd166" className="split-l" opacity={0}>
          {L("split", "split read: jumps the intron")}
        </Label>
        <g className="counts" opacity={0}>
          <Tag x={480} y={340} text={L("count", "reads on this gene: 4 → Salmon counts them per transcript and gene")} color="#5ad1c8" size={11.5} />
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".rm"), { opacity: 1, duration: 0.3, stagger: 0.15 }, "s0+=0.3");
    tl.addLabel("s1");
    [0, 2].forEach((i, k) => {
      tl.to(q(`.rg${i}`), { opacity: 1, duration: 0.5 }, `s1+=${k * 0.4}`);
      tl.from(q(`.rg${i}`), { y: -150, duration: 0.8, ease: "power2.inOut" }, `s1+=${k * 0.4}`);
    });
    tl.addLabel("s2");
    [1, 3].forEach((i, k) => {
      tl.to(q(`.rg${i}`), { opacity: 1, duration: 0.5 }, `s2+=${k * 0.5}`);
      tl.from(q(`.rg${i}`), { y: -150, duration: 0.9, ease: "power2.inOut" }, `s2+=${k * 0.5}`);
    });
    tl.to(q(".split-l"), { opacity: 1, duration: 0.4 }, "s2+=1.2");
    tl.addLabel("s3");
    tl.to(q(".counts"), { opacity: 1, duration: 0.5 }, "s3");
  },
};

// ------------------------------------------------------------------ multiple testing

const NX = 25;
const NY = 16; // 400 dots; each stands for 50 genes = 20,000 genes

export const fdr: SceneDef = {
  legend: (L) => [
    { color: "#5a6780", label: L("null", "50 genes with no real change") },
    { color: "#ff7a7a", label: L("fp", "false discovery (passes by chance; dashed ring if reported)") },
    { color: "#ffd166", label: L("true", "real change, reported (white ring)") },
    { color: "#8a7432", label: L("missed", "real change, missed") },
  ],
  render: (L) => {
    const r = rng(17);
    const dots = Array.from({ length: NX * NY }, (_, k) => ({ x: 120 + (k % NX) * 22, y: 70 + Math.floor(k / NX) * 17, u: r() }));
    // 20 of 400 (5%) pass p < 0.05 by chance; with BH almost none survive. In the last step 40 real changes are
    // added: padj < 0.05 calls many of them but not all (power is limited, F-DE-006), and 1 false call among 25 (4%).
    const sorted = dots.map((d, k) => [d.u, k] as const).sort((a, b) => a[0] - b[0]);
    const fp = new Set(sorted.slice(0, 20).map(([, k]) => k));
    const fpKept = new Set(sorted.slice(0, 1).map(([, k]) => k));
    const realList = sorted.slice(380).map(([, k]) => k).concat(sorted.slice(340, 360).map(([, k]) => k));
    const real = new Set(realList);
    const called = new Set(realList.filter((_, i) => i % 5 < 3)); // 24 of 40
    return (
      <>
        <Defs />
        {dots.map((d, k) => (
          <circle key={k} cx={d.x} cy={d.y} r={6} fill="#5a6780" stroke="#ffffff" strokeWidth={0} className={[fp.has(k) ? "fp" : "", fpKept.has(k) ? "fpk" : "", real.has(k) ? "real" : "", called.has(k) ? "called" : real.has(k) ? "missed" : ""].join(" ")} />
        ))}
        <Label x={690} y={110} anchor="start" size={13} className="t1" opacity={0}>
          {L("t1", "20,000 tests")}
        </Label>
        <Label x={690} y={140} anchor="start" size={13} className="t2" opacity={0} color="#ff9f9f">
          {L("t2", "p < 0.05: ~1,000 by chance")}
        </Label>
        <Label x={690} y={170} anchor="start" size={13} className="t3" opacity={0} color="#7bd389">
          {L("t3", "padj < 0.05 (BH)")}
        </Label>
        <Label x={690} y={200} anchor="start" size={13} className="t4" opacity={0} color="#ffd166">
          {L("t4", "real changes found (not all)")}
        </Label>
        <Label x={690} y={220} anchor="start" size={13} className="t4" opacity={0} color="#ffd166">
          {L("t5", "≤ 5% of reported genes false")}
        </Label>
        <Label x={690} y={240} anchor="start" size={13} className="t4" opacity={0} color="#ffd166">
          {L("t6", "(on average)")}
        </Label>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q("circle"), { scale: 0, transformOrigin: "50% 50%", duration: 0.25, stagger: { each: 0.002, from: "random" } }, "s0");
    tl.to(q(".t1"), { opacity: 1, duration: 0.4 }, "s0+=0.6");
    tl.addLabel("s1");
    tl.to(q(".fp"), { attr: { fill: "#ff7a7a" }, scale: 1.25, transformOrigin: "50% 50%", duration: 0.3, stagger: 0.05 }, "s1");
    tl.to(q(".t2"), { opacity: 1, duration: 0.4 }, "s1+=0.4");
    tl.addLabel("s2");
    tl.to(q(".fp"), { attr: { fill: "#5a6780" }, scale: 1, duration: 0.5 }, "s2");
    tl.to(q(".t3"), { opacity: 1, duration: 0.4 }, "s2+=0.3");
    tl.addLabel("s3");
    tl.to(q(".real"), { attr: { fill: "#ffd166" }, duration: 0.3, stagger: 0.03 }, "s3");
    // padj < 0.05 calls (white ring) many real changes and one false one; the rest of the real changes are missed
    tl.to(q(".called, .fpk"), { attr: { "stroke-width": 2.4 }, scale: 1.25, transformOrigin: "50% 50%", duration: 0.3, stagger: 0.03 }, "s3+=1.4");
    tl.to(q(".fpk"), { attr: { fill: "#ff7a7a", "stroke-dasharray": "2.5 2" }, duration: 0.3 }, "s3+=1.4"); // dashed: not colour alone
    tl.to(q(".missed"), { attr: { fill: "#8a7432" }, duration: 0.5 }, "s3+=2.4");
    tl.to(q(".t4"), { opacity: 1, duration: 0.4 }, "s3+=2.6");
  },
};

// ------------------------------------------------------------------ building a volcano plot

const VX0 = 300;
const VX1 = 900;
const VY0 = 320;
const VY1 = 60;
const LFC_MAX = 6;
const NLP_MAX = 90;
const vx = (lfc: number) => VX0 + ((lfc + LFC_MAX) / (2 * LFC_MAX)) * (VX1 - VX0);
const vy = (nlp: number) => VY0 - (Math.min(nlp, NLP_MAX) / NLP_MAX) * (VY0 - VY1);

export const volcano: SceneDef = {
  legend: (L) => [
    ...DATASET_INTRO.genes.map((g, i) => ({ color: GENE_ROLE[i]!, label: g.symbol })),
    { color: "#9aa6d6", label: L("others", "other genes (schematic)") },
  ],
  render: (L) => {
    const genes = DATASET_INTRO.genes;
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
          <rect x={20} y={70} width={250} height={130} rx={8} fill="#0f1733" stroke="#2c3a6e" />
          <text x={34} y={94} fill="#9aa6d6" fontSize={12} fontFamily={MONO} style={{ whiteSpace: "pre" }}>
            {"gene     log2FC   padj"}
          </text>
          {genes.map((g, i) => (
            <text key={g.symbol} className={`row row${i}`} x={34} y={122 + i * 26} fill={GENE_ROLE[i]} fontSize={12.5} fontWeight={700} fontFamily={MONO} style={{ whiteSpace: "pre" }}>
              {`${g.symbol.padEnd(8)} ${g.log2fc.toFixed(2).padStart(6)}   ${formatPadj(g.padj)}`}
            </text>
          ))}
        </g>
        <g className="axes" opacity={0}>
          <line x1={VX0} y1={VY0} x2={VX1} y2={VY0} stroke="#9aa6d6" />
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
            <circle key={i} cx={vx(p.lfc)} cy={vy(p.nlp)} r={2.6} fill="#9aa6d6" fillOpacity={0.45} />
          ))}
        </g>
        {genes.map((g, i) => {
          const nlp = -Math.log10(g.padj);
          return (
            <g key={g.symbol} className={`pt pt${i}`} data-fx={34 + 60 - vx(g.log2fc)} data-fy={118 + i * 26 - vy(nlp)} opacity={0}>
              <circle cx={vx(g.log2fc)} cy={vy(nlp)} r={7} fill={GENE_ROLE[i]} stroke={INK} strokeWidth={1.5} />
              <Label x={vx(g.log2fc) + (g.log2fc < 0 ? -10 : 10)} y={vy(nlp) - 10} anchor={g.log2fc < 0 ? "end" : "start"} size={12} color={GENE_ROLE[i]}>
                {g.symbol}
              </Label>
            </g>
          );
        })}
        <g className="thr" opacity={0}>
          <line x1={VX0} y1={vy(-Math.log10(0.05))} x2={VX1} y2={vy(-Math.log10(0.05))} stroke="#ffd166" strokeDasharray="6 4" />
          <line x1={vx(-1)} y1={VY0} x2={vx(-1)} y2={VY1} stroke="#ffd166" strokeDasharray="6 4" />
          <line x1={vx(1)} y1={VY0} x2={vx(1)} y2={VY1} stroke="#ffd166" strokeDasharray="6 4" />
          <Label x={VX1} y={vy(-Math.log10(0.05)) - 6} anchor="end" size={11} color="#ffd166">
            {L("thr", "padj < 0.05 and |log2FC| > 1")}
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
