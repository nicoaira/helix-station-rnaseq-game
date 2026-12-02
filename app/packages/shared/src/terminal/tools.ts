/**
 * Manual tool runs (ADR-0007): before the pipeline is automated, the player
 * runs each default tool of nf-core/rnaseq 3.27.0 by hand, once, on a small
 * practice file. A command is accepted when it meets the station's
 * plain-language requirements (content: terminal.yaml); it is then *played
 * back* from a real run of the same command (tools/manual-capture). The game
 * never executes the tools.
 *
 * Option names are the tools' real ones (checked against `--help` of FastQC
 * 0.12.1, Trim Galore 2.3.0, STAR 2.7.11b and Salmon 2.7.0 in the pipeline's
 * containers).
 *
 * The same engine serves two other kinds of hand-run step:
 * - reference files are fetched with `wget` from GENCODE and unpacked with
 *   `gunzip` at the station that first needs them (genome and annotation at
 *   the STAR console; the transcripts at the Salmon console, for its optional
 *   index only; recordings of the real downloads);
 * - `deseq`, `volcano`, `enrich`: R scripts with blanks, run with `Rscript`
 *   (recordings of the same scripts run with real DESeq2, ggplot2 and
 *   clusterProfiler on the class's own counts; tools/scenario-builder).
 */
import { BLOCK_COLUMNS, CONTRAST } from "../samples";
import { isKeeperStep, keeperRuns, writeKeeperRun, type LibraryOf } from "./keepers";
import type { SamtoolsRecording } from "./samtools";
import type { Vfs } from "./vfs";

export type ToolConsoleId = "fastqc" | "trimgalore" | "star" | "salmon" | "filter" | "deseq" | "volcano" | "enrich";

/** The reference files of the game: GENCODE human release 50 (GRCh38), as nf-core/rnaseq was run with (ADR-0009). */
export const GENCODE = {
  release: "50",
  /** Page a student opens to find the links (official site). */
  page: "https://www.gencodegenes.org/human/release_50.html",
  host: "ftp.ebi.ac.uk",
  folder: "/pub/databases/gencode/Gencode_human/release_50/",
  gtf: "gencode.v50.annotation.gtf.gz",
  fasta: "GRCh38.primary_assembly.genome.fa.gz",
  transcripts: "gencode.v50.transcripts.fa.gz",
} as const;

/** The R scripts of the differential-abundance stations (templates: packages/content/data/de/). */
export const DE_SCRIPTS = {
  dir: "scripts",
  filter: "00_filter.R",
  deseq: "01_deseq2.R",
  volcano: "02_volcano.R",
  enrich: "03_enrichment.R",
  counts: "de/gene_counts.tsv",
  samples: "de/samples.csv",
  /** Written by the Sieve (00_filter.R): the genes kept, as a count table and as a list (the enrichment background). */
  filtered: "de/filtered_counts.tsv",
  kept: "de/kept_genes.txt",
  results: "de/deseq2_results.csv",
  plot: "de/volcano.png",
  enrichment: "de/enrichment.csv",
} as const;

/**
 * The Sieve's rule (F-DA-003): keep a gene with at least 10 reads in at least 3 samples (the DESeq2 vignette's
 * number, and the smallest condition group of the seven tubes). The Command Deck gives the pipeline the same two
 * numbers (de_params.yaml: filtering_min_abundance, filtering_min_samples; ADR-0018).
 */
export const SIEVE = { minAbundance: 10, minSamples: 3 } as const;

/** Canonical paths of the practice run (the first 2,000,000 read pairs of HM27_sensitive_rep1; tools/manual-capture). */
export const PRACTICE = {
  sample: "HM27_sensitive_rep1",
  r1: "raw_reads/HM27_sensitive_rep1_1.fastq.gz",
  r2: "raw_reads/HM27_sensitive_rep1_2.fastq.gz",
  qcDir: "qc",
  trimDir: "trimmed",
  t1: "trimmed/HM27_sensitive_rep1_1_val_1.fq.gz",
  t2: "trimmed/HM27_sensitive_rep1_2_val_2.fq.gz",
  fasta: "genome/GRCh38.primary_assembly.genome.fa",
  gtf: "genome/gencode.v50.annotation.gtf",
  transcripts: "genome/gencode.v50.transcripts.fa",
  /**
   * The STAR index the trainee builds and aligns with (instructor's notes part 4, 2026-12-01: the station no longer holds
   * a ready-made one in index/star; the build is played back from the recording, ADR-0007).
   */
  starIndex: "star_index",
  alignDir: "aligned",
  alignPrefix: "aligned/HM27_sensitive_rep1.",
  txBam: "aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam",
  salmonIndex: "salmon_index",
  strandDir: "strandcheck",
  quantDir: "quant/HM27_sensitive_rep1",
} as const;

// ------------------------------------------------------------------ fixtures

export interface ManualRunFile {
  path: string;
  size: number;
  /** Real text content (whole file or its first lines). */
  text?: string;
  /** Shown by `cat`/`head` when `text` is only the start of the file. */
  note?: string;
  gz?: boolean;
  /** Real line count when `text` is only the start of the file (`wc -l`). */
  lines?: number;
}

export interface ManualRun {
  /** The exact command that was run for real. */
  command: string;
  /** What the tool printed (stdout + stderr, in order). */
  output: string[];
  /** Real wall-clock time of the run. */
  seconds: number;
  files: ManualRunFile[];
  /** Honest caveat shown by the station after the playback (e.g. "index listing from a full-size build"). */
  note?: string;
  /** The real run stopped with an error (its text is `output`); nothing was written. */
  fails?: boolean;
}

