# World Bible — *Helix Station*

> Status: **DRAFT v0.4** (2026-11-13: §2 premise and mystery, §5 tube example and §8 naming changed for the simulated dataset, ADR-0009). Earlier: **DRAFT v0.3** (2026-11-12: §9 added — three sessions, Reference Vault download, shared indexes, Act IV by hand, second pipeline; §3 dated 2026-11-11; the rest is v0.2 of 2026-11-09 and partly stale, see `lore-review-2026-11-12.md`). Owner: course instructor. Canon for all in-game text.
> Any agent writing dialogue, room descriptions, or UI copy MUST follow the rules in §1.

Working title: **TUBE TO TRUTH — an RNA-seq expedition aboard Helix Station**
(Alternatives: *Read by Read*, *Station Seq*, *Counts & Consequences*.)

---

## 1. Non-negotiable lore rules

1. **Fiction may rename places and people — never tools, commands, file formats,
   parameters, or numbers.** `nextflow run nf-core/rnaseq`, `--trimmer`, FASTQ,
   STAR, Salmon, DESeq2, `padj`, Phred+33 appear with their real names and real
   behaviour. The station is fictional; the science is not.
2. **Every metaphor has a Reality Card** (see §6). If a room exaggerates
   something (giant shears, a literal volcano), the Reality Card shows the real
   tool, the real command, the real output file, and what a scientist would look
   for in it.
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
> many melanoma cells dividing. In four melanoma cell lines it stopped the
> growth. After some weeks the cells grew again, with the drug still there.
> HXS-6014 still binds BRAF, and their DNA shows no new mutation. What
> changed?"*

