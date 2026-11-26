/**
 * The 8 samples of the game's experiment (ADR-0009, ADR-0010): two melanoma
 * cell lines, each grown as two cultures of the cells still sensitive to the
 * BRAF V600E drug HXS-6014 and two cultures of the resistant cells grown from
 * them (biological replicates). The experiment, the drug and the reads are
 * simulated; names are those of app/tools/dataset-sim/README.md ("Names the
 * game uses"), which is the single source for code, content and recordings.
 */
export type Condition = "sensitive" | "resistant";

export interface Sample {
  tube: number;
  /** Cell line: the samples of a line share its baseline (a blocking factor). */
  line: string;
  condition: Condition;
  /** Culture number within line and condition (biological replicate). */
  replicate: number;
  /** Sample name: samplesheet, columns of the count table, FASTQ files (`fastq/<name>_1.fastq.gz`). */
  name: string;
}

export const CELL_LINES = ["HM27", "HM41"] as const;
/** Cultures per cell line and condition. */
export const REPLICATES = 2;

/** The comparison every analysis of the game makes, in the words of the sample table (de/samples.csv). */
export const CONTRAST = { variable: "condition", target: "resistant", reference: "sensitive" } as const satisfies {
  variable: string;
  target: Condition;
  reference: Condition;
};

/** The other columns of the sample table that a design formula may name. */
export const BLOCK_COLUMNS = { line: "line", batch: "batch" } as const;

/** Tube order: line by line, the sensitive cells first, culture 1 before culture 2. */
export const SAMPLES: readonly Sample[] = CELL_LINES.flatMap((line, i) =>
  ([CONTRAST.reference, CONTRAST.target] as const).flatMap((condition, j) =>
    Array.from({ length: REPLICATES }, (_, k) => ({
      tube: (2 * i + j) * REPLICATES + k + 1,
      line,
      condition,
      replicate: k + 1,
      name: `${line}_${condition}_rep${k + 1}`,
    })),
  ),
);

/**
 * The tube whose RNA was degraded: its libraries fail QC (strong 3' bias, short inserts, many duplicates, fewer
 * reads; ADR-0010). Flag early, confirm later (instructor's decision, 2026-11-24, ADR-0015): FastQC only makes it
 * suspect, so it goes through the pipeline with the other seven; the MultiQC table and the PCA of the eight
 * samples confirm it at the Control Room, where the players leave it out. The analysis uses the other seven.
 */
export const FAILED_QC_SAMPLE = "HM41_sensitive_rep2";
/** The samples of the differential-expression analysis (all eight go through the pipeline). */
export const ANALYSED_SAMPLES: readonly Sample[] = SAMPLES.filter((s) => s.name !== FAILED_QC_SAMPLE);
/** The tube whose first reads are the practice files of the by-hand stations; it is always made with Kit A. */
export const PRACTICE_TUBE = 1;
/** The library of the practice tube: "<sample>.kitA" (keys of the read previews and QC assets). */
export const PRACTICE_LIBRARY = `${SAMPLES[PRACTICE_TUBE - 1]!.name}.kitA`;

export function sampleByTube(tube: number): Sample {
  const s = SAMPLES.find((x) => x.tube === tube);
  if (!s) throw new Error(`unknown tube ${tube}`);
  return s;
}

/**
 * The genes students are asked to find in their results (direction: resistant
 * against sensitive cells). Real genes; their change is imposed by the
 * simulation (app/tools/dataset-sim/signature.tsv).
 */
export const GENES_TO_FIND = [
  { symbol: "EGFR", gene: "ENSG00000146648", direction: "up" },
  { symbol: "EREG", gene: "ENSG00000124882", direction: "up" },
  { symbol: "HBEGF", gene: "ENSG00000113070", direction: "up" },
  { symbol: "AXL", gene: "ENSG00000167601", direction: "up" },
  { symbol: "SOX10", gene: "ENSG00000100146", direction: "down" },
  { symbol: "MITF", gene: "ENSG00000187098", direction: "down" },
  { symbol: "PMEL", gene: "ENSG00000185664", direction: "down" },
] as const;

/**
 * The index pair of each tube (IDT for Illumina – TruSeq UD Indexes, UDI0001–UDI0008; F-SIM-007); the Kit A and
 * Kit B libraries of a tube carry the same pair:
 * `i7` = index 1 as read; `i5_rc` = index 2 as it appears in the read headers (reverse complement of
 * the adapter's bases). Copy of app/tools/dataset-sim/indexes.tsv, which made the reads; a content test
 * checks that the two agree.
 */
export const LIBRARY_INDEXES: Readonly<Record<string, { udi: string; i7: string; i5_rc: string }>> = {
  HM27_sensitive_rep1: { udi: "UDI0001", i7: "CCGCGGTT", i5_rc: "CTAGCGCT" },
  HM27_sensitive_rep2: { udi: "UDI0002", i7: "TTATAACC", i5_rc: "TCGATATC" },
  HM27_resistant_rep1: { udi: "UDI0003", i7: "GGACTTGG", i5_rc: "CGTCTGCG" },
  HM27_resistant_rep2: { udi: "UDI0004", i7: "AAGTCCAA", i5_rc: "TACTCATA" },
  HM41_sensitive_rep1: { udi: "UDI0005", i7: "ATCCACTG", i5_rc: "ACGCACCT" },
  HM41_sensitive_rep2: { udi: "UDI0006", i7: "GCTTGTCA", i5_rc: "GTATGTTC" },
  HM41_resistant_rep1: { udi: "UDI0007", i7: "CAAGCTAG", i5_rc: "CGCTATGT" },
  HM41_resistant_rep2: { udi: "UDI0008", i7: "TGGATCGA", i5_rc: "TATCGCAC" },
};

/**
 * Index pairs of the other libraries that shared the flow cell with the trainee's eight (the sequencer's workstation:
 * the trainee copies only the reads that carry its own index pairs). Real pairs of the same index set, UDI0009 to
 * UDI0016, written like LIBRARY_INDEXES (F-SIM-011; Illumina Adapter Sequences, document 1000000002694 v22, page
 * "IDT for Illumina–TruSeq DNA and RNA UD Indexes", read 2026-11-23). No reads were simulated for them.
 */
export const OTHER_RUN_INDEXES: ReadonlyArray<{ udi: string; i7: string; i5_rc: string }> = [
  { udi: "UDI0009", i7: "AGTTCAGG", i5_rc: "TCTGTTGG" },
  { udi: "UDI0010", i7: "GACCTGAA", i5_rc: "CTCACCAA" },
  { udi: "UDI0011", i7: "TCTCTACT", i5_rc: "GAACCGCG" },
  { udi: "UDI0012", i7: "CTCTCGTC", i5_rc: "AGGTTATA" },
  { udi: "UDI0013", i7: "CCAAGTCT", i5_rc: "TCATCCTT" },
  { udi: "UDI0014", i7: "TTGGACTC", i5_rc: "CTGCTTCC" },
  { udi: "UDI0015", i7: "GGCTTAAG", i5_rc: "GGTCACGA" },
  { udi: "UDI0016", i7: "AATCCGGA", i5_rc: "AACTGTAG" },
];

/**
 * An adjusted p-value as the game prints it. DESeq2 reports padj = 0 when the value is below the smallest
 * number R can store (about 1e-308): shown as "<1e-300", never as 0.
 */
export function formatPadj(p: number, digits = 2): string {
  if (p === 0) return "<1e-300";
  return p < 0.001 ? p.toExponential(1) : p.toFixed(digits);
}
