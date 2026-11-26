# The detailed route: what Advanced adds, challenge by challenge

> Generated 2026-11-26 by `app/tools/content-report/advanced_route.py` from the content files (`app/packages/content/data/`). Do not edit by hand: rerun the script after content changes.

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
| Act I | Welcome aboard (`docking_vega`) | 0 | 0 | 3 | 0 |
| Act I | The sample tubes (`briefing_allocation`) | 0 | 0 | 0 | 0 |
| Act I | Building the library (`library_liga`) | 1 | 0 | 2 | 0 |
| Act I | Amplifying the library (`pcr_polly`) | 0 | 0 | 0 | 0 |
| Act I | Sequencing by synthesis (`sequencing_lumen`) | 0 | 0 | 5 | 0 |
| Act II | Your reads have landed (`launch_bay`) | 0 | 0 | 0 | 0 |
| Act II | FastQC, by hand (`qc_console`) | 3 | 0 | 1 | 1 |
| Act II | Trim Galore, by hand (`trim_console`) | 0 | 0 | 0 | 0 |
| Acts III–IV | STAR, by hand (`align_console`) | 0 | 0 | 0 | 4 |
| Acts III–IV | Salmon, by hand (`salmon_salma`) | 0 | 0 | 0 | 5 |
| Acts III–IV | The Sieve, by hand (`sieve`) | 0 | 1 | 0 | 1 |
| Acts III–IV | DESeq2, by hand (`oracle`) | 3 | 2 | 0 | 1 |
| Acts III–IV | The cut-offs and the volcano plot, by hand (`volcano`) | 1 | 1 | 0 | 0 |
| Acts III–IV | Enrichment, by hand (`pathway_gardens`) | 2 | 1 | 0 | 1 |
| Acts III–IV | Teach the Flow Engine (`flow_engine`) | 0 | 0 | 0 | 0 |
| Acts III–IV | The whole experiment at once (`control_room`) | 0 | 0 | 0 | 0 |
| Acts III–IV | Teach the Flow Engine, again (`flow_engine_de`) | 0 | 1 | 0 | 1 |
| Acts III–IV | The full results (`results`) | 0 | 0 | 0 | 0 |
| Acts III–IV | Back to the oncology team (`finale`) | 0 | 0 | 1 | 0 |

## Act I — Bench Deck

### Welcome aboard

`docking_vega`

**Microscope detail lines — The question: which genes change, and by how much?**:

- step 1: The experiment is invented (a simulated dataset) — two melanoma cell lines, each grown as two dishes of sensitive and two of resistant cells. The drawing shows one dish of each.
- step 3: The copy counts in the drawing illustrate the pattern in the simulated dataset. You will learn the names of Genes A, B and C at the Volcano.
- step 7: In this dataset, 14,171 genes have enough reads to be compared between the two conditions. The Microscope drew three of them.

### The sample tubes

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

No detailed-route material: Simple and Advanced are the same here.

### Sequencing by synthesis

`sequencing_lumen` · completes `fastq`

**Microscope detail lines — Sequencing by synthesis**:

- step 2: The copy is built from the oligo, so it is fixed to the surface. The strand that landed was only paired with its oligo. Repeated copying across such bridges is called bridge amplification.
- step 7: In a paired-end run, each cluster that passes filtering can give one read pair. The number shown is for your eight libraries.

**Microscope detail lines — One run, many samples: sorting reads by index**:

- step 1: Unique dual indexes: for HM27_sensitive_rep1, index 1 is CCGCGGTT and index 2 AGCGCTAG (UDI0001). The read names show index 2 as CTAGCGCT, its reverse complement: this type of sequencer reads it …
- step 3: On most instruments, index 1 is read with its own primer on the same strand as Read 1, and index 2 from the other adapter. Then Read 2 is read on the rebuilt complementary strand, starting from the …
- step 4: On newer, patterned flow cells, 0.1–2% of reads can carry the index of another sample (index hopping). With two indexes per library, each unique to one sample, software can discard those reads. Our …

## Act II — FASTQ Intake to Trimming Mill

### Your reads have landed

`launch_bay` · completes `reads`

No detailed-route material: Simple and Advanced are the same here.