/** Generated by tools/manual-capture (real runs in the pipeline's containers). */
export interface ManualRuns {
  source: string;
  date: string;
  generator: string;
  sample: string;
  read_pairs: number;
  versions: Record<string, string>;
  runs: Record<string, ManualRun>;
  /** Real error texts of common mistakes, keyed by mistake id; `{x}`, `{xb}`, `{xl}` stand for the offending value. */
  errors: Record<string, string[]>;
  /** R script templates (file name -> text with ____ blanks), for the Rscript stations. */
  scripts?: Record<string, string>;
  /**
   * ADR-0020, ADR-0021: the keepers' runs. For each per-sample step (KEEPER_STEPS), the trainee's command on the full
   * files of each library ("<sample>.kit<A|B>"), all eight tubes, with the outputs under `full/`. Assembled by
   * tools/manual-capture from the full nf-core/rnaseq run's per-sample outputs and the 2,000,000-pair recordings of
   * the same command (ADR-0021, How 4). Absent until the capture has assembled them.
   */
  keepers?: Record<string, Record<string, ManualRun>>;
  /** ADR-0021: samtools 1.24 on the trainee's BAMs and the keepers' BAM headers (`samtools view` playback). */
  samtools?: SamtoolsRecording;
}

// ------------------------------------------------------------------- parsing

interface OptDef {
  /** Number of values: 0 (switch), 1, or "many" (until the next option). */
  n: 0 | 1 | "many";
  alias?: string[];
}

const TOOL_OPTIONS: Record<string, Record<string, OptDef>> = {
  wget: {
    "--directory-prefix": { n: 1, alias: ["-P"] },
    "--output-document": { n: 1, alias: ["-O"] },
    "--continue": { n: 0, alias: ["-c"] },
    "--no-clobber": { n: 0, alias: ["-nc"] },
    "--quiet": { n: 0, alias: ["-q"] },
    "--no-verbose": { n: 0, alias: ["-nv"] },
    "--show-progress": { n: 0 },
  },
  gunzip: {
    "--keep": { n: 0, alias: ["-k"] },
    "--force": { n: 0, alias: ["-f"] },
    "--stdout": { n: 0, alias: ["-c"] },
  },
  Rscript: {
    "--vanilla": { n: 0 },
  },
  fastqc: {
    "--outdir": { n: 1, alias: ["-o"] },
    "--threads": { n: 1, alias: ["-t"] },
    "--noextract": { n: 0 },
    "--extract": { n: 0 },
    "--nogroup": { n: 0 },
    "--quiet": { n: 0, alias: ["-q"] },
  },
  trim_galore: {
    "--paired": { n: 0 },
    "--quality": { n: 1, alias: ["-q"] },
    "--length": { n: 1 },
    "--stringency": { n: 1 },
    "--error_rate": { n: 1, alias: ["-e"] },
    "--adapter": { n: 1, alias: ["-a"] },
    "--adapter2": { n: 1, alias: ["-a2"] },
    "--illumina": { n: 0 },
    "--output_dir": { n: 1, alias: ["-o"] },
    "--cores": { n: 1, alias: ["-j"] },
    "--gzip": { n: 0 },
    "--dont_gzip": { n: 0 },
    "--fastqc": { n: 0 },
    "--fastqc_args": { n: 1 },
    "--basename": { n: 1 },
  },
  "salmon index": {
    "--transcripts": { n: 1, alias: ["-t"] },
    "--index": { n: 1, alias: ["-i"] },
    "--kmerLen": { n: 1, alias: ["-k"] },
    "--threads": { n: 1, alias: ["-p"] },
    "--decoys": { n: 1, alias: ["-d"] },
    "--gencode": { n: 0 },
  },
  "salmon quant": {
    "--index": { n: 1, alias: ["-i"] },
    "--libType": { n: 1, alias: ["-l"] },
    "--mates1": { n: 1, alias: ["-1"] },
    "--mates2": { n: 1, alias: ["-2"] },
    "--unmatedReads": { n: 1, alias: ["-r"] },
    "--alignments": { n: 1, alias: ["-a"] },
    "--targets": { n: 1, alias: ["-t"] },
    "--output": { n: 1, alias: ["-o"] },
    "--threads": { n: 1, alias: ["-p"] },
    "--geneMap": { n: 1, alias: ["-g"] },
    "--skipQuant": { n: 0 },
    "--dumpEq": { n: 0 },
    "--seqBias": { n: 0 },
    "--gcBias": { n: 0 },
    "--validateMappings": { n: 0 },
  },
};

/** STAR parameters this station knows (all take values until the next `--name`). */
const STAR_PARAMS = new Set([
  "runMode", "runThreadN", "runRNGseed", "genomeDir", "genomeFastaFiles", "genomeSAindexNbases", "sjdbGTFfile", "sjdbOverhang",
  "readFilesIn", "readFilesCommand", "outFileNamePrefix", "outSAMtype", "outSAMstrandField", "outSAMattributes", "outSAMunmapped",
  "outSAMattrRGline", "outFilterMultimapNmax", "outFilterMismatchNmax", "alignIntronMax", "alignSJoverhangMin", "alignSJDBoverhangMin",
  "quantMode", "quantTranscriptomeSAMoutput", "twopassMode", "limitGenomeGenerateRAM",
]);

export interface ParsedTool {
  tool: string;
  /** `salmon index` / `salmon quant`. */
  sub?: string;
  /** Canonical option name -> values (empty array for switches). */
  opts: Map<string, string[]>;
  positional: string[];
  /** First option the tool does not have. */
  unknown?: string;
  /** An option given without its value. */
  missingValue?: string;
  help: boolean;
  version: boolean;
}

