/**
 * STAR guide (Alignment Starfield): how the suffix-array index is built and
 * used, how a spliced read is found, how annotated junctions enter the index
 * and how genome alignments are translated to transcripts.
 *
 * The toy examples and numbers are the instructor's (class deck, part
 * "STAR + Salmon"): the 14-letter genome TAGATTACAGATTC, and read 2 of toy
 * fragment 22 on a gene with exons E1 1,001–1,400, E2 2,001–2,200,
 * E3 3,001–3,500 and E4 4,001–4,900 (51M800N49M at 2,150 = 100M at T1 550).
 * Letters shown around the E2 | intron boundary are the toy genome's own.
 * Schematic and not to scale (skill `microscope-storyboard`).
 */
import type { ReactElement } from "react";
import { Arrow, BASE, Defs, FileIcon, INK, Label, REGION, Tag } from "./kit";
import type { SceneDef } from "./types";

const MONO = "ui-monospace, Menlo, Consolas, monospace";
const TEXT = "#e8ecff";
const MUTED = "#9aa6d6";
const OK = "#7bd389";
const BAD = "#ff8a8a";
const AMBER = "#ffd166";
const LINE = "#5a6780";
const FRAME = "#3a4a86";
/** Exon colours, the same in every STAR scene (always next to the exon's name). */
const EXON = { E1: "#c39bff", E2: REGION.insert, E3: "#6ec6ff", E4: "#ff9f43" } as const;

/** Letters at a fixed pitch, each centred on its own x and coloured by base. */
function Seq({ s, x, y, cw, size = 13, className, opacity, color }: { s: string; x: number; y: number; cw: number; size?: number; className?: string; opacity?: number; color?: string }): ReactElement {
  return (
    <text y={y} fontSize={size} fontFamily={MONO} fontWeight={700} textAnchor="middle" stroke={INK} strokeWidth={2.4} paintOrder="stroke" className={className} opacity={opacity}>
      {s.split("").map((b, i) => (
        <tspan key={i} x={x + i * cw} fill={color ?? BASE[b] ?? TEXT}>
          {b}
        </tspan>
      ))}
    </text>
  );
}

function Badge({ x, y, n }: { x: number; y: number; n: number }): ReactElement {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill={FRAME} stroke={TEXT} strokeWidth={1.2} />
      <text x={x} y={y + 4} fill={TEXT} fontSize={11} fontWeight={800} fontFamily="system-ui, sans-serif" textAnchor="middle">
        {n}
      </text>
    </g>
  );
}

/** A bar with a short text inside (a piece of a read). */
function Piece({ x, y, w, h = 16, color, text, className, opacity }: { x: number; y: number; w: number; h?: number; color: string; text?: string; className?: string; opacity?: number }): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={color} stroke={INK} strokeWidth={1.2} />
      {text && (
        <text x={x + w / 2} y={y + h / 2 + 3.8} fill={INK} fontSize={10.5} fontWeight={800} fontFamily="system-ui, sans-serif" textAnchor="middle">
          {text}
        </text>
      )}
    </g>
  );
}

// ------------------------------------------------------------------ 1 · suffix array

const TOY = "TAGATTACAGATTC";
const SUFFIX = TOY.split("").map((_, i) => ({ pos: i + 1, s: TOY.slice(i) }));
/** Rows in alphabetical order: positions 7, 2, 9, 4, 11, 14, 8, 3, 10, 6, 1, 13, 5, 12. */
const SORTED = [...SUFFIX].sort((a, b) => (a.s < b.s ? -1 : 1));
const ROW0 = 80;
const RH = 19.5;
const rowY = (k: number) => ROW0 + k * RH;

const SA = { gx: 140, gcw: 16, numX: 70, lx: 88, cw: 11, l2x: 560, n2x: 750 };
/** The genome strip starts large in the centre (step 1), then parks at the top. */
const SA_BIG = "translate(111 120) scale(1.8)";
const SA_TOP = "translate(0 0) scale(1)";