The players are a new cohort of **Trainee Analysts**. The **Station Director**
(the instructor's avatar) leads the mission. The drug, the cell lines, the
experiment and the reads are **invented** (a simulated dataset); the genes, the
pathway and every tool are real. The answer the trainees reach: the resistant
cells make much more EGFR and of the growth factors that switch it on, and lose
their pigment-cell genes; EGFR passes the growth signal around the blocked
BRAF (EGFR → RAS → CRAF → MEK → ERK). The last question asks which protein a
second drug should block. A final Reality Card says what is invented and what
is real (facts F-SIM-001…, F-CLIN-001…).

**The mystery.** Two years ago the *Haste Lab* on a sister station published a
"resistance signature" for HXS-6014 of thousands of genes. Nobody has
reproduced it. The Director suspects a design flaw. By Act III the trainees
discover the answer themselves: the Haste Lab prepared all sensitive samples
with one kit on one day and all resistant samples with another — the batch
*was* the resistance (a confounded design; cf. the mouse/human ENCODE
re-analysis debate, Lin et al. 2014 vs. Gilad & Mizrahi-Man 2015). Whether the
trainees repeat that mistake depends on the sample-allocation decision they
make in Act I.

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
- When every segment is lit, the trainee teaches **the Flow Engine** (its
  console banner plainly says **Nextflow**): a samplesheet for all eight
  samples, a params file, one launch. The **courier cart** then carries the
  data along the Conduit.
- The Director's closing line: *"You ran every tool by hand, then wrote the
  two files that let anyone repeat the whole run. That is the Master Launch
  Key."*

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

## 4. Map & acts (one act ≈ one 90-minute session)

```
                 ┌──────────────────── BENCH DECK (Act I) ────────────────────┐
 Docking Bay ─▶ Briefing Room ─▶ Cold Room ─▶ Library Bench ─▶ QC Bay ─▶ Sequencing Core
 (join/avatar)  (design &        (RNA extr.  (enrich, frag,   (TapeStation, (Lumen sequencer,
                 allocation)      & RIN)      cDNA, ligation,  Qubit/qPCR,   SBS, demux →
                                              PCR, cleanup)    pooling)      FASTQ cartridges)
                 └──────────────────────────────────────────────────────────────┘
                 ┌──────────── FLOW DECK (Acts II–III: the pipeline chambers) ───────────┐
 Launch Bay ─▶ QC Observatory ─▶ Trimming Mill ─▶ Reference Vault ─▶ Alignment Starfield
 (terminal,    (FastQC: quality   (adapter & qual.  (FASTA + GTF,      (STAR: spliced reads
  FASTQ,        mountains)         trimming: giant   versions, index)   leap across introns)
  samplesheet)                     shears)
      ─▶ Salmon Run ─▶ Control Room
         (quantification;  (MultiQC wall + DESeq2-QC PCA:
          EM, TPM vs counts) "why do samples cluster by kit?")  ← Act II cliffhanger
                 └────────────────────────────────────────────────────────────────────┘
                 ┌──────────── OBSERVATORY DECK (Act IV: statistics & meaning) ──────────┐
 Oracle of Dispersion ─▶ FDR Gate ─▶ The Volcano ─▶ Pathway Gardens ─▶ Council Chamber
 (normalisation,        (multiple    (volcano/MA,   (enrichment,       (debrief, Haste Lab
  NB model, design      testing,     find the dex   biological story)   reveal, Master
  formula)              BH)          genes)                             Launch Key)
                 └────────────────────────────────────────────────────────────────────┘
```

**Bench Deck as built (2026-11-09, instructor request):** the Bench Deck is
**one open-plan laboratory**, not a chain of rooms. Its areas sit side by
side in the same space:

- the **Docking Bay** airlock where trainees arrive;
- the **Briefing Corner**, with the Allocation Board and the meeting table;
- the **Library Bench** islands, with the fume hood, fridge, −80 °C freezer
  and sink along the wall;
- the **PCR Station**, with Polly and the QC instruments;
- the **Sequencing Core**, with the Lumen.

A gold marker shows the next station. Blast doors start at the exit to the
Flow Deck, where the Conduit begins (§3). The Cold Room and QC Bay
above are not separate rooms yet: RNA extraction and the size-trace
instrument appear as lab furniture.

**Flow Deck as built (2026-11-11, ADR-0007):** Launch Bay (look at the reads,
pick up the data drive) → QC Observatory (FastQC, Phred) → Trimming Mill (Trim
Galore, Cutter) → Alignment Starfield (STAR index + align, Nav) → Salmon Run
(Salmon index, strand check, counting; Salma) → Control Room (the Flow Engine
console, then the MultiQC wall and PCA). The Reference Vault is the
Archivist's corner of the Launch Bay.

Session mapping (detail in `docs/pedagogy/course-map.md`): Act I = Bench Deck;
Act II = Launch Bay → Trimming Mill; Act III = Alignment Starfield → Control
Room; Act IV = Observatory Deck.

## 5. Characters

| Character | Where | Function | Voice |
|---|---|---|---|
| **Station Director** | everywhere | Instructor avatar (GM). In solo mode an NPC, *Dr. Vega*, takes this role. | Calm, Socratic |
| **Liga** | Library Bench | Ligation & library-prep mentor | Precise, a little fussy about pipetting |
| **Polly** | PCR station | Thermocycler robot; counts cycles aloud; warns about over-amplification | Cheerful, exponential enthusiasm |
| **The Lumen** | Sequencing Core | Talking sequencer; explains clusters, colours, cycles | Ceremonial, speaks in cycles |
| **Phred** | QC Observatory | Rates everything with Q-scores ("that remark was Q12 at best") | Dry humour |
| **Cutter** | Trimming Mill | Foreman of the shears; adapters are "the bits we glued on ourselves" | Blunt, practical |
| **The Archivist (Ref)** | Reference Vault | Obsessed with genome builds and annotation versions matching | Pedantic, kind |
| **Nav** | Alignment Starfield | Pilot who maps reads to coordinates; loves splice junctions | Adventurous |
| **Salma** | Salmon Run | Guide who shares ambiguous reads fairly between transcripts (EM) | Diplomatic |
| **The Oracle of Dispersion** | Observatory | Explains normalisation, the negative binomial, design formulas | Cryptic but honest; always shows the formula |
| **The Twin Wardens** | FDR Gate | Guard the gate of multiple testing ("Twenty thousand tests walk in…") | Finish each other's sentences |
| **Haste Lab hologram** | Archive / Council | The cautionary tale; never mocked, it explains its own mistake | Regretful, candid |

Player avatars: chosen at the Docking Bay; each trainee "owns" one sample tube
(e.g., *Tube 4 — line HM41, resistant*), which follows them through Act I.

## 6. Metaphor ↔ reality ledger (Reality Cards)

| In-game | Reality (shown on the card) |
|---|---|
| Magic Microscope | Schematic molecular animation — not real imaging. States what is simplified. |
| FASTQ cartridges | Demultiplexed `*_R1.fastq.gz` / `*_R2.fastq.gz` files (one pair per sample). |
| Blast doors | A pipeline stage finishing successfully (exit status 0). |
| Cache Vault | Nextflow `work/` directory and task cache; `-resume`. |
| Checkpoint Protocol | Incremental development with `-resume`; production runs declare all params up front. |
| Quality mountains | FastQC "per base sequence quality" plot, aggregated in MultiQC. |
| Giant shears | Adapter/quality trimming (Trim Galore or fastp), `--trimmer`. |
| Reference Vault | Genome FASTA + annotation GTF of the *same* build/release; STAR index. |
| Starfield jumps | Spliced alignment across introns (STAR). |
| Salmon Run | Transcript quantification; ambiguous reads shared by EM; gene-level summarisation. |
| Control Room wall | MultiQC report; DESeq2-QC PCA and sample-distance heatmap. |
| Oracle | DESeq2: size factors, dispersion, negative-binomial GLM, design formula. |
| FDR Gate | Benjamini–Hochberg adjusted p-values (`padj`). |
| The Volcano | Volcano plot: log2 fold change vs −log10(adjusted p). |
| Pathway Gardens | Functional enrichment (ORA/GSEA) — with its caveats. |
| Haste Lab | Confounded design: batch indistinguishable from condition. |

## 7. Visual language

- Top-down **3/4 illustrated art**, drawn procedurally as canvas vector
  shapes:
  - rounded forms, dark outlines and soft shading;
  - 32-unit tiles, with walls that show their front face;
  - chibi characters with walk cycles, and NPCs who blink and turn toward
    you.
  Decided in ADR-0006 (2026-11-09), which replaces the earlier "pixel art"
  plan: the instructor asked for less boxy art and characters.
- Bench Deck: warm white/cyan lab palette; Flow Deck: industrial, darker,
  pipes carrying glowing "data"; Observatory Deck: night sky, plots as
  constellations and terrain.
- Each chamber's centrepiece is an **exaggerated metaphor** of its step:
  shears for trimming, a star map for alignment, fish ladders for
  quantification, a literal volcano for the volcano plot.
- Colour-blind-safe palettes everywhere plots appear (Okabe–Ito / viridis).

## 8. Naming conventions for content authors

- *(Changed 2026-11-13, ADR-0009.)* The four melanoma cell lines have invented
  names: **HM27, HM41, HM58, HM73** ("Helix melanoma"). Samples are
  `<line>_sensitive` and `<line>_resistant` (e.g., `HM27_sensitive`); sensitive
  tubes are teal, resistant tubes orange. FASTQ files are
  `fastq/<sample>_1.fastq.gz` / `_2`; the by-hand stations use the first
  200,000 read pairs of HM27_sensitive in `raw_reads/`.
- The drug is **HXS-6014** (an invented code, F-SIM-002). Real drug names
  appear only in Reality Cards about the real world (vemurafenib, encorafenib,
  cetuximab…).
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
The older sections above have not been rewritten yet: where they disagree,
this section wins. The lore review of the same day lists what is stale and
what still needs a decision (`docs/lore/lore-review-2026-11-12.md`).

- **Three sessions.** The class plays in three 90-minute sessions. Acts are
  story units and no longer equal sessions. The Director opens sessions, not
  acts. The game is in English only.
- **The Reference Vault keeps no copies.** The Great Overwrite was a launch
  with the wrong genome. Since then every crew fetches the reference itself
  — genome, annotation and transcripts, from GENCODE — and so knows which
  release it used (release 48). *Changed 2026-11-12 (instructor's note): the
  Archivist and the Reference Vault station are removed. Each crew fetches a
  file at the computer of the station that uses it: genome and annotation at
  the Alignment Starfield (Nav), transcripts at Salmon Run (Salma). Sections
  above that still name the Archivist or the Reference Vault are out of date.*
- **Terminals belong to computers.** *(2026-11-12, instructor's note.)* A
  terminal opens only at a computer. Talking to a keeper never opens one:
  keepers stand beside their station's computer.
- **The indexes are shared.** The station keeps the STAR and Salmon
  indexes, built once from release 48 (`index/star`, `index/salmon`). A crew
  member may build one by hand, but nobody has to: the Hand-Run Rule is about
  the steps done for each sample, and an index is made once for everyone.
- **The cart stops at the Observatory Deck.** The Conduit, once lit, carries
  the reads as far as the count table. Past the Observatory door nothing has
  been run by hand yet, so the rule applies again: the trainee takes the
  drive back and runs DESeq2 (with the Oracle), the volcano plot (Dr. Vega)
  and the enrichment (Pathway Gardens) by hand, as R scripts.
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
