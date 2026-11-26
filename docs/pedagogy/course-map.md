# Course Map

> Status: **DRAFT v0.15** (2026-11-26, ADR-0024, instructor decision: one design, `~ line + batch + condition`, at the Oracle and in nf-core/differentialabundance; one DESeq2 run, then a table of the four designs' gene counts). v0.14 (2026-11-26, ADR-0021, instructor decision: each keeper runs the trainee's command on the full files of all eight tubes, tube 1 included, into `full/`, and shows the full run's outputs edited to the typed command (F-SIM-013); the statistics by hand use the full run's count table, so there is no pilot count table; a required `samtools view … | head` task at the Alignment Starfield, where Nav's question on the CIGAR of the trainee's own spliced read replaces the hypothetical splice question). v0.13 (2026-11-26: the practice reads are now the first 2,000,000 read pairs of tube 1, the pilot depth set by ADR-0020's feasibility test). v0.12 (2026-11-26, ADR-0020, instructor decision: each keeper repeats the trainee's tube-1 command on the other seven tubes; there is no practice MultiQC report and no `manual_qc`; Salma hands over the pilot count table at the end of Salmon Run (`quant`), which opens the way down; the read-length page moves to the Trimming Mill; Act III ends at Salmon Run; LO8's MultiQC part and LO13 are read on the full run's report). Before that, v0.11 (2026-11-26, instructor decision: the full run's MultiQC and PCA (`pca`) are read back in the MultiQC Room, between the two launches). v0.10 (2026-11-25, ADR-0019, instructor's decisions: differential abundance by hand on the Observatory Deck in the pipeline's order (the Sieve, the Oracle, the Volcano with the FDR, the Pathway Gardens with g:Profiler) on a pilot count table of seven tubes; both pipeline launches and all full results on the Command Deck; the FDR Gate, the Council Chamber, the Haste Lab and the confounded-design problem removed; LO5 retired, LO15 shortened). v0.9 (2026-11-25, ADR-0016: FASTQ Intake opens the Flow Deck; the practice MultiQC in the MultiQC Room comes before the launch from the Launch Bay on the Command Deck; merged with v0.8.1 of the same day). v0.8.1 (2026-11-25, instructor: the Trimming Mill question on the "reads with adapters" count and the Salmon Run question on strandedness removed; the strand scene stays in class, not assessed, with no learning outcome. The single route's ADR will record that this part of ADR-0009 changes). v0.8 (2026-11-25: ADR-0017, no session split, by the instructor's decision: nothing says what each class session covers; §4 is one ordered list of stations with play-minute targets, and the Director sets live how far teams may go). v0.7 (2026-11-24: ADR-0015, tube 6 flagged at the QC Observatory, confirmed and left out at the Control Room). v0.6 (2026-11-24: ADR-0014, no allocation board, no batch question and no RIN question in Act I; LO3 and LO5 marked). v0.5 (2026-11-23: ADR-0013, dialogue and Microscope scenes on the Bench Deck, index matching at the sequencer's workstation, character briefings at computer stations). v0.4 (2026-11-14: ADR-0010 — two cultures per line and condition, tube 1 in Kit A, the tube that fails QC found at the QC Observatory (+2 min), the RIN decision as a hypothetical, practice numbers of the new recording). v0.3 (2026-11-13: the instructor approved the new wording of LO2 — "(dUTP → strandedness)" removed, strandedness is not taught in class — and of LO17's example. Simulated dataset, ADR-0009 — sensitive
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

## 3. Class meeting template (every meeting)

| Minutes | Segment | Mechanism in the game |
|---|---|---|
| 0–10 | **Briefing** — recap + mission for today | Director broadcasts the *Mission Briefing* modal; Lab Notebook shows the last meeting's choices |
| 10–70 | **Play** with 2–3 **freeze-frames** (5–8 min mini-lectures) | GM "Pause all" → projector shows the Magic Microscope / a plot; students' screens show the same view |
| 70–85 | **Debrief** (where most of the learning consolidates) | Class-wide views: quiz histograms, everyone's choices, the pooled data |
| 85–90 | **Exit ticket** (3 items) | In-game quiz; results inform the next briefing |

## 4. Station plan

Two routes through the same game:

- **Class route ("Simple").** What fits the class meetings. Steps, guide pages
  and manual options marked `advanced` are skipped, and optional console steps
  (building an index) are not needed.
- **Detailed route ("Advanced").** Everything: the extra Microscope scenes, the
  "Going deeper" guides (how STAR's and Salmon's indexes are built and used),
  the optional index-building commands, the pipeline details. A student
  switches with the Simple/Advanced button and can do this at home, at their
  own pace, on stations already completed.

Nothing here assigns stations to class meetings (ADR-0017). The Director
decides live where each meeting stops: with gates on, the GM console's
"Teams may go up to" keeps the doors after the chosen station shut. Each
meeting keeps about 5 minutes of briefing and 10 of debrief and exit ticket
around the play (§3).

**Time budget (minutes of play; targets, not measurements — to be
rehearsed).** The numbers are the targets after the cuts of the pedagogy
reviews of 2026-11-12 and 2026-11-13. Freeze-frames have no minutes of their
own yet.

| Station (checkpoint) | Class route | Detail left for after class |
|---|---|---|
| Docking Bay + Briefing Corner: the question, the tube split (`alloc`) | 15 | — |
| Library Bench: Microscope scenes on poly-A capture, cDNA and ligation (`ligation`) | 25 | Advanced captions of the scenes |
| PCR Station (`pcr`) | 8 | — |
| Sequencing Core: SBS, demultiplexing and index matching at the workstation (`fastq`) | 10 | — |
| FASTQ Intake: the terminal and read-count and Phred questions (`reads`) | 12 | — |
| QC Observatory: FastQC by hand; Phred's keeper runs on the full files; the status grid of the 16 reports; flag the tube whose reports stand apart (`qc`) | 15 (estimate; +1 for Phred's keeper page, ADR-0020) | pipeline page; the "above Q30" question; the duplication question |
| Trimming Mill: Trim Galore by hand with `--fastqc`; open the report of the trimmed reads; the read-length page (`trim`) | 14 (estimate; +1 for the read-length page, ADR-0020) | — (the "reads with adapters" question was removed, 2026-11-25: the guide gives its answer) |
| Alignment Starfield: wget ×2 + gunzip (GTF, genome), look at the files, then STAR, one command; the first alignments of the BAM (`samtools view … \| head`) and Nav's question on a spliced read (`align`) | 24 (estimate 23–26: 19 before ADR-0021, + 4 to 7 for the "Reading one alignment" slide, the samtools task and Nav's question on line 7; the pedagogy review of 2026-11-12 estimated 21–23 without them; time it at the rehearsal) | **index: 5 scenes + build command**; translation scene; pipeline options |
| Salmon Run: wget + gunzip (transcripts), one counting command, a question on quant.sf; Salma's keeper runs on the full files and the count table (`quant`) | 17 (estimate; +2 for the two count-table pages, ADR-0020, ADR-0021) | **index: scene + build command**; the strand-check command (the strand scene is shown in class, without a question: 2026-11-25) |
| The Sieve: filter low counts by hand (`filter`) | 6 (estimate) | — |
| Oracle: DESeq2 by hand with `~ line + batch + condition`, then the four designs' gene counts as a table (`design`; ADR-0024) | 14 (before ADR-0024, with two runs; time it at the rehearsal) | depth scene; what DESeq() does inside |
| The Volcano: the cut-offs and the FDR, the plot by hand (`volcano`) | 14 | volcano scene |
| Pathway Gardens: g:Profiler by hand, up and down as two lists (`enrich`) | 11 | fold vs p question; redundancy; ranked methods |
| Launch Bay (Command Deck): samplesheet + params + nf-core/rnaseq; left panel (`auto`) | 12 (estimate) | -resume; what else the pipeline does |
| MultiQC Room, back down from the Command Deck: full MultiQC and PCA, tube 6 left out (`pca`) | 8 | — |
| Launch Bay: contrasts + params + nf-core/differentialabundance; right panel (`autode`) | 11 | — (its results are presented as the trainee's by-hand ones: instructor, 2026-11-26) |
| Command Deck screens: full results, Genes A–C, the seven genes, the pipeline's enrichment (`results`) | 8 (estimate) | missing genes |
| The ending, run as the debrief: two roads (`bypass`), second-drug question, Vega's closing pages, Master Launch Key (`launchkey`) | about 12–14 | — |
| **All stations** | **224 + the ending (12–14)** | |

If time runs short, the "fold vs p" question and the Volcano's effect-size
question can move to homework (the search for the seven genes stays: the
ending needs it); fast teams can use the Advanced material. If the Alignment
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

### Acts II–III: every tool by hand, then the pipeline (ADR-0007)
- Reference files are fetched where they are used (instructor's note,
  2026-11-12; there is no Reference Vault station and no Archivist any more):
  the annotation and the genome at the Alignment Starfield console, the
  transcripts at the Salmon Run console. Open the real GENCODE page, find the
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
- Salmon Run: **Salmon by hand**: counting from STAR's transcriptome BAM;
  counts vs. TPM (a question on the student's own quant.sf). Salmon prints
  warnings: ask who read them (read, then decide; F-TOOL-008, F-TOOL-009).
  A Microscope scene shows how Salmon finds the library's strand; it is
  explained, not assessed (no question and no learning outcome; instructor,
  2026-11-25). Running the strand-check command stays an optional extra.
  Salma then repeats the counting command on the full files of all eight
  tubes, sets tube 6 aside and hands over the **count table** (ADR-0020,
  ADR-0021): the seven unflagged tubes' Salmon results joined into one gene
  table with tximport, as the pipeline does (F-QUANT-006). Finishing Salmon Run opens
  the way down to the Observatory Deck, through the MultiQC Room, whose
  screens stay dark until the first launch.
- Exit-ticket items: LO8 (FastQC part), LO9–LO12. **Scaffolding:** hint
  ladders end in the full command.

### Act IV: counts to conclusions, by hand, then both pipelines (ADR-0019)
- The count table (from Salmon Run): the full files of the seven tubes
  without a flag (tube 6 is kept aside), counted by the keepers with the
  trainee's command and merged with tximport. It is the full run's table
  (ADR-0021, F-SIM-013), the same one the Command Deck shows after the
  launches. *Briefing line: tube 6 waits for the full run's report; it is not
  out of the experiment yet.*
- The Sieve (Tally): **filtering by hand**: which genes have enough counts
  to count as measured; the kept genes become the enrichment's background.
- Oracle of Dispersion: **DESeq2 by hand**: `~ condition`, then add `line`,
  then the kit; compare.
  *Freeze-frame: the design describes the experiment; it is not chosen by its result.*
- The Volcano: **cut-offs, then the plot by hand**. Why 20,000 tests need
  adjustment, p vs. padj, the fold-change cut-off (`differential_max_qval`,
  `differential_min_fold_change`).
- Pathway Gardens: **g:Profiler by hand**, up and down as two lists:
  background, direction, adjusted p; read fold enrichment. *An enrichment is
  a hypothesis.* Finishing it opens the Launch Bay hatch at FASTQ Intake.
- Command Deck: **nf-core/rnaseq** (samplesheet with all eight tubes, the
  flagged tube 6 too: ADR-0015; `params.yaml`; one `nextflow run`; the left
  panel lights) → back down in the MultiQC Room, eight-sample MultiQC and
  PCA, **tube 6 confirmed (5'-3' bias, duplicates, its place on the map) and
  left out** (ADR-0015), then the PCA of the seven → back on the Command
  Deck, **nf-core/differentialabundance** from a contrasts
  file and a params file (the right panel lights) → full results: Dr. Vega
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
