/**
 * Dummy-run model of nf-core/rnaseq 3.27.0 for the game's samples (ADR-0004).
 * Process names and display order are copied from real 3.27.0 runs
 * (app/tools/nfcore-capture/captured/). Which processes run, and their tags,
 * follow the real run of the game's simulated libraries (reverse-stranded, 2 ×
 * 100 bases) with GENCODE release 50 (app/tools/dataset-sim, 2026-11-13). The
 * timing of the replay is SIMULATED.
 */
import { hashString } from "../rng";
import { SAMPLES } from "../samples"; // all eight tubes go through the pipeline (ADR-0015)
import { defaultOf, SCHEMA_PARAMS, type Params } from "./params";

export type Layer = "ref" | "qc" | "trim" | "strand" | "align" | "report" | "off";

interface ProcessDef {
  name: string; // without the NFCORE_RNASEQ: prefix
  layer: Layer;
  perSample?: boolean;
  tag?: string;
}

const P = (name: string, layer: Layer, perSample = false, tag?: string): ProcessDef => ({ name, layer, perSample, tag });

/** Real display order (from the ANSI log of a real 3.27.0 run). */
export const PROCESSES: readonly ProcessDef[] = [
  // the trainee gives the unpacked annotation (gunzip at the Alignment Starfield): nothing to unpack
  P("PREPARE_GENOME_REFERENCES:GUNZIP_GTF", "off"),
  P("PREPARE_GENOME_REFERENCES:CUSTOM_GTFFILTER", "align", false, "gencode.v50.annotation.filtered"),
  P("PREPARE_GENOME_REFERENCES:GUNZIP_ADDITIONAL_FASTA", "off"),
  P("PREPARE_GENOME_REFERENCES:CUSTOM_CATADDITIONALFASTA", "off"),
  P("PREPARE_GENOME_REFERENCES:EAUTILS_GTF2BED", "ref", false, "gencode.v50.annotation.filtered"),
  P("PREPARE_GENOME_REFERENCES:SAMTOOLS_FAIDX", "ref", false, "GRCh38.primary_assembly.genome.fa"),
  P("PREPARE_GENOME_INDICES:BBMAP_BBSPLIT", "off"),
  P("PREPARE_GENOME_INDICES:STAR_GENOMEGENERATE", "align", false, "GRCh38.primary_assembly.genome.fa"),
  P("PREPARE_GENOME_INDICES:UNTAR_SALMON_INDEX", "strand", false, "salmon_index.tar.gz"),
  P("RNASEQ:SAMTOOLS_INDEX", "off"),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:CAT_FASTQ", "off"),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FQ_LINT", "qc", true),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_FASTQC_UMITOOLS_TRIMGALORE:FASTQC", "qc", true),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_FASTQC_UMITOOLS_TRIMGALORE:TRIMGALORE", "trim", true),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FQ_LINT_AFTER_TRIMMING", "trim", true),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:BBMAP_BBSPLIT", "off"),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FQ_LINT_AFTER_BBSPLIT", "off"),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQC_FILTERED", "off"),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_SUBSAMPLE_FQ_SALMON:FQ_SUBSAMPLE", "strand", true),
  P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_SUBSAMPLE_FQ_SALMON:SALMON_QUANT", "strand", true),
  P("RNASEQ:ALIGN_STAR:STAR_ALIGN", "align", true),
  P("RNASEQ:ALIGN_STAR:BAM_SORT_STATS_SAMTOOLS:SAMTOOLS_SORT", "align", true),
  P("RNASEQ:ALIGN_STAR:BAM_SORT_STATS_SAMTOOLS:SAMTOOLS_INDEX", "align", true),
  P("RNASEQ:ALIGN_STAR:BAM_SORT_STATS_SAMTOOLS:BAM_STATS_SAMTOOLS:SAMTOOLS_STATS", "align", true),
  P("RNASEQ:ALIGN_STAR:BAM_SORT_STATS_SAMTOOLS:BAM_STATS_SAMTOOLS:SAMTOOLS_FLAGSTAT", "align", true),
  P("RNASEQ:ALIGN_STAR:BAM_SORT_STATS_SAMTOOLS:BAM_STATS_SAMTOOLS:SAMTOOLS_IDXSTATS", "align", true),
  P("RNASEQ:QUANTIFY_BAM_SALMON:SALMON_QUANT", "align", true),
  P("RNASEQ:QUANTIFY_BAM_SALMON:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:CUSTOM_TX2GENE", "align", false, "null"),
  P("RNASEQ:QUANTIFY_BAM_SALMON:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:TXIMETA_TXIMPORT", "align", false, "all_samples"),
  P("RNASEQ:QUANTIFY_BAM_SALMON:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:SE_GENE_UNIFIED", "align", false, "all_samples"),
  P("RNASEQ:QUANTIFY_BAM_SALMON:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:SE_TRANSCRIPT_UNIFIED", "align", false, "all_samples"),
  P("RNASEQ:DESEQ2_QC_BAM_SALMON", "align", false, ""),
  P("RNASEQ:BAM_MARKDUPLICATES_PICARD:PICARD_MARKDUPLICATES", "align", true),
  P("RNASEQ:BAM_MARKDUPLICATES_PICARD:SAMTOOLS_INDEX", "align", true),
  P("RNASEQ:BAM_MARKDUPLICATES_PICARD:BAM_STATS_SAMTOOLS:SAMTOOLS_STATS", "align", true),
  P("RNASEQ:BAM_MARKDUPLICATES_PICARD:BAM_STATS_SAMTOOLS:SAMTOOLS_FLAGSTAT", "align", true),
  P("RNASEQ:BAM_MARKDUPLICATES_PICARD:BAM_STATS_SAMTOOLS:SAMTOOLS_IDXSTATS", "align", true),
  P("RNASEQ:STRINGTIE_STRINGTIE", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:PRESEQ_LCEXTRAP", "off"),
  // biotype QC: skipped with a GENCODE GTF unless gencode or featurecounts_group_type says gene_type (biotypeQc)
  P("RNASEQ:BAM_QC_RNASEQ:SUBREAD_FEATURECOUNTS", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:CUSTOM_MULTIQCCUSTOMBIOTYPE", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:SAMTOOLS_SORT_QUALIMAP", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:QUALIMAP_RNASEQ", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:DUPRADAR", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_BAMSTAT", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_INNERDISTANCE", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_INFEREXPERIMENT", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_JUNCTIONANNOTATION", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_JUNCTIONSATURATION", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_READDISTRIBUTION", "align", true),
  P("RNASEQ:BAM_QC_RNASEQ:BAM_RSEQC:RSEQC_READDUPLICATION", "align", true),
  // the game's libraries are stranded: the real run made forward, reverse and combined bigWigs
  P("RNASEQ:BEDTOOLS_GENOMECOV_FW", "align", true),
  P("RNASEQ:BEDTOOLS_GENOMECOV_REV", "align", true),
  P("RNASEQ:BEDTOOLS_GENOMECOV_COMBINED", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_FORWARD:UCSC_BEDCLIP", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_FORWARD:UCSC_BEDGRAPHTOBIGWIG", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_REVERSE:UCSC_BEDCLIP", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_REVERSE:UCSC_BEDGRAPHTOBIGWIG", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_COMBINED:UCSC_BEDCLIP", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_COMBINED:UCSC_BEDGRAPHTOBIGWIG", "align", true),
  P("RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:SALMON_QUANT", "off"),
  P("RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:CUSTOM_TX2GENE", "off"),
  P("RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:TXIMETA_TXIMPORT", "off"),
  P("RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:SE_GENE_UNIFIED", "off"),
  P("RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:SE_TRANSCRIPT_UNIFIED", "off"),
  P("RNASEQ:DESEQ2_QC_PSEUDO", "off"),
  P("RNASEQ:MULTIQC_RNASEQ:MULTIQC", "report", false, "multiqc_report"),
];

