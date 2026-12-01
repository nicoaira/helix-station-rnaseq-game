/**
 * Index basics and Salmon guide (skill `microscope-storyboard`):
 *  - why_index: scanning the genome read by read, for millions of reads, is hopeless (F-IDX-001; in the STAR guide
 *    only since the instructor's notes part 4). It ends on the problem: the guide's next scenes, star_sa and
 *    star_lookup, show how the index is built and used (instructor's request, 2026-12-01);
 *  - salmon_words: Salmon's index as a dictionary of k-letter words (F-IDX-006);
 *  - salmon_build: how the index is built: words, different words, stretches (unitigs), the position table, and
 *    the space saved (F-IDX-006/009); the toy's stretches are recomputed from the class's toy-run transcripts;
 *  - salmon_lookup: one word of a read, looked up by hashing, gives every place through the position table, and
 *    the next words are checked along the same stretch (F-IDX-010);
 *  - salmon_score: exact words (seeds) find candidates, the alignment score decides; each read of a pair is tested
 *    on its own (F-IDX-010, F-IDX-007). These three follow the lecture's slides 32–38, redrawn;
 *  - salmon_strand: finding the library type with `--libType A --skipQuant` (F-TOOL-005, F-NF-004);
 *  - salmon_em: sharing fragments that fit several transcripts (F-QUANT-001/005; a going-deeper guide since the
 *    instructor's notes part 4, 2026-12-01);
 *  - salmon_isoforms: the main guide's picture of the job, without the how: one gene's fragments, sorted by the
 *    transcripts they fit, become one estimate per transcript, then one number for the gene (F-QUANT-001/006/007).
 * The toy gene (T1, T2, T3; exons E1–E4), its letters and every toy number are
 * those of the instructor's Salmon class, so game and class agree. The EM
 * numbers are computed here from the toy's four buckets; the strand counts are
 * the real ones of the practice sample and live in the YAML labels.
 */
import type { ReactElement, ReactNode } from "react";
import { Arrow, BASE, Defs, FileIcon, INK, Label, REGION, shade, Tag, textSize } from "./kit";
import type { SceneDef } from "./types";

const MONO = "ui-monospace, Menlo, Consolas, monospace";
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MUTED = "#9aa6d6";
const TEXT = "#e8ecff";
const GOOD = "#7bd389";
const BAD = "#ff9f9f";
const LINE = "#3a4a86";
/** The three transcripts of the toy gene keep one colour each (always next to their name). */
const TX = ["#6ec6ff", "#ff9f43", "#5fd38d"] as const;
const TXN = ["T1", "T2", "T3"] as const;

const fmt = (n: number) => n.toLocaleString("en");
/** Fill `{name}` placeholders of a label. */
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
/** Whole number written in a label ("93,793" or "93.793"). */
const num = (s: string) => Number(s.replace(/\D/g, ""));

function Box({ x, y, w, h, stroke = LINE, fillColor = "#0f1836", rx = 10, className, opacity, dash }: {
  x: number;
  y: number;
  w: number;
  h: number;
  stroke?: string;
  fillColor?: string;
  rx?: number;
  className?: string;
  opacity?: number;
  dash?: string;
}): ReactElement {
  return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fillColor} fillOpacity={0.88} stroke={stroke} strokeWidth={1.6} strokeDasharray={dash} className={className} opacity={opacity} />;
}

/** Letters in boxes, one cell per letter; `border` colours a cell (match / mismatch). */
function Cells({ x, y, s, w = 16, h = 22, size = 13, className, opacity, border }: {
  x: number;
  y: number;
  s: string;
  w?: number;
  h?: number;
  size?: number;
  className?: string;
  opacity?: number;
  border?: (i: number) => string | undefined;
}): ReactElement {
  return (
    <g className={className} opacity={opacity}>
      {s.split("").map((b, i) => {
        const c = border?.(i);
        return (
          <g key={i}>
            <rect x={x + i * w + 0.75} y={y} width={w - 1.5} height={h} rx={3} fill="#0d1530" stroke={c ?? "#3d4f8f"} strokeWidth={c ? 2 : 1} />
            <text x={x + i * w + w / 2} y={y + h / 2 + size * 0.36} fill={BASE[b] ?? TEXT} fontSize={size} fontWeight={800} fontFamily={MONO} textAnchor="middle">
              {b}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Monospace letters at a fixed pitch (base colours, or one colour). */
function Mono({ x, y, s, pitch, size = 14, color, className, opacity }: { x: number; y: number; s: string; pitch: number; size?: number; color?: string; className?: string; opacity?: number }): ReactElement {
  return (
    <text y={y} fontSize={size} fontWeight={800} fontFamily={MONO} textAnchor="middle" className={className} opacity={opacity}>
      {s.split("").map((b, i) => (
        <tspan key={i} x={x + i * pitch + pitch / 2} fill={color ?? BASE[b] ?? TEXT}>
          {b}
        </tspan>
      ))}
    </text>
  );
}

// ------------------------------------------------------------------ why_index

/** A made-up piece of genome text; the read is letters 21–30 of it. */
const PIECE = "ACGTTGCACTGGATCCAAGTCTGATTACAGGCTCAA";
const READ_AT = 20;
const READ = PIECE.slice(READ_AT, READ_AT + 10);
const CW = 16;
const SX = 40;
const SY = 78;
const RY = 112;
const matchAt = (k: number, i: number) => PIECE[k + i] === READ[i];
const matches = (k: number) => READ.split("").filter((_, i) => matchAt(k, i)).length;
/** Made-up reads that stand for one sample's 30 million (instructor's notes part 4, 2026-12-01: show the problem with
 *  many reads); the first is the read of the scene. Each one's scan mark ends somewhere along the genome. Two rows,
 *  a row of dots for the many reads not drawn (instructor's request, 2026-12-01), then two more rows. */
const MANY_GAP_Y = 226;
const MANY = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const reads = Array.from({ length: 24 }, (_, n) => (n === 0 ? READ : Array.from({ length: 10 }, () => "ACGT"[Math.floor(rnd() * 4)]).join("")));
  return reads.map((s, n) => {
    const row = Math.floor(n / 6);
    return { s, x: 40 + (n % 6) * 150, y: 160 + row * 26 + (row >= 2 ? 28 : 0), mark: 44 + rnd() * 868 };
  });
})();

export const why_index: SceneDef = {
  render: (L) => {
    const genome = L("genome", "the human genome: about 3,100,000,000 letters");
    return (
      <>
        <Defs />
        {/* the whole genome and a magnified piece of it */}
        <g className="gn">
          <Label x={480} y={20} size={13}>
            {genome}
          </Label>
          <rect x={40} y={30} width={880} height={20} rx={5} fill="#24346a" stroke="#9fb4ff" strokeWidth={1.6} />
        </g>
        <g className="zoom">
          <polygon points={`40,51 45,51 ${SX + PIECE.length * CW},${SY - 1} ${SX},${SY - 1}`} fill="#9fb4ff" fillOpacity={0.1} stroke="#9fb4ff" strokeOpacity={0.45} strokeWidth={1} />
          <rect x={38.5} y={27.5} width={7} height={25} rx={2} fill="none" stroke="#ffd84d" strokeWidth={1.6} />
          <Cells x={SX} y={SY} s={PIECE} w={CW} />
          <Label x={SX + PIECE.length * CW + 14} y={SY + 15} size={13} color={MUTED}>
            …
          </Label>
          <Label x={648} y={SY + 15} anchor="start" size={11.5} color={MUTED}>
            {L("zoom", "36 letters, magnified")}
          </Label>
        </g>
        <g className="rd0">
          <Cells x={SX} y={RY} s={READ} w={CW} />
          <Label x={SX + READ.length * CW + 12} y={RY + 16} anchor="start" size={12.5}>
            {L("read", "one read")}
          </Label>
        </g>
        <Label x={480} y={236} size={16} className="ask" opacity={0}>
          {L("ask", "Where in the genome does this read come from?")}
        </Label>

        {/* sliding: try 1, try 2, try 3 … */}
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <Cells x={SX + k * CW} y={RY} s={READ} w={CW} className={`tryc tryc${k}`} opacity={0} border={(i) => (matchAt(k, i) ? GOOD : "#ff6b6b")} />
            <Label x={SX} y={154} anchor="start" size={12.5} className={`tryv tryv${k}`} opacity={0}>
              {fill(L("try_fail", "try {n}: {m} of 10 letters match, so not here"), { n: k + 1, m: matches(k) })}
            </Label>
          </g>
        ))}
        {/* then on, one letter at a time, to the read's own letters (instructor's request, 2026-12-01) */}
        <g className="glide" opacity={0}>
          <Cells x={SX + 2 * CW} y={RY} s={READ} w={CW} className="glidec" />
          <Label x={SX} y={154} anchor="start" size={12.5}>
            {fill(L("try_more", "tries {a} to {b}: no 10-letter match"), { a: 4, b: READ_AT })}
          </Label>
        </g>
        <g className="hit" opacity={0}>
          <Cells x={SX + READ_AT * CW} y={RY} s={READ} w={CW} border={() => GOOD} />
          <Label x={SX} y={154} anchor="start" size={12.5} color={GOOD}>
            {fill(L("try_hit", "try {n}: 10 of 10 letters match"), { n: READ_AT + 1 })}
          </Label>
        </g>
        <rect className="scan" opacity={0} x={39} y={26} width={5} height={28} rx={2} fill="#ffd84d" />
        <Label className="scan-l" opacity={0} x={920} y={68} anchor="end" size={12}>
          {L("upto", "… one letter further each time, up to try 3,100,000,000")}
        </Label>

        {/* many reads, each sliding along the whole genome */}
        <g className="many" opacity={0}>
          {MANY.map((r, n) => (
            <g key={n}>
              <rect className={`mscan mscan${n}`} x={39} y={26} width={4} height={28} rx={2} fill="#ffd84d" opacity={0.85} />
              <Cells x={r.x} y={r.y} s={r.s} w={13} h={20} className="mread" />
            </g>
          ))}
          {Array.from({ length: 6 }, (_, c) => (
            <Label key={c} x={40 + c * 150 + 65} y={MANY_GAP_Y + 4} size={24} color={MUTED} className="mread">
              …
            </Label>
          ))}
          <Label x={480} y={314} size={14}>
            {L("many1", "one sample: about 30 million reads")}
          </Label>
          <Label x={480} y={336} size={14} color={BAD}>
            {L("many2", "every one of them slides along the whole genome")}
          </Label>
        </g>

        {/* the arithmetic */}
        <g className="m" opacity={0}>
          <Box x={60} y={186} w={240} h={60} />
          <Label x={180} y={210} size={12.5} color={MUTED}>
            {L("m_read", "one read:")}
          </Label>
          <Label x={180} y={232} size={15}>
            {L("m_tries", "3.1 billion tries")}
          </Label>
        </g>
        <Label x={325} y={224} size={22} className="m" opacity={0}>
          ×
        </Label>
        <g className="m" opacity={0}>
          <Box x={350} y={186} w={240} h={60} />
          <Label x={470} y={210} size={12.5} color={MUTED}>
            {L("m_sample", "one sample:")}
          </Label>
          <Label x={470} y={232} size={15}>
            {L("m_reads", "30 million reads")}
          </Label>
        </g>
        <Label x={615} y={224} size={22} className="m" opacity={0}>
          ≈
        </Label>
        <g className="m" opacity={0}>
          <Box x={640} y={186} w={260} h={60} stroke="#ff8f8f" fillColor="#3a1820" />
          <Label x={770} y={210} size={15}>
            {L("m_total", "93 million billion")}
          </Label>
          <Label x={770} y={232} size={12.5} color={MUTED}>
            {L("m_comp", "comparisons")}
          </Label>
        </g>
        <Label x={480} y={280} size={14} className="m" opacity={0}>
          {L("speed", "at a billion comparisons per second: about 3 years for one sample")}
        </Label>
        <Label x={480} y={300} size={11.5} color={MUTED} className="m" opacity={0}>
          {L("assume", "the speed is an assumption for illustration, not a measured benchmark")}
        </Label>
        <Label x={480} y={334} size={15} color={BAD} className="m" opacity={0}>
          {L("slow", "far too slow: sliding is not an option")}
        </Label>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".gn"), { opacity: 0, duration: 0.5 }, "s0");
    tl.from(q(".zoom"), { opacity: 0, duration: 0.6 }, "s0+=0.5");
    tl.from(q(".rd0"), { opacity: 0, y: 14, duration: 0.5 }, "s0+=1.2");
    tl.to(q(".ask"), { opacity: 1, duration: 0.5 }, "s0+=1.8");

    tl.addLabel("s1");
    tl.to(q(".rd0"), { opacity: 0, duration: 0.2 }, "s1");
    tl.to(q(".tryc0, .tryv0"), { opacity: 1, duration: 0.3 }, "s1");
    [1, 2].forEach((k) => {
      const at = `s1+=${k * 0.95}`;
      tl.to(q(`.tryc${k - 1}, .tryv${k - 1}`), { opacity: 0, duration: 0.2 }, at);
      tl.fromTo(q(`.tryc${k}`), { x: -CW }, { x: 0, duration: 0.35, ease: "power2.out" }, at);
      tl.to(q(`.tryc${k}, .tryv${k}`), { opacity: 1, duration: 0.3 }, at);
    });
    // tries 4 to 20 in one quick slide, one letter per jump, then try 21 lands on the read's own letters
    const GLIDE = 2.85;
    const GLIDE_FOR = 1.6;
    tl.to(q(".tryc2, .tryv2"), { opacity: 0, duration: 0.2 }, `s1+=${GLIDE}`);
    tl.to(q(".glide"), { opacity: 1, duration: 0.2 }, `s1+=${GLIDE}`);
    tl.to(q(".glidec"), { x: (READ_AT - 2) * CW, duration: GLIDE_FOR, ease: `steps(${READ_AT - 2})` }, `s1+=${GLIDE + 0.1}`);
    tl.to(q(".glide"), { opacity: 0, duration: 0.15 }, `s1+=${GLIDE + 0.1 + GLIDE_FOR}`);
    tl.to(q(".hit"), { opacity: 1, duration: 0.3 }, `s1+=${GLIDE + 0.1 + GLIDE_FOR}`);
    tl.to(q(".scan"), { opacity: 1, duration: 0.2 }, "s1+=5.1");
    tl.to(q(".scan"), { x: 876, duration: 1.5, ease: "power1.inOut" }, "s1+=5.2");
    tl.to(q(".scan-l"), { opacity: 1, duration: 0.4 }, "s1+=5.4");

    // many reads: each one's scan mark runs along the genome (instructor's notes part 4, 2026-12-01)
    tl.addLabel("s2");
    tl.to(q(".ask, .scan, .scan-l, .hit"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".many"), { opacity: 1, duration: 0.3 }, "s2+=0.2");
    tl.from(q(".mread"), { opacity: 0, y: 10, duration: 0.3, stagger: 0.04 }, "s2+=0.2");
    MANY.forEach((r, n) => tl.to(q(`.mscan${n}`), { x: r.mark - 39, duration: 1.4 + (n % 5) * 0.2, ease: "none" }, `s2+=${(0.3 + n * 0.04).toFixed(2)}`));

    tl.addLabel("s3");
    tl.to(q(".many"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".m"), { opacity: 1, duration: 0.4, stagger: 0.4 }, "s3+=0.3");
    // The scene ends on the problem: the guide's next pages show how the index is built (star_sa) and used
    // (star_lookup) (instructor's request, 2026-12-01).
  },
};

