/**
 * Replay of nf-core/differentialabundance 2.0.0 (ADR-0007 §7, ADR-0024): after
 * DESeq2, the volcano plot and the enrichment were done by hand, two small
 * files (a contrasts file and a params file) let the pipeline repeat them.
 *
 * What is real: parameter names, the contrasts-file columns and the analysis
 * profiles (docs/usage.md and nextflow_schema.json of release 2.0.0); and, from
 * one real run with containers of the class's launch (first recorded 2026-11-26; recorded again 2026-11-27
 * with the Sieve's filter, filtering_min_abundance 10 and filtering_min_samples 3, ADR-0018;
 * app/tools/nfcore-capture/capture_de.sh; captured/differentialabundance-2.0.0_nextflow-26.04.6):
 * the header and its colours, every process line in display order with the
 * tags of the 13 tasks that run, the closing lines, the "Outputs:" block (each
 * line cut at the terminal width and marked "…", instructor's decision), and
 * the result folder: every file's name and real size
 * (packages/content/data/manual/de_run.json, from build_de_run.py).
 * The tests check the replay against the recording. Not shown: the pipeline's
 * own numbers. They differ a little from the trainee's by-hand ones, and the game
 * presents them as the same (instructor, 2026-11-26; ADR-0024 "Recording", issue
 * #5): the files that come from the trainee's DESeq2 fit show the by-hand
 * results (DE_BY_HAND_FILES: the DESeq2 table and its filtered rows in the
 * pipeline's columns, the size factors, the normalised counts, and the volcano
 * plot); the other files are names and sizes only. The enrichment is not among
 * them: g:Profiler on one list is not the by-hand GO analysis of up- and
 * down-regulated genes. The recording's tables have gene IDs without their version (see
 * capture_de.sh; issue #4).
 * Simulated: the playback timing, the run name, the task hashes, the launch
 * time. Left out: two lines that depend on the recording machine, not on the
 * launch ("Nextflow 26.10.7 is available", and a WARN about the multi-revision
 * strategy for a pipeline first pulled by an older Nextflow). Reconstructed:
 * how the pipeline reports a design DESeq2 cannot fit (masks 204 and 240,
 * instructor preview only; the error text is DESeq2's own).
 *
 * The launch accepts one design, as the Oracle's station does: DE_REQUIRED_DESIGN
 * (decision B8, ADR-0024).
 */
import { BLOCK_COLUMNS, CONTRAST } from "../samples";
import { DE_REQUIRED_DESIGN, designFormula, designKey, PRACTICE, SIEVE, type DesignKey } from "./tools";
import { parseCsv, parseParamsYaml, type Params } from "./params";
import { runName, taskHash } from "./pipeline";
import type { Vfs } from "./vfs";

export const DE_PIPELINE = {
  name: "nf-core/differentialabundance",
  release: "2.0.0",
  /** Commit of the 2.0.0 tag (from the stub run). */
  revision: "30ed7741fc",
  /** DESeq2 + g:Profiler over-representation: the two analyses done by hand. */
  profile: "rnaseq_deseq2_gprofiler2",
  samples: "de/samples.csv",
  contrasts: "contrasts.csv",
  params: "de_params.yaml",
  matrix: "results/star_salmon/salmon.merged.gene_counts.tsv",
  lengths: "results/star_salmon/salmon.merged.gene_lengths.tsv",
  /** The annotation the counts were made with: the file fetched at the alignment station. */
  gtf: PRACTICE.gtf,
  study: "hxs6014_resistance",
  contrastId: `${CONTRAST.variable}_${CONTRAST.target}_vs_${CONTRAST.reference}`,
} as const;

const DP = DE_PIPELINE;

type DeTag = "study" | "input" | "contrast" | "variable";
const F = "ABUNDANCE_DIFFERENTIAL_FILTER:";
const E = "DIFFERENTIAL_FUNCTIONAL_ENRICHMENT:";
/**
 * Every process line of a 2.0.0 run with `-profile rnaseq_deseq2_gprofiler2`, in display order (the real run of
 * 2026-11-27). Processes with a tag run one task each (13); the others are created but get no task ("[-        ]").
 */