const truthy = (v: unknown) => v === true || v === "true";

/**
 * Processes that a run with the game's parameters never creates (their branch of the workflow is not taken), so the
 * real log does not list them; the other "off" processes are created but get no task and show as "[-        ] … -".
 * From the real run of 2026-11-13 ("Creating process" lines of nextflow.log; F-NF-007).
 */
const NEVER_CREATED = new Set([
  "PREPARE_GENOME_REFERENCES:GUNZIP_GTF",
  "PREPARE_GENOME_REFERENCES:GUNZIP_ADDITIONAL_FASTA",
  "PREPARE_GENOME_REFERENCES:CUSTOM_CATADDITIONALFASTA",
  "PREPARE_GENOME_INDICES:BBMAP_BBSPLIT",
  "RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:BBMAP_BBSPLIT",
  "RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FQ_LINT_AFTER_BBSPLIT",
  "RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQC_FILTERED",
  "RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:SALMON_QUANT",
  "RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:CUSTOM_TX2GENE",
  "RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:TXIMETA_TXIMPORT",
  "RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:SE_GENE_UNIFIED",
  "RNASEQ:QUANTIFY_PSEUDO_ALIGNMENT:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:SE_TRANSCRIPT_UNIFIED",
  "RNASEQ:DESEQ2_QC_PSEUDO",
]);

