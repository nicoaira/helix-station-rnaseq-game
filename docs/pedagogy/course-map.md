# Course Map

> Status: **DRAFT v0.19** (2026-12-02, ADR-0026 H, instructor's decision: Salmon Run counts from STAR's alignments alone, with no transcript file; downloading and unpacking the transcript sequences moves to the "Going deeper" box, for the optional index; §3, §4 and the Act III walk-through updated, minutes unchanged until timed). v0.18 (2026-12-02, ADR-0026 G, instructor's decision: Salmon Run counts from STAR's alignments with no Salmon index; building Salmon's index and the strand check are optional, in the console's "Going deeper" box and the going-deeper guide; the slide "Two routes to Salmon's counts" is in the main guide, with a debrief prompt and an exit-ticket quiz, `q_salmon_routes`; §3 and the Act III walk-through updated, minutes unchanged until timed). v0.17 (2026-12-01, ADR-0028, instructor's decision: nf-core/rnaseq is launched right after Salmon Run and its report read in the MultiQC Room, then the statistics by hand on the run's count table; §4 rows and Act IV reordered, minutes unchanged). v0.16 (2026-11-27, ADR-0018, instructor's decisions in the single-route worksheet v0.6: one route for everyone, no Simple/Advanced switch; the Oracle explains size factors before the script, the Volcano shows its scene, the Pathway Gardens add two questions and a caution page, the second launch's params file takes the Sieve's two numbers; §4 table, time budget and Act IV walk-through updated; then the pedagogy review of the same day: the Q30 question follows the picture of a report, the volcano scene comes before the plot by hand, times +1 QC Observatory, +1 Pathway Gardens, Oracle 14–17, total 230–233). v0.15 (2026-11-26, ADR-0024, instructor decision: one design, `~ line + batch + condition`, at the Oracle and in nf-core/differentialabundance; one DESeq2 run, then a table of the four designs' gene counts). v0.14 (2026-11-26, ADR-0021, instructor decision: each keeper runs the trainee's command on the full files of all eight tubes, tube 1 included, into `full/`, and shows the full run's outputs edited to the typed command (F-SIM-013); the statistics by hand use the full run's count table, so there is no pilot count table; a required `samtools view … | head` task at the Alignment Starfield, where Nav's question on the CIGAR of the trainee's own spliced read replaces the hypothetical splice question). v0.13 (2026-11-26: the practice reads are now the first 2,000,000 read pairs of tube 1, the pilot depth set by ADR-0020's feasibility test). v0.12 (2026-11-26, ADR-0020, instructor decision: each keeper repeats the trainee's tube-1 command on the other seven tubes; there is no practice MultiQC report and no `manual_qc`; Salma hands over the pilot count table at the end of Salmon Run (`quant`), which opens the way down; the read-length page moves to the Trimming Mill; Act III ends at Salmon Run; LO8's MultiQC part and LO13 are read on the full run's report). Before that, v0.11 (2026-11-26, instructor decision: the full run's MultiQC and PCA (`pca`) are read back in the MultiQC Room, between the two launches). v0.10 (2026-11-25, ADR-0019, instructor's decisions: differential abundance by hand on the Observatory Deck in the pipeline's order (the Sieve, the Oracle, the Volcano with the FDR, the Pathway Gardens with g:Profiler) on a pilot count table of seven tubes; both pipeline launches and all full results on the Command Deck; the FDR Gate, the Council Chamber, the Haste Lab and the confounded-design problem removed; LO5 retired, LO15 shortened). v0.9 (2026-11-25, ADR-0016: FASTQ Intake opens the Flow Deck; the practice MultiQC in the MultiQC Room comes before the launch from the Launch Bay on the Command Deck; merged with v0.8.1 of the same day). v0.8.1 (2026-11-25, instructor: the Trimming Mill question on the "reads with adapters" count and the Salmon Run question on strandedness removed; the strand scene stays in class, not assessed, with no learning outcome. The single route's ADR will record that this part of ADR-0009 changes). v0.8 (2026-11-25: ADR-0017, no session split, by the instructor's decision: nothing says what each class session covers; §4 is one ordered list of stations with play-minute targets, and the Director sets live how far teams may go). v0.7 (2026-11-24: ADR-0015, tube 6 flagged at the QC Observatory, confirmed and left out at the Control Room). v0.6 (2026-11-24: ADR-0014, no allocation board, no batch question and no RIN question in Act I; LO3 and LO5 marked). v0.5 (2026-11-23: ADR-0013, dialogue and Microscope scenes on the Bench Deck, index matching at the sequencer's workstation, character briefings at computer stations). v0.4 (2026-11-14: ADR-0010 — two cultures per line and condition, tube 1 in Kit A, the tube that fails QC found at the QC Observatory (+2 min), the RIN decision as a hypothetical, practice numbers of the new recording). v0.3 (2026-11-13: the instructor approved the new wording of LO2 — "(dUTP → strandedness)" removed, strandedness is not taught in class — and of LO17's example. Simulated dataset, ADR-0009 — sensitive
> and resistant tubes, `~ condition` then `line`, the seven genes to find, the
> ending run as the debrief, the strand check moved to the detailed route;
> LO2 example trimmed and LO17 example changed 2026-11-13, ADR-0009).
> v0.2 2026-11-12: three sessions instead of four, by the
> instructor's decision; class route and detailed route; reference download;
> differential abundance by hand. v0.1 2026-11-08. Audience: undergraduate
> biomedical sciences, Bioinformatics course, 9–10 students in teams of two,
> run live by the instructor. The game is in English only.
> Refine with the `teaching-skills` plugin (`/ts-outcomes`, `/ts-align`,
> `/ts-lesson`) — see `docs/research/agentic-environment.md`.

