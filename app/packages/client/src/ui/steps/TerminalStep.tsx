/**
 * Simulated workstation terminal (skill `terminal-simulation`): xterm.js +
 * our own line editor; dummy `nextflow run` validated against the real
 * nf-core/rnaseq 3.27.0 schema and played back (ADR-0004).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import {
  applyKey,
  autoParamsTemplate,
  checkContrasts,
  commonPrefix,
  cursorLayout,
  COMMANDS,
  consoleDone,
  contrastsTemplate,
  DE_PIPELINE,
  DE_SCRIPTS,
  DE_USAGE,
  deParamsTemplate,
  executeNextflow,
  executeNextflowDe,
  executeTool,
  insertText,
  INVISIBLE,
  isKeeperStep,
  KEEPER_CHANGED,
  KEEPER_OUT_DIR,
  keeperCommand,
  keeperRuns,
  MANUAL_OF,
  parseCsv,
  parseParamsYaml,
  playbackDelay,
  PRACTICE,
  runShell,
  SAMPLES,
  SAMPLE_CHECK_HEADER,
  SAMPLE_CHECK_NOTE,
  samplesheetSampleProblems,
  CONTRAST,
  scriptBlanks,
  stepDone,
  stepsOf,
  t as tr,
  TOOL_CONSOLE_IDS,
  TOOL_NAMES,
  TOOLS_OF,
  validateParams,
  validateSamplesheet,
  writeKeeperRun,
  type ChamberId,
  type ConsoleId,
  type DesignKey,
  type KeeperStep,
  type ManualRuns,
  type ShellContext,
  type ToolConsoleId,
  type ToolStepText,
} from "@ttt/shared";
import { MANUAL_RUNS, REFS_CAPTURE } from "@ttt/content";
import { CONSOLES, GUIDES, MANUALS, ROOMS, SPEAKERS, uiText } from "../../content";
import { deFixture, prepareDeFiles, type DeConsole } from "../../deFixture";
import { libraryKey } from "../../libraries";
import { DEFAULT_DESIGN, DESIGNS } from "../../scenario";
import { me, useStore } from "../../store";
import { prepareUpTo, save, terminal } from "../../terminalState";
import { TEST_API } from "../../testflag";
import { GuideView } from "../Guide";
import { ManualView } from "../Manual";
import { useManifest, usePack, VolcanoPlot, useGenes } from "./Charts";
import { FastqcReport, knownReport } from "./Reports";

const isToolConsole = (c: ConsoleId): c is ToolConsoleId => (TOOL_CONSOLE_IDS as readonly string[]).includes(c);
const chamberOf = (c: ConsoleId): ChamberId | null => (c === "auto" || c === "launchkey" ? c : null);
/** Consoles whose recordings depend on the class's tube split (loaded with the scenario pack). */
const DE_CONSOLES: readonly ConsoleId[] = ["filter", "deseq", "volcano", "enrich", "autode"];
/** Room where each tool lives (for "not installed here" messages). */
const TOOL_HOME: Record<string, string> = { fastqc: "qc", trim_galore: "trim", STAR: "align", salmon: "salmon" };
const baseName = (p: string): string => p.split("/").pop() ?? p;
/** samtools on the station's BAM files (ADR-0021): the capture's records, and the class's libraries for the keepers' BAMs. */
const samtoolsCtx: ShellContext = MANUAL_RUNS?.samtools ? { samtools: { rec: MANUAL_RUNS.samtools, libraryOf: (s) => libraryKey(s) } } : {};
const FORMULA: Record<DesignKey, string> = Object.fromEntries(DESIGNS.map((d) => [d.key, d.formula])) as Record<DesignKey, string>;

const PROMPT_COLOR = "\u001b[1;32mtrainee@helix\u001b[0m:\u001b[1;34m";

/** How long a replayed tool run takes on screen (ms), whatever its real duration. */
const replayMs = (realSeconds: number): number => Math.round(Math.min(9, Math.max(2.5, realSeconds)) * 1000);
/** How long each of a keeper's runs takes on screen (ms): quicker than the trainee's own (ADR-0020). */
const KEEPER_REPLAY_MS = 1200;
const MAX_UPLOAD = 200_000;

/** Turn whatever a text editor saved into plain LF text; null if it is not a text file. */
function normaliseText(raw: string): string | null {
  if (raw.includes("\u0000")) return null;
  const bad = (raw.match(/\ufffd/g) ?? []).length;
  if (bad > 3 && bad > raw.length / 100) return null;
  return raw.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
}

