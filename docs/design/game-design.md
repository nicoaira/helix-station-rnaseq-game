# Game Design — *Tube to Truth*

> Status: **DRAFT v0.4** (2026-11-26: by-hand stations and the keepers' repeats use the first 2,000,000 read pairs, ADR-0020). v0.3 (2026-11-24: Briefing Corner and Library Bench updated for ADR-0014). v0.2 (2026-11-23: Act I, station visits, and data drive
> updated for ADR-0013). v0.1 (2026-11-08; 2026-11-13: airway-specific statements
> replaced for the simulated dataset, ADR-0009, ADR-0010; other parts are still partly
> stale, see `docs/lore/lore-review-2026-11-12.md` §6). Companion docs: lore (`docs/lore/world-bible.md`),
> course map (`docs/pedagogy/course-map.md`), classroom model
> (`docs/design/classroom-model.md`), technical architecture
> (`docs/architecture/system-overview.md`).

## 1. Pillars

1. **Real artefacts, playful wrapper.** Students touch real file formats, real
   parameter names, real log lines, real DESeq2 output. The wrapper (station,
   NPCs, exaggerated rooms) exists to make them memorable.
2. **Choices have downstream consequences.** Decisions in Act I reappear as QC
   signals in Acts II–III and as statistical consequences in Act IV.
3. **The instructor conducts; the game never replaces the debrief.**
   Freeze-frames and the end-of-session debrief are first-class features.
4. **Novice-safe.** No game-over, no public scores, hints escalate gently,
   scaffolding fades across sessions.

## 2. Loops

- **Room loop (2–8 min):** enter, hear the character's briefing, work
  through a scene or task, and get feedback before going on. At stations
  with a computer, the character briefs the trainee, the computer opens
  directly to the task, and any follow-up questions come from the character
  (ADR-0013).
- **Session loop (90 min):** Briefing → Play with freeze-frames → Debrief →
  Exit ticket (`docs/pedagogy/course-map.md` §3).
- **Course loop (3 sessions since 2026-11-12; see `docs/pedagogy/course-map.md` §4):** allocation decision (S1) → QC evidence and the first pipeline (S2) →
  PCA, DE consequence, counterfactual and Master Launch Key (S3).

## 3. Interaction types

| Type | Used for | Notes |
|---|---|---|
| ~~Bench procedure~~ | — | Removed on 2026-11-23 (ADR-0013): Act I shows the theory of library prep and sequencing in dialogue pages and Microscope scenes. |
| **Magic Microscope** | Molecular mechanisms | Scrubbable, labelled animations with step captions, the same for everyone (ADR-0018); the scenes of the "Going deeper" guides add notes. The reduced-motion view shows stepped stills. |
| **Terminal task** | Acts II–IV | Simulated shell for pipeline commands, params files and guided R scripts. The nf-core/rnaseq launch is checked against the pinned schema, and the R tasks show results from the scenario packs. |
| **Report viewer** | QC & results | MultiQC-style panels, PCA, volcano/MA, heatmap; hover shows gene names. |
| **Check / decision** | Everywhere | MCQ, ordering, image hotspot (click the adapter-dimer peak), numeric (decode a Phred character), matching. Feedback explains *why*, not just right/wrong. |

## 4. Act I on the Bench Deck

