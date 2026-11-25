/**
 * The two rules Trim Galore 2.3.0 applies to each read, as configured in
 * nf-core/rnaseq 3.27.0 (captured trimming report, F-TRIM-005), used to
 * animate trimming on the game's reads:
 *  1. 3′ quality trimming at the Phred cutoff (default 20), same running-sum
 *     algorithm as Cutadapt;
 *  2. 3′ adapter trimming of AGATCGGAAGAGC, including partial matches of at
 *     least `stringency` bases (default 1) at the very end of the read.
 * Reads shorter than `minLength` (20) afterwards are removed (with their mate).
 * Mismatches (error rate 0.1) are ignored here: exact matches only.
 */
export interface TrimOptions {
  quality: number;
  adapter: string;
  stringency: number;
  minLength: number;
}

export const TRIM_GALORE_DEFAULTS: TrimOptions = { quality: 20, adapter: "AGATCGGAAGAGC", stringency: 1, minLength: 20 };

export interface TrimResult {
  /** Bases kept, from the start of the read. */
  keep: number;
  /** Length after quality trimming (before adapter trimming). */
  afterQuality: number;
  /** Where the adapter (or its partial match) starts, if found. */
  adapterAt: number | null;
  /** True if the read is now shorter than minLength (the pair is removed). */
  tooShort: boolean;
}

/** Cutadapt's 3′ quality-trimming position (Phred+33). */
export function qualityCut(qual: string, cutoff: number): number {
  let s = 0;
  let max = 0;
  let cut = qual.length;
  for (let i = qual.length - 1; i >= 0; i--) {
    s += cutoff - (qual.charCodeAt(i) - 33);
    if (s < 0) break;
    if (s > max) {
      max = s;
      cut = i;
    }
  }
  return cut;
}

export function trimRead(seq: string, qual: string, o: TrimOptions = TRIM_GALORE_DEFAULTS): TrimResult {
  const afterQuality = qualityCut(qual, o.quality);
  const s = seq.slice(0, afterQuality);
  let adapterAt: number | null = null;
  const full = s.indexOf(o.adapter);
  if (full >= 0) adapterAt = full;
  else
    for (let k = Math.min(o.adapter.length - 1, s.length); k >= o.stringency; k--)
      if (s.endsWith(o.adapter.slice(0, k))) {
        adapterAt = s.length - k;
        break;
      }
  const keep = adapterAt ?? afterQuality;
  return { keep, afterQuality, adapterAt, tooShort: keep < o.minLength };
}

/** What one example read shows in the read-through scene's trimming steps. */
export type TrimRule = "none" | "quality" | "adapter" | "both" | "one_base" | "too_short";

/**
 * Six made-up 100-base reads for the read-through scene's last steps (instructor's note on the single route,
 * 2026-11-25): each shows one of Trim Galore's three steps, in its order (quality, then adapter, then length;
 * F-TRIM-011). Bases are random apart from the adapter (AGATCGGAAGAGC… and the rest of the TruSeq-type adapter);
 * qualities are Phred+33 and were drawn to give some reads a clearly poor 3′ end. Not reads of the game's files.
 * shared/test/terminal.test.ts checks that trimRead gives each read the result its `rule` names.
 */
export const TRIM_EXAMPLES: { rule: TrimRule; seq: string; qual: string }[] = [
  {
    rule: "none",
    seq: "AGTCATCTAGTAGAAGCACGTGCGGGGAGTTTATCCTTCTACGTAAATCGTCTGAACAGAGGGTTACCGTTTAAACCTGGAATCCCAGAAAATTAAAGCG",
    qual: "FFFFFF:FFFFFFFFF::F:FFFFFFFFF:FFFFFFFFFFFFFF:FFFFF::FF:FFFF:FFFFF:FFFFFFFF:FFFFFFFF:FFFFFFFF<A??A<:<",
  },
  {
    rule: "quality",
    seq: "CATGTTTGTGCTGAAGGAGCCGTAGCAGCCTTGAAAAGGCTCGCCGTTGCTTAAGGAGCTCACCTAAACCGTGTTGCACTGCATCTTATAGTAGTGGGCC",
    qual: "FFFFFFFFFFF::FFFFFF:FFFFFFFFFFFFFFF:FFFFFF:FFFFF:FFF:FFFFFFFFFFFFF:FFFFFFFFFFA:<F<<?A,0%+(#%0++#((%%",
  },
  {
    rule: "adapter",
    seq: "GCAGTGATAGACCCACGATGTATGTTAACTTTGCGATAGGTGATGACGCACGGATGACGTGGAGATCGGAAGAGCACACGTCTGAACTCCAGTCACCCGC",
    qual: "FFFFFFFFFFFFFFFFFFFFF:FFFFFF:FFF:FFFFFFFFFFFFFFFFFFFFFF:F:FFFFFFFFFFFFFFFFFFFFFF:FFFFFFFFFFFAF?<<::A",
  },
  {
    rule: "both",
    seq: "GATGGTCACCTTAGAAACCGGGAAGGATTCAGCAGTCGGAGTCGAATGAGGTACGCTATAACCGGCGTGGAGATCGGAAGAGCACACGTCTGAACTCCAG",
    qual: "FFFFFF:FFFFF:F:FFFFFFFFFFF:FFFFFFFFFFF:FFFF:F:FFFFFFFFFFF:FFFFFFFFFFFF:FFFFFFFFFFFFFFFFF(0,+0,#%+%(#",
  },
  {
    rule: "one_base",
    seq: "CGCTCACTTCGTTTGGTGGTCGCTACGCATCGGGCCTATTTCCAGCTGCAAGAGTAATCCAAGCGCGTCAGACCACTTTAAAAGCTACGACTGCATCGCA",
    qual: "FFFFFFFFFFFFFFFFFFFF:FF:FFFFFFFFFF:FFFFFFFFFFFFF:FFFF:FFFFFFFF:FFFFFFFFFFFFFFFFFFFFF:FFFF:F:F???:A<<",
  },
  {
    rule: "too_short",
    seq: "CCAGACATTATAGGCTAGATCGGAAGAGCACACGTCTGAACTCCAGTCACCCGCGGTTATCTCGTATGCCGTCTTCTGCTTGTTATTGGACCTCGTAAGG",
    qual: "F:FFFF:FFFFFFF:FFFFFFFFFFFFFFFF:F:FFFFFFFF:FFFFFFFFFFFFFFFFFFFFFF:FFFFFFFFF:FFFF:F00,(0,(,%+0%+0%%+,",
  },
];