export const DE_PROCESSES: ReadonlyArray<{ name: string; tag?: DeTag }> = [
  { name: "UNTAR" },
  { name: "AFFY_JUSTRMA_RAW" },
  { name: "AFFY_JUSTRMA_NORM" },
  { name: "PROTEUS" },
  { name: "GEOQUERY_GETGEO" },
  { name: "GUNZIP_GTF" },
  { name: "GTF_TO_TABLE", tag: "study" },
  { name: "VALIDATOR", tag: "input" },
  { name: "CUSTOM_MATRIXFILTER", tag: "study" },
  { name: `${F}LIMMA_NORM` },
  { name: `${F}LIMMA_DIFFERENTIAL` },
  { name: `${F}DESEQ2_NORM`, tag: "study" },
  { name: `${F}DESEQ2_DIFFERENTIAL`, tag: "contrast" },
  { name: `${F}PROPR_PROPD` },
  { name: `${F}DREAM_NORM` },
  { name: `${F}VARIANCEPARTITION_DREAM` },
  { name: `${F}CUSTOM_FILTERDIFFERENTIALTABLE`, tag: "contrast" },
  { name: "CSVTK_JOIN", tag: "contrast" },
  { name: `${E}GPROFILER2_GOST`, tag: "contrast" },
  { name: `${E}CUSTOM_TABULARTOGSEAGCT` },
  { name: `${E}CUSTOM_TABULARTOGSEACLS` },
  { name: `${E}CUSTOM_TABULARTOGSEACHIP` },
  { name: `${E}GSEA_GSEA` },
  { name: `${E}DECOUPLER_DECOUPLER` },
  { name: `${E}PROPR_GREA` },
  { name: "PLOT_EXPLORATORY", tag: "variable" },
  { name: "PLOT_DIFFERENTIAL", tag: "contrast" },
  { name: "SHINYNGS_APP", tag: "study" },
  { name: "QUARTONOTEBOOK", tag: "study" },
  { name: "MAKE_REPORT_BUNDLE", tag: "study" },
];
const PREFIX = "NFCORE_DIFFERENTIALABUNDANCE:DIFFERENTIALABUNDANCE:";
const DESEQ2 = `${F}DESEQ2_DIFFERENTIAL`;

/** The recorded run, as build_de_run.py writes it (packages/content/data/manual/de_run.json). */
export interface DeRunCapture {
  /** The recorded study_name and contrast id: file names and lines with them get the trainee's own. */
  study: string;
  contrast: string;
  /** Launch timestamp of the recording (trace_report_suffix); file names hold {ts} and {ts_params}. */
  ts: string;
  params_offset_s: number;
  completed_offset_s: number;
  closing: { Duration: string; "CPU hours": string; Succeeded: string };
  /** The "Outputs:" block: each line (cut at 240 characters) with its real length. */
  outputs: Array<[string, number]>;
  /** The result folder: path under the outdir and real size (no contents, see executeNextflowDe). */
  files: Array<{ path: string; size: number }>;
}

const two = (n: number) => String(n).padStart(2, "0");
/** Nextflow's launch timestamp (trace_report_suffix and the pipeline_info file names): 2026-11-27_11-01-53. */
const nfStamp = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Completed at: 27-Nov-2026 11:04:49" */
const nfDate = (d: Date) => `${two(d.getDate())}-${MONTHS[d.getMonth()]}-${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
const fromStamp = (s: string) => {
  const [y, mo, d, h, mi, se] = s.split(/[-_]/).map(Number);
  return new Date(y!, mo! - 1, d!, h!, mi!, se!);
};

const CONSOLE = (msg: string) => `\u001b[36m◆\u001b[0m ${msg}`;

/** contrasts.csv as handed out: one comparison, its four fields left blank. */
export function contrastsTemplate(): string {
  return ["id,variable,reference,target,blocking", `${DP.contrastId},____,____,____,____`, ""].join("\n");
}

/** de_params.yaml as handed out: one line per thing the player already used by hand. */
export function deParamsTemplate(): string {
  return [
    "# de_params.yaml — the differential analysis you did by hand, written down once",
    `study_name: ${DP.study}`,
    `input: ${DP.samples}                 # the sample table you gave DESeq2`,
    "contrasts: ____                       # the file that says which groups to compare",
    "matrix: ____                          # the gene COUNTS table made by nf-core/rnaseq (ls results/star_salmon)",
    `feature_length_matrix: ${DP.lengths}`,
    "gtf: ____                             # the annotation those counts were made with",
    "filtering_min_abundance: ____         # the Sieve: the fewest reads that count as seen in one sample",
    "filtering_min_samples: ____           # the Sieve: in at least how many samples",
    "outdir: results_de",
    "gprofiler2_organism: hsapiens         # the enrichment step needs the species",
    "",
  ].join("\n");
}

