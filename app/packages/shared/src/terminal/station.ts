/**
 * Builds the workstation filesystem students explore in the Launch Bay.
 * FASTQ contents are the first reads of the game's simulated libraries
 * (ADR-0009; tools/qc-reports/build_qc_assets.py); file sizes and read counts
 * are those of the real simulated files (content/data/fastq/libraries.json).
 */
import { ANALYSED_SAMPLES, FAILED_QC_SAMPLE, SAMPLES } from "../samples";
import type { ManualRunFile } from "./tools";
import { dir, file, HOME, Vfs, type VDir } from "./vfs";

/** The libraries' FASTQ files: gzip size in bytes (read 1, read 2) and read pairs (generated; see the content package). */
export type LibraryFileInfo = Record<string, { read_pairs: number; bytes: readonly [number, number] }>;

/** First lines of gencode.v50.annotation.gtf (GENCODE human release 50). */
const GTF_HEAD = [
  "##description: evidence-based annotation of the human genome (GRCh38), version 50 (Ensembl 116)",
  "##provider: GENCODE",
  "##contact: gencode-help@ebi.ac.uk",
  "##format: gtf",
  "##date: 2026-04-08",
  'chr1\tHAVANA\tgene\t11121\t24894\t.\t+\t.\tgene_id "ENSG00000290825.2"; gene_type "lncRNA"; gene_name "DDX11L16"; level 2; tag "overlaps_pseudogene";',
  'chr1\tHAVANA\ttranscript\t11121\t14413\t.\t+\t.\tgene_id "ENSG00000290825.2"; transcript_id "ENST00000832824.1"; gene_type "lncRNA"; gene_name "DDX11L16"; transcript_type "lncRNA"; transcript_name "DDX11L16-260"; level 2; tag "TAGENE";',
].join("\n");

const FASTA_HEAD = [">chr1 1", ...Array.from({ length: 12 }, () => "N".repeat(60))].join("\n");

/**
 * What students start from (LO7 task): one row per tube except the last one, which they add; the row of the tube
 * that failed QC is still there, and they remove it (ADR-0010).
 */
export const SAMPLESHEET_TEMPLATE = [
  "sample,fastq_1,fastq_2,strandedness",
  ...SAMPLES.slice(0, -1).map((s) => `${s.name},fastq/${s.name}_1.fastq.gz,fastq/${s.name}_2.fastq.gz,`),
  "",
].join("\n");

/** A complete, valid samplesheet (previews, tests): the seven tubes that passed QC. */
export const SAMPLESHEET_COMPLETE = [
  "sample,fastq_1,fastq_2,strandedness",
  ...ANALYSED_SAMPLES.map((s) => `${s.name},fastq/${s.name}_1.fastq.gz,fastq/${s.name}_2.fastq.gz,auto`),
  "",
].join("\n");

/**
 * Which samples a samplesheet lists, against the experiment: the tube that failed QC must not be there (it would
 * go into the analysis), and every tube that passed must. Returns messages in the console's style (empty = fine).
 * The failed tube is not named: the players found it in the QC reports.
 */
/** Printed under the sample problems: the rule is the station's, not nf-core/rnaseq's (pedagogy review 2026-11-14). */
export const SAMPLE_CHECK_HEADER = "nf-core/rnaseq would run this file. The station also checks the experiment:";
export const SAMPLE_CHECK_NOTE = "Leaving out a failed sample is the scientist's decision, not the pipeline's.";

export function samplesheetSampleProblems(names: ReadonlySet<string>): string[] {
  const out: string[] = [];
  if (names.has(FAILED_QC_SAMPLE))
    out.push("\t◆ One tube failed QC at the QC Observatory: its reads must not go into the analysis. Remove its row.");
  const missing = ANALYSED_SAMPLES.filter((s) => !names.has(s.name)).map((s) => s.name);
  if (missing.length) out.push(`\t◆ ${ANALYSED_SAMPLES.length} tubes passed QC; no row yet for: ${missing.join(", ")}`);
  return out;
}

/** A real input file of the practice run (tools/manual-capture): path, real size, first lines. */
export interface StationInput {
  path: string;
  size: number;
  text?: string;
  gz?: boolean;
  lines?: number;
}

/**
 * The three reference files as they are once unpacked (GENCODE release 50):
 * real sizes; first lines only. They are not on the workstation at the start:
 * the trainee fetches them with wget at the stations that use them (the
 * genome and annotation at the Alignment Starfield, the transcripts at Salmon Run).
 */
export function referenceFiles(inputs: readonly StationInput[] = []): ManualRunFile[] {
  const base: ManualRunFile[] = [
    { path: "genome/GRCh38.primary_assembly.genome.fa", size: 3151417447, text: FASTA_HEAD + "\n", note: "only the first lines of the 3.2 GB genome are loaded" },
    { path: "genome/gencode.v50.annotation.gtf", size: 4685327139, text: GTF_HEAD + "\n", note: "only the first lines of the 4.7 GB annotation are loaded" },
    { path: "genome/gencode.v50.transcripts.fa", size: 1575713375, text: "(sequence data)\n", note: "only the first lines of this file are loaded in the game" },
  ];
  return base.map((f) => {
    const real = inputs.find((i) => i.path === f.path);
    return real ? { ...f, size: real.size, text: real.text ?? f.text } : f;
  });
}

export function buildStation(
  fastqHeads: Record<string, string>,
  inputs: readonly StationInput[] = [],
  ready: readonly ManualRunFile[] = [],
  libraries: LibraryFileInfo = {},
): Vfs {
  const fastq: VDir = dir();
  for (const s of SAMPLES) {
    const meta = libraries[s.name];
    for (const mate of [1, 2] as const) {
      const content = fastqHeads[`${s.name}_${mate}`] ?? "";
      const loadedReads = content.split("\n").filter(Boolean).length / 4;
      fastq.children[`${s.name}_${mate}.fastq.gz`] = file(content, {
        gz: true,
        size: meta?.bytes[mate - 1],
        lines: meta ? meta.read_pairs * 4 : undefined,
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
              "raw_reads/ the first 200,000 read pairs of sample HM27_sensitive_rep1,",
              "           for running each tool by hand: the full files would take hours",
              "index/     ready-made indexes of the reference, built once and shared by everyone:",
              "           index/star (for STAR) and index/salmon (for Salmon)",
              "genome/    not here yet: the reference genome, annotation and transcripts",
              "           (GENCODE release 50) are fetched with wget at the stations that use them",
              "",
              "Try:  ls -l fastq",
              "      zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 4",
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
