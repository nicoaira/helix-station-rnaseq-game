# World Bible — *Helix Station*

> Status: **DRAFT v0.12** (2026-11-25, ADR-0016: Launch Bay moves to its own Command Deck and MultiQC stays on the Flow Deck). v0.11 (2026-11-25, ADR-0017: no session plan; the Director sets live how far teams may go; §4 and §9 edits approved by the instructor, 2026-11-25). v0.10 (2026-11-24, ADR-0015: tube 6 is flagged at the QC Observatory and left out at the Control Room). v0.9 (2026-11-24, ADR-0014: no Allocation Board and no RIN question; the tube split is fixed). v0.8 (2026-11-23, the instructor's second notes, ADR-0013: no Reality Cards (§1 rule 2, §6); the Haste Lab is first named at the Council (§2); Dr. Vega stands beside each of her stations and the keepers explain their computers (§5, "to confirm"); the data drive comes from the sequencer's workstation and is kept to the end (§3). v0.7 2026-11-22: §4 gained a paragraph of set dressing, "to confirm", ADR-0012; no other canon changed. 2026-11-14: lore review of ADR-0010 — §2 where tube 6's night happened (on Earth, before freezing) and that nobody on the station measures RIN, both new canon to confirm; §3 the Flow Engine's seven-sample samplesheet; §5 tube example; §6 card `the-study`). v0.6 (2026-11-13: ADR-0010 — two cell lines with two cultures each; every tube made with both kits; tube 6 damaged and left out after QC; §2 experiment, §6 card, §8 names). v0.5 (2026-11-13: the instructor's decisions of 2026-11-13 recorded in §2 — the Haste Lab signature "last year" and Vega's hint, the hidden genes of the opening scene, the hologram's second line, the two-road diagram; §2 answer as a hypothesis, experiment, cards; stale canon cleaned in §4–§6, §8 and §9 as listed in `lore-review-2026-11-12.md`). v0.4 (2026-11-13: §2 premise and mystery, §5 tube example and §8 naming changed for the simulated dataset, ADR-0009). Earlier: **DRAFT v0.3** (2026-11-12: §9 added — three sessions, Reference Vault download, shared indexes, Act IV by hand, second pipeline; §3 dated 2026-11-11; the rest is v0.2 of 2026-11-09 and partly stale, see `lore-review-2026-11-12.md`). Owner: course instructor. Canon for all in-game text.
> Any agent writing dialogue, room descriptions, or UI copy MUST follow the rules in §1.

Working title: **TUBE TO TRUTH — an RNA-seq expedition aboard Helix Station**
(Alternatives: *Read by Read*, *Station Seq*, *Counts & Consequences*.)

---

## 1. Non-negotiable lore rules

1. **Fiction may rename places and people — never tools, commands, file formats,
   parameters, or numbers.** `nextflow run nf-core/rnaseq`, `--trimmer`, FASTQ,
   STAR, Salmon, DESeq2, `padj`, Phred+33 appear with their real names and real
   behaviour. The station is fictional; the science is not.
2. **Every metaphor has its reality written down** (the ledger of §6). If a
   room exaggerates something (giant shears, a literal volcano), the station
   itself shows the real tool, the real command and the real output file: in
   its manual, its guide and its terminal. (Until 2026-11-23 a Reality Card
   carried this; the instructor removed the cards, ADR-0013.)
3. **No fake mechanisms.** A metaphor may simplify, never contradict. Example:
   the PCR animation may skip polymerase kinetics but must keep the doubling per
   cycle, the primer-binding sites on the adapters, and the plateau.
4. **Consequences, not punishment.** Mistakes change the data the players will
   see later (e.g., too little input RNA → a low-complexity library and high
   duplication in MultiQC; too many PCR cycles → over-amplification artefacts on
   the size trace). Nobody "dies", nobody is blamed by name in class-wide views.
5. **Brand names only as factual references** (e.g., "Illumina sequencers work
   like this"). In-world machines get fictional names (the *Lumen* sequencer).
6. Tone: warm, curious, lightly funny sci-fi for adults (undergraduates).
   Puns are welcome in names; explanations stay precise.

## 2. Premise

Helix Station is an orbiting research facility whose crew answers biomedical
questions sent up from Earth. *(Changed 2026-11-13 by the instructor's
decision, ADR-0009: the asthma request and the airway study are replaced.)*
An oncology team on Earth has sent a puzzle:

> *"Our new drug, HXS-6014, blocks BRAF V600E, the faulty switch that keeps
> many melanoma cells dividing. In two melanoma cell lines it stopped the
> growth. After some weeks the cells grew again, with the drug still there.
> HXS-6014 still binds BRAF, and their DNA shows no new mutation. What
> changed?"*

The players are a new cohort of **Trainee Analysts**. The **Station Director**
(the instructor's avatar) leads the mission. The drug, the cell lines, the
experiment and the reads are **invented** (a simulated dataset); the genes, the
pathway and every tool are real.

**The experiment** (the Docking Bay briefing, ADR-0010). The Earth team sent two
melanoma cell lines, HM27 and HM41, and from each line four dishes: two of
the **sensitive** cells and two of the **resistant** cells that grew back
(biological replicates). All dishes are grown with HXS-6014. Eight tubes, in
tube order line, condition, culture (`HM27_sensitive_rep1` … `HM41_resistant_rep2`);
their libraries, made on the Bench Deck with the kit of each tube, carry unique
dual indexes UDI0001–UDI0008 and give about 25 million read pairs each.
**Tube 1** is the practice tube of the by-hand stations and always goes to
Kit A. **Tube 6** (`HM41_sensitive_rep2`): the Earth team's notes say its
cells waited a night on a bench on Earth before they were frozen for the trip
(nobody on the station is at fault). On the Bench Deck the trainees see how
libraries are prepared (Liga asks no RIN question since ADR-0014). Tube 6's library
fails QC (duplicates, adapter, half
the reads, 3' bias); the trainees flag it at the QC Observatory, confirm it
at the MultiQC Room after the automated run and leave it out there
(ADR-0015); the analysis uses seven samples. *(New canon 2026-11-14, author's
decision under the instructor's "take the decisions on your own"; to
confirm.)* The sample table has the columns `line`,
`condition` (`sensitive` = reference, `resistant`) and `batch` (the kit, from
the trainees' tube split). *(Changed 2026-11-13, ADR-0010: was four lines,
one dish of each condition.)*

**The answer is a hypothesis.** The trainees find that the resistant cells
make far more EGFR mRNA and more mRNA of the growth factors that switch EGFR
on, and switch down their pigment-cell genes; EGFR may pass the growth signal
around the blocked BRAF (EGFR → RAS → CRAF → MEK → ERK). RNA-seq shows the
mRNA, not the proteins or the signal: the next experiment would test it.

**The genes behind the curtain** *(instructor's decision, 2026-11-13)*.
The opening scenes identify three example genes as Gene A, Gene B and
Gene C. At the Volcano in Act IV, Dr. Vega reveals their names. Gene A
is EGFR, Gene B is SDHB and Gene C is PMEL. SDHB is a housekeeping gene
chosen from the data by a stated rule (F-SIM-005).

**The ending** *(instructor's decisions, 2026-11-12 and 2026-11-13)*. Before
the last question Dr. Vega shows a simple two-road diagram (Magic Microscope
scene `bypass`): the normal road, BRAF V600E → MEK → ERK, blocked by
HXS-6014, and the side road, EGFR → RAS → CRAF, meeting it at MEK. The last
question asks which protein a second drug should block. The answer is
**EGFR**. MEK is acknowledged as a sound idea: both roads pass through it, and
real melanoma treatment pairs BRAF and MEK blockers (F-BIO-008, F-CLIN-004). A
higher dose is wrong (the drug still binds BRAF; the signal goes around it),
and so is SOX10 (losing SOX10 is what raises EGFR, F-BIO-006). Vega's closing
pages explain which parts of the study are fictional and how the hypothesis
relates to real experiments and treatments (F-SIM-001, F-CLIN-002–004).

**The mystery** *(changed 2026-11-13, instructor's decision)*. Last year the
*Haste Lab* on a sister station published a "resistance signature" for
HXS-6014 of thousands of genes. Nobody has reproduced it. Until 2026-11-23
Dr. Vega hinted at it once in Act I (*"The Haste Lab sent the team a
'resistance signature' of thousands of genes that nobody has reproduced; I
have a guess why, but I would rather you find out."*). The instructor's notes
of 2026-11-23 ask to remove that page ("A list nobody could repeat"). The
Haste Lab is now first named by its hologram in the Council Chamber. The
explanation stays in the Council Chamber: the Haste
Lab prepared all sensitive samples with one kit on one day and all resistant
samples with another, so the kit and the resistance became one variable:
their signature mixed real resistance genes with the kit's, and nobody could
tell them apart (a confounded design; cf. the mouse/human ENCODE re-analysis
debate, Lin et al. 2014 vs. Gilad & Mizrahi-Man 2015). The hologram adds:
*"Some of our genes were surely real. We could never say which."* (confounding
hides real effects, too). Whether the trainees repeat that mistake depends on
the tube split they make in Act I; the PCA in the MultiQC Room is their first
clue.

## 3. The Conduit (why every tool is run by hand before the pipeline)

> Canon since 2026-11-11 (instructor request, ADR-0007). It replaces the
> earlier "Checkpoint Protocol" (staged `nextflow run` with `-resume`).

**Problem.** A pipeline hides its tools. Students should first run each tool
themselves, then see the pipeline as the same commands, automated.

**In-world explanation.** Years ago an untrained operator launched the
station's whole pipeline with the wrong genome and overwrote months of results
("the Great Overwrite"). The Director shut down **the Conduit** — the line
that carried data from station to station — and set the **Hand-Run Rule**:

- No step may be automated until someone has run it by hand.
- Each chamber's keeper knows *what* their run must achieve but only ever
  pressed a button; the trainee helps them find the tool's options (the
  manual is beside every console).
- When a tool has been run by hand, its segment of the Conduit lights up
  green, up to the node on the chamber floor.
- Until then, results travel on foot: each station writes its output to the
  trainee's **data drive**, which is carried to the next chamber.
- The trainee reviews the practice MultiQC report after Salmon Run to unlock
  the **Launch Bay** door at FASTQ Intake. At the **Flow Engine** on the Command
  Deck, the trainee prepares a samplesheet for all eight
  samples (the console sends back one that leaves a tube out, the flagged tube 6
  included: ADR-0015), a params file, one launch. The **courier cart** then carries the
  data along the Conduit. The trainee pockets the drive, then returns to the
  MultiQC Room to inspect the eight-sample run.
- The Master Launch Key at the Council names the two input files for each
  pipeline and the two pinned releases.

**Teams (canon since 2026-11-11).** Trainees work in pairs. A team chooses a
name and a colour; both wear lab coats in that colour. A trainee who arrives
alone is paired with **Trainee Vela**, a quiet lab partner who follows them
and prepares the other four tubes (Vela never types a command for them). On
the Bench Deck each partner carries a rack of four oversized sample tubes
(sensitive teal, resistant orange) and each takes tubes of both colours.
In a class, every team has its own lane of the Conduit in its colour; playing
alone, the single lane is green. **K-mer** is the station's optional helper
robot (ADR-0008): each team has one, in the team's colour, hovering beside
whichever member the team chooses; it gives hints before answers and can be
wrong. Each team also has its own **sample table** in the Briefing Corner,
where its eight tubes wait.

**Why this device:** it is how the skill is really learnt — commands first on
a small test file, then a pipeline — and nothing in it is false: the tools,
options, outputs and the pipeline's parameters are the real ones.

## 4. Map & acts (acts are story units, §9)

```
                 ┌──────────────────── BENCH DECK (Act I) ────────────────────┐
 Docking Bay ─▶ Briefing Room ─▶ Cold Room ─▶ Library Bench ─▶ QC Bay ─▶ Sequencing Core
 (join/avatar)  (design &        (RNA extr.  (enrich, frag,   (TapeStation, (Lumen sequencer,
                 allocation)      & RIN)      cDNA, ligation,  Qubit/qPCR,   SBS, demux →
                                              PCR, cleanup)    pooling)      FASTQ cartridges)
                 └──────────────────────────────────────────────────────────────┘
                 ┌──────────── FLOW DECK (Acts II–III: the pipeline chambers) ───────────┐
 FASTQ Intake ─▶ QC Observatory ─▶ Trimming Mill ─▶ Alignment Starfield
 (inspect reads)  (FastQC)          (Trim Galore)     (genome + GTF, STAR)
      ─▶ Salmon Run ─▶ MultiQC Room
         (quantification) (practice report, then full-run report and PCA)
                 └──────────────────────────────────────────────────────┘
                       FASTQ Intake hatch ⇅
                 COMMAND DECK: Launch Bay (Flow Engine / Nextflow)
                 ┌──────────── OBSERVATORY DECK (Act IV: statistics & meaning) ──────────┐
 Oracle of Dispersion ─▶ FDR Gate ─▶ The Volcano ─▶ Pathway Gardens ─▶ Council Chamber
 (normalisation,        (multiple    (volcano/MA,   (enrichment,       (debrief, Haste Lab
  NB model, design      testing,     find the genes biological story)   reveal, the bypass,
  formula)              BH)          that changed)                      the second drug,
                                                                        Master Launch Key)
                 └────────────────────────────────────────────────────────────────────┘
```

**Bench Deck as built (2026-11-09, instructor request):** the Bench Deck is
**one open-plan laboratory**, not a chain of rooms. Its areas sit side by
side in the same space:

- the **Docking Bay** airlock where trainees arrive;
- the **Briefing Corner**, with the teams' sample tables and the meeting table (no Allocation
  Board since ADR-0014: the tubes wait there already shared out between the two kits);
- the **Library Bench** islands, with the fume hood, fridge, −80 °C freezer
  and sink along the wall;
- the **PCR Station**, with Polly and the QC instruments;
- the **Sequencing Core**, with the Lumen and its connected workstation
  where trainees copy their FASTQ files to the data drive.

A gold marker shows the next station. Blast doors start at the exit to the
Flow Deck, where the Conduit begins (§3). The Cold Room and QC Bay
above are not separate rooms yet: RNA extraction and the size-trace
instrument appear as lab furniture.

*Set dressing added 2026-11-22 (ADR-0012; author's choices, to confirm):* by the
airlock stands the insulated box in which the Earth team's cells arrived; by the
water cooler, a sofa and a low table (the trainees' corner); each team's sample
table stands on one shared rug, and only the tables of teams that exist are
there (all in the Briefing Corner). At FASTQ Intake a dock holds the sixteen
FASTQ cartridges, two per sample. The bookshelf that stood there now stands in
the Council Chamber: the station's mission records (not reference files, which
the station keeps no copies of, §9). The Lab Notebook (key N) gained a station
map and a shelf of the Magic Microscope scenes already seen. The MultiQC Room is the last chamber of the Flow Deck and has two screens.
The Command Deck has its own hatch, instrument panels and a window into space.

**Flow Deck as built (ADR-0007, ADR-0013 and ADR-0016):** FASTQ Intake
(inspect the reads from the data drive) → QC Observatory (FastQC, Phred) →
Trimming Mill (Trim Galore, Cutter) → Alignment Starfield (genome and
annotation download, STAR with the shared index; building the index is
optional; Nav) → Salmon Run (transcripts download, counting; the strand check
is on the detailed route; Salma) → MultiQC Room (the practice report unlocks
the return passage and Launch Bay). The Launch Bay workstation starts the
automated run. The trainee returns through FASTQ Intake to review MultiQC and
PCA for the full run. There is no Reference Vault and no Archivist any
more (removed 2026-11-12, §9): each crew fetches the reference files at the
station that uses them.

Acts (detail in `docs/pedagogy/course-map.md`). Acts are story units: Act I =
Bench Deck; Act II = FASTQ Intake → Trimming Mill; Act III = Alignment
Starfield → MultiQC Room and Command Deck; Act IV = Observatory Deck and
Council Chamber. Nothing fixes which of them a class session covers: the
Director decides live how far the class goes (ADR-0017, §9).

## 5. Characters

| Character | Where | Function | Voice |
|---|---|---|---|
| **Station Director** | everywhere | Instructor avatar (GM). In solo mode an NPC, *Dr. Vega*, takes this role. Since 2026-11-23 (ADR-0013, to confirm) she stands beside each station she hosts, one at a time: the Docking Bay, the FASTQ inspection computer, the Launch Bay workstation, the Volcano, the Pathway Gardens and the Council console. She explains the task there, and the computer opens its terminal once she has. | Calm, Socratic |
| **Liga** | Library Bench | Ligation & library-prep mentor | Precise, a little fussy about pipetting |
| **Polly** | PCR station | Thermocycler robot; counts cycles aloud; warns about over-amplification | Cheerful, exponential enthusiasm |
| **The Lumen** | Sequencing Core | Talking sequencer; explains clusters, colours, cycles | Ceremonial, speaks in cycles |
| **Phred** | QC Observatory | Rates everything with Q-scores ("that remark was Q12 at best") | Dry humour |
| **Cutter** | Trimming Mill | Foreman of the shears; adapters are "the bits we glued on ourselves" | Blunt, practical |
| **Nav** | Alignment Starfield | Pilot who maps reads to coordinates; loves splice junctions | Adventurous |
| **Salma** | Salmon Run | Guide who shares ambiguous reads fairly between transcripts (EM) | Diplomatic |
| **The Oracle of Dispersion** | Observatory | Explains normalisation, the negative binomial, design formulas | Cryptic but honest; always shows the formula |
| **The Twin Wardens** | FDR Gate | Guard the gate of multiple testing ("Twenty thousand tests walk in…") | Finish each other's sentences |
| **Haste Lab hologram** | Council Chamber | The cautionary tale; never mocked, it explains its own mistake (§2) | Regretful, candid |

The Archivist (Reference Vault) was removed on 2026-11-12 (§9): crews fetch
the reference themselves.

Player avatars: chosen at the Docking Bay. Each trainee carries a rack of four
tubes (e.g., *Tube 4 — HM27_resistant_rep2*) through Act I (§3).

## 6. Metaphor ↔ reality ledger

> The station manuals, guides and terminal outputs show how the metaphors
> connect to practice (ADR-0013).

| In-game | Reality |
|---|---|
| Magic Microscope | Schematic molecular animation. The scene metadata records the simplifications. |
| The BRAF "stuck switch" (scene `braf`) | BRAF V600E can sustain downstream signalling without RAS input (F-BIO-003). |
| The study (Docking Bay briefing) | The experiment behind the game: two invented melanoma lines, two cultures each of sensitive and resistant cells, all grown with HXS-6014; eight tubes; reads simulated for each tube with both kits, and the trainees' tube split picks which they get; a simulated dataset (F-SIM-001, ADR-0010). |
| FASTQ cartridges | Demultiplexed `fastq/<sample>_1.fastq.gz` / `fastq/<sample>_2.fastq.gz` files (one pair per sample). |
| The Conduit, the data drive, the courier cart, the Flow Engine | A workflow manager (Nextflow) running a pipeline (nf-core/rnaseq): the tools run by hand, chained for every sample from a samplesheet and a params file. |
| Quality mountains | FastQC "per base sequence quality" plot, aggregated in MultiQC. |
| Giant shears | Adapter/quality trimming (Trim Galore or fastp), `--trimmer`. |
| Reference download (Alignment Starfield, Salmon Run) | Genome FASTA, annotation GTF and transcripts of the *same* GENCODE release (release 50, ADR-0009); the shared STAR and Salmon indexes. |
| Starfield jumps | Spliced alignment across introns (STAR). |
| Salmon Run | Transcript quantification; ambiguous reads shared by EM; gene-level summarisation. |
| MultiQC Room screens | MultiQC from the practice library's manual steps. After launch, MultiQC and DESeq2-QC PCA from the run of all eight samples. |
| Launch Bay hatch | Permission to automate after checking the practice run. |
| Oracle | DESeq2: size factors, dispersion, negative-binomial GLM, design formula. |
| FDR Gate | Benjamini–Hochberg adjusted p-values (`padj`). |
| The Volcano | Volcano plot: log2 fold change vs −log10(adjusted p). |
| Pathway Gardens | Functional enrichment (ORA/GSEA) — with its caveats. |
| Haste Lab | Confounded design: batch indistinguishable from condition. |
| The two roads (Microscope scene `bypass`) | The MAPK pathway: BRAF V600E → MEK → ERK, and EGFR → RAS → CRAF meeting it at MEK (F-BIO-004, F-BIO-008). |
| Vega's closing pages | The fictional study and its links to real genes, pathways and treatments (F-SIM-001, F-CLIN-002–004). |

Retired with the Checkpoint Protocol (2026-11-11, ADR-0007, §3): the rows
"Blast doors" (a stage finishing with exit status 0), "Cache Vault" (`work/`,
`-resume`) and "Checkpoint Protocol" (incremental runs with `-resume`).

## 7. Visual language

- Top-down **3/4 pixel art** in the spirit of Fields of Mistria and Stardew
  Valley, drawn by code one art pixel at a time:
  - 16-pixel tiles, chunky outlines and hue-shifted shading, with walls that
    show their front face;
  - small chibi characters with walk cycles, who hold carried things (the data
    drive, the tube rack) overhead with both arms; NPCs blink and turn toward you;
  - large talking portraits in dialogue, with moving mouths.
  Decided in ADR-0011 (2026-11-15), which replaces the vector illustration of
  ADR-0006 at the instructor's request.
- Bench Deck: warm white/cyan lab palette; Flow Deck: industrial, darker,
  pipes carrying glowing "data"; Observatory Deck: night sky, plots as
  constellations and terrain.
- Each chamber's centrepiece is an **exaggerated metaphor** of its step:
  shears for trimming, a star map for alignment, fish ladders for
  quantification, a literal volcano for the volcano plot.
- Colour-blind-safe palettes everywhere plots appear (Okabe–Ito / viridis).

## 8. Naming conventions for content authors

- *(Changed 2026-11-13, ADR-0009; names approved by the instructor
  2026-11-13; two lines since ADR-0010.)* The two melanoma cell lines have
  invented names: **HM27, HM41** (F-SIM-008). "HM" ("Helix melanoma") is the station's
  catalogue code for incoming melanoma lines; the lines themselves come from
  the Earth team. Samples are
  `<line>_<condition>_rep<culture>` (e.g., `HM27_sensitive_rep1`); sensitive
  tubes are teal, resistant tubes orange. FASTQ files are
  `fastq/<sample>_1.fastq.gz` / `_2`; the by-hand stations use the first
  200,000 read pairs of HM27_sensitive_rep1 (tube 1, Kit A) in `raw_reads/`.
- The drug is **HXS-6014** (an invented code, F-SIM-002). Real drug names
  appear only where the game speaks about the real world (vemurafenib,
  dabrafenib, encorafenib, cetuximab…): the Advanced text of the first
  Microscope scene and Dr. Vega's last pages at the Council.
- Kits are fictional but plausible: **Kit A "ClassicPrep"**, **Kit B "QuickPrep"**
  (the latter introduces the simulated technical artefact). Both are
  **stranded poly-A kits** with unique dual indexes (two 8-letter indexes per
  library), 2 × 100-base reads. Strandedness is not taught in class (the
  instructor's decision); the pipeline's `strandedness: auto` check reports
  the reads as reverse-stranded.
- Parameter names, file names and log lines: copy verbatim from the pinned
  nf-core/rnaseq release (see `docs/science/`).

## 9. Canon added on 2026-11-12 (instructor requests)

These follow from the instructor's requests of that day (ADR-0007 addendum).
The older sections above were cleaned on 2026-11-13 (v0.5); where any still
disagrees, this section wins. The lore review of 2026-11-12 lists what was
stale and what still needs a decision (`docs/lore/lore-review-2026-11-12.md`).

- **No session plan** (ADR-0017, 2026-11-25). Nothing in the game says what
  a class session covers. Acts are story units. With gates on, the Director
  sets live how far teams may go. The game is in English only.
- **The Reference Vault keeps no copies.** The Great Overwrite was a launch
  with the wrong genome. Since then every crew fetches the reference itself
  — genome, annotation and transcripts, from GENCODE — and so knows which
  release it used (GENCODE release 50 since ADR-0009, 2026-11-13; the
  stations were re-recorded on it the same day). *Changed
  2026-11-12 (instructor's note): the
  Archivist and the Reference Vault station are removed. Each crew fetches a
  file at the computer of the station that uses it: genome and annotation at
  the Alignment Starfield (Nav), transcripts at Salmon Run (Salma). Sections
  above that still name the Archivist or the Reference Vault are out of date.*
- **Terminals belong to computers.** *(2026-11-12, instructor's note.)* A
  terminal opens only at a computer. Talking to a keeper never opens one:
  keepers stand beside their station's computer.
- **The indexes are shared.** The station keeps the STAR and Salmon
  indexes, built once from GENCODE release 50 (`index/star`, `index/salmon`). A crew
  member may build one by hand, but nobody has to: the Hand-Run Rule is about
  the steps done for each sample, and an index is made once for everyone.
- **The cart stops at the Observatory Deck.** The Conduit, once lit, carries
  the reads as far as the count table. Past the Observatory door nothing has
  been run by hand yet, so the rule applies again. The trainee uses the
  count table on their drive and runs DESeq2 with the Oracle, the volcano
  plot with Dr. Vega and enrichment at the Pathway Gardens as R scripts.
- **The Pathway Gardens** are a planted corner of the Council Chamber. They
  have no keeper yet; Dr. Vega hosts.
- **A second pipeline.** At the Council console the trainee teaches the Flow
  Engine once more: nf-core/differentialabundance, from a contrasts file and
  a params file.
- **The Master Launch Key** is the four small files (samplesheet and params
  for the reads; contrasts and params for the statistics) with the two pinned
  releases.
- **Two routes.** "Simple" is the class route. "Advanced" adds detail for
  those who want it after class (how the indexes are built, and more).
