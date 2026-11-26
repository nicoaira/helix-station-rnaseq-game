/**
 * Recordings for the R-script stations (DESeq2, volcano, enrichment), taken
 * from the scenario pack of this class's tube split. Every line was printed
 * by real R running the same script (tools/scenario-builder); the game only
 * chooses which recording to play.
 */
import { MANUAL_RUNS } from "@ttt/content";
import { ANALYSED_SAMPLES, BLOCK_COLUMNS, CONTRAST, DE_SCRIPTS, type DesignKey, type ManualRun, type ManualRunFile, type ManualRuns, type Vfs } from "@ttt/shared";
import { DEFAULT_DESIGN, DESIGNS, type AllocationPack, type ScenarioManifest } from "./scenario";

const D = DE_SCRIPTS;
const NOTE = "only the first rows of this file are loaded in the game";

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
  for (const d of DESIGNS) {
    const r = pack.designs[d.key];
    const file = resultsFile(pack, d.key);
    // runs without the cell line belong to the station's first step, runs with it to the second
    const key = `${d.key.split("_").includes(BLOCK_COLUMNS.line) ? "deseq.block" : "deseq.fit"}:${d.key}`;
    if (r.status === "ok" && r.console && file) {
      const summary = r.console.deseq.lines.slice(r.console.deseq.lines.findIndex((l) => l.startsWith("out of")));
      const copy: ManualRunFile = { path: `${D.runs}/${d.key}.txt`, size: 0, text: [`design = ${d.formula}`, ...summary, ""].join("\n") };
      copy.size = copy.text!.length;
      runs[key] = { command: `Rscript ${D.dir}/${D.deseq}`, output: [...pre.deseq, ...r.console.deseq.lines], seconds: r.console.deseq.seconds, files: [file, copy] };
    } else {
      // DESeq2 stops: the real error text of this situation (the model matrix is not full rank)
      runs[key] = { command: `Rscript ${D.dir}/${D.deseq}`, output: [...pre.deseq, ...manifest.rscript.error.lines], seconds: manifest.rscript.error.seconds ?? 0, files: [], fails: true };
    }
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

/** de/samples.csv for this class: one row per analysed sample (the tube that failed QC is left out) with its cell line, condition and library kit. */
export function samplesCsv(pack: AllocationPack): string {
  return [`sample,${BLOCK_COLUMNS.line},${CONTRAST.variable},${BLOCK_COLUMNS.batch}`, ...ANALYSED_SAMPLES.map((s, i) => `${s.name},${s.line},${s.condition},${pack.batch[i]}`), ""].join("\n");
}

/** de/gene_counts.tsv: the class's count matrix (first rows; the real table has one row per gene). */
export function countsTsv(pack: AllocationPack): string {
  const h = pack.counts_head;
  return [["gene_id", ...ANALYSED_SAMPLES.map((s) => s.name)].join("\t"), ...h.ids.map((id, k) => [id, ...h.counts[k]!].join("\t")), ""].join("\n");
}

/** The consoles of the R stations (the Sieve, the Oracle, the Volcano, the Pathway Gardens) and the second pipeline's. */
export type DeConsole = "filter" | "deseq" | "volcano" | "enrich" | "autode";

/**
 * Put on the workstation what the R stations need: the scripts with their
 * blanks, the count table and the sample table; and, for a station entered
 * out of order (instructor preview), the results of the earlier scripts.
 */
export function prepareDeFiles(vfs: Vfs, pack: AllocationPack, nGenes: number, opts: { console: DeConsole; design: DesignKey | undefined }): void {
  const scripts = MANUAL_RUNS?.scripts ?? {};
  for (const name of [D.filter, D.deseq, D.volcano, D.enrich]) {
    const path = `${D.dir}/${name}`;
    if (!vfs.exists(path) && scripts[name]) vfs.write(path, scripts[name]!);
  }
  if (!vfs.exists(D.counts)) vfs.write(D.counts, countsTsv(pack), { lines: nGenes + 1, note: `only the ${pack.counts_head.ids.length} most expressed genes are loaded in the game; the real table has ${nGenes.toLocaleString("en")} genes` });
  vfs.write(D.samples, samplesCsv(pack));
  if (opts.console !== "filter" && opts.console !== "deseq" && !vfs.exists(D.results)) {
    const file = resultsFile(pack, opts.design ?? DEFAULT_DESIGN) ?? resultsFile(pack, "condition");
    if (file) vfs.write(file.path, file.text ?? "", { size: file.size, note: file.note });
  }
}
