/**
 * Theory scene "Fold change and log2" (foldchange), at the Volcano before the two cut-offs (instructor's notes,
 * 2026-12-01: "showing what is the fold change and the log2FC … with the genes A B and C").
 *
 * The three genes of the first day (DATASET_INTRO: up, unchanged, down; F-SIM-005) with their real means of
 * DESeq2-normalised counts. Every number drawn is computed here from those means, so a data rebuild cannot leave the
 * picture behind. DESeq2's own log2 fold changes (its model compares within each cell line) are close but not equal;
 * step 5 shows them under the genes and the scene's `simplifies` says why (F-DE-022).
 */
import { DATASET_INTRO } from "@ttt/content";
import { Defs, GENE_ROLE, INK, Label } from "./kit";
import type { SceneDef } from "./types";

/** Sensitive teal and resistant orange: the canon colours of the two conditions (scenes-braf). */
const SENSITIVE = "#4fd1a5";
const RESISTANT = "#ff9f5a";
/** The cut-off colour of the volcano scene. */
const CUT = "#ffd166";
const MUTED = "#9aa6d6";

const GENES = DATASET_INTRO.genes;
const fmt = (n: number) => n.toLocaleString("en");
/** Fold change, resistant ÷ sensitive, from the means the bars show. */
const ratio = (g: (typeof GENES)[number]) => g.resistant_mean / g.sensitive_mean;
const fmtRatio = (r: number) => (r >= 10 ? r.toFixed(1) : r >= 0.1 ? r.toFixed(2) : r.toPrecision(2));
/** A signed number with a real minus sign. A small change that rounds to zero shows as "≈ 0", not as no change. */
const signed = (v: number, digits: number) => {
  const s = Math.abs(v).toFixed(digits);
  if (Number(s) === 0) return v === 0 ? "0" : "≈ 0";
  return `${v > 0 ? "+" : "−"}${s}`;
};

// ------------------------------------------------------------------ steps 1–2: the bars

const GX = [170, 480, 790];
const BASE_Y = 252;
const BAR_H = 176;
const BAR_W = 60;

// ------------------------------------------------------------------ steps 3–6: the two number lines

const X0 = 60;
const X1 = 900;
/** Plain scale: 0 … LIN_MAX. */
const LIN_Y = 104;
const LIN_MAX = 14;
const lx = (r: number) => X0 + (Math.min(r, LIN_MAX) / LIN_MAX) * (X1 - X0);
/** log2 scale: −6 … +6. */
const LOG_Y = 250;
const LOG_MAX = 6;
const gx = (l: number) => X0 + ((Math.max(-LOG_MAX, Math.min(LOG_MAX, l)) + LOG_MAX) / (2 * LOG_MAX)) * (X1 - X0);