export function parseTool(argv: string[]): ParsedTool {
  const tool = argv[0] ?? "";
  const out: ParsedTool = { tool, opts: new Map(), positional: [], help: false, version: false };
  let rest = argv.slice(1);
  if (tool === "salmon" && rest[0] && !rest[0].startsWith("-")) {
    out.sub = rest[0];
    rest = rest.slice(1);
  }
  if (rest.some((a) => a === "--help" || a === "-h")) out.help = true;
  if (rest.some((a) => a === "--version" || (a === "-v" && tool !== "STAR"))) out.version = true;

  if (tool === "STAR") {
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i]!;
      if (!a.startsWith("--")) {
        if (!out.unknown) out.unknown = a;
        continue;
      }
      const name = a.slice(2);
      const values: string[] = [];
      while (rest[i + 1] !== undefined && !rest[i + 1]!.startsWith("--")) values.push(rest[++i]!);
      if (name === "help" || name === "version") continue;
      if (!STAR_PARAMS.has(name)) {
        if (!out.unknown) out.unknown = a;
        continue;
      }
      if (values.length === 0 && !out.missingValue) out.missingValue = a;
      out.opts.set(name, values);
    }
    return out;
  }

  const table = TOOL_OPTIONS[out.sub ? `${tool} ${out.sub}` : tool] ?? {};
  const canon = new Map<string, string>();
  for (const [name, def] of Object.entries(table)) {
    canon.set(name, name);
    for (const al of def.alias ?? []) canon.set(al, name);
  }
  for (let i = 0; i < rest.length; i++) {
    let a = rest[i]!;
    let inline: string | undefined;
    if (a.startsWith("--") && a.includes("=")) {
      inline = a.slice(a.indexOf("=") + 1);
      a = a.slice(0, a.indexOf("="));
    }
    if (a === "--help" || a === "-h" || a === "--version" || a === "-v") continue;
    if (canon.has(a) || (a.startsWith("-") && a.length > 1 && !/^-\d/.test(a))) {
      const name = canon.get(a);
      if (!name) {
        if (!out.unknown) out.unknown = a;
        continue;
      }
      const def = table[name]!;
      if (def.n === 0) out.opts.set(name, []);
      else {
        const v = inline ?? rest[i + 1];
        if (v === undefined || (inline === undefined && v.startsWith("-") && !/^-\d/.test(v))) {
          if (!out.missingValue) out.missingValue = a;
          out.opts.set(name, []);
        } else {
          if (inline === undefined) i++;
          out.opts.set(name, [...(out.opts.get(name) ?? []), v]);
        }
      }
    } else out.positional.push(a);
  }
  return out;
}

// ------------------------------------------------------------ R script blanks

/** Collapse runs of spaces, so a script line still matches after harmless re-spacing. */
const squash = (l: string): string => l.replace(/\s+/g, " ").trim();
const escapeRe = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export type ScriptBlanks =
  | { ok: true; values: string[] }
  /** A line that has no blank was changed (1-based line number of the template). */
  | { ok: false; reason: "changed"; line: number }
  /** Some ____ were not replaced yet. */
  | { ok: false; reason: "blanks"; left: number };

/**
 * Read what a player wrote into the blanks (____) of a script. Only the
 * blanks may differ from the template: the recordings are of that script, so
 * any other change would give a result the station does not have.
 */
export function scriptBlanks(template: string, text: string): ScriptBlanks {
  const lines = (x: string) => x.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n");
  const T = lines(template);
  const U = lines(text);
  const values: string[] = [];
  for (let i = 0; i < T.length; i++) {
    const t = squash(T[i]!);
    const u = squash(U[i] ?? "");
    const isCode = !t.startsWith("#");
    if (!isCode || !t.includes("____")) {
      if (t !== u) return { ok: false, reason: "changed", line: i + 1 };
      continue;
    }
    const re = new RegExp("^" + t.split("____").map(escapeRe).join("(.*?)") + "$");
    const m = re.exec(u);
    if (!m) return { ok: false, reason: "changed", line: i + 1 };
    values.push(...m.slice(1).map((v) => v.trim()));
  }
  if (U.length > T.length) return { ok: false, reason: "changed", line: T.length + 1 };
  const left = values.filter((v) => v === "" || /^_+$/.test(v)).length;
  if (left) return { ok: false, reason: "blanks", left };
  return { ok: true, values };
}

/**
 * The four designs the scenario builder runs, named after the columns of de/samples.csv they use (in the order
 * line, batch, condition). Students run only DE_REQUIRED_DESIGN; the Oracle's station prints the four results.
 */
export type DesignKey = "condition" | "line_condition" | "batch_condition" | "line_batch_condition";

/**
 * The one design students run, by hand and with nf-core/differentialabundance (instructor, 2026-11-26, decision
 * B8; ADR-0024): the design that describes how the experiment was done, with each tube's cell line and its
 * library's kit as blocking factors.
 */
export const DE_REQUIRED_DESIGN: DesignKey = "line_batch_condition";

/** Columns a design formula may name, in the order of a design key. */
const DESIGN_TERMS: readonly string[] = [BLOCK_COLUMNS.line, BLOCK_COLUMNS.batch, CONTRAST.variable];

/** The design that uses these blocking columns (any order) besides the condition. */
export function designKey(blocking: readonly string[]): DesignKey {
  return DESIGN_TERMS.filter((t) => t === CONTRAST.variable || blocking.includes(t)).join("_") as DesignKey;
}

/** The formula of a design, as R prints it: `~ line + condition`. */
export function designFormula(key: DesignKey): string {
  return `~ ${key.split("_").join(" + ")}`;
}

/** A design formula as typed (`~ line + condition`, any order, any spacing) -> the recorded design it names. */
export function designOf(formula: string): { valid: boolean; key?: DesignKey } {
  const f = formula.replace(/\s+/g, "");
  if (!f.startsWith("~")) return { valid: false };
  const terms = f.slice(1).split("+");
  if (terms.some((t) => !DESIGN_TERMS.includes(t)) || new Set(terms).size !== terms.length) return { valid: false };
  if (!terms.includes(CONTRAST.variable)) return { valid: true };
  return { valid: true, key: designKey(terms) };
}

// --------------------------------------------------------------------- steps

type Check = (a: ParsedTool, vfs: Vfs, fx: ManualRuns | null) => boolean;

export type ToolProblem =
  | { kind: "wrong-console"; tool: string }
  | { kind: "usage"; tool: string }
  | { kind: "unknown-option"; option: string }
  | { kind: "missing-value"; option: string }
  | { kind: "not-captured"; step: string }
  | { kind: "not-recorded"; option: string }
  | { kind: "help"; manual: string }
  | { kind: "environment" }
  /** Rscript stations: the script is missing, a fixed line was changed, or blanks are left. */
  | { kind: "script"; file: string; reason: "missing" | "changed" | "blanks"; line?: number; left?: number }
  /** A file made by an earlier station is not there yet. */
  | { kind: "needs"; file: string }
  /** The real tool stopped with an error for this (valid) command; `lines` holds its text. */
  | { kind: "tool-error" };

