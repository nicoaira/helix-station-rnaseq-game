/** The molecular doubling and the Gene A comparison shown after the first PCR cycle. */
import type { ReactElement } from "react";
import type { gsap } from "gsap";
import { GENE_ROLE, Label, shade, SingleBar } from "./kit";
import { LIBRARY } from "./scenes-library";
import { INTRO_RNA_COPIES } from "./scenes-samples";
import type { L, Q } from "./types";

type Box = { x: number; y: number; width: number; height: number };

const SPLIT_AXES = ["y", "x", "y", "x", "x"] as const;
const CYCLES = SPLIT_AXES.length;
const MINI_LENGTH = 120;
const HALF_GAP = 5;
const CLIP_START = -MINI_LENGTH / 2 - 4;
const CLIP_WIDTH = -2 * CLIP_START;
const TOTAL_LENGTH = LIBRARY.reduce((sum, region) => sum + region.len, 0);
const MINI_TOP = LIBRARY.map((region) => ({ ...region, len: (region.len / TOTAL_LENGTH) * MINI_LENGTH }));
const MINI_BOTTOM = MINI_TOP.map((region) => ({ ...region, color: shade(region.color, -0.25) }));

/** Each molecule divides its space between its two daughters. The last grid is 8 × 4. */
function populationLayout(): Box[][] {
  const stages: Box[][] = [[{ x: 40, y: 102, width: 880, height: 222 }]];
  for (const axis of SPLIT_AXES) {
    const children = stages.at(-1)!.flatMap((parent) => {
      if (axis === "x") {
        const width = parent.width / 2;
        return [{ ...parent, width }, { ...parent, x: parent.x + width, width }];
      }
      const height = parent.height / 2;
      return [{ ...parent, height }, { ...parent, y: parent.y + height, height }];
    });
    stages.push(children);
  }
  return stages;
}

const POPULATIONS = populationLayout();

function place(box: Box): string {
  const length = Math.min(270, box.width - 22, box.height * 3.1);
  return `translate(${box.x + box.width / 2} ${box.y + box.height / 2}) scale(${length / MINI_LENGTH})`;
}

/** A daughter carries one of the parent's two strands. Its new strand grows from its primer end. */
function MiniMolecule({ box, cycle, upperTemplate }: { box: Box; cycle: number; upperTemplate: boolean }): ReactElement {
  const template = upperTemplate ? "top" : "bottom";
  const copy = upperTemplate ? "bottom" : "top";
  const templateY = upperTemplate ? -HALF_GAP : HALF_GAP;
  return (
    <g className="pcr-molecule" transform={place(box)}>
      <use href="#pcr-mini-pairs" className="pcr-mini-pairs" opacity={cycle === 0 ? 1 : 0} />
      <use href={`#pcr-mini-${template}`} y={templateY} />
      <g transform={`translate(0 ${-templateY})`} clipPath={cycle === 0 ? undefined : `url(#pcr-grow-${copy}-${cycle})`}>
        <use href={`#pcr-mini-${copy}`} />
      </g>
    </g>
  );
}