export const star_sa: SceneDef = {
  render: (L) => (
    <>
      <Defs />
      {/* the toy genome: large in the centre at first, then parked at the top */}
      <g className="gs" opacity={0} transform={SA_BIG}>
        <Label x={SA.gx - 16} y={16} anchor="end" size={11} color={MUTED}>
          {L("position", "position")}
        </Label>
        <Label x={SA.gx - 16} y={35} anchor="end" size={12.5}>
          {L("genome", "toy genome")}
        </Label>
        {TOY.split("").map((_, i) => (
          <Label key={i} x={SA.gx + i * SA.gcw} y={16} size={11} color={MUTED}>
            {i + 1}
          </Label>
        ))}
        <Seq s={TOY} x={SA.gx} y={35} cw={SA.gcw} size={15} />
      </g>

      {/* every position with the letters that follow it */}
      <g className="hd1" opacity={0}>
        <Label x={SA.numX} y={60} anchor="end" size={11.5} color={MUTED}>
          {L("position", "position")}
        </Label>
        <Label x={SA.lx - 6} y={60} anchor="start" size={11.5} color={MUTED}>
          {L("follow", "and the letters that follow it")}
        </Label>
      </g>
      {SUFFIX.map((r, i) => (
        <g key={r.pos} className="st" opacity={0}>
          <Label x={SA.numX} y={rowY(i)} anchor="end" size={13} color={MUTED}>
            {r.pos}
          </Label>
          <Seq s={r.s} x={SA.lx + i * SA.cw} y={rowY(i)} cw={SA.cw} size={14} />
        </g>
      ))}

      {/* sort */}
      <g className="sort" opacity={0}>
        <Label x={400} y={176} size={15}>
          {L("sort", "sort A → Z")}
        </Label>
        <Arrow x1={320} y1={192} x2={490} y2={192} color={TEXT} />
      </g>
      <g className="hd2" opacity={0}>
        <Label x={SA.l2x - 6} y={60} anchor="start" size={11.5} color={MUTED}>
          {L("sorted", "sorted A → Z")}
        </Label>
        <Label x={SA.n2x + 8} y={60} anchor="end" size={11.5} color={MUTED}>
          {L("position", "position")}
        </Label>
      </g>
      <rect className="sabox" opacity={0} x={SA.n2x - 26} y={rowY(0) - 15} width={34} height={13 * RH + 22} rx={5} fill={OK} fillOpacity={0.12} stroke={OK} strokeWidth={2} />
      {/* the same rows again: these copies travel to their sorted place */}
      {SUFFIX.map((r, i) => (
        <g key={r.pos}>
          <g className={`ml ml${i}`} opacity={0}>
            <Seq s={r.s} x={SA.lx + i * SA.cw} y={rowY(i)} cw={SA.cw} size={14} />
          </g>
          <g className={`mn mn${i}`} opacity={0}>
            <Label x={SA.numX} y={rowY(i)} anchor="end" size={13}>
              {r.pos}
            </Label>
          </g>
        </g>
      ))}

      {/* only the positions are kept */}
      <g className="keep" opacity={0}>
        <Label x={772} y={98} anchor="start" size={12.5} color={OK}>
          {L("keep1", "STAR keeps only")}
        </Label>
        <Label x={772} y={115} anchor="start" size={12.5} color={OK}>
          {L("keep2", "this column: file SA")}
        </Label>
        <Label x={772} y={146} anchor="start" size={12} color={MUTED}>
          {L("stay1", "the letters stay")}
        </Label>
        <Label x={772} y={162} anchor="start" size={12} color={MUTED}>
          {L("stay2", "in the genome")}
        </Label>
      </g>
      {/* the three files STAR writes for the index (F-IDX-002, F-IDX-005); SAindex is the prefix table that
          lets the search start inside a small block of SA (instructor, 2026-12-01: "Aren't we missing SAindex?") */}
      <g className="files" opacity={0}>
        <FileIcon x={776} y={180} name="Genome" color="#9fd8ff" />
        <FileIcon x={840} y={180} name="SA" color={OK} />
        <FileIcon x={904} y={180} name="SAindex" color={AMBER} />
        <Label x={772} y={268} anchor="start" size={11} color={MUTED}>
          {L("f_letters", "Genome: the letters")}
        </Label>
        <Label x={772} y={285} anchor="start" size={11} color={MUTED}>
          {L("f_positions", "SA: sorted positions")}
        </Label>
        <Label x={772} y={302} anchor="start" size={11} color={MUTED}>
          {L("f_shortcuts", "SAindex: shortcuts into SA")}
        </Label>
      </g>
      <g className="once" opacity={0}>
        <Label x={858} y={328} size={12.5}>
          {L("once1", "built once,")}
        </Label>
        <Label x={858} y={345} size={12.5}>
          {L("once2", "reused for every sample")}
        </Label>
      </g>
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".gs"), { opacity: 1, duration: 0.5 }, "s0");
    tl.addLabel("s1");
    tl.fromTo(q(".gs"), { attr: { transform: SA_BIG } }, { attr: { transform: SA_TOP }, duration: 0.8, ease: "power2.inOut" }, "s1");
    tl.to(q(".hd1"), { opacity: 1, duration: 0.3 }, "s1+=0.7");
    tl.to(q(".st"), { opacity: 1, duration: 0.25, stagger: 0.12 }, "s1+=0.9");
    tl.addLabel("s2");
    tl.to(q(".sort, .hd2"), { opacity: 1, duration: 0.4 }, "s2");
    tl.to(q(".mn, .ml"), { opacity: 1, duration: 0.15 }, "s2");
    tl.to(q(".st"), { opacity: 0.3, duration: 0.4 }, "s2+=0.15");
    SORTED.forEach((r, k) => {
      const i = r.pos - 1;
      const at = `s2+=${(0.5 + k * 0.16).toFixed(2)}`;
      tl.to(q(`.mn${i}`), { x: SA.n2x - SA.numX, y: (k - i) * RH, duration: 0.8, ease: "power2.inOut" }, at);
      tl.to(q(`.ml${i}`), { x: SA.l2x - (SA.lx + i * SA.cw), y: (k - i) * RH, duration: 0.8, ease: "power2.inOut" }, at);
    });
    tl.addLabel("s3");
    tl.to(q(".sabox"), { opacity: 1, duration: 0.4 }, "s3");
    tl.to(q(".ml"), { opacity: 0.3, duration: 0.6 }, "s3+=0.3");
    tl.to(q(".keep"), { opacity: 1, duration: 0.4 }, "s3+=0.6");
    tl.addLabel("s4");
    tl.to(q(".files"), { opacity: 1, duration: 0.5 }, "s4");
    tl.to(q(".once"), { opacity: 1, duration: 0.5 }, "s4+=0.6");
  },
};

// ------------------------------------------------------------------ 2 · halving lookup

const LK = { lx: 60, cw: 11, posX: 244, noteX: 362, dividerX: 724, tableX: 841 };
/** The read looked up: it fits one place only (instructor's notes part 4, 2026-12-01: "halve until found" with a
 *  unique read). */
const LOOKUP_READ = "GATTC";
/** Rows (0-based, sorted order) inspected by the halving search for GATTC. */
const MID1 = 6; // CAGATTC
const MID2 = 10; // TAGATTACAGATTC
const HIT = 8; // GATTC, position 10
const HIT_ABOVE = 7; // GATTACAGATTC, position 3: differs from the read at letter 5
const HIT_BELOW = 9; // TACAGATTC, position 6: differs at letter 1
/** The first letter (0-based) at which a row differs from the read. */
const firstDiff = (s: string) => [...LOOKUP_READ].findIndex((b, i) => s[i] !== b);

function RowBox({ k, color, className }: { k: number; color: string; className: string }): ReactElement {
  return <rect className={className} opacity={0} x={LK.lx - 12} y={rowY(k) - 14} width={LK.posX - LK.lx + 20} height={18} rx={4} fill={color} fillOpacity={0.14} stroke={color} strokeWidth={1.6} />;
}

/** Bracket over rows k0…k1 with a numbered badge and a marker at the middle row. */
function Bracket({ x, k0, k1, mid, n, className }: { x: number; k0: number; k1: number; mid: number; n: number; className: string }): ReactElement {
  const y0 = rowY(k0) - 13;
  const y1 = rowY(k1) + 5;
  const ym = rowY(mid) - 4;
  return (
    <g className={className} opacity={0}>
      <path d={`M${x - 6},${y0} H${x} V${y1} H${x - 6}`} fill="none" stroke={MUTED} strokeWidth={1.8} />
      <Badge x={x} y={y0 - 12} n={n} />
      <polygon points={`${x + 4},${ym} ${x + 13},${ym - 5} ${x + 13},${ym + 5}`} fill={AMBER} />
    </g>
  );
}

