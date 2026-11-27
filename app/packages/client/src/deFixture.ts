/**
 * Recordings for the R-script stations (the Sieve, DESeq2, volcano, enrichment), taken
 * from the scenario pack of this class's tube split. Every line was printed
 * by real R running the same script (tools/scenario-builder); the game only
 * chooses which recording to play.
 */
import { MANUAL_RUNS } from "@ttt/content";
import { ANALYSED_SAMPLES, BLOCK_COLUMNS, CONTRAST, DE_REQUIRED_DESIGN, DE_SCRIPTS, pipelineResultsTsv, type DeContext, type DesignKey, type ManualRun, type ManualRunFile, type ManualRuns, type Vfs } from "@ttt/shared";
import { DEFAULT_DESIGN, type AllocationPack, type FilterRun, type ScenarioManifest } from "./scenario";

const D = DE_SCRIPTS;
const NOTE = "only the first rows of this file are loaded in the game";

/** What the Sieve reads: the class's whole count table, one row per gene (first lines; real size and line count). */
function countsFile(f: FilterRun): ManualRunFile {
  return { path: D.counts, size: f.table_bytes, text: f.table_head.join("\n") + "\n", lines: f.n_table + 1, note: `${NOTE} (${f.n_table.toLocaleString("en")} genes)` };
}

/** What the Sieve writes: the kept genes as a count table and as a list of ids (first lines; real sizes and line counts). */
function filterFiles(f: FilterRun): ManualRunFile[] {
  return [
    { path: D.filtered, size: f.filtered_bytes, text: f.filtered_head.join("\n") + "\n", lines: f.n_kept + 1, note: `${NOTE} (${f.n_kept.toLocaleString("en")} genes)` },
    { path: D.kept, size: f.kept_bytes, text: f.kept_head.join("\n") + "\n", lines: f.n_kept, note: `${NOTE} (${f.n_kept.toLocaleString("en")} genes)` },
  ];
}

function resultsFile(pack: AllocationPack, design: DesignKey): ManualRunFile | null {
  const c = pack.designs[design]?.console;
  if (!c) return null;
  return { path: D.results, size: c.csv_bytes, text: c.csv_head.join("\n") + "\n", note: `${NOTE} (design ${pack.designs[design].formula})` };
}

/** The tool fixture of the game, extended with the R recordings of this allocation. */
export function deFixture(pack: AllocationPack | null, manifest: ScenarioManifest | null, design: DesignKey | undefined): ManualRuns | null {
  if (!MANUAL_RUNS) return null;
  if (!pack || !manifest?.rscript) return MANUAL_RUNS;
  const pre = manifest.rscript.preamble;
  const runs: Record<string, ManualRun> = { ...MANUAL_RUNS.runs };
  // The Sieve: one run per tube split (its rule does not depend on the design)
  runs["filter.keep"] = { command: `Rscript ${D.dir}/${D.filter}`, output: [...(pre.filter ?? []), ...pack.filter.lines], seconds: pack.filter.seconds, files: filterFiles(pack.filter) };
  // The Oracle's station runs one design (ADR-0024); the other three are only printed as a comparison.
  const r = pack.designs[DE_REQUIRED_DESIGN];
  const file = resultsFile(pack, DE_REQUIRED_DESIGN);
  if (r.status === "ok" && r.console && file) {
    runs["deseq.fit"] = { command: `Rscript ${D.dir}/${D.deseq}`, output: [...pre.deseq, ...r.console.deseq.lines], seconds: r.console.deseq.seconds, files: [file] };
  } else {
    // DESeq2 stops: the real error text of this situation (the model matrix is not full rank; only in two tube
    // splits the instructor's preview can load, never in the class's split)
    runs["deseq.fit"] = { command: `Rscript ${D.dir}/${D.deseq}`, output: [...pre.deseq, ...manifest.rscript.error.lines], seconds: manifest.rscript.error.seconds ?? 0, files: [], fails: true };
  }
  const c = design ? pack.designs[design]?.console : undefined;
  if (c) {
    runs["volcano.plot"] = {
      command: `Rscript ${D.dir}/${D.volcano}`,
      output: [...pre.volcano, ...c.volcano.lines],
      seconds: c.volcano.seconds,
      files: [{ path: D.plot, size: c.volcano.png_bytes, text: "(a PNG image: type  open de/volcano.png  to look at it)\n" }],
    };
    for (const dir of ["up", "down"] as const) {
      const e = c.enrich[dir];
      runs[`enrich.go:${dir}`] = {
        command: `Rscript ${D.dir}/${D.enrich}`,
        output: [...pre.enrich, ...e.lines],
        seconds: e.seconds,
        files: e.failed ? [] : [{ path: D.enrichment, size: e.csv_bytes ?? 0, text: (e.csv_head ?? []).join("\n") + "\n", note: `${NOTE} (${dir}-regulated genes)` }],
        fails: e.failed,
      };
    }
  }
  return { ...MANUAL_RUNS, runs };
}

