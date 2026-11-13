/**
 * Normalisation theory: sequencing depth (the game's dataset, F-SIM-006) and
 * transcript length (schematic, F-QUANT-005), in the spirit of the
 * instructor's course summary (CPM / TPM walkthrough).
 */
import { DATASET_INTRO } from "@ttt/content";
import { Defs, GENE_ROLE, Label, REGION, shade, Tag } from "./kit";
import type { SceneDef } from "./types";

const fmt = (n: number) => n.toLocaleString("en");

// ------------------------------------------------------------------ depth

const D = DATASET_INTRO.depth;
/** The unchanged gene's colour (GENE_ROLE: up, unchanged, down). */
const STABLE = GENE_ROLE[1];
const COLS = [250, 710];

export const depth: SceneDef = {
  legend: (L) => [
    { color: "#e8ecff", label: L("reads", "one icon ≈ 1 M reads counted on genes") },
    { color: STABLE, label: `${D.gene} (${L("stable", "unchanged gene")})` },
  ],
  render: (L) => {
    const maxV = Math.max(...D.samples.flatMap((s) => [s.raw, s.normalised]));
    const H = 150;
    const base = 330;
    return (
      <>
        <Defs />
        {D.samples.map((s, i) => {
          const x = COLS[i]!;
          const icons = Math.round(s.counted_reads / 1e6);
          const hRaw = (s.raw / maxV) * H;
          const hNorm = (s.normalised / maxV) * H;
          return (
            <g key={s.sample}>
              <Tag x={x} y={32} text={`${s.sample} · ${(s.counted_reads / 1e6).toFixed(1)} M ${L("reads_short", "reads")}`} color="#9fd8ff" size={12.5} />
              <g>
                {Array.from({ length: icons }, (_, k) => (
                  <rect key={k} className={`rd rd${i}`} x={x - 120 + (k % 10) * 24} y={52 + Math.floor(k / 10) * 13} width={18} height={6} rx={3} fill="#e8ecff" opacity={0} />
                ))}
              </g>
              <line x1={x - 110} y1={base} x2={x + 110} y2={base} stroke="#9aa6d6" strokeWidth={1.4} />
              <rect className={`raw raw${i}`} x={x - 74} y={base - hRaw} width={58} height={hRaw} rx={4} fill={shade(STABLE, -0.3)} stroke={STABLE} strokeWidth={1.5} opacity={0} />
              <Label x={x - 45} y={base - hRaw - 8} size={13} className={`raw raw${i}`} opacity={0}>
                {fmt(s.raw)}
              </Label>
              <Label x={x - 45} y={base + 16} size={10.5} color="#9aa6d6" className={`raw raw${i}`} opacity={0}>
                {L("raw", "raw count")}
              </Label>
              <rect className="norm" x={x + 16} y={base - hNorm} width={58} height={hNorm} rx={4} fill={STABLE} stroke={STABLE} strokeWidth={1.5} opacity={0} />
              <Label x={x + 45} y={base - hNorm - 8} size={13} className="norm" opacity={0}>
                {fmt(s.normalised)}
              </Label>
              <Label x={x + 45} y={base + 16} size={10.5} color="#9aa6d6" className="norm" opacity={0}>
                {`÷ ${s.size_factor}`}
              </Label>
            </g>
          );
        })}
        <Label x={480} y={base - 70} size={22} className="neq" opacity={0} color="#ff9f68">
          ≠
        </Label>
        <Label x={480} y={base - 70} size={22} className="eq" opacity={0} color="#7bd389">
          ≈
        </Label>
        <Label x={480} y={352} size={11.5} color="#9aa6d6" className="norm" opacity={0}>
          {L("sf", "DESeq2 divides each sample by its size factor")}
        </Label>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".rd0"), { opacity: 0.9, duration: 0.05, stagger: 0.05 }, "s0");
    tl.to(q(".rd1"), { opacity: 0.9, duration: 0.05, stagger: 0.05 }, "s0");
    tl.addLabel("s1");
    tl.to(q(".raw"), { opacity: 1, duration: 0.5 }, "s1");
    tl.from(q("rect.raw"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.8 }, "s1");
    tl.to(q(".neq"), { opacity: 1, duration: 0.4 }, "s1+=0.8");
    tl.addLabel("s2");
    tl.to(q(".neq"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".norm"), { opacity: 1, duration: 0.5 }, "s2+=0.2");
    tl.from(q("rect.norm"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.8 }, "s2+=0.2");
    tl.to(q(".eq"), { opacity: 1, duration: 0.4 }, "s2+=1.0");
  },
};