export function PcrAmplification({ L }: { L: L }): ReactElement {
  return (
    <g className="pcr-amplification" opacity={0}>
      <defs>
        <g id="pcr-mini-top"><SingleBar x={-MINI_LENGTH / 2} y={0} segments={MINI_TOP} width={4.5} /></g>
        <g id="pcr-mini-bottom"><SingleBar x={-MINI_LENGTH / 2} y={0} segments={MINI_BOTTOM} width={4.5} /></g>
        <path id="pcr-mini-pairs" d="M-42,-3 V3 M-28,-3 V3 M-14,-3 V3 M0,-3 V3 M14,-3 V3 M28,-3 V3 M42,-3 V3"
          stroke="#a7b8d6" strokeWidth={1.5} fill="none" />
        {/* All daughters in one cycle grow together. The top strand starts at P5, the bottom at P7. */}
        {Array.from({ length: CYCLES }, (_, i) => i + 1).map((cycle) => (
          <g key={cycle}>
            <clipPath id={`pcr-grow-top-${cycle}`}>
              <rect className={`pcr-grow-top-${cycle}`} x={CLIP_START} y={-6} width={0} height={12} />
            </clipPath>
            <clipPath id={`pcr-grow-bottom-${cycle}`}>
              <rect className={`pcr-grow-bottom-${cycle}`} x={-CLIP_START} y={-6} width={0} height={12} />
            </clipPath>
          </g>
        ))}
      </defs>
      <rect x={40} y={20} width={880} height={60} rx={13} fill="#192844" stroke="#40557c" strokeWidth={1.5} />
      <Label x={480} y={41} size={14} color="#a9badf">{L("ideal_pcr", "")}</Label>
      <Label x={480} y={65} size={16} className="pcr-separating" opacity={0}>{L("separating", "")}</Label>
      <Label x={480} y={65} size={16} className="pcr-copying" opacity={0}>{L("copying", "")}</Label>
      {POPULATIONS.map((boxes, cycle) => (
        <g key={cycle}>
          <Label x={62} y={57} anchor="start" size={24} color="#ffe098" className={`pcr-cycle pcr-cycle-${cycle}`} opacity={cycle === 0 ? 1 : 0}>
            {`${L("cycle", "")} ${cycle} / ${CYCLES}`}
          </Label>
          <Label x={898} y={57} anchor="end" size={24} className={`pcr-total pcr-total-${cycle}`} opacity={cycle === 0 ? 1 : 0}>
            {`${boxes.length} ${L(cycle === 0 ? "molecule" : "molecules", "")}`}
          </Label>
          <g className={`pcr-population pcr-population-${cycle}`} data-cycle={cycle} opacity={cycle === 0 ? 1 : 0}>
            {boxes.map((box, i) => <MiniMolecule key={i} box={box} cycle={cycle} upperTemplate={i % 2 === 0} />)}
          </g>
        </g>
      ))}
    </g>
  );
}

export function animatePcrAmplification(tl: gsap.core.Timeline, q: Q): void {
  tl.to(q(".pcr-amplification"), { opacity: 1, duration: 0.36 }, "s3+=0.35");

  for (let cycle = 1; cycle <= CYCLES; cycle++) {
    const source = `.pcr-population-${cycle - 1}`;
    const target = `.pcr-population-${cycle}`;
    const start = tl.labels.s3! + 0.95 + (cycle - 1) * 1.34;
    const separate = start + 0.11;
    const copy = start + 0.46;
    const finish = start + 0.88;
    tl.set(q(`.pcr-cycle-${cycle - 1}, .pcr-total-${cycle - 1}`), { opacity: 0 }, start);
    tl.set(q(`.pcr-cycle-${cycle}, .pcr-separating`), { opacity: 1 }, start);
    tl.to(q(`${source} .pcr-mini-pairs`), { opacity: 0, duration: 0.11 }, start);
    tl.set(q(source), { opacity: 0 }, separate);
    tl.set(q(target), { opacity: 1 }, separate);
    // The daughters start together at their parent, with one template strand each.
    q(`${target} .pcr-molecule`).forEach((el, i) => {
      tl.fromTo(el, { attr: { transform: place(POPULATIONS[cycle - 1]![Math.floor(i / 2)]!) } },
        { attr: { transform: place(POPULATIONS[cycle]![i]!) }, duration: 0.35, ease: "sine.inOut", immediateRender: false }, separate);
    });
    tl.set(q(".pcr-separating"), { opacity: 0 }, copy);
    tl.set(q(".pcr-copying"), { opacity: 1 }, copy);
    tl.to(q(`.pcr-grow-top-${cycle}`), { attr: { width: CLIP_WIDTH }, duration: 0.4, ease: "none" }, copy);
    tl.to(q(`.pcr-grow-bottom-${cycle}`), { attr: { x: CLIP_START, width: CLIP_WIDTH }, duration: 0.4, ease: "none" }, copy);
    tl.to(q(`${target} .pcr-mini-pairs`), { opacity: 1, duration: 0.14 }, ">");
    tl.set(q(".pcr-copying"), { opacity: 0 }, finish);
    tl.to(q(`.pcr-total-${cycle}`), { opacity: 1, duration: 0.14 }, finish);
  }
}

