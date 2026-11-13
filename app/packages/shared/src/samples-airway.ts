/**
 * TRANSITIONAL (ADR-0009): the airway samples the game used before its
 * simulated dataset. The by-hand stations of Acts II–III, the FastQC reports
 * and the pipeline log replay still play recordings made from the airway
 * reads; they read their sample names and SRA run accessions here until they
 * are re-recorded. Nothing of the differential-expression half may import
 * this file. Delete it together with the last airway recording.
 */
export interface AirwaySample {
  tube: number;
  /** SRA run accession (the FASTQ files were named after it). */
  run: string;
  donor: string;
  condition: "untrt" | "trt";
  name: string;
}

export const AIRWAY_SAMPLES: readonly AirwaySample[] = [
  { tube: 1, run: "SRR1039508", donor: "N61311", condition: "untrt", name: "N61311_untrt" },
  { tube: 2, run: "SRR1039509", donor: "N61311", condition: "trt", name: "N61311_dex" },
  { tube: 3, run: "SRR1039512", donor: "N052611", condition: "untrt", name: "N052611_untrt" },
  { tube: 4, run: "SRR1039513", donor: "N052611", condition: "trt", name: "N052611_dex" },
  { tube: 5, run: "SRR1039516", donor: "N080611", condition: "untrt", name: "N080611_untrt" },
  { tube: 6, run: "SRR1039517", donor: "N080611", condition: "trt", name: "N080611_dex" },
  { tube: 7, run: "SRR1039520", donor: "N061011", condition: "untrt", name: "N061011_untrt" },
  { tube: 8, run: "SRR1039521", donor: "N061011", condition: "trt", name: "N061011_dex" },
];