export function TerminalStep({ console: consoleId, onDone }: { console: ConsoleId; onDone: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<{ path: string; text: string } | null>(null);
  const [success, setSuccess] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [hints, setHints] = useState(0);
  const termRef = useRef<Terminal | null>(null);
  const spec = CONSOLES.get(consoleId);
  /** Files this console asks students to edit on their own computer. */
  const files = spec?.files ?? [];
  const [target, setTarget] = useState(files[0] ?? "");
  /** The console's files as they were when this step opened, so a wrong load can be undone. */
  const opened = useRef<Record<string, string> | null>(null);
  const [manual, setManual] = useState<{ id: string; shown: boolean } | null>(null);
  const showManual = (id: string) => {
    if (MANUALS.has(id)) setManual({ id, shown: true });
  };
  const [guideOpen, setGuideOpen] = useState(false);
  /** Tool consoles: last command that did not meet its requirements. */
  const [attempt, setAttempt] = useState<{ step: string; unmet: string[] } | null>(null);
  /** An optional step (for those who want more detail) whose requirements are opened. */
  const [extra, setExtra] = useState<string | null>(null);
  const [plot, setPlot] = useState(false);
  const [deeper, setDeeper] = useState<string | null>(null);
  // Recordings: the tools' real runs; for the R stations, those of this class's tube split (scenario pack).
  const game = useStore((s) => s.game);
  // A checkpoint given without the work (the Director's grant, a late arrival in class): before the console opens,
  // the workstation gets the files of the stations the trainee holds, as if they had run them. Stations really
  // done are left as they are.
  const caughtUp = useRef(false);
  if (!caughtUp.current) {
    caughtUp.current = true;
    prepareUpTo(me(useStore.getState().game)?.checkpoints ?? []);
  }
  const needsPack = DE_CONSOLES.includes(consoleId);
  const { pack } = usePack(needsPack ? game?.allocation.lockedMask : null);
  const manifest = useManifest();
  const genes = useGenes();
  /** The design of the last DESeq2 run made by hand, if any. */
  const chosen = me(game)?.choices.design as DesignKey | undefined;
  // a station opened without that run (instructor preview) works on a design this tube split can fit
  const design: DesignKey | undefined = chosen ?? (pack ? (pack.designs[DEFAULT_DESIGN].status === "ok" ? DEFAULT_DESIGN : "condition") : undefined);
  const fx = useMemo<ManualRuns | null>(() => (needsPack ? deFixture(pack, manifest, design) : MANUAL_RUNS), [needsPack, pack, manifest, design]);
  const live = useRef({ fx, pack, design, chosen });
  live.current = { fx, pack, design, chosen };
  /** Designs tried at the DESeq2 station, with what came out, so they can be compared. */
  const tried = useRef(new Map<DesignKey, string>());
  /** Bumped whenever the workstation's files change, so the checklists re-read them. */
  const [, setFsTick] = useState(0);
  const tasksDone = useRef(new Set<number>());
  const [, setTaskTick] = useState(0);
  const reduced = useStore((s) => s.ui.reducedMotion);
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    if (!host.current) return;
    const t = terminal();
    if (consoleId === "launchkey" && !t.vfs.exists("params_staged.yaml")) {
      if (t.vfs.exists("params.yaml")) t.vfs.write("params_staged.yaml", t.vfs.readFile("params.yaml").content);
      t.vfs.write("params.yaml", "# Master Launch Key: write the COMPLETE production params here (no skip lines).\n");
      save();
    }
    if (consoleId === "auto" && !t.vfs.exists("params.yaml")) {
      t.vfs.write("params.yaml", autoParamsTemplate());
      save();
    }
    if (consoleId === "autode") {
      if (!t.vfs.exists(DE_PIPELINE.contrasts)) t.vfs.write(DE_PIPELINE.contrasts, contrastsTemplate());
      if (!t.vfs.exists(DE_PIPELINE.params)) t.vfs.write(DE_PIPELINE.params, deParamsTemplate());
      save();
    }
    if (opened.current === null && !needsPack) opened.current = Object.fromEntries(files.map((f) => [f, t.vfs.exists(f) ? t.vfs.readFile(f).content : ""]));
    const term = new Terminal({
      fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace',
      fontSize: 14,
      cursorBlink: true,
      convertEol: true,
      scrollback: 5000,
      theme: { background: "#1f1a26", foreground: "#f3e9d2", cursor: "#7fd1c2", cursorAccent: "#1f1a26", selectionBackground: "#5c4a63" },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host.current);
    termRef.current = term;
    // Paste and copy like any text field: Ctrl/Cmd+V pastes (a link copied from a web page, for example),
    // Ctrl/Cmd+C copies when text is selected (otherwise it cancels the line, as in a real terminal).
    term.attachCustomKeyEventHandler((e) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === "v") return false; // leave it to the browser: its paste event reaches the terminal
      if (mod && key === "c" && term.hasSelection()) return false;
      // Esc leaves the terminal (Tab stays in it: it completes names): focus moves to the panel's
      // Next / Finish button, or Close when the step is not done yet; a second Esc closes the panel.
      if (e.key === "Escape") {
        if (e.type === "keydown") {
          // one selector at a time: a selector list returns the first match in document order, and Close comes first
          const panel = host.current?.closest("[data-testid=sequence-panel]");
          const target = ["seq-next", "seq-finish"]
            .map((id) => panel?.querySelector<HTMLButtonElement>(`[data-testid=${id}]:not(:disabled)`))
            .find(Boolean) ?? panel?.querySelector<HTMLButtonElement>("[data-testid=seq-close]");
          target?.focus();
        }
        return false;
      }
      return true;
    });
    let line = "";
    let cursor = 0;
    let kill = ""; // text removed by Ctrl-U / Ctrl-K / Ctrl-W / Alt-Backspace; Ctrl-Y puts it back
    let busy = false;
    let histIdx = t.history.length;
    /** Screen row of the cursor, counted from the row where the prompt starts (a long command wraps over several rows). */
    let cursorRow = 0;

    const promptText = () => `${PROMPT_COLOR}${t.vfs.prettyCwd()}\u001b[0m$ `;
    const promptLen = () => "trainee@helix:".length + t.vfs.prettyCwd().length + 2;
    const prompt = () => {
      term.write(`\r\n${promptText()}`);
      cursorRow = 0;
    };
    /**
     * Draw the prompt and the line again, whatever number of rows they take: go
     * back to the row where the prompt starts, erase everything below, write,
     * then put the cursor where it belongs.
     */
    const eraseDraft = () => (cursorRow > 0 ? `\u001b[${cursorRow}A` : "") + "\r\u001b[J";
    const redraw = () => {
      const lay = cursorLayout(promptLen(), line.length, cursor, term.cols);
      let out = eraseDraft() + promptText() + line;
      // text that ends exactly at the right edge leaves the cursor "waiting" there: move it to the next row
      if (lay.endsAtEdge) out += "\r\n";
      const up = lay.endRow - lay.row;
      if (up > 0) out += `\u001b[${up}A`;
      out += `\u001b[${lay.col + 1}G`;
      term.write(out);
      cursorRow = lay.row;
    };
    const print = (lines: string[]) => lines.forEach((l) => term.write(`\r\n${l}`));

    term.write(`\u001b[1;36m${tr(CONSOLES.get(consoleId)?.title)}\u001b[0m — type \u001b[1mhelp\u001b[0m for commands.`);
    prompt();

    // Replay a run line by line with real-run pacing (playbackDelay): the header at once,
    // about a second per process, alignment/quantification a few seconds. Any key skips ahead.
    let skipAhead = false;
    let fastNext = false;
    // the test hook's instant replay also covers the keepers' runs that follow the trainee's (ADR-0020, ADR-0021)
    let fastKeepers = false;
    const stream = async (lines: string[]) => {
      busy = true;
      skipAhead = fastNext || reducedRef.current;
      fastNext = false;
      for (const l of lines) {
        term.write(`\r\n${l}`);
        if (!skipAhead) await new Promise((r) => setTimeout(r, playbackDelay(l)));
      }
      busy = false;
    };

    const runNextflow = async (argv: string[]) => {
      const chamber = chamberOf(consoleId);
      const res = executeNextflow(t.vfs, argv, { chamber, lastParams: t.lastParams, cache: t.cache, runIndex: t.runIndex, seed: 11 });
      await stream(res.lines);
      if (res.ok && res.plan && res.params) {
        t.lastParams = res.params;
        t.cache = res.plan.cache;
        t.runIndex += 1;
        for (const f of res.files) t.vfs.write(f.path, f.content, { size: f.size });
        save();
        if (res.reached) {
          term.write(
            consoleId === "auto"
              ? `\r\n\u001b[1;32m◆ ${res.plan.submitted} tasks ran on their own, for all ${SAMPLES.length} samples. The Conduit is fully lit: the courier cart now carries the data between stations.\u001b[0m`
              : `\r\n\u001b[1;32m◆ ${res.plan.submitted} task(s) run, ${res.plan.cachedTotal} reused from the Cache Vault.\u001b[0m`,
          );
          setSuccess(true);
          setFsTick((n) => n + 1);
          onDone();
        }
      }
    };

    const station = (msg: string) => term.write(`\r\n\u001b[36m◆\u001b[0m ${msg}`);

    /**
     * ADR-0020, ADR-0021: once the trainee's command works on the practice slice of tube 1, the station's keeper runs
     * the same command on the full files in fastq/, for all eight tubes (the libraries of the class's tube split), and
     * writes to full/. Played back quickly from the capture's records; any key skips ahead. The keeper's output files
     * are written to the workstation.
     */
    const keepersRepeat = async (step: KeeperStep, keeper: NonNullable<ToolStepText["keeper"]>, command: string) => {
      const name = SPEAKERS.get(keeper.speaker)?.name ?? keeper.speaker;
      const runs = keeperRuns(MANUAL_RUNS, step, (s) => libraryKey(s));
      if (runs.some((k) => !k.run)) {
        // the capture's keeper pass (tools/manual-capture) has not run for this build: say so in the log, not to students
        console.warn(`[keepers] no recording of the ${step} keeper runs in manual_runs.json`);
        station(uiText("keeper_not_recorded", { keeper: name }));
        return;
      }
      term.write(`\r\n\r\n\u001b[1;35m${name}:\u001b[0m ${tr(keeper.line)}`);
      term.write(`\r\n\u001b[2m${uiText("keeper_skip")}\u001b[0m`);
      busy = true;
      skipAhead = fastKeepers || reducedRef.current;
      fastKeepers = false;
      const keeperPrompt = `\u001b[1;35m${name.toLowerCase()}@helix\u001b[0m:\u001b[1;34m${t.vfs.prettyCwd()}\u001b[0m$ `;
      for (const k of runs) {
        const kit = k.library.split(".kit").pop() ?? "";
        term.write(`\r\n\r\n\u001b[2m${uiText("keeper_tube", { tube: k.sample.tube, sample: k.sample.name, kit })}\u001b[0m`);
        // what the keeper changed (the sample name, fastq/ and full/) in bold yellow; an underline would hide the
        // underscores of the file names (playtest 2026-11-26)
        const shown = keeperCommand(command, k.sample).replace(KEEPER_CHANGED, (m) => (m === PRACTICE.sample ? m : `\u001b[1;33m${m}\u001b[22;39m`));
        term.write(`\r\n${keeperPrompt}${shown}`);
        const out = k.run!.output;
        const wait = KEEPER_REPLAY_MS / Math.max(1, out.length);
        for (const l of out) {
          term.write(l.startsWith("\r") ? `\r\u001b[2K${l.slice(1)}` : `\r\n${l}`);
          if (!skipAhead) await new Promise((r) => setTimeout(r, wait));
        }
        writeKeeperRun(t.vfs, MANUAL_RUNS, step, k);
      }
      busy = false;
      save();
      setFsTick((n) => n + 1);
      // {own}: the trainee's folder of the same step (full/qc → qc)
      const dir = KEEPER_OUT_DIR[step];
      station(uiText("keeper_done", { keeper: name, n: runs.length, dir, own: dir.replace(/^full\//, "") }));
    };

    // nf-core/differentialabundance: the by-hand R steps, repeated from a contrasts file and a params file.
    const runNextflowDe = async (argv: string[]) => {
      const p = live.current.pack;
      if (!p) {
        station("The station is still loading your class's count table. Try again in a moment.");
        return;
      }
      const failing: Partial<Record<DesignKey, string>> = {};
      for (const d of DESIGNS) if (p.designs[d.key].status === "error") failing[d.key] = p.designs[d.key].message ?? "";
      const res = executeNextflowDe(t.vfs, argv, { design: live.current.chosen ?? null, failing, seed: 11 });
      await stream(res.lines);
      if (!res.ok) return;
      for (const f of res.files) t.vfs.write(f.path, f.content, { size: f.size });
      save();
      term.write(
        `\r\n\u001b[1;32m◆ ${res.submitted} tasks started on their own: DESeq2 with your contrast, the plots, the enrichment, and the report. One command now does the work of your three scripts.\u001b[0m`,
      );
      station("The list stops at the report step: that is where the recording stops, and later steps are unknown. Expect differences from your by-hand numbers (not measured here: no full run was recorded); the guide's Advanced page says why.");
      setSuccess(true);
      setFsTick((n) => n + 1);
      onDone();
    };
    /** Tell the helper bot (if it is switched on) where the player is and what their last command lacked. */
    const helperCtx = (attempt?: { command: string; unmet: string[] }) => {
      const steps = isToolConsole(consoleId) ? stepsOf(consoleId) : [];
      useStore.getState().setUi({ helper: { console: consoleId, attempt, done: steps.filter((st) => stepDone(t.vfs, st)).map((st) => st.id) } });
    };
    helperCtx();

    // A tool run by hand: checked against this console's requirements, then played back from the real run.
    const runTool = async (argv: string[]) => {
      const toolConsole = isToolConsole(consoleId) ? consoleId : null;
      if (needsPack && toolConsole && !live.current.pack) {
        station("The station is still loading your class's count table. Try again in a moment.");
        return;
      }
      const res = executeTool(t.vfs, argv, live.current.fx, toolConsole);
      const reqText = new Map((spec?.steps ?? []).flatMap((st) => st.requirements.map((r) => [r.id, tr(r.text)] as const)));
      if (res.problem?.kind === "wrong-console") {
        if (res.problem.tool.startsWith("Rscript ")) {
          station(`${res.problem.tool.slice(8)} belongs to another station of the Observatory Deck. This one runs: ${(spec?.files ?? []).map(baseName).join(", ")}.`);
          return;
        }
        const home = ROOMS.get(TOOL_HOME[res.problem.tool] ?? "");
        station(`${res.problem.tool} is not installed at this console${home ? ` — it lives in the ${tr(home.name)}` : ""}.`);
        return;
      }
      if (res.problem?.kind === "help") {
        const id = MANUALS.has(res.problem.manual) ? res.problem.manual : (spec?.manuals[0] ?? res.problem.manual);
        station(`Opening the ${MANUALS.get(id)?.name ?? id} manual (also: the Manual button on the right).`);
        showManual(id);
        return;
      }
      if (res.problem?.kind === "script") {
        const pr = res.problem;
        if (pr.reason === "missing") {
          print([`\u001b[31mFatal error: cannot open file '${pr.file}': No such file or directory\u001b[0m`]);
          station(`That is R's real message. The scripts are in the folder ${DE_SCRIPTS.dir}: ls ${DE_SCRIPTS.dir}`);
        } else if (pr.reason === "changed") {
          station(`Not run: line ${pr.line} of ${pr.file} is no longer as it was. Only the ____ blanks may change: the station's recordings are of this exact script. Put the script back with "Put back the file" in the file box, then fill in the blanks again.`);
        } else station(`Not run: ${pr.left} blank${pr.left === 1 ? "" : "s"} (____) still in ${pr.file}. Open it with: edit ${DE_SCRIPTS.dir}/${pr.file}`);
        return;
      }
      if (res.problem?.kind === "needs") {
        station(`Not run: this script reads ${res.problem.file}, which is not on the workstation yet. Finish the station before this one first.`);
        return;
      }
      print(res.ok ? [] : res.lines.map((l) => `\u001b[31m${l}\u001b[0m`));
      if (res.problem?.kind === "unknown-option") {
        station(`${argv[0]} has no option ${res.problem.option}. Option names are case-sensitive: check the spelling in the manual.`);
        return;
      }
      if (res.problem?.kind === "missing-value") {
        station(`${res.problem.option} needs a value after it (see the manual).`);
        return;
      }
      if (res.problem?.kind === "usage") {
        station(`That is not a complete ${res.problem.tool} command. Type: man ${res.problem.tool}`);
        return;
      }
      if (res.problem?.kind === "environment") {
        station("That is the tool's real error message. Check the path with ls — and whether a directory must be made first (mkdir).");
        return;
      }
      if (res.problem?.kind === "not-recorded") {
        station(`${res.problem.option} is a real option, but it would change the result, and this station holds one recording: of the standard command. Leave it out here.`);
        return;
      }
      if (res.problem?.kind === "not-captured") {
        station("The command is right, but this build has no recorded run for it yet (run tools/manual-capture, or the scenario builder for the R stations).");
        return;
      }
      if (res.problem?.kind === "tool-error") {
        if (res.step) helperCtx({ command: argv.join(" "), unmet: [] });
        if (res.step?.startsWith("deseq."))
          station(
            `That is DESeq2's real error for this design with your class's tube split. One column of de/samples.csv can be worked out from the others, so DESeq2 cannot separate their effects. Look at the table (cat de/samples.csv). If both tubes of each cell line used the same kit, ${FORMULA[DEFAULT_DESIGN]} already accounts for the kit. If every resistant tube used one kit, no design can separate kit from condition.`,
          );
        else station("That is R's real error message for this script.");
        return;
      }
      if (res.step) helperCtx({ command: argv.join(" "), unmet: res.unmet });
      if (res.unmet.length) {
        setAttempt({ step: res.step!, unmet: res.unmet });
        const isScript = argv[0] === "Rscript";
        station(isScript ? "Not run: as filled in, this script would not do what the station needs:" : "Not run: as written, this command would not do what the station needs:");
        res.unmet.forEach((id) => term.write(`\r\n   \u001b[33m✗\u001b[0m ${reqText.get(id) ?? id}`));
        station(
          isScript
            ? `Fix the blank in the script (edit ${argv[1] ?? "the script"}), save, then run it again (↑ brings the command back).`
            : "Fix the command (↑ brings it back). The manual's example is the same kind of command: copy its shape and change the names.",
        );
        return;
      }
      if (!res.ok) return;
      // playback of the real run
      setAttempt(null);
      const stepText = spec?.steps.find((st) => st.id === res.step);
      if (res.step) {
        busy = true;
        skipAhead = fastNext || reducedRef.current;
        fastNext = false;
        const real = res.seconds ?? 0;
        const wait = replayMs(real) / Math.max(1, res.lines.length);
        for (const l of res.lines) {
          // a line that starts with a carriage return redraws the line above it (wget's progress bar)
          term.write(l.startsWith("\r") ? `\r\u001b[2K${l.slice(1)}` : `\r\n${l}`);
          if (!skipAhead) await new Promise((r) => setTimeout(r, wait));
        }
        busy = false;
        for (const gone of res.remove) t.vfs.remove(gone);
        for (const f of res.files) t.vfs.write(f.path, f.text ?? "(binary data)\n", { size: f.size, gz: f.gz, note: f.note });
        save();
        setFsTick((n) => n + 1);
        if (isKeeperStep(res.step) && stepText?.keeper) await keepersRepeat(res.step, stepText.keeper, argv.join(" "));
        const wasDone = toolConsole ? consoleDone(t.vfs, toolConsole) : false;
        const stepIsDone = !!toolConsole && stepsOf(toolConsole).some((st) => st.id === res.step && stepDone(t.vfs, st));
        if (stepIsDone && stepText?.done) term.write(`\r\n\u001b[1;32m◆ ${tr(stepText.done)}\u001b[0m`);
        if (res.note) term.write(`\r\n\u001b[2m◆ ${res.note}\u001b[0m`);
        if (res.step?.startsWith("deseq.") && res.variant) {
          // the last design that ran is the one carried forward to the volcano and the enrichment
          const key = res.variant as DesignKey;
          const g = useStore.getState().game;
          if (g) useStore.getState().dispatch({ type: "setChoice", playerId: g.humanId, key: "design", value: key });
          const sum = live.current.pack?.designs[key]?.summary;
          if (sum) tried.current.set(key, `${sum.n_sig.toLocaleString("en")} genes at padj < 0.05`);
          if (tried.current.size === 1) station("The lines above \"estimating size factors\" are R loading its packages. They are not errors.");
          if (tried.current.size > 1) {
            station("Designs you have run so far:");
            for (const [k, v] of tried.current) term.write(`\r\n     ${FORMULA[k].padEnd(27)} ${v}${k === key ? "   ← on your drive now" : ""}`);
          }
          station(`de/deseq2_results.csv now holds the result of ${FORMULA[key]}${sum ? `: ${sum.n_sig.toLocaleString("en")} genes at padj < 0.05` : ""}. A copy of this summary is kept in de/runs/${key}.txt. The last design you run is the one you carry forward.`);
        }
        const wasOptional = !!toolConsole && !!stepsOf(toolConsole).find((st) => st.id === res.step)?.optional;
        if (toolConsole && wasDone && !wasOptional && !looksDone()) {
          const left = lookTasks.filter((x) => !tasksDone.current.has(x.k)).length;
          station(left === 1 ? uiText("looks_left_one") : uiText("looks_left_many", { n: left }));
        }
        // No line is added after the tool's own output: the list on the right shows that the station's requirements are
        // met. (The Conduit segment lights up later, when the station's questions are answered.)
        if (toolConsole && wasDone && !wasOptional && looksDone()) {
          setSuccess(true);
          onDone();
        }
      } else print(res.lines);
    };

    /** Tasks with a pattern (look into a file, count lines) are ticked off when a matching command runs without error. */
    const lookTasks = (spec?.tasks ?? []).map((x, k) => ({ k, re: typeof x === "object" && "match" in x ? new RegExp(x.match) : null })).filter((x) => x.re !== null);
    const looksDone = () => lookTasks.every((x) => tasksDone.current.has(x.k));
    const noteTask = (cmd: string) => {
      const c = cmd.replace(/\s+/g, " ").trim();
      const before = tasksDone.current.size;
      for (const x of lookTasks) if (x.re!.test(c)) tasksDone.current.add(x.k);
      if (tasksDone.current.size === before) return;
      setTaskTick((n) => n + 1);
      if (!looksDone()) return;
      const toolConsole = isToolConsole(consoleId) ? consoleId : null;
      if (toolConsole ? consoleDone(t.vfs, toolConsole) : consoleId === "launch") {
        station(toolConsole ? "Every requirement of this station is met." : "You know what the reads look like. Take the data drive to the QC Observatory.");
        setSuccess(true);
        onDone();
      }
    };

    const execute = async (cmd: string) => {
      if (cmd.trim()) {
        t.history.push(cmd);
        histIdx = t.history.length;
      }
      const res = runShell(t.vfs, cmd, samtoolsCtx);
      print(res.out);
      print(res.err.map((e) => `\u001b[31m${e}\u001b[0m`));
      for (const eff of res.effects) {
        if (eff.type === "clear") term.clear();
        if (eff.type === "history") print(t.history.map((h, i) => `  ${i + 1}  ${h}`));
        if (eff.type === "edit") {
          const text = t.vfs.exists(eff.path) ? t.vfs.readFile(eff.path).content : "";
          setEditing({ path: eff.path, text });
        }
        if (eff.type === "nextflow") {
          if (consoleId === "autode") await runNextflowDe(eff.argv);
          else if (eff.argv.includes(DE_PIPELINE.name)) station(`${DE_PIPELINE.name} is launched from the Flow Engine console (second pipeline) in the Launch Bay, after you have done its steps by hand.`);
          else await runNextflow(eff.argv);
        }
        if (eff.type === "tool") await runTool(eff.argv);
        if (eff.type === "manual") {
          const id = MANUAL_OF[eff.tool] ?? eff.tool.toLowerCase();
          if (MANUALS.has(id)) showManual(id);
          else term.write(`\r\nNo manual entry for ${eff.tool}`);
        }
        if (eff.type === "open") {
          let name = eff.path.split("/").pop() ?? "";
          // ADR-0021, How 8: a keeper's FastQC report of a full file (full/qc/) is the full run's report of that library,
          // the one the QC Observatory shows (its pipeline name has "_raw"); the keepers' reports of their trimmed reads
          // are not in the game
          const keeperRaw = /\/full\/qc\/(.+)_([12])_fastqc\.html$/.exec(t.vfs.normalize(eff.path));
          if (keeperRaw) name = `${keeperRaw[1]}_raw_${keeperRaw[2]}_fastqc.html`;
          const keeperReport = /\/full\//.test(t.vfs.normalize(eff.path)) && !keeperRaw && name.endsWith("_fastqc.html");
          if (keeperReport) station(uiText("keeper_report"));
          else if (knownReport(name)) {
            term.write(`\r\n\u001b[2m(opening ${name} in the report viewer)\u001b[0m`);
            setViewing(name);
          } else if (name === "volcano.png") {
            term.write("\r\n\u001b[2m(opening the plot: drawn by the game from the same numbers, so you can point at genes)\u001b[0m");
            setPlot(true);
          } else term.write(`\r\n\u001b[33mopen: this simulation can show FastQC HTML reports (qc/ after you ran FastQC, full/qc/ after Phred ran it on the full files, results/fastqc/raw/ after the pipeline ran) and de/volcano.png.\u001b[0m`);
        }
      }
      if (!res.err.length) noteTask(cmd);
      save();
      setFsTick((n) => n + 1);
      prompt();
    };

    const complete = () => {
      const parts = line.slice(0, cursor).split(/\s+/);
      const word = parts[parts.length - 1] ?? "";
      const candidates: string[] = [];
      if (parts.length <= 1) {
        const here = isToolConsole(consoleId) ? TOOLS_OF[consoleId] : [];
        candidates.push(...COMMANDS.filter((c) => c.startsWith(word) && (!TOOL_NAMES.includes(c) || here.includes(c))));
      }
      else {
        const slash = word.lastIndexOf("/");
        const dir = slash >= 0 ? word.slice(0, slash + 1) : "";
        const base = slash >= 0 ? word.slice(slash + 1) : word;
        try {
          for (const [name, node] of t.vfs.list(dir || ".")) if (name.startsWith(base)) candidates.push(dir + name + (node.kind === "dir" ? "/" : ""));
        } catch {
          /* no such dir */
        }
      }
      if (candidates.length === 0) return;
      // like bash: complete as far as the candidates agree; a single match also gets its trailing space
      const shared = commonPrefix(candidates);
      const add = shared.slice(word.length) + (candidates.length === 1 && !shared.endsWith("/") ? " " : "");
      if (add) {
        ({ line, cursor } = insertText({ line, cursor, kill }, add));
        redraw();
      } else if (candidates.length > 1) {
        // nothing more can be added: show the choices under the line, then the line again
        const lay = cursorLayout(promptLen(), line.length, line.length, term.cols);
        const down = lay.endRow - cursorRow;
        term.write((down > 0 ? `\u001b[${down}B` : "") + `\r\n${candidates.map((c) => c.split("/").filter(Boolean).pop() + (c.endsWith("/") ? "/" : "")).join("  ")}`);
        prompt();
        redraw();
      }
    };

    const handleInput = (data: string) => {
      if (busy) {
        skipAhead = true;
        return;
      }
      if (data === "\r") {
        const cmd = line;
        // leave the cursor after the whole command (it may be in the middle of a wrapped line)
        const lay = cursorLayout(promptLen(), line.length, line.length, term.cols);
        const down = lay.endRow - cursorRow;
        if (down > 0) term.write(`\u001b[${down}B`);
        line = "";
        cursor = 0;
        cursorRow = 0;
        void execute(cmd);
        return;
      }
      if (data === "\u0003") {
        term.write("^C");
        line = "";
        cursor = 0;
        prompt();
        return;
      }
      if (data === "\u000c") {
        term.clear();
        cursorRow = 0;
        redraw();
        return;
      }
      if (data === "\t") return complete();
      if (data === "\u001b[A" || data === "\u001b[B" || data === "\u0010" || data === "\u000e") {
        // ↑ / ↓ (also Ctrl-P / Ctrl-N): earlier and later commands
        const back = data === "\u001b[A" || data === "\u0010";
        histIdx = Math.max(0, Math.min(t.history.length, histIdx + (back ? -1 : 1)));
        line = t.history[histIdx] ?? "";
        cursor = line.length;
        redraw();
        return;
      }
      // line editing as in bash: Ctrl-A/E, Ctrl-U/K/W/Y, Alt-Backspace, Alt-D, Ctrl/Alt + arrows, Home/End, Delete
      const edited = applyKey({ line, cursor, kill }, data);
      if (edited) {
        ({ line, cursor, kill } = edited);
        redraw();
        return;
      }
      if (data.startsWith("\u001b")) return;
      // never let invisible control characters into the line (they would hide inside the command name)
      const clean = data.replace(/[\r\n]+/g, " ").replace(INVISIBLE, "");
      if (!clean) return;
      ({ line, cursor } = insertText({ line, cursor, kill }, clean));
      redraw();
    };

    let repainting = false;
    const queuedKeys: string[] = [];
    const sub = term.onData((data) => {
      if (repainting) queuedKeys.push(data);
      else handleInput(data);
    });
    const fitToHost = () => {
      if (repainting || termRef.current !== term) return;
      const size = fit.proposeDimensions();
      if (!size || (size.cols === term.cols && size.rows === term.rows)) return;
      if (!line || busy || size.cols === term.cols) {
        fit.fit();
        return;
      }
      // xterm reflows past output but can clip the cursor line. Clear the draft at the old width,
      // then render the same text and caret at the new width. Queue keystrokes until the clear is parsed.
      repainting = true;
      term.write(eraseDraft(), () => {
        if (termRef.current !== term) return;
        fit.fit();
        cursorRow = 0;
        redraw();
        repainting = false;
        queuedKeys.splice(0).forEach(handleInput);
      });
    };
    const ro = new ResizeObserver(fitToHost);
    ro.observe(host.current);
    const initialFocus = setTimeout(() => {
      fitToHost();
      term.focus();
    }, 30);

    if (TEST_API) {
      // Test hook: replays run instantly (the keepers' too) unless { realtime: true } is passed.
      (window as unknown as { __TTT_TERM__?: (s: string, o?: { realtime?: boolean }) => Promise<void> }).__TTT_TERM__ = async (s, o) => {
        line = "";
        cursor = 0;
        fastNext = fastKeepers = !o?.realtime;
        term.write(s);
        await execute(s);
      };
      // Test hook: the whole scrollback as text, one line per written line (wrapped rows joined). The keepers' runs
      // push the trainee's own output off the visible rows (.xterm-rows), so tests read it here.
      (window as unknown as { __TTT_TERM_TEXT__?: () => string }).__TTT_TERM_TEXT__ = () => {
        const b = term.buffer.active;
        const lines: string[] = [];
        for (let i = 0; i < b.length; i++) {
          const row = b.getLine(i);
          if (!row) continue;
          const text = row.translateToString(true);
          if (row.isWrapped && lines.length) lines[lines.length - 1] += text;
          else lines.push(text);
        }
        return lines.join("\n");
      };
    }

    return () => {
      sub.dispose();
      ro.disconnect();
      clearTimeout(initialFocus);
      termRef.current = null;
      term.dispose();
      useStore.getState().setUi({ helper: null });
      if (TEST_API) {
        delete (window as unknown as { __TTT_TERM__?: unknown }).__TTT_TERM__;
        delete (window as unknown as { __TTT_TERM_TEXT__?: unknown }).__TTT_TERM_TEXT__;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consoleId, onDone]);

  // R stations: once the class's count table has loaded, put the scripts and tables on the workstation.
  useEffect(() => {
    if (!needsPack || !pack) return;
    const t = terminal();
    prepareDeFiles(t.vfs, pack, manifest?.n_genes ?? 0, { console: consoleId as DeConsole, design });
    save();
    if (opened.current === null) {
      const templates = MANUAL_RUNS?.scripts ?? {};
      // ↺ gives a script back with its blanks; other files as they were when the console opened
      opened.current = Object.fromEntries(files.map((f) => [f, templates[baseName(f)] ?? (t.vfs.exists(f) ? t.vfs.readFile(f).content : "")]));
    }
    setFsTick((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsPack, pack, manifest, consoleId]);

  /** Put a file into the workstation and check it, as nf-core/rnaseq would. */
  const applyFile = (path: string, text: string, how: "editor" | "computer") => {
    const t = terminal();
    t.vfs.write(path, text.endsWith("\n") ? text : text + "\n");
    save();
    const term = termRef.current;
    const name = path.split("/").pop();
    if (term) term.write(how === "editor" ? `\r\n\u001b[2m(saved ${name})\u001b[0m` : `\r\n\u001b[1;36m◆ Loaded ${name} from your computer (it stays in this browser).\u001b[0m`);
    const base = baseName(path);
    const template = MANUAL_RUNS?.scripts?.[base];
    if (template && term) {
      const b = scriptBlanks(template, text);
      if (b.ok) term.write(`\r\n\u001b[32m◆ ${base}: every blank is filled in. Run it: Rscript ${path}\u001b[0m`);
      else if (b.reason === "blanks") term.write(`\r\n\u001b[33m◆ ${base}: ${b.left} blank${b.left === 1 ? "" : "s"} (____) left.\u001b[0m`);
      else term.write(`\r\n\u001b[33m◆ ${base}: line ${b.line} is no longer as it was. Only the ____ blanks may change ("Put back the file" in the file box restores the script).\u001b[0m`);
    } else if (base === DE_PIPELINE.contrasts && term) {
      const c = checkContrasts(text);
      if (c.problems.length) {
        term.write("\r\n\u001b[33m◆ contrasts.csv is not usable yet:\u001b[0m");
        c.problems.forEach((x) => term.write(`\r\n   \u001b[33m✗\u001b[0m ${x}`));
      } else term.write(`\r\n\u001b[32m◆ contrasts.csv describes the model ${FORMULA[c.design!]}, ${CONTRAST.target} against ${CONTRAST.reference}.\u001b[0m`);
    } else if (base === DE_PIPELINE.params && term) {
      const { params, errors } = parseParamsYaml(text);
      const blanks = Object.entries(params).filter(([, v]) => typeof v === "string" && /^_+$/.test(v)).map(([k]) => k);
      errors.forEach((e) => term.write(`\r\n\u001b[31m${e.replace("params.yaml", base)}\u001b[0m`));
      if (blanks.length) term.write(`\r\n\u001b[33m◆ Still blank (____): ${blanks.join(", ")}.\u001b[0m`);
      else if (!errors.length) term.write(`\r\n\u001b[32m◆ ${base} has no blanks left. Launch: ${DE_USAGE}\u001b[0m`);
    } else if (base === "samplesheet.csv") {
      const errs = validateSamplesheet("samplesheet.csv", text, (p) => t.vfs.exists(p));
      const header = text.split("\n")[0] ?? "";
      const semicolons = header.includes(";") && !header.includes(",");
      if (semicolons) {
        errs.splice(1); // keep nf-schema's first line: every row error comes from the semicolons
        errs.push("\t-> ◆ This file uses semicolons (;). Spreadsheet programs set to Spanish or Catalan save CSV that way, but nf-core/rnaseq needs commas.");
      }
      const names = new Set(parseCsv(text).rows.map((r) => r.sample ?? ""));
      const sampleProblems = errs.length ? [] : samplesheetSampleProblems(names);
      if (term) {
        if (sampleProblems.length) {
          // the file is valid for nf-core/rnaseq: the rule that follows is the station's own (ADR-0010)
          term.write(`\r\n\u001b[33m◆ ${SAMPLE_CHECK_HEADER}\u001b[0m`);
          sampleProblems.forEach((e) => term.write(`\r\n${e.replace(/\t/g, "    ")}`));
          term.write(`\r\n\u001b[2m◆ ${SAMPLE_CHECK_NOTE}\u001b[0m`);
        } else if (errs.length) {
          term.write(`\r\n\u001b[33m◆ The samplesheet check (same rules as nf-core/rnaseq) found problems:\u001b[0m`);
          errs.forEach((e) => term.write(`\r\n${e.replace(/\t/g, "    ")}`));
          if (errs.some((e) => e.includes("Entry "))) term.write("\r\n\u001b[2m◆ Entry 1 = the first sample row (line 2 of the file, under the header).\u001b[0m");
        } else term.write(`\r\n\u001b[32m◆ Samplesheet valid: ${SAMPLES.length} samples, paired-end, strandedness set.\u001b[0m`);
      }
    } else if (base === "params.yaml" && how === "computer" && term) {
      const { params, errors } = parseParamsYaml(text);
      const blanks = Object.entries(params).filter(([, v]) => typeof v === "string" && /^_+$/.test(v)).map(([k]) => k);
      for (const k of blanks) delete params[k];
      const v = validateParams(params, new Set(), (p) => t.vfs.exists(p));
      const all = [...errors, ...v.errors];
      if (blanks.length) term.write(`\r\n\u001b[33m◆ Still blank (____): ${blanks.join(", ")}.\u001b[0m`);
      if (all.length) {
        term.write("\r\n\u001b[33m◆ Checked against the nf-core/rnaseq 3.27.0 parameter schema — Nextflow would stop with:\u001b[0m");
        all.forEach((e) => term.write(`\r\n\u001b[31m${e}\u001b[0m`));
      } else if (!blanks.length) term.write("\r\n\u001b[32m◆ params.yaml passes the schema check. Run nextflow to use it.\u001b[0m");
      if (v.warnings.length) {
        term.write("\r\nWARN: The following invalid input values have been detected:");
        v.warnings.forEach((w) => term.write(`\r\n${w}`));
      }
    }
    if (term) term.write(`\r\n${PROMPT_COLOR}${t.vfs.prettyCwd()}\u001b[0m$ `);
    setTimeout(() => termRef.current?.focus(), 30);
  };

  const saveEdit = () => {
    if (!editing) return;
    applyFile(editing.path, editing.text, "editor");
    setEditing(null);
  };

  const [fileMsg, setFileMsg] = useState<string | null>(null);

  const downloadFile = () => {
    const t = terminal();
    const text = t.vfs.exists(target) ? t.vfs.readFile(target).content : "";
    const url = URL.createObjectURL(new Blob([text], { type: target.endsWith(".csv") ? "text/csv" : target.endsWith(".R") ? "text/plain" : "text/yaml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = baseName(target);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFileMsg(`Saved ${baseName(target)} to your Downloads. Open it in a text editor, change it, save, then load it here.`);
  };

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD) {
      setFileMsg(`${file.name} is too big for a ${target} (${Math.round(file.size / 1000)} kB).`);
      return;
    }
    const text = normaliseText(await file.text());
    if (text === null) {
      setFileMsg(`${file.name} is not a plain-text file. Save it as plain text (${target.endsWith(".csv") ? "CSV, comma-separated" : target.endsWith(".R") ? "an R script" : "YAML"}) and try again.`);
      return;
    }
    const first = text.split("\n").find((l) => l.trim() && !l.trim().startsWith("#")) ?? "";
    const looksCsv = first.includes(",") && !first.includes(":");
    const looksYaml = /^\s*[A-Za-z_][\w-]*\s*:/.test(first) && !first.includes(",");
    if (target.endsWith(".R") && (looksYaml || /^[\w.]+(,[\w.]*)+$/.test(first.trim()))) {
      setFileMsg(`${file.name} does not look like an R script. Nothing was changed.`);
      return;
    }
    if ((target.endsWith(".yaml") && looksCsv) || (target.endsWith(".csv") && looksYaml)) {
      setFileMsg(`${file.name} looks like ${looksCsv ? "a samplesheet (comma-separated)" : "a YAML params file"}, not ${target}. Nothing was changed.`);
      return;
    }
    setFileMsg(file.name === baseName(target) ? `Loaded ${file.name}.` : `Loaded ${file.name} as ${baseName(target)}.`);
    applyFile(target, text, "computer");
  };

  const restoreFile = () => {
    if (opened.current === null || opened.current[target] === undefined) return;
    const t = terminal();
    t.vfs.write(target, opened.current[target]);
    save();
    setFileMsg(MANUAL_RUNS?.scripts?.[baseName(target)] ? `${baseName(target)} is back to the original script, with its blanks.` : `${baseName(target)} is back to how it was when you opened this console.`);
    setFsTick((n) => n + 1);
  };

  const g = spec;
  const vfs = terminal().vfs;
  const toolSteps = isToolConsole(consoleId) ? stepsOf(consoleId) : [];
  const nextStep = toolSteps.find((st) => !st.optional && !stepDone(vfs, st));
  const isOptional = (id: string) => !!toolSteps.find((x) => x.id === id)?.optional;
  const mainSteps = (g?.steps ?? []).filter((st) => !isOptional(st.id));
  const extraSteps = (g?.steps ?? []).filter((st) => isOptional(st.id));
  // hints belong to the command the player is working on; a new command starts a new ladder
  const stepText = g?.steps.find((st) => st.id === (extra ?? nextStep?.id));
  const firstTool = isToolConsole(consoleId) ? TOOLS_OF[consoleId].find((x) => x !== "wget" && x !== "gunzip") : undefined;
  const ladder = stepText?.hints.length ? stepText.hints : (g?.hints ?? []);
  const ladderKey = stepText?.id ?? "console";
  useEffect(() => setHints(0), [ladderKey]);
  return (
    <div style={{ position: "relative" }}>
      <div
        className={`term-wrap${manual?.shown ? " with-manual" : ""}`}
        onDragOver={(e) => {
          if (files.length && e.dataTransfer.types.includes("Files")) e.preventDefault();
        }}
        onDrop={(e) => {
          if (!files.length || !e.dataTransfer.files.length) return;
          e.preventDefault();
          void loadFile(e.dataTransfer.files[0]);
        }}
      >
        {/* The sidebar comes before xterm in the focus order so Esc then Tab can reach Help. */}
        <div className="term-sidebar">
          {manual && (
            <div className="term-side-switch" role="group" aria-label={uiText("terminal_sidebar")}>
              <button className={`btn${manual.shown ? "" : " primary"}`} aria-pressed={!manual.shown}
                onClick={() => setManual({ ...manual, shown: false })} data-testid="terminal-show-task">
                {uiText("terminal_task_tab")}
              </button>
              <button className={`btn${manual.shown ? " primary" : ""}`} aria-pressed={manual.shown}
                onClick={() => setManual({ ...manual, shown: true })} data-testid="terminal-show-manual">
                {uiText("terminal_manual_tab")}
              </button>
              {manual.shown && (
                <a href={`?manual=${encodeURIComponent(manual.id)}`} target="_blank" rel="noopener noreferrer" data-testid="manual-new-tab">
                  {uiText("manual_new_tab")}
                </a>
              )}
            </div>
          )}
          <div className="term-side" hidden={manual?.shown}>
          {g && g.steps.length > 0 && (
            <div className={`task ${success ? "done" : ""}`} data-testid="terminal-task">
              <strong>
                {success && <span className="mk-ok" aria-hidden />}
                {success ? "Station requirements met" : "What this station needs"}
              </strong>
              <ol className="req-steps">
                {mainSteps.map((st) => {
                  const code = toolSteps.find((x) => x.id === st.id);
                  const done = !!code && stepDone(vfs, code);
                  const current = !done && nextStep?.id === st.id;
                  return (
                    <li key={st.id} className={done ? "done" : current ? "current" : "later"} data-testid={`req-step-${st.id}`}>
                      <div className="goal">
                        {done && <span className="mk-ok" aria-hidden />}
                        {tr(st.goal)}
                      </div>
                      {(current || (attempt?.step === st.id && !done)) && (
                        <ul className="reqs">
                          {st.requirements.map((r) => {
                            const failed = attempt?.step === st.id && attempt.unmet.includes(r.id);
                            const met = attempt?.step === st.id && !failed;
                            return (
                              <li key={r.id} className={failed ? "bad" : met ? "ok" : ""} data-testid={`req-${r.id}`}>
                                <span className={failed ? "mk-bad" : met ? "mk-ok" : "mk-dot"} aria-hidden />
                                {tr(r.text)}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          {extraSteps.length > 0 && (
            <div className="task extra-box" data-testid="extra-steps">
              <strong>Going deeper (not needed in class)</strong>
              {extraSteps.map((st) => {
                const code = toolSteps.find((x) => x.id === st.id);
                const done = !!code && stepDone(vfs, code);
                const open = extra === st.id || (attempt?.step === st.id && !done);
                return (
                  <div key={st.id} className={`extra-step ${done ? "done" : ""}`} data-testid={`req-step-${st.id}`}>
                    <div className="goal">
                      {done && <span className="mk-ok" aria-hidden />}
                      {tr(st.goal)}{" "}
                      {!done && (
                        <button className="linklike" onClick={() => setExtra(extra === st.id ? null : st.id)} data-testid={`extra-toggle-${st.id}`}>
                          {open ? "hide" : "show what it needs"}
                        </button>
                      )}
                    </div>
                    {open && (
                      <ul className="reqs">
                        {st.requirements.map((r) => {
                          const failed = attempt?.step === st.id && attempt.unmet.includes(r.id);
                          const met = attempt?.step === st.id && !failed;
                          return (
                            <li key={r.id} className={failed ? "bad" : met ? "ok" : ""} data-testid={`req-${r.id}`}>
                              <span className={failed ? "mk-bad" : met ? "mk-ok" : "mk-dot"} aria-hidden />
                              {tr(r.text)}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {g &&
            [true, false].map((ticked) => {
              // tasks the station ticks off (look into a file, count lines), then plain suggestions
              const list = g.tasks.map((x, k) => ({ k, text: tr(typeof x === "object" && "match" in x ? x.text : x), look: typeof x === "object" && "match" in x })).filter((x) => x.look === ticked);
              if (list.length === 0) return null;
              // a console without command steps has one list that is the task itself (the Flow Engine: plain suggestions; the Launch Bay: things to look at)
              const main = !g.steps.length && (ticked || !g.tasks.some((x) => typeof x === "object" && "match" in x));
              const title = main ? (success ? "Done" : "Your task") : ticked ? "Also do" : "Also try";
              return (
                <div key={String(ticked)} className={`task ${(main || ticked) && success ? "done" : ""}`} data-testid={main ? "terminal-task" : ticked ? "terminal-looks" : "terminal-tasks"}>
                  <strong>
                    {main && success && <span className="mk-ok" aria-hidden />}
                    {title}
                  </strong>
                  <ol style={{ paddingLeft: 18, margin: "6px 0 0" }}>
                    {list.map((x) => (
                      <li key={x.k} className="mono" style={{ fontSize: 12, marginBottom: 4, opacity: tasksDone.current.has(x.k) ? 0.6 : 1 }} data-testid={`task-${x.k}`}>
                        {tasksDone.current.has(x.k) && <span className="mk-ok" aria-hidden />}
                        {x.text}
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          {g && g.links.length > 0 && (
            <div className="task help-box" data-testid="links-box">
              <strong>On the real web</strong>
              <div className="file-row">
                {g.links.map((l) => (
                  <a key={l.url} className="btn" href={l.url} target="_blank" rel="noopener noreferrer" data-testid="console-link">
                    {tr(l.label)}
                  </a>
                ))}
              </div>
              <div className="file-note">Opens in a new browser tab. Copy a link there (right-click → Copy link address), then paste it here after wget (Ctrl+V; on a Mac ⌘V).</div>
            </div>
          )}
          {g && (g.manuals.length > 0 || g.guide || g.deeper.length > 0) && (
            <div className="task help-box" data-testid="help-box">
              <strong>Help</strong>
              <div className="file-row">
                {g.manuals.map((m) => (
                  <button key={m} className="btn" onClick={() => { showManual(m); termRef.current?.focus(); }} data-testid={`manual-${m}`}>
                    {MANUALS.get(m)?.name ?? m} manual
                  </button>
                ))}
                {g.guide && (
                  <button className="btn" onClick={() => setGuideOpen(true)} data-testid="guide-open">
                    Illustrated guide
                  </button>
                )}
                {g.deeper.map((id) => (
                  <button key={id} className="btn" onClick={() => setDeeper(id)} data-testid={`deeper-${id}`}>
                    <span className="lib-kind deeper">Deeper</span>
                    {tr(GUIDES.get(id)?.title)}
                  </button>
                ))}
              </div>
              <div className="file-note">
                The manual says how to run the tool; the guide explains what it does.{firstTool && firstTool !== "Rscript" ? ` In the terminal: man ${firstTool}` : ""}
                {g.deeper.length > 0 ? " \"Deeper\" = more detail, for after class." : ""}
              </div>
            </div>
          )}
          {files.length > 0 && (
            <div className="task file-box" data-testid="file-box">
              <strong>{target.endsWith(".R") ? "Fill in the script" : "Edit on your computer"}</strong>
              {target.endsWith(".R") && (
                <div className="file-row">
                  <button
                    className="btn primary"
                    onClick={() => {
                      const t = terminal();
                      setEditing({ path: target, text: t.vfs.exists(target) ? t.vfs.readFile(target).content : "" });
                    }}
                    data-testid="file-edit-here"
                  >
                    Open {baseName(target)} in the editor
                  </button>
                </div>
              )}
              {target.endsWith(".R") && <div className="file-note">Then run it in the terminal: Rscript {target}. Or work on your own computer:</div>}
              {files.length > 1 && (
                <div className="file-tabs" role="tablist">
                  {files.map((f) => (
                    <button key={f} role="tab" aria-selected={f === target} className={`btn ${f === target ? "primary" : ""}`} onClick={() => { setTarget(f); setFileMsg(null); }} data-testid={`file-tab-${baseName(f)}`}>
                      {baseName(f)}
                    </button>
                  ))}
                </div>
              )}
              <ol className="file-steps">
                <li>
                  Download <span className="mono">{baseName(target)}</span>.
                </li>
                <li>
                  Open it in a plain text editor — don't double-click it (that may open Excel). Windows: right-click → Open with → Notepad (Bloc de
                  notas / Bloc de notes). Mac: right-click → Open With → TextEdit. Change it and save.
                </li>
                <li>Load it back here — or drop it on the terminal.</li>
              </ol>
              {target.endsWith("samplesheet.csv") && (
                <div className="file-note" data-testid="file-tip">
                  Keep commas between columns.
                </div>
              )}
              {target.endsWith(".R") && (
                <div className="file-note" data-testid="file-tip">
                  Replace each ____ and change nothing else. Quickest way: the built-in editor below (in the terminal: edit {target}).
                </div>
              )}
              <div className="file-row">
                <button className="btn" onClick={downloadFile} data-testid="file-download">
                  Download
                </button>
                <label className="btn primary" data-testid="file-load">
                  Load edited file
                  <input
                    type="file"
                    accept=".csv,.yaml,.yml,.txt,.R,.r,text/plain,text/csv"
                    onChange={(e) => {
                      void loadFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                    data-testid="file-upload"
                    hidden
                  />
                </label>
              </div>
              {fileMsg && (
                <div className="file-msg" aria-live="polite" data-testid="file-msg">
                  {fileMsg}
                </div>
              )}
              <div className="file-note">
                The file is read by this browser only; nothing is sent anywhere. No text editor?{" "}
                <button
                  className="linklike"
                  onClick={() => {
                    const t = terminal();
                    setEditing({ path: target, text: t.vfs.exists(target) ? t.vfs.readFile(target).content : "" });
                  }}
                  data-testid="file-editor"
                >
                  Use the built-in editor
                </button>
                .
                <div style={{ marginTop: 4 }}>
                  <button className="linklike" onClick={restoreFile} data-testid="file-restore">
                    Put back the file as it was when you opened this console
                  </button>
                </div>
              </div>
            </div>
          )}
          {ladder.length > 0 && (
            <div className="task" data-testid="terminal-hints" key={ladderKey}>
              {ladder.slice(0, hints).map((h) => (
                <div key={tr(h)} style={{ fontSize: 14, marginBottom: 6 }}>
                  <strong>Hint:</strong> {tr(h)}
                </div>
              ))}
              {hints < ladder.length && (
                <button className="btn" onClick={() => setHints(hints + 1)} data-testid="terminal-hint">
                  {hints === 0 ? "Need a hint?" : "Another hint"}
                </button>
              )}
            </div>
          )}
          <div className="task" style={{ fontSize: 12 }}>
            <strong>Keys</strong>: ↑/↓ history · Tab completes names · Esc leaves the terminal (for the Next and Close buttons) · Ctrl-V pastes · Ctrl-A / Ctrl-E start / end of line · Ctrl-← / Ctrl-→ jump a word ·
            Alt-Backspace deletes a word · Ctrl-U deletes to the start · Ctrl-K to the end · Ctrl-C cancels
          </div>
          </div>
          {manual && (
            <section className="manual-dock" aria-label={uiText("terminal_manual_tab")} data-testid="manual-viewer" hidden={!manual.shown}>
              <ManualView key={manual.id} id={manual.id} mode="dock" />
            </section>
          )}
        </div>
        {/* The fit addon measures the parent CSS box; the frame belongs outside that box. */}
        <div className="term" data-testid="terminal">
          <div className="term-host" ref={host} />
        </div>
      </div>
      {guideOpen && g?.guide && (
        <div className="editor" role="dialog" aria-label="Illustrated guide" data-testid="guide-viewer">
          <div className="box doc-box wide">
            <GuideView id={g.guide} onClose={() => { setGuideOpen(false); setTimeout(() => termRef.current?.focus(), 30); }} />
          </div>
        </div>
      )}
      {deeper && GUIDES.has(deeper) && (
        <div className="editor" role="dialog" aria-label="Going deeper" data-testid="deeper-viewer">
          <div className="box doc-box wide">
            <GuideView id={deeper} onClose={() => { setDeeper(null); setTimeout(() => termRef.current?.focus(), 30); }} />
          </div>
        </div>
      )}
      {plot && pack && genes && (
        <div className="editor" role="dialog" aria-label="Volcano plot" data-testid="plot-viewer">
          <div className="box" style={{ width: "min(900px, 96vw)", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <strong className="mono" style={{ flex: 1 }}>
                de/volcano.png — {FORMULA[design ?? DEFAULT_DESIGN]}
              </strong>
              <button className="btn" onClick={() => { setPlot(false); setTimeout(() => termRef.current?.focus(), 30); }} data-testid="plot-close" autoFocus>
                Close
              </button>
            </div>
            <VolcanoPlot pack={pack} design={design ?? DEFAULT_DESIGN} genes={genes} />
            <div className="file-note">Drawn by the game from the numbers in de/deseq2_results.csv (real DESeq2), so that you can hover over genes. ggplot2 wrote a still image.</div>
          </div>
        </div>
      )}
      {viewing && (
        <div className="editor" role="dialog" aria-label={`Report ${viewing}`} data-testid="report-viewer">
          <div className="box" style={{ width: "min(1100px, 96vw)", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <strong className="mono" style={{ flex: 1 }}>
                {viewing}
              </strong>
              <button className="btn" onClick={() => setViewing(null)} data-testid="report-close" autoFocus>
                Close
              </button>
            </div>
            <FastqcReport file={viewing} />
          </div>
        </div>
      )}
      {editing && (
        <div className="editor" role="dialog" aria-label={`Editing ${editing.path}`}>
          <div className="box">
            <header style={{ padding: "10px 14px", borderBottom: "1px solid var(--line)" }}>
              <strong className="mono">{editing.path.split("/").pop()}</strong> <span style={{ color: "var(--muted)", fontSize: 13 }}>— edit, then Save (Ctrl+S)</span>
            </header>
            <textarea
              autoFocus
              spellCheck={false}
              value={editing.text}
              onChange={(e) => setEditing({ ...editing, text: e.target.value })}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                  e.preventDefault();
                  saveEdit();
                }
                if (e.key === "Escape") setEditing(null);
              }}
              data-testid="editor-text"
            />
            <footer style={{ display: "flex", gap: 8, justifyContent: "flex-end", padding: 10 }}>
              <button className="btn" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn primary" onClick={saveEdit} data-testid="editor-save">
                Save
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