export interface ToolStep {
  /** Also the key of the real run in ManualRuns.runs. */
  id: string;
  console: ToolConsoleId;
  /** Command name as typed. */
  tool: string;
  /** Does this command line belong to this step (rather than another step of the same tool)? */
  match: (a: ParsedTool, vfs: Vfs, fx: ManualRuns | null) => boolean;
  /** Stops the run before the requirements are looked at (e.g. the script was edited outside its blanks). */
  pre?: (a: ParsedTool, vfs: Vfs, fx: ManualRuns | null) => ToolProblem | undefined;
  /** Requirement id -> met? Ids and texts are listed in content (terminal.yaml). */
  checks: Record<string, Check>;
  /** Things that must exist before the tool can run: [kind, path, error key]. */
  needs: (a: ParsedTool) => Array<{ path: string; dir?: boolean; error: string }>;
  /** A file that exists once this step has succeeded. */
  doneFile: string;
  /** Overrides `doneFile` when one file does not tell (e.g. a download that is later unpacked). */
  done?: (vfs: Vfs) => boolean;
  /**
   * Options the recording covers: those of the recorded command, plus defaults
   * spelled out (option -> the only accepted value). Any other real option
   * would change the result, and the station holds one recording only.
   */
  recorded: Record<string, string | null>;
  /** When the station holds several recordings of this step: which one this command asks for (run key = `id:variant`). */
  variant?: (a: ParsedTool, vfs: Vfs, fx: ManualRuns | null) => string;
  /** Extra step for those who want more detail: it never blocks the station (e.g. building an index). */
  optional?: boolean;
  /** `gunzip`: the recording lists every file it can unpack; only those named on the command line are written. */
  perFile?: boolean;
  /** Key of the recording in ManualRuns.runs when it is not the step's own id (two stations share the gunzip recording). */
  run?: string;
  /** `gunzip` steps: the unpacked files this station is responsible for. */
  unpacks?: string[];
  /** Lines of the recorded output that are not shown on screen; the recording keeps them (see `shownOutput`). */
  hide?: RegExp;
}

const one = (a: ParsedTool, name: string): string | undefined => a.opts.get(name)?.[0];
const has = (a: ParsedTool, name: string): boolean => a.opts.has(name);
const samePath = (vfs: Vfs, given: string | undefined, want: string): boolean => given !== undefined && vfs.normalize(given.replace(/\/+$/, "")) === vfs.normalize(want);
const num = (v: string | undefined): number => (v !== undefined && /^\d+$/.test(v) ? Number(v) : NaN);
/** Option absent, or given with exactly this value (a default the player may leave out). */
const defaultOr = (a: ParsedTool, name: string, value: number): boolean => !has(a, name) || num(one(a, name)) === value;

const P = PRACTICE;
const G = GENCODE;
const D = DE_SCRIPTS;

// ---- wget: one reference file per command
const URL_RE = /^(?:https?|ftp):\/\/ftp\.ebi\.ac\.uk\/pub\/databases\/gencode\/Gencode_human\/release_([^/]+)\/([^/]+)$/;
const urlOf = (a: ParsedTool): { release?: string; file?: string } => {
  const m = a.positional.length === 1 ? URL_RE.exec(a.positional[0]!) : null;
  return m ? { release: m[1], file: m[2] } : {};
};
const basename = (x: string | undefined): string => (x ?? "").split("/").pop() ?? "";
const unzipped = (gz: string): string => gz.replace(/\.gz$/, "");
export const REF_GZ: readonly string[] = [G.gtf, G.fasta, G.transcripts].map((f) => `${P.fasta.split("/")[0]}/${f}`);

function downloadStep(consoleId: ToolConsoleId, id: string, key: "gtf" | "fasta" | "transcripts", match: (name: string) => boolean): ToolStep {
  const file = G[key];
  const gz = `genome/${file}`;
  return {
    id,
    console: consoleId,
    tool: "wget",
    match: (a) => match(basename(a.positional[0])),
    checks: {
      [`${key}.release`]: (a) => urlOf(a).release === G.release,
      [`${key}.file`]: (a) => urlOf(a).file === file,
      [`${key}.dir`]: (a, vfs) => samePath(vfs, one(a, "--directory-prefix"), "genome") && !has(a, "--output-document"),
    },
    needs: () => [],
    doneFile: gz,
    done: (vfs) => vfs.exists(gz) || vfs.exists(unzipped(gz)),
    recorded: { "--directory-prefix": null },
  };
}

/** gunzip at one station: it unpacks the files that station downloaded. */
function unzipStep(consoleId: ToolConsoleId, id: string, req: string, keys: Array<"gtf" | "fasta" | "transcripts">): ToolStep {
  const mine = keys.map((k) => `genome/${G[k]}`);
  return {
    id,
    console: consoleId,
    tool: "gunzip",
    match: () => true,
    checks: {
      [req]: (a, vfs) => a.positional.length > 0 && a.positional.every((p) => mine.some((gz) => samePath(vfs, p, gz))),
    },
    needs: (a) => a.positional.map((p) => ({ path: p, error: "gunzip.nofile" })),
    doneFile: unzipped(mine[0]!),
    done: (vfs) => mine.every((gz) => vfs.exists(unzipped(gz))),
    recorded: {},
    perFile: true,
    run: "refs.unzip",
    unpacks: mine.map(unzipped),
  };
}