### FastQC, by hand

`qc_console` · completes `qc`

**Extra steps (Advanced only):**

- Chart: fastqc
- Question — Phred: Sequence Duplication Levels warns or fails in the healthy files too, but your practice file, 2,000,000 reads of tube 1, passes. What is the most likely reason?
- Question — Phred: In every report, FastQC's "Per base sequence content" module flags the first bases of the reads (a fail for read 1, a warning for read 2), because their A/C/G/T are …

**Microscope detail lines — How to read a FastQC report**:

- step 3: The box spans the 25% to 75% points, the white line (black in FastQC's own report) the 10% to 90% points. Low-quality tails near the 3′ end pull the blue mean below the red median.

**At the console:**

- manual **FastQC**, Advanced shows 1 more option(s): `--threads N`

### Trim Galore, by hand

`trim_console` · completes `trim`

No detailed-route material: Simple and Advanced are the same here.

## Acts III–IV — Flow Deck and Observatory Deck

### STAR, by hand

`align_console` · completes `align`

**At the console:**

- optional command (not needed to finish): **Build a STAR index yourself.**
- "Going deeper" guide **Going deeper: how STAR's index is built and used** (6 pages: Why this is extra, Microscope: Why aligners need an index, Microscope: Building STAR's index: sort every position, Microscope: Using the index: halve until found, Microscope: Known junctions are built into the index, The command: build the index)
- "Going deeper" guide **The reference: three files from one release** (3 pages: Three files, One release, From link to file)
- manual **STAR**, Advanced shows 4 more option(s): `--runMode MODE`, `--genomeFastaFiles FILE`, `--sjdbGTFfile FILE`, `--sjdbOverhang N`

### Salmon, by hand

`salmon_salma` · completes `quant`

**At the console:**

- optional command (not needed to finish): **Find out the library type yourself: which strand do the reads come from?**
- optional command (not needed to finish): **Build a Salmon index yourself.**
- "Going deeper" guide **Going deeper: Salmon's index, a dictionary of words** (3 pages: Microscope: Salmon's index: a dictionary of words, Two indexes, two questions, The command: build the index)
- "Going deeper" guide **The reference: three files from one release** (3 pages: Three files, One release, From link to file)
- manual **Salmon**, Advanced shows 2 more option(s): `--transcripts FILE`, `--kmerLen K`

### The Sieve, by hand

`sieve` · completes `filter`

**Extra pages in the guides of this challenge:**

- guide **The Sieve: which genes were measured?**: extra page **Why not ask for every sample?** — A gene switched on in one group only has reads in that group's samples. Asking for more samples than the smallest group has would drop it. …

**At the console:**

- manual **nf-core/differentialabundance**, Advanced shows 3 more option(s): `filtering_min_abundance: / filtering_min_samples: 1 / 1`, `deseq2_shrink_lfc: true`, `differential_min_fold_change: / differential_max_qval: 2 / 0.05`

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

### The cut-offs and the volcano plot, by hand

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

### Teach the Flow Engine

`flow_engine` · completes `auto`

No detailed-route material: Simple and Advanced are the same here.

### The whole experiment at once

`control_room` · completes `pca`

No detailed-route material: Simple and Advanced are the same here.

### Teach the Flow Engine, again

`flow_engine_de` · completes `autode`

**Extra pages in the guides of this challenge:**

- guide **The second pipeline: your three scripts, automated**: extra page **Why its numbers differ from yours** — Not measured here: no full run of this pipeline was recorded. From its documentation: It drops genes with no reads, uses Salmon's gene …

**At the console:**

- manual **nf-core/differentialabundance**, Advanced shows 3 more option(s): `filtering_min_abundance: / filtering_min_samples: 1 / 1`, `deseq2_shrink_lfc: true`, `differential_min_fold_change: / differential_max_qval: 2 / 0.05`

### The full results

`results` · completes `results`

No detailed-route material: Simple and Advanced are the same here.

### Back to the oncology team

`finale` · completes `launchkey`

**Microscope detail lines — The bypass: a side road around the blocked BRAF**:

- step 3: Between EGFR and RAS sit adapter proteins, and RAF proteins work in pairs; the drawing leaves them out.
