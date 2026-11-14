/**
 * The Checkpoint Protocol (lore: docs/lore/world-bible.md §3) and the dummy
 * `nextflow` command. In-world console messages are prefixed with ◆ so they
 * are never mistaken for real Nextflow output.
 */
import { ANALYSED_SAMPLES } from "../samples";
import {
  parseCsv,
  parseParamsYaml,
  parseScalar,
  validateParams,
  validateSamplesheet,
  VALIDATION_HEADER,
  type ParamValue,
  type Params,
} from "./params";
import { BIOTYPE_WARNING, biotypeWarning, COMPLETION_LINE, planRun, renderHeader, renderProcessLine, type Layer, type RunPlan } from "./pipeline";
import { SAMPLE_CHECK_NOTE, samplesheetSampleProblems } from "./station";
import type { Vfs } from "./vfs";

export type ChamberId = "qc" | "trim" | "align" | "auto" | "launchkey";

export interface ChamberSpec {
  id: ChamberId;
  checkpoint: string;
  title: string;
  /** Keys this console may change compared with the previous successful run. */
  allowed: readonly string[];
  needsResume: boolean;
  /** Layers that must (and must not) run for the stage to count. */
  mustRun: readonly Layer[];
  mustNotRun: readonly Layer[];
}

export const CHAMBERS: Record<ChamberId, ChamberSpec> = {
  qc: { id: "qc", checkpoint: "qc", title: "QC Observatory console", allowed: ["input", "outdir", "fasta", "gtf", "salmon_index", "skip_trimming", "skip_alignment", "skip_pseudo_alignment"], needsResume: false, mustRun: ["qc"], mustNotRun: ["trim", "align"] },
  trim: { id: "trim", checkpoint: "trim", title: "Trimming Mill console", allowed: ["skip_trimming", "trimmer", "extra_trimgalore_args", "min_trimmed_reads"], needsResume: true, mustRun: ["qc", "trim"], mustNotRun: ["align"] },
  align: { id: "align", checkpoint: "align", title: "Alignment Starfield console", allowed: ["skip_alignment", "aligner"], needsResume: true, mustRun: ["qc", "trim", "align"], mustNotRun: [] },
  // ADR-0007: after every tool was run by hand, one launch runs the whole pipeline on all samples.
  auto: { id: "auto", checkpoint: "auto", title: "Flow Engine console", allowed: [], needsResume: false, mustRun: ["qc", "trim", "align"], mustNotRun: [] },
  launchkey: { id: "launchkey", checkpoint: "launchkey", title: "Council Chamber — Master Launch Key", allowed: [], needsResume: false, mustRun: ["qc", "trim", "align"], mustNotRun: [] },
};

const PROTOCOL = (msg: string) => `\u001b[36m◆ CHECKPOINT PROTOCOL:\u001b[0m ${msg}`;
const CONSOLE = (msg: string) => `\u001b[36m◆\u001b[0m ${msg}`;

export interface NextflowContext {
  chamber: ChamberId | null;
  /** Params of the last successful run in the station (the growing params.yaml). */
  lastParams: Params | null;
  cache: Record<string, string>;
  runIndex: number;
  seed: number;
}

export interface NextflowResult {
  lines: string[];
  ok: boolean;
  plan?: RunPlan;
  params?: Params;
  reached?: string;
  /** Files created by the run (path -> content). */
  files: Array<{ path: string; content: string; size?: number }>;
}

interface ParsedArgv {
  sub: string;
  pipeline?: string;
  revision?: string;
  profile?: string;
  paramsFile?: string;
  resume: boolean;
  cliParams: Params;
  unknownOption?: string;
}

const NF_OPTIONS_WITH_VALUE = new Set(["-r", "-revision", "-profile", "-params-file", "-c", "-w", "-work-dir", "-name", "-with-trace", "-ansi-log"]);

export function parseNextflowArgv(argv: string[]): ParsedArgv {
  const out: ParsedArgv = { sub: argv[0] ?? "", resume: false, cliParams: {} };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const eq = a.indexOf("=");
      const key = eq > 0 ? a.slice(2, eq) : a.slice(2);
      let value: string;
      if (eq > 0) value = a.slice(eq + 1);
      else if (argv[i + 1] !== undefined && !argv[i + 1]!.startsWith("-")) value = argv[++i]!;
      else value = "true"; // a bare --flag reaches nf-schema as the text "true"
      out.cliParams[key] = value;
    } else if (a.startsWith("-")) {
      if (a === "-resume") out.resume = true;
      else if (NF_OPTIONS_WITH_VALUE.has(a)) {
        const v = argv[++i] ?? "";
        if (a === "-r" || a === "-revision") out.revision = v;
        else if (a === "-profile") out.profile = v;
        else if (a === "-params-file") out.paramsFile = v;
      } else if (!out.unknownOption) out.unknownOption = a;
    } else if (!out.pipeline) out.pipeline = a;
  }
  return out;
}

