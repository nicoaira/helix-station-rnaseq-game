# ADR-0019 — Differential abundance as a second hand-run line; both launches on the Command Deck

- Status: **ACCEPTED** (2026-11-25). The decisions under "Asked by the instructor" come from the
  instructor's messages of 2026-11-25. The choices under "How" are the author's; the instructor
  approved the whole record, with both appendices, on 2026-11-25 ("Start working"). Implementation
  started the same day: the course map and the world bible were edited as in the appendices.
  **Amended 2026-11-26** by the instructor: decision 6 changed (the full run's MultiQC report and
  PCA move back to the MultiQC Room) and the Command Deck has no key prop; see "Amendment
  (2026-11-26)" below.
- **Amended 2026-11-26** by [ADR-0020](ADR-0020-keepers-repeat-the-command-no-practice-report.md):
  no practice report and no `manual_qc` ("How", item 1: Salmon Run, `quant`, opens the way down);
  the pilot count table is made from the keepers' runs of the trainee's commands on every tube,
  merged with tximport, and Salma hands it over at the end of Salmon Run ("How", item 2).
- **Amended 2026-11-26** by [ADR-0021](ADR-0021-keepers-show-the-full-run-samtools-view.md)
  (instructor's decision): there is no pilot count table. The statistics by hand use the full
  run's count table (decision 11; "How", items 2, 3, 5.4 and 13).
- **Amended 2026-11-26** by [ADR-0024](ADR-0024-one-design-line-batch-condition.md) (instructor's
  decision): the Oracle and the nf-core/differentialabundance launch accept one design,
  `~ line + batch + condition` (appendix §4 Act IV, the Oracle's line; the course-map row).
- **Amended 2026-12-01** by [ADR-0028](ADR-0028-launch-nf-core-rnaseq-right-after-salmon.md)
  (instructor's decision): nf-core/rnaseq is launched right after Salmon Run, and its report is read
  in the MultiQC Room before the Observatory Deck (decision 1; "How", items 1, 4 and 5; the order
  in "Amendment (2026-11-26)", item 1). The Launch Bay hatch opens with `quant`; the way down opens
  with `pca`. nf-core/differentialabundance is still launched after the Pathway Gardens.
- Supersedes in part: [ADR-0007](ADR-0007-manual-first-pipeline.md) (addendum A: clusterProfiler,
  the Council console, the design list), [ADR-0014](ADR-0014-fixed-tube-split-no-batch-at-the-start.md)
  (LO5 left open), [ADR-0015](ADR-0015-tube-6-flag-early-confirm-later.md) (where tube 6 is left
  out) and [ADR-0016](ADR-0016-command-deck-and-multiqc.md) (the MultiQC Room's second screen; what
  opens the Launch Bay hatch).
- Number: ADR-0018 was reserved for the single route; it is now [ADR-0018](ADR-0018-one-route.md)
  (2026-11-27), which also decides worksheet items 10–15.

## Context

Acts II–III follow the Conduit (ADR-0007): each tool is run by hand on the practice reads, its
segment lights, and one `nextflow run` automates the chain. Act IV does not follow that shape. The
stations do not match the pipeline's steps:

- The FDR Gate teaches a concept, not a step.
- The Council Chamber mixes the second launch with the story's ending.
- The hand-run enrichment uses clusterProfiler, while nf-core/differentialabundance uses g:Profiler.

The instructor asked (2026-11-25) for a "nextflow like pathway" for differential expression, even if
rooms, characters or challenges change. Students should run every differential abundance step by
hand, then launch the automation. Both Nextflow launches should come at the end. On the room where
pipelines are launched, each launch lights a large text-free metro-map panel: one for
nf-core/rnaseq and a different one for nf-core/differentialabundance. The maps are "a dummy metro
map without text" and need not look like the real ones.

## Decision

### Asked by the instructor (2026-11-25)

1. **Both launches at the end.** nf-core/rnaseq and nf-core/differentialabundance are both launched
   from the Command Deck, after every step of both lines has been run by hand.
2. **One room per step** of the differential abundance line. There is **no FDR Gate room**: the
   false discovery rate is explained at the step that uses it (the cut-offs).
3. **The Twin Wardens are retired.**
4. **The filter step gets its own room and a new keeper, Tally** (chosen 2026-11-25; the lore
   review drafts the voice lines).
5. **Enrichment by hand uses g:Profiler**, as the pipeline does.
6. **The full results are read on the Command Deck**: the eight-sample MultiQC report and PCA, then
   the differential abundance results. *(Amended 2026-11-26: the eight-sample MultiQC report and
   PCA are read back in the MultiQC Room; only the differential abundance results stay on the
   Command Deck. See "Amendment (2026-11-26)".)*
7. **The Launch Bay hatch stays only at FASTQ Intake.**
8. **The Haste Lab hologram and the confounded-design problem are removed.**
9. **The Council Chamber is removed.** The game ends on the Command Deck.
10. **LO5 is dropped**, and so is the second half of LO15 ("recognise a non-estimable (confounded)
    design"). LO15 keeps "write a design formula that accounts for blocking/batch factors".
    **LO5 is retired and its number stays unused**, so LO6–LO18 keep their IDs.
11. **The pilot count table holds seven tubes**: tube 6 is not in it (see "How", item 2).
12. **Enrichment by hand tests up and down as two lists** (two g:Profiler queries). On the Command
    Deck the pipeline's single combined list is read beside them.
13. **The metro-map panels are dummy screens without letters**, so they need not match the real
    maps. They take the shape of the rooms. The right panel shows the other enrichment branches,
    unlit; only the chosen one lights.
14. **Something visible carries nf-core/rnaseq's output to nf-core/differentialabundance's input.**

### How (author's choices, to approve)

**The route.**

1. **Flow Deck, unchanged up to the MultiQC Room**: every tool by hand on the practice reads, then
   the practice MultiQC report. The MultiQC Room keeps one screen, the practice report. Finishing it
   opens the way down to the Observatory Deck (it no longer unlocks the Launch Bay hatch).
2. **The pilot count table.** Hand-run statistics need several samples, and the full count table
   only exists after the nf-core/rnaseq launch. The trainee therefore receives a **pilot count
   table**:
   - It holds the first *N* read pairs of each of the seven tubes without a flag, counted with the
     same tools, versions and reference as the full run. Tube 6, flagged at the QC Observatory, is
     kept aside: a pilot is a rehearsal, so the suspect stays out of it. Whether tube 6 belongs in
     the real analysis is still the trainee's decision on the Command Deck, with the full-run
     evidence (ADR-0015 is unchanged there).
   - It is preferably made by running nf-core/rnaseq 3.27.0 itself on the subsampled FASTQs, so the
     file is the real `salmon.merged.gene_counts.tsv` format.
   - It is labelled everywhere as a subsample.
   - *N* is set by the feasibility test (step 1 of the data work).

   In the story, the station ran the trainee's own commands on a slice of each unflagged tube. Every tool
   has been run by hand by then, so the Hand-Run Rule holds. Dr. Vega hands the table over in the
   MultiQC Room.
3. **Observatory Deck: four rooms, one per step, in the pipeline's order.** Each step is a script
   with blanks, as in ADR-0007 addendum A. Its output is what real R printed, recorded on the pilot
   table.

   | Room (checkpoint) | Step by hand | Pipeline process it mirrors | Host |
   |---|---|---|---|
   | **The Sieve** (`filter`, new) | Keep genes with at least *a* counts in at least *s* samples | `CUSTOM_MATRIXFILTER` (`filtering_min_abundance`, `filtering_min_samples`) | Tally (new) |
   | **Oracle of Dispersion** (`design`) | DESeq2: design formula, contrast, size factors | `DESEQ2_DIFFERENTIAL`, `DESEQ2_NORM` | the Oracle |
   | **The Volcano** (`volcano`, now including the old `fdr`) | Cut-offs (adjusted p, fold change) with the FDR explained there, then the volcano plot | `CUSTOM_FILTERDIFFERENTIALTABLE`, `PLOT_DIFFERENTIAL` | Dr. Vega |
   | **Pathway Gardens** (`enrich`), its own room | Over-representation analysis with gprofiler2 | `GPROFILER2_GOST` | Dr. Vega |

4. **A second floor line.** The Observatory floor gets its own line, like the Conduit on the Flow
   Deck. Each step run by hand lights its segment. When the Pathway Gardens are done, the Launch Bay
   hatch at FASTQ Intake opens.
5. **Command Deck: the finale, in this order.**
   1. Launch **nf-core/rnaseq** (samplesheet with all eight tubes, params file, one `nextflow run`;
      as today). The **left panel** lights.
   2. Read the eight-sample MultiQC report and PCA on the Command Deck screens. Tube 6 is confirmed
      and left out, as ADR-0015 decides, only in a different room. *(Amended 2026-11-26: read back
      in the MultiQC Room, between the two launches; ADR-0015's room again.)*
   3. Write the files for nf-core/differentialabundance (contrasts file and params file, the design
      chosen by hand), then launch. The **right panel** lights.
   4. Read the full results. Dr. Vega names Gene A, B and C. The trainee finds the seven genes in
      the full results and reads the pipeline's single g:Profiler table next to their own two pilot lists (up and down).
   5. The ending (run as the debrief): the two roads (`bypass`), the second-drug question, Vega's
      pages on what is invented and what is real, and the **Master Launch Key**. The key stays the
      four small files with the two pinned releases.
6. **Acts.** Act III ends at the MultiQC Room. Act IV is the Observatory Deck, then the Command
   Deck. The checkpoints `auto` and `pca` move to Act IV.
7. **Checkpoints.**
   - Observatory: `filter` (new), `design`, `volcano`, `enrich`.
   - Command Deck: `auto`, `pca`, `autode`, `results` (new), `launchkey`.
   - Removed: `fdr`.
8. **Layout (implementation choice).** The Observatory grid is reused:
   - The Sieve takes the Oracle's room.
   - The Oracle moves into the FDR Gate's room.
   - The Volcano stays.
   - The Pathway Gardens take the Council Chamber's space.

   A passage leads back towards FASTQ Intake.

**The metro-map panels.**

9. **Two panels shaped like the decks.** The two instrument panels either side of the Command Deck
   window (`metro_rnaseq` and `metro_de`, with the tube `count_pipe`) are dummy screens with no letters. Each is a small map of the deck where
   its steps were run by hand:
   - **Left, nf-core/rnaseq:** the Flow Deck from FASTQ Intake to the MultiQC Room. Each room is a
     station, and the line follows the Conduit's path between them.
   - **Right, nf-core/differentialabundance:** the Observatory Deck (the Sieve, the Oracle, the
     Volcano, the Pathway Gardens), following the Observatory floor line.
   - A room lights when the replay reaches its step, in the same order the trainee lit the floor
     lines by hand. Without words, the panel says "the pipeline runs the steps you ran".
   - Steps that have no room (for example RustQC, `VALIDATOR`, the report) are small dots on the
     line between rooms.
   - Neither map copies nf-core's metro-map artwork. A ledger row says the drawings are invented.
10. **Unlit branches and the link between the panels.**
    - At the Pathway Gardens the right map forks into small side branches that stay dark; only the
      Pathway Gardens branch lights. (In the pipeline, `functional_method` picks one of four.)
    - Author's proposal, for consistency: the left map gets the same short dark stubs at rooms where
      nf-core/rnaseq offers an alternative (for example the trimmer or the aligner). The stubs are
      decoration: no text, and no claim about how many alternatives exist.
    - **The count cartridge.** A pipe runs under the window from the left map's Salmon Run room to
      the right map's first room. When the nf-core/rnaseq replay ends, a cartridge like the FASTQ
      cartridges at FASTQ Intake slides along it and docks at the right panel, whose entry lights
      and waits for the second launch. It stands for `results/star_salmon/salmon.merged.gene_counts.tsv`
      with `salmon.merged.gene_lengths.tsv`, which the trainee then names in the params file as
      `matrix` and `feature_length_matrix` (as `app/packages/shared/src/terminal/de-pipeline.ts`
      already does; pipeline `docs/usage.md`, lines 116–117). It leaves from Salmon Run, not from
      the MultiQC Room: the counts feed the second pipeline, not the report.
    - The terminal keeps the text. With reduced motion, the panels switch from unlit to lit and the
      cartridge appears docked, without animation.
    - *Implementation note (2026-11-26).*
      - The launch's terminal covers the deck while the log plays, so the rooms light one by one
        (320 ms apart) after the launch dialogue closes and the checkpoint is granted. The order is
        still the replay's order.
      - The left panel's dark stubs (the author's proposal above) are not drawn. Only the right
        panel has dark branches, as the instructor approved.
      - The cartridge is a small capsule in the counts drive's colour and glyph, not a FASTQ
        cartridge, so it reads as the same counts the trainee carried after Salmon Run.
      - Code: `app/packages/client/src/game/panels.ts` (state and geometry), `metroPanel` and
        `countPipe` in `gfx/environment.ts`, `countCartridge` in `gfx/conduit.ts`. The test API reports
        `panels=<left>/<right> cartridge=none|moving|docked`.

**Settings the hand scripts share with the pipeline** (verified at tag 2.0.0, commit `30ed7741`;
see "Verified in the pipeline code").

11. **Filter.** The Sieve's script applies the same rule as `CUSTOM_MATRIXFILTER`. The values go into
    the params file with the real parameter names. Candidate: at least 10 counts in at least 3
    samples. This is a proposal: the science review and the feasibility test decide.
12. **Cut-offs.** The pipeline keeps a gene when `padj ≤ differential_max_qval` (default 0.05) and
    `|log2FoldChange| ≥ log2(differential_min_fold_change)` (default 2, so |log2FC| ≥ 1).
    - The Volcano teaches these two parameters.
    - `differential_max_pval` is not used by this filter in 2.0.0, so the game does not teach it.
    - ADR-0007's "padj < 0.05" becomes "≤", to match.
13. **Shrinkage.** With `deseq2_shrink_lfc: true` (the default), the log2 fold changes in the
    pipeline's table are shrunken with `lfcShrink(type = "ashr")`. The hand DESeq2 script does the
    same, so pilot and full numbers differ only because of the data.
14. **Enrichment.**
    - `gprofiler2_background_file: auto` uses the genes left after the filter as the background. The
      Sieve's output is the background, which links the first and last rooms.
    - The hand script passes that same list as `custom_bg`.
    - **Two lists** (Decision, item 12): the hand script sends the up genes and the down genes as two
      queries against the same background; the pipeline sends one combined list. On the Command Deck
      Dr. Vega puts the pipeline's table beside the trainee's two pilot lists: what does the combined
      list hide, and what can it find that the split lists miss (a process whose genes move both
      ways)?
    - The correction is `fdr` (`gprofiler2_correction_method`, the instructor's choice), in both the
      hand script and the params file.
    - The query size, the term size and the intersection size come from g:Profiler's own table. The
      script prints fold enrichment computed from them.

## Amendment (2026-11-26)

Decided by the instructor on 2026-11-26, after seeing the Command Deck built:

1. **The full run's MultiQC report and PCA move back to the MultiQC Room** (decision 6 changed).
   The `pca` checkpoint is earned in the MultiQC Room (`control`), at a second screen wall
   (`deck_screens`, "Full-run MultiQC") beside the practice report, where the full-run wall stood
   before this ADR. The order is unchanged: `auto` (Command Deck) → `pca` (MultiQC Room) → `autode`,
   `results` and the ending (Command Deck). After the first launch the objective marker leads the
   trainee down through the Launch Bay's exit to FASTQ Intake and along the passage to the MultiQC
   Room, then back up through the Launch Bay hatch. The Launch Bay keeps the two launch consoles
   and the Full results console, which moved down into the row of consoles under a telemetry bank
   (the room is now symmetric). The "Full results" console is not moved off the Command Deck.
2. **No key prop.** The Master Launch Key stays in the story only as Dr. Vega's information page
   that names its four files; the key pedestal (and the bookshelf) were removed from the Command
   Deck. Their painters stay in the code, unused.
3. "Practice report" keeps its name for now; whether the by-hand stations should process all eight
   tubes instead of one practice library is still under discussion. *(Settled the same day by
   ADR-0020: the keepers repeat the trainee's command on every tube, and there is no practice
   report.)*

Player-facing text changed by this amendment (to review): the MultiQC Room's banner blurb and its
"makes" line in the station map (`rooms.yaml`), the title of the first `control_room` page ("The
MultiQC wall", its title before this ADR), and one clause on the first `flow_engine` page ("its
report waits for you in the MultiQC Room").

## Questions answered on 2026-11-25

1. **Direction in the enrichment: two lists** (Decision, item 12). In 2.0.0 the pipeline sends one combined list to g:Profiler:
   all genes past the cut-offs, up and down together (`CUSTOM_FILTERDIFFERENTIALTABLE.out.filtered`).
   Your enrichment rules include "direction", and testing up and down together is one of the
   documented enrichment pitfalls (Hong et al. 2014, J R Soc Interface 11:20130950,
   doi:10.1098/rsif.2013.0950: separate up and down analyses found more of the relevant pathways).
   The pipeline's documentation (`docs/usage.md`, "gProfiler2") gives no reason for the single list.
   The filter step already writes up and down tables, but the workflow does not pass them on, so
   the single list looks like a design simplification (one gene list per contrast) rather than a
   statistical requirement. A combined list does answer a different question, "which processes
   changed at all", and it can find a process whose genes move in both directions.
   Preranked GSEA (for example on DESeq2's Wald statistic) would show direction without a cut-off,
   but the pipeline's GSEA branch is standard GSEA ranked from the normalised counts (see "Verified
   in the pipeline code"), so no hand room could mirror it. Ranked methods get one page.
2. The pilot table holds seven tubes, the keeper is Tally, and LO5's number stays unused (Decision,
   items 4, 10 and 11).
3. The panels: dummy screens without letters, shaped like the rooms, with unlit branches, and a
   visible link from the first pipeline's output to the second one's input (Decision, items 13 and
   14).

## Consequences

- Act IV gets the same rhythm as Acts II–III: each step by hand, its segment lights, then one
  launch. Both launches and all full results sit together at the end, on the panels the trainee has
  seen since the hatch first opened.
- The hand-run statistics use a subsample, not the full data. The pilot volcano may show fewer
  significant genes. The search for the seven genes moves to the full results; on the pilot plot the
  trainee finds fewer (feasibility test).
- The story loses its mystery (the Haste Lab). The Docking Bay question (why do the resistant cells
  survive?) carries Act IV alone, and the ending stays the bypass and the second drug.
- LO5 has no activity and no exit-ticket item. Batch structure is still seen (LO13: PCA; LO15: the
  kit in the design).
- Removed from the game, once accepted:
  - the FDR Gate room and the Twin Wardens;
  - the Council Chamber;
  - the Haste Lab hologram: its station, speaker, character art and portrait, its mentions on the
    title screen, in the gallery and in `allocation.ts`;
  - the `council` step type (`Council.tsx`);
  - the quiz `q_confounding`;
  - the DESeq2 guide's line on columns that cannot be separated;
  - the Oracle's feedback sentence "The Council comes back to this.";
  - the lore-check skill's Haste Lab rules.
- Single-route worksheet items 10–13 (Act IV) are replaced by this record. Item 14 (the final scene)
  and ADR-0018 stay open. *(Later: the worksheet renumbered Act IV as items 10–15, and ADR-0018
  decided them on 2026-11-27.)*
- Outward calls, at build time only. g:Profiler is a web service: the hand script's recording and
  the real pipeline run both send the simulated dataset's Ensembl gene IDs to `biit.cs.ut.ee`, and
  the pipeline also downloads a GMT file from there. No player data is involved, and the game itself
  never calls it.

### Data work (only after ADR acceptance and after `run_v4b` has finished both kits)

1. **Feasibility test.** Subsample the eight tubes at three depths (for example 0.2, 1 and 4 million
   read pairs). For each depth, check:
   - DESeq2 with the hand-run designs;
   - how many genes pass the cut-offs;
   - whether the seven genes pass;
   - whether g:Profiler returns terms, up and down separately.

   Use the smallest depth that teaches. The pilot holds the seven tubes without tube 6.
2. Build the pilot count table (generator in `app/tools/`; the table is generated, read-only).
   Record the four hand scripts on it.
3. Make a real nf-core/differentialabundance 2.0.0 run with containers on the full counts (seven
   tubes), and capture its log and results. This replaces the placeholders in
   `app/packages/shared/src/terminal/de-pipeline.ts`. Disk space is no longer the blocker of
   ADR-0007 (about 650 GB free on 2026-11-25).
4. Rebuild the scenario packs. Add the verified pipeline facts below to the facts ledger after
   science review.

### Verification (when implemented)

- Unit tests: the checkpoint order; the hatch opens only after `enrich`; panel rooms light in
  replay order; the cartridge docks only after the nf-core/rnaseq replay has ended.
- Browser test: the full route from the MultiQC Room through the four Observatory rooms to the two
  launches and the Master Launch Key, with screenshots at 1280×720.
- Reviews: science, pedagogy and lore on all new content; playtester on the client.

## Verified in the pipeline code (nf-core/differentialabundance, tag 2.0.0, commit `30ed7741`)

Read on 2026-11-25 in a local clone of the tagged release. Candidate facts for the ledger:

- `nextflow.config`:
  - `filtering_min_abundance = 1`, `filtering_min_samples = 1.0`;
  - `differential_min_fold_change = 2.0`, `differential_max_qval = 0.05`;
  - `deseq2_shrink_lfc = true`;
  - `gprofiler2_background_file = 'auto'`, `gprofiler2_correction_method = 'gSCS'`,
    `gprofiler2_domain_scope = 'annotated'`, `gprofiler2_min_diff = 1`.
- `workflows/differentialabundance.nf`, functional analysis: the g:Profiler background with
  `auto` is the filtered matrix (`ch_filtered_matrix`). The g:Profiler input is the filtered
  differential table (`ch_differential_results_filtered`).
- `subworkflows/nf-core/abundance_differential_filter/main.nf`:
  - for DESeq2 the filter uses `log2FoldChange` with `>=` and `padj` with `<=`;
  - the emitted table is `CUSTOM_FILTERDIFFERENTIALTABLE.out.filtered`, both directions together.
- `modules/nf-core/custom/filterdifferentialtable/main.nf`:
  - the fold-change threshold is `log2(fc_threshold)`, compared with the absolute log2 fold change;
  - `_filtered_up.tsv` and `_filtered_down.tsv` are also written, but g:Profiler is not given them.
- `modules/nf-core/gprofiler2/gost/templates/gprofiler2_gost.R`:
  - one query, `gost(query = q, …, custom_bg = background, domain_scope = …)`;
  - results are kept where `intersection_size >= min_diff`.
- `modules/nf-core/deseq2/differential/templates/deseq2_differential.R`: with `shrink_lfc`, the
  results are replaced by `lfcShrink(dds, type = 'ashr', …)`.
- `differential_max_pval` appears only in test configurations, not in the workflow, the
  subworkflows or `conf/modules.config`.
- The enrichment method is one branch out of four, set by `functional_method` (default `'none'`;
  enum `none`, `gsea`, `gprofiler2`, `decoupler`, `grea`). The profile `rnaseq_deseq2_gprofiler2`
  sets `gprofiler2`; `rnaseq_deseq2_gsea` sets `gsea`. A paramsheet can run several in one go
  (`conf/test_full.config` runs both). `grea` takes propd's adjacency matrix, not DESeq2 results.
- GSEA branch: Broad's GSEA on the normalised matrix (`ch_norm`) with the samples' class labels
  (`CUSTOM_TABULARTOGSEACLS`), not on the DESeq2 statistics, so the design formula does not reach
  it. It needs a gene-set file supplied by the user (`gene_sets_files`, GMT or GMX; `docs/usage.md`,
  "GSEA"). Defaults: `gsea_permute = 'phenotype'`, `gsea_metric = 'Signal2Noise'`,
  `gsea_nperm = 1000`, `gsea_set_min = 15`, `gsea_set_max = 500`.
  - The module runs `gsea-cli GSEA` (standard GSEA, not `GSEAPreranked`) on a GCT matrix and a CLS
    file (`modules/nf-core/gsea/gsea/main.nf`; `differential_functional_enrichment/main.nf`, lines
    100–124). GSEA ranks the genes itself with `gsea_metric` (enum `Signal2Noise`, `tTest`,
    `Ratio_of_Classes`, `Diff_of_Classes`, `log2_Ratio_of_Classes`). No DESeq2 column (Wald `stat`,
    `log2FoldChange`, `padj`) is used for the ranking.
- decoupler branch: the unfiltered DESeq2 table, one column (`--column`, set from
  `differential_fc_column`, `log2FoldChange` for DESeq2), default method `mlm`, and a network file
  supplied by the user (`decoupler_network`).

Still to verify before the capture:

- what `domain_scope = 'annotated'` does when `custom_bg` is given (gprofiler2 documentation);
- the alpha that `lfcShrink` applies to `padj` when it computes its own results;
- the DESeq2 vignette's wording on pre-filtering, so the Sieve does not claim DESeq2 needs it.
  Independent filtering (`deseq2_independent_filtering: true`) already handles low counts for
  `padj`. The Sieve's reasons are what counts as measured, and the background.

---

## Appendix A — course map changes (`docs/pedagogy/course-map.md`, draft for approval)

**§2 Learning outcomes**

- LO5 → `- ~~LO5~~ *Retired 2026-11-25 (ADR-0019): the tube split is fixed (ADR-0014) and no
  station assesses it. The number stays unused.*`
- LO15 → `- **LO15** Write a design formula that accounts for blocking/batch factors. [Apply]`
- Headings:
  - "Act III — Alignment Starfield → MultiQC Room and Launch Bay" → "Act III — Alignment Starfield
    → MultiQC Room".
  - "Act IV — Observatory Deck" → "Act IV — Observatory Deck and Command Deck".

**§4 Station plan, rows from the MultiQC Room on** (minutes are estimates, to rehearse):

| Station (checkpoint) | Class route |
|---|---|
| MultiQC Room: practice report, then the pilot count table (`manual_qc`) | 3 |
| The Sieve: filter low counts by hand (`filter`) | 6 |
| Oracle: DESeq2 by hand, `~ condition` then with `line`, then the kit (`design`) | 14 |
| The Volcano: the cut-offs and the FDR, the plot by hand (`volcano`) | 14 |
| Pathway Gardens: g:Profiler by hand (`enrich`) | 11 |
| Launch Bay: samplesheet + params + nf-core/rnaseq; left panel (`auto`) | 12 |
| Command Deck screens: full MultiQC and PCA, tube 6 left out (`pca`) | 8 |
| Launch Bay: contrasts + params + nf-core/differentialabundance; right panel (`autode`) | 11 |
| Command Deck screens: full results, Genes A–C, the seven genes, pipeline enrichment (`results`) | 8 |
| The ending as the debrief: two roads, second drug, closing pages, Master Launch Key (`launchkey`) | about 12–14 |

**§4 Act I paragraph**

- Delete "(ADR-0014, 2026-11-24: LO5 has no activity in the game for now; the instructor decides how
  it comes back later)".
- "Exit-ticket items: LO2, LO4, LO5." → "Exit-ticket items: LO2, LO4."

**§4 Acts II–III**

- The MultiQC Room bullet ends: "…then Dr. Vega hands over the pilot count table and the way down to
  the Observatory Deck opens."
- The Launch Bay and full-run MultiQC bullets move to Act IV.
- "Exit-ticket items: LO7, LO8, LO9–LO13, LO18." → "Exit-ticket items: LO8–LO12." LO7, LO13 and
  LO18 move to Act IV with the launches.

**§4 Act IV** is replaced by:

> - The pilot count table: the first *N* read pairs of the seven tubes without a flag (tube 6 is
>   kept aside), counted like the full run; a subsample, labelled as one.
> - The Sieve: **filtering by hand**: which genes have enough counts to count as measured; the kept
>   genes become the enrichment's background.
> - Oracle of Dispersion: **DESeq2 by hand**: `~ condition`, then add `line`, then the kit; compare.
>   *Freeze-frame: the design describes the experiment; it is not chosen by its result.*
> - The Volcano: **cut-offs, then the plot by hand**. Why 20,000 tests need adjustment, p vs. padj,
>   the fold-change cut-off (`differential_max_qval`, `differential_min_fold_change`).
> - Pathway Gardens: **g:Profiler by hand**, up and down as two lists: background, direction,
>   adjusted p; read fold
>   enrichment. *An enrichment is a hypothesis.*
> - Command Deck: **nf-core/rnaseq** (left panel) → eight-sample MultiQC and PCA, **tube 6 confirmed
>   and left out** (ADR-0015) → **nf-core/differentialabundance** from a contrasts file and a params
>   file (right panel) → full results: Genes A–C named, the seven genes, the pipeline's enrichment
>   beside the pilot one.
> - The ending, run as the debrief (about 12–14 min): the two roads (`bypass`), the second-drug
>   question, Vega's closing pages (LO17), the Master Launch Key.
> - Exit-ticket items / final check: LO7, LO13–LO18.

**§5** Summative (b): "…including whether the design was confounded" → "…including which factors
the design accounts for".

**§6 Constructive-alignment rows**

- Delete the LO5/LO15 row.
- Add `| LO14/LO17 | The Sieve: filter by hand | Requirement-checked blanks |`.
- LO17 enrichment row: "Enrichment script" → "g:Profiler script, up and down as two lists".
- LO17 Council row: "Council:" → "Command Deck:".
- LO18 row: "Two pipeline launches on the Command Deck".

## Appendix B — world bible changes (`docs/lore/world-bible.md`, canon: draft for approval)

- **§2, "The mystery"** is replaced by: *"Retired 2026-11-25 (ADR-0019, instructor's decision): the
  Haste Lab and its confounded study are no longer part of the story."*
- **§3 The Conduit**, bullets from "The trainee reviews…" become:
  > - The practice MultiQC report in the MultiQC Room opens the way down to the **Observatory
  >   Deck**, where the statistics are run by hand on the **pilot count table** (§9).
  > - When the last Observatory step is done, the **Launch Bay** hatch at FASTQ Intake opens. At the
  >   **Flow Engine** on the Command Deck, the trainee prepares a samplesheet for all eight samples
  >   (the console sends back one that leaves a tube out, the flagged tube 6 included: ADR-0015), a
  >   params file, one launch: the **left panel** lights station by station. The trainee reads the
  >   eight-sample run on the Command Deck screens and leaves tube 6 out. The count cartridge has
  >   slid from the left panel to the right one. Then they write the
  >   contrasts and params files and launch nf-core/differentialabundance: the **right panel**
  >   lights.
  > - The Master Launch Key, earned at the end on the Command Deck, names the two input files for
  >   each pipeline and the two pinned releases.
- **§4 map:** the Observatory Deck reads
  `The Sieve ─▶ Oracle of Dispersion ─▶ The Volcano ─▶ Pathway Gardens`. The Command Deck line
  reads `Launch Bay (Flow Engine, two metro-map panels): both launches, the full results, the
  ending`. The Council Chamber is removed from the diagram.
- **§4 text:**
  - The bookshelf of mission records moves to the Command Deck.
  - "The MultiQC Room … has two screens" → "has one screen, the practice report".
  - The Flow Deck paragraph: "the practice report unlocks the way down to the Observatory Deck".
  - Acts: "Act III = Alignment Starfield → MultiQC Room; Act IV = Observatory Deck and Command
    Deck".
- **§5 characters:**
  - Remove the Twin Wardens and the Haste Lab hologram rows.
  - Add `| **Tally** | The Sieve | Keeps a tally of every gene in every tube; helps the trainee keep the genes with enough counts to count as measured | Brisk and exact, a bookkeeper ("Seen once, it's a rumour. Seen in every tube, it's a record.") |`.
  - Station Director row: "…the Volcano, the Pathway Gardens and the Council console" → "…the
    Volcano, the Pathway Gardens and the Command Deck screens".
- **§6 ledger:**
  - Remove the FDR Gate and Haste Lab rows.
  - MultiQC Room screens → "MultiQC from the practice library's manual steps".
  - Add:
    - `| The Sieve | Low-count filter before testing: CUSTOM_MATRIXFILTER (filtering_min_abundance, filtering_min_samples); the kept genes are the enrichment background. |`
    - `| Pilot count table | The first N read pairs of the seven unflagged tubes, counted with the same tools and reference as the full run: a labelled subsample. |`
    - `| The Observatory line | The differential abundance steps run by hand, in nf-core/differentialabundance's order. |`
    - `| The Volcano's cut-offs | Benjamini–Hochberg adjusted p-values (padj) and the fold-change cut-off (differential_max_qval, differential_min_fold_change). |`
    - `| Metro-map panels (Command Deck) | A pipeline's progress, drawn as a small map of the deck where its steps were run by hand: a room lights when the pipeline runs that step. Dark side branches: options the pipeline offers but this run does not take. Invented, text-free drawings; nf-core's own metro maps look different. |`
    - `| The count cartridge between the panels | nf-core/rnaseq's results/star_salmon/salmon.merged.gene_counts.tsv (with salmon.merged.gene_lengths.tsv) becoming nf-core/differentialabundance's matrix and feature_length_matrix. |`
    - `| Command Deck screens | The eight-sample MultiQC report and DESeq2-QC PCA; the full differential abundance results. |`
  - Pathway Gardens row: "Over-representation analysis with g:Profiler (gprofiler2), up and down
    genes as two lists, against the genes kept by the Sieve — with its caveats."
- **§8:** "Dr. Vega's last pages at the Council" → "Dr. Vega's last pages on the Command Deck".
- **§9:**
  - "The cart stops at the Observatory Deck" is rewritten: the Observatory Deck has its own line;
    the trainee runs its steps by hand on the pilot count table, which the station made by running
    the trainee's own commands on a slice of each unflagged tube; the cart and the Flow Engine run only from
    the Command Deck.
  - "The Pathway Gardens are a planted corner of the Council Chamber" → "are their own room on the
    Observatory Deck; Dr. Vega hosts".
  - "A second pipeline. At the Council console…" → "At the Launch Bay workstation, after the first
    run's results…".
