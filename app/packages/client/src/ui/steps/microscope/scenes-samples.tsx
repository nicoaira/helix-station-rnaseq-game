/**
 * The question and the samples (skill `microscope-storyboard`):
 *  - samples: two dishes of one line's cells, both with the drug HXS-6014, a
 *    look inside one cell of each (same genes, different amounts of mRNA),
 *    back out to the dish, lysis into one tube per sample, the 8 tubes, and
 *    the open question (F-BIO-001, F-BIO-003, F-SIM-001, F-SIM-005);
 *  - demux: every library carries its sample's indexes, libraries are pooled
 *    on one flow cell, and software sorts the reads back by index
 *    (F-LIB-007, F-LIB-015, F-SIM-007, F-SEQ-004, F-SEQ-005, F-SEQ-007).
 * Numbers come from DATASET_INTRO (build_intro.R on the pipeline's counts of
 * the simulated reads): gene 0 goes up, gene 1 is unchanged, gene 2 goes down.
 * The indexes are those the simulated reads carry (LIBRARY_INDEXES). The read
 * letters are the first read pair of the first sample's FASTQ files; until
 * those files are in the game, the scene draws placeholder letters (N).
 * Condition colours (sensitive teal, resistant orange) always come with a
 * text label; they are close to two gene colours of the kit, so cells keep a
 * neutral outline and RNA in a tube is drawn without gene colours.
 */
import type { ReactElement } from "react";
import { gsap } from "gsap";
import { DATASET_INTRO, FASTQ_HEADS } from "@ttt/content";
import { CONTRAST, LIBRARY_INDEXES, SAMPLES } from "@ttt/shared";
import { Arrow, BASE, Defs, DrugMol, FileIcon, GENE_ROLE, Helix, INK, Label, REGION, RNA_BACKBONE, rng, shade, smooth, Strand, Tag, Tube, wavePts } from "./kit";
import type { SceneDef } from "./types";

const UNT = "#4fd1a5";
const DEX = "#ff9f5a";
const TEXT = "#e8ecff";
const MUTED = "#9aa6d6";
const AMBER = "#ffd84d";
const GOOD = "#7bd389";
const FRAME = "#3a4a86";
const MONO = "ui-monospace, Menlo, Consolas, monospace";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

type Pt = [number, number];

const fmt = (n: number) => n.toLocaleString("en");
/** Fill `{name}` placeholders of a label. */
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

// ------------------------------------------------------------------ samples

/** The three genes in the order build_intro.R writes them: up, unchanged, down. */
const ORDER: string[] = DATASET_INTRO.genes.map((g) => g.symbol);
const GENES = Object.fromEntries(DATASET_INTRO.genes.map((g) => [g.symbol, g])) as Record<string, (typeof DATASET_INTRO.genes)[number]>;
/** Colour of each gene: by its role (up, unchanged, down). */
const GENE: Record<string, string> = Object.fromEntries(ORDER.map((g, i) => [g, GENE_ROLE[i]!]));
const geneColor = (g: string): string => GENE[g] ?? GENE_ROLE[1]!;
/**
 * The names shown for the three genes: hidden in this Act I scene ("gene ↑", "gene =", "gene ↓"), so that it does not
 * give away what students find in Act IV, where Dr. Vega reveals them (instructor's decision, 2026-11-13).
 */
type Lab = (key: string, fallback: string) => string;
const shownNames = (L: Lab): Record<string, string> =>
  Object.fromEntries(ORDER.map((g, i) => [g, [L("gene_up", "gene ↑"), L("gene_same", "gene ="), L("gene_down", "gene ↓")][i] ?? g]));
/** Each drawn mRNA stands for this many normalised counts: the largest mean gets 16 icons (rounded to 50). */
const PER_ICON = Math.max(50, Math.round(Math.max(...DATASET_INTRO.genes.flatMap((g) => [g.sensitive_mean, g.resistant_mean])) / 16 / 50) * 50);
// every expressed gene keeps at least one icon (a gene that falls a lot still has some mRNA)
const N_UNT = ORDER.map((s) => Math.max(1, Math.round(GENES[s]!.sensitive_mean / PER_ICON)));
const N_DEX = ORDER.map((s) => Math.max(1, Math.round(GENES[s]!.resistant_mean / PER_ICON)));
/** Up, about the same, down: read from the real log2 fold changes. */

const DISH = { cy: 190, R: 112 };
const CU = { cy: 180, rx: 200, ry: 114 };
/** How much one dish cell is magnified in the close-up. */
const ZOOM = 13;
/** Step 5: the dish shrinks to this size and moves left of its tube. */
const LYS = { scale: 0.72, dx: -125, y: 180 };
/** Step 5: the first line's two tubes, drawn large right of their dishes. */
const BIG = { dx: 118, y: 100, s: 2.5 };

interface DishCell {
  x: number;
  y: number;
  a: number;
}

function dishCells(cx: number, cy: number, R: number, seed: number): DishCell[] {
  const r = rng(seed);
  const out: DishCell[] = [];
  let row = 0;
  for (let y = cy - R + 12; y <= cy + R - 12; y += 14, row++)
    for (let x = cx - R + (row % 2 ? 15 : 0); x <= cx + R; x += 30) {
      const px = x + (r() - 0.5) * 6;
      const py = y + (r() - 0.5) * 4;
      const a = 14 + 24 * Math.sin(px / 70 + py / 50) + (r() - 0.5) * 16;
      if (Math.hypot(px - cx, py - cy) <= R - 15) out.push({ x: px, y: py, a });
    }
  return out;
}

const SIDES = [
  { key: "l", cx: 245, color: UNT, seed: 21, counts: N_UNT },
  { key: "r", cx: 715, color: DEX, seed: 34, counts: N_DEX },
].map((s) => {
  const cells = dishCells(s.cx, DISH.cy, DISH.R, s.seed);
  const d = (c: DishCell) => Math.hypot(c.x - (s.cx + 22), c.y - (DISH.cy - 8));
  // the cell we zoom into
  const mark = cells.reduce((best, c) => (d(c) < d(best) ? c : best), cells[0]!);
  return { ...s, cells, mark };
});
type Side = (typeof SIDES)[number];

/** A short wavy line: an RNA whose gene we cannot tell. `to` = where it flies (step 5). */
function Squig({ x, y, rot, len = 14, w = 1.8, className, opacity, to }: { x: number; y: number; rot: number; len?: number; w?: number; className?: string; opacity?: number; to?: Pt }): ReactElement {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <g className={className} opacity={opacity} data-fx={to ? (to[0] - x).toFixed(1) : undefined} data-fy={to ? (to[1] - y).toFixed(1) : undefined}>
        <path d={smooth(wavePts(-len / 2, 0, len, 2, 9, rot))} fill="none" stroke={RNA_BACKBONE} strokeWidth={w} strokeLinecap="round" transform={`rotate(${rot.toFixed(0)})`} />
      </g>
    </g>
  );
}