## 1. Course-level goal

By the end of the course, students can follow a bulk RNA-seq experiment
from tube to biological conclusion, explain what each wet-lab and computational
step does and why, recognise the most common ways an experiment goes wrong
(degraded RNA, over-amplification, adapter read-through, wrong reference,
a batch effect left out of the design), and read the real artefacts a scientist would read
(FASTQ, MultiQC, count matrix, DE table, volcano/PCA plots).

## 2. Learning outcomes (Bloom level in brackets)

**Act I — Bench Deck**
- **LO1** Explain why RNA is enriched, fragmented and converted to cDNA before sequencing. [Understand]
- **LO2** Describe the purpose of each library-prep step: poly-A selection (vs. rRNA depletion), fragmentation, first/second-strand synthesis, end repair + A-tailing, adapter ligation (indexes, flow-cell binding sites), PCR enrichment, bead clean-up. [Understand]
- **LO3** Read an RNA integrity trace and a library size trace and decide whether to proceed (low RIN, adapter dimers). [Analyse]
- **LO4** Explain sequencing-by-synthesis, paired-end reads, indexes/demultiplexing and per-base quality scores. [Understand]
- ~~LO5~~ *Retired 2026-11-25 (ADR-0019): the tube split is fixed (ADR-0014) and no station assesses it. The number stays unused.*

**Act II — FASTQ Intake → Trimming Mill**
- **LO6** Read a FASTQ record and decode Phred+33 quality characters. [Apply]
- **LO7** Write a valid nf-core/rnaseq samplesheet and launch command / params file. [Apply]
- **LO8** Interpret FastQC/MultiQC modules: per-base quality, adapter content, duplication, GC content. [Analyse]
- **LO9** Justify trimming settings and explain adapter read-through (insert shorter than read length). [Analyse]

*Since ADR-0020 (2026-11-26) the only MultiQC report is the full run's, read in the MultiQC Room
after the first launch: LO8's FastQC part is practised at the QC Observatory and the Trimming Mill,
its MultiQC part in the MultiQC Room, on the full run's report; LO13 is practised there too. The
outcomes themselves are unchanged.*

**Act III — Alignment Starfield → Salmon Run**
- **LO10** Explain splice-aware alignment and why genome FASTA and GTF must come from the same build/release; obtain the reference files of a given release. [Understand/Apply]
- **LO11** Distinguish alignment-based from (pseudo-/selective-)alignment quantification; explain multi-mapping reads and their probabilistic assignment conceptually. [Understand]
- **LO12** Choose the right matrix for the job: raw counts for DE, TPM/VST for visualisation. [Evaluate]
- **LO13** Use alignment QC and a sample PCA to spot outliers and batch structure. [Analyse]

