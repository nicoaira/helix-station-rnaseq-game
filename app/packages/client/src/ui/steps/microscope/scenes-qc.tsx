/**
 * How to read a FastQC report (instructor's notes, 2026-11-23: "let Phred show a more visual explanation"). Phred
 * shows it after the trainee has run FastQC by hand and before the class's sixteen real reports.
 *  1. one report per file; its list of checks (modules), each with a verdict;
 *  2. the first plot: position in the read across, Phred quality up, on a green / orange / red background;
 *  3. one box per position: median, quartiles, 10% and 90% points, the mean (F-QC-009). In this file all five are
 *     Q37 at every position, so a box has no height and its line no length: an example box, with its parts named,
 *     shows what to look for (instructor's note, 2026-11-24: "the boxes are too tiny", "where is the white line?").
 *     The example sits over the list of modules, not in the plot, where it would read as data (pedagogy review);
 *  4. what a poor run looks like, beside this file;
 *  5. a verdict is not a decision: flags every file shares against a flag only one file has (F-QC-001).
 * Real data: the verdicts are those of the whole read-1 file of tube 1 (the pipeline's FastQC report,
 * FASTQC_SUMMARY); the boxes are computed from the first reads of that file (FASTQ_QUALITY, 4,000 reads). The poor
 * run of step 4 and the small table of step 5 are drawn examples, and say so on the picture.
 */
import type { ReactElement } from "react";
import { FASTQ_QUALITY, FASTQC_SUMMARY } from "@ttt/content";
import { PRACTICE_LIBRARY } from "@ttt/shared";
import { Defs, INK, Label } from "./kit";
import type { SceneDef } from "./types";

const SAMPLE = PRACTICE_LIBRARY.replace(".kitA", "");
const QUALITY = FASTQ_QUALITY.files[`${PRACTICE_LIBRARY}_1`];
const REPORT = FASTQC_SUMMARY?.reports[`kitA/${SAMPLE}_raw_1`];

type Verdict = "PASS" | "WARN" | "FAIL";
const VERDICT: Record<Verdict, string> = { PASS: "#5fd38d", WARN: "#f7a83a", FAIL: "#ff6b6b" };
const MUTED = "#9aa6d6";

/** The verdict mark of FastQC: a tick, an exclamation mark or a cross (the shape says it, not the colour alone). */
function Mark({ x, y, v, r = 9 }: { x: number; y: number; v: Verdict; r?: number }): ReactElement {
  const k = r / 9;
  return (
    <g transform={`translate(${x},${y})`}>
      <circle r={r} fill={VERDICT[v]} stroke={INK} strokeWidth={1.2} />
      {v === "PASS" && <path d={`M${-4.5 * k},${0.5 * k} L${-1.2 * k},${3.8 * k} L${4.8 * k},${-3.6 * k}`} fill="none" stroke={INK} strokeWidth={2.4 * k} strokeLinecap="round" strokeLinejoin="round" />}
      {v === "WARN" && (
        <>
          <path d={`M0,${-5 * k} L0,${1.4 * k}`} stroke={INK} strokeWidth={2.6 * k} strokeLinecap="round" />
          <circle cy={4.6 * k} r={1.5 * k} fill={INK} />
        </>
      )}
      {v === "FAIL" && <path d={`M${-3.8 * k},${-3.8 * k} L${3.8 * k},${3.8 * k} M${3.8 * k},${-3.8 * k} L${-3.8 * k},${3.8 * k}`} stroke={INK} strokeWidth={2.6 * k} strokeLinecap="round" />}
    </g>
  );
}

// ---- the report page (left) and the plot (right)
const PAGE = { x: 18, y: 14, w: 286, h: 332 };
const PLOT = { x0: 392, x1: 932, y0: 44, y1: 292 };
const QMAX = 40;
const qy = (q: number) => PLOT.y1 - (Math.max(0, Math.min(QMAX, q)) / QMAX) * (PLOT.y1 - PLOT.y0);
const px = (pos: number, n: number) => PLOT.x0 + ((pos - 0.5) / n) * (PLOT.x1 - PLOT.x0);
/** The bands of FastQC's own plot: very good (green), reasonable (orange), poor (red). */
const BANDS = [
  { from: 28, to: QMAX, color: "#1e6b46" },
  { from: 20, to: 28, color: "#7a5a1c" },
  { from: 0, to: 20, color: "#7a2b33" },
];

