# Prototype v0 — overnight build plan & progress log

> Status: **DONE — v0 delivered** (2026-11-09; see `prototype-v0.md`). Started 2026-11-08. Request (instructor,
> 2026-11-08): "First prototype by tomorrow; playable in the browser (no
> installs on students' different OSs); a way to test it solo, or by
> simulating the students."

## Scope: one shallow golden path through all four acts

| Act | Rooms (v0) | Mechanics shown |
|---|---|---|
| I Bench Deck | Docking Bay → Briefing Room → Library Bench → PCR Station → Sequencing Core | NPC dialogue, allocation board (class design decision), bench procedure, Microscope: adapter ligation + PCR cycles, low-stakes decisions, FASTQ cartridge |
| II Flow Deck | Launch Bay → QC Observatory → Trimming Mill | Simulated terminal (xterm), VFS, `zcat \| head`, samplesheet, **dummy** `nextflow run` validated against the real 3.27.0 schema, Checkpoint Protocol (params.yaml + `-resume`), blast doors |
| III | Alignment Starfield → Control Room | STAR/Salmon dummy run, MultiQC-style summary, **real PCA** from scenario pack (cliffhanger) |
| IV Observatory | Oracle → Volcano → Council | Design-formula choice → **real DESeq2** results/error, volcano with positive controls, Haste Lab counterfactual, Master Launch Key |

Modes: **Solo** (you are a trainee; NPC Dr. Vega directs) · **Class rehearsal**
(you are the Director; 9 simulated trainees; GM console + projector view) ·
**Jump-to-room** (dev). Everything runs in the browser; no server.

## v0 deviations from the ADRs (deliberate, documented)

- Class mode is simulated in-browser (bots on the same reducer); the Durable
  Object server (ADR-0002) comes later behind the same `Authority` interface.
- Procedural art (no third-party assets yet).
- Pipeline playback uses real 3.27.0 process names/formats with simulated
  airway numbers until the harvest run exists (labelled `simulated`).
- Content strings are inline language maps (`{en: …}`) in YAML (ES/CA slots ready).

## Milestones

- [x] M0 Scaffold: pnpm workspace (shared, content, client), Vite + React + Phaser 4, Vitest, Playwright
- [x] M1 World: ASCII station map, movement, collisions, doors, interactables, camera, HUD
- [x] M2 Overlay: panel system, content sequences (info/mcq/decision), Reality Cards, notebook
- [x] M3 Act I: briefing + allocation board, bench, Microscope (ligation, PCR), sequencer
- [x] M4 Terminal: xterm, line editor, VFS, commands, schema validation, run planner, playback, doors
- [x] M5 Data: scenario packs (R, 70 allocations), PCA + volcano (ECharts), Oracle, Council
- [x] M6 Class rehearsal: bots, GM console, projector view, broadcast quiz, pause/summon/unlock
- [x] M7 Tests: Vitest (logic), Playwright smoke + screenshots reviewed
- [x] M8 Reviews: science-reviewer + pedagogy-reviewer on content; fixes (lore-keeper + playtester agents: next round)
- [x] M9 Docs: how to run, real vs simulated, known gaps, morning report

## Progress log

(Clock times are approximate.)

- 23:00 Plan written; npm versions resolved; cached Chromium found.
- 23:05 Shared core (reducer, allocation, terminal, nf-schema validator, run planner) — 23 unit tests green.
- 23:10 Real reads sampled from ENA (16 files); content YAML + facts cross-check — 29 tests green.
- 23:15 70 scenario packs built with real DESeq2 (4 min, 23 MB).
- 23:40 Client: Phaser world, overlay, terminal, microscope, charts, Oracle, Council, Director console, simulated trainees.
- 23:55 Playwright: 12 end-to-end flows green (Act I–IV, terminal stages, rehearsal gates); screenshots reviewed; fixed StrictMode double-mount bug, adapter labels, console overflow.
- Then: science + pedagogy reviewer agents ran on the content.
- Pedagogy review: *needs-fixes*. Applied: no answer reveal on wrong MCQ picks (✓/✗ marks, not colour only);
  length-balanced options with misconception-based third distractors; jargon defined (DE, RIN, dUTP, PCA, FDR);
  overloaded pages split; terminal tasks + hint ladders moved to `content/data/terminal.yaml`; samplesheet
  starts one row short (LO7); Phred-decode item (LO6); `trim_quality` q20/q30 decision (LO9); size-factor
  MCQ (LO14); effect-size vs significance MCQ (LO16); neutral PCA colouring; `alloc_reason` decision for the
  Session 4 debrief; duplicates item moved to the Control Room (LO8); card and quiz fixes.