/** Blocking factors of a design as contrasts.csv writes them: the design's columns without the condition, joined by a semicolon. */
const blockingOf = (design: DesignKey): string => design.split("_").slice(0, -1).join(";");
const BLOCK_NAMES: readonly string[] = Object.values(BLOCK_COLUMNS);

export function contrastsComplete(design: DesignKey): string {
  return ["id,variable,reference,target,blocking", `${DP.contrastId},${CONTRAST.variable},${CONTRAST.reference},${CONTRAST.target},${blockingOf(design)}`, ""].join("\n");
}

export function deParamsComplete(): string {
  return [
    `study_name: ${DP.study}`,
    `input: ${DP.samples}`,
    `contrasts: ${DP.contrasts}`,
    `matrix: ${DP.matrix}`,
    `feature_length_matrix: ${DP.lengths}`,
    `gtf: ${DP.gtf}`,
    `filtering_min_abundance: ${SIEVE.minAbundance}`,
    `filtering_min_samples: ${SIEVE.minSamples}`,
    "outdir: results_de",
    "gprofiler2_organism: hsapiens",
    "",
  ].join("\n");
}

export interface ContrastCheck {
  /** Problems, in the station's words (empty when the file is usable). */
  problems: string[];
  /** The design this contrast describes (variable + blocking factors). */
  design?: DesignKey;
  /** The comparison's id: the pipeline names its result files and tags after it. */
  id?: string;
}

/** Check a contrasts file against the documented 2.0.0 CSV format and this experiment's columns. */
export function checkContrasts(text: string): ContrastCheck {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const problems: string[] = [];
  if ((lines[0] ?? "").replace(/\s+/g, "") !== "id,variable,reference,target,blocking") {
    return { problems: ["The first line must be the column names: id,variable,reference,target,blocking"] };
  }
  if (lines.length !== 2) return { problems: [`The file needs exactly one comparison under the header (it has ${Math.max(0, lines.length - 1)}).`] };
  const cells = lines[1]!.split(",").map((c) => c.trim());
  if (cells.some((c) => /^_+$/.test(c))) return { problems: ["contrasts.csv still has blanks (____). For no blocking factor, leave the last field empty."] };
  if (cells.length > 5) return { problems: ["Too many commas in the comparison row. Several blocking factors are separated by a semicolon (;), not a comma."] };
  const { rows } = parseCsv(lines.join("\n"));
  const row = rows[0]!;
  if (!row.id) problems.push("id is empty: it names the result files.");
  if (row.variable !== CONTRAST.variable) problems.push(`variable must be a column of ${DP.samples} that holds the condition: ${row.variable ? `'${row.variable}' is not it` : "it is empty"}.`);
  if (row.reference === CONTRAST.target && row.target === CONTRAST.reference) problems.push(`reference and target are swapped: the reference is the baseline group (${CONTRAST.reference}). Note the order: reference first here, last in R's contrast.`);
  else {
    if (row.reference !== CONTRAST.reference) problems.push(`reference must be a value of the ${CONTRAST.variable} column: the baseline group${row.reference ? ` ('${row.reference}' is not it)` : ""}.`);
    if (row.target !== CONTRAST.target) problems.push(`target must be a value of the ${CONTRAST.variable} column: the group of interest${row.target ? ` ('${row.target}' is not it)` : ""}.`);
  }
  const blocking = (row.blocking ?? "").split(";").map((b) => b.trim()).filter(Boolean);
  const unknown = blocking.filter((b) => !BLOCK_NAMES.includes(b));
  if (unknown.length) problems.push(`blocking: ${unknown.join(", ")} ${unknown.length > 1 ? "are" : "is"} not a column of ${DP.samples} (the columns are ${BLOCK_COLUMNS.line}, ${CONTRAST.variable}, ${BLOCK_COLUMNS.batch}).`);
  if (new Set(blocking).size !== blocking.length) problems.push("blocking names the same column twice.");
  if (problems.length) return { problems };
  return { problems: [], design: designKey(blocking), id: row.id };
}

