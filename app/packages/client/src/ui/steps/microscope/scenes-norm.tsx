/** Transcript length and TPM, using a schematic example (F-QUANT-005). */
import { Defs, GENE_ROLE, Label, REGION, shade, Tag } from "./kit";
import type { SceneDef } from "./types";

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
                  {/* step 1: each RNA copy is one whole molecule; step 2 cuts it into the fragments below */}
                  <rect className="whole" x={g.x} y={54 + c * 18} width={n * fragW - 1.5} height={8} rx={2} fill={g.color} />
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
                      opacity={0}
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
    tl.from(q(".whole"), { opacity: 0, duration: 0.4 }, "s0");
    tl.addLabel("s1");
    // the whole molecules are cut: the fragments replace them, then move apart
    tl.to(q(".whole"), { opacity: 0, duration: 0.2 }, "s1");
    tl.to(q(".fr"), { opacity: 1, duration: 0.2 }, "s1");
    tl.to(q(".frag-l"), { opacity: 1, duration: 0.3 }, "s1+=0.2");
    tl.to(q(".fr"), { x: (i: number, el: Element) => Number(el.getAttribute("data-f")) * 3, duration: 0.6 }, "s1+=0.3");
    tl.to(q(".rdl0"), { opacity: 1, duration: 0.05, stagger: 0.04 }, "s1+=1.0");
    tl.to(q(".rdl1"), { opacity: 1, duration: 0.05, stagger: 0.025 }, "s1+=1.0");
    tl.to(q(".cnt"), { opacity: 1, duration: 0.4 }, "s1+=2.3");
    tl.addLabel("s2");
    tl.to(q(".tpm"), { opacity: 1, duration: 0.5, stagger: 0.3 }, "s2");
  },
};