- Science review: *approve-with-fixes*, 6 errors. Each re-checked against a primary source before
  fixing (Himes 2014 Methods; 20,000 real ENA reads; Trim Galore README + our captured 2.3.0 report;
  `deseq2_qc.r` 3.27.0): reads are 63 bp because the authors trimmed 12 bases (no hexamer flag in these
  files); Trim Galore 2.x no longer runs Cutadapt; Salmon counts are fractional; T overhang drawn on the
  wrong strand in the ligation scene; the pipeline's MultiQC PCA uses all genes; "surely false" →
  "probably false". Plus wording tweaks; facts ledger v0.2 (F-LIB-013, F-TRIM-004, F-QUANT-004, F-NF-005).
- Final: `pnpm verify` green (29 unit tests) after all fixes; Playwright flows re-run (see `prototype-v0.md` § Tests).

### 2026-11-09 — graphics update (instructor feedback)

The request: "I don't want everything looking like squares and rectangles";
the same for the characters; a real lab with benches and equipment in one
space; legs that move when walking; Pokémon-style dialogue crawl.

Done:
- Procedural 3/4 illustrated art: about 35 prop kinds, 14 wall decorations,
  5 floor and 3 wall styles, doors, decals and a starfield.
- Chibi characters with 8-frame walk cycles in 4 directions, plus blinking
  and turning to face the player. Polly, the Oracle, the Wardens and the
  hologram are animated.
- An avatar picker with 7 looks and a distinct Director avatar.
- Act I is one open-plan lab: checkpoint gating, gold marker, floor ring and
  off-screen arrow.
- The world layout is now a typed spec with 7 Vitest layout tests.
- Letter-by-letter dialogue with portraits in a bottom dialogue box, plus a
  text-speed setting.

Records: ADR-0006, world bible v0.2 (§4, §7), visual-qa skill, `app/AGENTS.md`.

Playtest of the graphics update (`playtester` agent; 1280×720 and 1920×1080;
headless and real GPU):
- **Passed:** collisions, depth, doors, reduced-motion text and the crawl;
  60 fps on a real GPU with 9 trainees.
- **Fixed, each with a regression test:**
  - Keys stuck after a dialogue. Phaser's keyboard is now reset
    (`resetKeys`) when panels open and close.
  - Lost keyboard focus in dialogues. There is now a focus trap; Space/Enter
    work from anywhere; options take focus when they appear; Next takes focus
    when it becomes usable.
  - The gold marker hidden under the HUD. It is now held in a safe screen
    area, and the edge arrow is driven by it.
- **Also fixed:**
  - Default avatar vs Liga: Liga now has a bob.
  - The lock reason is shown in the bottom prompt.
  - Rehearsal hotkeys no longer fire from select boxes, and Esc closes the
    projector.
  - Clicking finished text advances.
  - Corner sliding at door frames.
  - Avatar picker arrow keys, Notebook focus, and a live region for new
    dialogue pages.
  - Chambers are framed by the camera, so the HUD no longer hides their wall
    tops.
  - Name tags fade behind the avatar.
  - Trainees spread out around stations.
  - No ▼ while a question waits for an answer.
  - Reduced motion now also stops the ▼, the marker bob, the ring pulse, the
    Oracle bob and the door flash.
  - The Microscope's rRNA is drawn grey, as its caption says.
  - Favicon added.
- **Not changed (test infrastructure only):** SwiftShader clips the rotated
  edge arrow, and Vite aborts module requests on the very first cold load in
  dev.

### 2026-11-09 — theory, real files, real QC (instructor feedback, second round)

The requests, in order:
1. More theory: an RNA-seq intro (cells make different amounts of each RNA
   in different conditions), and coloured adapter regions that come back in
   PCR and sequencing.
2. Better molecule drawings and animations.
3. The `cat params.yaml` bug.
4. Pipeline logs line by line with real-run pacing.
5. More slides and animations per station, e.g. trimming real reads into a
   new FASTQ file.
6. Real files edited on the student's computer and loaded back into the game.
7. Real FastQC HTML reports.

Done:
- 15 Microscope scenes on a shared SVG drawing kit, with new facts
  F-BIO-001/002, F-LIB-014/015, F-SEQ-007, F-DE-009/010, F-QUANT-005 and
  F-TRIM-005/006.
- `build_intro.R` (real airway numbers) and `build_qc_assets.py` (ENA
  subsample → FastQC 0.12.1 reports, adapter reads).
- Trimming rules in `trim.ts`; `playbackDelay`; line-editor shortcuts and
  the invisible-character filter; download/load with validation; a report
  viewer and the `open` command.
- The simulated trimmed-FastQC file names now match nf-core.

The ENA download stalled once; the tool now resumes and downloads in
parallel.

