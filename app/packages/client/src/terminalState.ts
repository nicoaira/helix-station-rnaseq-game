/**
 * The human player's workstation: virtual filesystem + Checkpoint Protocol
 * context (last successful params, Nextflow cache, run counter).
 * Persisted alongside the solo save.
 */
import { FASTQ_HEADS, LIBRARY_FILES, MANUAL_RUNS } from "@ttt/content";
import { autoParamsComplete, buildStation, executeNextflow, HOME, replayUpTo, restoreCommandLog, SAMPLES, SAMPLESHEET_COMPLETE, SAVE_LIMITS, Vfs, type Allocation, type CommandLogEntry, type Params, type TerminalConsole, type ToolConsoleId } from "@ttt/shared";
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
  /**
   * The console tasks already ticked (terminal.yaml `tasks` with a `match`), per console, keyed by
   * their `match` pattern. Kept so that leaving a console and coming back does not undo them.
   */
  tasks: Record<string, string[]>;
}

/** Indexes (into a console's `tasks`) of the tasks a save lists as ticked, matched by their `match` pattern. */
export function savedTicks(spec: { tasks: TerminalConsole["tasks"] } | undefined, saved: readonly string[] | undefined): Set<number> {
  const had = new Set(saved ?? []);
  const out = new Set<number>();
  (spec?.tasks ?? []).forEach((x, k) => {
    if (typeof x === "object" && "match" in x && had.has(x.match)) out.add(k);
  });
  return out;
}

/** Ticked console tasks from a save: only string lists, at most 20 per console. */
export function restoreTasks(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(v)) continue;
    const list = v.filter((x): x is string => typeof x === "string" && x.length <= 300).slice(0, 20);
    if (list.length) out[k] = list;
  }
  return out;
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

/**
 * Start the workstation over as a trainee arriving after these checkpoints has it (ADR-0029, "Start this station
 * over"): a new filesystem with only the files those checkpoints bring, no Nextflow cache, no ticked console tasks.
 * The command history and the instructor's command log are kept.
 */
export function rebuildWorkstation(checkpoints: readonly string[]): void {
  const old = terminal();
  ctx = { ...fresh(), history: old.history, log: old.log };
  prepareUpTo(checkpoints);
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
  return { vfs: buildStation(heads, MANUAL_RUNS?.inputs ?? [], libraries), lastParams: null, cache: {}, runIndex: 0, history: [], log: [], tasks: {} };
}

export function save(): void {
  if (!ctx) return;
  const data = { fs: ctx.vfs.snapshot(), lastParams: ctx.lastParams, cache: ctx.cache, runIndex: ctx.runIndex, history: ctx.history.slice(-100), log: ctx.log.slice(-SAVE_LIMITS.log), tasks: ctx.tasks };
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
    return { vfs: new Vfs(d.fs.root, d.fs.cwd ?? HOME), lastParams: d.lastParams, cache: d.cache ?? {}, runIndex: d.runIndex ?? 0, history: d.history ?? [], log: restoreCommandLog(d.log), tasks: restoreTasks(d.tasks) };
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