/**
 * The example box of step 3 (a drawing, not data): its panel covers the list of modules below the highlighted row,
 * outside the plot, so that its heights are not read on the plot's quality axis.
 */
const AN = { x: 22, y: 122, w: 312, h: 216 };
const AN_BOX = { cx: AN.x + 44, w: 36, p90: AN.y + 38, q3: AN.y + 68, median: AN.y + 90, mean: AN.y + 130, q1: AN.y + 184, p10: AN.y + 204 };
/** The parts of the example box, in the order they are shown: where the dotted leader starts, and its height. */
const AN_PARTS = [
  { key: "part_box", fallback: "yellow box: the middle half of the scores", from: AN_BOX.cx + AN_BOX.w / 2 + 2, y: AN_BOX.q1 - 14, color: "#f7e04a" },
  { key: "part_line", fallback: "white line: the middle 80% of the scores", from: AN_BOX.cx + 2, y: AN_BOX.p90 + 12, color: "#ffffff" },
  { key: "part_median", fallback: "red line: the median (the middle score)", from: AN_BOX.cx + AN_BOX.w / 2 + 2, y: AN_BOX.median, color: "#ff9d9d" },
  { key: "part_mean", fallback: "blue line: the mean (the average score)", from: AN_BOX.cx + 38, y: AN_BOX.mean, color: "#9cc8ff" },
];

/** A drawn example of a poor run: the median quality by position (not data of the game). */
const poorMedian = (pos: number, n: number) => 37 - 27 * Math.pow(Math.max(0, pos / n - 0.25) / 0.75, 1.6);

/** The small table of step 5: flags every file shares, and a flag only one file has (an example, not the class's files). */
const TABLE: Array<{ key: string; fallback: string; marks: Verdict[] }> = [
  { key: "m_content", fallback: "Per base sequence content", marks: ["FAIL", "FAIL", "FAIL", "FAIL"] },
  { key: "m_dup", fallback: "Sequence Duplication Levels", marks: ["WARN", "WARN", "WARN", "WARN"] },
  { key: "m_quality", fallback: "Per base sequence quality", marks: ["PASS", "PASS", "FAIL", "PASS"] },
];