export const star_lookup: SceneDef = {
  render: (L) => {
    const table: Array<[string, string]> = [
      [L("t14", "14 (this toy)"), "4"],
      ["1,000", "10"],
      [L("t1m", "1 million"), "20"],
      [L("t1b", "1 billion"), "30"],
      [L("t3b", "3.1 billion (human)"), "32"],
    ];
    return (
      <>
        <Defs />
        <g className="chip" opacity={0}>
          <Label x={LK.lx - 6} y={31} anchor="start" size={13}>
            {L("read", "the read")}
          </Label>
          <rect x={130} y={13} width={86} height={25} rx={7} fill={OK} fillOpacity={0.14} stroke={OK} strokeWidth={1.8} />
          <Seq s={LOOKUP_READ} x={147} y={31} cw={13} size={15} />
          <Label x={LK.lx - 6} y={60} anchor="start" size={11.5} color={MUTED}>
            {L("rows", "sorted rows")}
          </Label>
          <Label x={LK.posX} y={60} anchor="end" size={11.5} color={MUTED}>
            {L("position", "position")}
          </Label>
        </g>
        <RowBox k={MID1} color={AMBER} className="mid1" />
        <RowBox k={MID2} color={AMBER} className="mid2" />
        <RowBox k={HIT} color={OK} className="hit1" />
        {/* the neighbours of the hit: each differs from the read at one letter (marked) */}
        {[HIT_ABOVE, HIT_BELOW].map((k) => {
          const i = firstDiff(SORTED[k]!.s);
          return (
            <g key={k} className="nb">
              <RowBox k={k} color={BAD} className="nbox" />
              <rect className="nbox" opacity={0} x={LK.lx + i * LK.cw - 6} y={rowY(k) + 3} width={12} height={3} rx={1.5} fill={BAD} />
            </g>
          );
        })}
        {SORTED.map((r, k) => (
          <g key={r.pos} className={`row r${k}`} opacity={0}>
            <Seq s={r.s} x={LK.lx} y={rowY(k)} cw={LK.cw} size={14} />
            <Label x={LK.posX} y={rowY(k)} anchor="end" size={13}>
              {r.pos}
            </Label>
          </g>
        ))}
        <Bracket className="br1" x={272} k0={0} k1={13} mid={MID1} n={1} />
        <Bracket className="br2" x={302} k0={7} k1={13} mid={MID2} n={2} />
        <Bracket className="br3" x={332} k0={7} k1={9} mid={HIT} n={3} />

        <g className="n1" opacity={0}>
          <Badge x={LK.noteX - 18} y={90} n={1} />
          <Label x={LK.noteX} y={94} anchor="start" size={13}>
            {`${L("mid", "middle row:")} ${SORTED[MID1]!.s}`}
          </Label>
          <Label x={LK.noteX} y={112} anchor="start" size={13} color={AMBER}>
            {L("later", "GATTC comes later → go down")}
          </Label>
          <Label x={LK.noteX} y={130} anchor="start" size={13} color={MUTED}>
            {L("left7", "7 rows left")}
          </Label>
        </g>
        <g className="n2" opacity={0}>
          <Badge x={LK.noteX - 18} y={162} n={2} />
          <Label x={LK.noteX} y={166} anchor="start" size={13}>
            {`${L("mid", "middle row:")} ${SORTED[MID2]!.s}`}
          </Label>
          <Label x={LK.noteX} y={184} anchor="start" size={13} color={AMBER}>
            {L("earlier", "GATTC comes earlier → go up")}
          </Label>
          <Label x={LK.noteX} y={202} anchor="start" size={13} color={MUTED}>
            {L("left3", "3 rows left")}
          </Label>
        </g>
        <g className="n3" opacity={0}>
          <Badge x={LK.noteX - 18} y={234} n={3} />
          <Label x={LK.noteX} y={238} anchor="start" size={13}>
            {`${L("mid", "middle row:")} ${SORTED[HIT]!.s}`}
          </Label>
          <Label x={LK.noteX} y={256} anchor="start" size={13} color={OK}>
            {L("found", "the same letters as the read: found, position 10")}
          </Label>
        </g>
        <g className="n4" opacity={0}>
          <Label x={LK.noteX} y={298} anchor="start" size={13} color={BAD}>
            {L("neighbours", "the rows above and below differ from GATTC")}
          </Label>
          <Label x={LK.noteX} y={316} anchor="start" size={13} color={OK}>
            {L("unique", "GATTC fits one place only: it maps uniquely")}
          </Label>
        </g>

        <g className="tbl" opacity={0}>
          <line x1={LK.dividerX} y1={20} x2={LK.dividerX} y2={338} stroke={FRAME} strokeWidth={1.4} strokeDasharray="4 4" />
          <Label x={LK.tableX} y={40} size={14.5}>
            {L("halves", "each step halves the list")}
          </Label>
          <Label x={874} y={72} anchor="end" size={11.5} color={MUTED}>
            {L("col_rows", "rows in the list")}
          </Label>
          <Label x={932} y={72} anchor="end" size={11.5} color={MUTED}>
            {L("col_steps", "steps")}
          </Label>
        </g>
        {table.map(([rows, steps], i) => {
          const last = i === table.length - 1;
          return (
            <g key={i} className="trow" opacity={0}>
              <Label x={874} y={100 + i * 27} anchor="end" size={last ? 13.5 : 13} color={last ? OK : TEXT} weight={last ? 800 : 600}>
                {rows}
              </Label>
              <Label x={932} y={100 + i * 27} anchor="end" size={last ? 16 : 13.5} color={last ? OK : TEXT} weight={800}>
                {steps}
              </Label>
            </g>
          );
        })}
        <g className="tfoot" opacity={0}>
          <Label x={LK.tableX} y={262} size={12} color={MUTED}>
            {L("doubles", "the list doubles → one more step")}
          </Label>
          <Label x={LK.tableX} y={300} size={13.5}>
            {L("sum1", "about 32 steps,")}
          </Label>
          <Label x={LK.tableX} y={319} size={13.5}>
            {L("sum2", "not 3.1 billion comparisons")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    const rows = (from: number, to: number) => q(Array.from({ length: to - from + 1 }, (_, i) => `.r${from + i}`).join(", "));
    tl.addLabel("s0");
    tl.to(q(".chip"), { opacity: 1, duration: 0.4 }, "s0");
    tl.to(q(".row"), { opacity: 1, duration: 0.25, stagger: 0.06 }, "s0+=0.3");
    tl.addLabel("s1");
    tl.to(q(".br1"), { opacity: 1, duration: 0.4 }, "s1");
    tl.to(q(".mid1"), { opacity: 1, duration: 0.3 }, "s1+=0.5");
    tl.to(q(".n1"), { opacity: 1, duration: 0.4 }, "s1+=0.8");
    tl.to(rows(0, 6), { opacity: 0.3, duration: 0.6 }, "s1+=1.8");
    tl.addLabel("s2");
    tl.to(q(".mid1"), { opacity: 0.35, duration: 0.3 }, "s2");
    tl.to(q(".br2"), { opacity: 1, duration: 0.4 }, "s2");
    tl.to(q(".mid2"), { opacity: 1, duration: 0.3 }, "s2+=0.5");
    tl.to(q(".n2"), { opacity: 1, duration: 0.4 }, "s2+=0.8");
    tl.to(rows(10, 13), { opacity: 0.3, duration: 0.6 }, "s2+=1.8");
    tl.addLabel("s3");
    tl.to(q(".mid2"), { opacity: 0.35, duration: 0.3 }, "s3");
    tl.to(q(".br3"), { opacity: 1, duration: 0.4 }, "s3");
    tl.to(q(".hit1"), { opacity: 1, duration: 0.3 }, "s3+=0.5");
    tl.to(q(".n3"), { opacity: 1, duration: 0.4 }, "s3+=0.8");
    tl.addLabel("s4");
    tl.to(q(".nbox"), { opacity: 1, duration: 0.4 }, "s4+=0.2");
    tl.to(q(".n4"), { opacity: 1, duration: 0.4 }, "s4+=0.6");
    tl.addLabel("s5");
    tl.to(q(".tbl"), { opacity: 1, duration: 0.4 }, "s5");
    tl.to(q(".trow"), { opacity: 1, duration: 0.3, stagger: 0.3 }, "s5+=0.4");
    tl.to(q(".tfoot"), { opacity: 1, duration: 0.5 }, "s5+=2.1");
  },
};


// ------------------------------------------------------------------ 3 · longest match, restart, stitch

/** 3 px per read letter; the exons are cut off and the intron is shortened (not to scale). */
const MM = { x0: 177, split: 330, x1: 477, ry: 48, rh: 18, gy: 262, gh: 30, e2x0: 80, e3x0: 620, e3x1: 900, sy: 224 };
/** Toy genome and read around the boundary: read letters 47–56, genome 2,196–2,205. */
const ZOOM_READ = "TATTTACCAG";
const ZOOM_GENOME = "TATTTGTCAT";
const ZX = 714;
const ZCW = 18;

export const star_mmp: SceneDef = {
  render: (L) => (
    <>
      <Defs />
      {/* genome */}
      <Label x={MM.e2x0 - 10} y={MM.gy + 20} anchor="end" size={12.5} color={MUTED}>
        {L("genome", "genome")}
      </Label>
      <line x1={MM.split} y1={MM.gy + 15} x2={MM.e3x0} y2={MM.gy + 15} stroke={LINE} strokeWidth={3} />
      <Label x={475} y={MM.gy + 19} size={12} color={MUTED}>
        {"//"}
      </Label>
      <rect x={MM.e2x0} y={MM.gy} width={MM.split - MM.e2x0} height={MM.gh} rx={3} fill={EXON.E2} fillOpacity={0.22} stroke={EXON.E2} strokeWidth={1.8} />
      <rect x={MM.e3x0} y={MM.gy} width={MM.e3x1 - MM.e3x0} height={MM.gh} rx={3} fill={EXON.E3} fillOpacity={0.22} stroke={EXON.E3} strokeWidth={1.8} />
      <Label x={MM.e2x0 + 10} y={MM.gy + 20} anchor="start" size={12.5}>
        {`… ${L("e2", "exon E2")}`}
      </Label>
      <Label x={MM.e3x1 - 10} y={MM.gy + 20} anchor="end" size={12.5}>
        {`${L("e3", "exon E3")} …`}
      </Label>
      <Label x={475} y={MM.gy + 48} size={12} color={MUTED}>
        {L("intron", "intron: 800 letters")}
      </Label>

      {/* read */}
      <Label x={MM.x0 - 12} y={MM.ry + 14} anchor="end" size={13}>
        {L("read", "read: 100 letters")}
      </Label>
      <rect x={MM.x0} y={MM.ry} width={MM.x1 - MM.x0} height={MM.rh} rx={3} fill="#c8d2e8" fillOpacity={0.3} stroke="#c8d2e8" strokeWidth={1.4} />

      {/* step 2: the first 51 letters */}
      <g className="g1" opacity={0}>
        <line x1={MM.x0} y1={MM.ry + MM.rh} x2={MM.x0} y2={MM.gy} stroke={MUTED} strokeWidth={1.2} strokeDasharray="3 4" />
        <line x1={MM.split} y1={MM.ry + MM.rh} x2={MM.split} y2={MM.gy} stroke={MUTED} strokeWidth={1.2} strokeDasharray="3 4" />
      </g>
      <rect className="p1r" opacity={0} x={MM.x0} y={MM.ry} width={MM.split - MM.x0} height={MM.rh} rx={3} fill={EXON.E2} stroke={INK} strokeWidth={1.2} />
      <text className="p1t" opacity={0} x={(MM.x0 + MM.split) / 2} y={MM.ry + 13} fill={INK} fontSize={11.5} fontWeight={800} fontFamily="system-ui, sans-serif" textAnchor="middle">
        {L("n51", "51 letters")}
      </text>
      <Piece className="q1" opacity={0} x={MM.x0} y={MM.sy} w={MM.split - MM.x0} h={MM.rh} color={EXON.E2} text={L("n51", "51 letters")} />
      <g className="n1" opacity={0}>
        <Label x={MM.x0 + 9} y={134} anchor="start" size={12.5} color={EXON.E2}>
          {L("longest1", "longest exact match")}
        </Label>
        <Label x={MM.x0 + 9} y={151} anchor="start" size={12.5} color={EXON.E2}>
          {L("longest2", "from the start")}
        </Label>
        <Label x={MM.x0} y={MM.gy + 48} size={12}>
          2,150
        </Label>
        <Label x={MM.split} y={MM.gy + 48} anchor="end" size={12}>
          2,200
        </Label>
      </g>

      {/* step 4: the other 49 letters */}
      <path className="conn" opacity={0} d={`M403.5,${MM.ry + MM.rh} C403.5,160 693.5,130 693.5,${MM.sy}`} fill="none" stroke={EXON.E3} strokeWidth={1.4} strokeDasharray="4 4" />
      <Piece className="p2" opacity={0} x={MM.split} y={MM.ry} w={MM.x1 - MM.split} h={MM.rh} color={EXON.E3} text={L("n49", "49 letters")} />
      <Piece className="q2" opacity={0} x={MM.e3x0} y={MM.sy} w={MM.x1 - MM.split} h={MM.rh} color={EXON.E3} text={L("n49", "49 letters")} />
      <g className="n3" opacity={0}>
        <Label x={778} y={231} anchor="start" size={12} color={EXON.E3}>
          {L("again1", "restart at letter 52:")}
        </Label>
        <Label x={778} y={247} anchor="start" size={12} color={EXON.E3}>
          {L("again2", "49 letters match")}
        </Label>
        <Label x={MM.e3x0} y={MM.gy + 48} anchor="start" size={12}>
          3,001
        </Label>
      </g>

      {/* step 3: letter 52 does not match after 2,200 */}
      <g className="mm" opacity={0}>
        <line x1={MM.split} y1={MM.ry - 14} x2={MM.split} y2={MM.ry + MM.rh + 8} stroke={BAD} strokeWidth={2.6} />
        <Label x={MM.split + 7} y={MM.ry - 7} anchor="start" size={12} color={BAD}>
          {`✗ ${L("l52", "letter 52")}`}
        </Label>
      </g>
      <g className="zoom" opacity={0}>
        <rect x={560} y={22} width={388} height={100} rx={8} fill={INK} fillOpacity={0.4} stroke={FRAME} strokeWidth={1.4} />
        <Label x={ZX - 18} y={67} anchor="end" size={11.5} color={MUTED}>
          {L("z_read", "read, letters 47–56")}
        </Label>
        <Label x={ZX - 18} y={95} anchor="end" size={11.5} color={MUTED}>
          {L("z_genome", "genome, 2,196–2,205")}
        </Label>
        <Seq s={ZOOM_READ} x={ZX} y={68} cw={ZCW} size={15} />
        <Seq s={ZOOM_GENOME} x={ZX} y={96} cw={ZCW} size={15} />
        {ZOOM_READ.split("").map((b, i) =>
          i > 5 ? null : (
            <text key={i} x={ZX + i * ZCW} y={82} fill={b === ZOOM_GENOME[i] ? OK : BAD} fontSize={12} fontWeight={800} fontFamily="system-ui, sans-serif" textAnchor="middle">
              {b === ZOOM_GENOME[i] ? "=" : "✗"}
            </text>
          ),
        )}
        <line x1={ZX + 4.5 * ZCW} y1={48} x2={ZX + 4.5 * ZCW} y2={103} stroke={BAD} strokeWidth={1.4} strokeDasharray="3 3" />
        <Label x={ZX + 5 * ZCW - 5} y={42} anchor="start" size={11.5} color={BAD}>
          {L("l52", "letter 52")}
        </Label>
        <Label x={ZX + 2 * ZCW} y={115} size={11.5} color={EXON.E2}>
          {L("z_e2", "end of exon E2")}
        </Label>
        <Label x={ZX + 7 * ZCW} y={115} size={11.5} color={MUTED}>
          {L("z_intron", "intron")}
        </Label>
      </g>

      {/* step 5: one alignment */}
      <g className="cigar" opacity={0}>
        <path d={`M${MM.split},${MM.sy + 9} Q475,172 ${MM.e3x0},${MM.sy + 9}`} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="5 4" />
        <Tag x={(MM.x0 + MM.split) / 2} y={MM.sy - 10} text="51M" color={EXON.E2} size={12.5} />
        <Tag x={475} y={193} text="800N" color={AMBER} size={12.5} />
        <Tag x={MM.e3x0 + (MM.x1 - MM.split) / 2} y={MM.sy - 10} text="49M" color={EXON.E3} size={12.5} />
        <Label x={475} y={106} size={13}>
          {L("one", "one alignment, written")}
        </Label>
        <text x={475} y={136} fill={AMBER} fontSize={24} fontWeight={800} fontFamily={MONO} textAnchor="middle" stroke={INK} strokeWidth={3.2} paintOrder="stroke">
          51M800N49M
        </text>
        <Label x={475} y={157} size={11.5} color={MUTED}>
          {L("mn", "M = aligned letters · N = skipped letters")}
        </Label>
        <Seq s="GT" x={MM.split + 11} y={MM.gy + 11} cw={11} size={13} />
        <Seq s="AG" x={MM.e3x0 - 22} y={MM.gy + 11} cw={11} size={13} />
        <Label x={475} y={MM.gy + 68} size={12} color={AMBER}>
          {L("gtag", "the skipped letters are the intron: it starts GT and ends AG")}
        </Label>
      </g>
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to({}, { duration: 0.4 }, "s0");
    tl.addLabel("s1");
    tl.to(q(".p1r"), { opacity: 1, duration: 0.15 }, "s1");
    tl.fromTo(q(".p1r"), { attr: { width: 0 } }, { attr: { width: MM.split - MM.x0 }, duration: 1.4, ease: "none" }, "s1");
    tl.to(q(".p1t"), { opacity: 1, duration: 0.3 }, "s1+=1.4");
    tl.to(q(".g1"), { opacity: 1, duration: 0.4 }, "s1+=1.5");
    tl.to(q(".q1"), { opacity: 1, duration: 0.3 }, "s1+=1.7");
    tl.from(q(".q1"), { y: MM.ry - MM.sy, duration: 0.9, ease: "power2.inOut" }, "s1+=1.7");
    tl.to(q(".n1"), { opacity: 1, duration: 0.4 }, "s1+=2.5");
    tl.addLabel("s2");
    tl.to(q(".mm"), { opacity: 1, duration: 0.3 }, "s2");
    tl.to(q(".zoom"), { opacity: 1, duration: 0.5 }, "s2+=0.5");
    tl.addLabel("s3");
    tl.to(q(".p2"), { opacity: 1, duration: 0.4 }, "s3");
    tl.to(q(".q2"), { opacity: 1, duration: 0.3 }, "s3+=0.6");
    tl.from(q(".q2"), { x: MM.split - MM.e3x0, y: MM.ry - MM.sy, duration: 1.1, ease: "power2.inOut" }, "s3+=0.6");
    tl.to(q(".conn"), { opacity: 0.8, duration: 0.4 }, "s3+=1.5");
    tl.to(q(".n3"), { opacity: 1, duration: 0.4 }, "s3+=1.7");
    tl.addLabel("s4");
    tl.to(q(".conn"), { opacity: 0, duration: 0.3 }, "s4");
    tl.to(q(".zoom"), { opacity: 0.45, duration: 0.3 }, "s4");
    tl.to(q(".cigar"), { opacity: 1, duration: 0.6 }, "s4+=0.3");
  },
};

// ------------------------------------------------------------------ 4 · annotated junctions in the index

const SJ = { gy: 62, gh: 26, e2x0: 110, e2x1: 290, e3x0: 470, e3x1: 700, jy: 206, jh: 28, jx: 350, half: 110, rx: 500, ry: 148, rh: 18, bw: 13 };
/** Last 3 letters of toy exon E2 (genome 2,198–2,200). */
const SJ_WORD = "TTT";
/** Where TTT also occurs; 278 is exon E2's own 3′ end, where the read's three letters come from (instructor's
 *  request, 2026-12-01). Marks in the intron hang from the intron line. */
const SJ_HITS = [128, 214, 278, 322, 440, 505, 612, 676];
const SJ_HEAD = SJ_WORD.length * SJ.bw; // width of the three letter boxes

export const star_sjdb: SceneDef = {
  render: (L) => (
    <>
      <Defs />
      {/* genome */}
      <Label x={SJ.e2x0 - 10} y={SJ.gy + 18} anchor="end" size={12.5} color={MUTED}>
        {L("genome", "genome")}
      </Label>
      <line x1={SJ.e2x1} y1={SJ.gy + 13} x2={SJ.e3x0} y2={SJ.gy + 13} stroke={LINE} strokeWidth={3} />
      <rect x={SJ.e2x0} y={SJ.gy} width={SJ.e2x1 - SJ.e2x0} height={SJ.gh} rx={3} fill={EXON.E2} fillOpacity={0.2} stroke={EXON.E2} strokeWidth={1.8} />
      <rect x={SJ.e3x0} y={SJ.gy} width={SJ.e3x1 - SJ.e3x0} height={SJ.gh} rx={3} fill={EXON.E3} fillOpacity={0.2} stroke={EXON.E3} strokeWidth={1.8} />
      <Label x={380} y={SJ.gy + 34} size={11.5} color={MUTED}>
        {L("intron", "intron")}
      </Label>

      {/* step 3: the two ends that are joined */}
      <g className="join" opacity={0}>
        <polygon points={`${SJ.e2x1 - SJ.half},${SJ.gy + SJ.gh} ${SJ.e2x1},${SJ.gy + SJ.gh} ${SJ.jx},${SJ.jy} ${SJ.jx - SJ.half},${SJ.jy}`} fill={EXON.E2} fillOpacity={0.12} />
        <polygon points={`${SJ.e3x0},${SJ.gy + SJ.gh} ${SJ.e3x0 + SJ.half},${SJ.gy + SJ.gh} ${SJ.jx + SJ.half},${SJ.jy} ${SJ.jx},${SJ.jy}`} fill={EXON.E3} fillOpacity={0.12} />
        <rect x={SJ.e2x1 - SJ.half} y={SJ.gy} width={SJ.half} height={SJ.gh} fill={EXON.E2} fillOpacity={0.45} />
        <rect x={SJ.e3x0} y={SJ.gy} width={SJ.half} height={SJ.gh} fill={EXON.E3} fillOpacity={0.45} />
        <rect x={SJ.jx - SJ.half} y={SJ.jy} width={SJ.half} height={SJ.jh} fill={EXON.E2} fillOpacity={0.3} stroke={EXON.E2} strokeWidth={1.8} />
        <rect x={SJ.jx} y={SJ.jy} width={SJ.half} height={SJ.jh} fill={EXON.E3} fillOpacity={0.3} stroke={EXON.E3} strokeWidth={1.8} />
        <Label x={SJ.jx - SJ.half / 2} y={SJ.jy + 18} size={11}>
          {L("last100", "last 100 of E2")}
        </Label>
        <Label x={SJ.jx + SJ.half / 2} y={SJ.jy + 18} size={11}>
          {L("first100", "first 100 of E3")}
        </Label>
        <Label x={SJ.jx - SJ.half - 10} y={SJ.jy + 12} anchor="end" size={12.5}>
          {L("added1", "added to")}
        </Label>
        <Label x={SJ.jx - SJ.half - 10} y={SJ.jy + 28} anchor="end" size={12.5}>
          {L("added2", "the index")}
        </Label>
      </g>
      <Label x={145} y={SJ.gy + 18} size={12.5}>
        {L("e2", "exon E2")}
      </Label>
      <Label x={640} y={SJ.gy + 18} size={12.5}>
        {L("e3", "exon E3")}
      </Label>

      {/* step 1: three letters match everywhere */}
      <g className="hits" opacity={0}>
        {SJ_HITS.map((x) => (
          <g key={x}>
            <line x1={x} y1={x > SJ.e2x1 && x < SJ.e3x0 ? SJ.gy + 14.5 : SJ.gy + SJ.gh + 2} x2={x} y2={SJ.gy + SJ.gh + 9} stroke={BASE.T} strokeWidth={1.6} />
            <text x={x} y={SJ.gy + SJ.gh + 22} fill={BASE.T} fontSize={11.5} fontWeight={700} fontFamily={MONO} textAnchor="middle" stroke={INK} strokeWidth={2.4} paintOrder="stroke">
              {SJ_WORD}
            </text>
          </g>
        ))}
        <Label x={SJ.e2x0} y={132} anchor="start" size={12.5} color={BAD}>
          {`${SJ_WORD}: ${L("many", "millions of matches in a real genome")}`}
        </Label>
      </g>

      {/* the read: 3 letters of E2, then 97 of E3 */}
      <g className="rd" opacity={0}>
        {SJ_WORD.split("").map((b, i) => (
          <g key={i}>
            <rect x={SJ.rx + i * SJ.bw} y={SJ.ry} width={SJ.bw - 1} height={SJ.rh} rx={2} fill={INK} stroke={EXON.E2} strokeWidth={1.4} />
            <text x={SJ.rx + i * SJ.bw + (SJ.bw - 1) / 2} y={SJ.ry + 13.5} fill={BASE[b]} fontSize={12} fontWeight={800} fontFamily={MONO} textAnchor="middle">
              {b}
            </text>
          </g>
        ))}
        <Piece x={SJ.rx + SJ_HEAD} y={SJ.ry} w={107} h={SJ.rh} color={EXON.E3} text={L("n97", "97 letters")} />
      </g>
      <g className="rdl" opacity={0}>
        <Label x={SJ.rx + SJ_HEAD + 117} y={SJ.ry + 6} anchor="start" size={12.5}>
          {L("read1", "read: 3 letters of E2,")}
        </Label>
        <Label x={SJ.rx + SJ_HEAD + 117} y={SJ.ry + 22} anchor="start" size={12.5}>
          {L("read2", "then 97 letters of E3")}
        </Label>
      </g>

      {/* step 2: the annotation knows the junction */}
      <g className="gtf" opacity={0}>
        <FileIcon x={40} y={140} name={L("gtf", "annotation (GTF)")} color={AMBER} />
        <path d={`M${SJ.e2x1},${SJ.gy} Q380,10 ${SJ.e3x0},${SJ.gy}`} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="5 4" />
        <Label x={380} y={25} size={12.5} color={AMBER}>
          {L("known", "known junction: E2 → E3")}
        </Label>
      </g>

      {/* step 4: found in one piece */}
      <g className="found" opacity={0}>
        <Label x={SJ.jx - SJ_HEAD - 8} y={SJ.jy + SJ.jh + 28} anchor="end" size={12.5}>
          {L("theread", "the read")}
        </Label>
        <Label x={SJ.jx + SJ.half + 10} y={SJ.jy + SJ.jh + 28} anchor="start" size={13} color={OK}>
          {`✓ ${L("onepiece", "found in one piece")}`}
        </Label>
        <Tag x={SJ.jx} y={306} text={`${L("back", "on the genome: position")} 2,198 · 3M800N97M`} color={OK} size={12} />
      </g>

      {/* step 5: every annotated junction */}
      <g className="list" opacity={0}>
        <Label x={836} y={150} size={13}>
          {L("list1", "annotated junctions")}
        </Label>
        <Label x={836} y={167} size={13}>
          {L("list2", "in this toy index: 4")}
        </Label>
        {["E1 → E2", "E1 → E3", "E2 → E3", "E3 → E4"].map((j, i) => (
          <Label key={j} x={836} y={196 + i * 21} size={13} color={i === 2 ? OK : MUTED} weight={i === 2 ? 800 : 600}>
            {j}
          </Label>
        ))}
        <Label x={480} y={340} size={12} color={AMBER}>
          {L("new5", "at a junction not in the annotation, each piece of the read needs at least 5 letters")}
        </Label>
      </g>
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".rd, .rdl"), { opacity: 1, duration: 0.4 }, "s0");
    tl.to(q(".hits"), { opacity: 1, duration: 0.6 }, "s0+=0.8");
    tl.addLabel("s1");
    tl.to(q(".hits"), { opacity: 0, duration: 0.4 }, "s1");
    tl.to(q(".gtf"), { opacity: 1, duration: 0.6 }, "s1+=0.4");
    tl.addLabel("s2");
    tl.to(q(".join"), { opacity: 1, duration: 0.8 }, "s2");
    tl.addLabel("s3");
    tl.to(q(".rdl"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".rd"), { x: SJ.jx - (SJ.rx + SJ_HEAD), y: SJ.jy + SJ.jh + 14 - SJ.ry, duration: 1.2, ease: "power2.inOut" }, "s3+=0.2");
    tl.to(q(".found"), { opacity: 1, duration: 0.5 }, "s3+=1.5");
    tl.addLabel("s4");
    tl.to(q(".list"), { opacity: 1, duration: 0.6 }, "s4");
  },
};

