# World Bible — *Helix Station*

> Status: **DRAFT v0.17** (2026-11-26, ADR-0021, instructor's decisions: the keepers run the trainee's command on the full files of all eight tubes, tube 1 included, into `full/`, and show the full run's outputs edited to the typed command; Salma's count table is the full run's table, so there is no pilot count table; Nav's station adds the first alignments of the BAM with `samtools view`; §2, §3, §4, §6, §8, §9). v0.16 (2026-11-26: §8, the by-hand stations and the keepers use the first 2,000,000 read pairs of each tube, the depth set by ADR-0020's feasibility test). v0.15 (2026-11-26, ADR-0020, instructor's decisions: once the trainee's command works on tube 1, the station's keeper runs the same command on the other seven tubes, at the same pilot depth (§3, new §6 row); no practice report: the MultiQC Room has one screen wall, the full run's report and PCA, after the first launch; Salmon Run opens the way down to the Observatory Deck and Salma hands over the pilot count table; Act III ends at Salmon Run). Before that, v0.14 (2026-11-26, instructor decision, 2026-11-26: the full run's MultiQC report and PCA are read back in the MultiQC Room, between the two launches; no bookshelf and no key prop on the Command Deck). Before that, v0.13 (2026-11-25, ADR-0019, approved by the instructor: the Observatory Deck becomes a hand-run line in the pipeline's order — the Sieve (new keeper, Tally), the Oracle, the Volcano, the Pathway Gardens — on a pilot count table; both launches, the full results and the ending on the Command Deck, with two text-free metro-map panels and a count cartridge between them; the FDR Gate, the Twin Wardens, the Council Chamber and the Haste Lab removed). v0.12 (2026-11-25, ADR-0016: Launch Bay moves to its own Command Deck and MultiQC stays on the Flow Deck). v0.11 (2026-11-25, ADR-0017: no session plan; the Director sets live how far teams may go; §4 and §9 edits approved by the instructor, 2026-11-25). v0.10 (2026-11-24, ADR-0015: tube 6 is flagged at the QC Observatory and left out at the Control Room). v0.9 (2026-11-24, ADR-0014: no Allocation Board and no RIN question; the tube split is fixed). v0.8 (2026-11-23, the instructor's second notes, ADR-0013: no Reality Cards (§1 rule 2, §6); the Haste Lab is first named at the Council (§2); Dr. Vega stands beside each of her stations and the keepers explain their computers (§5, "to confirm"); the data drive comes from the sequencer's workstation and is kept to the end (§3). v0.7 2026-11-22: §4 gained a paragraph of set dressing, "to confirm", ADR-0012; no other canon changed. 2026-11-14: lore review of ADR-0010 — §2 where tube 6's night happened (on Earth, before freezing) and that nobody on the station measures RIN, both new canon to confirm; §3 the Flow Engine's seven-sample samplesheet; §5 tube example; §6 card `the-study`). v0.6 (2026-11-13: ADR-0010 — two cell lines with two cultures each; every tube made with both kits; tube 6 damaged and left out after QC; §2 experiment, §6 card, §8 names). v0.5 (2026-11-13: the instructor's decisions of 2026-11-13 recorded in §2 — the Haste Lab signature "last year" and Vega's hint, the hidden genes of the opening scene, the hologram's second line, the two-road diagram; §2 answer as a hypothesis, experiment, cards; stale canon cleaned in §4–§6, §8 and §9 as listed in `lore-review-2026-11-12.md`). v0.4 (2026-11-13: §2 premise and mystery, §5 tube example and §8 naming changed for the simulated dataset, ADR-0009). Earlier: **DRAFT v0.3** (2026-11-12: §9 added — three sessions, Reference Vault download, shared indexes, Act IV by hand, second pipeline; §3 dated 2026-11-11; the rest is v0.2 of 2026-11-09 and partly stale, see `lore-review-2026-11-12.md`). Owner: course instructor. Canon for all in-game text.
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
Kit A: the trainees run each tool on a slice of it, and the keepers repeat the
command on the full files of every tube, tube 1 included (§3). **Tube 6** (`HM41_sensitive_rep2`): the Earth team's notes say its
cells waited a night on a bench on Earth before they were frozen for the trip
(nobody on the station is at fault). On the Bench Deck the trainees see how
libraries are prepared (Liga asks no RIN question since ADR-0014). Tube 6's library
fails QC (duplicates, adapter, half
the reads, 3' bias); the trainees flag it at the QC Observatory, keep it out
of the count table they use by hand, confirm it in the MultiQC Room after the
automated run and leave it out there (ADR-0015, ADR-0019, ADR-0021); the analysis uses seven
samples. *(New canon 2026-11-14, author's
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
Gene C. On the Command Deck in Act IV, with the full results (ADR-0019),
Dr. Vega reveals their names. Gene A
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

**The mystery** *(retired 2026-11-25, ADR-0019, instructor's decision)*. The
Haste Lab and its confounded study are no longer part of the story. The
Docking Bay question (why do the resistant cells survive?) carries Act IV on
its own.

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
- *(Added 2026-11-26, ADR-0020; changed the same day, ADR-0021.)* Once the
  trainee's command works on the practice slice of tube 1, the keeper runs
  **the same command, with only the sample name and the folders changed**, on
  the full files of all eight tubes, tube 1 included: the reads from
  `fastq/`, the results into `full/`. The trainee watches the keeper's runs in
  the terminal. A command is tried on a small slice first, then repeated
  for every sample with only the names changed. (What the keepers' runs show are the full
  pipeline run's outputs, edited to the typed command: F-SIM-013, §6.)
- When a tool has been run by hand, its segment of the Conduit lights up
  green, up to the node on the chamber floor.
- Until then, results travel on foot: each station writes its output to the
  trainee's **data drive**, which is carried to the next chamber.
- *(Changed 2026-11-25, ADR-0019; 2026-11-26, ADR-0020, ADR-0021.)* At the
  end of Salmon Run, Salma joins the keepers' Salmon results of the seven
  tubes without a flag into one gene table, the **count table** (tube 6 stays
  aside). Finishing Salmon Run opens the way down to the **Observatory Deck**,
  through the floor of the MultiQC Room, where the statistics are run by hand
  on that count table (§9). There is no practice report.
- When the last Observatory step is done, the **Launch Bay** hatch at FASTQ
  Intake opens. At the **Flow Engine** on the Command Deck, the trainee
  prepares a samplesheet for all eight samples (the console sends back one
  that leaves a tube out, the flagged tube 6 included: ADR-0015), a params
  file, one launch. The **courier cart** then carries the data along the
  Conduit, and the **left panel** lights room by room. The trainee walks back
  down to the MultiQC Room, reads the eight-sample run on its screen wall
  and leaves tube 6 out (*changed 2026-11-26, instructor decision, 2026-11-26*). Back on the
  Command Deck, the **count cartridge** has slid from the left panel to the
  right one. Then they write the contrasts and params files and launch
  nf-core/differentialabundance: the **right panel** lights.
- The Master Launch Key, earned at the end on the Command Deck, names the two
  input files for each pipeline and the two pinned releases.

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
      ─▶ Salmon Run ─▶ MultiQC Room ⇣ floor door to the Observatory Deck
         (quantification; (passage back to FASTQ Intake; screens dark
          count table)     until the first launch, then the full run's
                           MultiQC and PCA)
                 └──────────────────────────────────────────────────────┘
                 ┌──────────── OBSERVATORY DECK (Act IV: statistics by hand) ────────────┐
 The Sieve ─▶ Oracle of Dispersion ─▶ The Volcano ─▶ Pathway Gardens
 (low-count    (normalisation, NB      (cut-offs, FDR,  (g:Profiler,
  filter)       model, design formula)  volcano plot)    up and down)
                 └──────────────────────────────────────────────────────┘
                       FASTQ Intake hatch ⇅ (opens after the Pathway Gardens)
                 COMMAND DECK: Launch Bay (Flow Engine, two metro-map panels):
                 both launches, the full results, the ending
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
FASTQ cartridges, two per sample. The bookshelf that stood there is gone, and
the Command Deck has no bookshelf and no key prop either (instructor decision, 2026-11-26): the Master
Launch Key is named only in Dr. Vega's last pages, as its four files. The Lab Notebook (key N) gained a station
map and a shelf of the Magic Microscope scenes already seen. The MultiQC Room is the last chamber of the Flow Deck and has one screen wall: after the first launch, the full run's MultiQC report and PCA (instructor decisions, 2026-11-26; ADR-0020: no practice report).
The Command Deck has its own hatch, a window into space and, either side of
it, two instrument panels: text-free metro maps of the Flow Deck (left) and of
the Observatory Deck (right), joined by a pipe under the window (ADR-0019).

**Flow Deck as built (ADR-0007, ADR-0013 and ADR-0016):** FASTQ Intake
(inspect the reads from the data drive) → QC Observatory (FastQC, Phred) →
Trimming Mill (Trim Galore, Cutter) → Alignment Starfield (genome and
annotation download, STAR with the shared index, then the first alignments of
the BAM with `samtools view`; building the index is optional; Nav) → Salmon Run
(transcripts download, counting; the strand check is on the detailed route;
Salma, who then hands over the count table;
finishing it opens the way down to the Observatory Deck and the passage back
to FASTQ Intake, ADR-0020) → MultiQC Room (the way down is a door in its floor,
and a passage joins it to FASTQ Intake; both open when Salmon Run is done. Its
screen wall stays dark until the first launch, then shows the full run's
MultiQC report and PCA, instructor decision, 2026-11-26).
At each by-hand station the keeper repeats the trainee's command on the full
files of every tube (§3). Both
automated runs start on the Command Deck, after the Observatory Deck; the
full differential abundance results are read there (ADR-0019). There is no Reference Vault and no Archivist any
more (removed 2026-11-12, §9): each crew fetches the reference files at the
station that uses them.

Acts (detail in `docs/pedagogy/course-map.md`). Acts are story units: Act I =
Bench Deck; Act II = FASTQ Intake → Trimming Mill; Act III = Alignment
Starfield → Salmon Run; Act IV = Observatory Deck, Command Deck and the
return to the MultiQC Room (ADR-0020). Nothing fixes which of them a class session covers: the
Director decides live how far the class goes (ADR-0017, §9).

## 5. Characters

| Character | Where | Function | Voice |
|---|---|---|---|
| **Station Director** | everywhere | Instructor avatar (GM). In solo mode an NPC, *Dr. Vega*, takes this role. Since 2026-11-23 (ADR-0013, to confirm) she stands beside each station she hosts, one at a time: the Docking Bay, the FASTQ inspection computer, the Launch Bay workstation, the Volcano, the Pathway Gardens and the Command Deck screens. She explains the task there, and the computer opens its terminal once she has. | Calm, Socratic |
| **Liga** | Library Bench | Ligation & library-prep mentor | Precise, a little fussy about pipetting |
| **Polly** | PCR station | Thermocycler robot; counts cycles aloud; warns about over-amplification | Cheerful, exponential enthusiasm |
| **The Lumen** | Sequencing Core | Talking sequencer; explains clusters, colours, cycles | Ceremonial, speaks in cycles |
| **Phred** | QC Observatory | Rates everything with Q-scores ("that remark was Q12 at best") | Dry humour |
| **Cutter** | Trimming Mill | Foreman of the shears; adapters are "the bits we glued on ourselves" | Blunt, practical |
| **Nav** | Alignment Starfield | Pilot who maps reads to coordinates; loves splice junctions | Adventurous |
| **Salma** | Salmon Run | Guide who shares ambiguous reads fairly between transcripts (EM) | Diplomatic |
| **The Oracle of Dispersion** | Observatory | Explains normalisation, the negative binomial, design formulas | Cryptic but honest; always shows the formula |
| **Tally** | The Sieve | Keeps a tally of every gene in every tube; helps the trainee keep the genes with enough counts to count as measured | Brisk and exact, a bookkeeper ("Seen once, it's a rumour. Seen in every tube, it's a record.") |

The Archivist (Reference Vault) was removed on 2026-11-12 (§9): crews fetch
the reference themselves. The Twin Wardens (FDR Gate) and the Haste Lab
hologram (Council Chamber) were removed on 2026-11-25 with their rooms
(ADR-0019): the FDR is taught at the Volcano's cut-offs.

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
| The keeper repeats your command on every tube | The same command run for every sample, only the sample name and the folders changed (the full files in `fastq/`, the results in `full/`): what a Nextflow process does for each row of the samplesheet (F-NF-006). The pipeline also uses its own options and adds steps not run by hand (F-NF-006, ADR-0021 "How" 5), so the metaphor stops at "the same tool for every sample". Testing a command on a small slice before running it on all is real practice (ADR-0020). What the keepers' runs show are the full nf-core/rnaseq run's per-sample outputs, with the files that hold a command edited to the typed one; numbers that depend on the pipeline's options differ slightly from what the typed command would give (F-SIM-013, ADR-0021). |
| MultiQC Room screen | After the first launch, the eight-sample MultiQC report and DESeq2-QC PCA. |
| Salma's count table | In the story the keepers count the full files of the seven unflagged tubes with the trainee's command and Salma joins them with tximport. In reality it is the full nf-core/rnaseq runs' `salmon.merged.gene_counts.tsv` (each tube's column from the run of its kit), without tube 6: the same table the scenario packs use (F-QUANT-006, F-SIM-013, ADR-0021). |
| The Observatory line | The differential abundance steps run by hand, in nf-core/differentialabundance's order. |
| The Sieve | Low-count filter before testing: `CUSTOM_MATRIXFILTER` (`filtering_min_abundance`, `filtering_min_samples`); the kept genes are the enrichment background. |
| Oracle | DESeq2: size factors, dispersion, negative-binomial GLM, design formula. |
| The Volcano's cut-offs | Benjamini–Hochberg adjusted p-values (`padj`) and the fold-change cut-off (`differential_max_qval`, `differential_min_fold_change`). |
| The Volcano | Volcano plot: log2 fold change vs −log10(adjusted p). |
| Pathway Gardens | Over-representation analysis with g:Profiler (gprofiler2), up and down genes as two lists, against the genes kept by the Sieve — with its caveats. |
| Launch Bay hatch | Permission to automate, given once every step has been run by hand (after the Pathway Gardens, ADR-0019). |
| Metro-map panels (Command Deck) | A pipeline's progress, drawn as a small map of the deck where its steps were run by hand: a room lights when the pipeline runs that step. Dark side branches: options the pipeline offers but this run does not take. Invented, text-free drawings; nf-core's own metro maps look different. |
| The count cartridge between the panels | nf-core/rnaseq's `results/star_salmon/salmon.merged.gene_counts.tsv` (with `salmon.merged.gene_lengths.tsv`) becoming nf-core/differentialabundance's `matrix` and `feature_length_matrix`. |
| Command Deck screens | The full differential abundance results. |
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
  2,000,000 read pairs of HM27_sensitive_rep1 (tube 1, Kit A) in `raw_reads/`;
  the keepers' repeats use the full files of every tube and write to `full/`
  (ADR-0021).
- The drug is **HXS-6014** (an invented code, F-SIM-002). Real drug names
  appear only where the game speaks about the real world (vemurafenib,
  dabrafenib, encorafenib, cetuximab…): the Advanced text of the first
  Microscope scene and Dr. Vega's last pages on the Command Deck.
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
- **The Observatory Deck has its own line.** *(Rewritten 2026-11-25,
  ADR-0019.)* The Conduit carries the reads as far as the count table; past
  the Observatory door nothing has been run by hand yet, so the Hand-Run Rule
  applies again. The trainee runs the deck's steps by hand, in the second
  pipeline's order (the Sieve with Tally, DESeq2 with the Oracle, the
  cut-offs and the volcano plot with Dr. Vega, g:Profiler at the Pathway
  Gardens), on **Salma's count table**: the keepers made it by running the
  trainee's own commands on the full files of each tube (ADR-0021); Salma
  joined the seven unflagged tubes into one table. The courier cart and the
  Flow Engine run only from the Command Deck.
- **The Pathway Gardens** are their own room on the Observatory Deck. They
  have no keeper; Dr. Vega hosts.
- **A second pipeline.** At the Launch Bay workstation, after the first run's
  results, the trainee teaches the Flow Engine once more:
  nf-core/differentialabundance, from a contrasts file and a params file.
- **The Master Launch Key** is the four small files (samplesheet and params
  for the reads; contrasts and params for the statistics) with the two pinned
  releases.
- **Two routes.** "Simple" is the class route. "Advanced" adds detail for
  those who want it after class (how the indexes are built, and more).