export const qc_report: SceneDef = {
  render: (L) => {
    const modules = REPORT?.modules ?? [];
    const boxes = QUALITY?.per_base_quality ?? [];
    const n = boxes.length || 100;
    const bw = ((PLOT.x1 - PLOT.x0) / n) * 0.7;
    const rowH = Math.min(25, (PAGE.h - 74) / Math.max(1, modules.length));
    return (
      <>
        <Defs />
        {/* the report: its list of modules, with the verdicts of this file */}
        <g className="qc-page">
          <rect x={PAGE.x} y={PAGE.y} width={PAGE.w} height={PAGE.h} rx={8} fill="#141d3e" stroke={MUTED} strokeWidth={1.6} />
          <Label x={PAGE.x + 14} y={PAGE.y + 26} size={14} anchor="start">
            {L("report", "FastQC report")}
          </Label>
          <Label x={PAGE.x + 14} y={PAGE.y + 46} size={11.4} color={MUTED} anchor="start">
            {`${SAMPLE}_1.fastq.gz`}
          </Label>
          {modules.map((m, i) => (
            <g key={m.module} className="qc-module" opacity={0}>
              <Mark x={PAGE.x + 22} y={PAGE.y + 70 + i * rowH} v={m.status} r={8} />
              <Label x={PAGE.x + 38} y={PAGE.y + 75 + i * rowH} size={11.4} anchor="start" weight={500}>
                {m.module}
              </Label>
            </g>
          ))}
        </g>
        <g className="qc-hl-first" opacity={0}>
          <rect x={PAGE.x + 8} y={PAGE.y + 70 + rowH - rowH / 2} width={PAGE.w - 16} height={rowH} rx={5} fill="none" stroke="#ffd166" strokeWidth={2.4} />
        </g>
        {/* the plot of "Per base sequence quality" */}
        <g className="qc-plot" opacity={0}>
          <Label x={(PLOT.x0 + PLOT.x1) / 2} y={PLOT.y0 - 16} size={13.4}>
            {L("plot_title", "Per base sequence quality")}
          </Label>
          {BANDS.map((b) => (
            <rect key={b.from} x={PLOT.x0} y={qy(b.to)} width={PLOT.x1 - PLOT.x0} height={qy(b.from) - qy(b.to)} fill={b.color} fillOpacity={0.55} />
          ))}
          <rect x={PLOT.x0} y={PLOT.y0} width={PLOT.x1 - PLOT.x0} height={PLOT.y1 - PLOT.y0} fill="none" stroke={MUTED} strokeWidth={1.4} />
          {[0, 10, 20, 30, 40].map((q) => (
            <g key={q}>
              <path d={`M${PLOT.x0 - 5},${qy(q)} L${PLOT.x0},${qy(q)}`} stroke={MUTED} strokeWidth={1.4} />
              <Label x={PLOT.x0 - 9} y={qy(q) + 5} size={11.4} color={MUTED} anchor="end" weight={500}>
                {q}
              </Label>
            </g>
          ))}
          {[1, 25, 50, 75, n].map((pos) => (
            <g key={pos}>
              <path d={`M${px(pos, n)},${PLOT.y1} L${px(pos, n)},${PLOT.y1 + 5}`} stroke={MUTED} strokeWidth={1.4} />
              <Label x={px(pos, n)} y={PLOT.y1 + 21} size={11.4} color={MUTED} weight={500}>
                {pos}
              </Label>
            </g>
          ))}
          <Label x={(PLOT.x0 + PLOT.x1) / 2} y={PLOT.y1 + 42} size={12.2} className="qc-xlab">
            {L("x_axis", "position in the read (base 1 to 100)")}
          </Label>
          <text
            x={PLOT.x0 - 44}
            y={(PLOT.y0 + PLOT.y1) / 2}
            fill="#e8ecff"
            fontSize={14}
            fontWeight={600}
            fontFamily="system-ui, sans-serif"
            textAnchor="middle"
            transform={`rotate(-90 ${PLOT.x0 - 44} ${(PLOT.y0 + PLOT.y1) / 2})`}
            className="qc-ylab"
          >
            {L("y_axis", "quality (Phred score)")}
          </text>
          <g className="qc-bands">
            <Label x={PLOT.x0 + 8} y={qy(31) + 5} size={11.4} color="#a8f0c6" anchor="start">
              {L("band_good", "very good")}
            </Label>
            <Label x={PLOT.x0 + 8} y={qy(24) + 5} size={11.4} color="#ffd591" anchor="start">
              {L("band_ok", "reasonable")}
            </Label>
            <Label x={PLOT.x0 + 8} y={qy(14) + 5} size={11.4} color="#ffb3b3" anchor="start">
              {L("band_poor", "poor")}
            </Label>
          </g>
        </g>
        {/* one box per position: the quality of all reads at that base */}
        <g className="qc-boxes" opacity={0}>
          {boxes.map((b, i) => {
            const x = px(i + 1, n);
            return (
              <g key={i}>
                <path d={`M${x},${qy(b.p90)} L${x},${qy(b.p10)}`} stroke="#e8ecff" strokeWidth={1} />
                <rect x={x - bw / 2} y={qy(b.q3) - 2.5} width={bw} height={qy(b.q1) - qy(b.q3) + 5} fill="#f7e04a" stroke={INK} strokeWidth={0.5} />
                <path d={`M${x - bw / 2},${qy(b.median)} L${x + bw / 2},${qy(b.median)}`} stroke="#e23a3a" strokeWidth={1.4} />
              </g>
            );
          })}
          <path d={boxes.map((b, i) => `${i ? "L" : "M"}${px(i + 1, n)},${qy(b.mean)}`).join(" ")} fill="none" stroke="#62a8ff" strokeWidth={1.8} />
        </g>
        {/* an example box: the name of each part is written beside it (a drawing, not this file's numbers) */}
        <g className="qc-box-key" opacity={0}>
          <rect x={AN.x} y={AN.y} width={AN.w} height={AN.h} rx={10} fill={INK} stroke={MUTED} strokeWidth={1.4} />
          <Label x={AN.x + 14} y={AN.y + 26} size={12.2} anchor="start">
            {L("box_title", "an example box (not this file)")}
          </Label>
          {/* the line from the 10% point to the 90% point, with its end marks */}
          <path
            className="qc-an-line"
            d={`M${AN_BOX.cx},${AN_BOX.p90} L${AN_BOX.cx},${AN_BOX.p10} M${AN_BOX.cx - 8},${AN_BOX.p90} l16,0 M${AN_BOX.cx - 8},${AN_BOX.p10} l16,0`}
            stroke="#ffffff"
            strokeWidth={2.2}
            fill="none"
          />
          <rect className="qc-an-box" x={AN_BOX.cx - AN_BOX.w / 2} y={AN_BOX.q3} width={AN_BOX.w} height={AN_BOX.q1 - AN_BOX.q3} fill="#f7e04a" stroke={INK} strokeWidth={1} />
          <path className="qc-an-median" d={`M${AN_BOX.cx - AN_BOX.w / 2},${AN_BOX.median} l${AN_BOX.w},0`} stroke="#e23a3a" strokeWidth={3.4} />
          <path className="qc-an-mean" d={`M${AN_BOX.cx - 36},${AN_BOX.mean} l72,0`} stroke="#62a8ff" strokeWidth={3} />
          {AN_PARTS.map((part) => {
            // "yellow box: the middle half of the scores" is written on two lines: the part's name, then what it shows
            const [name, ...rest] = L(part.key, part.fallback).split(": ");
            return (
              <g key={part.key} className={`qc-an-part qc-an-${part.key}`}>
                <path d={`M${part.from},${part.y} L${AN_BOX.cx + 48},${part.y}`} stroke={part.color} strokeWidth={1.2} strokeDasharray="2 3" />
                <Label x={AN_BOX.cx + 54} y={part.y - 2.5} size={11.6} anchor="start" weight={700} color={part.color}>
                  {rest.length ? `${name}:` : name}
                </Label>
                {rest.length > 0 && (
                  <Label x={AN_BOX.cx + 54} y={part.y + 12.5} size={11.4} anchor="start" weight={500}>
                    {rest.join(": ")}
                  </Label>
                )}
              </g>
            );
          })}
        </g>
        {/* this file, named on its own boxes: step 3 says why nothing but a flat mark shows */}
        <g className="qc-flat" opacity={0}>
          <path d={`M${px(55, n)},${qy(37) + 7} L${px(55, n)},${qy(37) + 24}`} stroke="#f7e04a" strokeWidth={1.4} />
          <Label x={px(55, n)} y={qy(37) + 39} size={12.2} color="#f7e04a">
            {L("flat", "this file: high early, wider towards the 3′ end")}
          </Label>
        </g>
        <g className="qc-yours" opacity={0}>
          <Label x={PLOT.x1 - 8} y={qy(37) - 5.5} size={11.4} color="#f7e04a" anchor="end">
            {L("yours", "this file")}
          </Label>
        </g>
        {/* a poor run, for comparison (an example) */}
        <g className="qc-poor" opacity={0}>
          {Array.from({ length: 20 }, (_, k) => {
            const pos = (k + 1) * 5 - 2;
            const x = px(pos, n);
            const med = poorMedian(pos, n);
            const spread = 1 + 6 * (pos / n);
            const w = bw * 3.2;
            return (
              <g key={k}>
                <path d={`M${x},${qy(med + spread * 1.6)} L${x},${qy(med - spread * 2.2)}`} stroke="#ffffff" strokeWidth={1.2} />
                <rect x={x - w / 2} y={qy(med + spread)} width={w} height={qy(med - spread) - qy(med + spread)} fill="#f7e04a" fillOpacity={0.38} stroke="#fff3a0" strokeWidth={1.4} strokeDasharray="4 3" />
                <path d={`M${x - w / 2},${qy(med)} L${x + w / 2},${qy(med)}`} stroke="#ff4d4d" strokeWidth={2.2} />
              </g>
            );
          })}
          <Label x={px(3, n)} y={qy(5) + 4} size={12.2} color="#ffffff" anchor="start">
            {L("poor", "dashed boxes: a poor run (an example)")}
          </Label>
        </g>
        {/* a verdict is not a decision */}
        <g className="qc-table" opacity={0}>
          <rect x={PLOT.x0 - 60} y={PLOT.y0 - 34} width={PLOT.x1 - PLOT.x0 + 74} height={PLOT.y1 - PLOT.y0 + 86} rx={10} fill="#101936" stroke={MUTED} strokeWidth={1.6} />
          <Label x={PLOT.x0 - 40} y={PLOT.y0 - 8} size={12.2} color={MUTED} anchor="start">
            {L("table_title", "four files of one run (an example)")}
          </Label>
          {[1, 2, 3, 4].map((f) => (
            <Label key={f} x={PLOT.x0 + 248 + f * 62} y={PLOT.y0 + 26} size={12.2} color="#e8ecff">
              {`${L("file", "file")} ${f}`}
            </Label>
          ))}
          {TABLE.map((row, r) => (
            <g key={row.key}>
              <Label x={PLOT.x0 - 40} y={PLOT.y0 + 68 + r * 54} size={12.6} anchor="start">
                {L(row.key, row.fallback)}
              </Label>
              {row.marks.map((v, f) => (
                <Mark key={f} x={PLOT.x0 + 248 + (f + 1) * 62} y={PLOT.y0 + 63 + r * 54} v={v} r={13} />
              ))}
            </g>
          ))}
          <g className="qc-shared" opacity={0}>
            <rect x={PLOT.x0 - 48} y={PLOT.y0 + 40} width={PLOT.x1 - PLOT.x0 + 50} height={100} rx={8} fill="none" stroke={MUTED} strokeWidth={2} strokeDasharray="7 5" />
            <Label x={PLOT.x0 - 40} y={PLOT.y0 + 224} size={12.2} color={MUTED} anchor="start">
              {L("shared", "every file has them: usually normal for RNA-seq")}
            </Label>
          </g>
          <g className="qc-alone" opacity={0}>
            <circle cx={PLOT.x0 + 248 + 3 * 62} cy={PLOT.y0 + 63 + 2 * 54} r={22} fill="none" stroke="#ffd166" strokeWidth={3} />
            <Label x={PLOT.x0 - 40} y={PLOT.y0 + 250} size={12.6} color="#ffd166" anchor="start">
              {L("alone", "only one file has it: look into that file")}
            </Label>
          </g>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    // 1: one report per file; the modules and their verdicts
    tl.addLabel("s0");
    tl.to(q(".qc-module"), { opacity: 1, duration: 0.2, stagger: 0.09 }, "s0+=0.2");
    // 2: the first plot and its two axes
    tl.addLabel("s1");
    tl.to(q(".qc-hl-first"), { opacity: 1, duration: 0.3 }, "s1");
    tl.to(q(".qc-plot"), { opacity: 1, duration: 0.5 }, "s1+=0.3");
    tl.from(q(".qc-xlab, .qc-ylab"), { opacity: 0, duration: 0.4, stagger: 0.4 }, "s1+=0.8");
    // 3: one box per position; an example box beside the plot names its parts, the yellow box first
    tl.addLabel("s2");
    tl.to(q(".qc-boxes"), { opacity: 1, duration: 0.6 }, "s2+=0.2");
    tl.to(q(".qc-box-key"), { opacity: 1, duration: 0.4 }, "s2+=0.5");
    tl.from(q(".qc-an-part"), { opacity: 0, duration: 0.3, stagger: 0.35 }, "s2+=0.9");
    tl.to(q(".qc-flat"), { opacity: 1, duration: 0.4 }, "s2+=2.5");
    // 4: a poor run beside this file
    tl.addLabel("s3");
    tl.to(q(".qc-box-key, .qc-flat"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".qc-yours"), { opacity: 1, duration: 0.4 }, "s3+=0.2");
    tl.to(q(".qc-poor"), { opacity: 1, duration: 0.6 }, "s3+=0.4");
    // 5: a verdict is not a decision
    tl.addLabel("s4");
    tl.to(q(".qc-plot, .qc-boxes, .qc-yours, .qc-poor, .qc-hl-first"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".qc-table"), { opacity: 1, duration: 0.5 }, "s4+=0.3");
    tl.to(q(".qc-shared"), { opacity: 1, duration: 0.4 }, "s4+=0.9");
    tl.to(q(".qc-alone"), { opacity: 1, duration: 0.4 }, "s4+=1.5");
  },
};