**Act IV — Observatory Deck and Command Deck**
- **LO14** Explain size-factor normalisation, dispersion and the negative-binomial model at a conceptual level. [Understand]
- **LO15** Write a design formula that accounts for blocking/batch factors. [Apply]
- **LO16** Interpret DE results: log2 fold change, p vs. adjusted p (FDR), volcano and MA plots. [Analyse]
- **LO17** Turn a DE list into a cautious biological interpretation (e.g. EGFR and its growth factors up → an EGFR-bypass hypothesis and the experiment that would test it; enrichment and its pitfalls). [Evaluate]
- **LO18** List what makes an RNA-seq analysis reproducible (pinned pipeline version, params file, containers, deposited raw data). [Understand]

### Coverage in the current game

- **LO3.** Act I explains library size and adapter dimers. The RNA-integrity and library-size trace interpretation in this outcome needs separate practice. The RIN exercise was removed from Act I ([ADR-0014](../architecture/decisions/ADR-0014-fixed-tube-split-no-batch-at-the-start.md)).
- **LO16.** Volcano Station gives students practice interpreting log2 fold change, adjusted p-values and a volcano plot. MA plots need separate practice.

## 3. Class meeting template (every meeting)

| Minutes | Segment | Mechanism in the game |
|---|---|---|
| 0–10 | **Briefing** — recap + mission for today | Director broadcasts the *Mission Briefing* modal; Lab Notebook shows the last meeting's choices |
| 10–70 | **Play** with 2–3 **freeze-frames** (5–8 min mini-lectures) | GM "Pause all" → projector shows the Magic Microscope / a plot; students' screens show the same view |
| 70–85 | **Debrief** (where most of the learning consolidates) | Class-wide views: quiz histograms, everyone's choices, the pooled data |
| 85–90 | **Exit ticket** (3 items) | In-game quiz; results inform the next briefing |

## 4. Station plan

One route for everyone (ADR-0018): every student sees every step, guide page,
manual option and Microscope caption. There is no Simple/Advanced switch.
Beside the route, for after class and never needed to finish a station:

- the "Going deeper" guides at Salmon Run: how Salmon shares out the reads
  (`guide_salmon_em`) and Salmon's own index and the library type
  (`guide_salmon_index`, with the strand scene), offered at the Salmon console
  and in the Lab Notebook's Library. Since ADR-0026 A the reference files and
  STAR's index are pages of STAR's main guide;
- the optional console commands, in the Salmon console's "Going deeper (not
  needed in class)" box: building Salmon's own index (the command is given),
  then the strand check that uses it (ADR-0026 G). STAR's index build is a
  required step (ADR-0026 A).

The Lab Notebook also replays the scenes and guides of finished stations, so
a student can go over them at home, at their own pace. Its class slides save
the same explanations as a PDF to keep: the guide pages, a few pictures of each
Microscope scene with its captions, and the tool manuals (ADR-0030).

Nothing here assigns stations to class meetings (ADR-0017). The Director
decides live where each meeting stops: with gates on, the GM console's
"Teams may go up to" keeps the doors after the chosen station shut. Each
meeting keeps about 5 minutes of briefing and 10 of debrief and exit ticket
around the play (§3).

**Time budget (minutes of play; targets, not measurements — to be
rehearsed).** The numbers are the targets after the cuts of the pedagogy
reviews of 2026-11-12 and 2026-11-13, with the single route's additions
(ADR-0018). Freeze-frames have no minutes of their own yet.