const COMPARISON_CYCLES = 2;
const CONDITION_EXAMPLES = [
  { key: "sensitive", color: "#4fd1a5", y: 122, originalCopies: INTRO_RNA_COPIES.sensitive[0] },
  { key: "resistant", color: "#ff9f5a", y: 192, originalCopies: INTRO_RNA_COPIES.resistant[0] },
] as const;

function GeneCopyPanel({ x, after, L }: { x: number; after: boolean; L: L }): ReactElement {
  const factor = after ? 2 ** COMPARISON_CYCLES : 1;
  const sensitive = CONDITION_EXAMPLES[0].originalCopies * factor;
  const resistant = CONDITION_EXAMPLES[1].originalCopies * factor;
  return (
    <g className={after ? "pcr-after" : "pcr-before"}>
      <rect x={x} y={53} width={422} height={289} rx={16} fill="#151f3b" stroke="#40557c" strokeWidth={1.5} />
      <Label x={x + 211} y={83} size={20}>
        {after ? L("after_cycles", "").replace("{count}", String(COMPARISON_CYCLES)) : L("before_pcr", "")}
      </Label>
      <path d={`M${x + 20},98 h382 M${x + 20},167 h382`} stroke="#334464" strokeWidth={1.4} />
      {CONDITION_EXAMPLES.map(({ key, y, color, originalCopies }) => {
        const count = originalCopies * factor;
        return (
          <g key={key} className={`pcr-sample-${key}`}>
            <Label x={x + 22} y={y} anchor="start" size={16} color={color}>{L(key, "")}</Label>
            <Label x={x + 400} y={y} anchor="end" size={16} className="pcr-gene-count" opacity={after ? 0 : 1}>
              {`${count} ${L("copies", "")}`}
            </Label>
            {Array.from({ length: count }, (_, i) => (
              <use key={i} href="#pcr-gene-copy" className="pcr-gene-copy" x={x + 38 + (i % 8) * 47}
                y={y + 22 + Math.floor(i / 8) * 23} opacity={after ? 0 : 1} />
            ))}
          </g>
        );
      })}
      <g className="pcr-ratio" opacity={0}>
        <rect x={x + 18} y={296} width={386} height={33} rx={8} fill="#24375b" />
        <Label x={x + 32} y={318} size={14} anchor="start">{L("ratio", "")}</Label>
        <Label x={x + 390} y={318} size={17} anchor="end" className="pcr-ratio-value" color="#ffe098">
          {`${resistant} ÷ ${sensitive} = ${resistant / sensitive}×`}
        </Label>
      </g>
    </g>
  );
}

export function PcrProportions({ L }: { L: L }): ReactElement {
  return (
    <g className="pcr-proportions" opacity={0}>
      <defs>
        <g id="pcr-gene-copy" fill="none" strokeLinecap="round">
          <path d="M-9,-3 v6 M0,-3 v6 M9,-3 v6" stroke="#ad849d" strokeWidth={1.7} />
          <path d="M-15,-3 H15 M-15,3 H15" stroke={GENE_ROLE[0]} strokeWidth={2.6} />
        </g>
      </defs>
      <Label x={480} y={34} size={20} color={GENE_ROLE[0]}>{L("gene_a_fragments", "")}</Label>
      <GeneCopyPanel x={37} after={false} L={L} />
      <GeneCopyPanel x={501} after L={L} />
    </g>
  );
}

export function animatePcrProportions(tl: gsap.core.Timeline, q: Q): void {
  tl.to(q(".pcr-amplification"), { opacity: 0, duration: 0.3 }, "s4");
  tl.to(q(".pcr-proportions"), { opacity: 1, duration: 0.4 }, "s4+=0.25");
  tl.to(q(".pcr-after .pcr-gene-copy"), { opacity: 1, duration: 0.16, stagger: 0.025 }, "s4+=0.88");
  tl.to(q(".pcr-after .pcr-gene-count"), { opacity: 1, duration: 0.24 }, ">");
  tl.to(q(".pcr-ratio"), { opacity: 1, duration: 0.32 }, ">");
}
