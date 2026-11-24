# The detailed route: what Advanced adds, challenge by challenge

> Generated 2026-11-24 by `app/tools/content-report/advanced_route.py` from the content files (`app/packages/content/data/`). Do not edit by hand: rerun the script after content changes.

In class the game runs on the **class route** ("Simple"). The **Simple / Advanced** switch (Lab Notebook, guides, Microscope and manual pages) turns on the **detailed route** for students who want more after class. Advanced adds:

- **extra steps** in a challenge (pages, questions, scenes, charts marked `advanced`), which Simple skips;
- **extra guide pages** inside the illustrated guides;
- a **detail line** under some Magic Microscope captions;
- **"Going deeper" guides** offered beside a console (after-class reading);
- **optional console commands** (for example building an index yourself), never needed to finish a station;
- **more options** on the tool manual pages.

## Overview

| Part | Challenge | Extra steps | Extra guide pages | Microscope detail lines | Console extras |
|---|---|---|---|---|---|
| Act I | Welcome aboard (`docking_vega`) | 0 | 0 | 6 | 0 |
| Act I | The experimental design (`briefing_allocation`) | 0 | 0 | 0 | 0 |
| Act I | Building the library (`library_liga`) | 1 | 0 | 2 | 0 |
| Act I | Amplifying the library (`pcr_polly`) | 0 | 0 | 1 | 0 |
| Act I | Sequencing by synthesis (`sequencing_lumen`) | 0 | 0 | 9 | 0 |
| Act II | Your reads have landed (`launch_bay`) | 0 | 0 | 0 | 0 |
| Act II | FastQC, by hand (`qc_console`) | 4 | 0 | 1 | 1 |
| Act II | Trim Galore, by hand (`trim_console`) | 3 | 1 | 1 | 1 |
| Acts III–IV | STAR, by hand (`align_console`) | 0 | 3 | 6 | 4 |
| Acts III–IV | Salmon, by hand (`salmon_salma`) | 1 | 5 | 2 | 5 |
| Acts III–IV | Teach the Flow Engine (`flow_engine`) | 0 | 2 | 0 | 1 |
| Acts III–IV | The whole experiment at once (`control_room`) | 1 | 0 | 0 | 0 |
| Acts III–IV | DESeq2, by hand (`oracle`) | 3 | 2 | 0 | 1 |
| Acts III–IV | The FDR Gate (`fdr_wardens`) | 0 | 0 | 1 | 0 |
| Acts III–IV | The volcano plot, by hand (`volcano`) | 1 | 1 | 0 | 0 |
| Acts III–IV | Enrichment, by hand (`pathway_gardens`) | 2 | 1 | 0 | 1 |
| Acts III–IV | Teach the Flow Engine, again (`flow_engine_de`) | 0 | 1 | 0 | 1 |
| Acts III–IV | The Council Chamber (`council`) | 0 | 0 | 1 | 0 |

## Act I — Bench Deck

### Welcome aboard

`docking_vega`

**Microscope detail lines — BRAF, the stuck switch, and the drug that blocks it**:

- step 1: Active ERK can signal to proteins in the nucleus that regulate how much RNA these genes make.
- step 2: The outline represents how the mutation favours an active form of BRAF.
- step 4: HXS-6014 is invented for this game. It acts like the real BRAF blockers vemurafenib, dabrafenib and encorafenib. The drug does not repair the mutation.

**Microscope detail lines — The question: which genes change, and by how much?**:

- step 1: The experiment is invented (a simulated dataset) — two melanoma cell lines, each grown as two dishes of sensitive and two of resistant cells. The drawing shows one dish of each.
- step 3: The copy counts in the drawing illustrate the pattern in the simulated dataset. You will learn the names of Genes A, B and C at the Volcano.
- step 7: In this dataset, 13,780 genes have enough reads to be compared between the two conditions. The Microscope drew three of them.

### The experimental design

`briefing_allocation` · completes `alloc`

No detailed-route material: Simple and Advanced are the same here.

### Building the library

`library_liga` · completes `ligation`

**Extra steps (Advanced only):**

- Info page — Liga: **Which strand?**: Stranded kits build that second strand with dUTP, a marked DNA building block, so the library remembers which strand the RNA came from. Both our kits work this way.

**Microscope detail lines — From RNA to double-stranded cDNA**:

