/**
 * The human player's workstation: virtual filesystem + Checkpoint Protocol
 * context (last successful params, Nextflow cache, run counter).
 * Persisted alongside the solo save.
 */
import { FASTQ_HEADS, LIBRARY_FILES, MANUAL_RUNS } from "@ttt/content";
import { autoParamsComplete, buildStation, executeNextflow, HOME, readyIndexFiles, replayUpTo, restoreCommandLog, SAMPLES, SAMPLESHEET_COMPLETE, SAVE_LIMITS, Vfs, type Allocation, type CommandLogEntry, type Params, type ToolConsoleId } from "@ttt/shared";
import { currentAllocation, libraryKey } from "./libraries";
import { accountRequired, getAccountData, setAccountData } from "./account";
import { soloTerminalKey } from "./store";

export interface TerminalContext {
  vfs: Vfs;
  lastParams: Params | null;
  cache: Record<string, string>;
  runIndex: number;
  history: string[];
  /** Commands with the console they were typed in, for the instructor's panel (ADR-0025). */
  log: CommandLogEntry[];
}

let ctx: TerminalContext | null = null;

export function terminal(): TerminalContext {
  if (!ctx) ctx = restore() ?? fresh();
  return ctx;
}

export function forgetTerminal(): void {
  ctx = null;
}

export function resetTerminal(alloc?: Allocation): void {
  ctx = fresh(alloc);
  save();
}

/** The read previews and file sizes of this class's libraries, under the sample names the workstation shows. */
function classLibraries(alloc = currentAllocation()): { heads: Record<string, string>; libraries: Record<string, { read_pairs: number; bytes: readonly [number, number] }> } {
  const heads: Record<string, string> = {};
  const libraries: Record<string, { read_pairs: number; bytes: readonly [number, number] }> = {};
  for (const s of SAMPLES) {
    const key = libraryKey(s, alloc);
    for (const m of [1, 2]) {
      const h = FASTQ_HEADS[`${key}_${m}`];
      if (h !== undefined) heads[`${s.name}_${m}`] = h;
    }
    const lib = LIBRARY_FILES?.libraries[key];
    if (lib) libraries[s.name] = lib;
  }
  return { heads, libraries };
}

function fresh(alloc?: Allocation): TerminalContext {
  const { heads, libraries } = classLibraries(alloc);
  return { vfs: buildStation(heads, MANUAL_RUNS?.inputs ?? [], readyIndexFiles(MANUAL_RUNS), libraries), lastParams: null, cache: {}, runIndex: 0, history: [], log: [] };
}

export function save(): void {
  if (!ctx) return;
  const data = { fs: ctx.vfs.snapshot(), lastParams: ctx.lastParams, cache: ctx.cache, runIndex: ctx.runIndex, history: ctx.history.slice(-100), log: ctx.log.slice(-SAVE_LIMITS.log) };
  if (accountRequired) {
    setAccountData("terminal", data);
    return;
  }
  try {
    localStorage.setItem(soloTerminalKey(), JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function restore(): TerminalContext | null {
  try {
    const raw = accountRequired ? getAccountData("terminal") : localStorage.getItem(soloTerminalKey());
    if (!raw) return null;
    const d = JSON.parse(raw);
    return { vfs: new Vfs(d.fs.root, d.fs.cwd ?? HOME), lastParams: d.lastParams, cache: d.cache ?? {}, runIndex: d.runIndex ?? 0, history: d.history ?? [], log: restoreCommandLog(d.log) };
  } catch {
    return null;
  }
}

/**
 * Put the workstation in the state it has after the given checkpoints (instructor
 * preview, and every console when it opens, so a checkpoint the Director granted
 * brings its files): the manual stations' real output files, then the automated
 * run. Steps the trainee ran are left alone. Uses the same playbacks and dummy run as players. The R
 * stations prepare their own files when they open (they need the class's
 * scenario pack, which loads later: deFixture.prepareDeFiles).
 */
export function prepareUpTo(checkpoints: readonly string[]): void {
  const t = terminal();
  const has = (c: string) => checkpoints.includes(c);
  const manual: Array<[string, ToolConsoleId]> = [
    ["qc", "fastqc"],
    ["trim", "trimgalore"],
    ["align", "star"],
    ["quant", "salmon"],
  ];
  // with the keepers' runs of the other tubes (ADR-0020), for the class's tube split
  const alloc = currentAllocation();
  replayUpTo(
    t.vfs,
    MANUAL_RUNS,
    manual.filter(([cp]) => has(cp)).map(([, c]) => c),
    (s) => libraryKey(s, alloc),
  );
  if (has("auto") && t.runIndex === 0) {
    t.vfs.write("samplesheet.csv", SAMPLESHEET_COMPLETE);
    t.vfs.write("params.yaml", autoParamsComplete());
    const argv = ["run", "nf-core/rnaseq", "-r", "3.27.0", "-profile", "docker", "-params-file", "params.yaml"];
    const r = executeNextflow(t.vfs, argv, { chamber: "auto", lastParams: t.lastParams, cache: t.cache, runIndex: t.runIndex, seed: 11 });
    if (r.ok && r.plan && r.params) {
      t.lastParams = r.params;
      t.cache = r.plan.cache;
      t.runIndex += 1;
      for (const f of r.files) t.vfs.write(f.path, f.content, { size: f.size });
    }
  }
  save();
}