| Station (checkpoint) | Minutes | Beside the route (after class) |
|---|---|---|
| Docking Bay + Briefing Corner: the question, the tube split (`alloc`) | 15 | — |
| Library Bench: Microscope scenes on poly-A capture, cDNA and ligation (`ligation`) | 25 | — |
| PCR Station (`pcr`) | 8 | — |
| Sequencing Core: SBS, demultiplexing and index matching at the workstation (`fastq`) | 10 | — |
| FASTQ Intake: the terminal and read-count and Phred questions (`reads`) | 12 | — |
| QC Observatory: FastQC by hand; Phred's keeper runs on the full files; the status grid of the 16 reports; flag the tube whose reports stand apart; the "above Q30" question, right after the picture of a report (`qc`) | 16 (estimate; +1 for Phred's keeper page, ADR-0020; +1 for the Q30 question, ADR-0018) | — |
| Trimming Mill: Trim Galore by hand with `--fastqc`; open the report of the trimmed reads; the read-length page (`trim`) | 14 (estimate; +1 for the read-length page, ADR-0020) | — (the "reads with adapters" question was removed, 2026-11-25: the guide gives its answer) |
| Alignment Starfield: wget ×2 + gunzip (GTF, genome), look at the files, then STAR, one command; the first alignments of the BAM (`samtools view … \| head`) and Nav's question on a spliced read (`align`) | 24 (estimate 23–26: 19 before ADR-0021, + 4 to 7 for the "Reading one alignment" slide, the samtools task and Nav's question on line 7; the pedagogy review of 2026-11-12 estimated 21–23 without them; time it at the rehearsal) | — (since ADR-0026 A the reference files and STAR's index are pages of STAR's main guide, and the index build, with the command given, is a required step) |
| Salmon Run: one counting command from STAR's alignments alone (no Salmon index, no transcript file: ADR-0026 H), the two-routes slide, Salma's question on a fragment that fits three transcripts; Salma's keeper runs on the full files; from transcripts to genes, then up to the Launch Bay (`quant`) | 17 (estimate; +2 for Salma's last two pages, ADR-0020, ADR-0021, ADR-0028; the index step and then the transcript download left the route, ADR-0026 G and H, so probably less: time it at the rehearsal) | Two "Going deeper" guides (how Salmon shares out the reads; Salmon's own index and the library type, with the strand scene); in the console's "Going deeper" box, the transcript download and unpacking, the optional index build, then the strand-check command (ADR-0026 G, H) |
| Launch Bay (Command Deck), right after Salmon Run: samplesheet + params + nf-core/rnaseq; left panel (`auto`; ADR-0028) | 12 (estimate) | — |
| MultiQC Room, back down from the Command Deck: full MultiQC and PCA, tube 6 left out, the count table handed over (`pca`) | 8–9 (13 steps and the last page, plus the walk Salmon Run → hatch → back down; with the launch, about 20 minutes stand between Salmon Run and the Sieve: ADR-0028) | — |
| The Sieve: filter low counts by hand (`filter`) | 6 (estimate) | — |
| Oracle: size factors (page, depth scene, question), then DESeq2 by hand with `~ line + batch + condition`, then the four designs' gene counts as a table (`design`; ADR-0024, ADR-0018) | 14–17 (estimate: one run since ADR-0024 saves time nobody has measured; the station gains a page, a scene and a question, and its guide the depth scene and "What DESeq() does, in order"; time it at the rehearsal) | — |
| The Volcano: one gene's test (null hypothesis, p-value), the FDR scene and its questions, fold change and log2 (scene), the two cut-offs, the volcano scene, then the plot by hand (`volcano`) | 19–21 (estimate: 15, +1 for the volcano scene, ADR-0018, + 4–6 for the null-hypothesis and p-value pages, the "How much did it change?" page and the six-step fold-change scene, instructor's notes 2026-12-01; time it at the rehearsal) | — |
| Pathway Gardens: g:Profiler by hand, up and down as two lists; the background question, fold vs p, the caution page (`enrich`) | 14 (+3 for two questions discussed in class and a page, ADR-0018) | — |
| Launch Bay: contrasts + params (with the Sieve's two numbers) + nf-core/differentialabundance; right panel (`autode`) | 12 (+1 for the two numbers, ADR-0018) | — (its results are presented as the trainee's by-hand ones: instructor, 2026-11-26) |
| Command Deck screens: full results, Genes A–C, the seven genes, the pipeline's enrichment (`results`) | 8 (estimate) | — |
| The ending, run as the debrief: two roads (`bypass`), second-drug question, Vega's closing pages, Master Launch Key (`launchkey`) | about 12–14 | — |
| **All stations** | **230–233 + the ending (12–14)** | |

If time runs short, the "fold vs p" question and the Volcano's effect-size
question can move to homework (the search for the seven genes stays: the
ending needs it); fast teams can open the "Going deeper" guides and the
optional commands. If the Alignment
Starfield runs over, the task that looks at the first lines of the GTF can
become an optional "Going deeper" step (the console still asks for it after
unpacking); the samtools task stays, since Nav's question needs it.

The stations play recordings of the simulated reads (ADR-0009, ADR-0010,
re-recorded 2026-11-26): the practice reads are the first 2,000,000 read pairs
of HM27_sensitive_rep1 (tube 1, always Kit A), in `raw_reads/`. Since ADR-0021
the keepers repeat each per-sample command on the full files in `fastq/` of all
eight tubes, tube 1 included, and write to `full/`. What they show are the full
nf-core/rnaseq run's per-sample outputs, with the files that hold a command
edited to the typed one (F-SIM-013); the statistics by hand use the same run's
count table.