/** The launch's own texts, from ui.yaml (content as data): the client passes them in. */
export const DE_TEXTS = { de_design_required: ["formula"], de_filter_rule: ["abundance", "samples"] } as const satisfies Record<string, readonly string[]>;
export type DeTextId = keyof typeof DE_TEXTS;

/**
 * The pipeline's result files that hold an analysis the trainee also did by hand (paths as in the recording).
 * They show the trainee's results: the game presents the pipeline's results as the by-hand ones (instructor,
 * 2026-11-26; issue #5).
 */
export const DE_BY_HAND_FILES = {
  results: /^tables\/differential\/[^/]+\/[^/]+\.deseq2\.results\.tsv$/,
  /** the pipeline's filter applied to the trainee's results (made by the scenario builder) */
  filtered: /^tables\/differential\/[^/]+\/[^/]+\.deseq2\.results_filtered\.tsv$/,
  sizefactors: /^other\/deseq2\/[^/]+\/[^/]+\.deseq2\.sizefactors\.tsv$/,
  normalised: /^tables\/processed_abundance\/[^/]+\/all\.normalised_counts\.tsv$/,
  volcano: /^plots\/differential\/[^/]+\/[^/]+\/png\/volcano\.png$/,
} as const;
export type DeByHandFile = keyof typeof DE_BY_HAND_FILES;

/** Columns of the pipeline's DESeq2 table (`<contrast>.deseq2.results.tsv`; first line of the recorded file). */
export const DE_RESULTS_COLUMNS = ["gene_id", "baseMean", "log2FoldChange", "lfcSE", "pvalue", "padj"] as const;

/**
 * The trainee's DESeq2 results as R's write.csv prints them (an unnamed, quoted id column, then baseMean … padj,
 * with `stat`) in the pipeline's table format: tab-separated, `gene_id` first, no `stat`. Same rows, same numbers.
 * Null when a column is missing.
 */
export function pipelineResultsTsv(csvLines: readonly string[]): string | null {
  const unquote = (s: string) => s.trim().replace(/^"(.*)"$/, "$1");
  const [head, ...rows] = csvLines.filter((l) => l.trim());
  const cols = (head ?? "").split(",").map(unquote);
  cols[0] = "gene_id";
  const at = DE_RESULTS_COLUMNS.map((c) => cols.indexOf(c));
  if (at.some((i) => i < 0)) return null;
  const tsv = rows.map((l) => {
    const cells = l.split(",").map(unquote);
    return at.map((i) => cells[i] ?? "").join("\t");
  });
  return [DE_RESULTS_COLUMNS.join("\t"), ...tsv].join("\n") + "\n";
}

export interface DeContext {
  /** Designs DESeq2 cannot fit with this class's tube split, with its real error text. */
  failing: Partial<Record<DesignKey, string>>;
  seed: number;
  text?: Partial<Record<DeTextId, string>>;
  /** The recorded run (de_run.json); without it the result folder gets a note instead of the real files. */
  run?: DeRunCapture | null;
  /** Terminal width: the lines of the "Outputs:" block are cut to it. */
  cols?: number;
  /** Launch time (the run's timestamps); the recording's own when absent. */
  now?: Date;
  /**
   * The trainee's by-hand results for the files of DE_BY_HAND_FILES (from the scenario pack, which only the client
   * loads). `{path}` in a content becomes the file's path. A file without one gets the note "not loaded".
   */
  byHand?: Partial<Record<DeByHandFile, { content: string; note?: string }>>;
}

export interface DeRunResult {
  lines: string[];
  ok: boolean;
  /** The run was launched but DESeq2 stopped it (a design that cannot be fitted). */
  failed?: boolean;
  submitted: number;
  files: Array<{ path: string; content: string; size?: number; note?: string }>;
}