// ------------------------------------------------------------------ the toy gene (instructor's Salmon class)

/** Exon lengths in letters: T1 = E1 E2 E3 E4 (2,000), T2 = E1 E3 E4 (1,800), T3 = E3 + first 400 of E4 (900). */
const EXON = { E1: 400, E2: 200, E3: 500, E4: 900 } as const;
type ExonId = keyof typeof EXON;
const TOY: Array<{ len: number; eff: number; mol: number; e3: number; exons: Array<[ExonId, number]> }> = [
  { len: 2000, eff: 1750, mol: 1, e3: 600, exons: [["E1", 400], ["E2", 200], ["E3", 500], ["E4", 900]] },
  { len: 1800, eff: 1550, mol: 1, e3: 400, exons: [["E1", 400], ["E3", 500], ["E4", 900]] },
  { len: 900, eff: 650, mol: 2, e3: 0, exons: [["E3", 500], ["E4", 400]] },
];

// ------------------------------------------------------------------ salmon_words

const GPX = 0.36; // pixels per letter in the gene model
const EX: Record<ExonId, number> = { E1: 110, E2: 262, E3: 342, E4: 530 };
const GROW = [34, 58, 82];
/** The first letters of exon E3 (the class's example). */
const E3 = "GATTCAGCTAGGACCATGTCAG";
const K = 5;
const WORDS = [
  { at: 0, color: "#ffd84d" },
  { at: 6, color: "#ff6fb1" },
  { at: 12, color: "#c39bff" },
];
const LX = 110; // left edge of the letter strip
const LW = 20;
const LY = 126;

export const salmon_words: SceneDef = {
  legend: () => TXN.map((n, i) => ({ color: TX[i]!, label: n })),
  render: (L) => {
    const at = L("at", "at");
    const place = (t: number, w: number) => `${TXN[t]} ${at} ${fmt(TOY[t]!.e3 + w)}`;
    return (
      <>
        <Defs />
        {/* the gene: three transcripts, exon by exon */}
        {(Object.keys(EX) as ExonId[]).map((e) => (
          <Label key={e} x={EX[e] + (EXON[e] * GPX) / 2} y={22} size={11.5} color={e === "E3" ? "#ffd84d" : MUTED} className="gene">
            {e}
          </Label>
        ))}
        {TOY.map((t, ti) => {
          const y = GROW[ti]!;
          const last = t.exons[t.exons.length - 1]!;
          const end = EX[last[0]] + last[1] * GPX;
          return (
            <g key={ti} className="gene">
              <Label x={98} y={y + 13} anchor="end" size={13.5} color={TX[ti]}>
                {TXN[ti]}
              </Label>
              <line x1={EX[t.exons[0]![0]]} y1={y + 8} x2={end} y2={y + 8} stroke={TX[ti]} strokeWidth={2} />
              {t.exons.map(([e, n]) => (
                <rect key={e} x={EX[e]} y={y} width={n * GPX} height={16} rx={3} fill={shade(TX[ti]!, -0.35)} stroke={TX[ti]} strokeWidth={1.5} />
              ))}
              <Label x={end + 10} y={y + 12} anchor="start" size={11.5} color={MUTED}>
                {`${fmt(t.len)} ${L("letters", "letters")}`}
              </Label>
              <Label x={EX.E3 + 6} y={y + 12} anchor="start" size={10.5} className="pos" opacity={0}>
                {`${L("letter", "letter")} ${fmt(t.e3)}`}
              </Label>
            </g>
          );
        })}
        <rect x={EX.E3 - 4} y={28} width={EXON.E3 * GPX + 8} height={76} rx={6} fill="none" stroke="#ffd84d" strokeWidth={1.6} strokeDasharray="5 4" className="gene" />
        <g className="shared">
          <line x1={432} y1={104} x2={432} y2={122} stroke="#ffd84d" strokeWidth={1.6} />
          <Label x={432} y={140} size={14} color="#ffe58a">
            {L("shared", "exon E3: the same 500 letters in T1, T2 and T3")}
          </Label>
        </g>

        {/* the first letters of E3 */}
        <g className="strip" opacity={0}>
          <polygon points={`${EX.E3},105 ${EX.E3 + 8},105 ${LX + E3.length * LW},${LY - 1} ${LX},${LY - 1}`} fill="#ffd84d" fillOpacity={0.08} stroke="#ffd84d" strokeOpacity={0.45} strokeWidth={1} />
          <Cells x={LX} y={LY} s={E3} w={LW} h={24} size={15} />
          <Label x={LX + E3.length * LW + 14} y={LY + 17} size={14} color={MUTED}>
            …
          </Label>
          <Label x={LX - 10} y={LY + 17} anchor="end" size={12} color="#ffe58a">
            {L("e3start", "start of E3")}
          </Label>
        </g>
        <Label x={480} y={352} size={11.5} color={MUTED} className="knote" opacity={0}>
          {L("knote", "drawn with words of k = 5 letters; Salmon uses words of k = 31")}
        </Label>

        {/* cutting into overlapping words */}
        <rect className="win" opacity={0} x={LX - 1} y={LY - 3} width={K * LW + 2} height={30} rx={6} fill="none" stroke="#ffffff" strokeWidth={2.2} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} className={`word word${i}`} opacity={0}>
            <Label x={LX - 10} y={176 + i * 20} anchor="end" size={11.5} color={MUTED}>
              {`${L("word", "word")} ${i + 1}`}
            </Label>
            <Mono x={LX + i * LW} y={176 + i * 20} s={E3.slice(i, i + K)} pitch={LW} size={15} />
          </g>
        ))}
        <Label x={LX + 4 * LW} y={258} anchor="start" size={12.5} className="word word4" opacity={0}>
          {L("each", "… and so on: a new word starts at every letter")}
        </Label>

        {/* the dictionary */}
        {WORDS.map((w, i) => (
          <line key={i} className="ul" opacity={0} x1={LX + w.at * LW + 2} y1={155} x2={LX + (w.at + K) * LW - 2} y2={155} stroke={w.color} strokeWidth={3.4} strokeLinecap="round" />
        ))}
        <g className="dict" opacity={0}>
          <Box x={LX} y={166} w={490} h={166} />
          <Label x={130} y={186} anchor="start" size={11.5} color={MUTED}>
            {L("col_word", "word")}
          </Label>
          <Label x={232} y={186} anchor="start" size={11.5} color={MUTED}>
            {L("col_where", "where it occurs: transcript and letter number")}
          </Label>
          {WORDS.map((w, i) => (
            <g key={i} className={`drow drow${i}`} opacity={0}>
              <Mono x={130} y={216 + i * 30} s={E3.slice(w.at, w.at + K)} pitch={10} size={16} color="#f2f5ff" />
              <line x1={130} y1={221 + i * 30} x2={180} y2={221 + i * 30} stroke={w.color} strokeWidth={3} strokeLinecap="round" />
              <Arrow x1={194} y1={211 + i * 30} x2={222} y2={211 + i * 30} width={1.8} />
              {[0, 1, 2].map((t) => (
                <Tag key={t} x={278 + t * 104} y={215 + i * 30} text={place(t, w.at)} color={TX[t]!} size={12} />
              ))}
            </g>
          ))}
          <Label x={130} y={312} anchor="start" size={11.5} color={MUTED} className="drow" opacity={0}>
            {L("dict_more", "… one entry for every different word")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".gene"), { opacity: 0, duration: 0.4, stagger: 0.12 }, "s0");
    tl.from(q(".shared"), { opacity: 0, duration: 0.5 }, "s0+=1.3");

    tl.addLabel("s1");
    tl.to(q(".shared"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".strip, .knote"), { opacity: 1, duration: 0.5 }, "s1+=0.3");
    tl.to(q(".win"), { opacity: 1, duration: 0.3 }, "s1+=1.0");
    [0, 1, 2, 3].forEach((i) => {
      const at = `s1+=${1.2 + i * 0.75}`;
      if (i) tl.to(q(".win"), { x: i * LW, duration: 0.3, ease: "power2.inOut" }, at);
      tl.fromTo(q(`.word${i}`), { y: -16 }, { y: 0, opacity: 1, duration: 0.35 }, `${at}+=0.3`);
    });
    tl.to(q(".word4"), { opacity: 1, duration: 0.4 }, "s1+=4.2");

    tl.addLabel("s2");
    tl.to(q(".win, .word"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".ul"), { opacity: 1, duration: 0.3, stagger: 0.15 }, "s2+=0.3");
    tl.to(q(".dict"), { opacity: 1, duration: 0.4 }, "s2+=0.5");
    tl.to(q(".pos"), { opacity: 1, duration: 0.4 }, "s2+=0.9");
    tl.to(q(".drow"), { opacity: 1, duration: 0.4, stagger: 0.6 }, "s2+=1.0");
  },
};

// ------------------------------------------------------------------ the toy's stretches (salmon_build, salmon_lookup, salmon_score)

/** Word length (k) of Salmon's index. */
const KMER = 31;
/** Words of k letters in a sequence: one starts at every letter but the last k − 1. */
const wordsIn = (len: number) => Math.max(0, len - KMER + 1);
/**
 * The toy gene's stretches (unitigs) for k = 31, recomputed from the class's toy-run transcripts (transcripts.fa):
 * length in letters and the letter where each starts in T1, T2 and T3 (null: not in that transcript). Neighbours
 * overlap by k − 1 letters. `col` is the column it is drawn in (side by side, not to scale).
 */
const UNITIG: Array<{ id: string; len: number; at: Array<number | null>; col: number }> = [
  { id: "U1", len: 400, at: [0, 0, null], col: 0 },
  { id: "U2", len: 259, at: [370, null, null], col: 1 },
  { id: "U6", len: 59, at: [null, 370, null], col: 1 },
  { id: "U3", len: 31, at: [599, 399, null], col: 2 },
  { id: "U4", len: 900, at: [600, 400, 0], col: 3 },
  { id: "U5", len: 530, at: [1470, 1270, null], col: 4 },
];
type Unitig = (typeof UNITIG)[number];
const U4 = UNITIG.find((u) => u.id === "U4")!;
const startIn = (u: Unitig, t: number): number | null => u.at[t] ?? null;
/** Each transcript as its chain of stretches, in order: T1 = U1 U2 U3 U4 U5, T2 = U1 U6 U3 U4 U5, T3 = U4. */
const CHAIN = TXN.map((_, t) => UNITIG.filter((u) => startIn(u, t) !== null).sort((a, b) => startIn(a, t)! - startIn(b, t)!));
const TOY_WORDS = TOY.map((t) => wordsIn(t.len)); // 1,970, 1,770, 870
const TOY_ALL = TOY_WORDS.reduce((a, b) => a + b, 0); // 4,610
/** Every different word lies in exactly one stretch, so the stretches' words are the different words (1,999). */
const TOY_DIFF = UNITIG.reduce((n, u) => n + wordsIn(u.len), 0);
const TOY_STORED = UNITIG.reduce((n, u) => n + u.len, 0); // 2,179
const TOY_LETTERS = TOY.reduce((n, t) => n + t.len, 0); // 4,700
const HI = "#ffd84d";
/** A stretch found in one transcript only takes that transcript's colour; a shared one is neutral. */
const NEUTRAL = "#b9c3de";
function ucolor(u: Unitig): string {
  const ts = u.at.flatMap((a, t) => (a === null ? [] : [t]));
  return ts.length === 1 ? TX[ts[0]!]! : NEUTRAL;
}

// ------------------------------------------------------------------ salmon_build

/** Columns of the stretches (U1, U2 or U6, U3, U4, U5), side by side and not to scale. */
const BCOL = [
  { x: 70, w: 104 },
  { x: 180, w: 66 },
  { x: 252, w: 40 },
  { x: 298, w: 196 },
  { x: 500, w: 108 },
];
const BROW = [70, 126, 182]; // top of each transcript's row
const BH = 34;
const XPX = 538 / 2000; // pixels per letter for the exon bars (to scale)
/** Where each exon starts in T1: the exons of all three transcripts are drawn in T1's columns. */
const EXON_AT: Record<ExonId, number> = { E1: 0, E2: 400, E3: 600, E4: 1100 };
const ex0 = (e: ExonId) => 70 + EXON_AT[e] * XPX;
/** The words all three transcripts share: E3 and the first 400 letters of E4 (stretch U4). */
const SHARED = { x0: ex0("E3") - 4, x1: ex0("E4") + 400 * XPX + 2 };
const CMPX = 0.15; // pixels per word in the comparison bars
const TB = { id: 628, len: 744, t: [812, 878, 940], y0: 90, dy: 26 }; // the position table

