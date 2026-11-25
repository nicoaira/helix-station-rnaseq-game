# Course Map — 3 × 90 min

> Status: **DRAFT v0.7** (2026-11-24: ADR-0015, tube 6 flagged at the QC Observatory, confirmed and left out at the Control Room). v0.6 (2026-11-24: ADR-0014, no allocation board, no batch question and no RIN question in Act I; LO3 and LO5 marked). v0.5 (2026-11-23: ADR-0013, dialogue and Microscope scenes on the Bench Deck, index matching at the sequencer's workstation, character briefings at computer stations). v0.4 (2026-11-14: ADR-0010 — two cultures per line and condition, tube 1 in Kit A, the tube that fails QC found at the QC Observatory (+2 min), the RIN decision as a hypothetical, practice numbers of the new recording). v0.3 (2026-11-13: the instructor approved the new wording of LO2 — "(dUTP → strandedness)" removed, strandedness is not taught in class — and of LO17's example. Simulated dataset, ADR-0009 — sensitive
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

By the end of the three sessions, students can follow a bulk RNA-seq experiment
from tube to biological conclusion, explain what each wet-lab and computational
step does and why, recognise the most common ways an experiment goes wrong
(degraded RNA, over-amplification, adapter read-through, wrong reference,
confounded design), and read the real artefacts a scientist would read
(FASTQ, MultiQC, count matrix, DE table, volcano/PCA plots).

## 2. Learning outcomes (Bloom level in brackets)

**Act I — Bench Deck (Session 1)**
- **LO1** Explain why RNA is enriched, fragmented and converted to cDNA before sequencing. [Understand]
- **LO2** Describe the purpose of each library-prep step: poly-A selection (vs. rRNA depletion), fragmentation, first/second-strand synthesis, end repair + A-tailing, adapter ligation (indexes, flow-cell binding sites), PCR enrichment, bead clean-up. [Understand]
- **LO3** Read an RNA integrity trace and a library size trace and decide whether to proceed (low RIN, adapter dimers). [Analyse]
- **LO4** Explain sequencing-by-synthesis, paired-end reads, indexes/demultiplexing and per-base quality scores. [Understand]
- **LO5** Allocate samples to kits/operators so that technical factors are *not* confounded with the biological condition. [Apply/Create — revisited in LO15]

**Act II — Launch Bay → Trimming Mill (Sessions 1–2)**
- **LO6** Read a FASTQ record and decode Phred+33 quality characters. [Apply]
- **LO7** Write a valid nf-core/rnaseq samplesheet and launch command / params file. [Apply]
- **LO8** Interpret FastQC/MultiQC modules: per-base quality, adapter content, duplication, GC content. [Analyse]
- **LO9** Justify trimming settings and explain adapter read-through (insert shorter than read length). [Analyse]

**Act III — Alignment Starfield → Control Room (Session 2)**
- **LO10** Explain splice-aware alignment and why genome FASTA and GTF must come from the same build/release; obtain the reference files of a given release. [Understand/Apply]
- **LO11** Distinguish alignment-based from (pseudo-/selective-)alignment quantification; explain multi-mapping reads and their probabilistic assignment conceptually. [Understand]
- **LO12** Choose the right matrix for the job: raw counts for DE, TPM/VST for visualisation. [Evaluate]
- **LO13** Use alignment QC and a sample PCA to spot outliers and batch structure. [Analyse]

**Act IV — Observatory Deck (Session 3)**
- **LO14** Explain size-factor normalisation, dispersion and the negative-binomial model at a conceptual level. [Understand]
- **LO15** Write a design formula that accounts for blocking/batch factors, and recognise a non-estimable (confounded) design. [Apply/Evaluate]
- **LO16** Interpret DE results: log2 fold change, p vs. adjusted p (FDR), volcano and MA plots. [Analyse]
- **LO17** Turn a DE list into a cautious biological interpretation (e.g. EGFR and its growth factors up → an EGFR-bypass hypothesis and the experiment that would test it; enrichment and its pitfalls). [Evaluate]
- **LO18** List what makes an RNA-seq analysis reproducible (pinned pipeline version, params file, containers, deposited raw data). [Understand]

## 3. Session template (every session)

| Minutes | Segment | Mechanism in the game |
|---|---|---|
| 0–10 | **Briefing** — recap + mission for today | Director broadcasts the *Mission Briefing* modal; Lab Notebook shows last session's choices |
| 10–70 | **Play** with 2–3 **freeze-frames** (5–8 min mini-lectures) | GM "Pause all" → projector shows the Magic Microscope / a plot; students' screens show the same view |
| 70–85 | **Debrief** (where most of the learning consolidates) | Class-wide views: quiz histograms, everyone's choices, the pooled data |
| 85–90 | **Exit ticket** (3 items) | In-game quiz; results inform the next briefing |

## 4. Session-by-session plan

Two routes through the same game:

- **Class route ("Simple").** What fits three sessions. Steps, guide pages and
  manual options marked `advanced` are skipped, and optional console steps
  (building an index) are not needed.
- **Detailed route ("Advanced").** Everything: the extra Microscope scenes, the
  "Going deeper" guides (how STAR's and Salmon's indexes are built and used),
  the optional index-building commands, the pipeline details. A student
  switches with the Simple/Advanced button and can do this at home, at their
  own pace, on stations already completed.

**Time budget (minutes; targets, not measurements — to be rehearsed).** Each
session keeps 5 minutes of briefing and 10 of debrief and exit ticket. The
pedagogy review of 2026-11-12 estimated Session 2 at about 95 minutes of play
before its cuts (now applied) and about 76 after; Session 3 at about 78 before
and 70 after; Session 1 at 53–70. The numbers below are the targets after the
cuts. Freeze-frames have no minutes of their own yet.

| Session | Station (checkpoint) | Class route | Detail left for after class |
|---|---|---|---|
| 1 | Docking Bay + Briefing Corner: the question, the tube split (`alloc`) | 15 | — |
| 1 | Library Bench: Microscope scenes on poly-A capture, cDNA and ligation (`ligation`) | 25 | Advanced captions of the scenes |
| 1 | PCR Station (`pcr`) | 8 | — |
| 1 | Sequencing Core: SBS, demultiplexing and index matching at the workstation (`fastq`) | 10 | — |
| 1 | Launch Bay: the terminal, a FASTQ record (`reads`) | 12 | — |
| | **Session 1 total** | **70 + 15** | |
| 2 | QC Observatory: FastQC by hand; the status grid of the 16 reports; flag the tube whose reports stand apart (`qc`) | 14 | pipeline page; the "above Q30" question; the duplication question |
| 2 | Trimming Mill: Trim Galore by hand with `--fastqc`; open the report of the trimmed reads (`trim`) | 13 | the "37.1% with adapters" question |
| 2 | Alignment Starfield: wget ×2 + gunzip (GTF, genome), look at the files, then STAR, one command (`align`) | 19 | **index: 5 scenes + build command**; translation scene; pipeline options |
| 2 | Salmon Run: wget + gunzip (transcripts), one counting command, a question on quant.sf (`quant`) | 15 | **index: scene + build command**; strand check (strandedness is not taught in class); length scene; decoys |
| 2 | Control Room: Flow Engine, samplesheet + params + launch (`auto`) | 14 | -resume; what else the pipeline does |
| | **Session 2 total** | **75 + 15** | the pedagogy review (2026-11-12) estimates STAR at 21–23 min, not 19; the minutes freed at Salmon Run (one command since 2026-11-13) absorb that: check in rehearsal |
| 3 | Control Room: MultiQC wall, PCA (`pca`) | 8 | — |
| 3 | Oracle: DESeq2 by hand, several designs (`design`) | 16 | depth scene; what DESeq() does inside |
| 3 | FDR Gate (`fdr`) | 5 | — |
| 3 | The Volcano: plot by hand, find the seven genes (`volcano`) | 11 | volcano scene; missing genes |
| 3 | Pathway Gardens: enrichment by hand (`enrich`) | 11 | fold vs p question; redundancy; ranked methods |
| 3 | Council: nf-core/differentialabundance (`autode`) | 11 | why its numbers differ |
| 3 | Council: Haste Lab, Master Launch Key (`launchkey`) | 8 | — |
| 3 | Council: two-road diagram (`bypass`), second-drug question and Vega's closing pages | run as the debrief (about 12–14) | — |
| | **Session 3 total** | **70 + 15** (pedagogy review 2026-11-13: about 75 of play) | the ending takes the debrief slot: check in rehearsal |

Session 2 is the tightest. If it runs over, the Flow Engine opens Session 3
and the "fold vs p" question and the Volcano's effect size question of
Session 3 move to homework (the search for the seven genes stays: the ending
needs it). The Director opens sessions one at a time (the doors after a
session's last station stay shut until then); fast teams can use the Advanced
material.

The stations play recordings of the simulated reads (ADR-0009, ADR-0010,
re-recorded 2026-11-13): the practice reads are the first 200,000 read pairs
of HM27_sensitive_rep1 (tube 1, always Kit A), in `raw_reads/`.

### Session 1 — Act I and the Launch Bay: from tube to FASTQ
- Docking Bay: the BRAF drug-response scene introduces the resistance
  question revisited under LO17. The following scenes introduce the cells,
  RNA and the samples. Briefing Corner: each team's table holds 4 sensitive and 4
  resistant tubes (two cultures of each per cell line, all grown with
  HXS-6014), already shared out between the kits: tubes 1, 3, 5, 7 with Kit
  A, tubes 2, 4, 6, 8 with Kit B. Nothing is chosen and the batch effect is
  not mentioned (ADR-0014, 2026-11-24: LO5 has no activity in the game for
  now; the instructor decides how it comes back later).
- Library Bench, PCR Station and Sequencing Core: dialogue and Microscope
  scenes explain library prep, PCR, sequencing and demultiplexing
  (ADR-0013). At the sequencer's workstation each team matches the index
  pairs on its tube labels and copies the corresponding reads to its data drive.
- Launch Bay: the terminal (`ls`, `zcat | head`, `zcat … | wc -l`), Phred, the
  practice files and the data drive. The trainee counts the reads of one
  file: the station shows that a read takes four lines but never says to
  divide; a question after the console asks for the number of reads
  (27,760,262 for HM27_sensitive_rep1_1, F-FASTQ-003).
- Exit ticket: LO2, LO4, LO5.

### Session 2 — Acts II–III: every tool by hand, then the pipeline (ADR-0007)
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
  F-QC-001) If the Flow Engine slips to Session 3, the briefing recaps tube 6.
- Trimming Mill: **Trim Galore by hand**, with its own quality check of the
  trimmed reads (`--fastqc`); compare the two reports of read 1. *Why does
  the trimmed report fail "Per base sequence content"?* (F-TRIM-009)
  Debrief with both reports on the projector: before trimming every module
  passes; after trimming "Per base sequence content" fails and "Sequence
  Length Distribution" warns. Both are side effects of the cut: the reads are
  no longer all 100 bases, and none of the full-length reads ends in A
  (F-TRIM-009).
- Alignment Starfield: **STAR by hand**, one command, with the ready index;
  read `Log.final.out`. The index is mentioned in one sentence.
- Salmon Run: **Salmon by hand**: counting from STAR's transcriptome BAM;
  counts vs. TPM (a question on the student's own quant.sf). Salmon prints
  warnings: ask who read them (read, then decide; F-TOOL-008, F-TOOL-009).
  (The strandedness check is on the detailed route: strandedness is not
  taught in class.)
- Control Room: **the Flow Engine** — samplesheet (add the missing row; all
  eight tubes go in, the flagged tube 6 too: ADR-0015) + `params.yaml` + one `nextflow run`; each manual
  command ↔ pipeline process ↔ parameter.
- Exit ticket: LO7, LO8, LO9–LO12, LO18. **Scaffolding:** hint ladders end in the
  full command.

### Session 3 — Act IV: counts to conclusions, by hand, then the second pipeline
- Control Room: MultiQC wall + PCA of the eight samples → **tube 6 is
  confirmed (5'-3' bias, duplicates, its place on the map) and left out**
  (ADR-0015); then the PCA of the seven → **which factor splits the samples?**
  Leaving out a sample is the scientist's decision, taken before any result.
- Oracle of Dispersion: **DESeq2 by hand** (`01_deseq2.R`: design, contrast,
  alpha). Run `~ condition`, then add `line`, then `batch`; compare. A
  confounded tube split gives DESeq2's real "model matrix is not full rank"
  error.
  *Freeze-frame: the design describes the experiment; it is not chosen by its result.*
- FDR Gate: why 20,000 tests need adjustment; p vs. padj.
- The Volcano: **the plot by hand** (`02_volcano.R`), then find the seven
  genes (up: EGFR, EREG, HBEGF, AXL; down: SOX10, MITF, PMEL). Just before,
  Dr. Vega names the three unnamed genes of the opening scene (EGFR, PMEL and
  a housekeeping gene).
- Pathway Gardens: **enrichment by hand** (`03_enrichment.R`): background,
  direction, adjusted p; read fold enrichment. *An enrichment is a hypothesis.*
- Council Chamber: **nf-core/differentialabundance** from a contrasts file
  and a params file; Haste Lab reveal and counterfactual; the **Master
  Launch Key** = the four small files and the two pinned releases.
- The ending, run as the debrief (about 12–14 min): the two-road diagram
  (Microscope scene `bypass`), the second-drug question (EGFR, with MEK
  discussed in the feedback) and Vega's closing pages on the links to
  experimental evidence and treatment (LO17).
- Exit ticket / final check: LO14–LO18.

> The instructor's three theory classes (tube → count matrix; counts →
> biology; how Salmon counts / STAR + Salmon) map onto Acts I–II, Act IV and
> the "Going deeper" guides of Act III respectively.

## 5. Assessment & evidence of learning

- **Formative:** in-game decision logs, exit tickets (auto-collected), freeze-frame polls.
- **Summative candidates:** (a) the files students write for the two pipeline launches; (b) a short individual write-up interpreting the class's PCA and DE results, including whether the design was confounded.
- **Transfer check:** a quiz using *real* screenshots (MultiQC, IGV, DE table) with no game graphics.

## 6. Constructive-alignment check (to be run with `/ts-align`)

| LO | Activity | Evidence |
|---|---|---|
| LO3 | No activity in Act I since ADR-0014 (the RIN decision was removed 2026-11-24). Trace reading needs an instructor-led example. | Exit ticket |
| LO8/LO3/LO13 | Flag tube 6 from the FastQC reports; confirm it after alignment (5'-3' bias, duplicates, PCA of the eight samples) and leave it out (ADR-0015) | Three MCQs (QC Observatory, Control Room) |
| LO5/LO15 | Design-formula outcome with the game's fixed tube split (the allocation decision was removed 2026-11-24, ADR-0014; LO5 itself is open) | Session 3 Council debrief; write-up |
| LO10 | Reference download from GENCODE release 50 (ADR-0009) | Requirement-checked commands |
| LO14/LO15 | DESeq2 script: design and contrast | Requirement-checked blanks; designs tried |
| LO17 | Enrichment script: background, direction, adjusted p | Requirement-checked blanks; MCQ |
| LO17 | Council: two-road diagram and second-drug question (an EGFR-bypass hypothesis and the experiment that would test it) | Second-drug question; debrief discussion |
| LO7 | Samplesheet & params at the Flow Engine console | Schema-validated attempts |
| LO9–LO11 | Tool commands by hand (Trim Galore, STAR, Salmon) | Requirement-checked commands; hint use |
| LO8/LO13 | MultiQC & PCA reading | Freeze-frame polls; exit ticket |
| LO16 | Volcano script and exploration | Requirement-checked blanks; find-the-seven-genes task |
| LO18 | Two pipeline launches (samplesheet + params; contrasts + params) | Auto-checked files (the Master Launch Key itself is now an information page, not a separate task) |