/** Biotype QC (featureCounts) needs the GTF attribute it groups by: GENCODE has gene_type, not gene_biotype. */
export function biotypeQc(params: Params): boolean {
  if (truthy(params.skip_biotype_qc)) return false;
  return truthy(params.gencode) || params.featurecounts_group_type === "gene_type";
}

/**
 * Whether the pipeline prints its biotype warning: only when neither skip_qc nor skip_biotype_qc is set and the GTF
 * lacks the attribute it groups by, whatever else runs (main.nf, defineQcTools in
 * subworkflows/local/utils_nfcore_rnaseq_pipeline, release 3.27.0; F-NF-007).
 */
export function biotypeWarning(params: Params): boolean {
  return !truthy(params.skip_qc) && !truthy(params.skip_biotype_qc) && !(truthy(params.gencode) || params.featurecounts_group_type === "gene_type");
}

/** The pipeline's real warning when biotype QC is skipped (run of 2026-11-13, GENCODE release 50). */
export const BIOTYPE_WARNING = [
  "WARN: ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  "  Biotype attribute 'gene_biotype' not found on 'exon' rows of the GTF file!",
  "",
  "  Biotype QC will be skipped to circumvent the issue below:",
  "  https://github.com/nf-core/rnaseq/issues/460",
  "",
  "  Amend '--featurecounts_group_type' to change this behaviour.",
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
];

/**
 * Processes for these params. Without a ready-made `salmon_index` the pipeline
 * builds one itself, inside the strand check: MAKE_TRANSCRIPTS_FASTA
 * (transcript sequences cut from the genome with the GTF; tag
 * "rsem/<genome FASTA>") and FASTQ_SUBSAMPLE_FQ_SALMON:SALMON_INDEX (tag
 * "null": its meta map is empty) replace UNTAR_SALMON_INDEX
 * (subworkflows/nf-core/fastq_subsample_fq_salmon, release 3.27.0; the real
 * run of 2026-11-13). SALMON_INDEX is called before FQ_SUBSAMPLE in that
 * subworkflow, so it is listed first; MAKE_TRANSCRIPTS_FASTA is created
 * between EAUTILS_GTF2BED and SAMTOOLS_FAIDX.
 */
function processesFor(params: Params): readonly ProcessDef[] {
  const biotype = biotypeQc(params);
  const out: ProcessDef[] = [];
  for (const def of PROCESSES) {
    if (!biotype && /SUBREAD_FEATURECOUNTS|CUSTOM_MULTIQCCUSTOMBIOTYPE/.test(def.name)) {
      out.push(P(def.name, "off"));
      continue;
    }
    if (params.salmon_index === undefined) {
      if (def.name === "PREPARE_GENOME_INDICES:UNTAR_SALMON_INDEX") continue;
      if (def.name.endsWith("FASTQ_SUBSAMPLE_FQ_SALMON:FQ_SUBSAMPLE")) {
        out.push(P("RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_SUBSAMPLE_FQ_SALMON:SALMON_INDEX", "strand", false, "null"));
      }
    }
    if (def.name === "PREPARE_GENOME_REFERENCES:SAMTOOLS_FAIDX" && params.transcript_fasta === undefined) {
      out.push(P("PREPARE_GENOME_REFERENCES:MAKE_TRANSCRIPTS_FASTA", "align", false, `rsem/${String(params.fasta ?? "genome.fa").split("/").pop()}`));
    }
    out.push(def);
  }
  return out;
}