export const salmon_build: SceneDef = {
  render: (L) => {
    const words = L("words", "words");
    const letters = L("letters", "letters");
    const coln: Array<[number, string]> = [
      [0, L("col_e1", "E1")],
      [1, L("col_diff", "T1 ≠ T2")],
      [3, L("col_u4", "E3 + start of E4")],
      [4, L("col_u5", "rest of E4")],
    ];
    const human = [L("h_words", "1.46 billion"), L("h_diff", "207 million"), L("h_str", "3.0 million"), L("h_stored", "297 million"), L("h_letters", "1.48 billion")];
    const cmp: Array<[string, string]> = [
      [L("c_words", "words of 31 letters"), fmt(TOY_ALL)],
      [L("c_diff", "different words"), fmt(TOY_DIFF)],
      [L("c_str", "stretches"), fmt(UNITIG.length)],
      [L("c_stored", "letters stored, each stretch once"), fmt(TOY_STORED)],
      [L("c_letters", "letters in the transcripts"), fmt(TOY_LETTERS)],
    ];
    const u4 = BCOL[U4.col]!;
    return (
      <>
        <Defs />
        {TOY.map((_, t) => (
          <Label key={t} x={56} y={BROW[t]! + 23} anchor="end" size={14} color={TX[t]} className="tname">
            {TXN[t]}
          </Label>
        ))}

        {/* 1 · the transcripts as exons, to scale */}
        {(Object.keys(EXON) as ExonId[]).map((e) => (
          <Label key={e} x={ex0(e) + (EXON[e] * XPX) / 2} y={50} size={12} color={MUTED} className="ex">
            {e}
          </Label>
        ))}
        {TOY.map((tx, t) => (
          <g key={t} className="ex">
            {t === 1 && <line x1={ex0("E2")} y1={BROW[t]! + BH / 2} x2={ex0("E3")} y2={BROW[t]! + BH / 2} stroke={TX[t]} strokeWidth={1.6} strokeDasharray="3 4" />}
            {tx.exons.map(([e, n]) => (
              <rect key={e} x={ex0(e)} y={BROW[t]} width={n * XPX - 2} height={BH} rx={4} fill={shade(TX[t]!, -0.45)} stroke={TX[t]} strokeWidth={1.6} />
            ))}
          </g>
        ))}
        <g className="wc" opacity={0}>
          {TOY.map((tx, t) => (
            <g key={t}>
              <Label x={628} y={BROW[t]! + 23} anchor="start" size={12.5} color={MUTED}>
                {`${fmt(tx.len)} ${letters}`}
              </Label>
              <Label x={744} y={BROW[t]! + 23} anchor="start" size={13.5}>
                {`→ ${fmt(TOY_WORDS[t]!)} ${words}`}
              </Label>
            </g>
          ))}
          <line x1={744} y1={232} x2={900} y2={232} stroke={MUTED} strokeWidth={1.4} />
          <Label x={744} y={256} anchor="start" size={15} weight={800}>
            {fill(L("all", "{n} words in all"), { n: fmt(TOY_ALL) })}
          </Label>
        </g>
        <Label x={339} y={264} size={12.5} color={MUTED} className="every" opacity={0}>
          {L("every", "a word starts at every letter except the last 30")}
        </Label>

        {/* 2 · shared exons give the same words: each different word is kept once */}
        <g className="sh" opacity={0}>
          <rect x={SHARED.x0} y={BROW[0]! - 6} width={SHARED.x1 - SHARED.x0} height={BROW[2]! + BH + 12 - BROW[0]!} rx={8} fill="none" stroke={HI} strokeWidth={1.8} strokeDasharray="6 4" />
          <Tag x={(SHARED.x0 + SHARED.x1) / 2} y={248} text={L("same", "the same words in T1, T2 and T3")} color={HI} size={12.5} />
        </g>
        <g className="cmp" opacity={0}>
          <Label x={190} y={293} anchor="end" size={13}>
            {L("b_all", "all words")}
          </Label>
          <rect x={200} y={278} width={TOY_ALL * CMPX} height={20} rx={4} fill={shade(NEUTRAL, -0.6)} stroke={NEUTRAL} strokeWidth={1.4} />
          <Label x={200 + TOY_ALL * CMPX - 8} y={293} anchor="end" size={13}>
            {fmt(TOY_ALL)}
          </Label>
          <Label x={190} y={329} anchor="end" size={13} color={GOOD}>
            {L("b_diff", "different words")}
          </Label>
          <rect x={200} y={314} width={TOY_DIFF * CMPX} height={20} rx={4} fill={shade(GOOD, -0.6)} stroke={GOOD} strokeWidth={1.4} />
          <Label x={200 + TOY_DIFF * CMPX + 10} y={329} anchor="start" size={13} color={GOOD}>
            {fill(L("b_once", "{n}, each kept once"), { n: fmt(TOY_DIFF) })}
          </Label>
        </g>

        {/* 3 · words that always follow one another are joined into stretches */}
        {CHAIN.map((us, t) => (
          <g key={t} className="ub" opacity={0}>
            {us.map((u) => {
              const c = BCOL[u.col]!;
              const col = ucolor(u);
              return (
                <g key={u.id}>
                  <rect x={c.x} y={BROW[t]} width={c.w} height={BH} rx={5} fill={shade(col, -0.62)} stroke={col} strokeWidth={1.8} />
                  <Label x={c.x + c.w / 2} y={BROW[t]! + 23} size={14} weight={800}>
                    {u.id}
                  </Label>
                </g>
              );
            })}
          </g>
        ))}
        <g className="coln" opacity={0}>
          {coln.map(([k, text]) => (
            <Label key={k} x={BCOL[k]!.x + BCOL[k]!.w / 2} y={246} size={12.5} color={MUTED}>
              {text}
            </Label>
          ))}
          <Label x={339} y={290} size={12} color={MUTED}>
            {L("scale", "stretches drawn side by side, not to scale")}
          </Label>
        </g>
        <g className="chain" opacity={0}>
          {CHAIN.map((us, t) => (
            <Label key={t} x={628} y={BROW[t]! + 23} anchor="start" size={14}>
              <tspan fill={TX[t]}>{TXN[t]}</tspan>
              {` = ${us.map((u) => u.id).join(" · ")}`}
            </Label>
          ))}
        </g>

        {/* 4 · the position table: where each stretch lies in each transcript */}
        <g className="tbl" opacity={0}>
          <Label x={TB.id} y={36} anchor="start" size={13}>
            {L("tbl", "position table: where each stretch starts")}
          </Label>
          <Label x={TB.id} y={62} anchor="start" size={12} color={MUTED}>
            {L("col_str", "stretch")}
          </Label>
          <Label x={TB.len} y={62} anchor="end" size={12} color={MUTED}>
            {letters}
          </Label>
          {TXN.map((n, t) => (
            <Label key={n} x={TB.t[t]!} y={62} anchor="end" size={13} color={TX[t]} weight={800}>
              {n}
            </Label>
          ))}
          <rect x={620} y={TB.y0 + UNITIG.indexOf(U4) * TB.dy - 18} width={332} height={26} rx={6} fill={HI} fillOpacity={0.12} stroke={HI} strokeWidth={1.6} />
          {UNITIG.map((u, i) => {
            const y = TB.y0 + i * TB.dy;
            return (
              <g key={u.id}>
                <Label x={TB.id} y={y} anchor="start" size={13} weight={800}>
                  {u.id}
                </Label>
                <Label x={TB.len} y={y} anchor="end" size={13}>
                  {fmt(u.len)}
                </Label>
                {TXN.map((n, t) => {
                  const a = startIn(u, t);
                  return (
                    <Label key={n} x={TB.t[t]!} y={y} anchor="end" size={13} color={a === null ? MUTED : TEXT}>
                      {a === null ? "–" : fmt(a)}
                    </Label>
                  );
                })}
              </g>
            );
          })}
        </g>
        <g className="u4" opacity={0}>
          {TXN.map((n, t) => {
            const a = startIn(U4, t);
            return a === null ? null : (
              <g key={n}>
                <rect x={u4.x - 2} y={BROW[t]! - 2} width={u4.w + 4} height={BH + 4} rx={6} fill="none" stroke={HI} strokeWidth={2.6} />
                <Label x={u4.x + u4.w - 8} y={BROW[t]! + 23} anchor="end" size={12.5} color={HI}>
                  {`${L("at", "at")} ${fmt(a)}`}
                </Label>
              </g>
            );
          })}
        </g>

        {/* 5 · stored once: the toy and the human index */}
        <g className="cmpT" opacity={0}>
          <Label x={470} y={40} size={14} weight={800}>
            {L("toy", "toy gene")}
          </Label>
          <Label x={730} y={40} size={14} weight={800}>
            {L("human", "human transcripts (GENCODE v50)")}
          </Label>
          <line x1={50} y1={54} x2={910} y2={54} stroke={LINE} strokeWidth={1.4} />
          {cmp.map(([what, toy], i) => {
            const y = 88 + i * 40;
            const hi = i === 3;
            const color = hi ? GOOD : TEXT;
            return (
              <g key={i}>
                {hi && <rect x={50} y={y - 24} width={860} height={34} rx={6} fill={GOOD} fillOpacity={0.1} stroke={GOOD} strokeWidth={1.4} />}
                <Label x={64} y={y} anchor="start" size={13.5} color={color}>
                  {what}
                </Label>
                <Label x={470} y={y} size={15} weight={800} color={color}>
                  {toy}
                </Label>
                <Label x={730} y={y} size={15} weight={800} color={color}>
                  {human[i]}
                </Label>
              </g>
            );
          })}
          <Label x={480} y={300} size={13} color={GOOD}>
            {L("fewer", "each stretch stored once: about 2 times fewer letters in the toy, 5 times fewer for human")}
          </Label>
          <Label x={480} y={334} size={12} color={MUTED}>
            {L("hnote", "human: this game's real index (Salmon 2.7.0); a word and its reverse complement count as one")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".tname"), { opacity: 0, duration: 0.3, stagger: 0.1 }, "s0");
    tl.from(q(".ex"), { opacity: 0, duration: 0.4, stagger: 0.1 }, "s0+=0.2");
    tl.to(q(".wc"), { opacity: 1, duration: 0.5 }, "s0+=1.1");
    tl.to(q(".every"), { opacity: 1, duration: 0.4 }, "s0+=1.7");

    tl.addLabel("s1");
    tl.to(q(".every"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".sh"), { opacity: 1, duration: 0.5 }, "s1+=0.3");
    tl.to(q(".cmp"), { opacity: 1, duration: 0.5 }, "s1+=1.1");

    tl.addLabel("s2");
    tl.to(q(".ex, .sh, .cmp, .wc"), { opacity: 0, duration: 0.4 }, "s2");
    tl.to(q(".ub"), { opacity: 1, duration: 0.4, stagger: 0.3 }, "s2+=0.4");
    tl.to(q(".coln"), { opacity: 1, duration: 0.4 }, "s2+=1.4");
    tl.to(q(".chain"), { opacity: 1, duration: 0.4 }, "s2+=1.8");

    tl.addLabel("s3");
    tl.to(q(".chain"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".tbl"), { opacity: 1, duration: 0.5 }, "s3+=0.3");
    tl.to(q(".u4"), { opacity: 1, duration: 0.4 }, "s3+=1.1");

    tl.addLabel("s4");
    tl.to(q(".tname, .ub, .coln, .tbl, .u4"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".cmpT"), { opacity: 1, duration: 0.6 }, "s4+=0.5");
  },
};

// ------------------------------------------------------------------ salmon_lookup

/** The read: 100 letters of the toy's stretch U4 from its letter 120 (T3 letters 120–219 of the class's toy-run). */
const LK_READ = "CTGATGAGTCGATCCACACGGCGCTGCGCTTAGAGTGGCTCCCTAAGAGGACGCCTGAAGGAACTTTGTTTAATTCGAGAATGGCTCAAAGTGAATAGCT";
const LK_AT = 120; // where the read's first word lies in U4
const LK_LAST = LK_READ.length - KMER; // the read's last word starts at its letter 69
const LKC = { x: 92, w: 16 }; // the first word's letter boxes
const TCOL = [700, 800, 890]; // the T1, T2, T3 columns of the position table
/** The U4 close-up: its letters 60–300 across the stage. */
const ZU = { l0: 60, l1: 300, x0: 40, x1: 920 };
const zx = (l: number) => ZU.x0 + ((l - ZU.l0) * (ZU.x1 - ZU.x0)) / (ZU.l1 - ZU.l0);
/** The candidates' gene model: exons in T1's columns. */
const CPX = 0.33;
const CEX: Record<ExonId, number> = { E1: 110, E2: 248, E3: 320, E4: 491 };
const CROW = [138, 178, 218];

/** A placeholder row of the dictionary or the table: one of the many entries not drawn. */
function Slot({ x, y, widths, className }: { x: number; y: number; widths: Array<[number, number]>; className?: string }): ReactElement {
  return (
    <g className={className}>
      {widths.map(([dx, w], i) => (
        <rect key={i} x={x + dx} y={y - 11} width={w} height={12} rx={4} fill="#1f2c5c" />
      ))}
    </g>
  );
}