### Act I and FASTQ Intake: from tube to FASTQ
- Docking Bay: the BRAF drug-response scene introduces the resistance
  question revisited under LO17. The following scenes introduce the cells,
  RNA and the samples. Briefing Corner: each team's table holds 4 sensitive and 4
  resistant tubes (two cultures of each per cell line, all grown with
  HXS-6014), already shared out between the kits: tubes 1, 3, 5, 7 with Kit
  A, tubes 2, 4, 6, 8 with Kit B. Nothing is chosen and the batch effect is
  not mentioned (ADR-0014).
- Library Bench, PCR Station and Sequencing Core: dialogue and Microscope
  scenes explain library prep, PCR, sequencing and demultiplexing
  (ADR-0013). At the sequencer's workstation each team matches the index
  pairs on its tube labels and copies the corresponding reads to its data drive.
- FASTQ Intake: the terminal (`ls`, `zcat | head`, `zcat … | wc -l`), Phred, the
  practice files and the data drive. The trainee counts the reads of one
  file: the station shows that a read takes four lines but never says to
  divide; a question after the console asks for the number of reads
  (27,760,262 for HM27_sensitive_rep1_1, F-FASTQ-003).
- Exit-ticket items: LO2, LO4.

### Acts II–III: every tool by hand (ADR-0007)
- Reference files are fetched where they are used (instructor's note,
  2026-11-12; there is no Reference Vault station and no Archivist any more):
  the annotation and the genome at the Alignment Starfield console, the
  transcripts at the Salmon Run console, only for the optional Salmon index
  (ADR-0026 H). Open the real GENCODE page, find the
  release, copy the links, `wget`, `gunzip`, then look at the first lines.
- QC Observatory: **FastQC by hand**; read the two reports; then the status
  grid of the class's 16 whole files and the question "which tube's reports
  stand apart from all the others?" Tube 6 is flagged as a suspect, not left
  out (ADR-0015). *Freeze-frame: a verdict is not a decision. On the
  projector, tube 1's and tube 6's verdicts side by side: which flags do both
  show, which only tube 6? Would trimming settle it?* (F-SIM-009, F-SIM-010,
  F-QC-001) If a meeting ends between the QC Observatory and the MultiQC
  Room, the next briefing recaps tube 6. After the trainee's FastQC run,
  Phred repeats the same command on the full files of all eight tubes
  (ADR-0020, ADR-0021; F-SIM-013) and says why: test a command on a small
  slice, check what it made, then run the identical command on every sample;
  later the Flow Engine does the same for every step, with the pipeline's own
  options (F-NF-006). Cutter, Nav and Salma repeat their commands too, with
  one terminal line each. *Debrief: project the trainee's FastQC command and
  Phred's for tube 5 side by side. What changed? What would 96 samples cost by
  hand?*
- Trimming Mill: **Trim Galore by hand**, with its own quality check of the
  trimmed reads (`--fastqc`); compare the two reports of read 1. *Why does
  the trimmed report fail "Per base sequence content"?* (F-TRIM-009)
  Debrief with both reports on the projector: before trimming only "Per base
  sequence content" and "Adapter Content" warn; after trimming "Per base sequence content" fails and "Sequence
  Length Distribution" warns. Both are side effects of the cut: the reads are
  no longer all 100 bases, and none of the full-length reads ends in A
  (F-TRIM-009). The read-length page (moved here from the old practice
  report, ADR-0020) follows the opening of the trimmed report.
- Alignment Starfield: **STAR by hand**, one command, with the ready index;
  read `Log.final.out`. The index is mentioned in one sentence. Then a
  required task (ADR-0021): `samtools view
  aligned/HM27_sensitive_rep1.Aligned.out.bam | head` shows the first ten
  alignments (real samtools 1.24 output; F-ALIGN-002, F-ALIGN-003,
  F-TOOL-011): a pair that fits two places (`NH:i:2`, MAPQ 3), pairs that fit
  one, and a spliced pair. Nav's question asks what the `137N` in line 7's
  CIGAR (`76M137N23M`) means; it replaces the earlier hypothetical question on
  a read that spans two exons. *Debrief: project line 7. How long is the read
  (76 + 23 = 99 letters in column 10)? Which column says where it lies? Why
  does its mate, line 8 (`35M137N53M`), jump the same 137 bases?* (F-ALIGN-001,
  F-ALIGN-002)
