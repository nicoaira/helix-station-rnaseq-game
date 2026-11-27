# ADR-0024 — One design: `~ line + batch + condition`, by hand and in nf-core/differentialabundance

- Status: **ACCEPTED** (instructor, 2026-11-26, worksheet item B8 of
  [`open-decisions-2026-11-26.md`](../open-decisions-2026-11-26.md) and the answers that followed:
  "I confirm that I want you change the differentialabundance launch accepting only ~ line + kit +
  condition"; "What about just requiring only ~ line + batch + condition and not allowing the other
  two in hand run DESeq2?"; "Only the full design + table"). The decisions under "Asked by the
  instructor" come from those messages. The choices under "How" are the author's and are
  **PROPOSED** until the instructor has played them.
- Supersedes in part [ADR-0007](ADR-0007-manual-first-pipeline.md): the rule that the DESeq2 design
  is free among four designs, that two runs are required, that the station keeps a copy of each
  summary in `de/runs/`, and that the last design run is carried forward.
- Supersedes in part [ADR-0014](ADR-0014-fixed-tube-split-no-batch-at-the-start.md): "The class
  route runs `~ condition` and `~ line + condition` only" (Consequences).
- Supersedes in part [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md):
  the Oracle's line of appendix §4 Act IV ("`~ condition`, then add `line`, then the kit; compare")
  and the matching course-map row.

## Context

The Oracle of Dispersion's R script (`01_deseq2.R`) let the trainee run any of the four designs that
the sample table `de/samples.csv` allows: `~ condition`, `~ line + condition`, `~ batch + condition`
and `~ line + batch + condition` (the column `batch` holds the library kit). Two runs were required,
`~ condition` and then `~ line + condition`. The last design run went on to the volcano, the
enrichment and the contrasts file of nf-core/differentialabundance.

Worksheet item B8 asked whether to record real nf-core/differentialabundance runs, "one run per
design". The instructor asked how many designs there were, and whether the student should be
required to run the analysis with the correct design.

With the fixed tube split (ADR-0014), every game knows how each tube was made: one of two cell lines,
and a library made with Kit A or Kit B. Each kit got one culture of every line and condition, so line,
kit and condition are not confounded, and a design that names all three can be fitted. The design that
describes how the experiment was done is `~ line + batch + condition`.

## Decision

### Asked by the instructor (2026-11-26)

1. **The Oracle accepts one design.** `01_deseq2.R` runs only with `~ line + batch + condition`.
   Any other design is refused before R runs, and the requirement says what is missing.
2. **The other designs are shown as a table.** After the run, the console lists the genes at
   padj < 0.05 that each of the four designs gives with the same counts, from real DESeq2 runs on the
   game's tube split. The student's design is marked "← yours". On the class split (mask 170):
   `~ condition` 369, `~ line + condition` 677, `~ batch + condition` 925,
   `~ line + batch + condition` 2,459, of the 13,867 genes the Sieve keeps. (Before 2026-11-27,
   when DESeq2 still fitted the builder's own 14,171 genes instead of the Sieve's: 374, 681, 926 and
   2,436; ADR-0018, "Science review".)
3. **The Oracle's question asks which design a scientist should choose.** The distractor that picks
   the design by the number of genes stays. Its feedback adds that even when the right design also
   finds the most genes, that is not why it is chosen.
4. **The nf-core/differentialabundance launch accepts one design.** `contrasts.csv` must name
   `line;batch` in `blocking`. Any other value gets a warning when the file is saved, and the launch
   is refused with an explanation.
5. **One real run is recorded (B8, "Record the real runs").** nf-core/differentialabundance 2.0.0
   with this design, on the class split, seven tubes (tube 6 left out). The recording replaces the
   reconstructed playback lines. Done 2026-11-26: see "Recording" below.

### How (PROPOSED)

1. `DE_REQUIRED_DESIGN = "line_batch_condition"` (`app/packages/shared/src/terminal/tools.ts`). The
   Oracle's console has one step, `deseq.fit`, with two requirements: `fit.design` (this design,
   terms in any order) and `fit.contrast`. The second step (`deseq.block`) and the `de/runs/`
   copies are removed.
2. `deFixture` builds one recording, from the scenario pack's console text for this design. The
   packs are unchanged: they still hold all four designs, which the table needs.
3. Two preview-only splits cannot fit this design (of the 35): in mask 240 the kit follows the cell
   line, and in mask 204 it follows the condition. On those, the console plays DESeq2's real error, and the later stations fall
   back to `~ condition` so that the instructor's "Jump to a station" preview still opens. The class
   split always fits.
4. `scenario.ts`: `DEFAULT_DESIGN` is the required design, so the volcano, the enrichment and the
   Command Deck results use it.
5. Texts: `ui.yaml` (the table's lines, the refusal of the contrasts file), `terminal.yaml` (the
   Oracle's goal, requirement and hints; the contrasts hint), `sequences/act34.yaml` (the Oracle's
   page and question; "the design you wrote" instead of "chose"), `guides.yaml` (the contrasts
   example). The cheatsheet generator follows.

### Recording (decision 5, 2026-11-26)

