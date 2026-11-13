/**
 * Theory scene "From cells to counts" (overview): the whole path from cells
 * to a count table in six panels. The three genes and their means come from
 * DATASET_INTRO (tools/scenario-builder/build_intro.R on the pipeline's counts
 * of the game's simulated reads): up, unchanged, down. The former scene
 * "expression" (dexamethasone and its receptor) was removed with the airway
 * story (ADR-0009); the samples scene shows that idea now.
 */
import type { ReactElement } from "react";
import { DATASET_INTRO } from "@ttt/content";
import { Arrow, BASE, Defs, Duplex, GENE_ROLE, Glow, Helix, Label, REGION, rng, seq, shade, smooth, Strand, Tag, Tube, wavePts } from "./kit";
import type { SceneDef } from "./types";

/** The three genes in the order build_intro.R writes them: up, unchanged, down. */
const ORDER: string[] = DATASET_INTRO.genes.map((g) => g.symbol);
const GENES = Object.fromEntries(DATASET_INTRO.genes.map((g) => [g.symbol, g])) as Record<string, (typeof DATASET_INTRO.genes)[number]>;
const GENE: Record<string, string> = Object.fromEntries(ORDER.map((g, i) => [g, GENE_ROLE[i]!]));
const geneColor = (g: string): string => GENE[g] ?? GENE_ROLE[1]!;
const fmt = (n: number) => n.toLocaleString("en");

type Pt = [number, number];

function MiniRna({ gene, seed, len = 34 }: { gene: string; seed: number; len?: number }): ReactElement {
  const pts = wavePts(-len / 2, 0, len, 3, 20, seed);
  return <Strand pts={pts} bases="A" pegColor={geneColor(gene)} backbone={shade(geneColor(gene), 0.6)} spacing={6} peg={5} width={2.6} cap />;
}

const XS = [85, 245, 405, 565, 725, 885];

function Panel({ i, title, place, children }: { i: number; title: string; place: string; children: ReactElement }): ReactElement {
  const x = XS[i]!;
  return (
    <g className={`v v${i}`} opacity={0.22}>
      <rect x={x - 72} y={52} width={144} height={214} rx={14} fill="#0f1733" stroke="#3a4a86" strokeWidth={1.6} />
      <Label x={x} y={78} size={12.5}>
        {`${i + 1}. ${title}`}
      </Label>
      <g transform={`translate(${x} 166)`}>{children}</g>
      <Tag x={x} y={298} text={place} color="#5ad1c8" size={10.5} />
    </g>
  );
}