// ------------------------------------------------------------------ length (schematic)

const COPIES = 4;
interface GeneBox {
  kb: number;
  x: number;
  color: string;
}
const SHORT: GeneBox = { kb: 1, x: 110, color: GENE_ROLE[0] };
const LONG: GeneBox = { kb: 3, x: 420, color: REGION.rd2 };
const PX_PER_KB = 120;
const FRAG_BP = 250;

export const length: SceneDef = {
  legend: (L) => [
    { color: SHORT.color, label: L("geneA", "gene A: 1 kb transcript") },
    { color: LONG.color, label: L("geneB", "gene B: 3 kb transcript") },
  ],
  render: (L) => {
    const frags = (g: GeneBox) => Math.round((g.kb * 1000) / FRAG_BP);
    const fragW = (PX_PER_KB * 1000) / 1000 / (1000 / FRAG_BP);
    const genes = [SHORT, LONG];
    return (
      <>
        <Defs />
        {genes.map((g, gi) => {
          const n = frags(g);
          const total = n * COPIES;
          return (
            <g key={gi}>
              <Tag x={g.x + (g.kb * PX_PER_KB) / 2} y={30} text={`${gi ? L("b", "gene B") : L("a", "gene A")} · ${g.kb} kb · ${COPIES} ${L("copies", "copies")}`} color={g.color} size={12} />
              {Array.from({ length: COPIES }, (_, c) => (
                <g key={c}>
                  {Array.from({ length: n }, (_, f) => (
                    <rect
                      key={f}
                      className={`fr fr${gi}`}
                      data-c={c}
                      data-f={f}
                      x={g.x + f * fragW}
                      y={54 + c * 18}
                      width={fragW - 1.5}
                      height={8}
                      rx={2}
                      fill={g.color}
                    />
                  ))}
                </g>
              ))}
              {Array.from({ length: total }, (_, k) => (
                <rect key={k} className={`rdl rdl${gi}`} x={g.x + (k % 12) * 24} y={176 + Math.floor(k / 12) * 12} width={18} height={6} rx={3} fill={shade(g.color, 0.3)} opacity={0} />
              ))}
              <Label x={g.x + 140} y={252} size={14} className="cnt" opacity={0}>
                {`${total} ${L("reads_short", "reads")}`}
              </Label>
              <Label x={g.x + 140} y={292} size={14} className="tpm" opacity={0} color="#7bd389">
                {`${total} ÷ ${g.kb} kb = ${total / g.kb}`}
              </Label>
            </g>
          );
        })}
        <Label x={480} y={334} size={12} color="#9aa6d6" className="tpm" opacity={0}>
          {L("tpm_note", "TPM: per kilobase, then scaled to a million per sample — for comparing genes within a sample")}
        </Label>
        <Label x={110} y={150} size={12} color="#9aa6d6" anchor="start" className="frag-l" opacity={0}>
          {`${L("frag", "fragments of")} ~${FRAG_BP} bp`}
        </Label>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".fr"), { opacity: 0, duration: 0.4 }, "s0");
    tl.addLabel("s1");
    tl.to(q(".frag-l"), { opacity: 1, duration: 0.3 }, "s1");
    tl.to(q(".fr"), { x: (i: number, el: Element) => Number(el.getAttribute("data-f")) * 3, duration: 0.6 }, "s1");
    tl.to(q(".rdl0"), { opacity: 1, duration: 0.05, stagger: 0.04 }, "s1+=0.7");
    tl.to(q(".rdl1"), { opacity: 1, duration: 0.05, stagger: 0.025 }, "s1+=0.7");
    tl.to(q(".cnt"), { opacity: 1, duration: 0.4 }, "s1+=2.0");
    tl.addLabel("s2");
    tl.to(q(".tpm"), { opacity: 1, duration: 0.5, stagger: 0.3 }, "s2");
  },
};
