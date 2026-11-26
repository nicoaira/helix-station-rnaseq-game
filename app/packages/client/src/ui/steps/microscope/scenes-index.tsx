/**
 * Index basics and Salmon guide (skill `microscope-storyboard`):
 *  - why_index: scanning the genome read by read is hopeless; an index is built once (F-IDX-001);
 *  - salmon_words: Salmon's index as a dictionary of k-letter words (F-IDX-006/007);
 *  - salmon_strand: finding the library type with `--libType A --skipQuant` (F-TOOL-005, F-NF-004);
 *  - salmon_em: sharing fragments that fit several transcripts (F-QUANT-001/005).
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
/** Widths of the little bars that stand for "many transcripts" (three rows). */
const TX_BARS = [
  [52, 30, 84, 40, 66, 48],
  [36, 72, 44, 84, 28, 50],
  [64, 40, 56, 34, 80, 46],
];
const matches = (k: number) => READ.split("").filter((_, i) => matchAt(k, i)).length;

export const why_index: SceneDef = {
  render: (L) => {
    const genome = L("genome", "the human genome: about 3,100,000,000 letters");
    const lookupRows = [0.22, 0.68, 0.41];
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
        <rect className="scan" opacity={0} x={39} y={26} width={5} height={28} rx={2} fill="#ffd84d" />
        <Label className="scan-l" opacity={0} x={920} y={68} anchor="end" size={12}>
          {L("upto", "… one letter further each time, up to try 3,100,000,000")}
        </Label>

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

        {/* the fix: an index, like the one at the back of a book */}
        <g className="book" opacity={0}>
          <Box x={60} y={186} w={250} h={144} stroke="#ffd166" />
          <Label x={185} y={207} size={12.5}>
            {L("book", "index at the back of a book")}
          </Label>
          {[
            [L("book_w1", "exon"), 87],
            [L("book_w2", "gene"), 140],
            [L("book_w3", "intron"), 91],
          ].map(([w, p], i) => (
            <g key={i}>
              <Label x={84} y={236 + i * 25} anchor="start" size={12.5}>
                {w}
              </Label>
              <line x1={140} y1={232 + i * 25} x2={216} y2={232 + i * 25} stroke={MUTED} strokeWidth={1.4} strokeDasharray="1.5 5" strokeLinecap="round" />
              <Label x={288} y={236 + i * 25} anchor="end" size={12.5}>
                {`${L("page", "page")} ${p}`}
              </Label>
            </g>
          ))}
          <Label x={185} y={318} size={11} color={MUTED}>
            {L("book_use", "find the word, jump to its page")}
          </Label>
        </g>
        <g className="same" opacity={0}>
          <line x1={330} y1={262} x2={540} y2={262} stroke={MUTED} strokeWidth={1.6} strokeDasharray="4 5" />
          <Label x={435} y={252} size={13}>
            {L("same", "the same idea")}
          </Label>
        </g>
        <g className="gidx" opacity={0}>
          <Box x={560} y={186} w={340} h={144} stroke={GOOD} />
          <Label x={730} y={207} size={12.5}>
            {L("gidx", "index of the genome")}
          </Label>
          {lookupRows.map((f, i) => (
            <g key={i} className={`grow grow${i}`}>
              {Array.from({ length: 6 }, (_, k) => (
                <rect key={k} x={584 + k * 13} y={224 + i * 25} width={11} height={14} rx={2.5} fill="#0d1530" stroke="#7f8fc7" strokeWidth={1} />
              ))}
              <Arrow x1={672} y1={231 + i * 25} x2={700} y2={231 + i * 25} width={1.8} />
              <line x1={714} y1={231 + i * 25} x2={876} y2={231 + i * 25} stroke="#9fb4ff" strokeWidth={5} strokeLinecap="round" />
              <rect x={714 + f * 162 - 2.5} y={223 + i * 25} width={5} height={16} rx={2} fill="#ffd84d" stroke={INK} strokeWidth={1} />
            </g>
          ))}
          <Label x={730} y={318} size={11} color={MUTED}>
            {L("gidx_use", "piece of text → its place in the genome")}
          </Label>
        </g>
        <g className="build" opacity={0}>
          <Arrow x1={888} y1={56} x2={888} y2={180} color={GOOD} />
          <Label x={878} y={150} anchor="end" size={12.5} color={GOOD}>
            {L("build1", "read the whole genome once:")}
          </Label>
          <Label x={878} y={168} anchor="end" size={12.5} color={GOOD}>
            {L("build2", "slow, but done only once")}
          </Label>
        </g>

        {/* with the index: straight to the right place */}
        <Cells x={SX + 2 * CW} y={RY} s={READ} w={CW} className="fly" opacity={0} />
        <g className="found" opacity={0}>
          <Cells x={SX + READ_AT * CW} y={RY} s={READ} w={CW} border={() => GOOD} />
          <rect x={SX + READ_AT * CW - 1} y={SY - 3} width={READ.length * CW + 2} height={RY + 22 - SY + 6} rx={5} fill="none" stroke={GOOD} strokeWidth={1.6} strokeDasharray="4 3" />
          <Label x={SX + READ_AT * CW - 12} y={RY + 12} anchor="end" size={12.5} color={GOOD}>
            {L("found", "found: 10 of 10 letters match")}
          </Label>
          <Label x={SX + READ_AT * CW - 12} y={RY + 30} anchor="end" size={12.5}>
            {L("lookup", "one quick lookup, no sliding")}
          </Label>
          <Arrow x1={574} y1={182} x2={SX + (READ_AT + 10) * CW + 8} y2={RY + 26} color={GOOD} />
        </g>

        {/* both tools build one */}
        <g className="tools" opacity={0}>
          {[
            { cx: 250, tool: "STAR", src: genome, idx: L("idx_star", "index of the genome"), out: L("out_star", "every read: a quick lookup of its place in the genome") },
            { cx: 710, tool: "Salmon", src: L("transcripts", "the transcripts: the RNA sequences of every gene"), idx: L("idx_salmon", "index of the transcripts"), out: L("out_salmon", "every read: a quick lookup of the transcripts it fits") },
          ].map((c, ci) => (
            <g key={c.tool} className={`tool tool${ci}`}>
              <Label x={c.cx} y={20} size={12.5}>
                {c.src}
              </Label>
              {ci === 0 ? (
                <rect x={c.cx - 190} y={30} width={380} height={20} rx={5} fill="#24346a" stroke="#9fb4ff" strokeWidth={1.6} />
              ) : (
                TX_BARS.map((ws, r) => {
                  let x = c.cx - 190 + [0, 14, 6][r]!;
                  return ws.map((w, k) => {
                    const x0 = x;
                    x += w + 10;
                    return <rect key={`${r}-${k}`} x={x0} y={29 + r * 8.5} width={w} height={5.5} rx={2.5} fill={k % 2 ? "#5ad1c8" : "#8be0d9"} />;
                  });
                })
              )}
              <Arrow x1={c.cx} y1={58} x2={c.cx} y2={112} color={GOOD} />
              <Tag x={c.cx} y={88} text={c.tool} color={GOOD} size={13} />
              <Label x={c.cx + 44} y={89} anchor="start" size={12} color={MUTED}>
                {L("builds", "builds it once")}
              </Label>
              <Box x={c.cx - 120} y={118} w={240} h={58} stroke={GOOD} />
              {[0, 1, 2].map((r) => (
                <g key={r}>
                  <rect x={c.cx - 104} y={126 + r * 8} width={36} height={4} rx={2} fill="#7f8fc7" />
                  <rect x={c.cx - 60} y={126 + r * 8} width={20} height={4} rx={2} fill="#ffd84d" />
                </g>
              ))}
              <Label x={c.cx} y={166} size={13.5}>
                {c.idx}
              </Label>
              <Arrow x1={c.cx} y1={184} x2={c.cx} y2={236} />
              <Box x={c.cx - 210} y={244} w={420} h={40} />
              <Label x={c.cx} y={269} size={12.5}>
                {c.out}
              </Label>
            </g>
          ))}
          <Label x={480} y={326} size={14} color={GOOD}>
            {L("once", "the slow work is done once; every sample then reuses the index")}
          </Label>
        </g>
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
    tl.to(q(".scan"), { opacity: 1, duration: 0.2 }, "s1+=2.7");
    tl.to(q(".scan"), { x: 876, duration: 1.5, ease: "power1.inOut" }, "s1+=2.8");
    tl.to(q(".scan-l"), { opacity: 1, duration: 0.4 }, "s1+=3.0");

    tl.addLabel("s2");
    tl.to(q(".ask"), { opacity: 0, duration: 0.3 }, "s2");
    tl.to(q(".m"), { opacity: 1, duration: 0.4, stagger: 0.4 }, "s2+=0.2");

    tl.addLabel("s3");
    tl.to(q(".m, .scan, .scan-l, .tryv2"), { opacity: 0, duration: 0.35 }, "s3");
    tl.to(q(".book"), { opacity: 1, duration: 0.5 }, "s3+=0.4");
    tl.to(q(".same"), { opacity: 1, duration: 0.4 }, "s3+=1.2");
    tl.to(q(".build"), { opacity: 1, duration: 0.5 }, "s3+=1.7");
    tl.to(q(".gidx"), { opacity: 1, duration: 0.5 }, "s3+=2.2");

    tl.addLabel("s4");
    tl.to(q(".fly"), { opacity: 1, duration: 0.1 }, "s4+=0.05");
    tl.to(q(".tryc2"), { opacity: 0, duration: 0.1 }, "s4+=0.1");
    tl.to(q(".fly"), { x: 540, y: 110, duration: 0.9, ease: "power2.inOut" }, "s4+=0.2");
    tl.to(q(".grow1"), { opacity: 0.35, duration: 0.15, repeat: 3, yoyo: true }, "s4+=1.1");
    tl.to(q(".fly"), { x: (READ_AT - 2) * CW, y: 0, duration: 0.9, ease: "power2.inOut" }, "s4+=1.8");
    tl.to(q(".found"), { opacity: 1, duration: 0.4 }, "s4+=2.7");
    tl.to(q(".fly"), { opacity: 0, duration: 0.2 }, "s4+=2.9");

    tl.addLabel("s5");
    tl.to(q(".gn, .zoom, .found, .book, .same, .gidx, .build"), { opacity: 0, duration: 0.4 }, "s5");
    tl.to(q(".tools"), { opacity: 1, duration: 0.3 }, "s5+=0.4");
    tl.from(q(".tool0"), { opacity: 0, duration: 0.6 }, "s5+=0.4");
    tl.from(q(".tool1"), { opacity: 0, duration: 0.6 }, "s5+=1.4");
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
const READ17 = E3.slice(0, 17);
const MUT_AT = 8;
const READ_MUT = READ17.slice(0, MUT_AT) + "A" + READ17.slice(MUT_AT + 1);
const K = 5;
const WORDS = [
  { at: 0, color: "#ffd84d" },
  { at: 6, color: "#ff6fb1" },
  { at: 12, color: "#c39bff" },
];
const LX = 110; // left edge of the letter strip
const LW = 20;
const LY = 126;
const RX = 704; // the read in the right-hand panel
const RP = 9;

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

        {/* a read looks up its words */}
        <Label x={780} y={182} size={13} className="rd-t" opacity={0}>
          {L("aread", "a read")}
        </Label>
        <Label x={780} y={182} size={13} className="rd-t2" opacity={0}>
          {L("aread_mut", "a read with one different letter")}
        </Label>
        <Mono x={RX} y={205} s={READ17} pitch={RP} size={14.5} className="rd-ok" opacity={0} />
        <g className="rd-mut" opacity={0}>
          <rect x={RX + MUT_AT * RP - 1} y={191} width={RP + 2} height={19} rx={3} fill="#ff6b6b" fillOpacity={0.25} stroke="#ff6b6b" strokeWidth={1.6} />
          <Mono x={RX} y={205} s={READ_MUT} pitch={RP} size={14.5} />
        </g>
        {WORDS.map((w, i) => (
          <line key={i} className={`rd-ul rd-ul${i}`} opacity={0} x1={RX + w.at * RP + 1} y1={213} x2={RX + (w.at + K) * RP - 1} y2={213} stroke={w.color} strokeWidth={3} strokeLinecap="round" />
        ))}
        <line className="rd-ulbad" opacity={0} x1={RX + 6 * RP + 1} y1={213} x2={RX + 11 * RP - 1} y2={213} stroke={WORDS[1]!.color} strokeWidth={3} strokeDasharray="3 4" />
        <Arrow x1={696} y1={202} x2={608} y2={214} className="rd-arrow" opacity={0} />
        <g className="s3txt" opacity={0}>
          <Label x={780} y={240} size={12.5}>
            {L("hit1", "its three words are in the dictionary")}
          </Label>
          <Label x={780} y={258} size={12.5}>
            {L("hit2", "they point to T1, T2 and T3,")}
          </Label>
          <Label x={780} y={276} size={12.5}>
            {L("hit3", "at places that fit together")}
          </Label>
        </g>
        <g className="s4txt" opacity={0}>
          {WORDS.map((w, i) => {
            const ok = i !== 1;
            return (
              <g key={i}>
                <rect x={668} y={228 + i * 18} width={12} height={12} rx={3} fill={w.color} />
                <Mono x={688} y={239 + i * 18} s={READ_MUT.slice(w.at, w.at + K)} pitch={9} size={13.5} color="#f2f5ff" />
                <Label x={742} y={239 + i * 18} anchor="start" size={12.5} color={ok ? GOOD : BAD}>
                  {ok ? `✓ ${L("w_found", "found")}` : `✗ ${L("w_miss", "no exact match")}`}
                </Label>
              </g>
            );
          })}
        </g>
        <g className="cand" opacity={0}>
          <Box x={640} y={292} w={290} h={38} stroke={GOOD} />
          <Label x={654} y={316} anchor="start" size={12.5}>
            {L("cand", "candidates:")}
          </Label>
          {[0, 1, 2].map((t) => (
            <Tag key={t} x={778 + t * 50} y={315} text={TXN[t]!} color={TX[t]!} size={12.5} />
          ))}
        </g>

        {/* then the whole read is aligned and scored */}
        <g className="aln" opacity={0}>
          {READ_MUT.split("").map((b, i) =>
            b === E3[i] ? (
              <line key={i} x1={LX + i * LW + LW / 2} y1={153} x2={LX + i * LW + LW / 2} y2={163} stroke={GOOD} strokeWidth={2.2} strokeLinecap="round" />
            ) : (
              <text key={i} x={LX + i * LW + LW / 2} y={163} fontSize={12} fontWeight={800} fill="#ff6b6b" textAnchor="middle" fontFamily={SANS}>
                ✗
              </text>
            ),
          )}
          <Cells x={LX} y={166} s={READ_MUT} w={LW} h={24} size={15} border={(i) => (READ_MUT[i] === E3[i] ? undefined : "#ff6b6b")} />
          <Label x={LX + 17 * LW + 12} y={183} anchor="start" size={12.5}>
            {L("theread", "the read")}
          </Label>
          <Label x={LX} y={218} anchor="start" size={13.5} color={GOOD}>
            {L("score", "16 of 17 letters match: a good alignment")}
          </Label>
          <Label x={LX} y={238} anchor="start" size={12} color={MUTED}>
            {L("score2", "the whole read is compared, letter by letter")}
          </Label>
        </g>
        <g className="res" opacity={0}>
          <Box x={640} y={170} w={290} h={162} stroke={GOOD} />
          <Label x={785} y={192} size={12.5}>
            {L("res_t", "aligned and scored at each candidate")}
          </Label>
          {[0, 1, 2].map((t) => (
            <g key={t} className="resrow" opacity={0}>
              <Tag x={720} y={222 + t * 28} text={place(t, 0)} color={TX[t]!} size={12} />
              <Label x={776} y={222 + t * 28} anchor="start" size={12.5} color={GOOD}>
                {`✓ ${L("kept", "good score, kept")}`}
              </Label>
            </g>
          ))}
          <Label x={785} y={316} size={12.5} className="resrow" opacity={0}>
            {L("res_fits", "this read fits T1, T2 and T3")}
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

    tl.addLabel("s3");
    tl.to(q(".rd-t, .rd-ok"), { opacity: 1, duration: 0.4 }, "s3");
    tl.to(q(".rd-ul"), { opacity: 1, duration: 0.3, stagger: 0.25 }, "s3+=0.6");
    tl.to(q(".rd-arrow"), { opacity: 1, duration: 0.3 }, "s3+=1.5");
    tl.to(q(".drow0, .drow1, .drow2"), { x: 6, duration: 0.2, stagger: 0.25, repeat: 1, yoyo: true }, "s3+=1.6");
    tl.to(q(".s3txt"), { opacity: 1, duration: 0.5 }, "s3+=2.4");
    tl.to(q(".cand"), { opacity: 1, duration: 0.5 }, "s3+=3.2");

    tl.addLabel("s4");
    tl.to(q(".rd-t, .rd-ok, .rd-ul1, .s3txt"), { opacity: 0, duration: 0.3 }, "s4");
    tl.to(q(".rd-t2, .rd-mut, .rd-ulbad"), { opacity: 1, duration: 0.4 }, "s4+=0.3");
    tl.to(q(".drow1"), { opacity: 0.3, duration: 0.4 }, "s4+=1.2");
    tl.to(q(".s4txt"), { opacity: 1, duration: 0.5 }, "s4+=1.4");

    tl.addLabel("s5");
    tl.to(q(".dict, .ul, .rd-t2, .rd-mut, .rd-ul, .rd-ulbad, .rd-arrow, .s4txt, .cand"), { opacity: 0, duration: 0.35 }, "s5");
    tl.to(q(".aln"), { opacity: 1, duration: 0.6 }, "s5+=0.5");
    tl.to(q(".res"), { opacity: 1, duration: 0.4 }, "s5+=1.4");
    tl.to(q(".resrow"), { opacity: 1, duration: 0.35, stagger: 0.4 }, "s5+=1.7");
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
