---
name: terminal-simulation
description: Build, extend, or debug the game's simulated Linux terminal and nf-core/rnaseq replay — xterm.js line editor, virtual filesystem, command registry (ls, cd, zcat, head, wc, nano-style editor, nextflow), schema validation of `nextflow run` parameters, Conduit station requirements, realistic classic/ANSI log replay with cached vs submitted tasks, and result files appearing in the filesystem. Use for any terminal or pipeline-simulation code or terminal-task content.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Terminal simulation

Decision records: ADR-0004, ADR-0007, ADR-0009 and ADR-0010. Ground truth:
skill `nfcore-rnaseq-reference`. The browser validates nf-core/rnaseq
launches against the pinned schema and replays output from offline harvest
runs on the game's simulated reads, one run per kit. The browser simulates
Nextflow execution.

## Architecture (client, `packages/client/src/terminal/`; pure logic in `shared`)

| Part | Responsibility |
|---|---|
| `xterm` view | `@xterm/xterm` 6 + fit/web-links/unicode11 addons; `screenReaderMode` on request |
| Line editor (own, ~300 lines) | prompt, cursor keys, history, Tab completion against the VFS, Ctrl-C, paste |
| VFS (pure) | per-act seeded tree: `samplesheet.csv`, snippets of the simulated libraries, `params.yaml`, `genome/`, later `results/` |
| Command registry (pure) | `ls cd pwd cat head tail zcat wc grep less clear history help` + `edit <file>` (DOM editor overlay) + `nextflow` |
| `nextflow run` validator (pure) | parse argv + YAML params file; validate against the **vendored 3.27.0 `nextflow_schema.json`** (JSON Schema 2020-12 via Ajv); emit nf-schema-style errors; reproduce the real CLI-boolean error; apply cross-param rules from the reference |
| Station requirements (pure) | each by-hand console checks the typed command against its station's plain-language requirements (`tools.ts`, ADR-0007). The per-chamber allow-list of the retired Checkpoint Protocol is still in `chambers.ts`, but no content uses it |
| Run planner (pure) | from (previous params, new params) decide which processes are *cached*, *submitted*, or *skipped*, following F-NF-001 (changed inputs propagate; MultiQC always re-runs) |
| Log renderer | classic lines or ANSI redraw block played back from the harvest run's logs (raw ANSI streams replay directly in xterm.js); seeded realistic hashes `[ab/12cd34]`; GM-adjustable speed + "skip" |
| Results writer | adds the stage's *real* harvested output files to the VFS (`results_tree.txt` structure); opens viewers, including the real MultiQC report |

Use the test-profile captures and `format-exemplars/` in
`app/tools/nfcore-capture/captured/` as format references. The practice
files for by-hand work start with the first 200,000 read pairs of
`HM27_sensitive_rep1` (tube 1, Kit A).

## Realism rules

- Process names, parameter names, file names, error texts: copy from the
  reference/fixtures; never invent. If a needed string doesn't exist in a
  real capture, capture it (or mark the item `provenance: simulated`).
- ANSI mode: emit `\x1b[?2026h`, move up N lines (`\x1b[{N}A`), rewrite each
  line with `\r\x1b[2K`, then `\x1b[?2026l` (synchronised output) — the way
  Nextflow's `AnsiLogObserver` redraws.
- Cached tasks must appear exactly when real Nextflow would cache them (unit
  tests encode the experiment in `docs/research/nfcore-resume-experiment.md`).
- Errors teach: every validation error has a hint key (pedagogy) but the
  first line is the verbatim tool message.

## Tests

- Vitest: line editor with `@xterm/headless`; parser/validator against the
  vendored schema (valid, invalid enum, missing required, CLI boolean,
  cross-param rules); run planner reproduces A→B (25 cached) and C (downstream
  invalidation) on the test-profile process graph.
- Playwright: `window.__TTT_TERM__('nextflow run …')` (v0; target API
  `__TTT__.terminal.type` + `idle()`),
  assert the door opened and `results/` gained files; screenshot the terminal.

## Behaviour added 2026-11-09 (instructor requests)

- **Real-run pacing.** `playbackDelay(line)` in
  `packages/shared/src/terminal/pipeline.ts`:
  - header lines about 30 ms;
  - each finished process about 1 s;
  - STAR, Salmon and BAM QC about 3 s;
  - fully cached (`-resume`) and skipped processes under 0.2 s.

  Any key skips ahead. `window.__TTT_TERM__(cmd)` replays instantly unless
  `{ realtime: true }` is passed.
- **Line editor.**
  - Supports Ctrl-A/Ctrl-E, Home/End, Ctrl-U/Ctrl-K/Ctrl-W and Delete.
  - `INVISIBLE` (shell.ts) strips control and zero-width characters from
    every command line.
- **Real files.**
  - The terminal side panel offers ⬇ Download and ⬆ Load (or drag-and-drop)
    for `samplesheet.csv` (Launch Bay) and `params.yaml` (consoles).
  - Loaded text is normalised: BOM and CRLF are removed, non-text is
    rejected.
  - It is then validated: samplesheet rules (plus a semicolon hint) or the
    3.27.0 parameter schema.
  - `edit`/`nano` remain as a fallback.
- **`open <file>`** shows the real FastQC HTML reports
  (`results/fastqc/raw/*_fastqc.html`) in a sandboxed viewer, with a
  download link.

## Behaviour added 2026-11-11 (ADR-0007: every tool by hand first)

- **Tool consoles** (`fastqc`, `trimgalore`, `star`, `salmon`): the player
  types the real tool command. `packages/shared/src/terminal/tools.ts` parses
  it (real option names only), checks it against the console's requirements
  and, when all are met, returns the playback of the same command run for
  real (`packages/content/data/manual/manual_runs.json`, generated by
  `app/tools/manual-capture/capture_manual.py`). Never hand-write tool output.
- Requirement texts, "done" messages and hints live in `terminal.yaml`
  (`steps:`); a content test keeps their ids in step with the code, checks
  that the recorded commands meet the game's own requirements, and that the
  last hint of every step is the full command.
- A command that would fail for a real reason (missing folder, unknown or
  mis-cased option, missing input) shows the tool's own recorded error text
  (`manual_runs.json` → `errors`); the station then adds one ◆ line.
- New shell commands: `mkdir [-p]`, `man <tool>` (opens the brief manual).
  Tools are "installed" only at their own console.
- The `auto` console (Flow Engine) handles two files (`samplesheet.csv`,
  `params.yaml`); `params.yaml` starts with `____` blanks, and the launch is
  refused while blanks remain or `trimmer`/`aligner` are not written out.
- The staged consoles of the old Checkpoint Protocol (`qc`, `trim`, `align`
  chambers with `skip_*` and `-resume`) are still in `chambers.ts` and its
  tests but no content uses them.