| Station | Activity |
|---|---|
| Docking Bay | Vega introduces BRAF V600E, the drug and the regrowth puzzle in the Microscope. |
| Briefing Corner | Dr. Vega hands out the eight tubes, already shared out between the two library-prep kits (ADR-0014: no allocation board, no batch question). The table opens only once her Docking Bay talk, question included, is finished (instructor's request, 2026-11-27); before that it sends the trainee to her. |
| Library Bench | Liga walks through poly(A) capture, cDNA synthesis and adapter ligation in the Microscope. |
| PCR Station | Polly shows amplification in the Microscope and asks whether the ratio of a gene's copies between two samples changes during PCR, then says how kits choose the number of cycles. |
| Sequencing Core | Lumen shows sequencing by synthesis and demultiplexing. At the connected workstation, trainees match the index pairs printed on their tube labels and copy their paired FASTQ files to the data drive. |

## 5. Acts II–III on the Flow Deck

Trainees run each tool by hand at its station. Each completed run lights
part of the Conduit. At the Flow Engine they write a samplesheet and
params file and launch the pipeline once (ADR-0007, world bible §3).
Copy the pinned names, settings and output formats from the
[nf-core/rnaseq reference](../science/nfcore-rnaseq-reference.md).

| Chamber | Student task |
|---|---|
| Launch Bay | Inspect FASTQ records with `zcat \| head` and count reads with `wc -l`. |
| QC Observatory | Run FastQC on the practice files, then use the illustrated guide and the 16 reports to identify the problematic tube. |
| Trimming Mill | Run Trim Galore and interpret the trimming report. |
| Alignment Starfield | Obtain the genome FASTA and matching GTF and run STAR against the shared index. |
| Salmon Run | Obtain the transcript FASTA, quantify with Salmon and identify the count column. |
| Control Room | Launch nf-core/rnaseq with the samplesheet and params file, then interpret MultiQC and PCA. |

## 6. Act IV: the Observatory Deck

1. **Oracle of Dispersion** — size factors (median-of-ratios mini-game),
   mean–variance and dispersion, design formula editor.
2. **FDR Gate** — 20,000 coin-flip simulation → why `padj`.
3. **The Volcano** — explore the volcano/MA plot; find the seven genes of the
   story (EGFR, EREG, HBEGF, AXL up; SOX10, MITF, PMEL down).
4. **Pathway Gardens** — enrichment with explicit caveats (background,
   direction, effect size).
5. **Council Chamber** — contrasts and params for nf-core/differentialabundance,
   the Haste Lab reveal and counterfactual comparison, and the Master Launch
   Key page recapping the files and releases for both launches.

## 7. Data provenance (what is real, what is simulated)

| Artefact | Source |
|---|---|
| Sample metadata | **Invented** (ADR-0009, ADR-0010): two melanoma lines HM27, HM41 × sensitive/resistant × two cultures, grown with the invented drug HXS-6014; eight tubes, each made into a library with Kit A and with Kit B (16 libraries); tube 6 fails QC (`app/tools/dataset-sim/`) |
| Pipeline launches | The browser checks the nf-core/rnaseq launch against the pinned schema and replays captured output from real per-kit harvest runs (ADR-0009, ADR-0010). The nf-core/differentialabundance demonstration has placeholder outputs. |
| FASTQ snippets shown in the terminal | Simulated reads, 2 × 100 bases. By-hand stations use the first 2,000,000 pairs of `HM27_sensitive_rep1` (tube 1, Kit A); the keepers repeat the commands on the first 2,000,000 pairs of every other tube (ADR-0020). |
| Pipeline logs, file trees, QC reports (FastQC, MultiQC, Trim Galore, STAR, Salmon) | Real output of nf-core/rnaseq 3.27.0 and of the tools run on the simulated reads (re-recorded 2026-11-13, ADR-0009) |
| Count matrix (baseline) | Real tool output on simulated reads: `salmon.merged.gene_counts.tsv` from the pipeline run of the simulated libraries |
| Batch artefacts | Simulated in the per-kit reads before processing. The tube split selects which kit's processed library enters each scenario (ADR-0009, ADR-0010). |
| DE results, PCA, volcano | Real DESeq2 run on each scenario at build time |

The title screen states this provenance once ("About this game"; ADR-0013: one
disclaimer, no Reality Cards) — honesty about simulation is itself a
scientific-practice lesson.

## 8. Content model (for agents and authors)

All player-facing content is **data, not code**: versioned YAML/JSON + Markdown
under `app/` (exact paths in the architecture doc), validated by schemas at
build time. Every content item carries:

- `id`, `act`, `room`, `lo` (learning-outcome IDs from the course map);
- text in English (the game has no translations);
- `facts:` references to entries in `docs/science/facts-ledger.md`;
- `review:` status (`draft` → `science-reviewed` → `pedagogy-reviewed` → `classroom-tested`).

A room is added by writing a **room spec** (template below), then content,
then code if a new interaction type is needed.

```yaml
# Room spec template (lives with app content)
id: trimming-mill
act: 2
learning_outcomes: [LO8, LO9]
npcs: [cutter]
entry_condition: checkpoint:qc-observatory
exit_condition: terminal-task:trimming-run-succeeded
interactions:
  - terminal-task: trimming-run          # validated against pinned schema
  - check: adapter-readthrough-why        # MCQ with explanatory feedback
reality_cards: [trimgalore, adapter-readthrough]
microscope_scenes: []
facts: [F-TRIM-001, F-TRIM-002]
review: draft
```

## 9. Accessibility & language

- Keyboard-only play; remappable keys; no time pressure in checks.
- Text size and dyslexia-friendly font options; high-contrast UI theme.
- Reduced-motion mode for Microscope scenes (stepped stills).
- Colour-blind-safe plot palettes; never encode meaning by colour alone.
- Language: English only (instructor's decision, 2026-11-12). Texts stay in
  plain English for non-native readers.
