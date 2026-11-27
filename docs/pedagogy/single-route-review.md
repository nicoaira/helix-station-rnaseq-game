> DONE v0.7 (2026-11-27) — instructor worksheet. A checked box records your choice. v0.7: every item is applied, the Simple / Advanced switch is retired, and the single route is recorded in [ADR-0018](../architecture/decisions/ADR-0018-one-route.md). Your ticks and notes are unchanged. v0.6 (2026-11-27) checked every item against `dev` (c013f09), after ADR-0019 to ADR-0024 rebuilt Act IV.
> 
> - **Items 1–9** were applied in 0a402ed (the science, pedagogy and lore reviews are in). Their "Keep brief" material left the game with the toggle. Items 8 and 9 keep your decisions, but their stations moved: the first launch and the MultiQC Room now come after the four Observatory rooms.
> - **Items 10–15** were ticked in v0.6 and applied on 2026-11-27. The Sieve is new (item 10), so the old items 10–14 are now 11–15. Item 14 needed a new recording of nf-core/differentialabundance (2026-11-27).
> - Two choices about these stations are already made in the [open-decisions worksheet](../architecture/open-decisions-2026-11-26.md): the volcano's x-axis (B5) and how many enrichment terms to show (B6). They are not asked again here.

# One route: what should students see?

| Item | Station                        | Your choice                                 | Status                                                                                   |
| ---- | ------------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1    | Welcome                        | Keep brief                                  | Done. The 3 detail lines are removed.                                                    |
| 2    | Liga                           | Keep brief                                  | Done. The dUTP page and 2 detail lines are removed.                                      |
| 3    | Lumen                          | Keep brief                                  | Done. The 5 detail lines are removed.                                                    |
| 4    | Phred                          | Keep brief, plus the Q30 question           | Done. The chart, 2 questions, 1 detail line and `--threads` are removed.                 |
| 5    | Cutter                         | Include, with your changes                  | Done.                                                                                    |
| 6    | STAR                           | Include, without "What nf-core/rnaseq adds" | Done. The optional index build and its guides stay beside the route.                     |
| 7    | Salmon                         | Include, plus isoforms and gene counts      | Done. The strand question was removed later (2026-11-25).                                |
| 8    | Flow Engine (first launch)     | Include, without two pieces                 | Done. The station moved to the Command Deck.                                             |
| 9    | MultiQC Room                   | Include, plus a PCA explanation             | Done. The station moved: there is no Control Room.                                       |
| 10   | The Sieve                      | Keep brief                                  | Done. "Why not ask for every sample?" is removed.                                        |
| 11   | The Oracle                     | Include                                     | Done. Size factors (page, scene, question) before the script; 2 guide pages; `lfcShrink()`. |
| 12   | The Volcano                    | Middle ground                               | Done. The scene is in the route; the missing-genes page is removed.                      |
| 13   | Pathway Gardens                | Include                                     | Done. Both questions, the caution page, `minGSSize` / `maxGSSize`.                       |
| 14   | Second launch and full results | Middle ground                               | Done. The Sieve's two numbers in `de_params.yaml`; run recorded again 2026-11-27.        |
| 15   | Final scene                    | Keep the pathway level                      | Done. The detail line is removed.                                                        |

Tick **one option per item** and use the notes for your wording. **Keep brief** starts from Simple. **Include the extra** brings the named Advanced material into the single route. **Middle ground** uses your wording or the shorter treatment described here.

Use the notes to say who sees an addition and where it goes. For a required player step or a discussion you lead in class, note the estimated extra minutes and what it replaces, if anything. There is no session plan ([ADR-0017](../architecture/decisions/ADR-0017-no-session-plan.md)) and no Director's console ([ADR-0022](../architecture/decisions/ADR-0022-solo-expeditions.md)): you decide when to pause, and **Jump to a station** prepares a demonstration. For optional reference, name the Notebook guide, manual, or other location. Station times below are the course map's estimates.

