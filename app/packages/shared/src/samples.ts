/**
 * The 8 real samples of the airway study (Himes et al. 2014; GEO GSE52778;
 * SRA SRP033351): 4 airway smooth-muscle donors × {untreated, dexamethasone}.
 * Facts: F-LIB-005, F-DE-007.
 */
export type Condition = "untrt" | "trt";

export interface Sample {
  tube: number;
  run: string; // SRA run accession
  donor: string; // cell line / donor
  condition: Condition;
  /** Sample name used in the samplesheet. */
  name: string;
}

export const SAMPLES: readonly Sample[] = [
  { tube: 1, run: "SRR1039508", donor: "N61311", condition: "untrt", name: "N61311_untrt" },
  { tube: 2, run: "SRR1039509", donor: "N61311", condition: "trt", name: "N61311_dex" },
  { tube: 3, run: "SRR1039512", donor: "N052611", condition: "untrt", name: "N052611_untrt" },
  { tube: 4, run: "SRR1039513", donor: "N052611", condition: "trt", name: "N052611_dex" },
  { tube: 5, run: "SRR1039516", donor: "N080611", condition: "untrt", name: "N080611_untrt" },
  { tube: 6, run: "SRR1039517", donor: "N080611", condition: "trt", name: "N080611_dex" },
  { tube: 7, run: "SRR1039520", donor: "N061011", condition: "untrt", name: "N061011_untrt" },
  { tube: 8, run: "SRR1039521", donor: "N061011", condition: "trt", name: "N061011_dex" },
];

export const DONORS = ["N61311", "N052611", "N080611", "N061011"] as const;

export function sampleByTube(tube: number): Sample {
  const s = SAMPLES.find((x) => x.tube === tube);
  if (!s) throw new Error(`unknown tube ${tube}`);
  return s;
}

/** Real dexamethasone-responsive genes (positive controls, F-DE-007). */
export const POSITIVE_CONTROLS = [
  { symbol: "DUSP1", gene: "ENSG00000120129" },
  { symbol: "KLF15", gene: "ENSG00000163884" },
  { symbol: "PER1", gene: "ENSG00000179094" },
  { symbol: "TSC22D3", gene: "ENSG00000157514" },
  { symbol: "FKBP5", gene: "ENSG00000096060" },
  { symbol: "ZBTB16", gene: "ENSG00000109906" },
  { symbol: "CRISPLD2", gene: "ENSG00000103196" },
] as const;
