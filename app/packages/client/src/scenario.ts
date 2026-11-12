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
}

export interface ScenarioManifest {
  generated: string;
  n_genes: number;
  versions: Record<string, string>;
  /** One real `Rscript` run of each script: what it prints before the script's own output, and a real error. */
  rscript?: {
    preamble: Record<"deseq" | "volcano" | "enrich", string[]>;
    seconds: Record<"deseq" | "volcano" | "enrich", number>;
    error: { lines: string[]; seconds?: number };
  };
}

export interface AllocationPack {
  mask: number;
  batch: Array<"A" | "B">;
  pca: Pca;
  designs: Record<DesignKey, DesignResult>;
  counts_head: { ids: string[]; symbols: string[]; counts: number[][] };
}

import type { DesignKey } from "@ttt/shared";
export type { DesignKey };
export const DESIGNS: Array<{ key: DesignKey; formula: string; hint: string }> = [
  { key: "dex", formula: "~ dex", hint: "Treatment only." },
  { key: "cell_dex", formula: "~ cell + dex", hint: "Donor (cell line) as a blocking factor, then treatment." },
  { key: "batch_dex", formula: "~ batch + dex", hint: "Library kit (squad) as a batch factor, then treatment." },
  { key: "cell_batch_dex", formula: "~ cell + batch + dex", hint: "Donor and kit, then treatment." },
];

export interface Genes {
  ids: string[];
  symbols: string[];
  baseMean: number[];
}

const BASE = `${import.meta.env.BASE_URL}data/scenarios/`;
const cache = new Map<string, Promise<unknown>>();

function get<T>(name: string): Promise<T> {
  let p = cache.get(name);
  if (!p) {
    p = fetch(BASE + name).then((r) => {
      if (!r.ok) throw new Error(`scenario data ${name}: HTTP ${r.status}`);
      return r.json();
    });
    cache.set(name, p);
  }
  return p as Promise<T>;
}

export const loadPack = (mask: number) => get<AllocationPack>(`alloc_${mask}.json`);
export const loadGenes = () => get<Genes>("genes.json");
export const loadTruth = () => get<{ summary: DesignSummary; pca: Pca }>("truth.json");
export const loadManifest = () => get<ScenarioManifest>("manifest.json");
