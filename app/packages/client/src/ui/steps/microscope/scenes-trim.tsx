/**
 * Trimming on the game's reads (instructor request): the first reads of
 * HM27_sensitive_rep1_1 plus reads from the same file that run into the adapter
 * (tools/qc-reports/build_qc_assets.py; the reads are simulated, ADR-0009).
 * Cuts follow Trim Galore 2.3.0's rules as configured in nf-core/rnaseq 3.27.0
 * (trimRead, F-TRIM-005). Reads are 100 bases long: only their last WINDOW
 * bases are drawn, where the cuts happen.
 */
import type { ReactElement } from "react";
import { ADAPTER_READS, FASTQ_HEADS } from "@ttt/content";
import { PRACTICE_LIBRARY, trimRead, type TrimResult } from "@ttt/shared";
import { BASE, Defs, FileIcon, Label, REGION, Tag } from "./kit";
import type { SceneDef } from "./types";

interface Row {
  name: string;
  seq: string;
  qual: string;
  t: TrimResult;
}

/** Read 1 of the practice tube (always made with Kit A). */
const FILE = `${PRACTICE_LIBRARY.replace(".kitA", "")}_1`;
const LIB = `${PRACTICE_LIBRARY}_1`;
/** Bases drawn per read: the 3′ end, where Trim Galore cuts. */
const WINDOW = 60;
const CW = 6.55; // character width (monospace, 11 px)
const LEFT = 36;
const RIGHT = 512;
const TOP = 76;
const ROW = 34;

function rows(): Row[] {
  const head = (FASTQ_HEADS[LIB] ?? "").trim().split("\n");
  const plain: Row[] = [];
  for (let i = 0; i + 3 < head.length && plain.length < 4; i += 4) {
    const seq = head[i + 1]!;
    const qual = head[i + 3]!;
    plain.push({ name: head[i]!.split(" ")[0]!, seq, qual, t: trimRead(seq, qual) });
  }
  // reads whose adapter starts inside the drawn window (the cut must be visible)
  const ex = (ADAPTER_READS?.files[LIB]?.examples ?? []).filter((e) => e.adapter_at >= e.seq.length - WINDOW + 4);
  const pick = [ex[ex.length - 1], ex[Math.floor(ex.length / 2)], ex[0]].filter((r): r is NonNullable<typeof r> => !!r);
  const adapter: Row[] = pick.map((r) => ({ name: r.header.split(" ")[0]!, seq: r.seq, qual: r.qual, t: trimRead(r.seq, r.qual) }));
  // interleave so that adapter reads are spread through the file
  const out: Row[] = [];
  for (let i = 0; i < Math.max(plain.length, adapter.length); i++) {
    if (plain[i]) out.push(plain[i]!);
    if (adapter[i]) out.push(adapter[i]!);
  }
  return out.slice(0, 7);
}

const ROWS = rows();
const qColor = (c: string) => {
  const q = c.charCodeAt(0) - 33;
  return q >= 30 ? "#7bd389" : q >= 20 ? "#f7c948" : "#ff7a7a";
};
/** Bar height also encodes quality, so colour is not the only signal. */
const qHeight = (c: string) => 1 + (Math.min(Math.max(c.charCodeAt(0) - 33, 0), 41) / 41) * 4.5;

/** First base drawn (0-based) and the x of a base. */
const from = (r: Row) => Math.max(0, r.seq.length - WINDOW);
const bx = (r: Row, i: number) => LEFT + (i - from(r)) * CW;

function ReadText({ r, x, y, part }: { r: Row; x: number; y: number; part: "kept" | "cut" }): ReactElement {
  const letters = r.seq.split("");
  const keepEnd = r.t.keep;
  return (
    <text x={x} y={y} fontSize={11} fontFamily="ui-monospace, Menlo, Consolas, monospace" fontWeight={700}>
      {letters.map((b, i) => {
        if (i < from(r)) return null;
        const kept = i < keepEnd;
        if ((part === "kept") !== kept) return null;
        const isAdapter = r.t.adapterAt !== null && i >= r.t.adapterAt && i < r.t.afterQuality;
        const fill = kept ? (BASE[b] ?? "#c8d2e8") : isAdapter ? REGION.rd2 : "#7a849c";
        return (
          <tspan key={i} x={x + (i - from(r)) * CW} fill={fill}>
            {b}
          </tspan>
        );
      })}
    </text>
  );
}

