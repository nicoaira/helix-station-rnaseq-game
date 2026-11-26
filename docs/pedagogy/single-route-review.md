> DRAFT v0.5 (2026-11-25) — instructor worksheet. A checked box records your choice. Items 1–9 are applied and committed (0a402ed, on `dev` and `main`); the science, pedagogy and lore reviews are in, their fixes applied, and `verify` plus the affected browser tests pass. "Keep brief" items change nothing yet: their Advanced material goes when the toggle is retired. Items 10–14 are still open.
>
> **ADR-0019 (2026-11-25) rebuilds Act IV**, so items 9–13 describe stations that are changing. Item 9's decision stands, but its station moves: the eight-sample QC, the PCA and leaving tube 6 out are now on the Command Deck screens, after the automated run (there is no Control Room). Items 10–13 describe the old Oracle, Volcano, Pathway Gardens and Council stations. They will be rewritten against the rebuilt stations (the Sieve, the Oracle, the Volcano with the FDR, g:Profiler with two lists, both launches on the Command Deck) before you choose; until then, leave them blank. Item 14 (the `bypass` scene) is unchanged.

# One route: what should students see?

Tick **one option per item** and use the notes for your wording. **Keep brief** starts from Simple. **Include the extra** brings the named Advanced material into the single route. **Middle ground** uses your wording or the shorter treatment described here.

Use the notes to say who sees an addition and where it goes. For a required player step or Director-led projector discussion, note the session, estimated extra minutes, and what it replaces, if anything. For optional reference, name the Notebook guide, manual, or other location.

The toggle stays in the `dev` build while you compare the choices. Once you've made them, we'll record the single route in an ADR and check the live timing in rehearsal.

Sources: [detailed-route inventory](advanced-route.md) (generated; reference only), [course outcomes](course-map.md), [science facts](../science/facts-ledger.md), [ADR-0007](../architecture/decisions/ADR-0007-manual-first-pipeline.md) and [ADR-0012](../architecture/decisions/ADR-0012-world-and-explanations-pass.md). Edit **this** file, not the generated inventory.

## Act I — From cells to reads

### 1. Welcome: make the simulated study explicit

**Brief:** Show one sensitive and one resistant dish and the illustrated counts for three genes. **Extra:** Explain that the study is simulated, with two cell lines and two cultures per condition in each; the drawings illustrate counts, and the gene identities are revealed later. The scene also gives the exact number of genes that pass the expression filter. [Scene](../../app/packages/content/data/microscope-samples.yaml)

- [x] Keep brief.
- [ ] Include the extra details in the scene.
- [ ] Middle ground: one sentence saying the data are simulated and the drawing is an illustration; leave the full sample design to the tube table and skip the exact gene count here.

**My notes / wording:**

> 

### 2. Liga: stranded preparation and second-strand chemistry (LO2)

**Brief:** Show how the two DNA strands are made. **Extra:** Add the dUTP page that explains how both game kits preserve strand information; the cDNA animation adds complementary orientation plus RNase H and DNA polymerase I. [Station](../../app/packages/content/data/sequences/act1.yaml) · [Scene](../../app/packages/content/data/microscope.yaml)

- [x] Keep brief; defer strandedness to Salmon.
- [ ] Include the dUTP page and the detailed cDNA captions.
- [ ] Middle ground: keep Liga brief and put a one-sentence explanation next to Salmon's library-type output, with the chemistry in the Notebook.

The current [ADR-0009](../architecture/decisions/ADR-0009-simulated-dataset.md) intentionally keeps the strandedness lesson out of class. Bringing it into the required route would change that decision.

**My notes / wording:**

> 

### 3. Lumen: what a cluster and the indexes represent (LO4)

**Brief:** Watch bridge amplification, base calling, Read 1, the index, and Read 2; then sort reads by their library indexes. **Extra:** Explain how the copy stays anchored, connect one passing cluster to one read pair, and show how the actual dual indexes appear in the FASTQ header. The detailed view also covers index-read orientation and index hopping. [Sequencing scene](../../app/packages/content/data/microscope.yaml) · [Demultiplexing scene](../../app/packages/content/data/microscope-samples.yaml)

- [x] Keep brief.
- [ ] Include the extra explanations.
- [ ] Middle ground: connect one passing cluster to one read pair and show the real header once; leave index hopping and orientation as optional reference.

**My notes / wording:**

> 

## Act II — Raw and trimmed reads

### 4. Phred: how much of the real FastQC report? (LO7, LO8)