- Salmon Run: **Salmon by hand**: counting from STAR's transcriptome BAM
  alone, with no Salmon index (F-IDX-007) and no transcript file (ADR-0026 H,
  F-TOOL-015). The guide shows what Salmon does (the
  isoforms scene; transcript and gene counts), then the slide "Two routes to
  Salmon's counts" (the lecture's slide 43; ADR-0026 G, F-QUANT-008): in this
  course STAR decides which transcripts each read fits, while
  `pseudo_aligner: salmon` with `skip_alignment: true` lets Salmon place the
  reads itself, with its own index; the counting is the same. Salma's question
  is on a fragment that fits all three transcripts (ADR-0026 D). The console
  hides Salmon's WARN lines (ADR-0026 F). Downloading and unpacking the
  transcript sequences, building Salmon's index and the
  strand check are optional, in the console's "Going deeper" box; the strand
  scene is in the going-deeper guide, explained, not assessed (no question and
  no learning outcome; instructor, 2026-11-25 and 2026-12-02).
  *Debrief: project the two-routes slide. In our route, what told Salmon which
  transcripts each read fits? What would we gain and lose with Salmon alone?
  Why did nobody build a Salmon index today, and why does the pipeline still
  build one (strandedness auto)?* (F-QUANT-008, F-IDX-007, LO11)
  Salma then repeats the counting command on the full files of all eight
  tubes (ADR-0020, ADR-0021). Her last two pages (ADR-0028): each quant.sf
  counts one sample's transcripts, and DESeq2 needs one gene table, which the
  pipeline makes with tximport (F-QUANT-007); every tool has now run by hand,
  so the Launch Bay hatch is open, and tube 6 goes into the run too.
  Finishing Salmon Run opens the passage from the MultiQC Room to FASTQ
  Intake and the Launch Bay hatch; the MultiQC Room's screens stay dark until
  the first launch.
- Exit-ticket items: LO8 (FastQC part), LO9–LO12. For the routes half of
  LO11 the Director can broadcast `q_salmon_routes` (`quizzes.yaml`: Salmon
  alone versus this course's route; instructor's OK, 2026-12-02).
  **Scaffolding:** hint ladders end in the full command.

### Act IV: the pipeline, its report, then counts to conclusions by hand and the second pipeline (ADR-0019, ADR-0028)
- Command Deck, right after Salmon Run: **nf-core/rnaseq** (samplesheet with
  all eight tubes, the flagged tube 6 too: ADR-0015; `params.yaml`; one
  `nextflow run`; the left panel lights). The launch uses only the raw reads
  and the reference on the drive; the pipeline makes its own counts, for all
  eight tubes. *Briefing line: tube 6 waits for the full run's report; it is
  not out of the experiment yet.*
- Back down in the MultiQC Room: eight-sample MultiQC and PCA, **tube 6
  confirmed (5'-3' bias, duplicates, its place on the map) and left out**
  (ADR-0015), then the PCA of the seven. Dr. Vega hands over the run's count
  table, `salmon.merged.gene_counts.tsv` without tube 6 and rounded
  (`de/gene_counts.tsv`; ADR-0021, F-SIM-013, F-SIM-014, F-QUANT-007), and the
  door in the floor opens to the Observatory Deck.
  *Freeze-frame (≤ 6 min): project tube 6's MultiQC row and the eight-sample
  PCA; poll keep or leave out; then the seven-sample PCA coloured by kit, with
  the class's `pca_guess` choices.*
  *Debrief: the keepers already had all eight quant.sf in full/. Why launch a
  pipeline? (One record of every setting, the same options for every sample,
  checks you did not run: LO18.) Why decide about tube 6 before any
  statistics?*
  *Before the class after this change: saves past Salmon Run without the
  launch resume at the launch, so those students play the Sieve and the later
  stations again; the Director checks the roster (ADR-0028).*
- The Sieve (Tally): **filtering by hand**: which genes have enough counts
  to count as measured; the kept genes become the enrichment's background.