- step 3: The copy is complementary to the RNA, where the RNA has A the DNA has T, and it runs the other way (its 3′ end lies at the RNA's 5′ end).
- step 4: The enzyme RNase H nicks the RNA. A leftover RNA piece primes DNA polymerase I, which builds the second strand and replaces the other RNA pieces as it goes. The piece it started from stays until the …

### Amplifying the library

`pcr_polly` · completes `pcr`

**Microscope detail lines — PCR, cycle by cycle**:

- step 5: The drawing starts with the Gene A counts from the sample comparison. In real PCR, different fragments may amplify at different rates.

### Sequencing by synthesis

`sequencing_lumen` · completes `fastq`

**Microscope detail lines — Sequencing by synthesis**:

- step 1: The flow cell carries two kinds of oligo. One pairs with the P7 end of a library strand, the other with its P5 end.
- step 2: The copy is built from the oligo, so it is fixed to the surface. The strand that landed was only paired with its oligo. Repeated copying across such bridges is called bridge amplification.
- step 3: Every new strand is built from an oligo, so it stays fixed to the surface. Copies of both strands form.
- step 4: The strands that stay are all fixed by their P7 end. The strands that were cut away are rebuilt later, for Read 2.
- step 7: In a paired-end run, each cluster that passes filtering can give one read pair. The number shown is for your eight libraries.
- step 9: Each strand bridges again to rebuild its partner, and the original is cut away. The purple Read 2 primer then reads the new strand.

**Microscope detail lines — One run, many samples: sorting reads by index**:

- step 1: Unique dual indexes: for HM27_sensitive_rep1, index 1 is CCGCGGTT and index 2 AGCGCTAG (UDI0001). The read names show index 2 as CTAGCGCT, its reverse complement: this type of sequencer reads it …
- step 3: On most instruments, index 1 is read with its own primer on the same strand as Read 1, and index 2 from the other adapter. Then Read 2 is read on the rebuilt complementary strand, starting from the …
- step 4: On newer, patterned flow cells, 0.1–2% of reads can carry the index of another sample (index hopping). With two indexes per library, each unique to one sample, software can discard those reads. Our …

## Act II — Launch Bay to Trimming Mill

### Your reads have landed

`launch_bay` · completes `reads`

No detailed-route material: Simple and Advanced are the same here.

### FastQC, by hand

`qc_console` · completes `qc`

**Extra steps (Advanced only):**

- Chart: fastqc
- Question — Phred: Sequence Duplication Levels warns or fails in the healthy files too, but your practice file, 200,000 reads of tube 1, passes. What is the most likely reason?
- Question — Phred: Most positions stay above Q30, with a small drop towards the end of the read. What does that tell you?
- Question — Phred: In every report, FastQC's "Per base sequence content" module flags the first bases of the reads (a fail for read 1, a warning for read 2), because their A/C/G/T are …

**Microscope detail lines — How to read a FastQC report**:

- step 3: The box spans the 25% to 75% points, the white line (black in FastQC's own report) the 10% to 90% points. Here all four are Q37 at every position, so no line shows. A few lower scores pull the blue …

**At the console:**

- manual **FastQC**, Advanced shows 2 more option(s): `--threads N`, `--noextract`

### Trim Galore, by hand

`trim_console` · completes `trim`

**Extra steps (Advanced only):**

- Magic Microscope scene **Trimming the reads** (4 steps)
- Question — Cutter: Your report says "Reads with adapters: 74,214 (37.1%)". Yet only 5,659 of the 200,000 reads (2.8%) contain the full adapter start. Why does Trim Galore report so many?
- Decision — Cutter: Real numbers from the nf-core test data: a quality cutoff of 20 discarded 0.43% of read pairs as too short; a cutoff of 30 discarded 5.73%. Which cutoff would you …

**Extra pages in the guides of this challenge:**

- guide **Trim Galore: cut what is not biology**: extra page **Reading the real report** — Practice run: 200,000 read pairs in; 7 pairs removed as too short. Reads with adapters: 37.1% of read 1. That sounds alarming, but 47,066 …

**Microscope detail lines — Adapter read-through**:

- step 2: The adapter the read runs into is the Read 2 site (purple), the part of the adapter next to the insert. Every read-through read of a TruSeq-type library carries the same 13 letters there.

**At the console:**

- manual **Trim Galore**, Advanced shows 2 more option(s): `--stringency N`, `--adapter SEQ`

## Acts III–IV — Flow Deck and Observatory Deck

### STAR, by hand

`align_console` · completes `align`

**Extra pages in the guides of this challenge:**

- guide **STAR: find where each read came from**: extra page: Microscope scene **How STAR finds a spliced read**
- guide **STAR: find where each read came from**: extra page: Microscope scene **From genome positions to transcripts**
- guide **STAR: find where each read came from**: extra page **What nf-core/rnaseq adds to the command**

**Microscope detail lines — Reads find their place**:

- step 4: In the star_salmon route of nf-core/rnaseq, Salmon uses STAR's alignments to estimate the reads of each transcript; the pipeline then sums the transcripts of each gene.

**Microscope detail lines — How STAR finds a spliced read** (the scene itself is Advanced only):

- step 2: With the sorted index this is fast: the halving search simply continues letter by letter until no row agrees any more. Here the match covers genome positions 2,150 to 2,200.
- step 5: A mismatch also ends an exact match: STAR starts again after it and stitches the pieces while the alignment stays good enough. Searching this way, STAR also finds splices that are not in the …

**Microscope detail lines — From genome positions to transcripts** (the scene itself is Advanced only):

- step 3: E2 starts at genome position 2,001, so the read starts 149 letters into E2. In T1 the 400 letters of E1 come first: 149 + 400 + 1 = 550.
- step 4: Each record carries two tags: NH, how many records the read has, and HI, which one this is. This read fits only T1: the toy gene's other transcripts, T2 and T3, do not contain E2.
- step 5: In this game's practice run, STAR placed 98.60% of 199,993 read pairs in exactly one place and counted 115,727 splices, nearly all annotated. Simulated reads come from annotated transcripts, so they …

**At the console:**

- optional command (not needed to finish): **Build a STAR index yourself.**
- "Going deeper" guide **Going deeper: how STAR's index is built and used** (6 pages: Why this is extra, Microscope: Why aligners need an index, Microscope: Building STAR's index: sort every position, Microscope: Using the index: halve until found, Microscope: Known junctions are built into the index, The command: build the index)
- "Going deeper" guide **The reference: three files from one release** (4 pages: Three files, One release, From link to file, Which file, exactly?)
- manual **STAR**, Advanced shows 8 more option(s): `--runMode MODE`, `--genomeFastaFiles FILE`, `--sjdbGTFfile FILE`, `--sjdbOverhang N`, `--twopassMode Basic`, `--outFilterMultimapNmax N`, `--alignSJDBoverhangMin N`, `--outSAMstrandField intronMotif`

### Salmon, by hand

`salmon_salma` · completes `quant`

**Extra steps (Advanced only):**

- Question — Salma: The optional strand check (strandcheck/lib_format_counts.json) counted 9,567 fragments with read 1 on the sense strand (ISF) and 197,875 on the opposite strand (ISR). …

**Extra pages in the guides of this challenge:**

- guide **Salmon: from alignments to counts**: extra page: Microscope scene **Which strand? Let Salmon find out**
- guide **Salmon: from alignments to counts**: extra page: Microscope scene **Sharing the reads that fit several transcripts**
- guide **Salmon: from alignments to counts**: extra page: Microscope scene **Longer genes, more reads**
- guide **Salmon: from alignments to counts**: extra page **Checking the library type yourself** — Salmon can map the reads with its own index and report the library type without counting. In the practice run 197,875 fragments had read 1 …
- guide **Salmon: from alignments to counts**: extra page **Three details of the pipeline** — Decoys: nf-core/rnaseq also puts the genome into Salmon's index, so a read that fits the genome better than any transcript is dropped. No …

**Microscope detail lines — Which strand? Let Salmon find out** (the scene itself is Advanced only):

- step 4: nf-core/rnaseq does this check itself when the samplesheet says strandedness auto: it maps 1 million read pairs with Salmon, applies these thresholds (0.8 and 0.1), then gives the real run the …

**Microscope detail lines — Sharing the reads that fit several transcripts** (the scene itself is Advanced only):

- step 6: In this game's real practice run, Salmon sorted 195,760 fragments into 70,544 buckets (equivalence classes). NumReads in quant.sf has decimals because shared fragments are split between transcripts.

**At the console:**

- optional command (not needed to finish): **Find out the library type yourself: which strand do the reads come from?**
- optional command (not needed to finish): **Build a Salmon index yourself.**
- "Going deeper" guide **Going deeper: Salmon's index, a dictionary of words** (3 pages: Microscope: Salmon's index: a dictionary of words, Two indexes, two questions, The command: build the index)
- "Going deeper" guide **The reference: three files from one release** (4 pages: Three files, One release, From link to file, Which file, exactly?)
- manual **Salmon**, Advanced shows 4 more option(s): `--transcripts FILE`, `--kmerLen K`, `--decoys FILE`, `--geneMap FILE`

