# ADR-0007 — Every tool by hand first, then the pipeline (the Conduit)

- Status: **ACCEPTED** by the instructor's request of 2026-11-11 ("the game is
  too simple … run each tool manually, then automate with a single Nextflow
  pipeline"); details below are the implementation of that request.
- Superseded in part by [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md)
  (2026-11-25), for addendum A: enrichment by hand uses g:Profiler (gprofiler2), not
  clusterProfiler; there is no Council console (both launches are at the Launch Bay workstation);
  the design list is gone. The statistics are run by hand on a pilot count table before either
  launch.
- Amended by [ADR-0020](ADR-0020-keepers-repeat-the-command-no-practice-report.md) (2026-11-26):
  the trainee still runs each tool once, on tube 1; the station's keeper then runs the same command,
  with only the sample name changed, on the other seven tubes, at the same depth (the pilot depth).
  There is no practice MultiQC report.
- Superseded in part by [ADR-0024](ADR-0024-one-design-line-batch-condition.md) (2026-11-26,
  instructor's decision): the DESeq2 design is no longer free. One run with
  `~ line + batch + condition` finishes the Oracle's station; the other designs are refused and
  shown only as a table of gene counts; there is no `de/runs/`.
- Superseded in part by [ADR-0018](ADR-0018-one-route.md) (2026-11-27, instructor's decision):
  there is one route for everyone and no Simple / Advanced switch (addendum D; the Advanced-only
  manual options of addendum G). "Class route" below now means the route.
- Amended by ADR-0009 (2026-11-13): the practice reads are now the first
  200,000 read pairs of the simulated library HM27_sensitive, in `raw_reads/`,
  with GENCODE release 50; on the class route Salmon counts with
  `--libType A` and the strand check is an optional step.
- Supersedes ADR-0004 decisions 4 and 6 (the staged Checkpoint Protocol with
  `skip_*` flags and `-resume`, and the unaided Master Launch Key terminal).
  ADR-0004 decisions 1–3 and 5 stand: pinned versions, the game never executes
  anything, output is replayed from real runs, results become files.
- Evidence: `app/tools/manual-capture/` (real runs), `docs/science/facts-ledger.md`
  sections IDX and TOOL, instructor's class decks (three classes; Class 3 on
  indexes, STAR + Salmon).

## Context

Launching `nextflow run` three times with different `skip_*` flags taught the
pipeline's switches but hid the tools. Students never typed a tool command,
never saw why an aligner needs an index, and could not say what a pipeline
parameter turns into. The instructor's three theory classes explain each tool
(and, in Class 3, the indexes of STAR and Salmon) and the practical uses
nf-core/rnaseq 3.27.0 and then nf-core/differentialabundance 2.0.0.

## Decision

1. **Manual first.** On the Flow Deck the player runs each default tool of
   nf-core/rnaseq 3.27.0 by hand, once, on a practice file (the first 200,000
   read pairs of N61311_untrt): FastQC → Trim Galore → STAR (index, then
   align) → Salmon (index, strandedness check, counting from STAR's
   transcriptome BAM). Seven commands at four consoles.
2. **Requirements, not free play.** Each command has plain-language
   requirements (content: `terminal.yaml`); the code checks them
   (`packages/shared/src/terminal/tools.ts`). A command that does not meet
   them is not run and the unmet requirements are named. Real mistakes that
   the tool itself would catch (missing folder, unknown option) show the
   tool's real error text.
3. **Replay of real runs.** An accepted command is played back from a
   recording of the same command run for real in the pipeline's containers
   (`app/tools/manual-capture/capture_manual.py` →
   `packages/content/data/manual/manual_runs.json`): output, timing, files
   and sizes. The STAR human index is not rebuilt for the capture; its listing
   and timed progress lines come from the same index built by nf-core/rnaseq
   3.27.0, and the console says so.
4. **Help at every station.** A brief manual per tool (only how to run it and
   its essential options, with a link to the official documentation that opens
   in a new tab) and an illustrated guide (slides + Microscope animations)
   with a Simple/Advanced switch; guide pages name the option that sets each
   idea. Hints fade to the full command, so nobody stays stuck.
5. **The Conduit.** A line on the floor joins the stations, with a node at
   each. Completing a station lights its segment green. While the pipeline is
   manual, the player carries the data on an oversized drive whose label
   follows the last output (FASTQ → trimmed FASTQ → BAM → SF).
6. **Then automate.** At the Flow Engine console the player completes the
   samplesheet, fills a `params.yaml` whose blanks are the decisions made by
   hand, and launches `nextflow run nf-core/rnaseq -r 3.27.0 -profile docker
   -params-file params.yaml` (schema-validated dummy run, as in ADR-0004). A
   courier cart then carries the data along the lit Conduit.
7. **Statistics after automation.** MultiQC, the PCA and Act IV unlock only
   after the automated run (they need all eight samples). The same pattern —
   individual steps first, then nf-core/differentialabundance — applies to
   Act IV (built 2026-11-12; see the addendum).

## Consequences

- ✅ Students type real tool commands and can map each one to a pipeline
  process and parameter (F-NF-006).
- ✅ Every string a tool "prints" is real output of that tool on real reads.
  One stated exception: the first line of the replayed STAR index build shows
  the player's command, where the real build printed the pipeline's file
  names. A command with an option outside the recording is refused with an
  explanation instead of being replayed (golden rule 2).
- ⚠️ `-resume` and the task cache are no longer practised hands-on; they are
  explained in the Nextflow guide (Advanced). A bonus task could bring them back.
- ⚠️ The manual Salmon index has no genome decoys (the pipeline's has); the
  guide and manual say so.
- ⚠️ Manual runs use one practice sample for everyone; per-team samples would
  need more captures.
- ⚠️ The recordings must be re-captured when the pinned versions change.

## Addendum 2026-11-12 (instructor requests)

**A. Differential abundance by hand, then the second pipeline.** There is no
single program per step here, so each step is an R script with blanks
(`app/packages/content/data/de/`): `01_deseq2.R` (design formula and
contrast; alpha is prefilled, because the false discovery rate is taught at
the next station), `02_volcano.R` (two thresholds, two axes),
`03_enrichment.R` (gene list, background, p-value adjustment). The player fills the blanks (in the
built-in editor or on their own computer) and runs `Rscript`. Rules:

- Only the blanks may change. The recordings are of that exact script, so a
  change to any other line is refused, with the line number.
- Each blank has a plain-language requirement, checked like a tool option.
- The DESeq2 design is free among the four designs the scenario packs hold
  (`~ dex`, `~ cell + dex`, `~ batch + dex`, `~ cell + batch + dex`, any
  order). Two runs are required, the treatment alone and then with the donor
  added, so that every student compares two designs; adding the kit is
  offered as a third. The station keeps a copy of each summary
  (`de/runs/`). The last design run is carried forward. A design DESeq2
  cannot fit shows its real error.
- Output is what real R printed. The scenario builder runs the same three
  scripts for all 70 tube splits × 4 designs and stores the console text; it
  also runs each script once through a real `Rscript` and fails unless the
  stored lines are exactly the end of that output (the lines before them, the
  package start-up messages, are kept as the preamble).
- The enrichment is an over-representation analysis with clusterProfiler and
  Gene Ontology, because its three blanks are the instructor's rules
  (background, direction, adjusted p) and the script prints the fold
  enrichment. Its gene lists use the same cut-offs as the volcano script
  (padj < 0.05 and at least doubled or halved). Ranked methods (GSEA) are
  mentioned in the Advanced view only.
- Then `nf-core/differentialabundance -r 2.0.0 -profile
  rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml`: a contrasts
  file and a params file with blanks. The contrasts file must describe the
  design chosen by hand. Parameter names, contrasts format and profiles come
  from the release's docs and schema; the process list from a stub run. **No
  run with containers was recorded**: the console shows no timings and its
  result files are placeholders. A real capture needs the instructor's
  approval (several GB of container images on a disk that is 95% full).

**B. Reference download.** Before the QC Observatory, at the Archivist, the
player downloads the three GENCODE release 48 files with `wget` and unpacks
them with `gunzip` (checkpoint `refs`). The links are copied from the real
GENCODE page, which opens in a new tab. Nothing is downloaded: the console
replays real `wget` runs (`app/tools/manual-capture/capture_refs.py`). The
workstation therefore starts without `genome/`.

*Changed the same day (instructor's notes, see G): the separate station and
the `refs` checkpoint are gone; the downloads are steps of the STAR and
Salmon consoles.*

**C. Indexes are ready-made; building them is optional.** The game must fit
three 90-minute sessions, so the class route only says that an index exists
and where it is (`index/star`, `index/salmon`: the recorded builds). Building
an index is an optional step at the STAR and Salmon consoles ("Going deeper"),
and the index animations moved to two separate guides marked `deeper`. This
replaces the "index first" order of points 1 and 5 for the class route.

*Changed 2026-12-01 for STAR (instructor's notes part 4,
[ADR-0026](ADR-0026-trainees-build-stars-index-salmon-what-before-how.md) A–B): the trainees
build STAR's index with a given command, and the reference and the index are explained in
STAR's main guide. Salmon's index stays ready-made and optional.*
*Changed 2026-12-02 for Salmon (ADR-0026 G): there is no ready-made `index/salmon`. Building
`salmon_index` is optional, and only the optional library-type check uses it.*

**D. Two routes.** Sequence steps, guide pages and manual options can be
marked `advanced`. The "Simple" setting (the class route) skips them; the
"Advanced" setting shows everything, for students who want more detail after
class. The Director opens three sessions instead of four acts; acts remain
story units.

**F. Reviews of 2026-11-12** (science, pedagogy, lore; all read-only). Acted
on: Salmon was run on the untouched GENCODE transcript file and gives the
same table as the recording (F-TOOL-009); the reference recording is the real
one (durations, sizes, first lines); the class route was shortened (five
steps moved to the detailed route, two guide scenes, the alpha blank); the
Flow Engine texts no longer assume the student built an index; the second
pipeline's console says what is reconstructed and writes no invented result
files. Not yet acted on: see `docs/architecture/prototype-v0.md`, fifth round.

**G. Instructor's notes of 2026-11-12 (second batch).**
- *Downloads where they are used.* The Reference Vault station, the Archivist
  and the `refs` checkpoint are removed. The STAR console starts with two
  `wget` steps (annotation, genome) and a `gunzip` step; the Salmon console
  with one of each (transcripts). Each console then asks the player to look
  at the first lines of what was downloaded (a task the station ticks).
- *Terminals only at computers.* Salma, the Oracle and the Volcano screen
  became computer stations; the keepers stand beside them.
- *FastQC without `--threads`.* The class command is
  `fastqc --outdir qc practice/*`; `--threads` is an Advanced manual option
  and is no longer checked. A glob that matches both files is accepted.
- *The terminal edits like bash.* Line editing is in
  `app/packages/shared/src/terminal/lineedit.ts` (readline keys: Ctrl-A/E,
  Ctrl/Alt-arrows, Alt-Backspace, Ctrl-W, Ctrl-U, Ctrl-K, Ctrl-Y); a line
  longer than the screen is redrawn in place; Tab completes to the common
  prefix, then lists.
- *wget and gunzip have separate one-page manuals* without the Simple /
  Advanced switch. The guide slide "In the pipeline" at the QC Observatory is
  removed.
- *Reads counted by the player.* At the Launch Bay the player runs
  `zcat fastq/SRR1039508_1.fastq.gz | wc -l`; the station does not say that a
  record has four lines; a question afterwards asks for the number of reads.
- *Quality check after trimming.* The Trim Galore command gains `--fastqc`
  (Trim Galore 2.3.0 checks the trimmed files itself and writes reports in
  FastQC's format; nf-core/rnaseq also checks the reads again after
  trimming). The station is done when the player has opened the report of the
  trimmed read 1. A question follows: the trimmed report fails "Per base
  sequence content" because every read that ended in A lost that base
  (F-TRIM-009, from the real recording). Recorded for real on 2026-11-12
  together with FastQC without `--threads`.
- Not done yet: the folder name `raw_reads`, GENCODE release 50 and the
  opening question about which samples are needed. They come with the
  dataset rebuild.

**E. Still open.** (1) The sentence in the request that defines the basic
explanation of the indexes was cut off ("we should only mention that …"); C
is our reading of it. (2) Session timing is a budget, not a measurement
(course map §4). (3) The real differentialabundance capture (A).