export const salmon_lookup: SceneDef = {
  render: (L) => {
    const at = L("at", "at");
    const word0 = LK_READ.slice(0, KMER);
    const arc = { x1: (zx(LK_AT) + zx(LK_AT + KMER)) / 2, x2: (zx(LK_AT + LK_LAST) + zx(LK_AT + LK_READ.length)) / 2, y: 208, cy: 132 };
    const head = Math.atan2(arc.y - arc.cy, arc.x2 - (arc.x1 + arc.x2) / 2);
    const dictRow: Array<[number, number]> = [
      [0, 260],
      [296, 112],
    ];
    const tblRow: Array<[number, number]> = [
      [0, 30],
      ...TCOL.map((x): [number, number] => [x - 506 - 22, 44]),
    ];
    return (
      <>
        <Defs />
        {/* the read; its first word in letter boxes */}
        <g className="read">
          <Label x={24} y={46} anchor="start" size={13}>
            {L("read", "a read")}
          </Label>
          <Cells x={LKC.x} y={28} s={word0} w={LKC.w} h={26} size={14} />
          <Mono x={LKC.x + KMER * LKC.w + 8} y={46} s={LK_READ.slice(KMER, KMER + 34)} pitch={9} size={13} color={MUTED} />
          <Label x={LKC.x + KMER * LKC.w + 8 + 34 * 9 + 6} y={46} anchor="start" size={13} color={MUTED}>
            …
          </Label>
        </g>
        <g className="w1" opacity={0}>
          <path d={`M${LKC.x + 1},60 v6 H${LKC.x + KMER * LKC.w - 1} v-6`} fill="none" stroke={GOOD} strokeWidth={2} />
          <Label x={LKC.x + (KMER * LKC.w) / 2} y={86} size={12.5} color={GOOD}>
            {fill(L("first", "its first word: the first {k} letters"), { k: KMER })}
          </Label>
        </g>

        {/* Salmon's index: the dictionary and the position table */}
        <g className="idx" opacity={0}>
          <Box x={24} y={130} w={440} h={210} />
          <Tag x={96} y={136} text={L("dict", "dictionary")} color={HI} size={12.5} />
          <Slot x={40} y={182} widths={dictRow} className="dslot" />
          {[216, 250, 284].map((y) => (
            <Slot key={y} x={40} y={y} widths={dictRow} />
          ))}
          <Label x={244} y={324} size={12} color={MUTED}>
            {fill(L("dict_n", "one row for each different word: {n} in the toy gene"), { n: fmt(TOY_DIFF) })}
          </Label>
          <Box x={488} y={130} w={448} h={210} />
          <Tag x={860} y={136} text={L("table", "position table")} color={HI} size={12.5} />
          <Label x={506} y={166} anchor="start" size={12} color={MUTED}>
            {L("col_str", "stretch")}
          </Label>
          {TXN.map((n, t) => (
            <Label key={n} x={TCOL[t]!} y={166} size={13} weight={800} color={TX[t]}>
              {n}
            </Label>
          ))}
          <Slot x={506} y={192} widths={tblRow} />
          <Slot x={506} y={218} widths={tblRow} className="tslot" />
          <Slot x={506} y={244} widths={tblRow} />
        </g>

        {/* 2 · a hash turns the word into its row */}
        <g className="hash" opacity={0}>
          <Arrow x1={394} y1={94} x2={394} y2={156} color={HI} width={2.4} />
          <Tag x={394} y={118} text={L("hash", "hash")} color={HI} size={12.5} />
          <Label x={430} y={118} anchor="start" size={12.5} color={MUTED}>
            {L("direct", "the word gives its row directly: no halving")}
          </Label>
        </g>
        <g className="hrow" opacity={0}>
          <rect x={32} y={157} width={424} height={27} rx={6} fill={HI} fillOpacity={0.1} stroke={HI} strokeWidth={1.6} />
          <Mono x={40} y={176} s={word0} pitch={8.4} size={13} />
          <Arrow x1={306} y1={171} x2={326} y2={171} width={1.8} />
          <Tag x={392} y={176} text={fill(L("hit", "{u}, letter {n}"), { u: U4.id, n: LK_AT })} color={HI} size={12} />
        </g>

        {/* 3 · the position table turns it into every place */}
        <Arrow className="link" opacity={0} x1={458} y1={178} x2={500} y2={206} color={HI} width={1.8} />
        <g className="trow" opacity={0}>
          <rect x={496} y={200} width={432} height={26} rx={6} fill={HI} fillOpacity={0.12} stroke={HI} strokeWidth={1.6} />
          <Label x={506} y={218} anchor="start" size={13} weight={800}>
            {U4.id}
          </Label>
          {TXN.map((n, t) => (
            <Label key={n} x={TCOL[t]!} y={218} size={13.5} weight={700}>
              {fmt(startIn(U4, t) ?? 0)}
            </Label>
          ))}
        </g>
        <g className="add" opacity={0}>
          <Label x={506} y={270} anchor="start" size={12.5} color={MUTED}>
            {fill(L("plus", "+ letter {n} in {u}"), { n: LK_AT, u: U4.id })}
          </Label>
          {TCOL.map((x, t) => (
            <Label key={t} x={x} y={270} size={13} color={MUTED}>
              {`+ ${LK_AT}`}
            </Label>
          ))}
          <line x1={660} y1={282} x2={924} y2={282} stroke={MUTED} strokeWidth={1.4} />
          <Label x={506} y={306} anchor="start" size={13} weight={800} color={GOOD}>
            {L("wordat", "the word is at")}
          </Label>
          {TXN.map((n, t) => (
            <Label key={n} x={TCOL[t]!} y={306} size={15} weight={800} color={GOOD}>
              {fmt((startIn(U4, t) ?? 0) + LK_AT)}
            </Label>
          ))}
        </g>

        {/* 4 · the next words lie further along U4: jump ahead and check */}
        <g className="zoom" opacity={0}>
          <rect x={ZU.x0} y={262} width={ZU.x1 - ZU.x0} height={30} rx={4} fill={shade(NEUTRAL, -0.62)} stroke={HI} strokeWidth={1.8} />
          <Label x={ZU.x0 + 12} y={283} anchor="start" size={14} weight={800}>
            {U4.id}
          </Label>
          <rect x={zx(LK_AT)} y={214} width={zx(LK_AT + LK_READ.length) - zx(LK_AT)} height={22} rx={4} fill={GOOD} fillOpacity={0.16} stroke={GOOD} strokeWidth={1.6} />
          <rect x={zx(LK_AT)} y={214} width={zx(LK_AT + KMER) - zx(LK_AT)} height={22} rx={4} fill={GOOD} fillOpacity={0.8} />
          <text x={(zx(LK_AT + KMER) + zx(LK_AT + LK_LAST)) / 2} y={230} fontSize={13} fontWeight={700} fill={TEXT} textAnchor="middle" fontFamily={SANS}>
            {L("skip", "not looked up")}
          </text>
          <rect x={zx(LK_AT + LK_LAST)} y={214} width={zx(LK_AT + LK_READ.length) - zx(LK_AT + LK_LAST)} height={22} rx={4} fill={GOOD} fillOpacity={0.45} stroke={GOOD} strokeWidth={3} />
          {[LK_AT, LK_AT + LK_LAST].map((l) => (
            <line key={l} x1={zx(l)} y1={236} x2={zx(l)} y2={298} stroke={GOOD} strokeWidth={1.4} strokeDasharray="3 3" />
          ))}
          <Label x={arc.x1} y={316} size={12.5}>
            {fill(L("w_first", "first word: {u}, letter {n}"), { u: U4.id, n: LK_AT })}
          </Label>
          <Label x={arc.x2} y={316} size={12.5}>
            {fill(L("w_last", "last word: {u}, letter {n}"), { u: U4.id, n: LK_AT + LK_LAST })}
          </Label>
          <Label x={arc.x2} y={336} size={12.5} color={GOOD}>
            {fill(L("as_exp", "the read agrees with {u} here ✓"), { u: U4.id })}
          </Label>
          <Label x={ZU.x1} y={316} anchor="end" size={12} color={MUTED}>
            {fill(L("u4more", "{u} goes on to letter {n} …"), { u: U4.id, n: U4.len - 1 })}
          </Label>
        </g>
        <g className="arc" opacity={0}>
          <path d={`M${arc.x1},${arc.y} Q${(arc.x1 + arc.x2) / 2},${arc.cy} ${arc.x2},${arc.y}`} fill="none" stroke={GOOD} strokeWidth={2.2} strokeDasharray="6 4" />
          <polygon
            points={`${arc.x2},${arc.y} ${arc.x2 - Math.cos(head - 0.45) * 10},${arc.y - Math.sin(head - 0.45) * 10} ${arc.x2 - Math.cos(head + 0.45) * 10},${arc.y - Math.sin(head + 0.45) * 10}`}
            fill={GOOD}
          />
          <Label x={(arc.x1 + arc.x2) / 2} y={158} size={13} color={GOOD}>
            {fill(L("jump", "jump ahead along {u} and compare"), { u: U4.id })}
          </Label>
        </g>

        {/* 5 · the read's places are its candidates */}
        <g className="cand" opacity={0}>
          <Label x={CEX.E3 + (LK_AT + LK_READ.length / 2) * CPX} y={CROW[0]! - 12} size={12.5} color={GOOD}>
            {L("theread", "the read")}
          </Label>
          {TOY.map((tx, t) => {
            const y = CROW[t]!;
            const last = tx.exons[tx.exons.length - 1]!;
            const end = CEX[last[0]] + last[1] * CPX;
            const rx = CEX.E3 + LK_AT * CPX; // U4 starts with E3 in all three transcripts
            return (
              <g key={t}>
                <Label x={96} y={y + 14} anchor="end" size={14} color={TX[t]}>
                  {TXN[t]}
                </Label>
                <line x1={CEX[tx.exons[0]![0]]} y1={y + 9} x2={end} y2={y + 9} stroke={TX[t]} strokeWidth={2} />
                {tx.exons.map(([e, n]) => (
                  <rect key={e} x={CEX[e]} y={y} width={n * CPX} height={18} rx={3} fill={shade(TX[t]!, -0.45)} stroke={TX[t]} strokeWidth={1.4} />
                ))}
                <rect x={rx - 2} y={y - 5} width={LK_READ.length * CPX + 4} height={28} rx={5} fill={GOOD} fillOpacity={0.3} stroke={GOOD} strokeWidth={2.4} />
                <Tag x={850} y={y + 14} text={`${TXN[t]} ${at} ${fmt((startIn(U4, t) ?? 0) + LK_AT)}`} color={TX[t]!} size={12.5} />
              </g>
            );
          })}
          <Box x={110} y={256} w={740} h={78} stroke={GOOD} />
          <Label x={480} y={287} size={13.5}>
            {fill(L("cands", "{n} candidates: the same letters of E3, at a different letter number in each transcript"), { n: TXN.length })}
          </Label>
          <Label x={480} y={317} size={12.5} color={MUTED}>
            {L("next", "next: Salmon aligns the whole read at each candidate and scores it")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".read"), { opacity: 0, duration: 0.4 }, "s0");
    tl.to(q(".w1"), { opacity: 1, duration: 0.4 }, "s0+=0.6");
    tl.to(q(".idx"), { opacity: 1, duration: 0.5 }, "s0+=1.2");

    tl.addLabel("s1");
    tl.to(q(".hash"), { opacity: 1, duration: 0.4 }, "s1");
    tl.to(q(".dslot"), { opacity: 0, duration: 0.3 }, "s1+=0.6");
    tl.to(q(".hrow"), { opacity: 1, duration: 0.4 }, "s1+=0.7");

    tl.addLabel("s2");
    tl.to(q(".link"), { opacity: 1, duration: 0.3 }, "s2");
    tl.to(q(".tslot"), { opacity: 0, duration: 0.3 }, "s2+=0.3");
    tl.to(q(".trow"), { opacity: 1, duration: 0.4 }, "s2+=0.4");
    tl.to(q(".add"), { opacity: 1, duration: 0.5 }, "s2+=1.1");

    tl.addLabel("s3");
    tl.to(q(".idx, .hash, .hrow, .link, .trow, .add"), { opacity: 0, duration: 0.4 }, "s3");
    tl.to(q(".zoom"), { opacity: 1, duration: 0.5 }, "s3+=0.5");
    tl.to(q(".arc"), { opacity: 1, duration: 0.5 }, "s3+=1.3");

    tl.addLabel("s4");
    tl.to(q(".zoom, .arc"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".cand"), { opacity: 1, duration: 0.5 }, "s4+=0.5");
  },
};

// ------------------------------------------------------------------ salmon_score

/** The read (100 letters, an example) drawn as a bar: one letter = 6.4 units. */
const SR = { len: 100, x0: 110, px: 6.4, y: 40, h: 20 };
const sx = (l: number) => SR.x0 + l * SR.px;
const SC_WORDS = wordsIn(SR.len); // 70
const stY = (i: number) => 72 + i * 2.45; // the staircase: one line per word
/** The read's different letters in each case (counted from 0): none; 50; 33 and 66; 25, 50 and 75. */
const SC_CASES: number[][] = [[], [50], [33, 66], [25, 50, 75]];
const exactOf = (mm: number[]) => Array.from({ length: SC_WORDS }, (_, i) => !mm.some((p) => p >= i && p < i + KMER));
const nExact = (mm: number[]) => exactOf(mm).filter(Boolean).length;
/** Letters covered by exact words, as runs [from, to): where read and transcript agree letter for letter. */
function exactRuns(mm: number[]): Array<[number, number]> {
  const covered = Array.from({ length: SR.len }, () => false);
  exactOf(mm).forEach((ok, i) => {
    if (ok) for (let l = i; l < i + KMER; l++) covered[l] = true;
  });
  const runs: Array<[number, number]> = [];
  covered.forEach((c, l) => {
    if (!c) return;
    if (l > 0 && covered[l - 1]) runs[runs.length - 1]![1] = l + 1;
    else runs.push([l, l + 1]);
  });
  return runs;
}
/** The case whose exact words are followed to the alignment: two different letters. */
const SEED_CASE = 2;
const SEED_MM = SC_CASES[SEED_CASE]!;
/** Salmon's default scoring: +2 per matching letter, −4 per mismatch; a placement is kept at 65% of a perfect score. */
const SCORE = { match: 2, mismatch: 4, keep: 0.65 };
const S_MATCH = SR.len - SEED_MM.length; // 98
const S_SCORE = S_MATCH * SCORE.match - SEED_MM.length * SCORE.mismatch; // 188
const S_PERFECT = SR.len * SCORE.match; // 200
/** The lowest score that passes for one read of 100 letters (F-IDX-010: 0.65 × 200 = 130). */
const S_MIN = Math.round(SCORE.keep * S_PERFECT);
/**
 * A read pair's scores at three candidates, read 1 and read 2: an illustration (the scene's `simplifies` says so).
 * Each read is tested on its own against S_MIN; the pair is kept on a transcript only if both pass, with the sum as
 * its score (F-IDX-010, Salmon 2.7.0 `mapper.rs`). X5's 270 is more than 65% of 400 and is still not kept.
 */
const PAIR = [
  { name: TXN[0], mates: [200, 200], color: TX[0] },
  { name: TXN[1], mates: [200, 200], color: TX[1] },
  { name: "X5", mates: [200, 70], color: "#c39bff" },
];
const PAIR_PERFECT = 2 * S_PERFECT; // 400
const pairOk = (p: (typeof PAIR)[number]) => p.mates.every((s) => s >= S_MIN);
const pairSum = (p: (typeof PAIR)[number]) => p.mates[0]! + p.mates[1]!;
/** Step 6: one column per read (score bars out of 200), then the pair's sum. */
const PB = { col: [220, 440], px: 0.8, h: 24, y0: 132, dy: 48, sum: 660 };
const pbx = (m: number, s: number) => PB.col[m]! + s * PB.px;

/** One read of a pair: an arrow with its name inside (colour is not the only signal). */
function PairRead({ x, y, w, dir, color, text }: { x: number; y: number; w: number; dir: 1 | -1; color: string; text: string }): ReactElement {
  const h = 20;
  const tip = 10;
  const pts =
    dir === 1
      ? `${x},${y} ${x + w - tip},${y} ${x + w},${y + h / 2} ${x + w - tip},${y + h} ${x},${y + h}`
      : `${x + w},${y} ${x + tip},${y} ${x},${y + h / 2} ${x + tip},${y + h} ${x + w},${y + h}`;
  return (
    <g>
      <polygon points={pts} fill={color} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <text x={x + w / 2} y={y + h / 2 + 5} fontSize={13} fontWeight={800} fill={INK} textAnchor="middle" fontFamily={SANS}>
        {text}
      </text>
    </g>
  );
}