### Teach the Flow Engine

`flow_engine` · completes `auto`

**Extra pages in the guides of this challenge:**

- guide **Nextflow: the same commands, for every sample**: extra page **What the pipeline also does** — Checks every FASTQ file for errors, sorts and indexes the BAM files, marks duplicates. Runs alignment quality checks (RSeQC, Qualimap, …
- guide **Nextflow: the same commands, for every sample**: extra page **Running again: -resume** — Every task's result is kept in the work folder. With -resume, Nextflow reuses a task when its inputs and command are unchanged, and runs …

**At the console:**

- manual **Nextflow + nf-core/rnaseq**, Advanced shows 2 more option(s): `extra_trimgalore_args: TEXT`, `star_index: / salmon_index: PATH`

### The whole experiment at once

`control_room` · completes `pca`

**Extra steps (Advanced only):**

- Question — Dr. Vega: Kit B samples show more duplicate reads. A colleague blames too many PCR cycles. What mainly drives duplication in RNA-seq?

### DESeq2, by hand

`oracle` · completes `design`

**Extra steps (Advanced only):**

- Info page — The Oracle of Dispersion: **First, fair comparisons**: Samples are sequenced to different depths. DESeq2 first computes a size factor for each sample, so that a gene's counts can be compared fairly between samples.
- Magic Microscope scene **Sequencing depth** (3 steps)
- Question — The Oracle of Dispersion: Sample B was sequenced twice as deeply as sample A. Gene X has 100 reads in A and 200 in B. After normalisation, gene X is…

**Extra pages in the guides of this challenge:**

- guide **DESeq2: which genes changed?**: extra page: Microscope scene **Sequencing depth**
- guide **DESeq2: which genes changed?**: extra page **What DESeq() does, in order** — Size factors: one number per sample that corrects for sequencing depth. Dispersion: how much each gene varies between replicates, …

**At the console:**

- manual **DESeq2 (R)**, Advanced shows 1 more option(s): `lfcShrink()`

### The FDR Gate

`fdr_wardens` · completes `fdr`

**Microscope detail lines — Twenty thousand tests**:

- step 3: The method is called Benjamini–Hochberg (BH).

### The volcano plot, by hand

`volcano` · completes `volcano`

**Extra steps (Advanced only):**

- Magic Microscope scene **Building a volcano plot** (4 steps)

**Extra pages in the guides of this challenge:**

- guide **The volcano plot: effect and evidence**: extra page **Genes that are missing from the plot** — DESeq2 gives no adjusted p-value to genes with very low counts or with an extreme sample. They cannot be placed. Pipelines usually plot …

### Enrichment, by hand

`pathway_gardens` · completes `enrich`

**Extra steps (Advanced only):**

- Question — Dr. Vega: A colleague runs the same test with all human genes as background and finds many more enriched processes. Which result do you trust?
- Question — Dr. Vega: Process A: 19 of your genes, 3.6 times more than expected, adjusted p 0.002. Process B: 3 of your genes, 12 times more than expected, adjusted p 0.04. Which deserves …

**Extra pages in the guides of this challenge:**

- guide **Enrichment: from a gene list to biology**: extra page **Reading the result with care** — Processes overlap: ten top terms can be the same thirty genes. A term with three genes can have a large fold enrichment and mean little. …

**At the console:**

- manual **clusterProfiler (R)**, Advanced shows 1 more option(s): `minGSSize / maxGSSize N`

### Teach the Flow Engine, again

`flow_engine_de` · completes `autode`

**Extra pages in the guides of this challenge:**

- guide **The second pipeline: your three scripts, automated**: extra page **Why its numbers differ from yours** — Not measured here: no full run of this pipeline was recorded. From its documentation: It drops genes with no reads, uses Salmon's gene …

**At the console:**

- manual **nf-core/differentialabundance**, Advanced shows 2 more option(s): `deseq2_shrink_lfc: true`, `differential_min_fold_change: / differential_max_qval: 2 / 0.05`

### The Council Chamber

`council` · completes `launchkey`

**Microscope detail lines — The bypass: a side road around the blocked BRAF**:

- step 3: Between EGFR and RAS sit adapter proteins, and RAF proteins work in pairs; the drawing leaves them out.