export function executeNextflow(vfs: Vfs, argv: string[], ctx: NextflowContext): NextflowResult {
  const res: NextflowResult = { lines: [], ok: false, files: [] };
  const a = parseNextflowArgv(argv);
  if (a.sub === "-version" || a.sub === "-v" || a.sub === "--version") {
    res.lines.push("", "      N E X T F L O W", "      version 26.04.6 build 12646", "      http://nextflow.io", "");
    res.ok = true;
    return res;
  }
  if (a.unknownOption) {
    res.lines.push(`Unknown option: ${a.unknownOption} -- Check the available commands and options and syntax with 'help'`);
    return res;
  }
  if (a.sub !== "run") {
    res.lines.push("Usage: nextflow run nf-core/rnaseq -r 3.27.0 -profile docker -params-file params.yaml [-resume]");
    return res;
  }
  if (a.pipeline !== "nf-core/rnaseq") {
    res.lines.push(CONSOLE(`This workstation only has nf-core/rnaseq installed (you asked for '${a.pipeline ?? ""}').`));
    return res;
  }
  if (!ctx.chamber) {
    res.lines.push(PROTOCOL("this terminal is for inspecting files. Pipeline runs happen at the chamber consoles."));
    return res;
  }
  const spec = CHAMBERS[ctx.chamber];
  if (!a.profile || !/^(docker|singularity|apptainer|conda)$/.test(a.profile)) {
    res.lines.push(CONSOLE("Add -profile docker so every tool runs in its pinned container (this station uses Docker)."));
    return res;
  }
  if (a.revision && a.revision !== "3.27.0") {
    res.lines.push(CONSOLE(`Release ${a.revision} is not installed here; the station pins nf-core/rnaseq 3.27.0.`));
    return res;
  }

  // ---- params: file first, CLI overrides (Nextflow precedence)
  let fileParams: Params = {};
  if (a.paramsFile) {
    if (!vfs.exists(a.paramsFile)) {
      res.lines.push(CONSOLE(`No params file at '${a.paramsFile}'. Check the name with: ls`));
      return res;
    }
    const parsed = parseParamsYaml(vfs.readFile(a.paramsFile).content);
    if (parsed.errors.length) {
      res.lines.push(...parsed.errors.map((e) => CONSOLE(e)));
      return res;
    }
    fileParams = parsed.params;
  }
  const fromCli = new Set(Object.keys(a.cliParams));
  const params: Params = { ...fileParams };
  for (const [k, v] of Object.entries(a.cliParams)) params[k] = String(v);

  if (Object.values(params).some((v) => typeof v === "string" && /^_+$/.test(v))) {
    const blanks = Object.entries(params).filter(([, v]) => typeof v === "string" && /^_+$/.test(v)).map(([k]) => k);
    res.lines.push(CONSOLE(`params.yaml still has blanks (____) for: ${blanks.join(", ")}. Fill them in from what you ran by hand.`));
    return res;
  }
  if (ctx.chamber === "auto") {
    const missing = ["trimmer", "aligner"].filter((k) => params[k] === undefined);
    if (missing.length) {
      res.lines.push(CONSOLE(`Write ${missing.join(" and ")} in params.yaml even though the pipeline has defaults: the file is the record of what was run.`));
      return res;
    }
  }

  // ---- Checkpoint Protocol (before anything is launched)
  if (spec.needsResume && !a.resume) {
    res.lines.push(PROTOCOL("relaunch with -resume so the Cache Vault reuses the stages that already finished."));
    return res;
  }
  if (spec.allowed.length && ctx.lastParams && ctx.chamber !== "qc") {
    const changed = diffKeys(ctx.lastParams, params);
    const illegal = changed.filter((k) => !spec.allowed.includes(k));
    if (illegal.length) {
      res.lines.push(PROTOCOL(`the ${spec.title} only accepts changes to: ${spec.allowed.join(", ")}.`), CONSOLE(`You also changed: ${illegal.join(", ")}. Put those back as they were.`));
      return res;
    }
  }

  const anyAuto = sheetHasAuto(vfs, params.input);
  const plan = planRun(params, ctx.cache, { resume: a.resume, seed: ctx.seed, runIndex: ctx.runIndex, anyAuto });
  res.lines.push(...renderHeader(params, plan.runName, a.profile));

  // ---- nf-schema validation (real formats)
  const exists = (p: string) => vfs.exists(p);
  const v = validateParams(params, fromCli, exists);
  const errors = [...v.errors];
  if (typeof params.input === "string" && vfs.exists(params.input) && !errors.some((e) => e.includes("--input"))) {
    errors.push(...validateSamplesheet(params.input, vfs.readFile(params.input).content, exists));
  }
  if (v.warnings.length) res.lines.push("WARN: The following invalid input values have been detected:", "", ...v.warnings, "");
  if (errors.length) {
    res.lines.push(...VALIDATION_HEADER, ...errors);
    return res;
  }
  // the real pipeline would run on any valid samplesheet; the game stops a run that includes the tube that failed
  // QC or leaves out one that passed (ADR-0010)
  if (typeof params.input === "string" && vfs.exists(params.input)) {
    const names = new Set(parseCsv(vfs.readFile(params.input).content).rows.map((r) => r.sample ?? ""));
    const problems = samplesheetSampleProblems(names);
    if (problems.length) {
      res.lines.push(CONSOLE(`${params.input} is valid, but it does not list the right samples:`), ...problems.map((e) => e.replace(/\t/g, "    ")), CONSOLE(SAMPLE_CHECK_NOTE));
      return res;
    }
  }
  if (params.fasta === undefined || params.gtf === undefined) {
    res.lines.push(CONSOLE("The pipeline needs a genome (fasta) and a matching annotation (gtf) before it can run."));
    return res;
  }
  if (params.trimmer === "fastp") {
    res.lines.push(CONSOLE("fastp is a valid --trimmer in real life; this prototype only simulates the default (trimgalore)."));
    return res;
  }

  // ---- stage check: did this run do exactly this chamber's stage?
  const missing = spec.mustRun.filter((l) => !plan.layers.has(l));
  const extra = spec.mustNotRun.filter((l) => plan.layers.has(l));
  if (missing.length || extra.length) {
    res.lines.push(PROTOCOL(stageHint(ctx.chamber, missing, extra)));
    return res;
  }

  // printed by the real pipeline while it builds the workflow, before the first task (run of 2026-11-13)
  if (biotypeWarning(params)) res.lines.push(...BIOTYPE_WARNING);
  res.lines.push("executor >  local (" + plan.submitted + ")");
  res.lines.push(...plan.lines.map(renderProcessLine));
  res.lines.push(COMPLETION_LINE, "");
  res.ok = true;
  res.plan = plan;
  res.params = params;
  res.reached = spec.checkpoint;
  res.files = stageFiles(plan.layers, String(params.outdir ?? "results"));
  return res;
}