export const salmon_score: SceneDef = {
  render: (L) => {
    const caseLabel = [L("d0", "no different letter"), L("d1", "1 different letter"), L("d2", "2 different letters"), L("d3", "3 different letters")];
    const runs = exactRuns(SEED_MM);
    const kept = PAIR.filter(pairOk).map((p) => p.name);
    const failed = PAIR.find((p) => !pairOk(p))!;
    return (
      <>
        <Defs />
        <g className="read">
          <Label x={SR.x0} y={30} anchor="start" size={13}>
            {fill(L("read", "a read: {n} letters"), { n: SR.len })}
          </Label>
          <rect x={sx(0)} y={SR.y} width={SR.len * SR.px} height={SR.h} rx={4} fill="#1b2650" stroke="#c8d2e8" strokeWidth={1.4} />
        </g>

        {/* the read's words as a staircase, one line per word, in each case */}
        {SC_CASES.map((mm, c) => (
          <g key={c}>
            <g className={`st st${c}`} opacity={0}>
              {exactOf(mm).map((ok, i) => (
                <line key={i} x1={sx(i) + 0.6} y1={stY(i)} x2={sx(i + KMER) - 0.6} y2={stY(i)} stroke={ok ? GOOD : BAD} strokeOpacity={ok ? 1 : 0.5} strokeWidth={1.7} />
              ))}
              {mm.map((p) => (
                <line key={p} x1={sx(p) + SR.px / 2} y1={SR.y + SR.h + 6} x2={sx(p) + SR.px / 2} y2={stY(SC_WORDS - 1) + 5} stroke="#ff6b6b" strokeWidth={1.3} strokeDasharray="3 3" />
              ))}
            </g>
            <g className={`mk mk${c}`} opacity={0}>
              {mm.map((p) => (
                <rect key={p} x={sx(p)} y={SR.y - 5} width={SR.px} height={SR.h + 10} rx={1.5} fill="#ff6b6b" />
              ))}
            </g>
          </g>
        ))}
        <g className="s0n" opacity={0}>
          <Label x={sx(KMER) + 22} y={78} anchor="start" size={12.5}>
            {fill(L("oneword", "← one word: {k} letters"), { k: KMER })}
          </Label>
          <Label x={610} y={118} size={12.5} color={MUTED}>
            {fill(L("staircase1", "{n} words: one starts at each"), { n: SC_WORDS })}
          </Label>
          <Label x={610} y={138} size={12.5} color={MUTED}>
            {fill(L("staircase2", "of the read's first {n} letters"), { n: SC_WORDS })}
          </Label>
        </g>
        <g className="noplace" opacity={0}>
          <Label x={120} y={212} anchor="start" size={13.5} color={BAD}>
            {L("noword", "no exact word:")}
          </Label>
          <Label x={120} y={234} anchor="start" size={13.5} color={BAD}>
            {L("noplace", "no place for this read")}
          </Label>
        </g>

        {/* how many exact words each case leaves */}
        {SC_CASES.map((mm, c) => {
          const n = nExact(mm);
          const y = 78 + c * 50;
          return (
            <g key={c} className={`cnt cnt${c}`} opacity={0}>
              <Label x={790} y={y} anchor="start" size={12} color={MUTED}>
                {caseLabel[c]}
              </Label>
              <Label x={790} y={y + 21} anchor="start" size={14} weight={800} color={n > 0 ? GOOD : BAD}>
                {`${fill(L("n_exact", "{n} exact words"), { n })} ${n > 0 ? "✓" : "✗"}`}
              </Label>
            </g>
          );
        })}
        <rect className="cnthi" opacity={0} x={782} y={78 + SEED_CASE * 50 - 19} width={170} height={48} rx={6} fill="none" stroke={HI} strokeWidth={1.8} />

        {/* 4 · the exact words of the two-letter case join into exact matches on T1 */}
        <g className="runs" opacity={0}>
          {runs.map(([a, b]) => (
            <g key={a}>
              <rect x={sx(a) + 0.6} y={272} width={(b - a) * SR.px - 1.2} height={12} rx={3} fill={GOOD} />
              <Label x={(sx(a) + sx(b)) / 2} y={265} size={12}>
                {fill(L("run", "{n} letters"), { n: b - a })}
              </Label>
            </g>
          ))}
          <rect x={sx(0)} y={290} width={SR.len * SR.px} height={16} rx={4} fill={shade(TX[0], -0.45)} stroke={TX[0]} strokeWidth={1.6} />
          <Label x={sx(0) - 10} y={303} anchor="end" size={14} color={TX[0]}>
            {TXN[0]}
          </Label>
          <Label x={sx(SR.len / 2)} y={336} size={12.5} color={MUTED}>
            {L("runs_note", "exact matches: the read and T1 agree letter for letter")}
          </Label>
        </g>

        {/* 5 · the whole read aligned and scored */}
        <g className="aln" opacity={0}>
          <rect x={sx(0)} y={84} width={SR.len * SR.px} height={16} rx={4} fill={shade(TX[0], -0.45)} stroke={TX[0]} strokeWidth={1.6} />
          <Label x={sx(0) - 10} y={97} anchor="end" size={14} color={TX[0]}>
            {TXN[0]}
          </Label>
          {Array.from({ length: SR.len }, (_, l) =>
            SEED_MM.includes(l) ? (
              <text key={l} x={sx(l) + SR.px / 2} y={80} fontSize={13} fontWeight={800} fill="#ff6b6b" textAnchor="middle" fontFamily={SANS}>
                ✗
              </text>
            ) : (
              <line key={l} x1={sx(l) + SR.px / 2} y1={66} x2={sx(l) + SR.px / 2} y2={79} stroke={GOOD} strokeWidth={1.3} />
            ),
          )}
          <Label x={sx(SR.len) + 12} y={74} anchor="start" size={12} color={MUTED}>
            {L("every_l", "every letter compared")}
          </Label>
          <Label x={430} y={150} size={15}>
            {fill(L("sc_m", "{n} matching letters × {p} = {s}"), { n: S_MATCH, p: `+${SCORE.match}`, s: S_MATCH * SCORE.match })}
          </Label>
          <Label x={430} y={180} size={15} color={BAD}>
            {fill(L("sc_x", "{n} mismatches × {p} = {s}"), { n: SEED_MM.length, p: `−${SCORE.mismatch}`, s: `−${SEED_MM.length * SCORE.mismatch}` })}
          </Label>
          <line x1={250} y1={194} x2={610} y2={194} stroke={MUTED} strokeWidth={1.4} />
          <Label x={430} y={224} size={17} weight={800}>
            {fill(L("sc_t", "score {s} of a perfect {p}: {pct}%"), { s: S_SCORE, p: S_PERFECT, pct: Math.round((100 * S_SCORE) / S_PERFECT) })}
          </Label>
          <Label x={430} y={258} size={15} color={GOOD}>
            {fill(L("sc_keep", "at least {k}% of perfect ({min}): kept ✓"), { k: Math.round(SCORE.keep * 100), min: S_MIN })}
          </Label>
          <Label x={430} y={306} size={13} color={MUTED}>
            {L("decides", "the words only say where to look; the alignment score decides")}
          </Label>
        </g>

        {/* 6 · a read pair at three candidates: each read is tested on its own, then the pair's bucket */}
        <g className="pair" opacity={0}>
          <Label x={48} y={36} anchor="start" size={13.5}>
            {fill(L("pair", "a read pair: read 1 and read 2, {n} letters each"), { n: SR.len })}
          </Label>
          <Label x={940} y={36} anchor="end" size={13.5}>
            {fill(L("each", "each read: perfect {p}, kept from {m}"), { p: S_PERFECT, m: S_MIN })}
          </Label>
          {[REGION.rd1, REGION.rd2].map((color, m) => (
            <g key={m}>
              <PairRead x={PB.col[m]!} y={56} w={S_PERFECT * PB.px} dir={m === 0 ? 1 : -1} color={color} text={m === 0 ? L("r1", "read 1") : L("r2", "read 2")} />
              <line x1={pbx(m, S_MIN)} y1={104} x2={pbx(m, S_MIN)} y2={PB.y0 + 2 * PB.dy + PB.h / 2 + 6} stroke={BAD} strokeWidth={1.6} strokeDasharray="5 4" />
              <Label x={pbx(m, S_MIN)} y={98} size={12.5} color={BAD}>
                {String(S_MIN)}
              </Label>
              <Label x={pbx(m, S_PERFECT)} y={98} anchor="end" size={12.5} color={MUTED}>
                {String(S_PERFECT)}
              </Label>
            </g>
          ))}
          <Label x={PB.sum + 24} y={98} size={12.5} color={MUTED}>
            {L("sum", "the pair")}
          </Label>
          {PAIR.map((p, i) => {
            const y = PB.y0 + i * PB.dy;
            const ok = pairOk(p);
            return (
              <g key={p.name}>
                <Label x={PB.col[0]! - 12} y={y + 5} anchor="end" size={14} weight={800} color={p.color}>
                  {p.name === "X5" ? L("x5", "X5: another gene") : p.name}
                </Label>
                {p.mates.map((s, m) => {
                  const pass = s >= S_MIN;
                  return (
                    <g key={m}>
                      <rect x={PB.col[m]!} y={y - PB.h / 2} width={S_PERFECT * PB.px} height={PB.h} rx={4} fill="#111a3a" stroke={LINE} strokeWidth={1} />
                      <rect x={PB.col[m]!} y={y - PB.h / 2} width={s * PB.px} height={PB.h} rx={4} fill={shade(p.color!, -0.45)} stroke={p.color} strokeWidth={1.6} />
                      <Label x={pbx(m, s) - 8} y={y + 5} anchor="end" size={13} weight={800}>
                        {String(s)}
                      </Label>
                      <Label x={pbx(m, S_PERFECT) + 14} y={y + 6} size={15} weight={800} color={pass ? GOOD : BAD}>
                        {pass ? "✓" : "✗"}
                      </Label>
                    </g>
                  );
                })}
                <Label x={PB.sum + 24} y={y + 5} size={14} weight={800} color={ok ? GOOD : BAD}>
                  {ok ? `${pairSum(p)} ✓` : `${pairSum(p)} ✗`}
                </Label>
              </g>
            );
          })}
          <Arrow x1={712} y1={PB.y0 + PB.dy / 2} x2={770} y2={PB.y0 + PB.dy / 2} color={GOOD} />
          <Box x={776} y={PB.y0 - 30} w={164} h={108} stroke={GOOD} />
          <Label x={858} y={PB.y0 - 4} size={13} color={MUTED}>
            {L("bucket", "the pair's bucket")}
          </Label>
          <Label x={858} y={PB.y0 + 44} size={20} weight={800}>
            {`{${kept.join(", ")}}`}
          </Label>
          <Label x={480} y={PB.y0 + 3 * PB.dy - 2} size={13} color={BAD}>
            {fill(L("x5why", "{name}: {a} + {b} = {s} is more than {k}% of {p}, but read 2 is below {m}: not kept"), {
              name: failed.name,
              a: failed.mates[0]!,
              b: failed.mates[1]!,
              s: pairSum(failed),
              k: Math.round(SCORE.keep * 100),
              p: PAIR_PERFECT,
              m: S_MIN,
            })}
          </Label>
          <Label x={480} y={308} size={13} color={MUTED}>
            {L("tie", "T1 and T2 fit equally well: this pair alone cannot tell them apart")}
          </Label>
          <Label x={480} y={336} size={12} color={MUTED}>
            {L("example", "example scores")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".read"), { opacity: 0, duration: 0.4 }, "s0");
    tl.to(q(".st0"), { opacity: 1, duration: 0.01 }, "s0+=0.4");
    tl.from(q(".st0 line"), { opacity: 0, duration: 0.15, stagger: 0.02 }, "s0+=0.4");
    tl.to(q(".s0n"), { opacity: 1, duration: 0.4 }, "s0+=2.0");
    tl.to(q(".cnt0"), { opacity: 1, duration: 0.4 }, "s0+=2.4");

    tl.addLabel("s1");
    tl.to(q(".s0n"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".mk1"), { opacity: 1, duration: 0.3 }, "s1+=0.2");
    tl.to(q(".st0"), { opacity: 0, duration: 0.4 }, "s1+=0.7");
    tl.to(q(".st1"), { opacity: 1, duration: 0.4 }, "s1+=0.7");
    tl.to(q(".cnt1"), { opacity: 1, duration: 0.4 }, "s1+=1.3");

    tl.addLabel("s2");
    tl.to(q(".mk1, .st1"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".mk2, .st2"), { opacity: 1, duration: 0.4 }, "s2+=0.3");
    tl.to(q(".cnt2"), { opacity: 1, duration: 0.4 }, "s2+=0.6");
    tl.to(q(".mk2, .st2"), { opacity: 0, duration: 0.3 }, "s2+=1.8");
    tl.to(q(".mk3, .st3"), { opacity: 1, duration: 0.4 }, "s2+=2.1");
    tl.to(q(".cnt3"), { opacity: 1, duration: 0.4 }, "s2+=2.4");
    tl.to(q(".noplace"), { opacity: 1, duration: 0.4 }, "s2+=2.8");

    tl.addLabel("s3");
    tl.to(q(".mk3, .st3, .noplace"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".mk2, .st2"), { opacity: 1, duration: 0.4 }, "s3+=0.3");
    tl.to(q(".cnthi"), { opacity: 1, duration: 0.3 }, "s3+=0.6");
    tl.to(q(".runs"), { opacity: 1, duration: 0.5 }, "s3+=1.1");

    tl.addLabel("s4");
    tl.to(q(".st2, .runs, .cnt, .cnthi"), { opacity: 0, duration: 0.4 }, "s4");
    tl.to(q(".aln"), { opacity: 1, duration: 0.5 }, "s4+=0.5");

    tl.addLabel("s5");
    tl.to(q(".read, .mk2, .aln"), { opacity: 0, duration: 0.4 }, "s5");
    tl.to(q(".pair"), { opacity: 1, duration: 0.5 }, "s5+=0.5");
  },
};

// ------------------------------------------------------------------ salmon_strand

/** One sequenced end of a fragment: an arrow with its name inside (colour is not the only signal). */
function ReadEnd({ x, y, w, dir, n, text, h = 18 }: { x: number; y: number; w: number; dir: 1 | -1; n: 1 | 2; text: string; h?: number }): ReactElement {
  const tip = 9;
  const pts =
    dir === 1
      ? `${x},${y} ${x + w - tip},${y} ${x + w},${y + h / 2} ${x + w - tip},${y + h} ${x},${y + h}`
      : `${x + w},${y} ${x + tip},${y} ${x},${y + h / 2} ${x + tip},${y + h} ${x + w},${y + h}`;
  return (
    <g>
      <polygon points={pts} fill={n === 1 ? REGION.rd1 : REGION.rd2} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <text x={x + w / 2 + (dir === 1 ? -3 : 3)} y={y + h / 2 + 4} fontSize={11} fontWeight={800} fill={INK} textAnchor="middle" fontFamily={SANS}>
        {text}
      </text>
    </g>
  );
}

/** A read pair on a transcript drawn left (5′) to right (3′): `first` is the read that points along the transcript. */
function Pair({ x, y, first, w, gap, r1, r2 }: { x: number; y: number; first: 1 | 2; w: number; gap: number; r1: string; r2: string }): ReactElement {
  const second = first === 1 ? 2 : 1;
  return (
    <g>
      <line x1={x + w} y1={y + 9} x2={x + w + gap} y2={y + 9} stroke="#c8d2e8" strokeWidth={1.6} strokeDasharray="3 4" />
      <ReadEnd x={x} y={y} w={w} dir={1} n={first} text={first === 1 ? r1 : r2} />
      <ReadEnd x={x + w + gap} y={y} w={w} dir={-1} n={second} text={second === 1 ? r1 : r2} />
    </g>
  );
}

function SenseArrow({ x1, x2, y, width = 6 }: { x1: number; x2: number; y: number; width?: number }): ReactElement {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2 - width} y2={y} stroke="#e9f6ef" strokeWidth={width} strokeLinecap="round" />
      <polygon points={`${x2 + width},${y} ${x2 - width * 1.2},${y - width * 1.5} ${x2 - width * 1.2},${y + width * 1.5}`} fill="#e9f6ef" />
    </g>
  );
}

const SC0 = 80;
const SCW = 800;
const pct = (p: number) => SC0 + (SCW * p) / 100;