export const foldchange: SceneDef = {
  render: (L) => {
    const label = (key: string) => L(key, "");
    const names = [label("gene_a"), label("gene_b"), label("gene_c")];
    const maxV = Math.max(...GENES.flatMap((g) => [g.sensitive_mean, g.resistant_mean]));
    const deseq = label("deseq")
      .replace("{a}", signed(GENES[0]!.log2fc, 2))
      .replace("{b}", signed(GENES[1]!.log2fc, 2))
      .replace("{c}", signed(GENES[2]!.log2fc, 2));
    return (
      <>
        <Defs />
        {/* steps 1–2: one group of bars per gene, then the division under it */}
        <g className="bars">
          <Label x={480} y={34} size={14} color={MUTED} className="hdr1">
            {L("means", "mean normalised count of each group, from the seven tubes")}
          </Label>
          <Label x={480} y={34} size={16} className="hdr2" opacity={0}>
            {L("fc_def", "fold change = resistant ÷ sensitive")}
          </Label>
          {GENES.map((g, i) => {
            const x = GX[i]!;
            const hs = (g.sensitive_mean / maxV) * BAR_H;
            const hr = (g.resistant_mean / maxV) * BAR_H;
            const r = ratio(g);
            const down = r < 0.5 ? ` (≈ ÷${Math.round(1 / r)})` : "";
            return (
              <g key={g.symbol} className={`grp grp${i}`}>
                <line x1={x - 92} y1={BASE_Y} x2={x + 92} y2={BASE_Y} stroke={MUTED} strokeWidth={1.4} />
                <rect className="bar" x={x - 38 - BAR_W / 2} y={BASE_Y - hs} width={BAR_W} height={Math.max(2, hs)} rx={4} fill={SENSITIVE} fillOpacity={0.85} stroke={SENSITIVE} />
                <rect className="bar" x={x + 38 - BAR_W / 2} y={BASE_Y - hr} width={BAR_W} height={Math.max(2, hr)} rx={4} fill={RESISTANT} fillOpacity={0.85} stroke={RESISTANT} />
                <Label x={x - 38} y={BASE_Y - hs - 8} size={13}>
                  {fmt(g.sensitive_mean)}
                </Label>
                <Label x={x + 38} y={BASE_Y - hr - 8} size={13}>
                  {fmt(g.resistant_mean)}
                </Label>
                <Label x={x - 38} y={BASE_Y + 18} size={11.5} color={SENSITIVE}>
                  {L("sensitive", "sensitive")}
                </Label>
                <Label x={x + 38} y={BASE_Y + 18} size={11.5} color={RESISTANT}>
                  {L("resistant", "resistant")}
                </Label>
                <Label x={x} y={BASE_Y + 46} size={16} color={GENE_ROLE[i]}>
                  {names[i]}
                </Label>
                <Label x={x} y={BASE_Y + 76} size={14} className="div" opacity={0}>
                  {`${fmt(g.resistant_mean)} ÷ ${fmt(g.sensitive_mean)} ≈ ${fmtRatio(r)}${down}`}
                </Label>
              </g>
            );
          })}
        </g>

        {/* step 3: the plain scale, where every decrease is squeezed between 0 and 1 */}
        <g className="lin" opacity={0}>
          <Label x={X0} y={LIN_Y - 62} size={14} anchor="start" color={MUTED}>
            {L("lin_title", "fold change on a plain scale")}
          </Label>
          <line x1={X0} y1={LIN_Y} x2={X1} y2={LIN_Y} stroke={MUTED} strokeWidth={2} />
          {Array.from({ length: LIN_MAX + 1 }, (_, k) => (
            <g key={k}>
              <line x1={lx(k)} y1={LIN_Y - 5} x2={lx(k)} y2={LIN_Y + 5} stroke={MUTED} strokeWidth={1.4} />
              {(k <= 2 || k % 2 === 0) && (
                <Label x={lx(k)} y={LIN_Y + 22} size={11.5} color={MUTED}>
                  {String(k)}
                </Label>
              )}
            </g>
          ))}
          {/* the squeeze: everything that goes down lies between 0 and 1 */}
          <rect x={lx(0)} y={LIN_Y - 9} width={lx(1) - lx(0)} height={18} fill={GENE_ROLE[2]} fillOpacity={0.22} />
          <Label x={lx(0)} y={LIN_Y + 58} size={12} anchor="start" color={GENE_ROLE[2]}>
            {L("squeeze", "every decrease lies between 0 and 1")}
          </Label>
          <Label x={lx(2)} y={LIN_Y + 40} size={12} color="#e8ecff">
            {L("double", "×2 → 2")}
          </Label>
          <Label x={lx(0.5)} y={LIN_Y + 40} size={12} color="#e8ecff">
            {L("half", "÷2 → 0.5")}
          </Label>
          {GENES.map((g, i) => {
            const r = ratio(g);
            const above = i !== 2;
            return (
              <g key={g.symbol}>
                <circle cx={lx(r)} cy={LIN_Y} r={7} fill={GENE_ROLE[i]} stroke={INK} strokeWidth={1.5} />
                <Label x={lx(r) + (i === 0 ? 0 : 4)} y={above ? LIN_Y - 16 : LIN_Y - 34} size={12.5} anchor={i === 0 ? "end" : "start"} color={GENE_ROLE[i]}>
                  {`${names[i]} ${fmtRatio(r)}`}
                </Label>
              </g>
            );
          })}
        </g>

        {/* step 4: the log2 scale, symmetric around 0 */}
        <g className="log" opacity={0}>
          <Label x={X0} y={LOG_Y - 52} size={14} anchor="start" color={MUTED}>
            {L("log_title", "log2 fold change")}
          </Label>
          <line x1={X0} y1={LOG_Y} x2={X1} y2={LOG_Y} stroke={MUTED} strokeWidth={2} />
          {Array.from({ length: 2 * LOG_MAX + 1 }, (_, j) => {
            const k = j - LOG_MAX;
            const times = k === 0 ? "×1" : k > 0 ? `×${2 ** k}` : `÷${2 ** -k}`;
            return (
              <g key={k}>
                <line x1={gx(k)} y1={LOG_Y - 5} x2={gx(k)} y2={LOG_Y + 5} stroke={MUTED} strokeWidth={1.4} />
                <Label x={gx(k)} y={LOG_Y + 22} size={12} color="#e8ecff">
                  {k === 0 ? "0" : signed(k, 0)}
                </Label>
                <Label x={gx(k)} y={LOG_Y + 42} size={11.5} color={MUTED}>
                  {times}
                </Label>
              </g>
            );
          })}
        </g>

        {/* step 5: the three genes land on the log2 scale */}
        {GENES.map((g, i) => {
          const r = ratio(g);
          const l = Math.log2(r);
          return (
            <g key={g.symbol} className={`lg lg${i}`} data-fx={lx(r) - gx(l)} data-fy={LIN_Y - LOG_Y} opacity={0}>
              <circle cx={gx(l)} cy={LOG_Y} r={8} fill={GENE_ROLE[i]} stroke={INK} strokeWidth={1.5} />
              <Label x={gx(l)} y={LOG_Y - 18} size={13} color={GENE_ROLE[i]} anchor={i === 2 ? "start" : "middle"}>
                {`${names[i]} ${signed(l, 1)}`}
              </Label>
            </g>
          );
        })}
        <Label x={480} y={350} size={12} color={MUTED} className="deseq" opacity={0}>
          {deseq}
        </Label>

        {/* step 6: the size cut-off, at least double or halve, on both scales */}
        <g className="cut" opacity={0}>
          <rect x={gx(-1)} y={LOG_Y - 40} width={gx(1) - gx(-1)} height={50} fill={MUTED} fillOpacity={0.12} />
          {[-1, 1].map((k) => (
            <line key={k} x1={gx(k)} y1={LOG_Y - 44} x2={gx(k)} y2={LOG_Y + 12} stroke={CUT} strokeWidth={2} strokeDasharray="6 4" />
          ))}
          {[0.5, 2].map((v) => (
            <line key={v} x1={lx(v)} y1={LIN_Y - 16} x2={lx(v)} y2={LIN_Y + 12} stroke={CUT} strokeWidth={2} strokeDasharray="6 4" />
          ))}
          <Label x={gx(-1) - 8} y={LOG_Y - 38} size={12} anchor="end" color={CUT}>
            {L("cut_down", "≤ −1: at least halved")}
          </Label>
          <Label x={gx(1) + 8} y={LOG_Y - 38} size={12} anchor="start" color={CUT}>
            {L("cut_up", "≥ +1: at least doubled")}
          </Label>
          {GENES.map((g, i) => {
            const l = Math.log2(ratio(g));
            const pass = Math.abs(l) >= 1;
            return (
              <g key={g.symbol}>
                <circle cx={gx(l)} cy={LOG_Y} r={13} fill="none" stroke={pass ? CUT : MUTED} strokeWidth={2.4} strokeDasharray={pass ? undefined : "3 3"} />
                <Label x={gx(l)} y={LOG_Y + 66} size={12.5} color={pass ? CUT : MUTED}>
                  {pass ? L("pass", "passes") : L("fail", "does not pass")}
                </Label>
              </g>
            );
          })}
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".bar"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.8, stagger: 0.12 }, "s0");
    // 2: the division under each gene
    tl.addLabel("s1");
    tl.to(q(".hdr1"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".hdr2"), { opacity: 1, duration: 0.4 }, "s1+=0.2");
    tl.to(q(".div"), { opacity: 1, duration: 0.4, stagger: 0.4 }, "s1+=0.5");
    // 3: the bars leave; the same three ratios on a plain number line
    tl.addLabel("s2");
    tl.to(q(".bars"), { opacity: 0, duration: 0.4 }, "s2");
    tl.to(q(".lin"), { opacity: 1, duration: 0.6 }, "s2+=0.4");
    // 4: the log2 line
    tl.addLabel("s3");
    tl.to(q(".log"), { opacity: 1, duration: 0.6 }, "s3");
    // 5: each gene drops from the plain line to its place on the log2 line
    tl.addLabel("s4");
    q(".lg").forEach((el, i) => {
      tl.fromTo(
        el,
        { opacity: 0, x: Number(el.getAttribute("data-fx")), y: Number(el.getAttribute("data-fy")) },
        { opacity: 1, x: 0, y: 0, duration: 1.0, ease: "power2.inOut" },
        `s4+=${i * 0.35}`,
      );
    });
    tl.to(q(".deseq"), { opacity: 1, duration: 0.4 }, "s4+=1.6");
    // 6: the size cut-off
    tl.addLabel("s5");
    tl.to(q(".cut"), { opacity: 1, duration: 0.6 }, "s5");
  },
};
