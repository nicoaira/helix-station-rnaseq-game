/**
 * The 8 samples of the game's experiment (ADR-0009): four melanoma cell lines,
 * each as the cells still sensitive to the BRAF V600E drug HXS-6014 and as the
 * resistant cells grown from them. The experiment, the drug and the reads are
 * simulated; names are those of app/tools/dataset-sim/README.md ("Names the
 * game uses"), which is the single source for code, content and recordings.
 */
export type Condition = "sensitive" | "resistant";

export interface Sample {
  tube: number;
  /** Cell line: the two samples of a line are a pair. */
  line: string;
  condition: Condition;
  /** Sample name: samplesheet, columns of the count table, FASTQ files (`fastq/<name>_1.fastq.gz`). */
  name: string;
}

export const CELL_LINES = ["HM27", "HM41", "HM58", "HM73"] as const;

/** The comparison every analysis of the game makes, in the words of the sample table (de/samples.csv). */
export const CONTRAST = { variable: "condition", target: "resistant", reference: "sensitive" } as const satisfies {
  variable: string;
  target: Condition;
  reference: Condition;
};

/** The other columns of the sample table that a design formula may name. */
export const BLOCK_COLUMNS = { line: "line", batch: "batch" } as const;

/** Tube order: line by line, the sensitive cells first. */
export const SAMPLES: readonly Sample[] = CELL_LINES.flatMap((line, i) =>
  ([CONTRAST.reference, CONTRAST.target] as const).map((condition, j) => ({ tube: 2 * i + j + 1, line, condition, name: `${line}_${condition}` })),
);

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
 * The index pair of each library (IDT for Illumina – TruSeq UD Indexes, UDI0001–UDI0008; F-SIM-007):
 * `i7` = index 1 as read; `i5_rc` = index 2 as it appears in the read headers (reverse complement of
 * the adapter's bases). Copy of app/tools/dataset-sim/indexes.tsv, which made the reads; a content test
 * checks that the two agree.
 */
export const LIBRARY_INDEXES: Readonly<Record<string, { udi: string; i7: string; i5_rc: string }>> = {
  HM27_sensitive: { udi: "UDI0001", i7: "CCGCGGTT", i5_rc: "CTAGCGCT" },
  HM27_resistant: { udi: "UDI0002", i7: "TTATAACC", i5_rc: "TCGATATC" },
  HM41_sensitive: { udi: "UDI0003", i7: "GGACTTGG", i5_rc: "CGTCTGCG" },
  HM41_resistant: { udi: "UDI0004", i7: "AAGTCCAA", i5_rc: "TACTCATA" },
  HM58_sensitive: { udi: "UDI0005", i7: "ATCCACTG", i5_rc: "ACGCACCT" },
  HM58_resistant: { udi: "UDI0006", i7: "GCTTGTCA", i5_rc: "GTATGTTC" },
  HM73_sensitive: { udi: "UDI0007", i7: "CAAGCTAG", i5_rc: "CGCTATGT" },
  HM73_resistant: { udi: "UDI0008", i7: "TGGATCGA", i5_rc: "TATCGCAC" },
};
