/** From a schematic library sample to the real PGK1 comparison (F-DE-016, F-SIM-006). */
import { DATASET_INTRO } from "@ttt/content";
import { Arrow, GENE_ROLE, Label, REGION } from "./kit";
import type { SceneDef } from "./types";

const D = DATASET_INTRO.depth;
const COUNT = new Intl.NumberFormat("en");
const FRAGMENTS = 40;
const CARD_WIDTH = 400;
const MUTED = "#b3c1dc";
const STABLE = GENE_ROLE[1];

export const depth: SceneDef = {
  render: (L) => (
    <>
      <Label x={480} y={31} size={15} color={MUTED} className="fragment-pool">
        {L("example", "")}
      </Label>
      <Label x={480} y={31} size={15} color={MUTED} className="depth-data" opacity={0}>
        {L("dataset", "")}
      </Label>
      {D.samples.map((s, i) => {
        const x = 56 + 448 * i;
        const mid = x + CARD_WIDTH / 2;
        const selected = (j: number) => ((j * 17 + 7 * i) % FRAGMENTS) < (i === 0 ? 18 : 12);
        return (
          <g key={s.sample}>
            <rect x={x} y={54} width={CARD_WIDTH} height={269} rx={16} fill="#131d34" stroke="#435576" strokeWidth={2} />
            <Label x={mid} y={89} size={19}>{s.sample}</Label>
            <g className="fragment-pool">
              <Label x={mid} y={130} size={17}>{L("library", "")}</Label>
              {Array.from({ length: FRAGMENTS }, (_, j) => {
                const fx = x + 36 + (j % 8) * 42;
                const fy = 154 + Math.floor(j / 8) * 22;
                return (
                  <g key={j}>
                    <rect x={fx} y={fy} width={30} height={10} rx={4} fill="none" stroke={MUTED} strokeWidth={1.6} />
                    {selected(j) && <rect x={fx} y={fy} width={30} height={10} rx={4} fill={REGION.insert} opacity={0} className="fragment-read" />}
                  </g>
                );
              })}
              <Label x={mid} y={290} size={17} color={REGION.insert} opacity={0} className="fragment-read">
                {L("sequenced", "")}
              </Label>
            </g>
            <g className="depth-data" opacity={0}>
              <Label x={mid} y={140} size={31}>{`${(s.counted_reads / 1e6).toFixed(1)} M`}</Label>
              <Label x={mid} y={168} size={16} color={MUTED}>{L("reads", "")}</Label>
            </g>
            <g className="depth-raw" opacity={0}>
              <line x1={x + 24} y1={192} x2={x + CARD_WIDTH - 24} y2={192} stroke="#435576" />
              <Label x={x + 100} y={231} size={22} color={STABLE}>{COUNT.format(s.raw)}</Label>
              <Label x={x + 100} y={258} size={15} color={MUTED}>{`${D.gene} · ${L("raw", "")}`}</Label>
            </g>
            <g className="depth-normalised" opacity={0}>
              <Arrow x1={x + 181} y1={223} x2={x + 220} y2={223} />
              <Label x={x + 306} y={231} size={22} color={STABLE}>{COUNT.format(s.normalised)}</Label>
              <Label x={x + 306} y={258} size={15} color={MUTED}>{L("normalised", "")}</Label>
              <Label x={mid} y={297} size={16}>{`${L("size_factor", "")} · ÷ ${s.size_factor}`}</Label>
            </g>
          </g>
        );
      })}
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0").from(q(".fragment-pool"), { opacity: 0, duration: 0.35 }, "s0");
    tl.addLabel("s1").to(q(".fragment-read"), { opacity: 1, duration: 0.35, stagger: 0.018 }, "s1");
    tl.addLabel("s2").to(q(".fragment-pool"), { opacity: 0, duration: 0.18 }, "s2");
    tl.to(q(".depth-data"), { opacity: 1, duration: 0.36 }, "s2+=0.18");
    tl.addLabel("s3").to(q(".depth-raw"), { opacity: 1, duration: 0.4 }, "s3");
    tl.addLabel("s4").to(q(".depth-normalised"), { opacity: 1, duration: 0.4 }, "s4");
  },
};