const BANNER = [
  "-\u001b[2m----------------------------------------------------\u001b[0m-",
  "                                        \u001b[0;32m,--.\u001b[0;30m/\u001b[0;32m,-.\u001b[0m",
  "\u001b[0;34m        ___     __   __   __   ___     \u001b[0;32m/,-._.--~'\u001b[0m",
  "\u001b[0;34m  |\\ | |__  __ /  ` /  \\ |__) |__         \u001b[0;33m}  {\u001b[0m",
  "\u001b[0;34m  | \\| |       \\__, \\__/ |  \\ |___     \u001b[0;32m\\`-._,-`-,\u001b[0m",
  "                                        \u001b[0;32m`._,._,'\u001b[0m",
  `\u001b[0;35m  ${DP.name} ${DP.release}\u001b[0m`,
  "-\u001b[2m----------------------------------------------------\u001b[0m-",
];

const HOME = "/home/trainee";
const PROJECT_DIR = `${HOME}/.nextflow/assets/${DP.name}`;

/** Header as nf-core/differentialabundance 2.0.0 prints it, with its colours (the real run of 2026-11-27). */
function renderHeader(p: Params, name: string, profile: string, ts: string): string[] {
  const row = (k: string, v: unknown) => `  \u001b[0;34m${k.padEnd(28)}: \u001b[0;32m${String(v)}\u001b[0m`;
  const group = (title: string, rows: string[]) => [`\u001b[1m${title}\u001b[0m`, ...rows, ""];
  return [
    "\u001b[1m\u001b[38;5;232m\u001b[48;5;43m N E X T F L O W \u001b[0;2m  ~  \u001b[mversion 26.04.6\u001b[m",
    "",
    `Launching\u001b[35m \`https://github.com/${DP.name}\` \u001b[0;2m[\u001b[0;1;36m${name}\u001b[0;2m] \u001b[0;36mrevision: \u001b[0;36m${DP.revision} [${DP.release}]\u001b[m`,
    "",
    // nf-schema's warnings about two settings of the pipeline's config, printed by Nextflow 26.04.6
    "WARN: Unrecognized config option 'validation.defaultIgnoreParams'",
    "WARN: Unrecognized config option 'validation.monochromeLogs'",
    "",
    ...BANNER,
    "",
    ...group("[base] Input/output options", [row("study_name", p.study_name ?? "study"), row("input", p.input), row("contrasts", p.contrasts), row("outdir", p.outdir), row("study_abundance_type", "counts")]),
    ...group("[base] Abundance values", [row("matrix", p.matrix), row("feature_length_matrix", p.feature_length_matrix)]),
    ...group("[base] Observations (e.g. samples) options", [row("observations_name_col", "sample")]),
    ...group("[base] Paramsheet options", [row("paramset_name", DP.profile)]),
    ...group("[preprocessing] GTF parsing options", [row("gtf", p.gtf)]),
    ...group("[preprocessing] Filtering", [row("filtering_min_abundance", p.filtering_min_abundance), row("filtering_min_samples", p.filtering_min_samples)]),
    ...group("[differential] Differential analysis", [row("differential_file_suffix", ".deseq2.results.tsv"), row("differential_min_fold_change", "2.0"), row("differential_max_pval", "1.0")]),
    ...group("[differential] Limma specific options", [row("limma_p_value", "1.0")]),
    ...group("[functional] Functional analysis options", [row("functional_method", "gprofiler2")]),
    ...group("[functional] gprofiler2", [row("gprofiler2_organism", p.gprofiler2_organism)]),
    ...group("Generic options", [row("trace_report_suffix", ts)]),
    ...group("Core Nextflow options", [
      row("revision", DP.release),
      row("runName", name),
      row("containerEngine", "docker"),
      row("container.QUARTONOTEBOOK", "(dynamic resolved)"),
      row("launchDir", `${HOME}/helix-station`),
      row("workDir", `${HOME}/helix-station/work`),
      row("projectDir", PROJECT_DIR),
      row("userName", "trainee"),
      row("profile", profile),
      row("configFiles", `${HOME}/.nextflow/config, ${PROJECT_DIR}/nextflow.config`),
    ]),
    "!! Only displaying parameters that differ from the pipeline defaults !!",
    BANNER[0]!,
    "",
    "* The pipeline",
    "    https://doi.org/10.5281/zenodo.7568000",
    "",
    "* The nf-core framework",
    "    https://doi.org/10.1038/s41587-020-0439-x",
    "* Software dependencies",
    `    https://github.com/${DP.name}/blob/master/CITATIONS.md`,
    "",
  ];
}