The toggle is retired and the single route is recorded in [ADR-0018](../architecture/decisions/ADR-0018-one-route.md) (2026-11-27). The live timing is still to be checked at the rehearsal.

Sources: the detailed-route inventory (`advanced-route.md`, retired with the toggle; in the git history), [course outcomes](course-map.md), [science facts](../science/facts-ledger.md), [ADR-0007](../architecture/decisions/ADR-0007-manual-first-pipeline.md), [ADR-0012](../architecture/decisions/ADR-0012-world-and-explanations-pass.md), [ADR-0019](../architecture/decisions/ADR-0019-differential-abundance-line-and-command-deck-finale.md) (Act IV rebuilt), [ADR-0020](../architecture/decisions/ADR-0020-keepers-repeat-the-command-no-practice-report.md) and [ADR-0021](../architecture/decisions/ADR-0021-keepers-show-the-full-run-samtools-view.md) (the keepers), [ADR-0024](../architecture/decisions/ADR-0024-one-design-line-batch-condition.md) (one design; the recorded second run).

# Part A — Decided and applied (items 1–9)

## Act I — From cells to reads

### 1. Welcome: make the simulated study explicit

**Brief:** Show one sensitive and one resistant dish and the illustrated counts for three genes. **Extra:** Explain that the study is simulated, with two cell lines and two cultures per condition in each; the drawings illustrate counts, and the gene identities are revealed later. The scene also gives the exact number of genes that pass the expression filter. [Scene](../../app/packages/content/data/microscope-samples.yaml)

- [x] Keep brief.
- [ ] Include the extra details in the scene.
- [ ] Middle ground: one sentence saying the data are simulated and the drawing is an illustration; leave the full sample design to the tube table and skip the exact gene count here.

**Status:** done. The scene's three detail lines (a simulated study, illustrated counts, 14,171 genes compared) left with the toggle (ADR-0018).

**My notes / wording:**

> 

### 2. Liga: stranded preparation and second-strand chemistry (LO2)

**Brief:** Show how the two DNA strands are made. **Extra:** Add the dUTP page that explains how both game kits preserve strand information; the cDNA animation adds complementary orientation plus RNase H and DNA polymerase I. [Station](../../app/packages/content/data/sequences/act1.yaml) · [Scene](../../app/packages/content/data/microscope.yaml)

- [x] Keep brief; defer strandedness to Salmon.
- [ ] Include the dUTP page and the detailed cDNA captions.
- [ ] Middle ground: keep Liga brief and put a one-sentence explanation next to Salmon's library-type output, with the chemistry in the Notebook.

The current [ADR-0009](../architecture/decisions/ADR-0009-simulated-dataset.md) intentionally keeps the strandedness lesson out of class. Bringing it into the required route would change that decision.

**Status:** done. The dUTP page and the two cDNA detail lines left with the toggle (ADR-0018). Strandedness is shown at Salmon (item 7): the scene is in the route, not assessed.

**My notes / wording:**

> 

### 3. Lumen: what a cluster and the indexes represent (LO4)

**Brief:** Watch bridge amplification, base calling, Read 1, the index, and Read 2; then sort reads by their library indexes. **Extra:** Explain how the copy stays anchored, connect one passing cluster to one read pair, and show how the actual dual indexes appear in the FASTQ header. The detailed view also covers index-read orientation and index hopping. [Sequencing scene](../../app/packages/content/data/microscope.yaml) · [Demultiplexing scene](../../app/packages/content/data/microscope-samples.yaml)

- [x] Keep brief.
- [ ] Include the extra explanations.
- [ ] Middle ground: connect one passing cluster to one read pair and show the real header once; leave index hopping and orientation as optional reference.

**Status:** done. Five detail lines left with the toggle (ADR-0018): two in the sequencing scene, three in the demultiplexing scene.

**My notes / wording:**

> 

