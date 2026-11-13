/**
 * Dummy-run model of nf-core/rnaseq 3.27.0 for the airway samples (ADR-0004).
 * Process names and display order are copied from real 3.27.0 runs
 * (app/tools/nfcore-capture/captured/). Which processes run in the airway
 * configuration and the timing are SIMULATED until the harvest run exists.
 */
import { hashString } from "../rng";
// airway names until this station is re-recorded on the new dataset (see samples-airway.ts)
import { AIRWAY_SAMPLES as SAMPLES } from "../samples-airway";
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
  P("PREPARE_GENOME_REFERENCES:GUNZIP_GTF", "ref", false, "gencode.v48.annotation.gtf.gz"),
  P("PREPARE_GENOME_REFERENCES:CUSTOM_GTFFILTER", "align", false, "gencode.v48.annotation.filtered"),
  P("PREPARE_GENOME_REFERENCES:GUNZIP_ADDITIONAL_FASTA", "off"),
  P("PREPARE_GENOME_REFERENCES:CUSTOM_CATADDITIONALFASTA", "off"),
  P("PREPARE_GENOME_REFERENCES:EAUTILS_GTF2BED", "ref", false, "gencode.v48.annotation"),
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
  // airway is unstranded: since 3.25.0 only the strand-agnostic bigWig is made
  P("RNASEQ:BEDTOOLS_GENOMECOV_FW", "off"),
  P("RNASEQ:BEDTOOLS_GENOMECOV_REV", "off"),
  P("RNASEQ:BEDTOOLS_GENOMECOV_COMBINED", "align", true),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_FORWARD:UCSC_BEDCLIP", "off"),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_FORWARD:UCSC_BEDGRAPHTOBIGWIG", "off"),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_REVERSE:UCSC_BEDCLIP", "off"),
  P("RNASEQ:BEDGRAPH_BEDCLIP_BEDGRAPHTOBIGWIG_REVERSE:UCSC_BEDGRAPHTOBIGWIG", "off"),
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
 * Processes for these params. Without a ready-made `salmon_index` the pipeline
 * builds one itself: MAKE_TRANSCRIPTS_FASTA (transcript sequences cut from the
 * genome with the GTF; tag = the genome FASTA) and SALMON_INDEX (tag "null":
 * its meta map is empty) replace UNTAR_SALMON_INDEX
 * (subworkflows/local/prepare_genome_{references,indices}, release 3.27.0).
 * Their position in the display order is SIMULATED until the harvest run.
 */
function processesFor(params: Params): readonly ProcessDef[] {
  if (params.salmon_index !== undefined) return PROCESSES;
  const out: ProcessDef[] = [];
  for (const def of PROCESSES) {
    if (def.name === "PREPARE_GENOME_INDICES:UNTAR_SALMON_INDEX") out.push(P("PREPARE_GENOME_INDICES:SALMON_INDEX", "strand", false, "null"));
    else out.push(def);
    if (def.name === "PREPARE_GENOME_REFERENCES:SAMTOOLS_FAIDX" && params.transcript_fasta === undefined) {
      out.push(P("PREPARE_GENOME_REFERENCES:MAKE_TRANSCRIPTS_FASTA", "align", false, "GRCh38.primary_assembly.genome.fa"));
    }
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
    `Launching \`https://github.com/nf-core/rnaseq\` [${name}] - revision: a1fcdddd3b [3.27.0]`,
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
