/** Lazy loader for the precomputed scenario packs (real DESeq2; ADR-0003). */

export interface Pca {
  pc1: number[];
  pc2: number[];
  pct: [number, number];
}

export interface DesignSummary {
  n_sig: number;
  n_up: number;
  n_down: number;
  recall_pct: number;
  false_pos_null: number;
  controls: Array<{ symbol: string; lfc: number; padj: number | null }>;
}

export interface EnrichmentTerm {
  term: string;
  /** Genes of the list that belong to the term. */
  count: number;
  /** Times more genes than expected by chance. */
  fold: number;
  padj: number;
}

export interface EnrichmentRun {
  lines: string[];
  seconds: number;
  /** GO terms with adjusted p < 0.05 (before the minimum-count filter). */
  n: number;
  /** Of those, the terms with at least 10 genes of the list. */
  n_listed?: number;
  n_genes?: number;
  n_tested?: number;
  csv_head?: string[];
  csv_bytes?: number;
  top: EnrichmentTerm[];
  failed?: boolean;
}

/** What R printed when the students' scripts were run for real with this design (tools/scenario-builder). */
export interface DesignConsole {
  deseq: { lines: string[]; seconds: number };
  csv_head: string[];
  csv_bytes: number;
  volcano: { lines: string[]; seconds: number; warnings: string[]; png_bytes: number };
  enrich: Record<"up" | "down", EnrichmentRun>;
}

export interface DesignResult {
  status: "ok" | "error";
  formula: string;
  message?: string;
  summary?: DesignSummary;
  volcano?: { i: number[]; lfc: number[]; nlp: number[] };
  console?: DesignConsole;
  /**
   * Files nf-core/differentialabundance writes from a DESeq2 fit, made from this by-hand fit (the Command Deck shows
   * them as the pipeline's: ADR-0024 "Recording"). First lines only, except the size factors.
   */
  pipeline?: {
    /** Rows of the results that pass the pipeline's filter (padj ≤ 0.05, |log2FoldChange| ≥ 1), as R's write.csv. */
    filtered_head: string[];
    n_filtered: number;
    /** `<contrast>.deseq2.sizefactors.tsv`, whole. */
    sizefactors: string[];
    /** `all.normalised_counts.tsv`. */
    normalised_head: string[];
  };
}

/** The Sieve (00_filter.R) run for real on this split's whole count table (tools/scenario-builder). First lines only. */
export interface FilterRun {
  lines: string[];
  seconds: number;
  /** Genes in de/gene_counts.tsv, and genes kept (DESeq2 fits these; they are the enrichment's background). */
  n_table: number;
  n_kept: number;
  /** de/gene_counts.tsv, the script's input: the whole table of the pipeline's genes (rounded), first lines and real size. */
  table_head: string[];
  table_bytes: number;
  filtered_head: string[];
  filtered_bytes: number;
  kept_head: string[];
  kept_bytes: number;
}

export interface ScenarioManifest {
  generated: string;
  /** Genes in genes.json: every gene the Sieve keeps in some tube split. */
  n_genes: number;
  /** Genes at padj < 0.05 in the reference analysis (the pipeline's counts without the kit effect, paired design). */
  truth_n_sig: number;
  versions: Record<string, string>;
  /** One real `Rscript` run of each script: what it prints before the script's own output, and a real error. */
  rscript?: {
    preamble: Record<"deseq" | "volcano" | "enrich", string[]> & { filter?: string[] };
    seconds: Record<"deseq" | "volcano" | "enrich", number> & { filter?: number };
    error: { lines: string[]; seconds?: number };
  };
}

export interface AllocationPack {
  mask: number;
  batch: Array<"A" | "B">;
  pca: Pca;
  /** The PCA of all eight tubes, as the pipeline's DESeq2 QC step saw them, before the suspect tube is left out (ADR-0015). */
  pca8?: Pca & { samples: string[]; batch: Array<"A" | "B"> };
  designs: Record<DesignKey, DesignResult>;
  filter: FilterRun;
}

import { DE_REQUIRED_DESIGN, designFormula, type DesignKey } from "@ttt/shared";
export type { DesignKey };
/** The four recorded designs, simplest first (the Oracle's station prints all four; students run the last one). */
export const DESIGNS: Array<{ key: DesignKey; formula: string }> = (["condition", "line_condition", "batch_condition", "line_batch_condition"] as const).map((key) => ({
  key,
  formula: designFormula(key),
}));
/** The design every station uses: the only one students run (decision B8, ADR-0024). */
export const DEFAULT_DESIGN: DesignKey = DE_REQUIRED_DESIGN;

export interface Genes {
  ids: string[];
  symbols: string[];
  baseMean: number[];
}

const BASE = `${import.meta.env.BASE_URL}data/scenarios/`;
const cache = new Map<string, Promise<unknown>>();

function get<T>(name: string): Promise<T> {
  const cached = cache.get(name);
  if (cached) return cached as Promise<T>;

  const request: Promise<T> = fetch(BASE + name).then((r) => {
    if (!r.ok) throw new Error(`scenario data ${name}: HTTP ${r.status}`);
    return r.json();
  });
  cache.set(name, request);
  // Share in-flight and successful requests, but don't cache a transient failure.
  void request.catch(() => {
    if (cache.get(name) === request) cache.delete(name);
  });
  return request;
}

export const loadPack = (mask: number) => get<AllocationPack>(`alloc_${mask}.json`);
export const loadGenes = () => get<Genes>("genes.json");
export const loadTruth = () => get<{ summary: DesignSummary; pca: Pca }>("truth.json");
export const loadManifest = () => get<ScenarioManifest>("manifest.json");

/**
 * A few real rows of de/gene_counts.tsv for every tube split (tools/scenario-builder/build_sieve_examples.R): the
 * table shown before Tally's question at the Sieve.
 */
export interface SieveExamples {
  /** The table's columns after gene_id, in the file's order. */
  samples: string[];
  /** Genes in the table. */
  n_table: number;
  /** `line`: the gene's line in the file (the header is line 1). `few`: a gene with a few reads, the same in every split. */
  genes: Array<{ id: string; name: string; line: number; few: boolean }>;
  /** Tube split (mask) -> one row of counts per gene, in the order of `samples`. */
  rows: Record<string, number[][]>;
}
export const loadSieveExamples = () => get<SieveExamples>("sieve_examples.json");