/** Which layers run for these params (default star_salmon path; trimgalore). */
export function enabledLayers(params: Params, anyAutoStrandedness: boolean): Set<Layer> {
  const on = new Set<Layer>(["ref", "report"]);
  if (!truthy(params.skip_fastqc)) on.add("qc");
  const trimming = !truthy(params.skip_trimming);
  if (trimming) on.add("trim");
  if (anyAutoStrandedness) on.add("strand");
  const aligner = String(params.aligner ?? defaultOf("aligner") ?? "star_salmon");
  if (!truthy(params.skip_alignment) && aligner === "star_salmon") on.add("align");
  if (truthy(params.skip_multiqc)) on.delete("report");
  return on;
}

/** Cache signature of each layer: a task re-runs when its inputs or script change. */
function layerSignature(layer: Layer, p: Params, runIndex: number): string {
  const v = (k: string) => String(p[k] ?? "");
  const trimSig = `${v("input")}|${v("trimmer")}|${v("extra_trimgalore_args")}|${v("min_trimmed_reads")}`;
  switch (layer) {
    case "ref":
      return `${v("fasta")}|${v("gtf")}`;
    case "qc":
      return v("input");
    case "trim":
      return trimSig;
    case "strand":
      return `${trimSig}|${v("salmon_index")}`;
    case "align":
      return `${trimSig}|${v("fasta")}|${v("gtf")}|${v("aligner")}`;
    case "report":
      return `run-${runIndex}`; // MultiQC never caches (verified)
    case "off":
      return "";
  }
}

export interface ProcessLine {
  process: string;
  hash: string | null;
  tag: string;
  total: number;
  cached: number;
  layer: Layer;
}

export interface RunPlan {
  runName: string;
  layers: Set<Layer>;
  lines: ProcessLine[];
  /** process -> signature of what has executed after this run (for the next -resume). */
  cache: Record<string, string>;
  submitted: number;
  cachedTotal: number;
}

const ADJ = ["loquacious", "tiny", "romantic", "pensive", "jolly", "stoic", "curious", "elated", "modest", "sleepy", "tender", "zen", "nostalgic", "peaceful", "hopeful", "special"];
const SCI = ["poincare", "mcclintock", "church", "franklin", "hodgkin", "meitner", "noether", "sanger", "lovelace", "turing", "mendel", "curie", "darwin", "goldberg", "lamarr", "ramanujan"];

export function runName(seed: number): string {
  return `${ADJ[seed % ADJ.length]}_${SCI[Math.floor(seed / ADJ.length) % SCI.length]}`;
}

export function taskHash(seed: string): string {
  const h = hashString(seed).toString(16).padStart(8, "0");
  return `${h.slice(0, 2)}/${h.slice(2, 8)}`;
}

export function planRun(
  params: Params,
  prevCache: Record<string, string>,
  opts: { resume: boolean; seed: number; runIndex: number; anyAuto: boolean },
): RunPlan {
  const layers = enabledLayers(params, opts.anyAuto);
  const cache: Record<string, string> = { ...prevCache };
  const lines: ProcessLine[] = [];
  let submitted = 0;
  let cachedTotal = 0;
  const lastSample = SAMPLES[SAMPLES.length - 1]!.name;
  for (const def of processesFor(params)) {
    if (def.layer === "off" && NEVER_CREATED.has(def.name)) continue;
    if (def.layer === "off" || !layers.has(def.layer)) {
      lines.push({ process: def.name, hash: null, tag: "", total: 0, cached: 0, layer: def.layer });
      continue;
    }
    const sig = layerSignature(def.layer, params, opts.runIndex);
    const hit = opts.resume && prevCache[def.name] === sig;
    const total = def.perSample ? SAMPLES.length : 1;
    if (hit) cachedTotal += total;
    else submitted += total;
    cache[def.name] = sig;
    lines.push({
      process: def.name,
      hash: taskHash(`${def.name}|${sig}|${hit ? "cached" : opts.runIndex}|${opts.seed}`),
      tag: def.perSample ? lastSample : (def.tag ?? ""),
      total,
      cached: hit ? total : 0,
      layer: def.layer,
    });
  }
  return { runName: runName(opts.seed + opts.runIndex * 7), layers, lines, cache, submitted, cachedTotal };
}

export function renderProcessLine(l: ProcessLine): string {
  const name = `NFCORE_RNASEQ:${l.process}`;
  if (!l.hash) return `\u001b[2m[-        ] process > ${name} -\u001b[0m`;
  const tag = l.tag ? ` (${l.tag})` : "";
  const cached = l.cached ? `, cached: ${l.cached}` : "";
  return `[\u001b[34m${l.hash}\u001b[0m] process > ${name}${tag} [100%] ${l.total} of ${l.total}${cached} \u001b[32m✔\u001b[0m`;
}