function Dish({ side }: { side: Side }): ReactElement {
  const { cx, color, cells, mark, key, seed } = side;
  const r = rng(seed + 100);
  const lysate = Array.from({ length: 64 }, () => {
    const a = r() * Math.PI * 2;
    const k = Math.sqrt(r()) * (DISH.R - 14);
    return { x: cx + Math.cos(a) * k, y: DISH.cy + Math.sin(a) * k, rot: r() * 180 };
  });
  const dex: Pt[] = [
    [-62, -52],
    [38, -72],
    [72, 22],
    [-18, 64],
    [-78, 26],
  ];
  return (
    <g clipPath={`url(#sm-clip-${key})`}>
      <g className={`sm-dish sm-dish-${key}`}>
        <circle cx={cx} cy={DISH.cy} r={DISH.R + 7} fill="#0d1a33" stroke="#dfe9f5" strokeOpacity={0.75} strokeWidth={3} />
        <circle cx={cx} cy={DISH.cy} r={DISH.R} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={2.4} />
        <g className="sm-dcells">
          {cells.map((c, i) => (
            <g key={i} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.a.toFixed(0)})`}>
              <path d="M-14,0 Q0,-6.5 14,0 Q0,6.5 -14,0 Z" fill="#1f4a6e" stroke="#86c5ea" strokeWidth={1} />
              <ellipse cx={0} cy={0} rx={3.4} ry={2.3} fill="#6a66d6" />
            </g>
          ))}
        </g>
        <g className="sm-lys" opacity={0}>
          {lysate.map((p, i) => (
            <Squig key={i} x={p.x} y={p.y} rot={p.rot} len={16} w={2.2} />
          ))}
        </g>
        {dex.map(([dx, dy], i) => <DrugMol key={i} x={cx + dx} y={DISH.cy + dy} s={0.9} />)}
        <circle className="sm-ring" cx={mark.x} cy={mark.y} r={19} fill="none" stroke={AMBER} strokeWidth={2.6} vectorEffect="non-scaling-stroke" opacity={0} />
      </g>
    </g>
  );
}

function MiniRna({ gene, seed, len = 32 }: { gene: string; seed: number; len?: number }): ReactElement {
  const pts = wavePts(-len / 2, 0, len, 3, 20, seed);
  return <Strand pts={pts} bases="A" pegColor={geneColor(gene)} backbone={shade(geneColor(gene), 0.6)} spacing={6} peg={5} width={2.6} cap />;
}

const nucOf = (cx: number) => ({ x: cx - 106, y: CU.cy, r: 66 });

/** Free spots in the cytoplasm: inside the cell, away from the nucleus and from `avoid`. */
function slots(cx: number, n: number, seed: number, avoid: Pt[]): Pt[] {
  const r = rng(seed);
  const nuc = nucOf(cx);
  const out: Pt[] = [];
  let minD = 33;
  for (let tries = 0; out.length < n && tries < 8000; tries++) {
    if (tries % 1500 === 1499) minD -= 3;
    const x = cx - CU.rx * 0.9 + r() * CU.rx * 1.8;
    const y = CU.cy - CU.ry * 0.84 + r() * CU.ry * 1.68;
    if (((x - cx) / (CU.rx * 0.86)) ** 2 + ((y - CU.cy) / (CU.ry * 0.8)) ** 2 > 1) continue;
    if (Math.hypot(x - nuc.x, y - nuc.y) < nuc.r + 24) continue;
    if (avoid.some(([a, b]) => Math.hypot(a - x, b - y) < 38)) continue;
    if (out.some(([a, b]) => Math.hypot(a - x, b - y) < minD)) continue;
    out.push([x, y]);
  }
  return out;
}

/** One cell, magnified: nucleus with the three genes, and their mRNAs in the cytoplasm. */
function CloseUp({ side, nucleus, names }: { side: Side; nucleus: string; names: Record<string, string> }): ReactElement {
  const { cx, key, counts } = side;
  const nuc = nucOf(cx);
  const r = rng(side.seed + 7);
  const outline: Pt[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const k = 0.97 + r() * 0.06;
    outline.push([cx + Math.cos(a) * CU.rx * k, CU.cy + Math.sin(a) * CU.ry * k]);
  }
  const inner = outline.map(([x, y]) => [cx + (x - cx) * 0.975, CU.cy + (y - CU.cy) * 0.975] as Pt);
  // HXS-6014 molecules: around the cell and inside it (both cells are grown with the drug)
  const dex: Pt[] = [
    [cx + 164, 86],
    [cx + 168, 274],
    [cx - 168, 276],
    [cx + 128, CU.cy + 4],
  ];
  const avoid: Pt[] = [...dex, [nuc.x - 28, nuc.y + nuc.r + 14], [nuc.x + 28, nuc.y + nuc.r + 14]];
  const spots = slots(
    cx,
    counts.reduce((a, b) => a + b, 0),
    side.seed,
    avoid,
  );
  // three stretches of DNA, one gene on each, its name beside it (no colour key needed)
  const loci = ORDER.map((g, i) => {
    const y = nuc.y - 32 + i * 32;
    return { g, hx: nuc.x - 54, y, x: nuc.x - 34, lx: nuc.x + 5, ly: y + 5 };
  });
  let k = 0;
  return (
    <g className={`sm-cu sm-cu-${key}`} opacity={0}>
      <path d={smooth(outline, true)} fill="url(#mk-cell)" stroke="#86c5ea" strokeWidth={3} />
      <path d={smooth(inner, true)} fill="none" stroke="#b9e3ff" strokeOpacity={0.35} strokeWidth={1.5} />
      <circle cx={nuc.x} cy={nuc.y} r={nuc.r} fill="url(#mk-nucleus)" stroke="#9d94ff" strokeWidth={2.4} strokeDasharray="14 3" />
      {loci.map((l, i) => (
        <g key={l.g}>
          <Helix x={l.hx} y={l.y} len={54} amp={5.5} period={27} seed={11 + i} />
          <rect className="sm-locus" x={l.x} y={l.y - 9} width={14} height={18} rx={4} fill={geneColor(l.g)} fillOpacity={0.4} stroke={geneColor(l.g)} strokeWidth={2} />
          <Label x={l.lx} y={l.ly} size={11} anchor="start" color={shade(geneColor(l.g), 0.35)}>
            {names[l.g] ?? l.g}
          </Label>
        </g>
      ))}
      <Label x={nuc.x} y={nuc.y + nuc.r + 17} size={11} color="#c9c4ff">
        {nucleus}
      </Label>
      {dex.map(([x, y], i) => (
        <DrugMol key={i} x={x} y={y} s={0.85} />
      ))}
      {ORDER.flatMap((g, gi) =>
        Array.from({ length: counts[gi]! }, () => {
          const [x, y] = spots[k] ?? [cx, CU.cy];
          const i = k++;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <g className={`sm-m sm-m-${key}`} data-fx={(nuc.x - x).toFixed(1)} data-fy={(nuc.y - y).toFixed(1)} opacity={0}>
                <g transform={`rotate(${((i * 47 + side.seed) % 70) - 35})`}>
                  <MiniRna gene={g} seed={i} />
                </g>
              </g>
            </g>
          );
        }),
      )}
    </g>
  );
}

/**
 * The 8 tubes (ADR-0010): 2 cell lines × 2 conditions × 2 dishes. Rows are the conditions; each line takes two
 * columns, one per dish; tubes are numbered as in the game (line, condition, dish).
 */
const GRID = { x0: 322, dx: 112, gap: 44, y0: 104, dy: 112, s: 1.25 };
const LINES = [...new Set(SAMPLES.map((s) => s.line))];
const TUBES = SAMPLES.map((s) => {
  const line = LINES.indexOf(s.line);
  const c = s.condition === CONTRAST.target ? 1 : 0;
  const dish = s.replicate - 1;
  const col = line * 2 + dish;
  const gx = GRID.x0 + col * GRID.dx + line * GRID.gap;
  const gy = GRID.y0 + c * GRID.dy;
  // the two dishes of the opening (one of each condition, first line, first dish) are drawn large next to them (step 5)
  const big = line === 0 && dish === 0;
  return {
    n: s.tube,
    line,
    dish,
    c,
    col,
    color: c ? DEX : UNT,
    gx,
    gy,
    big,
    // where and how large the tube is drawn before any tween
    hx: big ? SIDES[c]!.cx + BIG.dx : gx,
    hy: big ? BIG.y : gy,
    hs: big ? BIG.s : GRID.s,
    // step 7: all tubes packed on the left
    px: 48 + col * 42 + line * 12,
    py: 84 + c * 112,
  };
});
/** Centre of a line's two columns in the grid of step 6. */
const lineX = (line: number): number => GRID.x0 + (line * 2 + 0.5) * GRID.dx + line * GRID.gap;

function TubeRna(): ReactElement {
  const sq: Array<[number, number, number]> = [
    [-7, 28, 0],
    [0, 31, 2],
    [-6, 36, 1],
    [1, 40, 3],
    [-4, 45, 2],
  ];
  return (
    <g>
      {sq.map(([x, y, ph], i) => (
        <path key={i} d={smooth(wavePts(x, y, 8, 1.3, 8, ph))} fill="none" stroke={RNA_BACKBONE} strokeWidth={1.1} strokeLinecap="round" />
      ))}
    </g>
  );
}

/** Gene boxes of the last step: 11 × 5, three of them named. */
const PILL = { x0: 252, y0: 52, w: 56, h: 20, dx: 62, dy: 26, cols: 11, rows: 5 };
const NAMED: Record<number, number> = { [1 * 11 + 2]: 0, [2 * 11 + 6]: 1, [3 * 11 + 9]: 2 };

export const samples: SceneDef = {
  render: (L) => {
    const cond = [L("untreated", "sensitive"), L("dex", "resistant")];
    const fly = SIDES.flatMap((s) => {
      const r = rng(s.seed + 300);
      return Array.from({ length: 9 }, (_, i) => {
        const a = r() * Math.PI * 2;
        const k = Math.sqrt(r()) * 62;
        const to: Pt = [s.cx + BIG.dx + (r() - 0.5) * 18, BIG.y + 78 + r() * 40];
        return { key: `${s.key}${i}`, x: s.cx + LYS.dx + Math.cos(a) * k, y: LYS.y + Math.sin(a) * k, to, rot: r() * 180 };
      });
    });
    return (
      <>
        <Defs />
        <defs>
          <clipPath id="sm-clip-l">
            <rect x={-240} y={0} width={720} height={360} />
          </clipPath>
          <clipPath id="sm-clip-r">
            <rect x={480} y={0} width={720} height={360} />
          </clipPath>
        </defs>

        {/* the two dishes of one line */}
        {SIDES.map((s) => (
          <Dish key={s.key} side={s} />
        ))}
        <g className="sm-tags">
          {SIDES.map((s, i) => (
            <Tag key={s.key} x={s.cx} y={32} text={cond[i]!} color={s.color} size={13} />
          ))}
        </g>
        <g className="sm-intro">
          <Label x={480} y={176} size={13}>
            {L("same_donor1", "cells from")}
          </Label>
          <Label x={480} y={194} size={13}>
            {L("same_donor2", "the same line")}
          </Label>
          <Arrow x1={452} y1={212} x2={376} y2={212} />
          <Arrow x1={508} y1={212} x2={584} y2={212} />
          <Label x={480} y={342} size={13} color={MUTED}>
            {L("cells_title", "melanoma cells in two culture dishes, both with HXS-6014")}
          </Label>
          <Label x={SIDES[0]!.cx} y={58} size={12.5} color={UNT}>
            {L("grow_s", "stopped growing")}
          </Label>
          <Label x={SIDES[1]!.cx} y={58} size={12.5} color={DEX}>
            {L("grow_r", "growing again")}
          </Label>
          {/* the drug is named on the picture (no colour key): a leader from one molecule of each dish */}
          {SIDES.map((s) => (
            <g key={s.key}>
              <line x1={s.cx - 78} y1={DISH.cy + 30} x2={s.cx - 132} y2={DISH.cy + 74} stroke="#ffd166" strokeWidth={1.4} />
              <Label x={s.cx - 136} y={DISH.cy + 90} size={12} color="#ffd166">
                {L("dex_mol", "HXS-6014 molecule")}
              </Label>
            </g>
          ))}
        </g>

        {/* one cell of each dish, magnified */}
        {SIDES.map((s) => (
          <CloseUp key={s.key} side={s} nucleus={L("nucleus", "nucleus (DNA)")} names={shownNames(L)} />
        ))}
        <g className="sm-inset" opacity={0}>
          {SIDES.map((s) => {
            const ix = s.cx - 168;
            const iy = 42;
            const k = 20 / (DISH.R + 7);
            return (
              <g key={s.key}>
                <circle cx={ix} cy={iy} r={20} fill="#0d1a33" stroke="#dfe9f5" strokeOpacity={0.75} strokeWidth={1.6} />
                <circle cx={ix} cy={iy} r={17.5} fill={s.color} fillOpacity={0.14} stroke={s.color} strokeWidth={1.4} />
                {s.cells
                  .filter((_, i) => i % 3 === 0)
                  .map((c, i) => (
                    <circle key={i} cx={ix + (c.x - s.cx) * k} cy={iy + (c.y - DISH.cy) * k} r={1.3} fill="#86c5ea" />
                  ))}
                <circle cx={ix + (s.mark.x - s.cx) * k} cy={iy + (s.mark.y - DISH.cy) * k} r={4.5} fill="none" stroke={AMBER} strokeWidth={1.8} />
                <Label x={ix + 28} y={iy + 16} anchor="start" size={11.5} color={AMBER}>
                  {L("zoomed", "one cell, magnified")}
                </Label>
              </g>
            );
          })}
        </g>
        <Label x={480} y={322} size={14} className="sm-same" opacity={0}>
          {L("same_genes", "the same genes (DNA) in both cells")}
        </Label>
        <g className="sm-tally" opacity={0}>
          {SIDES.map((s, si) =>
            ORDER.map((g, gi) => {
              const x = s.cx - 196 + gi * 134;
              return (
                <g key={`${s.key}${g}`}>
                  <g transform={`translate(${x + 14} 312)`}>
                    <MiniRna gene={g} seed={gi} len={24} />
                  </g>
                  <Label x={x + 34} y={317} anchor="start" size={12.5} color={shade(geneColor(g), 0.3)}>
                    {`${shownNames(L)[g]} ${fmt(si === 0 ? GENES[g]!.sensitive_mean : GENES[g]!.resistant_mean)}`}
                  </Label>
                </g>
              );
            }),
          )}
          <Label x={480} y={345} size={11.5} color={MUTED}>
            {fill(L("note", "numbers: this dataset (normalised counts, mean of 4 lines) · one drawn mRNA ≈ {n}"), { n: PER_ICON })}
          </Label>
        </g>

        {/* back at the dish */}
        <g className="sm-many" opacity={0}>
          <Label x={480} y={176} size={14}>
            {L("many1", "very many cells")}
          </Label>
          <Label x={480} y={195} size={14}>
            {L("many2", "in each dish")}
          </Label>
          <Arrow x1={452} y1={212} x2={376} y2={212} />
          <Arrow x1={508} y1={212} x2={584} y2={212} />
          <Label x={480} y={342} size={13} color={MUTED}>
            {L("cannot", "we cannot look inside every cell")}
          </Label>
        </g>

        {/* lysis: all the RNA of a dish into one tube */}
        <g className="sm-lysis" opacity={0}>
          {SIDES.map((s) => (
            <g key={s.key}>
              <Label x={s.cx + LYS.dx} y={300} size={12.5}>
                {L("lysis", "lysis: the cells are broken open")}
              </Label>
              <Arrow x1={s.cx - 32} y1={LYS.y} x2={s.cx + 64} y2={LYS.y} />
              <Label x={s.cx + 16} y={LYS.y - 13} size={12.5}>
                {L("all_rna", "all its RNA")}
              </Label>
            </g>
          ))}
        </g>
        {fly.map((f) => (
          <Squig key={f.key} x={f.x} y={f.y} rot={f.rot} to={f.to} len={18} w={2.4} className="sm-fly" opacity={0} />
        ))}
        {TUBES.map((t) => (
          <g key={t.n} className={`sm-tb sm-tb${t.n}`} opacity={0}>
            <g transform={`translate(${t.hx} ${t.hy}) scale(${t.hs})`}>
              <Tube x={0} y={0} fill={t.color} />
              <TubeRna />
            </g>
          </g>
        ))}
        <g className="sm-one" opacity={0}>
          {SIDES.map((s) => (
            <Label key={s.key} x={s.cx + BIG.dx} y={300} size={13.5} color={AMBER}>
              {L("one_tube", "one tube = one sample")}
            </Label>
          ))}
        </g>

        {/* the 8 samples of the study */}
        <g className="sm-g6 sm-rows" opacity={0}>
          <Tag x={176} y={GRID.y0 + 44} text={cond[0]!} color={UNT} size={13} />
          <Tag x={176} y={GRID.y0 + GRID.dy + 44} text={cond[1]!} color={DEX} size={13} />
        </g>
        {LINES.map((name, line) => (
          <g key={name} className={`sm-g6 sm-line sm-line${line}`} opacity={0}>
            <Label x={lineX(line)} y={50} size={13.5}>
              {`${L("donor", "line")} ${name}`}
            </Label>
            {/* a bracket over the line's two dishes */}
            <path d={`M${lineX(line) - GRID.dx / 2 - 30},70 v-8 h${GRID.dx + 60} v8`} fill="none" stroke={MUTED} strokeWidth={1.6} />
            {[0, 1].map((dish) => (
              <Label key={dish} x={lineX(line) + (dish - 0.5) * GRID.dx} y={88} size={12} color={MUTED}>
                {`${L("dish", "dish")} ${dish + 1}`}
              </Label>
            ))}
          </g>
        ))}
        {TUBES.map((t) => (
          <g key={t.n} className={`sm-g6 sm-num sm-num${t.n}`} opacity={0}>
            <Label x={t.gx + 34} y={t.gy + 50} size={12} color={MUTED} anchor="start">
              {`${L("tube", "tube")} ${t.n}`}
            </Label>
          </g>
        ))}
        <Label x={480} y={342} size={15} className="sm-g6 sm-sum" opacity={0}>
          {L("sum", "4 lines × 2 conditions = 8 tubes: these are our samples")}
        </Label>

        {/* the question */}
        <g className="sm-ql" opacity={0}>
          <Label x={129} y={36} size={13}>
            {L("ours", "our 8 samples")}
          </Label>
          <Tag x={129} y={66} text={cond[0]!} color={UNT} />
          <Tag x={129} y={178} text={cond[1]!} color={DEX} />
          <Label x={129} y={284} size={12} color={MUTED}>
            {L("alike", "by eye, they all look alike")}
          </Label>
        </g>
        <Label x={590} y={36} size={12.5} color={MUTED} className="sm-qh" opacity={0}>
          {L("each_box", "each box is one gene")}
        </Label>
        {Array.from({ length: PILL.cols * PILL.rows }, (_, i) => {
          const x = PILL.x0 + (i % PILL.cols) * PILL.dx;
          const y = PILL.y0 + Math.floor(i / PILL.cols) * PILL.dy;
          const gi = NAMED[i];
          const g = gi === undefined ? undefined : ORDER[gi]!;
          return (
            <g key={i} className="sm-pill" opacity={0}>
              <rect x={x} y={y} width={PILL.w} height={PILL.h} rx={6} fill={g ? geneColor(g) : "#16213c"} fillOpacity={g ? 0.22 : 1} stroke={g ? geneColor(g) : FRAME} strokeWidth={g ? 1.8 : 1.2} />
              <text x={x + PILL.w / 2} y={y + 14.5} fill={g ? TEXT : MUTED} fontSize={g ? 10.5 : 13} fontWeight={700} fontFamily={SANS} textAnchor="middle">
                {g ? shownNames(L)[g] : "?"}
              </text>
            </g>
          );
        })}
        <Label x={590} y={200} size={12.5} color={MUTED} className="sm-qh" opacity={0}>
          {L("more", "… and thousands more genes")}
        </Label>
        <Label x={590} y={240} size={16} className="sm-q1" opacity={0}>
          {L("q1", "Which genes went up (↑), went down (↓) or stayed the same (=)?")}
        </Label>
        <Label x={590} y={268} size={16} className="sm-q2" opacity={0}>
          {L("q2", "And by how much?")}
        </Label>
        <Label x={590} y={320} size={13} color={GOOD} className="sm-q3" opacity={0}>
          {L("q3", "The rest of the expedition answers this question.")}
        </Label>
      </>
    );
  },
  build: (tl, q) => {
    const fromData = (el: Element) => ({ x: Number(el.getAttribute("data-fx")), y: Number(el.getAttribute("data-fy")) });
    const EASE = "power2.inOut";
    // Each moving group keeps one fixed origin, set while it is still untransformed (no origin smoothing to undo).
    SIDES.forEach((s) => {
      gsap.set(q(`.sm-dish-${s.key}`), { svgOrigin: `${s.mark.x} ${s.mark.y}`, smoothOrigin: false });
      gsap.set(q(`.sm-cu-${s.key}`), { svgOrigin: `${s.cx} ${CU.cy}`, smoothOrigin: false });
    });
    TUBES.forEach((t) => gsap.set(q(`.sm-tb${t.n}`), { svgOrigin: `${t.hx} ${t.hy}`, smoothOrigin: false }));
    // 1: two dishes, one line
    tl.addLabel("s0");
    tl.from(q(".sm-dish"), { opacity: 0, duration: 0.6, stagger: 0.3 }, "s0");
    tl.from(q(".sm-tags"), { opacity: 0, duration: 0.5 }, "s0+=0.4");
    tl.from(q(".sm-intro"), { opacity: 0, duration: 0.5 }, "s0+=0.9");

    // 2: zoom into one cell of each dish
    tl.addLabel("s1");
    tl.to(q(".sm-intro"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".sm-ring"), { opacity: 1, duration: 0.25, repeat: 2, yoyo: true }, "s1");
    tl.to(q(".sm-ring"), { opacity: 0, duration: 0.5 }, "s1+=1.1");
    SIDES.forEach((s) => {
      const p = s.mark;
      const dish = q(`.sm-dish-${s.key}`);
      const cu = q(`.sm-cu-${s.key}`);
      tl.fromTo(dish, { scale: 1, x: 0, y: 0 }, { scale: ZOOM, x: s.cx - p.x, y: CU.cy - p.y, duration: 1.7, ease: EASE }, "s1+=0.8");
      tl.to(dish, { opacity: 0, duration: 0.7 }, "s1+=1.6");
      tl.fromTo(cu, { scale: 1 / ZOOM, x: p.x - s.cx, y: p.y - CU.cy }, { scale: 1, x: 0, y: 0, duration: 1.7, ease: EASE }, "s1+=0.8");
      tl.to(cu, { opacity: 1, duration: 0.7 }, "s1+=1.5");
    });
    tl.to(q(".sm-locus"), { fillOpacity: 0.95, duration: 0.3, yoyo: true, repeat: 3 }, "s1+=2.6");
    tl.to(q(".sm-same, .sm-inset"), { opacity: 1, duration: 0.4 }, "s1+=2.6");

    // 3: the mRNAs of three genes, in different amounts
    tl.addLabel("s2");
    tl.to(q(".sm-same"), { opacity: 0, duration: 0.3 }, "s2");
    q(".sm-m").forEach((el, i) => {
      const f = fromData(el);
      tl.fromTo(el, { x: f.x, y: f.y, scale: 0.2, opacity: 0 }, { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.9, ease: "power2.out" }, `s2+=${(0.3 + (i % 12) * 0.12).toFixed(2)}`);
    });
    tl.to(q(".sm-tally"), { opacity: 1, duration: 0.5 }, "s2+=2.4");

    // 4: back out — a dish holds very many cells
    tl.addLabel("s3");
    tl.to(q(".sm-tally, .sm-inset"), { opacity: 0, duration: 0.3 }, "s3");
    SIDES.forEach((s) => {
      const p = s.mark;
      const dish = q(`.sm-dish-${s.key}`);
      const cu = q(`.sm-cu-${s.key}`);
      tl.to(cu, { scale: 1 / ZOOM, x: p.x - s.cx, y: p.y - CU.cy, duration: 1.6, ease: EASE }, "s3+=0.2");
      tl.to(cu, { opacity: 0, duration: 0.7 }, "s3+=0.5");
      tl.to(dish, { scale: 1, x: 0, y: 0, duration: 1.6, ease: EASE }, "s3+=0.2");
      tl.to(dish, { opacity: 1, duration: 0.7 }, "s3+=0.4");
    });
    tl.to(q(".sm-ring"), { opacity: 1, duration: 0.4 }, "s3+=1.5");
    tl.to(q(".sm-many"), { opacity: 1, duration: 0.5 }, "s3+=1.8");

    // 5: lysis — the RNA of all the cells of a dish goes into one tube
    tl.addLabel("s4");
    tl.to(q(".sm-many"), { opacity: 0, duration: 0.3 }, "s4");
    tl.to(q(".sm-ring"), { opacity: 0, duration: 0.3 }, "s4");
    SIDES.forEach((s) => {
      const p = s.mark;
      const k = LYS.scale;
      // scaled around the marked cell (one origin for every dish tween), so that the dish centre lands left of the tube
      tl.to(q(`.sm-dish-${s.key}`), { scale: k, x: s.cx + LYS.dx - p.x - k * (s.cx - p.x), y: LYS.y - p.y - k * (DISH.cy - p.y), duration: 0.9, ease: EASE }, "s4+=0.2");
    });
    tl.to(q(".sm-dcells"), { opacity: 0.1, duration: 0.7 }, "s4+=1.2");
    tl.to(q(".sm-lys"), { opacity: 1, duration: 0.7 }, "s4+=1.3");
    tl.to(q(".sm-lysis"), { opacity: 1, duration: 0.5 }, "s4+=1.3");
    tl.to(q(TUBES.filter((t) => t.big).map((t) => `.sm-tb${t.n}`).join(", ")), { opacity: 1, duration: 0.5 }, "s4+=1.8");
    q(".sm-fly").forEach((el, i) => {
      const at = 2.2 + (i % 9) * 0.13;
      const f = fromData(el);
      tl.to(el, { opacity: 1, duration: 0.2 }, `s4+=${at.toFixed(2)}`);
      tl.to(el, { x: f.x, y: f.y, duration: 1.1, ease: "power1.inOut" }, `s4+=${at.toFixed(2)}`);
      tl.to(el, { opacity: 0, duration: 0.25 }, `s4+=${(at + 0.95).toFixed(2)}`);
    });
    tl.to(q(".sm-one"), { opacity: 1, duration: 0.5 }, "s4+=4.0");

    // 6: 2 lines × 2 conditions × 2 dishes = 8 tubes
    tl.addLabel("s5");
    tl.to(q(".sm-tags, .sm-dish, .sm-lysis, .sm-one"), { opacity: 0, duration: 0.4 }, "s5");
    const sel = (ts: typeof TUBES, cls: string) => q(ts.map((t) => `.${cls}${t.n}`).join(", "));
    const bigs = TUBES.filter((t) => t.big);
    bigs.forEach((t) => {
      tl.to(q(`.sm-tb${t.n}`), { scale: GRID.s / BIG.s, x: t.gx - t.hx, y: t.gy - t.hy, duration: 1, ease: EASE }, "s5+=0.3");
    });
    tl.to(q(".sm-rows, .sm-line0"), { opacity: 1, duration: 0.4 }, "s5+=1.2");
    tl.to(sel(bigs, "sm-num"), { opacity: 1, duration: 0.4 }, "s5+=1.2");
    // then the second dish of the same line, then the second line's four tubes
    const second = TUBES.filter((t) => t.line === 0 && !t.big);
    tl.to([...sel(second, "sm-tb"), ...sel(second, "sm-num")], { opacity: 1, duration: 0.4 }, "s5+=1.8");
    const other = TUBES.filter((t) => t.line !== 0);
    tl.to(q(".sm-line1"), { opacity: 1, duration: 0.4 }, "s5+=2.4");
    tl.to([...sel(other, "sm-tb"), ...sel(other, "sm-num")], { opacity: 1, duration: 0.4, stagger: 0.08 }, "s5+=2.5");
    tl.to(q(".sm-sum"), { opacity: 1, duration: 0.5 }, "s5+=3.4");

    // 7: the question
    tl.addLabel("s6");
    tl.to(q(".sm-g6"), { opacity: 0, duration: 0.4 }, "s6");
    TUBES.forEach((t) => {
      tl.to(q(`.sm-tb${t.n}`), { scale: 1 / t.hs, x: t.px - t.hx, y: t.py - t.hy, duration: 0.9, ease: EASE }, "s6+=0.2");
    });
    tl.to(q(".sm-ql"), { opacity: 1, duration: 0.5 }, "s6+=1.0");
    tl.to(q(".sm-qh"), { opacity: 1, duration: 0.4 }, "s6+=1.4");
    tl.to(q(".sm-pill"), { opacity: 1, duration: 0.3, stagger: 0.015 }, "s6+=1.4");
    tl.to(q(".sm-q1"), { opacity: 1, duration: 0.5 }, "s6+=2.6");
    tl.to(q(".sm-q2"), { opacity: 1, duration: 0.5 }, "s6+=3.2");
    tl.to(q(".sm-q3"), { opacity: 1, duration: 0.5 }, "s6+=3.9");
  },
};

// ------------------------------------------------------------------ demux

const ADAPT = "#8f9bc4";
/** A sensitive and a resistant sample of the first line (tubes 1 and 3), with index 1 of their libraries (see the file header). */
const SENS = SAMPLES.find((s) => s.condition === CONTRAST.reference)!;
const RES = SAMPLES.find((s) => s.condition === CONTRAST.target)!;
const SMP = [
  { key: "u", name: SENS.name, color: UNT, index: LIBRARY_INDEXES[SENS.name]!.i7 },
  { key: "d", name: RES.name, color: DEX, index: LIBRARY_INDEXES[RES.name]!.i7 },
] as const;
type Smp = (typeof SMP)[number];
/** Letters of each index (8 for these libraries). */
const IDX_LEN = SMP[0].index.length;
/** First letters of the first read pair of the first sample; placeholder N until its FASTQ files are in the game. */
const firstLetters = (file: string) => FASTQ_HEADS[file]?.split("\n")[1]?.slice(0, 12) ?? "NNNNNNNNNNNN";
// the first sample is the practice tube, always made with Kit A
const R1 = firstLetters(`${SMP[0].name}.kitA_1`);
const R2 = firstLetters(`${SMP[0].name}.kitA_2`);

/** Letters at a fixed pitch, coloured by base. */
function Letters({ x, y, s, pitch, size = 13 }: { x: number; y: number; s: string; pitch: number; size?: number }): ReactElement {
  return (
    <text y={y} fontSize={size} fontWeight={800} fontFamily={MONO} textAnchor="middle">
      {s.split("").map((b, i) => (
        <tspan key={i} x={x + i * pitch + pitch / 2} fill={BASE[b] ?? TEXT}>
          {b}
        </tspan>
      ))}
    </text>
  );
}

const LIB = { aL: 100, ins: 250, aR1: 64, cw: 13, aR2: 56, h: 18 };
const LIB_IDX = LIB.aL + LIB.ins + LIB.aR1;

/** One library molecule: adapter, insert (in the sample's colour), adapter with the index inside. */
function LibBar({ x, y, color, index, adapter, insert, hl }: { x: number; y: number; color: string; index: string; adapter: string; insert: string; hl?: string }): ReactElement {
  const seg = (sx: number, w: number, c: string, text: string, k: string) => (
    <g key={k}>
      <rect x={sx} y={y} width={w} height={LIB.h} fill={c} stroke={INK} strokeWidth={1.2} />
      <text x={sx + w / 2} y={y + 13} fill={INK} fontSize={10.5} fontWeight={800} fontFamily={SANS} textAnchor="middle">
        {text}
      </text>
    </g>
  );
  return (
    <g>
      {seg(x, LIB.aL, ADAPT, adapter, "a")}
      {seg(x + LIB.aL, LIB.ins, color, insert, "i")}
      {seg(x + LIB.aL + LIB.ins, LIB.aR1, ADAPT, adapter, "b")}
      {index.split("").map((_, i) => (
        <rect key={i} x={x + LIB_IDX + i * LIB.cw} y={y} width={LIB.cw} height={LIB.h} fill="#0d1530" stroke={REGION.index} strokeWidth={1.4} />
      ))}
      <Letters x={x + LIB_IDX} y={y + 13.5} s={index} pitch={LIB.cw} />
      {seg(x + LIB_IDX + IDX_LEN * LIB.cw, LIB.aR2, ADAPT, adapter, "c")}
      {hl && <rect className={hl} x={x + LIB_IDX - 3} y={y - 3} width={IDX_LEN * LIB.cw + 6} height={LIB.h + 6} rx={4} fill="none" stroke={AMBER} strokeWidth={2.4} opacity={0} />}
    </g>
  );
}

/** A small library molecule: grey adapters, insert in the sample's colour, pink index. */
function MiniLib({ w, color }: { w: number; color: string }): ReactElement {
  return (
    <g>
      <rect x={0} y={0} width={16} height={9} fill={ADAPT} />
      <rect x={16} y={0} width={w} height={9} fill={color} />
      <rect x={16 + w} y={0} width={8} height={9} fill={ADAPT} />
      <rect x={24 + w} y={0} width={12} height={9} fill={REGION.index} />
      <rect x={36 + w} y={0} width={10} height={9} fill={ADAPT} />
      <rect x={0} y={0} width={46 + w} height={9} fill="none" stroke={INK} strokeWidth={1} />
    </g>
  );
}

function Badge({ x, y, n }: { x: number; y: number; n: number }): ReactElement {
  return (
    <g>
      <circle cx={x} cy={y} r={9.5} fill={FRAME} stroke={TEXT} strokeWidth={1.2} />
      <text x={x} y={y + 4} fill={TEXT} fontSize={11.5} fontWeight={800} fontFamily={SANS} textAnchor="middle">
        {n}
      </text>
    </g>
  );
}

/** Index letters in a pink-edged chip. */
function Chip({ x, y, index, className }: { x: number; y: number; index: string; className?: string }): ReactElement {
  return (
    <g className={className}>
      <rect x={x} y={y} width={8 + 9 * IDX_LEN} height={16} rx={4} fill="#0d1530" stroke={REGION.index} strokeWidth={1.4} />
      <Letters x={x + 4} y={y + 12} s={index} pitch={9} size={11} />
    </g>
  );
}

/** One read pair as it comes off the machine: its index read and its two reads. */
function ReadRow({ x, y, sample, chipClass }: { x: number; y: number; sample: Smp; chipClass?: string }): ReactElement {
  return (
    <g>
      <Chip x={x} y={y} index={sample.index} className={chipClass} />
      <rect x={x + 14 + 9 * IDX_LEN} y={y + 3} width={50} height={10} rx={3} fill={sample.color} stroke={INK} strokeWidth={1} />
    </g>
  );
}

const DX_TUBE = { x: 62, y: [50, 205], s: 1.4 };
const DX_LIB = { x: 150, y: [84, 239] };
const DX_MINI = { x: 778, w: [60, 84, 46] };
const POOL = { x: 230, y: 125 };
const FC = { x: 400, y: 64, w: 520, h: 212 };
const CLUSTERS = (() => {
  const r = rng(77);
  const out: Array<{ x: number; y: number; s: 0 | 1 }> = [];
  for (let tries = 0; out.length < 44 && tries < 5000; tries++) {
    const x = FC.x + 16 + r() * (FC.w - 32);
    const y = FC.y + 16 + r() * (FC.h - 32);
    if (out.some((c) => Math.hypot(c.x - x, c.y - y) < 24)) continue;
    out.push({ x, y, s: out.length % 2 ? 1 : 0 });
  }
  return out;
})();
/** The cluster we look at in step 3: one of the untreated sample, near the middle. */
const PICK = CLUSTERS.filter((c) => c.s === 0).reduce((best, c) => (Math.hypot(c.x - 660, c.y - 170) < Math.hypot(best.x - 660, best.y - 170) ? c : best));
const S3 = { x: 194, y: 78 };
/** Step 4: the mixed stack, the sorter and the two bins. */
const STACK = { x: 40, y0: 62, dy: 22, order: [0, 1, 1, 0, 1, 0, 0, 1] as const };
const SORT = { x: 250, y: 62, w: 300, h: 170, rule: [140, 186] };
const BIN = { x: 620, w: 316, h: 110, y: [40, 172] };
const ROWS = (() => {
  const seen = [0, 0];
  return STACK.order.map((s, i) => {
    const j = seen[s]!++;
    return { s, x: STACK.x, y: STACK.y0 + i * STACK.dy, bx: BIN.x + 16 + (j % 2) * 150, by: BIN.y[s]! + 30 + Math.floor(j / 2) * 28 };
  });
})();

export const demux: SceneDef = {
  legend: (L) => [
    ...SMP.map((s, i) => ({ color: s.color, label: `${L("sample", "sample")} ${s.name} (${i === 0 ? L("untreated", "sensitive") : L("dex", "resistant")})` })),
    { color: REGION.index, label: L("index", "index") },
    { color: ADAPT, label: L("adapter", "adapter") },
  ],
  render: (L) => {
    const cond = [L("untreated", "sensitive"), L("dex", "resistant")];
    const adapter = L("adapter", "adapter");
    const insert = L("insert", "insert (cDNA)");
    const reads = [
      { n: 1, x: 96, w: 280, name: L("read1", "Read 1"), s: R1, more: true },
      { n: 2, x: 406, w: 160, name: L("index_read", "Index reads"), s: SMP[0].index as string, more: false },
      { n: 3, x: 596, w: 280, name: L("read2", "Read 2"), s: R2, more: true },
    ];
    return (
      <>
        <Defs />
        {/* the two sample tubes (steps 1 and 2) */}
        <g className="dx-tubes">
          {SMP.map((s, i) => (
            <g key={s.key}>
              <g transform={`translate(${DX_TUBE.x} ${DX_TUBE.y[i]}) scale(${DX_TUBE.s})`}>
                <Tube x={0} y={0} fill={s.color} />
              </g>
              <Label x={DX_TUBE.x} y={DX_TUBE.y[i]! + 100} size={11.5}>
                {s.name}
              </Label>
              <Label x={DX_TUBE.x} y={DX_TUBE.y[i]! + 115} size={11} color={s.color}>
                {cond[i]}
              </Label>
            </g>
          ))}
        </g>

        {/* 1: each library carries its sample's index */}
        <g className="dx-s1">
          {SMP.map((s, i) => {
            const y = DX_LIB.y[i]!;
            return (
              <g key={s.key} className="dx-lib">
                <Arrow x1={96} y1={y + 9} x2={140} y2={y + 9} />
                <Label x={DX_LIB.x} y={y - 9} anchor="start" size={12}>
                  {fill(L("lib_of", "a library molecule of sample {sample}"), { sample: s.name })}
                </Label>
                <Label x={DX_LIB.x + LIB_IDX + 3 * LIB.cw} y={y - 9} size={12} color={shade(REGION.index, 0.3)}>
                  {L("index", "index")}
                </Label>
                <LibBar x={DX_LIB.x} y={y} color={s.color} index={s.index} adapter={adapter} insert={insert} hl="dx-idxhl" />
                <Label x={DX_LIB.x + LIB_IDX + 3 * LIB.cw} y={y + 36} size={11.5} color={MUTED}>
                  {i === 0 ? L("idx_u", "TruSeq index 2") : L("idx_d", "TruSeq index 4")}
                </Label>
              </g>
            );
          })}
          {SMP.map((s, i) => (
            <g key={s.key} className="dx-minil">
              <Label x={848} y={DX_LIB.y[i]! + 50} size={11.5}>
                {L("every", "every molecule carries")}
              </Label>
              <Letters x={848 - (IDX_LEN / 2) * 11} y={DX_LIB.y[i]! + 68} s={s.index} pitch={11} size={13.5} />
            </g>
          ))}
        </g>
        {SMP.flatMap((s, i) =>
          DX_MINI.w.map((w, k) => (
            <g key={`${s.key}${k}`} transform={`translate(${DX_MINI.x + k * 9} ${DX_LIB.y[i]! - 14 + k * 18})`}>
              <g className="dx-mini">
                <MiniLib w={w} color={s.color} />
              </g>
            </g>
          )),
        )}

        {/* 2: pooled, on one flow cell */}
        <g className="dx-s2" opacity={0}>
          <Arrow x1={92} y1={95} x2={196} y2={150} />
          <Arrow x1={92} y1={245} x2={196} y2={190} />
          <g transform={`translate(${POOL.x} ${POOL.y}) scale(1.5)`}>
            <Tube x={0} y={0} fill="#cfd8ff" />
          </g>
          <Label x={POOL.x} y={236} size={12}>
            {L("pool1", "pool: all libraries")}
          </Label>
          <Label x={POOL.x} y={252} size={12}>
            {L("pool2", "in one tube")}
          </Label>
          <Arrow x1={264} y1={166} x2={390} y2={166} />
          <Label x={326} y={154} size={12}>
            {L("load", "load")}
          </Label>
          <Label x={FC.x + FC.w / 2} y={48} size={13}>
            {L("fc", "one flow cell: clusters from both samples, mixed")}
          </Label>
          <g className="dx-fc">
            <rect x={FC.x} y={FC.y} width={FC.w} height={FC.h} rx={14} fill="url(#mk-glass)" stroke="#9fd8ff" strokeWidth={1.6} />
            {CLUSTERS.map((c, i) => (
              <circle key={i} className="dx-cl" cx={c.x} cy={c.y} r={7.5} fill={SMP[c.s].color} stroke={INK} strokeWidth={1.2} opacity={0} />
            ))}
            <circle className="dx-pick" cx={PICK.x} cy={PICK.y} r={14} fill="none" stroke={AMBER} strokeWidth={2.6} opacity={0} />
          </g>
          <g className="dx-key" opacity={0}>
            {SMP.map((s, i) => (
              <g key={s.key}>
                <circle cx={430 + i * 262} cy={298} r={7.5} fill={s.color} stroke={INK} strokeWidth={1.2} />
                <Label x={444 + i * 262} y={302} anchor="start" size={12}>
                  {fill(L("cluster_of", "cluster from {sample}"), { sample: s.name })}
                </Label>
              </g>
            ))}
          </g>
        </g>

        {/* 3: one cluster — Read 1, Index read, Read 2 */}
        <g className="dx-s3" opacity={0}>
          <Label x={480} y={30} size={13}>
            {fill(L("one_cluster", "one cluster of the flow cell (here from sample {sample})"), { sample: SMP[0].name })}
          </Label>
          <Label x={S3.x + LIB_IDX + 3 * LIB.cw} y={S3.y - 9} size={12} color={shade(REGION.index, 0.3)}>
            {L("index", "index")}
          </Label>
          <LibBar x={S3.x} y={S3.y} color={SMP[0].color} index={SMP[0].index} adapter={adapter} insert={insert} />
        </g>
        <g className="dx-r dx-r1" opacity={0}>
          <Badge x={S3.x + LIB.aL - 12} y={116} n={1} />
          <Arrow x1={S3.x + LIB.aL + 2} y1={116} x2={S3.x + LIB.aL + 176} y2={116} color={TEXT} />
          <Label x={S3.x + LIB.aL - 22} y={138} anchor="start" size={12}>
            {L("r1", "Read 1: the insert, from one end")}
          </Label>
        </g>
        <g className="dx-r dx-ri" opacity={0}>
          <Badge x={S3.x + LIB_IDX - 12} y={116} n={2} />
          <Arrow x1={S3.x + LIB_IDX + 2} y1={116} x2={S3.x + LIB_IDX + IDX_LEN * LIB.cw - 2} y2={116} color={shade(REGION.index, 0.2)} />
          <Label x={S3.x + LIB_IDX - 22} y={138} anchor="start" size={12}>
            {L("ri", "Index reads: the index letters")}
          </Label>
        </g>
        <g className="dx-r dx-r2" opacity={0}>
          <Badge x={S3.x + LIB.aL + LIB.ins + 12} y={154} n={3} />
          <Arrow x1={S3.x + LIB.aL + LIB.ins - 2} y1={154} x2={S3.x + LIB.aL + LIB.ins - 176} y2={154} color={TEXT} />
          <Label x={S3.x + LIB.aL + LIB.ins + 22} y={176} anchor="end" size={12}>
            {L("r2", "Read 2: the insert, from the other end")}
          </Label>
        </g>
        <Label x={480} y={212} size={12.5} color={MUTED} className="dx-rec" opacity={0}>
          {L("records", "the sequencer records for this cluster, in this order:")}
        </Label>
        {reads.map((b, i) => (
          <g key={b.n} className={`dx-box dx-box${i}`} opacity={0}>
            <rect x={b.x} y={226} width={b.w} height={62} rx={10} fill="#0f1836" fillOpacity={0.9} stroke={i === 1 ? REGION.index : FRAME} strokeWidth={1.6} />
            <Badge x={b.x + 20} y={245} n={b.n} />
            <Label x={b.x + 36} y={249.5} anchor="start" size={12.5}>
              {b.name}
            </Label>
            <Letters x={b.x + 14} y={275} s={b.s} pitch={13} size={14} />
            {b.more && (
              <Label x={b.x + 14 + b.s.length * 13 + 10} y={275} size={14} color={MUTED}>
                …
              </Label>
            )}
            {i < 2 && <Arrow x1={b.x + b.w + 3} y1={257} x2={b.x + b.w + 27} y2={257} />}
          </g>
        ))}

        {/* 4: demultiplexing */}
        {SMP.map((s, i) => (
          <rect key={s.key} className="dx-bin" opacity={0} x={BIN.x} y={BIN.y[i]} width={BIN.w} height={BIN.h} rx={12} fill="#0f1836" fillOpacity={0.6} stroke={s.color} strokeWidth={1.8} strokeDasharray="6 4" />
        ))}
        <g className="dx-s4" opacity={0}>
          <Label x={105} y={28} size={12.5}>
            {L("mixed", "from the sequencer: mixed")}
          </Label>
          <Label x={STACK.x + 31} y={52} size={11} color={shade(REGION.index, 0.3)}>
            {L("col_index", "index")}
          </Label>
          <Label x={STACK.x + 93} y={52} size={11} color={MUTED}>
            {L("col_reads", "Read 1 + 2")}
          </Label>
          <g opacity={0.3}>
            {ROWS.map((r, i) => (
              <ReadRow key={i} x={r.x} y={r.y} sample={SMP[r.s]} />
            ))}
          </g>
          <Arrow x1={176} y1={147} x2={242} y2={147} />
          <Arrow x1={556} y1={125} x2={612} y2={100} />
          <Arrow x1={556} y1={185} x2={612} y2={222} />
          {SMP.map((s, i) => (
            <Label key={s.key} x={BIN.x + BIN.w / 2} y={BIN.y[i]! + 19} size={12.5} color={s.color}>
              {`${s.name} · ${cond[i]}`}
            </Label>
          ))}
        </g>
        {ROWS.map((r, i) => (
          <g key={i} className="dx-row" opacity={0}>
            <ReadRow x={r.x} y={r.y} sample={SMP[r.s]} chipClass="dx-chip" />
          </g>
        ))}
        <g className="dx-sorter" opacity={0}>
          <rect x={SORT.x} y={SORT.y} width={SORT.w} height={SORT.h} rx={12} fill="#0f1836" stroke={GOOD} strokeWidth={1.8} />
          <Label x={SORT.x + SORT.w / 2} y={SORT.y + 26} size={14}>
            {L("demux", "demultiplexing software")}
          </Label>
          <Label x={SORT.x + SORT.w / 2} y={SORT.y + 46} size={11.5} color={MUTED}>
            {L("demux_sub", "reads the index of every read pair")}
          </Label>
          {SMP.map((s, i) => {
            const y = SORT.rule[i]!;
            return (
              <g key={s.key}>
                <rect className={`dx-rule dx-rule${i}`} x={SORT.x + 12} y={y - 18} width={SORT.w - 24} height={32} rx={8} fill={s.color} opacity={0} />
                <Chip x={SORT.x + 24} y={y - 10} index={s.index} />
                <Arrow x1={SORT.x + 36 + 9 * IDX_LEN} y1={y - 2} x2={SORT.x + 56 + 9 * IDX_LEN} y2={y - 2} />
                <Label x={SORT.x + 64 + 9 * IDX_LEN} y={y + 2.5} anchor="start" size={12.5} color={s.color}>
                  {`${L("sample", "sample")} ${s.name}`}
                </Label>
              </g>
            );
          })}
        </g>

        {/* 5: one pair of FASTQ files per sample */}
        <g className="dx-files" opacity={0}>
          {SMP.map((s, i) =>
            [1, 2].map((m) => {
              const x = 690 + (m - 1) * 150;
              const y = BIN.y[i]! + 30;
              return (
                <g key={`${s.key}${m}`}>
                  <FileIcon x={x} y={y} name={`…_${m}.fastq.gz`} color={s.color} />
                  <Label x={x - 8} y={y + 30} anchor="end" size={11.5} color={MUTED}>
                    {m === 1 ? L("read1", "Read 1") : L("read2", "Read 2")}
                  </Label>
                </g>
              );
            }),
          )}
        </g>
        <Label x={480} y={330} size={13.5} color={AMBER} className="dx-note" opacity={0}>
          {L("note", "the index was only used for sorting: it is not part of the biological read")}
        </Label>
      </>
    );
  },
  build: (tl, q) => {
    // 1: every molecule of a library carries the sample's index
    gsap.set(q(".dx-fc"), { svgOrigin: `${PICK.x} ${PICK.y}`, smoothOrigin: false });
    tl.addLabel("s0");
    tl.from(q(".dx-tubes"), { opacity: 0, duration: 0.5 }, "s0");
    tl.from(q(".dx-lib"), { opacity: 0, x: -24, duration: 0.6, stagger: 0.5 }, "s0+=0.4");
    tl.to(q(".dx-idxhl"), { opacity: 1, duration: 0.3, yoyo: true, repeat: 3, stagger: 0.5 }, "s0+=1.0");
    tl.from(q(".dx-mini"), { opacity: 0, x: -30, duration: 0.4, stagger: 0.12 }, "s0+=2.0");
    tl.from(q(".dx-minil"), { opacity: 0, duration: 0.4, stagger: 0.2 }, "s0+=2.6");

    // 2: pooled and loaded on one flow cell
    tl.addLabel("s1");
    tl.to(q(".dx-s1"), { opacity: 0, duration: 0.4 }, "s1");
    tl.to(q(".dx-s2"), { opacity: 1, duration: 0.5 }, "s1+=0.3");
    q(".dx-mini").forEach((el, i) => {
      const s = i < 3 ? 0 : 1;
      const k = i % 3;
      const x0 = DX_MINI.x + k * 9;
      const y0 = DX_LIB.y[s]! - 14 + k * 18;
      const at = 0.7 + i * 0.12;
      tl.to(el, { x: POOL.x - 20 - x0, y: POOL.y + 40 + k * 8 - y0, scale: 0.4, duration: 0.9, ease: "power2.inOut" }, `s1+=${at.toFixed(2)}`);
      tl.to(el, { opacity: 0, duration: 0.2 }, `s1+=${(at + 0.8).toFixed(2)}`);
    });
    tl.fromTo(q(".dx-cl"), { scale: 0, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: 0.35, stagger: 0.035, ease: "back.out(2)" }, "s1+=2.3");
    tl.to(q(".dx-key"), { opacity: 1, duration: 0.4 }, "s1+=3.8");

    // 3: what the sequencer reads from one cluster
    tl.addLabel("s2");
    tl.to(q(".dx-pick"), { opacity: 1, duration: 0.25, repeat: 2, yoyo: true }, "s2");
    tl.to(q(".dx-fc"), { scale: 5, duration: 0.9, ease: "power2.in" }, "s2+=0.7");
    tl.to(q(".dx-s2, .dx-tubes"), { opacity: 0, duration: 0.6 }, "s2+=0.9");
    tl.to(q(".dx-s3"), { opacity: 1, duration: 0.5 }, "s2+=1.4");
    tl.to(q(".dx-rec"), { opacity: 1, duration: 0.4 }, "s2+=1.9");
    [".dx-r1", ".dx-ri", ".dx-r2"].forEach((sel, i) => {
      const at = 2.0 + i * 0.85;
      tl.to(q(sel), { opacity: 1, duration: 0.4 }, `s2+=${at.toFixed(2)}`);
      tl.to(q(`.dx-box${i}`), { opacity: 1, duration: 0.4 }, `s2+=${(at + 0.35).toFixed(2)}`);
    });

    // 4: demultiplexing — sort every read pair by its index
    tl.addLabel("s3");
    tl.to(q(".dx-s3, .dx-r, .dx-rec, .dx-box"), { opacity: 0, duration: 0.4 }, "s3");
    tl.to(q(".dx-s4, .dx-bin, .dx-row, .dx-sorter"), { opacity: 1, duration: 0.5 }, "s3+=0.3");
    q(".dx-row").forEach((el, i) => {
      const r = ROWS[i]!;
      const at = 1.0 + i * 0.34;
      tl.to(el, { x: SORT.x + 90 - r.x, y: SORT.rule[r.s]! - 10 - r.y, duration: 0.45, ease: "power1.in" }, `s3+=${at.toFixed(2)}`);
      tl.to(q(`.dx-rule${r.s}`), { opacity: 0.35, duration: 0.2, yoyo: true, repeat: 1 }, `s3+=${(at + 0.35).toFixed(2)}`);
      tl.to(el, { x: r.bx - r.x, y: r.by - r.y, duration: 0.5, ease: "power1.out" }, `s3+=${(at + 0.5).toFixed(2)}`);
    });

    // 5: a pair of FASTQ files per sample; the index is not kept as biological sequence
    tl.addLabel("s4");
    tl.to(q(".dx-chip"), { opacity: 0, duration: 0.5 }, "s4+=0.2");
    tl.to(q(".dx-row, .dx-bin"), { opacity: 0, duration: 0.5 }, "s4+=1.0");
    tl.to(q(".dx-files"), { opacity: 1, duration: 0.6 }, "s4+=1.3");
    tl.to(q(".dx-note"), { opacity: 1, duration: 0.5 }, "s4+=2.1");
  },
};