// ------------------------------------------------------------------ 5 · genome positions to transcript positions

/**
 * The toy gene (deck, toy-run/data/genes.gtf); T1 = E1 + E2 + E3 + E4 = 2,000 letters.
 * Exons are drawn at 0.31 px per letter; every intron is shortened to 60 px (marked //).
 */
const GENE = [
  { name: "E1", g0: 1001, g1: 1400, color: EXON.E1 },
  { name: "E2", g0: 2001, g1: 2200, color: EXON.E2 },
  { name: "E3", g0: 3001, g1: 3500, color: EXON.E3 },
  { name: "E4", g0: 4001, g1: 4900, color: EXON.E4 },
] as const;
const TR = { x0: 80, w: 800, gy: 56, gh: 24, ty: 176, ry: 36, rh: 12, try: 156, gap: 60 };
const G_SCALE = (TR.w - 3 * TR.gap) / 2000;
const exLen = (k: number) => GENE[k]!.g1 - GENE[k]!.g0 + 1;
/** Letters of T1 before exon k. */
const before = (k: number) => GENE.slice(0, k).reduce((n, e) => n + e.g1 - e.g0 + 1, 0);
/** x of the left edge of exon k on the genome row. */
const exonX = (k: number) => TR.x0 + before(k) * G_SCALE + k * TR.gap;
/** x of a genome position that lies inside exon k (left edge of that letter). */
const gx = (k: number, pos: number) => exonX(k) + (pos - GENE[k]!.g0) * G_SCALE;
/** x of a 1-based T1 position (left edge of that letter). */
const tx = (pos: number) => TR.x0 + ((pos - 1) * TR.w) / 2000;
const FILES: Array<{ x: number; name: string; key: string; fallback: string; color: string }> = [
  { x: 130, name: "Aligned.out.bam", key: "f_genome", fallback: "alignments on the genome", color: "#9fd8ff" },
  { x: 350, name: "Aligned.toTranscriptome.out.bam", key: "f_tx", fallback: "alignments on transcripts → Salmon", color: "#5ad1c8" },
  { x: 580, name: "Log.final.out", key: "f_log", fallback: "summary of the run", color: MUTED },
  { x: 770, name: "SJ.out.tab", key: "f_sj", fallback: "junctions found", color: AMBER },
];
/** The read on the genome (2,150–2,200 in E2 and 3,001–3,049 in E3) and on T1 (550–649). */
const RD = { a0: gx(1, 2150), a1: gx(1, 2201), b0: gx(2, 3001), b1: gx(2, 3050), t0: tx(550), tm: tx(601), t1: tx(650) };
/** A read lying in the intron between E3 and E4 (drawn in the middle of the shortened intron). */
const INTRON_READ_X = exonX(3) - TR.gap / 2 - 15;