// ---- Rscript: a script with blanks
function scriptOf(a: ParsedTool): string {
  return basename(a.positional[0]);
}
function blanksOf(a: ParsedTool, vfs: Vfs, fx: ManualRuns | null, name: string): ScriptBlanks | null {
  const path = a.positional[0];
  const template = fx?.scripts?.[name];
  if (!path || !template || !vfs.exists(path) || vfs.isDir(path)) return null;
  return scriptBlanks(template, vfs.readFile(path).content);
}
function scriptPre(name: string, ...needsFiles: string[]): NonNullable<ToolStep["pre"]> {
  return (a, vfs, fx) => {
    const path = a.positional[0] ?? "";
    if (!vfs.exists(path) || vfs.isDir(path)) return { kind: "script", file: path, reason: "missing" };
    if (!fx?.scripts?.[name]) return { kind: "not-captured", step: name };
    const b = scriptBlanks(fx.scripts[name]!, vfs.readFile(path).content);
    if (!b.ok) return b.reason === "changed" ? { kind: "script", file: name, reason: "changed", line: b.line } : { kind: "script", file: name, reason: "blanks", left: b.left };
    const missing = needsFiles.find((f) => !vfs.exists(f));
    if (missing) return { kind: "needs", file: missing };
    return undefined;
  };
}
const blank = (a: ParsedTool, vfs: Vfs, fx: ManualRuns | null, name: string, i: number): string => {
  const b = blanksOf(a, vfs, fx, name);
  return b?.ok ? (b.values[i] ?? "") : "";
};
const unquote = (v: string): string => v.replace(/^["']|["']$/g, "");
/** Blanks 2 and 3 of 01_deseq2.R: the group of interest, then the reference group. */
const contrastOk = (a: ParsedTool, vfs: Vfs, fx: ManualRuns | null): boolean =>
  unquote(blank(a, vfs, fx, D.deseq, 1)) === CONTRAST.target && unquote(blank(a, vfs, fx, D.deseq, 2)) === CONTRAST.reference;

export const TOOL_STEPS: readonly ToolStep[] = [
  {
    id: "fastqc.run",
    console: "fastqc",
    tool: "fastqc",
    match: () => true,
    checks: {
      "fastqc.reads": (a, vfs) => a.positional.length === 2 && [P.r1, P.r2].every((f) => a.positional.some((p) => samePath(vfs, p, f))),
      "fastqc.outdir": (a, vfs) => samePath(vfs, one(a, "--outdir"), P.qcDir),
    },
    needs: (a) => [
      ...a.positional.map((p) => ({ path: p, error: "fastqc.nofile" })),
      { path: one(a, "--outdir") ?? ".", dir: true, error: "fastqc.nodir" },
    ],
    doneFile: `${P.qcDir}/${P.sample}_1_fastqc.html`,
    recorded: { "--outdir": null, "--threads": null },
  },
  {
    id: "trimgalore.run",
    console: "trimgalore",
    tool: "trim_galore",
    match: () => true,
    checks: {
      "trim.paired": (a, vfs) => has(a, "--paired") && a.positional.length === 2 && samePath(vfs, a.positional[0], P.r1) && samePath(vfs, a.positional[1], P.r2),
      // the adapter is named on the command line (instructor's decision, 2026-11-24): the recording was made with it
      "trim.adapter": (a) => (one(a, "--adapter") ?? "").toUpperCase() === "AGATCGGAAGAGC" && !has(a, "--adapter2"),
      "trim.defaults": (a) => defaultOr(a, "--quality", 20) && defaultOr(a, "--length", 20) && defaultOr(a, "--stringency", 1),
      "trim.outdir": (a, vfs) => samePath(vfs, one(a, "--output_dir"), P.trimDir),
      "trim.cores": (a) => num(one(a, "--cores")) === 4,
      "trim.fastqc": (a) => has(a, "--fastqc"),
    },
    needs: (a) => a.positional.map((p) => ({ path: p, error: "trimgalore.nofile" })),
    doneFile: P.t1,
    recorded: { "--paired": null, "--cores": null, "--fastqc": null, "--adapter": "AGATCGGAAGAGC", "--output_dir": null, "--quality": "20", "--length": "20", "--stringency": "1", "--gzip": null },
  },
  // the genome and its annotation are fetched where they are first needed: the index was built from them
  downloadStep("star", "refs.gtf", "gtf", (n) => /gtf/i.test(n) || !/\.fa(\.|$)/i.test(n)),
  downloadStep("star", "refs.fasta", "fasta", (n) => /\.fa(\.|$)/i.test(n)),
  unzipStep("star", "star.unzip", "unzip.star", ["gtf", "fasta"]),
  // the trainee builds the index (the command is given whole: instructor's notes part 4), then aligns with it
  {
    id: "star.index",
    console: "star",
    tool: "STAR",
    match: (a) => one(a, "runMode") === "genomeGenerate" || has(a, "genomeFastaFiles"),
    checks: {
      "star.mode": (a) => one(a, "runMode") === "genomeGenerate",
      "star.dir": (a, vfs) => samePath(vfs, one(a, "genomeDir"), P.starIndex),
      "star.fasta": (a, vfs) => (a.opts.get("genomeFastaFiles") ?? []).length === 1 && samePath(vfs, one(a, "genomeFastaFiles"), P.fasta),
      "star.gtf": (a, vfs) => samePath(vfs, one(a, "sjdbGTFfile"), P.gtf),
      "star.threads": (a) => num(one(a, "runThreadN")) === 12,
    },
    needs: (a) => [
      { path: one(a, "genomeFastaFiles") ?? "", error: "star.nofasta" },
      { path: one(a, "sjdbGTFfile") ?? "", error: "star.nogtf" },
    ],
    doneFile: `${P.starIndex}/SA`,
    recorded: { runMode: null, genomeDir: null, genomeFastaFiles: null, sjdbGTFfile: null, runThreadN: null, sjdbOverhang: "100", genomeSAindexNbases: "14" },
  },
  {
    id: "star.align",
    console: "star",
    tool: "STAR",
    match: (a) => !(one(a, "runMode") === "genomeGenerate" || has(a, "genomeFastaFiles")),
    checks: {
      // the index the trainee built in the step before
      "align.index": (a, vfs) => samePath(vfs, one(a, "genomeDir"), P.starIndex) && vfs.exists(`${P.starIndex}/SA`),
      "align.reads": (a, vfs) => {
        const r = a.opts.get("readFilesIn") ?? [];
        return r.length === 2 && samePath(vfs, r[0], P.t1) && samePath(vfs, r[1], P.t2);
      },
      "align.zcat": (a) => ["zcat", "gunzip -c", "gzip -cd", "gzip -dc"].includes((a.opts.get("readFilesCommand") ?? []).join(" ")),
      "align.prefix": (a, vfs) => {
        const v = one(a, "outFileNamePrefix");
        return v !== undefined && v.endsWith(".") && vfs.normalize(v) === vfs.normalize(P.alignPrefix);
      },
      "align.bam": (a) => (a.opts.get("outSAMtype") ?? []).join(" ") === "BAM Unsorted",
      "align.quant": (a) => (a.opts.get("quantMode") ?? []).includes("TranscriptomeSAM"),
      "align.threads": (a) => num(one(a, "runThreadN")) === 12,
    },
    // STAR creates the folder named in --outFileNamePrefix itself (F-TOOL-007), unlike FastQC.
    needs: (a) => [
      { path: `${one(a, "genomeDir") ?? "GenomeDir"}/SA`, error: "star.noindex" },
      ...(a.opts.get("readFilesIn") ?? []).map((p) => ({ path: p, error: "star.noreads" })),
    ],
    doneFile: P.txBam,
    recorded: { genomeDir: null, readFilesIn: null, readFilesCommand: null, runThreadN: null, outFileNamePrefix: null, outSAMtype: null, quantMode: null },
  },
  // Instructor, 2026-12-02 (ADR-0026 H): the station's required path is one command, counting from STAR's transcript
  // BAM and nothing else. Salmon 2.7.0 makes --targets optional in alignment mode; it would only feed options the
  // command does not use (bias correction, --errorModel), and the counts are the same without it (F-TOOL-015).
  {
    id: "salmon.quant",
    console: "salmon",
    tool: "salmon",
    // instructor, 2026-12-01: Salmon's WARN lines are not shown (on the trainee's run and on the keeper's); they are
    // about this run's set-up (no AS tag in STAR's BAM, -l A with alignments), not about reading the output. The
    // going-deeper guide guide_salmon_em explains the one that matters.
    hide: /^\S+\s+WARN salmon_align\b/,
    match: (a) => a.sub === "quant" && has(a, "--alignments"),
    checks: {
      // STAR's alignments alone: no reads (--mates1), no index, and no transcript sequences (--targets, the pipeline's
      // -t), since STAR has already placed every read
      "quant.bam": (a, vfs) => samePath(vfs, one(a, "--alignments"), P.txBam) && !has(a, "--mates1") && !has(a, "--index") && !has(a, "--targets"),
      "quant.libtype": (a) => one(a, "--libType") === "A", // the recorded run; Salmon reports ISR
      "quant.out": (a, vfs) => samePath(vfs, one(a, "--output"), P.quantDir),
      "quant.threads": (a) => num(one(a, "--threads")) === 8,
    },
    needs: (a) => [{ path: one(a, "--alignments") ?? "", error: "salmon.nofile" }],
    doneFile: `${P.quantDir}/quant.sf`,
    recorded: { "--alignments": null, "--libType": null, "--threads": null, "--output": null },
  },
  // Optional ("Going deeper"): the transcript sequences, fetched and unpacked here only for Salmon's own index below
  // (ADR-0026 H). A jump past the station fetches none (replayUpTo skips optional steps).
  { ...downloadStep("salmon", "refs.transcripts", "transcripts", () => true), optional: true },
  { ...unzipStep("salmon", "salmon.unzip", "unzip.salmon", ["transcripts"]), optional: true },
  // Instructor, 2026-12-02 (ADR-0026 G): counting from STAR's alignments uses no index (F-IDX-007); Salmon needs one
  // only when it maps reads itself, as in the library-type check below. So building it (with the command given whole,
  // from the recorded build, F-IDX-009) is an optional step, listed before the check that uses it. There is no
  // ready-made index/salmon, and a jump does not build this one.
  {
    id: "salmon.index",
    console: "salmon",
    tool: "salmon",
    optional: true,
    match: (a) => a.sub === "index",
    checks: {
      "sidx.sub": (a) => a.sub === "index",
      "sidx.transcripts": (a, vfs) => samePath(vfs, one(a, "--transcripts"), P.transcripts),
      "sidx.dir": (a, vfs) => samePath(vfs, one(a, "--index"), P.salmonIndex),
      "sidx.k": (a) => defaultOr(a, "--kmerLen", 31),
      "sidx.threads": (a) => num(one(a, "--threads")) === 8,
    },
    needs: (a) => [{ path: one(a, "--transcripts") ?? "", error: "salmon.nofile" }],
    doneFile: `${P.salmonIndex}/info.json`,
    recorded: { "--transcripts": null, "--index": null, "--kmerLen": "31", "--threads": null },
  },
  {
    id: "salmon.strand",
    console: "salmon",
    tool: "salmon",
    optional: true, // the library type in detail is for after class: in class Salmon finds it itself (type A)
    match: (a) => a.sub === "quant" && !has(a, "--alignments"),
    checks: {
      // the index the trainee built in the optional step above
      "strand.index": (a, vfs) => samePath(vfs, one(a, "--index"), P.salmonIndex) && vfs.exists(`${P.salmonIndex}/info.json`),
      "strand.reads": (a, vfs) => samePath(vfs, one(a, "--mates1"), P.t1) && samePath(vfs, one(a, "--mates2"), P.t2),
      "strand.auto": (a) => !has(a, "--libType") || one(a, "--libType") === "A", // A is Salmon's default
      "strand.skip": (a) => has(a, "--skipQuant"),
      "strand.out": (a, vfs) => samePath(vfs, one(a, "--output"), P.strandDir),
    },
    needs: (a) => [
      { path: `${one(a, "--index") ?? ""}/info.json`, error: "salmon.noindex" },
      { path: one(a, "--mates1") ?? "", error: "salmon.nofile" },
      { path: one(a, "--mates2") ?? "", error: "salmon.nofile" },
    ],
    doneFile: `${P.strandDir}/lib_format_counts.json`,
    recorded: { "--index": null, "--libType": null, "--mates1": null, "--mates2": null, "--skipQuant": null, "--output": null, "--threads": null },
  },
  // ---- differential abundance by hand (ADR-0007 §7, ADR-0019): four R scripts with blanks, in the order of
  // nf-core/differentialabundance. The Sieve first: the pipeline's CUSTOM_MATRIXFILTER rule (F-DA-003), with the
  // DESeq2 vignette's numbers: at least 10 reads in at least as many samples as the smallest group (3 in the count table of seven tubes).
  // The scenario builder runs this script on the class's whole count table; DESeq2 then fits the genes it kept, and
  // they are the enrichment's background (ADR-0018, "Science review").
  {
    id: "filter.keep",
    console: "filter",
    tool: "Rscript",
    match: (a) => scriptOf(a) === D.filter,
    pre: scriptPre(D.filter, D.counts),
    checks: {
      "filt.abund": (a, vfs, fx) => Number(blank(a, vfs, fx, D.filter, 0)) === SIEVE.minAbundance,
      "filt.samples": (a, vfs, fx) => Number(blank(a, vfs, fx, D.filter, 1)) === SIEVE.minSamples,
    },
    needs: () => [],
    doneFile: D.filtered,
    recorded: {},
  },
  // The Oracle's station accepts one design (decision B8, ADR-0024): the one that describes how the experiment was
  // done. Any other design is refused with the requirement it misses; the station then prints what the other
  // designs give on the same counts (the scenario builder ran them all with this script).
  {
    id: "deseq.fit",
    console: "deseq",
    tool: "Rscript",
    match: (a) => scriptOf(a) === D.deseq,
    pre: scriptPre(D.deseq, D.filtered),
    checks: {
      "fit.design": (a, vfs, fx) => designOf(blank(a, vfs, fx, D.deseq, 0)).key === DE_REQUIRED_DESIGN,
      "fit.contrast": contrastOk,
    },
    needs: () => [],
    doneFile: D.results,
    recorded: {},
  },
  {
    id: "volcano.plot",
    console: "volcano",
    tool: "Rscript",
    match: (a) => scriptOf(a) === D.volcano,
    pre: scriptPre(D.volcano, D.results),
    checks: {
      "vol.padj": (a, vfs, fx) => Number(blank(a, vfs, fx, D.volcano, 0)) === 0.05,
      "vol.lfc": (a, vfs, fx) => Number(blank(a, vfs, fx, D.volcano, 1)) === 1,
      "vol.x": (a, vfs, fx) => blank(a, vfs, fx, D.volcano, 2) === "log2FoldChange",
      "vol.y": (a, vfs, fx) => blank(a, vfs, fx, D.volcano, 3) === "padj",
    },
    needs: () => [],
    doneFile: D.plot,
    recorded: {},
  },
  {
    id: "enrich.go",
    console: "enrich",
    tool: "Rscript",
    match: (a) => scriptOf(a) === D.enrich,
    pre: scriptPre(D.enrich, D.results, D.kept),
    checks: {
      "enr.gene": (a, vfs, fx) => ["up", "down"].includes(blank(a, vfs, fx, D.enrich, 0)),
      "enr.universe": (a, vfs, fx) => blank(a, vfs, fx, D.enrich, 1) === "tested",
      "enr.method": (a, vfs, fx) => ["BH", "fdr"].includes(blank(a, vfs, fx, D.enrich, 2)),
    },
    needs: () => [],
    doneFile: D.enrichment,
    recorded: {},
    variant: (a, vfs, fx) => blank(a, vfs, fx, D.enrich, 0),
  },
];

export const TOOLS_OF: Record<ToolConsoleId, readonly string[]> = {
  fastqc: ["fastqc"],
  trimgalore: ["trim_galore"],
  star: ["wget", "gunzip", "STAR"],
  salmon: ["wget", "gunzip", "salmon"],
  filter: ["Rscript"],
  deseq: ["Rscript"],
  volcano: ["Rscript"],
  enrich: ["Rscript"],
};
export const TOOL_CONSOLE_IDS = Object.keys(TOOLS_OF) as ToolConsoleId[];
export const TOOL_NAMES: readonly string[] = ["wget", "gunzip", "fastqc", "trim_galore", "STAR", "salmon", "Rscript"];
/** Manual page (manuals.yaml id) of a tool. Rscript's page depends on the station (its console lists it). */
export const MANUAL_OF: Record<string, string> = { wget: "wget", gunzip: "gunzip", fastqc: "fastqc", trim_galore: "trimgalore", STAR: "star", salmon: "salmon", samtools: "samtools" };

/** A step's recorded output as the terminal shows it: without the lines the step hides (`ToolStep.hide`). */
export function shownOutput(stepId: string, lines: readonly string[]): string[] {
  const hide = TOOL_STEPS.find((s) => s.id === stepId)?.hide;
  return hide ? lines.filter((l) => !hide.test(l)) : [...lines];
}

export function stepsOf(consoleId: ToolConsoleId): ToolStep[] {
  return TOOL_STEPS.filter((s) => s.console === consoleId);
}

export function stepDone(vfs: Vfs, step: ToolStep): boolean {
  return step.done ? step.done(vfs) : vfs.exists(step.doneFile);
}

/** A station is finished when every step that is not optional has been done. */
export function consoleDone(vfs: Vfs, consoleId: ToolConsoleId): boolean {
  return stepsOf(consoleId).every((s) => s.optional || stepDone(vfs, s));
}

// ------------------------------------------------------------------- running

export interface ToolResult {
  /** What the tool printed (real output on success; real error text for a real mistake). */
  lines: string[];
  ok: boolean;
  /** Step this command line was read as. */
  step?: string;
  /** Which of the step's recordings was played (e.g. the design formula). */
  variant?: string;
  /** Requirement ids this command does not meet (texts are in content). */
  unmet: string[];
  /** Why nothing ran, when it is not about requirements. */
  problem?: ToolProblem;
  files: ManualRunFile[];
  /** Files the command removes (gunzip replaces x.gz by x). */
  remove: string[];
  seconds?: number;
  note?: string;
}

/** {x} = the value as typed; {xb} = without leading dashes; {xl} = that, lower-cased (as the tool printed it). */
const fill = (lines: string[] | undefined, x: string): string[] | undefined => {
  const bare = x.replace(/^-+/, "");
  return lines?.map((l) => l.replaceAll("{x}", x).replaceAll("{xb}", bare).replaceAll("{xl}", bare.toLowerCase()));
};

/**
 * Check a typed tool command against the station's requirements and, when it
 * meets them, return the playback of the real run.
 */
export function executeTool(vfs: Vfs, argv: string[], fx: ManualRuns | null, consoleId: ToolConsoleId | null): ToolResult {
  const res: ToolResult = { lines: [], ok: false, unmet: [], files: [], remove: [] };
  const a = parseTool(argv);
  if (consoleId === null || !TOOLS_OF[consoleId].includes(a.tool)) {
    res.problem = { kind: "wrong-console", tool: a.tool };
    return res;
  }
  if (a.version) {
    res.lines.push(fx?.versions[a.tool] ?? a.tool);
    res.ok = true;
    return res;
  }
  if (a.help || (a.opts.size === 0 && a.positional.length === 0 && a.unknown === undefined && a.missingValue === undefined)) {
    res.problem = { kind: "help", manual: MANUAL_OF[a.tool] ?? a.tool };
    return res;
  }
  if (a.tool === "salmon" && a.sub !== "index" && a.sub !== "quant") {
    res.problem = { kind: "usage", tool: "salmon" };
    return res;
  }
  if (a.unknown !== undefined) {
    const real = fill(fx?.errors[`${a.tool}.unknown`], a.unknown);
    if (real) res.lines.push(...real);
    res.problem = { kind: "unknown-option", option: a.unknown };
    return res;
  }
  if (a.missingValue !== undefined) {
    res.problem = { kind: "missing-value", option: a.missingValue };
    return res;
  }
  const step = stepsOf(consoleId).find((s) => s.tool === a.tool && s.match(a, vfs, fx));
  if (!step) {
    // a script of another station
    const elsewhere = TOOL_STEPS.find((s) => s.tool === a.tool && s.console !== consoleId && s.match(a, vfs, fx));
    res.problem = elsewhere ? { kind: "wrong-console", tool: `${a.tool} ${basename(a.positional[0])}` } : { kind: "usage", tool: a.tool };
    return res;
  }
  res.step = step.id;
  const pre = step.pre?.(a, vfs, fx);
  if (pre) {
    res.problem = pre;
    return res;
  }
  res.unmet = Object.entries(step.checks)
    .filter(([, test]) => !test(a, vfs, fx))
    .map(([id]) => id);
  if (res.unmet.length) return res;

  // the station holds one recording: an option outside it would give a different result in real life
  for (const [name, values] of a.opts) {
    const only = step.recorded[name];
    if (only === undefined || (only !== null && values.join(" ") !== only)) {
      res.problem = { kind: "not-recorded", option: a.tool === "STAR" ? `--${name}` : name };
      return res;
    }
  }

  for (const need of step.needs(a)) {
    const ok = need.path !== "" && (need.dir ? vfs.isDir(need.path) : vfs.exists(need.path));
    if (!ok) {
      res.lines.push(...(fill(fx?.errors[need.error], need.path) ?? [`${a.tool}: cannot find '${need.path}'`]));
      res.problem = { kind: "environment" };
      return res;
    }
  }
  const variant = step.variant?.(a, vfs, fx);
  if (variant !== undefined) res.variant = variant;
  const run = fx?.runs[variant !== undefined ? `${step.id}:${variant}` : (step.run ?? step.id)];
  if (!run) {
    res.problem = { kind: "not-captured", step: step.id };
    return res;
  }
  res.lines.push(...shownOutput(step.id, run.output));
  res.seconds = run.seconds;
  res.note = run.note;
  if (run.fails) {
    res.problem = { kind: "tool-error" };
    return res;
  }
  if (step.perFile) {
    // gunzip: each file named on the command line is replaced by its unpacked version
    const asked = a.positional.map((p) => vfs.normalize(p));
    res.files = run.files.filter((f) => asked.includes(vfs.normalize(`${f.path}.gz`)));
    res.remove = a.positional.slice();
  } else res.files = run.files;
  res.ok = true;
  return res;
}

/**
 * The exact commands of the real runs, for previews and tests ("jump to a later station"). Optional steps are left
 * undone. With `libraryOf` (the class's tube split), the keepers' runs of each per-sample step are written too
 * (ADR-0020), when this build holds them.
 */
export function replayUpTo(vfs: Vfs, fx: ManualRuns | null, consoles: readonly ToolConsoleId[], libraryOf?: LibraryOf): void {
  if (!fx) return;
  for (const c of consoles) {
    for (const step of stepsOf(c)) {
      const run = fx.runs[step.run ?? step.id];
      if (!run || step.optional) continue;
      if (!stepDone(vfs, step)) {
        if (step.id === "fastqc.run") vfs.mkdirp(P.qcDir);
        if (step.tool === "wget") continue; // the unpacked files (the gunzip step) are what later stations need
        // gunzip: the shared recording lists all three reference files; this station unpacks its own
        const files = step.unpacks ? run.files.filter((f) => step.unpacks!.some((u) => vfs.normalize(u) === vfs.normalize(f.path))) : run.files;
        for (const f of files) vfs.write(f.path, f.text ?? "", { size: f.size, gz: f.gz, note: f.note, lines: f.lines });
      }
      // the keepers' runs on the full files of all eight tubes (ADR-0021), also when the trainee's own run is already there
      if (libraryOf && isKeeperStep(step.id)) for (const k of keeperRuns(fx, step.id, libraryOf)) if (k.run && !vfs.exists(k.run.files[0]?.path ?? "")) writeKeeperRun(vfs, fx, step.id, k);
    }
  }
}