export const salmon_strand: SceneDef = {
  legend: (L) => [
    { color: REGION.rd1, label: L("r1", "read 1") },
    { color: REGION.rd2, label: L("r2", "read 2") },
  ],
  render: (L) => {
    const r1 = L("r1", "read 1");
    const r2 = L("r2", "read 2");
    // real counts of the practice sample (lib_format_counts.json): kept in the YAML labels
    const nSense = num(L("n_sense", "91,479"));
    const nAnti = num(L("n_anti", "1,743,939"));
    const share = (100 * nSense) / (nSense + nAnti);
    const shareTxt = share.toFixed(1);
    const verdict =
      share >= 80
        ? L("v_fwd", "{pct}% → forward-stranded → library type ISF")
        : share <= 20
          ? L("v_rev", "{pct}% → reverse-stranded → library type ISR")
          : share >= 45 && share <= 55
            ? L("v_un", "{pct}% → unstranded → library type IU")
            : L("v_und", "{pct}% → undetermined → treated as unstranded (IU)");
    const zones: Array<{ a: number; b: number; label: string; fillColor: string; stroke: string }> = [
      { a: 0, b: 20, label: L("z_rev", "reverse-stranded (ISR)"), fillColor: shade(REGION.rd2, -0.45), stroke: REGION.rd2 },
      { a: 20, b: 45, label: L("z_und", "undetermined"), fillColor: "url(#ix-hatch)", stroke: "#6b78a8" },
      { a: 45, b: 55, label: L("z_un", "unstranded (IU)"), fillColor: "#5a6996", stroke: "#dfe8ff" },
      { a: 55, b: 80, label: L("z_und", "undetermined"), fillColor: "url(#ix-hatch)", stroke: "#6b78a8" },
      { a: 80, b: 100, label: L("z_fwd", "forward-stranded (ISF)"), fillColor: shade(REGION.rd1, -0.5), stroke: REGION.rd1 },
    ];
    const mx = pct(share);
    return (
      <>
        <Defs />
        <defs>
          <pattern id="ix-hatch" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={8} height={8} fill="#141d3d" />
            <line x1={0} y1={0} x2={0} y2={8} stroke="#6b78a8" strokeWidth={2} />
          </pattern>
        </defs>

        {/* the question: where does read 1 lie? */}
        <g className="intro">
          <g className="in">
            <Label x={480} y={26} size={13}>
              {L("mrna", "an mRNA: a copy of the gene's sense strand")}
            </Label>
            <SenseArrow x1={240} x2={700} y={48} width={7} />
            <Label x={228} y={53} anchor="end" size={12.5} color={MUTED}>
              5′
            </Label>
            <Label x={716} y={53} anchor="start" size={12.5} color={MUTED}>
              3′
            </Label>
          </g>
          {[
            { y: 84, first: 1 as const, name: L("t_fwd", "forward-stranded (ISF)"), what: L("w_fwd", "read 1 on the sense strand") },
            { y: 134, first: 2 as const, name: L("t_rev", "reverse-stranded (ISR)"), what: L("w_rev", "read 1 on the opposite strand") },
          ].map((row) => (
            <g key={row.y} className="in">
              <Label x={222} y={row.y + 14} anchor="end" size={13}>
                {row.name}
              </Label>
              <Pair x={240} y={row.y} first={row.first} w={120} gap={220} r1={r1} r2={r2} />
              <Label x={718} y={row.y + 14} anchor="start" size={12.5} color={MUTED}>
                {row.what}
              </Label>
            </g>
          ))}
          <g className="in">
            <Label x={222} y={198} anchor="end" size={13}>
              {L("t_un", "unstranded (IU)")}
            </Label>
            <Pair x={240} y={184} first={1} w={70} gap={70} r1={r1} r2={r2} />
            <Pair x={490} y={184} first={2} w={70} gap={70} r1={r1} r2={r2} />
            <Label x={718} y={198} anchor="start" size={12.5} color={MUTED}>
              {L("w_un", "both kinds, about half each")}
            </Label>
          </g>
          <g className="in">
            <Label x={480} y={262} size={15}>
              {L("question", "Which library type is this sample? Salmon must know before it counts.")}
            </Label>
            <Label x={480} y={290} size={11.5} color={MUTED}>
              {L("ends", "read 1 and read 2 are the two ends of one fragment; they point towards each other")}
            </Label>
          </g>
        </g>

        {/* map with library type A, no counting */}
        <g className="flow" opacity={0}>
          <FileIcon x={50} y={26} name="…_1_val_1.fq.gz" color={REGION.rd1} />
          <FileIcon x={150} y={26} name="…_2_val_2.fq.gz" color={REGION.rd2} />
        </g>
        <g className="flow" opacity={0}>
          <Arrow x1={232} y1={52} x2={278} y2={52} />
          <Box x={288} y={18} w={330} h={76} stroke={GOOD} />
          <Label x={453} y={40} size={13.5}>
            {L("maps", "Salmon maps the read pairs")}
          </Label>
          <Label x={453} y={60} size={12}>
            {L("typeA", "library type A: find it automatically")}
          </Label>
          <Label x={453} y={80} size={12}>
            {L("nocount", "map only, no counting yet")}
          </Label>
        </g>
        <g className="flow" opacity={0}>
          <Arrow x1={628} y1={52} x2={674} y2={52} />
          <FileIcon x={740} y={26} name="lib_format_counts.json" color="#ffd166" />
        </g>

        <Label x={480} y={190} size={14} className="s1note" opacity={0}>
          {L("s1note", "Salmon looks at where each read pair maps, and at which read points along the transcript")}
        </Label>

        {/* the two counts */}
        {[
          { x: 60, first: 1 as const, what: L("w_fwd", "read 1 on the sense strand"), n: nSense },
          { x: 500, first: 2 as const, what: L("w_rev", "read 1 on the opposite strand"), n: nAnti },
        ].map((c) => (
          <g key={c.x} className="cnt" opacity={0}>
            <Box x={c.x} y={110} w={400} h={64} />
            <SenseArrow x1={c.x + 16} x2={c.x + 150} y={124} width={3} />
            <Pair x={c.x + 14} y={138} first={c.first} w={58} gap={24} r1={r1} r2={r2} />
            <Label x={c.x + 176} y={134} anchor="start" size={12.5}>
              {c.what}
            </Label>
            {/* one text run, so the unit follows the number whatever its width (a 6-digit count overlapped it) */}
            <Label x={c.x + 176} y={160} anchor="start" size={17}>
              {fmt(c.n)}
              <tspan dx={8} fontSize={textSize(12)} fill={MUTED}>
                {L("fragments", "fragments")}
              </tspan>
            </Label>
          </g>
        ))}
        <Label x={480} y={199} size={13.5} className="sharef" opacity={0}>
          {`${L("share", "share with read 1 on the sense strand")}: ${fmt(nSense)} ÷ (${fmt(nSense)} + ${fmt(nAnti)}) = ${shareTxt}%`}
        </Label>

        {/* the scale */}
        <g className="scale" opacity={0}>
          {zones.map((z, i) => (
            <g key={i}>
              <rect x={pct(z.a)} y={238} width={pct(z.b) - pct(z.a)} height={24} fill={z.fillColor} stroke={z.stroke} strokeWidth={1.6} />
              <Label x={(pct(z.a) + pct(z.b)) / 2} y={229} size={12} color={z.stroke === "#6b78a8" ? MUTED : TEXT}>
                {z.label}
              </Label>
            </g>
          ))}
          {[0, 20, 45, 55, 80, 100].map((p) => (
            <g key={p}>
              <line x1={pct(p)} y1={262} x2={pct(p)} y2={268} stroke="#c8d2e8" strokeWidth={1.4} />
              <Label x={pct(p)} y={282} size={11.5} color="#c8d2e8">
                {`${p}%`}
              </Label>
            </g>
          ))}
          {/* centred under the scale, unless the sample's marker arrow would cross it there */}
          <Label x={Math.abs(mx - pct(50)) > 120 ? pct(50) : SC0} y={303} anchor={Math.abs(mx - pct(50)) > 120 ? "middle" : "start"} size={11} color={MUTED}>
            {L("rule", "thresholds used by nf-core/rnaseq")}
          </Label>
          <Label x={SC0 + SCW} y={303} anchor="end" size={11} color={MUTED}>
            {L("und_note", "undetermined: treated as unstranded")}
          </Label>
        </g>

        {/* the real result */}
        <g className="mark" opacity={0}>
          <line x1={mx} y1={233} x2={mx} y2={267} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
          <circle cx={mx} cy={250} r={5.5} fill="#ffffff" stroke={INK} strokeWidth={1.4} />
        </g>
        <g className="verdict" opacity={0}>
          <Arrow x1={mx} y1={312} x2={mx} y2={272} color="#ffffff" />
          <Label x={480} y={329} size={14.5} color={GOOD}>
            {`${L("sample", "practice sample HM27_sensitive_rep1")}: ${fill(verdict, { pct: shareTxt })}`}
          </Label>
          <Label x={480} y={349} size={11.5} color={MUTED}>
            {L("kit", "these libraries were made with a stranded kit")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".in"), { opacity: 0, duration: 0.5, stagger: 0.7 }, "s0");

    tl.addLabel("s1");
    tl.to(q(".intro"), { opacity: 0, duration: 0.4 }, "s1");
    tl.to(q(".flow"), { opacity: 1, duration: 0.5, stagger: 0.8 }, "s1+=0.5");

    tl.to(q(".s1note"), { opacity: 1, duration: 0.5 }, "s1+=3.0");

    tl.addLabel("s2");
    tl.to(q(".s1note"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".cnt"), { opacity: 1, duration: 0.5, stagger: 0.8 }, "s2+=0.3");
    tl.to(q(".sharef"), { opacity: 1, duration: 0.5 }, "s2+=2.1");

    tl.addLabel("s3");
    tl.to(q(".scale"), { opacity: 1, duration: 0.7 }, "s3");

    tl.addLabel("s4");
    tl.fromTo(q(".mark"), { x: pct(0) - pct(50) }, { x: 0, opacity: 1, duration: 1.2, ease: "power2.out" }, "s4");
    tl.to(q(".verdict"), { opacity: 1, duration: 0.5 }, "s4+=1.3");
  },
};

// ------------------------------------------------------------------ salmon_em

/** The class's four buckets: which transcripts the fragments fit, and how many fragments (400 in all). */
const BUCKETS: Array<{ set: number[]; n: number }> = [
  { set: [0], n: 39 },
  { set: [1], n: 22 },
  { set: [0, 1], n: 113 },
  { set: [0, 1, 2], n: 226 },
];
const N_FRAG = BUCKETS.reduce((t, b) => t + b.n, 0);
const FRAG_LEN = 250;

/** One EM round: coverage = guess ÷ effective length; each bucket is shared by coverage; the pieces are added up. */
function emRound(guess: number[]): { cov: number[]; parts: number[][]; out: number[] } {
  const cov = guess.map((a, i) => a / TOY[i]!.eff);
  const out = [0, 0, 0];
  const parts = BUCKETS.map((b) => {
    const sum = b.set.reduce((t, i) => t + cov[i]!, 0);
    return b.set.map((i) => {
      const p = (b.n * cov[i]!) / sum;
      out[i]! += p;
      return p;
    });
  });
  return { cov, parts, out };
}
const LAST_ROUND = 80;
const EM = (() => {
  const rounds: number[][] = [[N_FRAG / 3, N_FRAG / 3, N_FRAG / 3]];
  const first = emRound(rounds[0]!);
  for (let r = 1; r <= LAST_ROUND; r++) rounds.push(emRound(rounds[r - 1]!).out);
  return { rounds, first, covEnd: rounds[LAST_ROUND]!.map((a, i) => a / TOY[i]!.eff) };
})();
const f1 = (n: number) => n.toFixed(1);
const f3 = (n: number) => n.toFixed(3);

const TPX = 0.12; // pixels per letter for the transcripts
const TROW = [58, 92, 126];
const BX = 604; // left edge of the bucket bars
const BPX = 1.1; // pixels per fragment
const brow = (i: number) => 40 + i * 33;
const ROWY = [246, 270, 294];
const COL = { name: 36, start: 104, eff: 180, cov: 262, r1: 362, r2: 438, r3: 514, dots: 572, end: 634, eff2: 720, cov2: 804, mol: 892 };

