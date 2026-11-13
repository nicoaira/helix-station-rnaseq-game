/**
 * Builds the workstation filesystem students explore in the Launch Bay.
 * FASTQ contents are REAL reads (first reads of each ENA file, see
 * app/tools/fastq-sampler); sizes are the real ENA file sizes; line counts
 * are real only where ENA metadata pins them down (runs without an extra
 * unpaired file).
 */
// airway names until this station is re-recorded on the new dataset (see samples-airway.ts)
import { AIRWAY_SAMPLES as SAMPLES } from "../samples-airway";
import type { ManualRunFile } from "./tools";
import { dir, file, HOME, Vfs, type VDir } from "./vfs";

/** ENA fastq_bytes for _1/_2 and read counts (ENA portal API, 2026-11-08). */
const ENA: Record<string, { bytes: [number, number]; pairs?: number }> = {
  SRR1039508: { bytes: [1243786980, 1230997455], pairs: 22935521 },
  SRR1039509: { bytes: [1144872640, 1152074727], pairs: 21155707 },
  SRR1039512: { bytes: [1592766115, 1588864003], pairs: 28136282 },
  SRR1039513: { bytes: [918567614, 921283600] },
  SRR1039516: { bytes: [1478023204, 1481099287] },
  SRR1039517: { bytes: [2034416969, 2029298187], pairs: 34298260 },
  SRR1039520: { bytes: [1162698060, 1164935922] },
  SRR1039521: { bytes: [1289159510, 1290887405] },
};

const GTF_HEAD = [
  "##description: evidence-based annotation of the human genome (GRCh38), version 48 (Ensembl 114)",
  "##provider: GENCODE",
  "##contact: gencode-help@ebi.ac.uk",
  "##format: gtf",
  "##date: 2025-01-19",
  'chr1\tHAVANA\tgene\t11121\t24894\t.\t+\t.\tgene_id "ENSG00000290825.2"; gene_type "lncRNA"; gene_name "DDX11L16"; level 2; tag "overlaps_pseudogene";',
  'chr1\tHAVANA\ttranscript\t11121\t14413\t.\t+\t.\tgene_id "ENSG00000290825.2"; transcript_id "ENST00000832824.1"; gene_type "lncRNA"; gene_name "DDX11L16"; transcript_type "lncRNA"; transcript_name "DDX11L16-260"; level 2; tag "TAGENE";',
].join("\n");

const FASTA_HEAD = [">chr1 1", ...Array.from({ length: 12 }, () => "N".repeat(60))].join("\n");

/** What students start from: the last sample's row is missing (LO7 task). */
export const SAMPLESHEET_TEMPLATE = [
  "sample,fastq_1,fastq_2,strandedness",
  ...SAMPLES.slice(0, -1).map((s) => `${s.name},fastq/${s.run}_1.fastq.gz,fastq/${s.run}_2.fastq.gz,`),
  "",
].join("\n");

/** A complete, valid samplesheet (previews, tests). */
export const SAMPLESHEET_COMPLETE = [
  "sample,fastq_1,fastq_2,strandedness",
  ...SAMPLES.map((s) => `${s.name},fastq/${s.run}_1.fastq.gz,fastq/${s.run}_2.fastq.gz,auto`),
  "",
].join("\n");

/** A real input file of the practice run (tools/manual-capture): path, real size, first lines. */
export interface StationInput {
  path: string;
  size: number;
  text?: string;
  gz?: boolean;
  lines?: number;
}

/**
 * The three reference files as they are once unpacked (GENCODE release 48):
 * real sizes; first lines only. They are not on the workstation at the start:
 * the trainee fetches them with wget at the stations that use them (the
 * genome and annotation at the Alignment Starfield, the transcripts at Salmon Run).
 */
export function referenceFiles(inputs: readonly StationInput[] = []): ManualRunFile[] {
  const base: ManualRunFile[] = [
    { path: "genome/GRCh38.primary_assembly.genome.fa", size: 3151417447, text: FASTA_HEAD + "\n", note: "only the first lines of the 3.2 GB genome are loaded" },
    { path: "genome/gencode.v48.annotation.gtf", size: 1810329219, text: GTF_HEAD + "\n", note: "only the first lines of the 1.8 GB annotation are loaded" },
    { path: "genome/gencode.v48.transcripts.fa", size: 616757891, text: "(sequence data)\n", note: "only the first lines of this file are loaded in the game" },
  ];
  return base.map((f) => {
    const real = inputs.find((i) => i.path === f.path);
    return real ? { ...f, size: real.size, text: real.text ?? f.text } : f;
  });
}

export function buildStation(fastqHeads: Record<string, string>, inputs: readonly StationInput[] = [], ready: readonly ManualRunFile[] = []): Vfs {
  const fastq: VDir = dir();
  for (const s of SAMPLES) {
    const meta = ENA[s.run];
    for (const mate of [1, 2] as const) {
      const content = fastqHeads[`${s.run}_${mate}`] ?? "";
      const loadedReads = content.split("\n").filter(Boolean).length / 4;
      fastq.children[`${s.run}_${mate}.fastq.gz`] = file(content, {
        gz: true,
        size: meta?.bytes[mate - 1],
        lines: meta?.pairs !== undefined ? meta.pairs * 4 : undefined,
        note: `only the first ${loadedReads} reads of this file are loaded in the game; the real file is ${(((meta?.bytes[mate - 1]) ?? 0) / 1e9).toFixed(2)} GB`,
      });
    }
  }
  const root = dir({
    home: dir({
      trainee: dir({
        "helix-station": dir({
          "README.txt": file(
            [
              "Helix Station — Launch Bay workstation",
              "",
              "fastq/     raw reads from the Lumen sequencer (8 samples x 2 files)",
              "practice/  the first 200,000 read pairs of sample N61311_untrt (run SRR1039508),",
              "           for running each tool by hand: the full files would take hours",
              "index/     ready-made indexes of the reference, built once and shared by everyone:",
              "           index/star (for STAR) and index/salmon (for Salmon)",
              "genome/    not here yet: the reference genome, annotation and transcripts",
              "           (GENCODE release 48) are fetched with wget at the stations that use them",
              "",
              "Try:  ls -l fastq",
              "      zcat fastq/SRR1039508_1.fastq.gz | head -n 4",
              "      man fastqc",
              "",
            ].join("\n"),
          ),
          fastq,
          "samplesheet.csv": file(SAMPLESHEET_TEMPLATE),
        }),
      }),
    }),
  });
  const vfs = new Vfs(root, HOME);
  // real inputs of the practice run: sizes and first lines come from the capture
  for (const f of inputs) {
    if (f.path.startsWith("genome/")) continue; // fetched by the trainee (referenceFiles)
    const loaded = f.text !== undefined && f.lines !== undefined ? f.text.split("\n").filter(Boolean).length : undefined;
    const note =
      loaded !== undefined
        ? `only the first ${loaded / 4} reads of this file are loaded in the game; the real file has ${(f.lines! / 4).toLocaleString("en")} reads`
        : "only the first lines of this file are loaded in the game";
    if (f.text !== undefined || !vfs.exists(f.path)) vfs.write(f.path, f.text ?? "(binary data)\n", { size: f.size, gz: f.gz, lines: f.lines, note });
  }
  // the station's shared indexes (real file names and sizes of the recorded builds)
  for (const f of ready) vfs.write(f.path, f.text ?? "(binary index data)\n", { size: f.size, gz: f.gz, note: f.note });
  return vfs;
}