- `app/tools/nfcore-capture/capture_de.sh` ran nf-core/differentialabundance 2.0.0 with Docker on
  the class split (mask 170): 13 tasks, 2 min 45 s. The run is in
  `captured/differentialabundance-2.0.0_nextflow-26.04.6/` (with `PROVENANCE.md`);
  `build_de_run.py` writes the game's data, `packages/content/data/manual/de_run.json`.
- The Command Deck replays it: the header, every process line with its tags, the `Outputs:` block
  (each line cut at the terminal width and marked "…", instructor's decision), the closing lines, and
  the result folder (every file's name and real size; contents: see the last point). Run name, task hashes,
  launch time and playback timing are simulated. The failure on masks 204 and 240 (preview
  only) stays reconstructed. Content tests compare the replay with the recording.
- The recording's gene IDs have no version (instructor's decision, not shown to students):
  g:Profiler matched no gene with GENCODE's versioned IDs. Documented in `capture_de.sh` and
  `PROVENANCE.md`; follow-up in GitHub issue #4.
- The pipeline's DESeq2 (1.34.0, its own defaults) finds 2,201 genes at padj < 0.05 for this
  contrast; the game's by-hand results show 2,436. The seven control genes agree within 0.04 in log2
  fold change. **Instructor's decision (2026-11-26): the game does not show the pipeline's results
  and presents them as the same as the trainee's by-hand ones.** So `de_run.json` holds no file
  contents, and the guide's Advanced page "Why its numbers differ from yours" is removed. The
  measured differences are recorded in GitHub issue #5.
- **Then, the same day: "Couldnt we change that to open the by hand results pretending they are the
  pipeline results?"** The files of an analysis the trainee also did by hand show the by-hand results
  (`DE_BY_HAND_FILES` in `de-pipeline.ts`; the client fills them from the scenario pack,
  `deByHand` in `deFixture.ts`):
  - `tables/differential/…/<contrast>.deseq2.results.tsv` holds the first rows of the trainee's
    `de/deseq2_results.csv`, in the pipeline's columns (its header, `gene_id` first, tab-separated,
    without DESeq2's `stat`, which the pipeline does not write). The numbers are the by-hand ones,
    unchanged, and the gene IDs keep their GENCODE version, as everywhere else in the game.
  - `plots/differential/…/png/volcano.png` opens the by-hand volcano plot, as `de/volcano.png` does.
  - Then (instructor, same day: yes to filling the filtered table, the normalised counts and the size
    factors, and to leaving the enrichment as names only), three more files come from the trainee's
    fit. The scenario builder makes them (`pipeline_files` in `build_scenarios.R`; the packs'
    `designs.<design>.pipeline`):
    - `…deseq2.results_filtered.tsv`: the by-hand rows that pass the pipeline's filter (module
      `custom/filterdifferentialtable` of 2.0.0: log2FoldChange and padj not NA,
      |log2FoldChange| ≥ log2(`differential_min_fold_change` 2), padj ≤ `differential_max_qval`
      0.05), in the pipeline's columns;
    - `other/deseq2/…/<contrast>.deseq2.sizefactors.tsv`: the by-hand fit's size factors, whole;
    - `tables/processed_abundance/…/all.normalised_counts.tsv`: the by-hand fit's normalised counts.
  - The other 47 files keep their name and real size only. The enrichment tables stay that way: the
    by-hand enrichment (GO biological process, up- and down-regulated genes apart) is not the
    pipeline's (g:Profiler, one list), and merging the two would be a result nobody computed. On the
    class split the by-hand filtered table has 525 genes (the 257 up and 268 down of the by-hand
    enrichment; 524 before the fix of 2026-11-27) against the recording's 318, because the pipeline
    shrinks the fold changes (issue #5).
- **Recorded again on 2026-11-27 (ADR-0018, worksheet item 14).** `de_params.yaml` now gives the
  pipeline the Sieve's rule, `filtering_min_abundance: 10` and `filtering_min_samples: 3`, instead of
  its defaults (1 and 1), and the launch refuses any other pair. Same command and inputs otherwise:
  13 tasks, 2 min 55 s. The pipeline now finds 2,286 genes at padj < 0.05 (13,851 tested) and its
  filtered table has 318 genes. The numbers above (2,201 and 319) are those of the first recording.
  The game still shows the by-hand results in the five files listed above.
- **By hand, the same day (ADR-0018, "Science review").** DESeq2 now fits the Sieve's table, so the
  by-hand run tests 13,867 genes and finds 2,459 (before: 2,436 of 14,171). The 16 genes between
  13,851 and 13,867 are the pipeline's decimal counts against the Sieve's rounded ones (F-DA-003).

## Consequences

- Every trainee runs DESeq2 once at the Oracle. The comparison of designs is kept, but it is read,
  not run. The station is probably shorter than its 14 minutes; time it at the rehearsal.
- LO15 ("Write a design formula that accounts for blocking/batch factors") is now required to finish
  the station, not offered as an option.
- The station has one right answer. The hints lead to it in three steps (the sample table, the
  formula with blanks, the full line).
- The volcano, the enrichment and the full results show `~ line + batch + condition` for everyone.
  Player-facing texts that quote numbers must come from that design's results.
- Updated with this ADR: the course map (Oracle row), `prototype-v0.md`, the cheatsheet, the
  e2e and content tests.
- Still to do: a science, pedagogy and lore review of the new texts (including the Command Deck's
  station lines, changed with the recording).