- Oracle of Dispersion: **size factors first** (a page, the depth scene, the
  100-versus-200-reads question), then **DESeq2 by hand** with one design,
  `~ line + batch + condition` (ADR-0024); the four designs' gene counts are
  read as a table, and a question asks which design a scientist should choose.
  *Freeze-frame: the design describes the experiment; it is not chosen by its result.*
- The Volcano: **cut-offs, then the plot by hand**. First one gene's test:
  the null hypothesis (the gene did not change) and what a p-value means
  under it; then why 20,000 tests need adjustment (the FDR scene), and only
  then the questions on p vs. padj. The scene "Fold change and log2" shows
  Genes A–C's real means, their ratio and its log2, before the two cut-offs
  (`differential_max_qval`, `differential_min_fold_change`); the scene
  "Building a volcano plot" comes before the student draws their own plot
  (Genes A–C keep their letters, and the plot its Ensembl IDs, until the
  Command Deck).
- Pathway Gardens: **g:Profiler by hand**, up and down as two lists:
  background, direction, adjusted p; read fold enrichment, and weigh a small
  term with a large fold against a larger one with stronger evidence. *An
  enrichment is a hypothesis.*
- Back on the Command Deck: **nf-core/differentialabundance** from a contrasts
  file and a params file that repeats the Sieve's rule (10 reads in at least
  3 samples; ADR-0018) (the right panel lights) → full results: Dr. Vega
  names Genes A–C (EGFR, PMEL and a housekeeping gene), the seven genes (up:
  EGFR, EREG, HBEGF, AXL; down: SOX10, MITF, PMEL), the pipeline's
  enrichment (one combined list) beside the trainee's two lists.
- The ending, run as the debrief (about 12–14 min): the two-road diagram
  (Microscope scene `bypass`), the second-drug question (EGFR, with MEK
  discussed in the feedback), Vega's closing pages on the links to
  experimental evidence and treatment (LO17), and the **Master Launch Key**
  = the four small files and the two pinned releases.
- Exit-ticket items / final check: LO7, LO8 (MultiQC part), LO13–LO18.

> The instructor's three theory classes (tube → count matrix; counts →
> biology; how Salmon counts / STAR + Salmon) map onto Acts I–II, Act IV and
> the "Going deeper" guides of Act III respectively.

## 5. Assessment & evidence of learning

- **Formative:** in-game decision logs, exit tickets (auto-collected), freeze-frame polls.
- **Summative candidates:** (a) the files students write for the two pipeline launches; (b) a short individual write-up interpreting the class's PCA and DE results, including which factors the design accounts for.
- **Transfer check:** a quiz using *real* screenshots (MultiQC, IGV, DE table) with no game graphics.

## 6. Constructive-alignment check (to be run with `/ts-align`)

| LO | Activity | Evidence |
|---|---|---|
| LO3 | No activity in Act I since ADR-0014 (the RIN decision was removed 2026-11-24). Trace reading needs an instructor-led example. | Exit ticket |
| LO8/LO13 | Flag tube 6 from the FastQC reports; read the full run's MultiQC report and PCA after the first launch, confirm tube 6 there (5'-3' bias, duplicates, PCA of the eight samples) and leave it out (ADR-0015, ADR-0020) | Three MCQs (QC Observatory, MultiQC Room); freeze-frame polls; exit ticket |
| LO10 | Reference download from GENCODE release 50 (ADR-0009) | Requirement-checked commands |
| LO14/LO17 | The Sieve: filter by hand | Requirement-checked blanks |
| LO14/LO15 | DESeq2 script: design and contrast | Requirement-checked blanks; designs tried |
| LO17 | g:Profiler script, up and down as two lists: background, direction, adjusted p | Requirement-checked blanks; MCQ |
| LO17 | Command Deck: two-road diagram and second-drug question (an EGFR-bypass hypothesis and the experiment that would test it) | Second-drug question; debrief discussion |
| LO7 | Samplesheet & params at the Flow Engine console | Schema-validated attempts |
| LO9–LO11 | Tool commands by hand (Trim Galore, STAR, Salmon); the first alignments with `samtools view … \| head` (ADR-0021) | Requirement-checked commands; hint use; Nav's question on the spliced read |
| LO16 | Volcano script and exploration | Requirement-checked blanks; find-the-seven-genes task |
| LO18 | Two pipeline launches on the Command Deck (samplesheet + params; contrasts + params) | Auto-checked files (the Master Launch Key itself is now an information page, not a separate task) |