export const trimming: SceneDef = {
  legend: (L) => [
    { color: REGION.rd2, label: L("adapter", "adapter (AGATCGGAAGAGC…)") },
    { color: "#7a849c", label: L("lowq", "low-quality 3′ end") },
    { color: "#7bd389", label: L("q30", "quality ≥ 30") },
    { color: "#f7c948", label: L("q20", "quality 20–29") },
    { color: "#ff7a7a", label: L("qlow", "quality < 20") },
  ],
  render: (L) => {
    const stats = ADAPTER_READS?.files[LIB];
    return (
      <>
        <Defs />
        <Tag x={LEFT + 200} y={28} text={`${FILE}.fastq.gz`} color="#9fd8ff" size={12} />
        <Tag x={RIGHT + 210} y={28} text={`${FILE}_val_1.fq.gz`} color={REGION.insert} size={12} className="out-tag" opacity={0} />
        <Label x={LEFT} y={54} anchor="start" size={10.5} color="#9aa6d6">
          {L("real", "reads from HM27_sensitive_rep1_1: bases 41–100 of each read")}
        </Label>
        {ROWS.map((r, i) => {
          const y = TOP + i * ROW;
          const cutX = bx(r, r.t.keep);
          return (
            <g key={r.name + i}>
              <g className="qbar" opacity={0}>
                {r.qual.split("").map((c, k) =>
                  k < from(r) ? null : <rect key={k} x={bx(r, k)} y={y + 9.5 - qHeight(c)} width={CW - 0.8} height={qHeight(c)} fill={qColor(c)} />,
                )}
              </g>
              <g className={`kept kept${i}`} data-dx={RIGHT - LEFT}>
                <ReadText r={r} x={LEFT} y={y} part="kept" />
              </g>
              {r.t.keep < r.seq.length && (
                <g className={`cut cut${i}`}>
                  <rect className="hl" x={cutX - 1} y={y - 11} width={(r.seq.length - r.t.keep) * CW + 2} height={15} rx={3} fill={r.t.adapterAt !== null ? REGION.rd2 : "#7a849c"} fillOpacity={0.18} opacity={0} />
                  <ReadText r={r} x={LEFT} y={y} part="cut" />
                </g>
              )}
              {r.t.keep < r.seq.length && (
                <g className={`sc sc${i}`} opacity={0} transform={`translate(${cutX} ${y - 4})`}>
                  <line x1={0} y1={-12} x2={0} y2={10} stroke="#ff5f5f" strokeWidth={1.6} strokeDasharray="3 2" />
                  {/* a small drawn pair of scissors (open blades over the cut) */}
                  <g transform="translate(0 -19)" fill="none" stroke="#ff5f5f" strokeWidth={1.4}>
                    <circle cx={-3} cy={-3} r={2.2} />
                    <circle cx={3} cy={-3} r={2.2} />
                    <line x1={-1.6} y1={-1.4} x2={3.5} y2={6} />
                    <line x1={1.6} y1={-1.4} x2={-3.5} y2={6} />
                  </g>
                </g>
              )}
              {r.t.tooShort && (
                <g className="short" opacity={0}>
                  <line x1={LEFT - 4} y1={y - 4} x2={Math.max(LEFT, bx(r, r.t.keep)) + 4} y2={y - 4} stroke="#ff5f5f" strokeWidth={2} />
                  <Label x={Math.max(LEFT, bx(r, r.t.keep)) + 10} y={y} anchor="start" size={10.5} color="#ff9f9f">
                    {L("tooshort", "< 20 bases: pair removed")}
                  </Label>
                </g>
              )}
            </g>
          );
        })}
        {stats && (
          <Label x={LEFT} y={TOP + ROWS.length * ROW + 6} anchor="start" size={11.5} color={REGION.rd2} className="stat" opacity={0}>
            {`${L("stat", "In the first")} ${stats.reads_scanned.toLocaleString("en")} ${L("stat2", "reads of this file,")} ${stats.with_adapter.toLocaleString("en")} (${stats.percent}%) ${L("stat3", "contain the full AGATCGGAAGAGC")}`}
          </Label>
        )}
        <g className="files" opacity={0}>
          <FileIcon x={RIGHT + 20} y={292} name="…_1_val_1.fq.gz" color={REGION.insert} />
          <FileIcon x={RIGHT + 160} y={292} name="…_trimming_report.txt" color="#9aa6d6" />
          <FileIcon x={RIGHT + 300} y={292} name="…_val_1_fastqc.html" color="#ffd166" />
        </g>
        <line x1={RIGHT - 18} y1={60} x2={RIGHT - 18} y2={TOP + ROWS.length * ROW - 14} stroke="#3a4a86" strokeWidth={1.4} strokeDasharray="4 4" className="divider" opacity={0} />
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".kept, .cut"), { opacity: 0, duration: 0.3, stagger: 0.08 }, "s0");
    tl.to(q(".qbar"), { opacity: 1, duration: 0.6 }, "s0+=0.7");
    tl.addLabel("s1");
    tl.to(q(".hl"), { opacity: 1, duration: 0.5 }, "s1");
    tl.to(q(".stat"), { opacity: 1, duration: 0.5 }, "s1+=0.4");
    tl.addLabel("s2");
    ROWS.forEach((r, i) => {
      if (r.t.keep >= r.seq.length) return;
      const at = `s2+=${0.2 + i * 0.25}`;
      tl.to(q(`.sc${i}`), { opacity: 1, duration: 0.2 }, at);
      tl.to(q(`.cut${i}`), { y: 26, opacity: 0, duration: 0.6, ease: "power2.in" }, `${at}+=0.25`);
      tl.to(q(`.sc${i}`), { opacity: 0, duration: 0.2 }, `${at}+=0.7`);
    });
    tl.to(q(".short"), { opacity: 1, duration: 0.4 }, "s2+=2.0");
    tl.addLabel("s3");
    tl.to(q(".qbar, .stat, .short"), { opacity: 0, duration: 0.4 }, "s3");
    tl.to(q(".divider, .out-tag"), { opacity: 1, duration: 0.4 }, "s3");
    let written = 0; // removed pairs leave no gap: the new file is written record after record
    ROWS.forEach((r, i) => {
      if (r.t.tooShort) {
        tl.to(q(`.kept${i}`), { opacity: 0, duration: 0.4 }, "s3+=0.2");
        return;
      }
      tl.to(q(`.kept${i}`), { x: RIGHT - LEFT, y: (written - i) * ROW, duration: 0.8, ease: "power2.inOut" }, `s3+=${0.3 + i * 0.12}`);
      written++;
    });
    tl.to(q(".files"), { opacity: 1, duration: 0.6 }, "s3+=1.6");
  },
};