function diffKeys(a: Params, b: Params): string[] {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].filter((k) => String(a[k] ?? "") !== String(b[k] ?? ""));
}

function sheetHasAuto(vfs: Vfs, input: ParamValue | undefined): boolean {
  if (typeof input !== "string" || !vfs.exists(input)) return false;
  return parseCsv(vfs.readFile(input).content).rows.some((r) => r.strandedness === "auto");
}

function stageHint(chamber: ChamberId, missing: Layer[], extra: Layer[]): string {
  const names: Record<string, string> = { qc: "raw-read QC", trim: "trimming", align: "alignment + quantification", strand: "strandedness check", ref: "reference preparation", report: "MultiQC" };
  const parts: string[] = [];
  if (missing.length) parts.push(`this run would skip ${missing.map((m) => names[m]).join(", ")}`);
  if (extra.length) parts.push(`this console cannot start ${extra.map((m) => names[m]).join(", ")} yet`);
  const fix: Record<ChamberId, string> = {
    qc: "For the first run keep skip_trimming: true, skip_alignment: true and skip_pseudo_alignment: true.",
    trim: "Turn trimming on (skip_trimming: false) but keep skip_alignment: true.",
    align: "Turn alignment on (skip_alignment: false) with aligner: star_salmon.",
    auto: "The automated run does every stage you ran by hand: no skip_* lines, and aligner: star_salmon.",
    launchkey: "The production run needs every stage: remove all skip_* lines.",
  };
  return `${parts.join("; ")}. ${fix[chamber]}`;
}