export const salmon_em: SceneDef = {
  legend: () => TXN.map((n, i) => ({ color: TX[i]!, label: n })),
  render: (L) => {
    const head = (x: number, a: string, b?: string): ReactNode => (
      <g>
        {b !== undefined && (
          <Label x={x} y={210} size={11} color={MUTED}>
            {a}
          </Label>
        )}
        <Label x={x} y={223} size={11} color={MUTED}>
          {b ?? a}
        </Label>
      </g>
    );
    const setName = (set: number[]) => `{${set.map((i) => TXN[i]).join(",")}}`;
    return (
      <>
        <Defs />
        <defs>
          <pattern id="ix-nostart" width={6} height={6} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width={6} height={6} fill="#0b1020" fillOpacity={0.75} />
            <line x1={0} y1={0} x2={0} y2={6} stroke="#f2f5ff" strokeWidth={1.6} />
          </pattern>
        </defs>

        {/* the three transcripts, to scale */}
        <Label x={318} y={40} size={11} color={MUTED} className="tx">
          {L("letters", "letters")}
        </Label>
        {TOY.map((t, i) => (
          <g key={i} className="tx">
            <Label x={42} y={TROW[i]! + 14} anchor="end" size={14} color={TX[i]}>
              {TXN[i]}
            </Label>
            <rect x={50} y={TROW[i]} width={t.len * TPX} height={18} rx={3} fill={shade(TX[i]!, -0.3)} stroke={TX[i]} strokeWidth={1.5} />
            <rect className="hatch" opacity={0} x={50 + t.eff * TPX} y={TROW[i]! + 1} width={FRAG_LEN * TPX - 1} height={16} rx={2} fill="url(#ix-nostart)" />
            <Label x={318} y={TROW[i]! + 14} size={12.5}>
              {fmt(t.len)}
            </Label>
          </g>
        ))}
        <g className="intube">
          <Label x={398} y={40} size={11} color={MUTED}>
            {L("tube", "in the tube")}
          </Label>
          {TOY.map((t, i) => (
            <Label key={i} x={398} y={TROW[i]! + 14} size={12.5}>
              {`× ${t.mol}`}
            </Label>
          ))}
          <Label x={30} y={166} anchor="start" size={11.5} color={MUTED}>
            {L("tube1", "the tube holds T1 : T2 : T3 = 1 : 1 : 2 molecules")}
          </Label>
          <Label x={30} y={183} anchor="start" size={11.5} color={MUTED}>
            {L("tube2", "Salmon does not know this: it only sees the fragments")}
          </Label>
        </g>
        <g className="efl" opacity={0}>
          <Label x={398} y={40} size={11} color="#ffe58a">
            {L("eff", "effective length")}
          </Label>
          {TOY.map((t, i) => (
            <Label key={i} x={398} y={TROW[i]! + 14} size={12.5} color="#ffe58a">
              {fmt(t.eff)}
            </Label>
          ))}
          <Label x={30} y={166} anchor="start" size={11.5} color={MUTED}>
            {L("eff1", "toy fragments are 250 letters long, so none can start")}
          </Label>
          <Label x={30} y={183} anchor="start" size={11.5} color={MUTED}>
            {L("eff2", "in the last 250 letters of a transcript (hatched)")}
          </Label>
        </g>

        {/* the buckets */}
        <Label x={700} y={26} size={12} className="bk">
          {L("buckets", "400 fragments, sorted by the transcripts they fit")}
        </Label>
        {BUCKETS.map((b, bi) => {
          const y = brow(bi);
          let px = BX;
          const pctTxt = EM.first.parts[bi]!.map((p) => Math.round((100 * p) / b.n)).join(" · ") + "%";
          return (
            <g key={bi} className="bk">
              <Box x={470} y={y} w={96} h={24} rx={7} />
              <Label x={518} y={y + 17} size={13}>
                {setName(b.set)}
              </Label>
              <Label x={596} y={y + 17} anchor="end" size={13.5}>
                {b.n}
              </Label>
              <rect className="plain" x={BX} y={y + 1} width={b.n * BPX} height={22} rx={3} fill="#5a6996" stroke="#c8d2e8" strokeWidth={1.4} />
              <g className={`pc pc${bi}`} opacity={0}>
                {b.set.map((ti, k) => {
                  const p = EM.first.parts[bi]![k]!;
                  const x0 = px;
                  px += p * BPX;
                  return (
                    <g key={ti}>
                      <rect x={x0} y={y + 1} width={p * BPX} height={22} fill={shade(TX[ti]!, -0.4)} stroke={TX[ti]} strokeWidth={1.4} />
                      {b.set.length > 1 && (
                        <Label x={x0 + (p * BPX) / 2} y={y + 16} size={10.5}>
                          {`${TXN[ti]} ${f1(p)}`}
                        </Label>
                      )}
                    </g>
                  );
                })}
                <Label x={BX + b.n * BPX + 8} y={y + 16} anchor="start" size={10.5} color={b.set.length > 1 ? MUTED : TEXT}>
                  {b.set.length > 1 ? pctTxt : fill(L("all_to", "all {n} to {t}"), { n: b.n, t: TXN[b.set[0]!]! })}
                </Label>
              </g>
            </g>
          );
        })}
        <Label x={470} y={182} anchor="start" size={11.5} color={MUTED} className="pcnote" opacity={0}>
          {L("pcnote", "round 1: each shared bucket is split in proportion to the coverages")}
        </Label>
        <g className="note0">
          <Label x={480} y={252} size={15}>
            {L("ambig", "339 of the 400 fragments fit more than one transcript")}
          </Label>
          <Label x={480} y={278} size={12} color={MUTED}>
            {L("t3none", "T3 has no fragment that fits only T3")}
          </Label>
        </g>
        <Label x={480} y={252} size={14} className="note1" opacity={0}>
          {L("ratio", "one T1 molecule gives 1,750 ÷ 650 = 2.7 times as many fragments as one T3 molecule")}
        </Label>

        {/* the rounds, as a table */}
        <g className="tb0" opacity={0}>
          <line x1={24} y1={194} x2={936} y2={194} stroke={LINE} strokeWidth={1.2} />
          {TXN.map((n, i) => (
            <Label key={n} x={COL.name} y={ROWY[i]!} anchor="start" size={14} color={TX[i]}>
              {n}
            </Label>
          ))}
          {head(COL.start, L("h_start1", "starting"), L("h_start2", "guess"))}
          {EM.rounds[0]!.map((v, i) => (
            <Label key={i} x={COL.start} y={ROWY[i]!} size={13}>
              {f1(v)}
            </Label>
          ))}
        </g>
        <g className="tb1" opacity={0}>
          {head(COL.eff, L("h_eff1", "÷ effective"), L("h_eff2", "length"))}
          {TOY.map((t, i) => (
            <Label key={i} x={COL.eff} y={ROWY[i]!} size={13} color="#ffe58a">
              {`÷ ${fmt(t.eff)}`}
            </Label>
          ))}
        </g>
        <g className="tb2" opacity={0}>
          {head(COL.cov, L("h_cov", "= coverage"))}
          {EM.first.cov.map((v, i) => (
            <Label key={i} x={COL.cov} y={ROWY[i]!} size={13}>
              {`= ${f3(v)}`}
            </Label>
          ))}
        </g>
        <Label x={36} y={326} anchor="start" size={11.5} color={MUTED} className="covdef" opacity={0}>
          {L("covdef", "coverage = fragments ÷ effective length: fragments per place where one can start")}
        </Label>
        <g className="tr1" opacity={0}>
          {head(COL.r1, `${L("round", "round")} 1`)}
          {EM.rounds[1]!.map((v, i) => (
            <g key={i}>
              <Arrow x1={COL.cov + 36} y1={ROWY[i]! - 5} x2={COL.r1 - 26} y2={ROWY[i]! - 5} width={1.6} />
              <Label x={COL.r1} y={ROWY[i]!} size={13.5} color={GOOD}>
                {f1(v)}
              </Label>
            </g>
          ))}
        </g>
        <g className="sums" opacity={0}>
          {head(COL.r1 + 100, L("h_sum", "= its pieces, added up"))}
          {TXN.map((_, ti) => {
            const pieces = BUCKETS.flatMap((b, bi) => (b.set.includes(ti) ? [b.set.length > 1 ? f1(EM.first.parts[bi]![b.set.indexOf(ti)]!) : String(b.n)] : []));
            return (
              <Label key={ti} x={COL.r1 + 30} y={ROWY[ti]!} anchor="start" size={12.5} color={MUTED}>
                {`= ${pieces.join(" + ")}`}
              </Label>
            );
          })}
        </g>
        {[
          { c: "tr2", x: COL.r2, r: 2 },
          { c: "tr3", x: COL.r3, r: 3 },
          { c: "tr9", x: COL.end, r: LAST_ROUND },
        ].map((col) => (
          <g key={col.c} className={`chain ${col.c}`} opacity={0}>
            {head(col.x, `${L("round", "round")} ${col.r}`)}
            {EM.rounds[col.r]!.map((v, i) => (
              <Label key={i} x={col.x} y={ROWY[i]!} size={13.5} color={col.r === LAST_ROUND ? GOOD : TEXT}>
                {f1(v)}
              </Label>
            ))}
          </g>
        ))}
        <g className="chain trd" opacity={0}>
          {ROWY.map((y) => (
            <Label key={y} x={COL.dots} y={y} size={13.5} color={MUTED}>
              …
            </Label>
          ))}
        </g>
        <rect className="chain trbox" opacity={0} x={COL.end - 32} y={228} width={64} height={74} rx={8} fill="none" stroke={GOOD} strokeWidth={1.6} />
        <Label x={480} y={347} size={12} className="stop" opacity={0}>
          {L("stop", "the changes shrink every round; by round 80 the answer gives itself back")}
        </Label>

        {/* the check: back to molecules */}
        <g className="fin" opacity={0}>
          {head(COL.eff2, L("h_eff1", "÷ effective"), L("h_eff2", "length"))}
          {TOY.map((t, i) => (
            <Label key={i} x={COL.eff2} y={ROWY[i]!} size={13} color="#ffe58a">
              {`÷ ${fmt(t.eff)}`}
            </Label>
          ))}
        </g>
        <g className="fin" opacity={0}>
          {head(COL.cov2, L("h_cov", "= coverage"))}
          {EM.covEnd.map((v, i) => (
            <Label key={i} x={COL.cov2} y={ROWY[i]!} size={13}>
              {`= ${f3(v)}`}
            </Label>
          ))}
        </g>
        <g className="fin" opacity={0}>
          {head(COL.mol, L("tube", "in the tube"))}
          {TOY.map((t, i) => (
            <Label key={i} x={COL.mol} y={ROWY[i]!} size={13.5} color={GOOD}>
              {`× ${t.mol}`}
            </Label>
          ))}
        </g>
        <g className="fin" opacity={0}>
          <Label x={480} y={326} size={13.5} color={GOOD}>
            {`${EM.covEnd.map(f3).join(" : ")} ≈ 1 : 1 : 2, ${L("truth", "the molecules in the tube")}`}
          </Label>
          <Label x={480} y={347} size={12}>
            {L("numreads", "the final numbers are what Salmon reports as NumReads in quant.sf")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".tx"), { opacity: 0, duration: 0.4, stagger: 0.15 }, "s0");
    tl.from(q(".intube"), { opacity: 0, duration: 0.5 }, "s0+=0.8");
    tl.from(q(".bk"), { opacity: 0, duration: 0.4, stagger: 0.35 }, "s0+=1.5");
    tl.from(q(".note0"), { opacity: 0, duration: 0.5 }, "s0+=3.4");

    tl.addLabel("s1");
    tl.to(q(".intube, .note0"), { opacity: 0, duration: 0.3 }, "s1");
    tl.to(q(".hatch"), { opacity: 1, duration: 0.4, stagger: 0.2 }, "s1+=0.4");
    tl.to(q(".efl"), { opacity: 1, duration: 0.5 }, "s1+=1.2");
    tl.to(q(".note1"), { opacity: 1, duration: 0.5 }, "s1+=2.2");

    tl.addLabel("s2");
    tl.to(q(".note1"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".tb0"), { opacity: 1, duration: 0.5 }, "s2+=0.3");
    tl.to(q(".tb1"), { opacity: 1, duration: 0.5 }, "s2+=1.3");
    tl.to(q(".tb2, .covdef"), { opacity: 1, duration: 0.5 }, "s2+=2.2");

    tl.addLabel("s3");
    tl.to(q(".plain"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".pc"), { opacity: 1, duration: 0.4, stagger: 0.5 }, "s3+=0.2");
    tl.to(q(".pcnote"), { opacity: 1, duration: 0.4 }, "s3+=1.8");
    tl.to(q(".sums"), { opacity: 1, duration: 0.5 }, "s3+=2.4");
    tl.to(q(".tr1"), { opacity: 1, duration: 0.5 }, "s3+=3.0");

    tl.addLabel("s4");
    tl.to(q(".sums"), { opacity: 0, duration: 0.3 }, "s4");
    tl.to(q(".tr2"), { opacity: 1, duration: 0.4 }, "s4+=0.4");
    tl.to(q(".tr3"), { opacity: 1, duration: 0.4 }, "s4+=1.0");
    tl.to(q(".trd"), { opacity: 1, duration: 0.4 }, "s4+=1.6");
    tl.to(q(".tr9, .trbox"), { opacity: 1, duration: 0.5 }, "s4+=2.2");
    tl.to(q(".stop"), { opacity: 1, duration: 0.5 }, "s4+=2.8");

    tl.addLabel("s5");
    tl.to(q(".stop, .covdef"), { opacity: 0, duration: 0.3 }, "s5");
    tl.to(q(".fin"), { opacity: 1, duration: 0.5, stagger: 0.7 }, "s5+=0.3");
  },
};

// ------------------------------------------------------------------ salmon_isoforms

/** The gene model of this scene: narrower than salmon_words' so that the notes fit on the right. */
const IPX = 0.3;
const IEX: Record<ExonId, number> = { E1: 90, E2: 220, E3: 290, E4: 450 };
const IROW = [34, 58, 82];
const FRAG_C = "#c8d2e8";
const LANE0 = 112;
const LANE = 11;
type Piece = { e: ExonId; from: number; to: number };
/** The exon pieces of a toy fragment that starts `at` letters into transcript `t` (FRAG_LEN letters long). */
function piecesOf(t: number, at: number): Piece[] {
  const out: Piece[] = [];
  let off = 0;
  for (const [e, n] of TOY[t]!.exons) {
    const from = Math.max(at, off);
    const to = Math.min(at + FRAG_LEN, off + n);
    if (from < to) out.push({ e, from: from - off, to: to - off });
    off += n;
  }
  return out;
}
/** Can transcript `u` have made a fragment with these pieces? Its exons must follow each other in `u`,
 *  each piece must lie inside `u`'s part of its exon (T3 has only the first 400 letters of E4), and a
 *  junction inside the fragment must join one exon's end to the next exon's start. */
function fitsTx(pieces: Piece[], u: number): boolean {
  const ex = TOY[u]!.exons;
  const k = ex.findIndex(([e]) => e === pieces[0]!.e);
  if (k < 0) return false;
  return pieces.every((p, i) => {
    const x = ex[k + i];
    if (!x || x[0] !== p.e || p.to > x[1]) return false;
    if (i < pieces.length - 1 && p.to !== x[1]) return false;
    return i === 0 || p.from === 0;
  });
}
/** The 40 drawn fragments (one for every 10 of the class's 400): transcript and start letter. The
 *  transcripts each one fits are computed from the exons, never typed; a = T1 only (E2), b = T2 only
 *  (E1 joined to E3), c = T1 or T2 (past T3's end of E4), d = all three (inside E3). */
const ISO_DRAWN: Array<{ t: number; at: number; ex?: "a" | "b" | "c" | "d" }> = [
  ...[180, 290, 400, 500].map((at) => ({ t: 0, at, ex: at === 400 ? ("a" as const) : undefined })),
  ...[220, 330].map((at) => ({ t: 1, at, ex: at === 330 ? ("b" as const) : undefined })),
  ...[[0, 0], [1, 40], [0, 90], [1, 140], [0, 1300], [1, 1150], [0, 1400], [1, 1300], [0, 1560], [1, 1460], [0, 1720]].map(([t, at]) => ({ t: t!, at: at!, ex: at === 1560 ? ("c" as const) : undefined })),
  ...[0, 25, 55, 80, 110, 140, 165, 195, 225, 250, 280, 305, 335, 360, 390, 420, 450, 480, 510, 540, 575, 610, 640].map((at) => ({ t: 2, at, ex: at === 110 ? ("d" as const) : undefined })),
];
const EX_LANE: Record<string, number> = { a: 0, d: 2, c: 4, b: 5 };
const BOXX = [52, 277, 502, 727];
const BOXW = 200;
const CHIP_W = 18;
export const ISO_FRAGS = (() => {
  const frags = ISO_DRAWN.map((f, i) => {
    const pieces = piecesOf(f.t, f.at);
    const first = pieces[0]!;
    const last = pieces[pieces.length - 1]!;
    const fit = [0, 1, 2].filter((u) => fitsTx(pieces, u));
    return { ...f, i, pieces, fit, bucket: BUCKETS.findIndex((b) => b.set.join() === fit.join()), left: IEX[first.e] + first.from * IPX, right: IEX[last.e] + last.to * IPX, lane: -1, chip: { x: 0, y: 0 }, order: 0 };
  });
  // each fragment's mark in its bucket's box, bucket by bucket and from left to right
  const seen = BUCKETS.map(() => 0);
  [...frags].sort((a, b) => a.bucket - b.bucket || a.left - b.left || a.i - b.i).forEach((f, n) => {
    const k = seen[f.bucket]!++;
    f.chip = { x: BOXX[f.bucket]! + 12 + (k % 8) * 22, y: 268 + Math.floor(k / 8) * 11 };
    f.order = n;
  });
  // pack into lanes: the examples where they are easy to point at, then the rest from left to right
  const lanes: Array<Array<[number, number]>> = [];
  const free = (l: number, a: number, b: number) => (lanes[l] ?? []).every(([x, y]) => b + 5 <= x || a >= y + 5);
  const put = (f: (typeof frags)[number], l: number) => {
    (lanes[l] ??= []).push([f.left, f.right]);
    f.lane = l;
  };
  frags.filter((f) => f.ex).forEach((f) => put(f, EX_LANE[f.ex!]!));
  [...frags].filter((f) => !f.ex).sort((a, b) => a.left - b.left || a.i - b.i).forEach((f) => {
    let l = 0;
    while (!free(l, f.left, f.right)) l++;
    put(f, l);
  });
  return frags;
})();
/** Salmon's final estimates for the toy (the EM of salmon_em), rounded so that they add up to the 400 fragments. */
const ISO_EST = EM.rounds[LAST_ROUND]!.map((v) => Math.round(v));
const ISO_OWN = TXN.map((_, ti) => BUCKETS.find((b) => b.set.length === 1 && b.set[0] === ti)?.n ?? 0);
const BAR0 = 150;
const BPX2 = 2;
const BARY = [246, 276, 306];
const GENE0 = 80;
const barX = (ti: number) => GENE0 + ISO_EST.slice(0, ti).reduce((t, v) => t + v * BPX2, 0);