function parseArgv(argv: string[]): { sub: string; pipeline?: string; revision?: string; profile?: string; paramsFile?: string; resume: boolean; cli: string[]; unknown?: string } {
  const out: ReturnType<typeof parseArgv> = { sub: argv[0] ?? "", resume: false, cli: [] };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      out.cli.push(a.slice(2).split("=")[0]!);
      if (!a.includes("=") && argv[i + 1] !== undefined && !argv[i + 1]!.startsWith("-")) i++;
    } else if (a === "-resume") out.resume = true;
    else if (a === "-r" || a === "-revision") out.revision = argv[++i] ?? "";
    else if (a === "-profile") out.profile = argv[++i] ?? "";
    else if (a === "-params-file") out.paramsFile = argv[++i] ?? "";
    else if (a.startsWith("-")) out.unknown ??= a;
    else out.pipeline ??= a;
  }
  return out;
}

export const DE_USAGE = `nextflow run ${DP.name} -r ${DP.release} -profile ${DP.profile},docker -params-file ${DP.params}`;

/**
 * Check a `nextflow run nf-core/differentialabundance …` command and its two
 * files; when they describe the analysis done by hand, return the playback.
 */
export function executeNextflowDe(vfs: Vfs, argv: string[], ctx: DeContext): DeRunResult {
  const res: DeRunResult = { lines: [], ok: false, submitted: 0, files: [] };
  const say = (msg: string): DeRunResult => {
    res.lines.push(CONSOLE(msg));
    return res;
  };
  const a = parseArgv(argv);
  if (a.unknown) {
    res.lines.push(`Unknown option: ${a.unknown} -- Check the available commands and options and syntax with 'help'`);
    return res;
  }
  if (a.sub !== "run") {
    res.lines.push(`Usage: ${DE_USAGE}`);
    return res;
  }
  if (a.pipeline !== DP.name) return say(`This console launches ${DP.name} (you asked for '${a.pipeline ?? ""}').`);
  if (a.revision !== DP.release) return say(a.revision ? `Release ${a.revision} is not installed here; the station pins ${DP.name} ${DP.release}.` : `Pin the release with -r ${DP.release}: without it, the same command could run different code next year.`);
  const profiles = (a.profile ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (!profiles.some((x) => /^(docker|singularity|apptainer|conda)$/.test(x))) return say("Add docker to -profile so every tool runs in its pinned container (profiles are separated by a comma, without spaces).");
  if (profiles.includes("rnaseq")) return say(`The rnaseq profile runs DESeq2 only. You also ran an enrichment by hand: use the profile that does both, ${DP.profile}.`);
  if (!profiles.includes(DP.profile)) return say(`Choose the analysis with a profile: ${DP.profile} (DESeq2, then an over-representation analysis), with docker after a comma.`);
  if (a.cli.length) return say(`Keep every setting in ${DP.params}, not on the command line (you passed --${a.cli[0]}): the file is the record of what was run.`);
  if (!a.paramsFile) return say(`Give the settings file: -params-file ${DP.params}`);
  if (!vfs.exists(a.paramsFile)) return say(`No params file at '${a.paramsFile}'. Check the name with: ls`);

  const parsed = parseParamsYaml(vfs.readFile(a.paramsFile).content);
  if (parsed.errors.length) {
    res.lines.push(...parsed.errors.map((e) => CONSOLE(e.replace("params.yaml", a.paramsFile!))));
    return res;
  }
  const p = parsed.params;
  const blanks = Object.entries(p).filter(([, v]) => typeof v === "string" && /^_+$/.test(v)).map(([k]) => k);
  if (blanks.length) return say(`${a.paramsFile} still has blanks (____) for: ${blanks.join(", ")}.`);
  const missing = ["input", "contrasts", "matrix", "gtf", "filtering_min_abundance", "filtering_min_samples", "outdir"].filter((k) => p[k] === undefined);
  if (missing.length) return say(`${a.paramsFile} has no line for: ${missing.join(", ")}.`);

  const name = runName(ctx.seed + 3);
  const run = ctx.run ?? null;
  const t0 = ctx.now ?? (run ? fromStamp(run.ts) : new Date(2026, 10, 26, 18, 22, 12));
  res.lines.push(...renderHeader(p, name, profiles.join(","), nfStamp(t0)));

  // ---- parameter validation (nf-schema's wording for missing files)
  const errors: string[] = [];
  for (const k of ["input", "contrasts", "matrix", "feature_length_matrix", "gtf"]) {
    const v = p[k];
    if (typeof v === "string" && !vfs.exists(v)) errors.push(`* --${k} (${v}): the file or directory '${v}' does not exist`);
  }
  if (errors.length) {
    res.lines.push("ERROR ~ Validation of pipeline parameters failed!", "", " -- Check '.nextflow.log' file for details", "The following invalid input values have been detected:", "", ...errors, "");
    return res;
  }
  const same = (v: unknown, want: string) => typeof v === "string" && vfs.normalize(v) === vfs.normalize(want);
  if (!same(p.input, DP.samples)) return say(`input must be the sample table DESeq2 read by hand: ${DP.samples}.`);
  if (typeof p.matrix === "string" && /tpm/i.test(p.matrix)) return say("matrix points at a TPM table. DESeq2 needs counts: it estimates its own size factors (the Salmon station's question).");
  if (!same(p.matrix, DP.matrix)) return say(`matrix must be the gene counts table of the automated run: ${DP.matrix}.`);
  if (p.feature_length_matrix === undefined) return say(`Keep the line feature_length_matrix: ${DP.lengths}. With Salmon's counts the pipeline also needs the gene lengths.`);
  if (!same(p.gtf, DP.gtf)) return say(`gtf must be the annotation the counts were made with: ${DP.gtf}.`);
  if (p.gprofiler2_organism !== "hsapiens") return say("gprofiler2_organism must be hsapiens (human): the enrichment step needs the species.");
  // the Sieve's rule, as the trainee ran it in 00_filter.R (ADR-0018): the pipeline filters with the same two numbers
  if (Number(p.filtering_min_abundance) !== SIEVE.minAbundance || Number(p.filtering_min_samples) !== SIEVE.minSamples) {
    const text = ctx.text?.de_filter_rule ?? "[de_filter_rule]";
    return say(text.replace(/\{abundance\}/g, String(SIEVE.minAbundance)).replace(/\{samples\}/g, String(SIEVE.minSamples)));
  }

  const c = checkContrasts(vfs.readFile(String(p.contrasts)).content);
  if (c.problems.length) {
    res.lines.push(CONSOLE(`${String(p.contrasts)} is not usable yet:`), ...c.problems.map((x) => `   \u001b[33m✗\u001b[0m ${x}`));
    return res;
  }
  const design = c.design!;
  if (design !== DE_REQUIRED_DESIGN) {
    const text = ctx.text?.de_design_required ?? "[de_design_required]";
    return say(text.replace(/\{formula\}/g, designFormula(design)));
  }

  // ---- the run (process lines in the real run's format and colours, without its column padding and links)
  const study = String(p.study_name ?? "study");
  const contrastId = c.id ?? DP.contrastId;
  const tagOf: Record<DeTag, string> = { study, input: String(p.input).split("/").pop() ?? "", contrast: `${contrastId}_${study}`, variable: CONTRAST.variable };
  const idle = (d: (typeof DE_PROCESSES)[number]) => `\u001b[2m[\u001b[0;34m-        \u001b[0;2m] \u001b[0;2mprocess > \u001b[0;2m${PREFIX}\u001b[m${d.name} -\u001b[0m`;
  const ran = (d: (typeof DE_PROCESSES)[number], mark = "1 of 1\u001b[32m ✔\u001b[m") =>
    `\u001b[2m[\u001b[0;34m${taskHash(`${d.name}|${design}|${ctx.seed}`)}\u001b[0;2m] \u001b[0;2mprocess > \u001b[0;2m${PREFIX}\u001b[m${d.name}\u001b[33;2m (\u001b[0;33m${tagOf[d.tag!]}\u001b[2m)\u001b[m\u001b[2m [\u001b[0;32m100%\u001b[0;2m]\u001b[m ${mark}`;
  const failing = ctx.failing[design];
  if (failing !== undefined) {
    // reconstructed: the steps before DESeq2 done, DESeq2 failed (DESEQ2_NORM is not claimed either way)
    const upTo = DE_PROCESSES.findIndex((d) => d.name === DESEQ2);
    const before = DE_PROCESSES.slice(0, upTo);
    const doneBefore = new Set(["GTF_TO_TABLE", "VALIDATOR", "CUSTOM_MATRIXFILTER"]);
    res.lines.push(`executor >  local (${doneBefore.size + 1})`, ...before.map((d) => (doneBefore.has(d.name) ? ran(d) : idle(d))));
    const full = `${PREFIX}${DESEQ2} (${tagOf.contrast})`;
    res.lines.push(
      ran(DE_PROCESSES[upTo]!, "1 of 1, failed: 1\u001b[31m ✘\u001b[m"),
      `\u001b[31mERROR ~ Error executing process > '${full}'\u001b[0m`,
      "",
      "Caused by:",
      `  Process \`${full}\` terminated with an error exit status (1)`,
      "",
      "Command error:",
      "  Error in checkFullRank(modelMatrix) : ",
      ...failing.split("\n").map((l) => `    ${l}`),
      "",
      " -- Check '.nextflow.log' file for details",
      `-\u001b[0;35m[${DP.name}]\u001b[0;31m Pipeline completed with errors\u001b[0m-`,
      "",
      CONSOLE(`With your class's tube split, DESeq2 cannot fit ${designFormula(design)}: the same error you met by hand. The error text is DESeq2's own. The lines around it are reconstructed from how Nextflow reports a failed process: this failure was not recorded from the pipeline.`),
    );
    res.failed = true;
    return res;
  }
  res.submitted = DE_PROCESSES.filter((d) => d.tag).length;
  res.lines.push(
    `executor >  local (${res.submitted})`,
    ...DE_PROCESSES.map((d) => (d.tag ? ran(d) : idle(d))),
    `-\u001b[0;35m[${DP.name}]\u001b[0;32m Pipeline completed successfully\u001b[0m-`,
    "",
  );
  const outdir = String(p.outdir);
  res.ok = true;
  if (!run) {
    // without the recording's data (de_run.json not generated): a note, not invented file names
    res.files = [
      {
        path: `${outdir}/README.txt`,
        content: [
          "nf-core/differentialabundance 2.0.0 writes its results here:",
          "  report/   an HTML report (PCA, volcano plot, result tables, enrichment)",
          "  tables/   differential/ (DESeq2 results per contrast), gprofiler2/ (enrichment), processed_abundance/",
          "  plots/    the figures as files",
          "(Folder names from the pipeline's documentation; the recorded run's files are not loaded.)",
          "",
        ].join("\n"),
      },
    ];
    return res;
  }
  // the trainee's names where the recording has its own (the pipeline names files and tags after them)
  const sub = (s: string) => s.split(run.study).join(study).split(run.contrast).join(contrastId).split("results_de").join(outdir);
  // the "Outputs:" block, each line cut at the terminal width (instructor's decision, 2026-11-26)
  const width = Math.max(20, (ctx.cols ?? 100) - 1);
  for (const [text, length] of run.outputs) {
    const shown = sub(text);
    res.lines.push(length > text.length || shown.length > width ? `${shown.slice(0, width - 1)}…` : shown);
  }
  const at = new Date(t0.getTime() + run.completed_offset_s * 1000);
  res.lines.push(
    "",
    `\u001b[32;1mCompleted at: ${nfDate(at)}`,
    `Duration    : ${run.closing.Duration}`,
    `CPU hours   : ${run.closing["CPU hours"]}`,
    `Succeeded   : ${run.closing.Succeeded}\u001b[22;39m`,
  );
  const ts = nfStamp(t0);
  const tsParams = nfStamp(new Date(t0.getTime() + run.params_offset_s * 1000));
  // The game does not show the pipeline's own numbers (instructor, 2026-11-26; issue #5): the files of an analysis
  // the trainee did by hand show the by-hand results, the others only their name and real size.
  const kinds = Object.entries(DE_BY_HAND_FILES) as Array<[DeByHandFile, RegExp]>;
  res.files = run.files.map((f) => {
    const path = `${outdir}/${sub(f.path).replace("{ts}", ts).replace("{ts_params}", tsParams)}`;
    const kind = kinds.find(([, re]) => re.test(f.path))?.[0];
    const mine = kind ? ctx.byHand?.[kind] : undefined;
    if (!mine) return { path, content: "(not loaded in the game)\n", size: f.size };
    const content = mine.content.split("{path}").join(path);
    return mine.note ? { path, content, size: f.size, note: mine.note } : { path, content, size: f.size };
  });
  return res;
}