// ------------------------------------------------------------- header

const BANNER = [
  "------------------------------------------------------",
  "                                        ,--./,-.",
  "        ___     __   __   __   ___     /,-._.--~'",
  "  |\\ | |__  __ /  ` /  \\ |__) |__         }  {",
  "  | \\| |       \\__, \\__/ |  \\ |___     \\`-._,-`-,",
  "                                        `._,._,'",
  "  nf-core/rnaseq 3.27.0",
  "------------------------------------------------------",
];

/** Header as printed by Nextflow + nf-core (only params differing from defaults). */
export function renderHeader(params: Params, name: string, profile: string): string[] {
  const out = [
    " N E X T F L O W   ~  version 26.04.6",
    "",
    // ANSI log (passD_ansi-rendered.txt): no " - " before "revision:" (the classic log has one)
    `Launching \`https://github.com/nf-core/rnaseq\` [${name}] revision: a1fcdddd3b [3.27.0]`,
    "",
    ...BANNER,
    "",
  ];
  const groups = new Map<string, string[]>();
  for (const [k, v] of Object.entries(params)) {
    const spec = SCHEMA_PARAMS.get(k);
    if (!spec || v === defaultOf(k)) continue;
    const g = groups.get(spec.group) ?? [];
    g.push(`  \u001b[34m${k.padEnd(26)}\u001b[0m: \u001b[32m${String(v)}\u001b[0m`);
    groups.set(spec.group, g);
  }
  for (const [group, rows] of groups) out.push(`\u001b[1m${group}\u001b[0m`, ...rows, "");
  out.push(
    "\u001b[1mCore Nextflow options\u001b[0m",
    `  \u001b[34m${"revision".padEnd(26)}\u001b[0m: \u001b[32m3.27.0\u001b[0m`,
    `  \u001b[34m${"runName".padEnd(26)}\u001b[0m: \u001b[32m${name}\u001b[0m`,
    `  \u001b[34m${"containerEngine".padEnd(26)}\u001b[0m: \u001b[32mdocker\u001b[0m`,
    `  \u001b[34m${"launchDir".padEnd(26)}\u001b[0m: \u001b[32m/home/trainee/helix-station\u001b[0m`,
    `  \u001b[34m${"workDir".padEnd(26)}\u001b[0m: \u001b[32m/home/trainee/helix-station/work\u001b[0m`,
    `  \u001b[34m${"profile".padEnd(26)}\u001b[0m: \u001b[32m${profile}\u001b[0m`,
    "",
    "!! Only displaying parameters that differ from the pipeline defaults !!",
    "------------------------------------------------------",
    "",
  );
  return out;
}

export const COMPLETION_LINE = "-\u001b[0;35m[nf-core/rnaseq]\u001b[0;32m Pipeline completed successfully \u001b[0m-";

// ------------------------------------------------------------- playback timing

/** Processes that take noticeably longer in a real run (alignment, quantification, BAM QC). */
const SLOW_PROCESS = /STAR_ALIGN|STAR_GENOMEGENERATE|SALMON_QUANT|SALMON_INDEX|QUALIMAP|SAMTOOLS_SORT|DUPRADAR|RSEQC|HISAT2|RSEM|BOWTIE2/;

/**
 * How long to wait after printing a line of a replayed run, in ms. The log
 * appears line by line like a real run: the header almost at once, about a
 * second per finished process, a few seconds for alignment and
 * quantification, and cached (-resume) or skipped steps almost instantly.
 */
export function playbackDelay(line: string): number {
  // eslint-disable-next-line no-control-regex
  const plain = line.replace(/\u001b\[[0-9;]*m/g, "");
  if (plain.includes("process >")) {
    if (plain.startsWith("[-")) return 120; // not run in this configuration
    const m = /\[100%\] (\d+) of (\d+), cached: (\d+)/.exec(plain);
    if (m && m[3] === m[2]) return 180; // every task reused from the cache
    return SLOW_PROCESS.test(plain) ? 3000 : 1000;
  }
  if (plain.startsWith("executor >")) return 700;
  if (/Pipeline completed|Completed at|Duration|CPU hours|Succeeded/.test(plain)) return 250;
  return 30;
}