export const star_translate: SceneDef = {
  render: (L) => (
    <>
      <Defs />
      {/* genome with exons */}
      <Label x={TR.x0 - 10} y={TR.gy + 16} anchor="end" size={12.5} color={MUTED}>
        {L("genome", "genome")}
      </Label>
      <line x1={TR.x0 - 6} y1={TR.gy + TR.gh / 2} x2={TR.x0 + TR.w + 20} y2={TR.gy + TR.gh / 2} stroke={LINE} strokeWidth={3} />
      <g className="bands" opacity={0}>
        {GENE.map((e, k) => (
          <polygon key={e.name} points={`${exonX(k)},${TR.gy + TR.gh} ${exonX(k) + exLen(k) * G_SCALE},${TR.gy + TR.gh} ${tx(before(k) + exLen(k) + 1)},${TR.ty} ${tx(before(k) + 1)},${TR.ty}`} fill={e.color} fillOpacity={0.14} />
        ))}
      </g>
      {GENE.map((e, k) => (
        <g key={e.name}>
          <rect x={exonX(k)} y={TR.gy} width={exLen(k) * G_SCALE} height={TR.gh} rx={3} fill={INK} />
          <rect x={exonX(k)} y={TR.gy} width={exLen(k) * G_SCALE} height={TR.gh} rx={3} fill={e.color} fillOpacity={0.3} stroke={e.color} strokeWidth={1.8} />
          <Label x={exonX(k) + (exLen(k) * G_SCALE) / 2} y={TR.gy + 16.5} size={12.5}>
            {e.name}
          </Label>
          {k > 0 && (
            <Label x={exonX(k) - TR.gap / 2} y={TR.gy + 16} size={11} color={MUTED}>
              {"//"}
            </Label>
          )}
        </g>
      ))}

      {/* the read as STAR aligned it */}
      <g className="gread" opacity={0}>
        <path d={`M${RD.a1},${TR.ry + 6} Q${(RD.a1 + RD.b0) / 2},${TR.ry - 18} ${RD.b0},${TR.ry + 6}`} fill="none" stroke={AMBER} strokeWidth={1.8} strokeDasharray="4 3" />
        <rect x={RD.a0} y={TR.ry} width={RD.a1 - RD.a0} height={TR.rh} rx={2} fill={TEXT} stroke={INK} strokeWidth={1} />
        <rect x={RD.b0} y={TR.ry} width={RD.b1 - RD.b0} height={TR.rh} rx={2} fill={TEXT} stroke={INK} strokeWidth={1} />
        <Label x={RD.a0 - 8} y={TR.ry + 11} anchor="end" size={12.5}>
          {`${L("read", "read")}: 2,150 · 51M800N49M`}
        </Label>
      </g>

      {/* transcript T1 */}
      <g className="t1" opacity={0}>
        {GENE.map((e, k) => {
          const a = tx(before(k) + 1);
          const b = tx(before(k) + exLen(k) + 1);
          return (
            <g key={e.name}>
              <rect x={a} y={TR.ty} width={b - a} height={TR.gh} fill={e.color} fillOpacity={0.3} stroke={e.color} strokeWidth={1.8} />
              <Label x={(a + b) / 2} y={TR.ty + 16.5} size={12.5}>
                {e.name}
              </Label>
            </g>
          );
        })}
        <Label x={TR.x0} y={TR.ty + 44} anchor="start" size={12.5}>
          {L("t1", "transcript T1: its exons joined end to end, 2,000 letters")}
        </Label>
      </g>

      {/* the read translated to T1: the two pieces travel down and meet */}
      <rect className="ta" opacity={0} x={RD.t0} y={TR.try} width={RD.tm - RD.t0 + 0.5} height={TR.rh} fill={TEXT} />
      <rect className="tb" opacity={0} x={RD.tm} y={TR.try} width={RD.t1 - RD.tm} height={TR.rh} fill={TEXT} />
      <g className="tlab" opacity={0}>
        <Label x={RD.tm} y={TR.try - 8} size={12.5}>
          {`${L("t1pos", "T1 position")} 550 · 100M`}
        </Label>
        <line x1={exonX(1)} y1={TR.gy + TR.gh} x2={exonX(1)} y2={TR.gy + TR.gh + 7} stroke={TEXT} strokeWidth={1.4} />
        <Label x={exonX(1) - 3} y={TR.gy + TR.gh + 18} anchor="end" size={11.5}>
          2,001
        </Label>
        <text x={TR.x0 + TR.w} y={TR.ty + 44} fill={AMBER} fontSize={14} fontWeight={800} fontFamily={MONO} textAnchor="end" stroke={INK} strokeWidth={3} paintOrder="stroke">
          2,150 − 2,001 + 400 + 1 = 550
        </text>
        <Label x={TR.x0 + TR.w} y={TR.ty + 62} anchor="end" size={11.5} color={MUTED}>
          {L("formula", "genome position − start of E2 + length of E1 + 1")}
        </Label>
      </g>

      {/* records: one per transcript that fits; none for an intronic read */}
      <g className="rec" opacity={0}>
        <Label x={RD.t1 + 8} y={TR.try + 11} anchor="start" size={12.5} color={OK}>
          {`✓ ${L("rec1", "1 record, on T1")}`}
        </Label>
        <rect x={INTRON_READ_X} y={TR.ry} width={30} height={TR.rh} rx={2} fill="#8f98b3" stroke={INK} strokeWidth={1} />
        <Label x={INTRON_READ_X + 38} y={TR.ry + 11} anchor="start" size={12.5} color={BAD}>
          {`✗ ${L("rec0", "read in an intron: no record")}`}
        </Label>
      </g>

      {/* output files */}
      {FILES.map((f) => (
        <g key={f.name} className="file" opacity={0}>
          <FileIcon x={f.x} y={254} name={f.name} color={f.color} />
          <Label x={f.x + 20} y={337} size={11} color={MUTED}>
            {L(f.key, f.fallback)}
          </Label>
        </g>
      ))}
    </>
  ),
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.to(q(".gread"), { opacity: 1, duration: 0.6 }, "s0+=0.2");
    tl.addLabel("s1");
    tl.to(q(".bands"), { opacity: 1, duration: 0.6 }, "s1");
    tl.to(q(".t1"), { opacity: 1, duration: 0.6 }, "s1+=0.4");
    tl.addLabel("s2");
    tl.to(q(".ta, .tb"), { opacity: 1, duration: 0.2 }, "s2");
    tl.fromTo(q(".ta"), { attr: { x: RD.a0, y: TR.ry, width: RD.a1 - RD.a0 } }, { attr: { x: RD.t0, y: TR.try, width: RD.tm - RD.t0 + 0.5 }, duration: 1.3, ease: "power2.inOut" }, "s2");
    tl.fromTo(q(".tb"), { attr: { x: RD.b0, y: TR.ry, width: RD.b1 - RD.b0 } }, { attr: { x: RD.tm, y: TR.try, width: RD.t1 - RD.tm }, duration: 1.3, ease: "power2.inOut" }, "s2");
    tl.to(q(".tlab"), { opacity: 1, duration: 0.5 }, "s2+=1.4");
    tl.addLabel("s3");
    tl.to(q(".rec"), { opacity: 1, duration: 0.6 }, "s3");
    tl.addLabel("s4");
    tl.to(q(".file"), { opacity: 1, duration: 0.4, stagger: 0.35 }, "s4");
  },
};