export const overview: SceneDef = {
  legend: (L) => [
    { color: REGION.p5, label: L("adapter_ends", "adapters (P5 · P7)") },
    { color: REGION.insert, label: L("insert", "your cDNA") },
    ...ORDER.map((g) => ({ color: geneColor(g), label: g })),
  ],
  render: (L) => {
    const maxBar = Math.max(...ORDER.flatMap((s) => [GENES[s]!.sensitive_mean, GENES[s]!.resistant_mean]));
    return (
      <>
        <Defs />
        {XS.slice(0, -1).map((x, i) => (
          <Arrow key={i} x1={x + 74} y1={160} x2={XS[i + 1]! - 74} y2={160} color="#5ad1c8" className={`arr arr${i}`} opacity={0.2} />
        ))}
        <Panel i={0} title={L("p1", "Cells → RNA")} place={L("loc1", "Library Bench")}>
          <g>
            <g className="v0-cell">
              <circle cx={0} cy={-34} r={30} fill="url(#mk-cell)" stroke="#86c5ea" strokeWidth={2.4} />
              <circle cx={-10} cy={-32} r={11} fill="url(#mk-nucleus)" stroke="#9d94ff" strokeWidth={1.4} />
            </g>
            {[0, 1, 2].map((k) => (
              <g key={k} transform={`translate(${-8 + k * 9} ${-44 + (k % 2) * 16})`}>
                <g className="v0-m">
                  <MiniRna gene={ORDER[k]!} seed={k + 3} len={22} />
                </g>
              </g>
            ))}
            <Tube x={0} y={14} fill="#5fd38d" />
          </g>
        </Panel>
        <Panel i={1} title={L("p2", "Cut & copy")} place={L("loc2", "Library Bench")}>
          <g>
            {[0, 1, 2].map((k) => (
              <g key={k} className={`v1-f v1-f${k}`}>
                <Strand pts={wavePts(-54 + k * 37, -40, 32, 3, 22, k)} bases={seq(8, 20 + k, true)} spacing={7} peg={6} width={2.8} />
              </g>
            ))}
            {[0, 1, 2].map((k) => (
              <g key={k} className="v1-h" opacity={0}>
                <Helix x={-50} y={0 + k * 26} len={100} amp={5} period={26} seed={30 + k} color={REGION.insert} />
              </g>
            ))}
          </g>
        </Panel>
        <Panel i={2} title={L("p3", "Add adapters")} place={L("loc3", "Library Bench · PCR")}>
          <g>
            {[0, 1, 2].map((k) => (
              <g key={k} transform={`translate(0 ${-30 + k * 30})`}>
                <Duplex x={-24} y={0} segments={[{ len: 48, color: REGION.insert }]} gap={10} seed={40 + k} />
                <g className="v2-ad" opacity={0}>
                  <Duplex x={-60} y={0} segments={[{ len: 18, color: REGION.p5 }, { len: 18, color: REGION.rd1 }]} gap={10} rungs={false} />
                  <Duplex x={24} y={0} segments={[{ len: 14, color: REGION.rd2 }, { len: 8, color: REGION.index }, { len: 14, color: REGION.p7 }]} gap={10} rungs={false} />
                </g>
              </g>
            ))}
          </g>
        </Panel>
        <Panel i={3} title={L("p4", "Sequence")} place={L("loc4", "Sequencing Core")}>
          <g>
            <rect x={-56} y={-62} width={112} height={44} rx={6} fill="url(#mk-glass)" stroke="#9fd8ff" strokeWidth={1.4} />
            {Array.from({ length: 12 }, (_, k) => (
              <circle key={k} className="v3-dot" cx={-46 + (k % 6) * 18} cy={-50 + Math.floor(k / 6) * 20} r={4.5} fill={BASE["ACGT"[(k * 7) % 4]!]} opacity={0.35} />
            ))}
            {["CATTGCTG", "GGCATCAA", "TTACGGAT"].map((r, k) => (
              <text key={k} className="v3-read" x={-52} y={8 + k * 22} fontFamily="ui-monospace, Menlo, monospace" fontSize={15} fontWeight={800} opacity={0}>
                {r.split("").map((b, j) => (
                  <tspan key={j} fill={BASE[b]}>
                    {b}
                  </tspan>
                ))}
              </text>
            ))}
          </g>
        </Panel>
        <Panel i={4} title={L("p5", "Map & count")} place={L("loc5", "Flow Deck")}>
          <g>
            <line x1={-62} y1={30} x2={62} y2={30} stroke="#9aa6d6" strokeWidth={3} strokeLinecap="round" />
            {ORDER.map((g, k) => (
              <g key={g}>
                <rect x={-58 + k * 42} y={22} width={32} height={16} rx={4} fill={geneColor(g)} fillOpacity={0.85} />
                <Label x={-42 + k * 42} y={58} size={9.5} color={geneColor(g)}>
                  {g}
                </Label>
              </g>
            ))}
            {Array.from({ length: 9 }, (_, k) => {
              const gi = [0, 0, 0, 0, 1, 1, 1, 2, 0][k]!;
              return <rect key={k} className="v4-read" x={-55 + gi * 42 + (k % 3) * 9} y={-52 + (k % 4) * 9} width={12} height={4} rx={2} fill="#e8ecff" opacity={0} data-gi={gi} />;
            })}
            {ORDER.map((g, k) => (
              <Label key={g} x={-42 + k * 42} y={-4} size={13} className="v4-n" opacity={0}>
                {String([5, 3, 1][k])}
              </Label>
            ))}
          </g>
        </Panel>
        <Panel i={5} title={L("p6", "Compare")} place={L("loc6", "Observatory")}>
          <g>
            <line x1={-60} y1={46} x2={60} y2={46} stroke="#9aa6d6" strokeWidth={1.4} />
            {ORDER.map((g, k) =>
              [GENES[g]!.sensitive_mean, GENES[g]!.resistant_mean].map((v, j) => {
                const h = Math.max(2, (v / maxBar) * 82);
                return <rect key={`${g}${j}`} className="v5-bar" x={-56 + k * 40 + j * 15} y={46 - h} width={13} height={h} rx={2} fill={geneColor(g)} fillOpacity={j === 0 ? 0.45 : 0.95} />;
              }),
            )}
            {ORDER.map((g, k) => (
              <Label key={g} x={-42 + k * 40} y={64} size={13} color={geneColor(g)} className="v5-sym" opacity={0}>
                {["↑", "=", "↓"][k]!}
              </Label>
            ))}
          </g>
        </Panel>
      </>
    );
  },
  build: (tl, q) => {
    const light = (i: number, at: string) => {
      tl.to(q(`.v${i}`), { opacity: 1, duration: 0.4 }, at);
      if (i > 0) tl.to(q(`.arr${i - 1}`), { opacity: 1, duration: 0.4 }, at);
    };
    tl.addLabel("s0");
    light(0, "s0");
    tl.to(q(".v0-m"), { y: 62, x: (i: number) => [8, 0, -10][i] ?? 0, duration: 1, stagger: 0.12, ease: "power2.in" }, "s0+=0.5");
    tl.to(q(".v0-cell"), { scale: 1.25, opacity: 0, transformOrigin: "50% 50%", duration: 0.6 }, "s0+=0.4");
    tl.addLabel("s1");
    light(1, "s1");
    tl.to(q(".v1-f0"), { x: -8, rotation: -8, duration: 0.6 }, "s1+=0.4");
    tl.to(q(".v1-f2"), { x: 8, rotation: 8, duration: 0.6 }, "s1+=0.4");
    tl.to(q(".v1-h"), { opacity: 1, duration: 0.6, stagger: 0.25 }, "s1+=1.0");
    tl.addLabel("s2");
    light(2, "s2");
    tl.to(q(".v2-ad"), { opacity: 1, duration: 0.5, stagger: 0.25 }, "s2+=0.4");
    tl.addLabel("s3");
    light(3, "s3");
    tl.to(q(".v3-dot"), { opacity: 1, duration: 0.25, yoyo: true, repeat: 3, stagger: 0.05 }, "s3+=0.3");
    tl.to(q(".v3-read"), { opacity: 1, duration: 0.4, stagger: 0.35 }, "s3+=0.8");
    tl.addLabel("s4");
    light(4, "s4");
    tl.fromTo(q(".v4-read"), { opacity: 0, y: -10 }, { opacity: 1, y: (i: number) => 66 - (i % 4) * 9, duration: 0.6, stagger: 0.12, ease: "bounce.out" }, "s4+=0.3");
    tl.to(q(".v4-n"), { opacity: 1, duration: 0.4, stagger: 0.15 }, "s4+=1.6");
    tl.addLabel("s5");
    light(5, "s5");
    tl.from(q(".v5-bar"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.7, stagger: 0.08 }, "s5+=0.3");
    tl.to(q(".v5-sym"), { opacity: 1, duration: 0.4, stagger: 0.15 }, "s5+=1.0");
    tl.to(q(".v"), { opacity: 1, duration: 0.3 }, "s5+=1.6");
  },
};

export { fmt };
void Glow;