/** Output files that appear after a successful run (names follow the real results/ layout). */
export function stageFiles(layers: Set<Layer>, outdir: string): Array<{ path: string; content: string; size?: number }> {
  const files: Array<{ path: string; content: string; size?: number }> = [];
  const note = (what: string) => `(${what} — in the full game this opens in the report viewer)\n`;
  for (const s of ANALYSED_SAMPLES) {
    if (layers.has("qc")) {
      for (const r of [1, 2]) files.push({ path: `${outdir}/fastqc/raw/${s.name}_raw_${r}_fastqc.html`, content: note("FastQC HTML report"), size: 630_000 });
    }
    if (layers.has("trim")) {
      for (const r of [1, 2]) {
        files.push({ path: `${outdir}/trimgalore/${s.name}_trimmed_${r}.fastq.gz_trimming_report.txt`, content: note("Trim Galore report") });
        files.push({ path: `${outdir}/fastqc/trim/${s.name}_trimmed_${r}_val_${r}_fastqc.html`, content: note("FastQC HTML report"), size: 610_000 });
      }
    }
    if (layers.has("align")) {
      files.push({ path: `${outdir}/star_salmon/${s.name}.markdup.sorted.bam`, content: "(binary BAM)\n", size: 2_400_000_000 });
      files.push({ path: `${outdir}/star_salmon/${s.name}.markdup.sorted.bam.bai`, content: "(binary index)\n", size: 4_100_000 });
      files.push({ path: `${outdir}/star_salmon/log/${s.name}.Log.final.out`, content: note("STAR alignment summary") });
    }
  }
  if (layers.has("align")) {
    for (const f of ["gene_counts", "gene_counts_length_scaled", "gene_counts_scaled", "gene_lengths", "gene_tpm", "transcript_counts", "transcript_tpm", "tx2gene"]) {
      files.push({ path: `${outdir}/star_salmon/salmon.merged.${f}.tsv`, content: note(`salmon.merged.${f}.tsv`) });
    }
    files.push({ path: `${outdir}/star_salmon/deseq2_qc/deseq2.pca.vals.txt`, content: note("DESeq2 QC PCA values") });
    files.push({ path: `${outdir}/multiqc/star_salmon/multiqc_report.html`, content: note("MultiQC report"), size: 5_200_000 });
  } else if (layers.has("report")) {
    files.push({ path: `${outdir}/multiqc/multiqc_report.html`, content: note("MultiQC report"), size: 3_100_000 });
  }
  files.push({ path: `${outdir}/pipeline_info/nf_core_rnaseq_software_mqc_versions.yml`, content: "Workflow:\n    nf-core/rnaseq: v3.27.0-ga1fcddd\n    Nextflow: 26.04.6\n" });
  return files;
}

/**
 * params.yaml as handed out at the Flow Engine console (ADR-0007): one line per
 * decision the player already made by hand; the blanks are theirs to fill.
 */
export function autoParamsTemplate(): string {
  return [
    "# params.yaml — everything you did by hand, written down once for all 7 samples",
    "input: ____          # the samplesheet: which FASTQ files belong to which sample",
    "outdir: results",
    "fasta: ____          # the genome sequence you downloaded (the pipeline builds its indexes from it)",
    "gtf: ____            # the annotation you downloaded with it",
    "trimmer: ____        # the trimming tool you ran in the Trimming Mill",
    "aligner: ____        # the route you ran by hand: STAR aligns, Salmon counts",
    "",
  ].join("\n");
}

/** A complete, valid params.yaml for the automated run (previews, tests). */
export function autoParamsComplete(): string {
  return [
    "input: samplesheet.csv",
    "outdir: results",
    "fasta: genome/GRCh38.primary_assembly.genome.fa",
    "gtf: genome/gencode.v50.annotation.gtf",
    "trimmer: trimgalore",
    "aligner: star_salmon",
    "",
  ].join("\n");
}

/** Initial params.yaml template of the staged (Checkpoint Protocol) consoles. */
export function starterParams(): string {
  return [
    "# params.yaml — grows one chamber at a time (Checkpoint Protocol)",
    "input: samplesheet.csv",
    "outdir: results",
    "fasta: genome/GRCh38.primary_assembly.genome.fa",
    "gtf: genome/gencode.v50.annotation.gtf",
    "skip_trimming: true",
    "skip_alignment: true",
    "skip_pseudo_alignment: true",
    "",
  ].join("\n");
}

export { parseScalar };