/**
 * The trainee's by-hand results in the Command Deck's result folder: nf-core/differentialabundance's DESeq2 table
 * holds the rows of de/deseq2_results.csv (same numbers, the pipeline's columns), its filtered table the rows of it
 * that pass the pipeline's filter, its size factors and normalised counts those of the by-hand fit (scenario
 * builder), and its volcano plot opens the by-hand one. The game presents the pipeline's results as the by-hand
 * ones (instructor, 2026-11-26; ADR-0024 "Recording", issue #5). The pipeline runs the Oracle's design only
 * (ADR-0024), so these are that design's results.
 */
export function deByHand(pack: AllocationPack | null): DeContext["byHand"] {
  const r = pack?.designs[DE_REQUIRED_DESIGN];
  const results = r?.console ? pipelineResultsTsv(r.console.csv_head) : null;
  if (!r || !results) return undefined;
  const out: NonNullable<DeContext["byHand"]> = { results: { content: results, note: NOTE }, volcano: { content: "(a PNG image: type  open {path}  to look at it)\n" } };
  const p = r.pipeline;
  const filtered = p ? pipelineResultsTsv(p.filtered_head) : null;
  if (p && filtered) {
    out.filtered = p.n_filtered > p.filtered_head.length - 1 ? { content: filtered, note: NOTE } : { content: filtered };
    out.sizefactors = { content: p.sizefactors.join("\n") + "\n" };
    out.normalised = { content: p.normalised_head.join("\n") + "\n", note: NOTE };
  }
  return out;
}

/** de/samples.csv for this class: one row per analysed sample (the tube that failed QC is left out) with its cell line, condition and library kit. */
export function samplesCsv(pack: AllocationPack): string {
  return [`sample,${BLOCK_COLUMNS.line},${CONTRAST.variable},${BLOCK_COLUMNS.batch}`, ...ANALYSED_SAMPLES.map((s, i) => `${s.name},${s.line},${s.condition},${pack.batch[i]}`), ""].join("\n");
}

/** The consoles of the R stations (the Sieve, the Oracle, the Volcano, the Pathway Gardens) and the second pipeline's. */
export type DeConsole = "filter" | "deseq" | "volcano" | "enrich" | "autode";

/**
 * Put on the workstation what the R stations need: the scripts with their
 * blanks, the count table and the sample table; and, for a station entered
 * out of order (instructor preview), the results of the earlier scripts.
 */
export function prepareDeFiles(vfs: Vfs, pack: AllocationPack, opts: { console: DeConsole; design: DesignKey | undefined }): void {
  const scripts = MANUAL_RUNS?.scripts ?? {};
  for (const name of [D.filter, D.deseq, D.volcano, D.enrich]) {
    const path = `${D.dir}/${name}`;
    if (!vfs.exists(path) && scripts[name]) vfs.write(path, scripts[name]!);
  }
  const write = (f: ManualRunFile) => vfs.write(f.path, f.text ?? "", { size: f.size, lines: f.lines, note: f.note });
  if (!vfs.exists(D.counts)) write(countsFile(pack.filter));
  vfs.write(D.samples, samplesCsv(pack));
  if (opts.console !== "filter") {
    for (const f of filterFiles(pack.filter)) if (!vfs.exists(f.path)) write(f);
  }
  if (opts.console !== "filter" && opts.console !== "deseq" && !vfs.exists(D.results)) {
    const file = resultsFile(pack, opts.design ?? DEFAULT_DESIGN) ?? resultsFile(pack, "condition");
    if (file) vfs.write(file.path, file.text ?? "", { size: file.size, note: file.note });
  }
}