**Brief:** Walk through FastQC, examine the sample reports and flag tube 6 for later investigation. **Extra:** Add a comparison chart and three questions: why the 200,000-read practice file looks less duplicated, how to interpret the high Phred scores and slight end drop, and why the first bases trigger a composition flag. The annotated boxplot gives the precise whisker/box percentiles; the manual adds `--threads`. [Station](../../app/packages/content/data/sequences/act2.yaml) · [Scene](../../app/packages/content/data/microscope.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [x] Keep brief; preserve the current flag-early, confirm-later workflow.
- [ ] Include the chart, all three questions, and the exact boxplot explanation. First fix the extra chart's provenance: it currently labels simulated-library figures as ENA reads.
- [ ] Middle ground: keep one check on why an expected red flag is not an exclusion rule, and keep the whisker explanation next to the plot; make the longer comparison optional.

**My notes / wording (chart / questions / manual):**

> Keep the question: Most positions stay above Q30, with a small drop towards the end of the read. What does that tell you?

### 5. Cutter: trim the reads or interpret the whole report? (LO9)

**Brief:** See the read-through animation, supply `--adapter`, run the tool, and open the trimmed FastQC report. **Extra:** Add a separate trimming animation, the real one-base-match example explaining why Trim Galore's adapter percentage is larger than the full-prefix percentage, and a Q20-versus-Q30 decision using real retention figures. The manual adds `--stringency`. [Station](../../app/packages/content/data/sequences/act2.yaml) · [Guide](../../app/packages/content/data/guides.yaml)

All three options keep the read-through animation, the `--adapter` task and the before/after report checks. LO9 also asks students to justify a trimming setting.

- [ ] Keep brief and ask students to justify the adapter setting using the report or read-through example.
- [x] Include the extra scene, both decisions and the report detail.
- [ ] Middle ground: keep the raw-versus-trimmed example and the Q20-versus-Q30 question. Put the one-base-match example in the Notebook's trimming guide.

**My notes / wording:**

> Remove this question.
> 
> Compare the two reports of read 1. "Per base sequence content" fails in both, for the first bases. After trimming there is something new: at the last position (100) not one read has an A. The adapter is AGATCGGAAGAGC. What happened?
> 
> Merge the extra scene with the first scene (as aditional steps). But I want to show some reads that have some clear 3' low quality (not all of them) and show the trimming in the 3 steps, first remove low quality and then adapters and then reads that end up being to small, like the one with TGCTCCCCTC. We dont necessarly need to show the real reads from our file...



## Act III — Alignment, counts, and pipeline QC

### 6. STAR: how far inside the aligner? (LO10, LO11)

**Brief:** Use matching reference files, see what alignment does, run STAR, and inspect its outputs. **Extra:** Show how STAR stitches a spliced read and translates alignments from genome to transcript coordinates; explain the additional nf-core options. The Advanced manual has eight more flags; the reference guide adds exact reference file choices. The existing optional index-building exercise and index animations can stay outside the required route. [Guides](../../app/packages/content/data/guides.yaml) · [STAR scenes](../../app/packages/content/data/microscope-star.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [ ] Keep brief.
- [x] Include both extra scenes and the additional nf-core settings.
- [ ] Middle ground: show one spliced-read animation and explain why there are two BAMs; leave index internals, extra flags and exact file choices as reference.

**My notes / wording (spliced read / two BAMs / reference / flags):**

> Remove the "What nf-core/rnaseq adds to the command"
> 
> 

### 7. Salmon: strandedness, ambiguous reads, and length (LO11)

**Brief:** Follow STAR's transcript alignments into Salmon and use estimated counts. **Extra:** Animations show how Salmon infers strand, shares evidence between transcripts, and corrects for effective length. A slide and station question interpret the optional strand-check run. Another slide covers decoys, annotation and the pipeline; the manual adds index and pipeline flags. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Scenes](../../app/packages/content/data/microscope-index.yaml)

- [ ] Keep brief.
- [x] Include all three scenes, the strand-check slide and question, and the pipeline detail.
- [ ] Middle ground: show why the strand check matters and one example of shared reads; keep the full strand-check command, effective-length derivation and decoy detail optional.

**My notes / wording (strand / shared reads / length / pipeline):**

> I also want to explain what an isoform is and that we can also get the gene level quantification.

### 8. Flow Engine: extra processes and `-resume` (LO7, LO18)

**Brief:** Prepare a samplesheet and parameters, then launch the combined pipeline. **Extra:** Explain checks and outputs not run by hand, and show when `-resume` reuses tasks. The manual adds overrides for trimming and prebuilt indexes. [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [ ] Keep brief.
- [x] Include both slides and the optional settings in the main reference.
- [ ] Middle ground: keep a short `-resume` example and point to MultiQC for the extra results; leave the overrides in optional reference.

**My notes / wording:**

> Remove the Which file, exactly? slide 
> 
> Remove the "spreadsheet programs set to Spanish or Catalan save CSV with semicolons (;), which nf-core/rnaseq rejects."

### 9. Control Room: explain duplication as well as excluding tube 6 (LO13)

**Brief:** Compare eight-sample QC and PCA, decide to exclude tube 6, then inspect the seven-sample PCA. **Extra:** Ask why Kit B has more duplicates. The question addresses how kit differences can affect duplication and is separate from the tube 6 exclusion decision. [Station](../../app/packages/content/data/sequences/act34.yaml)

- [ ] Keep brief.
- [x] Include the Kit B duplication question.
- [ ] Middle ground: show the Kit A and Kit B duplication values for the QC-passing libraries on the Control Room projector before opening the eight-sample PCA. Ask what could explain the difference.

**My notes / wording:**

> Also, add an easy explanation of what a PCA is and how to read it

## Act IV — Differential expression and interpretation

### 10. DESeq2: teach normalisation before running the script (LO14, LO15)

**Brief:** Choose and use the design, then run the script. **Extra:** Introduce size factors, show the sequencing-depth animation, and ask the 100-versus-200-read question. The guide repeats the animation and adds an overview of size factors, dispersion, the model and the test. The manual adds `lfcShrink()`. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

LO14 covers size-factor normalisation, dispersion, and the negative-binomial count model. Place that explanation before students run the R script.

- [ ] Keep the station brief and specify the required pre-script LO14 lesson in the notes, such as a Director-led worked example.
- [ ] Include the deeper explanation and the question.
- [ ] Middle ground: show sequencing depth once to explain size factors, keep the question, and add a short pre-script page on dispersion and the negative-binomial count model. Keep `lfcShrink()` in the DESeq2 manual.

**My notes / wording:**

> 

### 11. Volcano: build the plot and explain missing genes (LO16)

**Brief:** Read change and adjusted p-value from the axes, run the script, and interpret the resulting plot. **Extra:** An animation constructs a volcano plot one decision at a time. The guide also explains why genes without adjusted p-values do not appear. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml)

- [ ] Keep brief.
- [ ] Include both the animation and missing-genes explanation.
- [ ] Middle ground: include the missing-genes caveat as a short plot note; keep the animation optional.

**My notes / wording:**

> 

### 12. Enrichment: choose the background and weigh evidence (LO17)

**Brief:** Run enrichment and interpret what the result says about the study. **Extra:** Two questions contrast using all human genes versus tested genes as the background, and a large enrichment ratio based on just three genes versus stronger evidence from more genes. A slide warns about overlapping terms and the manual covers term-size limits. [Station](../../app/packages/content/data/sequences/act34.yaml) · [Guide](../../app/packages/content/data/guides.yaml)

- [ ] Keep brief.
- [ ] Include both questions, the caution slide and the term-size option.
- [ ] Middle ground: keep the background question; turn the overlapping-terms and small-hit-count examples into a single note by the results.

**My notes / wording:**

> 

### 13. Automated differential expression: flag differences from the hand-run scripts (LO18)

**Brief:** Launch the second pipeline as an automation exercise. **Extra:** Explain why the real pipeline's defaults can change results (filtering, summarisation, shrinkage, report thresholds). This game does not have a recorded full run of that pipeline to show as measured output. [Guide](../../app/packages/content/data/guides.yaml) · [Manual](../../app/packages/content/data/manuals.yaml)

- [ ] Keep brief, with the existing provenance notice.
- [ ] Include the full comparison and extra configuration options.
- [ ] Middle ground: retain a short warning that pipeline defaults can differ from the hand-run scripts; keep particular settings in the manual.

**My notes / wording:**

> 

### 14. Final scene: how much signalling detail? (LO17)

**Brief:** Follow the EGFR → RAS → CRAF bypass. **Extra:** Note that intervening adaptor proteins and RAF pairs are left out of the drawing. [Scene](../../app/packages/content/data/microscope.yaml)

- [ ] Keep the pathway-level explanation.
- [ ] Add the molecular caveat to the visible explanation.
- [ ] Middle ground: say the arrows summarise several molecular steps without naming the missing components.

**My notes / wording:**

> 

## Already collapsed in dev

- **BRAF introduction:** kept the captions and the fictional-drug wording; removed three side notes that reiterate or extend the same scene without changing the task.
- **PCR:** one caption preserves the fourfold example and the caveat that real fragments can amplify at different rates.
- **Sequencing:** kept one explanation for strand landing, cluster growth, strand removal and Read 2. The more substantial differences are in item 3.
- **FDR:** put the Benjamini–Hochberg name directly in the adjustment caption instead of a separate view.
- **FastQC command reference:** kept the report-file explanation; removed the optional zip-extraction flag from this brief manual. `--threads` is still available in the existing detailed reference until item 4 is decided.