## Act II — Raw and trimmed reads

### 4. Phred: how much of the real FastQC report? (LO7, LO8)

**Brief:** Walk through FastQC, examine the sample reports and flag tube 6 for later investigation. **Extra:** Add a comparison chart and three questions: why the 2,000,000-read practice slice (200,000 before ADR-0021) looks less duplicated, how to interpret the high Phred scores and slight end drop, and why the first bases trigger a composition flag. The annotated boxplot gives the precise whisker/box percentiles; the manual adds `--threads`. [Station](../../app/packages/content/data/sequences/act2.yaml) · [Scene](../../app/packages/content/data/microscope.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [x] Keep brief; preserve the current flag-early, confirm-later workflow.
- [ ] Include the chart, all three questions, and the exact boxplot explanation. First fix the extra chart's provenance: it currently labels simulated-library figures as ENA reads.
- [ ] Middle ground: keep one check on why an expected red flag is not an exclusion rule, and keep the whisker explanation next to the plot; make the longer comparison optional.

**Status:** done. Your Q30 question is in the route, right after Phred's picture of a quality plot (pedagogy review, 2026-11-27). The chart, the duplication and sequence-content questions, the boxplot detail line and `--threads` left with the toggle (ADR-0018), so the chart's provenance fix is no longer needed. New since (ADR-0020, ADR-0021): after the student's run, Phred repeats the same command on the full files of all eight tubes.

**My notes / wording (chart / questions / manual):**

> Keep the question: Most positions stay above Q30, with a small drop towards the end of the read. What does that tell you?

### 5. Cutter: trim the reads or interpret the whole report? (LO9)

**Brief:** See the read-through animation, supply `--adapter`, run the tool, and open the trimmed FastQC report. **Extra:** Add a separate trimming animation, the real one-base-match example explaining why Trim Galore's adapter percentage is larger than the full-prefix percentage, and a Q20-versus-Q30 decision using real retention figures. The manual adds `--stringency`. [Station](../../app/packages/content/data/sequences/act2.yaml) · [Guide](../../app/packages/content/data/guides.yaml)

All three options keep the read-through animation, the `--adapter` task and the before/after report checks. LO9 also asks students to justify a trimming setting.

- [ ] Keep brief and ask students to justify the adapter setting using the report or read-through example.
- [x] Include the extra scene, both decisions and the report detail.
- [ ] Middle ground: keep the raw-versus-trimmed example and the Q20-versus-Q30 question. Put the one-base-match example in the Notebook's trimming guide.

**Status:** done. The read-through scene now goes on with six made-up reads, some with low-quality 3′ ends, trimmed in three steps: quality, then adapter, then length (read #6 keeps 16 bases and its pair is removed). The question you quoted is gone. The route keeps the read with the adapter at bases 51–63 and the Q20-versus-Q30 decision. Nothing at the Trimming Mill is Advanced now. ADR-0020 also moved the page "Trimming changes read length" here.

**My notes / wording:**

> Remove this question.
> 
> Compare the two reports of read 1. "Per base sequence content" fails in both, for the first bases. After trimming there is something new: at the last position (100) not one read has an A. The adapter is AGATCGGAAGAGC. What happened?
> 
> Merge the extra scene with the first scene (as aditional steps). But I want to show some reads that have some clear 3' low quality (not all of them) and show the trimming in the 3 steps, first remove low quality and then adapters and then reads that end up being to small, like the one with TGCTCCCCTC. We dont necessarly need to show the real reads from our file...

## Act III — Alignment and counts

### 6. STAR: how far inside the aligner? (LO10, LO11)

**Brief:** Use matching reference files, see what alignment does, run STAR, and inspect its outputs. **Extra:** Show how STAR stitches a spliced read and translates alignments from genome to transcript coordinates; explain the additional nf-core options. The Advanced manual has eight more flags; the reference guide adds exact reference file choices. The existing optional index-building exercise and index animations can stay outside the required route. [Guides](../../app/packages/content/data/guides.yaml) · [STAR scenes](../../app/packages/content/data/microscope-star.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [ ] Keep brief.
- [x] Include both extra scenes and the additional nf-core settings.
- [ ] Middle ground: show one spliced-read animation and explain why there are two BAMs; leave index internals, extra flags and exact file choices as reference.

**Status:** done. The STAR guide has both scenes, and the manual shows the nf-core options (`--twopassMode`, `--outFilterMultimapNmax`, `--alignSJDBoverhangMin`, `--outSAMstrandField`). The page "What nf-core/rnaseq adds to the command" is gone. Outside the route, as planned: the optional index build, two "Going deeper" guides and four index-building flags. New since (ADR-0021): a required `samtools view … | head` step, with Nav's question on the `137N` in line 7 of the student's BAM (open-decisions A1, A6, A7).

**My notes / wording (spliced read / two BAMs / reference / flags):**

> Remove the "What nf-core/rnaseq adds to the command"

### 7. Salmon: strandedness, ambiguous reads, and length (LO11)

**Brief:** Follow STAR's transcript alignments into Salmon and use estimated counts. **Extra:** Animations show how Salmon infers strand, shares evidence between transcripts, and corrects for effective length. A slide and station question interpret the optional strand-check run. Another slide covers decoys, annotation and the pipeline; the manual adds index and pipeline flags. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Scenes](../../app/packages/content/data/microscope-index.yaml)

- [ ] Keep brief.
- [x] Include all three scenes, the strand-check slide and question, and the pipeline detail.
- [ ] Middle ground: show why the strand check matters and one example of shared reads; keep the full strand-check command, effective-length derivation and decoy detail optional.

**Status:** done. The Salmon guide opens with "Isoforms: one gene, several transcripts" and has "Transcript counts or gene counts", the three scenes, "Checking the library type yourself" and "Three details of the pipeline". Your follow-up of 2026-11-25 removed the strand question: the scene is shown, not assessed. Still optional: the strand-check command, the index build, two "Going deeper" guides, and `--transcripts` and `--kmerLen` in the manual. New since (ADR-0020, ADR-0021): Salma's pages "Seven tubes, one table" and "Tube 6 waits" end the station, and Salmon Run leads down to the Observatory Deck.

**My notes / wording (strand / shared reads / length / pipeline):**

> I also want to explain what an isoform is and that we can also get the gene level quantification.

## Act IV — The first launch and the MultiQC Room (moved by ADR-0019 and ADR-0020)

### 8. Flow Engine: extra processes and `-resume` (LO7, LO18)

**Brief:** Prepare a samplesheet and parameters, then launch the combined pipeline. **Extra:** Explain checks and outputs not run by hand, and show when `-resume` reuses tasks. The manual adds overrides for trimming and prebuilt indexes. [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [ ] Keep brief.
- [x] Include both slides and the optional settings in the main reference.
- [ ] Middle ground: keep a short `-resume` example and point to MultiQC for the extra results; leave the overrides in optional reference.

**Status:** done. "What the pipeline also does" and "Running again: -resume" are in the route, and a question checks an override (a Trim Galore cutoff of 30 for all eight samples). "Which file, exactly?" and the sentence about Spanish and Catalan CSV files are gone. The station moved: it is now the first launch, at the Launch Bay on the Command Deck, after the Pathway Gardens.

**My notes / wording:**

> Remove the Which file, exactly? slide 
> 
> Remove the "spreadsheet programs set to Spanish or Catalan save CSV with semicolons (;), which nf-core/rnaseq rejects."

### 9. MultiQC Room (was the Control Room): explain duplication as well as excluding tube 6 (LO13)

**Brief:** Compare eight-sample QC and PCA, decide to exclude tube 6, then inspect the seven-sample PCA. **Extra:** Ask why Kit B has more duplicates. The question addresses how kit differences can affect duplication and is separate from the tube 6 exclusion decision. [Station](../../app/packages/content/data/sequences/act34.yaml)

- [ ] Keep brief.
- [x] Include the Kit B duplication question.
- [ ] Middle ground: show the Kit A and Kit B duplication values for the QC-passing libraries on the Control Room projector before opening the eight-sample PCA. Ask what could explain the difference.

**Status:** done. "What a PCA map is" and "How to read a PCA map" come before the eight-sample PCA. The Kit B question comes after tube 6 is left out (Kit B about 13–14% duplicate pairs, Kit A about 8%). The station moved: the full run's MultiQC report and PCA are read in the MultiQC Room, between the two launches (ADR-0019 amendment). With no practice report (ADR-0020), it also carries the MultiQC part of LO8.

**My notes / wording:**

> Also, add an easy explanation of what a PCA is and how to read it

# Part B — Decided and applied on 2026-11-27 (items 10–15), in the order students meet them

## Act IV — Observatory Deck: the statistics by hand

All four rooms use the full run's count table of seven tubes; tube 6 stays aside (ADR-0021). Each step is an R script with blanks, and each lights a segment of the Observatory floor line.

### 10. The Sieve: which genes count as measured? (LO14, LO17) — new

**Brief:** Tally introduces the filter. A question asks what a test can say about a gene with 0, 0, 1, 0, 2, 0 and 0 reads. A page gives the rule (keep a gene when at least *s* tubes have at least *a* reads) and names the same step in nf-core/differentialabundance, `CUSTOM_MATRIXFILTER`. The student runs `keep <- rowSums(counts >= 10) >= 3`, then answers why *s* is the size of the smallest group (three sensitive tubes against four resistant). The kept genes become the enrichment background. About 6 minutes. **Extra:** the guide page "Why not ask for every sample?" It repeats the smallest-group reason and adds that DESeq2 already sets aside low-count genes when it adjusts p-values, so the filter mainly makes the table smaller and says which genes count as measured. (The pipeline manual's filter options are in item 14.) [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml)

- [x] Keep brief: the station's question already covers the smallest group.
- [ ] Include the extra page.
- [ ] Middle ground: drop the page, and add its DESeq2 sentence to one of the guide's class pages.

**My notes / wording:**

> 

### 11. The Oracle: teach normalisation before running the script (LO12, LO14, LO15) — was item 10

**Brief:** The Oracle takes the sifted table and asks which pipeline output DESeq2 needs (the counts, not TPM). The guide covers the job, the three calls, the design formula and how to read `summary(res)`. The script accepts one design, `~ line + batch + condition`; any other is refused before R runs (ADR-0024). After the run, a table gives the genes at padj < 0.05 for all four designs (class split: 369, 677, 925 and 2,459 since DESeq2 fits the Sieve's table; 374, 681, 926 and 2,436 when you ticked). The question asks which design a scientist should choose. The course map's 14 minutes date from the two-run station, so it is probably shorter now. **Extra:** a page on size factors, the sequencing-depth scene and the 100-versus-200-reads question. The guide repeats the scene and adds "What DESeq() does, in order" (size factors, dispersion, the negative-binomial model, the Wald test). The manual adds `lfcShrink()`. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

LO14 covers size-factor normalisation, dispersion, and the negative-binomial count model. Place that explanation before students run the R script. Today the route defines dispersion in one bullet of the guide ("Reading summary(res)"); size factors and the model are only in Advanced.

- [ ] Keep the station brief and specify the required pre-script LO14 lesson in the notes, such as a worked example you lead.
- [x] Include the deeper explanation and the question.
- [ ] Middle ground: show sequencing depth once to explain size factors, keep the question, and add a short pre-script page on dispersion and the negative-binomial count model. Keep `lfcShrink()` in the DESeq2 manual.

`lfcShrink()` and the students' script: your note on open-decisions B5 caps the volcano's axis instead of shrinking, so the script stays without shrinkage. These options only decide whether the manual mentions the function.

**My notes / wording:**

> 

### 12. The Volcano: the FDR, the cut-offs and the plot (LO16) — was item 11

**Brief:** The FDR is taught here now (there is no FDR Gate). A question asks how many of 20,000 unchanged genes would still have p < 0.05; a page introduces padj and the FDR; the FDR scene names Benjamini–Hochberg; a question asks what 200 genes at padj < 0.05 mean. Then the two cut-offs, with the pipeline's names (`differential_max_qval` 0.05; `differential_min_fold_change` 2, so |log2FC| ≥ 1), a page on effect size and evidence, the guide, and the script (`padj_cut`, `lfc_cut`, `aes(x = log2FoldChange, y = -log10(padj))`). A question compares two example genes, and the last page turns the plot into the list for the Pathway Gardens. About 14 minutes. **Extra:** the scene "Building a volcano plot" (4 steps, after the example-genes question) and the guide page "Genes that are missing from the plot". [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Scenes](../../app/packages/content/data/microscope.yaml)

Before you choose: with the required design on the class split, no gene is missing from the plot. DESeq2's summary lists 0 outliers and 0 low-count genes among the 13,867 the Sieve keeps (still true since DESeq2 fits the Sieve's table, ADR-0018; when you ticked, it fitted 14,171). The missing-genes page explains something students won't see in their own plot. The x-axis is open-decisions B5.

- [ ] Keep brief.
- [ ] Include the scene and the missing-genes page.
- [x] Middle ground: include the scene; drop the missing-genes page, since no gene is missing in the class data.

**My notes / wording:**

> 

### 13. Pathway Gardens: choose the background and weigh evidence (LO17) — was item 12

**Brief:** A page ("A list is not an answer"), the guide (the job, counting with an example, four rules, from idea to code), and `03_enrichment.R` with three blanks: the gene list (up, then down), `universe = tested` (the Sieve's list) and `pAdjustMethod = "BH"`. The chart shows the top 10 GO terms of each list with the totals (class split: up, 253 genes and 111 terms; down, 271 genes and 16 terms; open-decisions B6). A question asks what a report can say about "epidermal growth factor receptor signaling pathway" in the up list. About 11 minutes. **Extra:** two questions, one on all human genes versus the tested genes as background, the other on Process A (19 genes, 3.6 times more than expected, padj 0.002) versus Process B (3 genes, 12 times, padj 0.04). The guide page "Reading the result with care" warns about overlapping terms and small terms with a large fold enrichment. The manual adds `minGSSize` / `maxGSSize`. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

Two things to know before you choose:

- The background is already taught in the route: the Sieve's last page says the kept genes become the background, and the student types `universe = tested`. The background question would test a step they have just done.

- The script uses clusterProfiler's `enrichGO`. ADR-0019 (your decision 5) says the hand step uses g:Profiler, as the pipeline does; the course map says so too. Open-decisions Part C proposes correcting the docs to clusterProfiler. Please say which you want; `minGSSize` / `maxGSSize` are clusterProfiler's names.

- [ ] Keep brief.

- [x] Include both questions, the caution page and the term-size option.

- [ ] Middle ground: keep the Process A versus B question (the route does not yet test how to weigh a result); turn the caution page into one note beside the chart; drop the background question and the term-size option.

**My notes / wording:**

> 

## Act IV — Command Deck: the second launch and the ending

### 14. The second launch and the full results (LO15–LO18) — was item 13

**Brief:** Back at the Launch Bay after the MultiQC Room: a page ("Four scripts, one comparison"), the guide, then two files. `contrasts.csv` must name `line;batch` in `blocking` (ADR-0024); `de_params.yaml` has three blanks (the contrasts file, the count table, the annotation). The launch replays the real nf-core/differentialabundance 2.0.0 run (13 tasks), and the right panel lights. A question checks the contrasts row. About 11 minutes. Then the results, about 8 minutes: the files of the analyses done by hand open the by-hand results in the pipeline's format (the results and filtered tables, size factors, normalised counts, the volcano), and the other files show their name and size only (your decision of 2026-11-26). Dr. Vega names Genes A–C (EGFR, SDHB, PMEL), the student finds the seven genes, and a question asks what the pipeline's single g:Profiler list can find that two lists miss. **Extra:** three lines of the pipeline manual: `filtering_min_abundance` / `filtering_min_samples`, `deseq2_shrink_lfc`, and `differential_min_fold_change` / `differential_max_qval`. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

The old item 13 asked whether to explain why the pipeline's numbers can differ from the hand-run scripts. You settled that on 2026-11-26: the game presents them as the same, and the measured differences are in GitHub issue #5. So that choice is gone.

Before you choose: `de_params.yaml` does not set the filter, so the recorded run used the defaults, and the replay prints them (`filtering_min_abundance : 1`, `filtering_min_samples : 1.0`). The Sieve taught 10 reads in 3 tubes and says the pipeline applies the same rule. The cut-offs agree: the defaults are the Volcano's 0.05 and 2.

- [ ] Keep brief: the params file stays as it is, and the three lines leave the manual.
- [ ] Include the extra: the three lines go into the class manual, and `de_params.yaml` gets the Sieve's two numbers as blanks to fill. The run must be recorded again with them (2 min 45 s), then `de_run.json` and the content tests rebuilt. Note that `deseq2_shrink_lfc` describes a step the hand script does not take (B5).
- [x] Middle ground: add the Sieve's two numbers to `de_params.yaml` as blanks (the same new recording), keep the filter and cut-off lines in the manual, and drop `deseq2_shrink_lfc`.

**My notes / wording:**

> 

### 15. Final scene: how much signalling detail? (LO17) — was item 14

**Brief:** Follow the EGFR → RAS → CRAF bypass. **Extra:** Note that intervening adaptor proteins and RAF pairs are left out of the drawing. [Scene](../../app/packages/content/data/microscope.yaml)

Unchanged since v0.4. The ending now also has Dr. Vega's pages "What is invented, what is real", "Blocking two proteins" and "The Master Launch Key" (an information page; the key prop was removed). Only the detail line is Advanced.

- [x] Keep the pathway-level explanation.
- [ ] Add the molecular caveat to the visible explanation.
- [ ] Middle ground: say the arrows summarise several molecular steps without naming the missing components.

**My notes / wording:**

> 

# Noticed while updating (not choices: tick to have them fixed)

- [x] The second launch's guide is titled "The second pipeline: your three scripts, automated" and says "You ran three scripts by hand"; the end-of-run line says "the work of your three…". The station page says "Four scripts": the Sieve's is the fourth (`guides.yaml`, `ui.yaml`). 

**My notes / wording:** fix this

- [ ] The course map's Act IV walk-through still describes the old Oracle ("`~ condition`, then add `line`, then the kit; compare"). Its table row is current (ADR-0024).

**My notes / wording:** fix this

# Already collapsed in dev (before this worksheet)

- **BRAF introduction:** kept the captions and the fictional-drug wording; removed three side notes that reiterate or extend the same scene without changing the task.
- **PCR:** one caption preserves the fourfold example and the caveat that real fragments can amplify at different rates.
- **Sequencing:** kept one explanation for strand landing, cluster growth, strand removal and Read 2. The more substantial differences are in item 3.
- **FDR:** put the Benjamini–Hochberg name directly in the adjustment caption instead of a separate view. The FDR scene is now at the Volcano (item 12).
- **FastQC command reference:** kept the report-file explanation; removed the optional zip-extraction flag from this brief manual. `--threads` is still in the detailed reference; with item 4 at "Keep brief", it goes when the toggle is retired.