export const salmon_isoforms: SceneDef = {
  legend: () => TXN.map((n, i) => ({ color: TX[i]!, label: n })),
  render: (L) => {
    const and = L("and", "and");
    const list = (ns: readonly string[]) => (ns.length < 2 ? ns.join("") : `${ns.slice(0, -1).join(", ")} ${and} ${ns[ns.length - 1]}`);
    const fitText = (set: number[], only: string, some: string) => (set.length === 1 ? fill(only, { t: TXN[set[0]!]! }) : fill(some, { list: list(set.map((i) => TXN[i]!)) }));
    const exs = ISO_FRAGS.filter((f) => f.ex).sort((a, b) => a.ex!.localeCompare(b.ex!));
    const ambig = BUCKETS.filter((b) => b.set.length > 1).reduce((t, b) => t + b.n, 0);
    const laneY = (l: number) => LANE0 + l * LANE;
    return (
      <>
        <Defs />
        <defs>
          {TX.map((c, i) => (
            <pattern key={i} id={`iso-st${i}`} width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width={7} height={7} fill={shade(c, -0.55)} />
              <line x1={0} y1={0} x2={0} y2={7} stroke={c} strokeWidth={2.6} />
            </pattern>
          ))}
        </defs>

        {/* the gene: three transcripts, exon by exon */}
        {(Object.keys(IEX) as ExonId[]).map((e) => (
          <Label key={e} x={IEX[e] + (EXON[e] * IPX) / 2} y={22} size={11.5} color={MUTED} className="ig">
            {e}
          </Label>
        ))}
        {TOY.map((t, ti) => {
          const y = IROW[ti]!;
          const last = t.exons[t.exons.length - 1]!;
          return (
            <g key={ti} className="ig">
              <Label x={78} y={y + 13} anchor="end" size={13.5} color={TX[ti]}>
                {TXN[ti]}
              </Label>
              <line x1={IEX[t.exons[0]![0]]} y1={y + 8} x2={IEX[last[0]] + last[1] * IPX} y2={y + 8} stroke={TX[ti]} strokeWidth={2} />
              {t.exons.map(([e, n]) => (
                <rect key={e} x={IEX[e]} y={y} width={n * IPX} height={16} rx={3} fill={shade(TX[ti]!, -0.35)} stroke={TX[ti]} strokeWidth={1.5} />
              ))}
            </g>
          );
        })}
        <g className="uq">
          <rect x={IEX.E2 - 4} y={IROW[0]! - 4} width={EXON.E2 * IPX + 8} height={24} rx={5} fill="none" stroke="#ffd84d" strokeWidth={1.6} strokeDasharray="5 4" />
          <Label x={736} y={IROW[0]! + 13} anchor="start" size={11.5} color="#ffe58a">
            {L("uq1", "E2 is only in T1")}
          </Label>
        </g>
        <g className="uq">
          <rect x={IEX.E1 + EXON.E1 * IPX - 4} y={IROW[1]! - 4} width={IEX.E3 - IEX.E1 - EXON.E1 * IPX + 8} height={24} rx={5} fill="none" stroke="#ffd84d" strokeWidth={1.6} strokeDasharray="5 4" />
          <Label x={736} y={IROW[1]! + 13} anchor="start" size={11.5} color="#ffe58a">
            {L("uq2", "only T2 joins E1 to E3")}
          </Label>
        </g>
        <Label x={736} y={IROW[2]! + 13} anchor="start" size={11.5} color={MUTED} className="uq">
          {L("uq3", "T3 has nothing of its own")}
        </Label>

        {/* sorted by the transcripts they fit (drawn under the fragments that fly into them) */}
        {BUCKETS.map((b, bi) => (
          <g key={bi} className="box" opacity={0}>
            <Box x={BOXX[bi]!} y={238} w={BOXW} h={66} rx={8} />
            <Label x={BOXX[bi]! + 12} y={257} anchor="start" size={11.5}>
              {fitText(b.set, L("fit_only", "fit only {t}"), L("fit_some", "fit {list}"))}
            </Label>
            <Label x={BOXX[bi]! + BOXW - 12} y={257} anchor="end" size={13.5} color="#ffe58a">
              {b.n}
            </Label>
          </g>
        ))}
        {ISO_FRAGS.map((f) => (
          <rect key={f.i} className={`chip chip${f.i}`} opacity={0} x={f.chip.x} y={f.chip.y} width={CHIP_W} height={7} rx={2} fill={f.ex ? "#f2f5ff" : FRAG_C} />
        ))}

        {/* the fragments, where they lie on the gene */}
        {ISO_FRAGS.map((f) => {
          const y = laneY(f.lane);
          return (
            <g key={f.i} className={`fr fr${f.i} ${f.ex ? "fr-x" : "fr-o"}`} opacity={0}>
              {f.pieces.map((p, k) => {
                const x = IEX[p.e] + p.from * IPX;
                const next = f.pieces[k + 1];
                return (
                  <g key={k}>
                    <rect x={x} y={y} width={(p.to - p.from) * IPX} height={7} rx={2} fill={f.ex ? "#f2f5ff" : FRAG_C} />
                    {next && <line x1={x + (p.to - p.from) * IPX} y1={y + 3.5} x2={IEX[next.e] + next.from * IPX} y2={y + 3.5} stroke={f.ex ? "#f2f5ff" : FRAG_C} strokeWidth={1.4} strokeDasharray="2 3" />}
                  </g>
                );
              })}
            </g>
          );
        })}
        {exs.map((f) => (
          <Tag key={f.ex} x={f.left - 15} y={laneY(f.lane) + 10} text={f.ex!} color="#ffd84d" size={11.5} className="extag" opacity={0} />
        ))}
        <g className="side1" opacity={0}>
          <Label x={736} y={136} anchor="start" size={11.5} color={MUTED}>
            {L("s1a", "in STAR's alignments:")}
          </Label>
          <Label x={736} y={158} anchor="start" size={13}>
            {fill(L("s1b", "{n} fragments of this gene"), { n: N_FRAG })}
          </Label>
          <Label x={736} y={180} anchor="start" size={11.5} color={MUTED}>
            {fill(L("s1c", "{n} drawn, one for every 10"), { n: ISO_FRAGS.length })}
          </Label>
        </g>
        <g className="side2" opacity={0}>
          {exs.map((f, k) => (
            <g key={f.ex}>
              <Tag x={750} y={132 + k * 24} text={f.ex!} color="#ffd84d" size={11.5} />
              <Label x={768} y={132 + k * 24} anchor="start" size={11.5}>
                {fitText(f.fit, L("ex_only", "fits only {t}"), L("ex_some", "fits {list}"))}
              </Label>
            </g>
          ))}
        </g>

        <Label x={480} y={332} size={11.5} color={MUTED} className="foot" opacity={0}>
          {L("mark", "each mark stands for about 10 fragments")}
        </Label>
        <g className="bnote3" opacity={0}>
          <Label x={480} y={150} size={14}>
            {fill(L("ambig", "{n} of the {total} fragments fit more than one transcript"), { n: ambig, total: N_FRAG })}
          </Label>
          <Label x={480} y={174} size={12} color={MUTED}>
            {L("t3none", "no fragment fits only T3")}
          </Label>
        </g>

        {/* Salmon's estimates, one per transcript */}
        {TXN.map((n, ti) => (
          <Label key={n} x={BAR0 - 12} y={BARY[ti]! + 15} anchor="end" size={13.5} color={TX[ti]} className="est">
            {n}
          </Label>
        ))}
        {ISO_EST.map((v, ti) => (
          <Label key={ti} x={BAR0 + v * BPX2 + 12} y={BARY[ti]! + 15} anchor="start" size={13} className="est">
            {fill(L("about", "about {n}"), { n: v })}
            <tspan fill={MUTED} fontWeight={500}>{`  ${fill(L("parts", "({own} + {shared} shared)"), { own: ISO_OWN[ti]!, shared: v - ISO_OWN[ti]! })}`}</tspan>
          </Label>
        ))}
        {ISO_EST.map((v, ti) => (
          <g key={ti} className={`bar bar${ti}`}>
            <g className="barfill">
              {ISO_OWN[ti]! > 0 && <rect x={BAR0} y={BARY[ti]} width={ISO_OWN[ti]! * BPX2} height={20} fill={shade(TX[ti]!, -0.2)} stroke={TX[ti]} strokeWidth={1.4} />}
              <rect x={BAR0 + ISO_OWN[ti]! * BPX2} y={BARY[ti]} width={(v - ISO_OWN[ti]!) * BPX2} height={20} fill={`url(#iso-st${ti})`} stroke={TX[ti]} strokeWidth={1.4} />
            </g>
            <Label x={BAR0 + (v * BPX2) / 2} y={BARY[ti]! + 15} size={12.5} className="inname" opacity={0}>
              {`${TXN[ti]} ${v}`}
            </Label>
          </g>
        ))}
        <g className="bnote4" opacity={0}>
          <Label x={480} y={150} size={14}>
            {L("est", "Salmon's estimates: the NumReads column of quant.sf")}
          </Label>
          <Label x={480} y={174} size={12} color={MUTED}>
            {L("striped", "striped: each transcript's share of the fragments that fit several")}
          </Label>
        </g>

        {/* added up: the gene */}
        <g className="gsum" opacity={0}>
          <polyline points={`${GENE0},${BARY[1]! - 4} ${GENE0},${BARY[1]! - 10} ${barX(3)},${BARY[1]! - 10} ${barX(3)},${BARY[1]! - 4}`} fill="none" stroke={GOOD} strokeWidth={1.6} />
          <Label x={480} y={BARY[1]! - 18} size={14} color={GOOD}>
            {fill(L("sum", "this gene: {list} = {total} fragments"), { list: ISO_EST.join(" + "), total: N_FRAG })}
          </Label>
        </g>
        <g className="bnote5" opacity={0}>
          <Label x={480} y={150} size={14}>
            {L("gene1", "for a gene-level analysis, the pipeline adds up each gene's transcripts")}
          </Label>
          <Label x={480} y={174} size={12} color={MUTED}>
            {L("gene2", "one row per gene in salmon.merged.gene_counts.tsv")}
          </Label>
        </g>
      </>
    );
  },
  build: (tl, q) => {
    tl.addLabel("s0");
    tl.from(q(".ig"), { opacity: 0, duration: 0.4, stagger: 0.15 }, "s0");
    tl.from(q(".uq"), { opacity: 0, duration: 0.4, stagger: 0.7 }, "s0+=1");

    tl.addLabel("s1");
    tl.to(q(".fr"), { opacity: 1, duration: 0.25, stagger: 0.04 }, "s1+=0.2");
    tl.to(q(".side1"), { opacity: 1, duration: 0.5 }, "s1+=0.6");

    tl.addLabel("s2");
    tl.to(q(".side1"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".fr-o"), { opacity: 0.25, duration: 0.4 }, "s2");
    tl.to(q(".extag"), { opacity: 1, duration: 0.4, stagger: 0.5 }, "s2+=0.4");
    tl.to(q(".side2"), { opacity: 1, duration: 0.5 }, "s2+=0.4");

    tl.addLabel("s3");
    tl.to(q(".extag, .side2"), { opacity: 0, duration: 0.3 }, "s3");
    tl.to(q(".fr-o"), { opacity: 1, duration: 0.3 }, "s3");
    tl.to(q(".box"), { opacity: 1, duration: 0.4, stagger: 0.15 }, "s3+=0.3");
    ISO_FRAGS.forEach((f) => {
      const at = 1 + f.order * 0.04;
      tl.to(q(`.fr${f.i}`), { x: f.chip.x - f.left, y: f.chip.y - LANE0 - f.lane * LANE, scaleX: CHIP_W / (f.right - f.left), transformOrigin: "0% 50%", duration: 0.6, ease: "power2.inOut" }, `s3+=${at.toFixed(2)}`);
      // on landing, the squeezed fragment becomes a plain mark
      tl.to(q(`.fr${f.i}`), { opacity: 0, duration: 0.15 }, `s3+=${(at + 0.6).toFixed(2)}`);
      tl.to(q(`.chip${f.i}`), { opacity: 1, duration: 0.15 }, `s3+=${(at + 0.6).toFixed(2)}`);
    });
    tl.to(q(".bnote3, .foot"), { opacity: 1, duration: 0.5 }, "s3+=3");

    tl.addLabel("s4");
    tl.to(q(".chip, .box, .bnote3, .foot"), { opacity: 0, duration: 0.4 }, "s4");
    tl.fromTo(q(".barfill"), { scaleX: 0, transformOrigin: "0% 50%" }, { scaleX: 1, duration: 0.8, stagger: 0.3, ease: "power2.out" }, "s4+=0.5");
    tl.from(q(".est"), { opacity: 0, duration: 0.4, stagger: 0.15 }, "s4+=1.6");
    tl.to(q(".bnote4"), { opacity: 1, duration: 0.5 }, "s4+=2.4");

    tl.addLabel("s5");
    tl.to(q(".est, .bnote4"), { opacity: 0, duration: 0.3 }, "s5");
    ISO_EST.forEach((_, ti) => tl.to(q(`.bar${ti}`), { x: barX(ti) - BAR0, y: BARY[1]! - BARY[ti]!, duration: 0.9, ease: "power2.inOut" }, `s5+=${(0.4 + ti * 0.2).toFixed(1)}`));
    tl.to(q(".inname"), { opacity: 1, duration: 0.4 }, "s5+=1.6");
    tl.to(q(".gsum"), { opacity: 1, duration: 0.5 }, "s5+=2");
    tl.to(q(".bnote5"), { opacity: 1, duration: 0.5 }, "s5+=2.4");
  },
};
