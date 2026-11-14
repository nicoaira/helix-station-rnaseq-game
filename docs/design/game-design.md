# Game Design — *Tube to Truth*

> Status: **DRAFT v0.1** (2026-11-08; 2026-11-13: airway-specific statements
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

- **Room loop (2–8 min):** enter → NPC briefing (≤ 3 lines) → interact
  (bench / terminal / microscope) → low-stakes decision → immediate
  explanatory feedback → Reality Card unlocked → door opens.
- **Session loop (90 min):** Briefing → Play with freeze-frames → Debrief →
  Exit ticket (`docs/pedagogy/course-map.md` §3).
- **Course loop (3 sessions since 2026-11-12; see `docs/pedagogy/course-map.md` §4):** allocation decision (S1) → QC evidence and the first pipeline (S2) →
  PCA, DE consequence, counterfactual and Master Launch Key (S3).

## 3. Interaction types

| Type | Used for | Notes |
|---|---|---|
| **Bench procedure** | Act I wet-lab steps | 3–6 abstract steps (drag tube → magnet → discard supernatant). Each step gets a one-line "why". Errors are recoverable. |
| **Magic Microscope** | Molecular mechanisms | Scrubbable, labelled schematic animations (play/pause/step). Each scene ends with "what this animation simplifies". Reduced-motion variant = stepped stills. |
| **Terminal task** | Acts II–III | Simulated shell over a virtual filesystem. `nextflow run` arguments validated against the pinned nf-core/rnaseq schema; logs replayed from real captured runs. |
| **Report viewer** | QC & results | MultiQC-style panels, PCA, volcano/MA, heatmap; hover shows gene names. |
| **Analysis notebook** | Act IV | Guided R-style cells showing real DESeq2 code; students edit the design formula and thresholds; results come from precomputed scenario packs (webR optional). |
| **Check / decision** | Everywhere | MCQ, ordering, image hotspot (click the adapter-dimer peak), numeric (decode a Phred character), matching. Feedback explains *why*, not just right/wrong. |

## 4. Act I mini-specs (Bench Deck)

| Station | Interaction | Decision (consequence) | Microscope scene |
|---|---|---|---|
| Briefing Room | Allocation board (class-wide) | Tube → squad allocation (design; see classroom model) | — |
| Cold Room | Extraction steps; RNase hygiene check | (a) a hypothetical RIN 6.1 sample: proceed or re-extract (no RIN came with our tubes; in Act II one tube turns out damaged and fails QC, ADR-0010); (b) input amount (low input → low-complexity library → high duplication in Act II) | RNA integrity: intact vs degraded rRNA peaks |
| Library Bench 1 | Poly-A capture with oligo-dT beads | Poly-A vs rRNA depletion (correct for this question: poly-A; depletion explained) | Beads catching poly-A tails |
| Library Bench 2 | Fragmentation → first strand (random hexamers) → second strand | Fragmentation time (insert size → adapter read-through later) | Random priming; the simulated libraries are stranded, but strandedness is not explained in class (ADR-0009): dUTP marking only on the detailed route |
| Library Bench 3 | End repair, A-tailing, adapter ligation | Adapter:insert ratio (too much adapter → adapter dimers on the trace) | **Adapter ligation** (A-overhang meets T-overhang on forked/Y adapters; index and flow-cell binding sites labelled) |
| PCR station (Polly) | Set cycles, run | Too few cycles → not enough library to load; too many → over-amplification artefacts (high-molecular-weight "bubble" hump on the trace, more GC bias). Duplication is *not* set here — it follows input amount and depth (Cold Room) | **PCR cycles** with exponential counter and plateau |
| QC Bay | TapeStation-style trace, Qubit vs qPCR, pooling | Clean-up again if an adapter-dimer peak is present; qPCR vs Qubit (Qubit also counts adapter dimers) | — |
| Sequencing Core | Load the Lumen; run; demultiplex by two indexes (UDI0001–UDI0008) | Read length / paired-end (explained, fixed to the simulated run: 2 × 100 bases) | **Sequencing by synthesis** on clusters (first drawn 4-colour, like the airway study's HiSeq 2000; the simulated reads imitate a NovaSeq 6000, F-SIM-007, which uses 2-colour chemistry with poly-G tails, F-SEQ-003) |

End of Act I: each trainee "downloads" a **FASTQ cartridge** for their tube
(`fastq/<sample>_1.fastq.gz` / `_2`: the simulated reads of that tube's
library — see §7).

## 5. Acts II–III: the pipeline chambers (Checkpoint Protocol)

Each chamber has a console. The trainee appends that stage's parameters to the
shared `params.yaml` and relaunches with `-resume` (lore §3).
Exact parameter names, defaults, process names and log excerpts live in
`docs/science/nfcore-rnaseq-reference.md` (pinned release) — **content authors
must copy from there, not from memory.**

| Chamber | Real stage | Student task | Centrepiece |
|---|---|---|---|
| Launch Bay | Inputs | Inspect FASTQ (`zcat \| head`), decode Phred, write `samplesheet.csv` | Data cartridges docking |
| QC Observatory | FastQC (raw) | First launch, stage-limited; read the per-base quality "mountains" | Telescopes over quality terrain |
| Trimming Mill | Trim Galore (or fastp) | Choose trimmer and settings; see adapter content vanish | Giant shears slicing oversized fragments |
| Reference Vault | Genome FASTA + GTF, index | Pick a matching build/release (mismatch trap) | Vault of genome tomes |
| Alignment Starfield | STAR | Run alignment; read mapping-rate report; strandedness | Reads as ships jumping across intron gaps |
| Salmon Run | Salmon quantification, tximport | Counts vs TPM; gene vs transcript | Fish ladders sharing ambiguous reads |
| Control Room | MultiQC, DESeq2 QC | Read the wall; PCA cliffhanger | Mission-control wall of plots |

## 6. Act IV: the Observatory Deck

1. **Oracle of Dispersion** — size factors (median-of-ratios mini-game),
   mean–variance and dispersion, design formula editor.
2. **FDR Gate** — 20,000 coin-flip simulation → why `padj`.
3. **The Volcano** — explore the volcano/MA plot; find the seven genes of the
   story (EGFR, EREG, HBEGF, AXL up; SOX10, MITF, PMEL down).
4. **Pathway Gardens** — enrichment with explicit caveats (background,
   direction, effect size).
5. **Council Chamber** — Haste Lab reveal, counterfactual comparison, Master
   Launch Key (full `params.yaml` + samplesheet, auto-checked against the schema).

## 7. Data provenance (what is real, what is simulated)

| Artefact | Source |
|---|---|
| Sample metadata | **Invented** (ADR-0009, ADR-0010): two melanoma lines HM27, HM41 × sensitive/resistant × two cultures, grown with the invented drug HXS-6014; eight tubes, each made into a library with Kit A and with Kit B (16 libraries); tube 6 fails QC (`app/tools/dataset-sim/`) |
| The pipeline run itself | **Dummy run**: the game never executes Nextflow; it validates the student's command/params against the real schema and plays back a real *harvest run* (ADR-0004) |
| FASTQ snippets shown in the terminal | **Simulated** reads (rnaseq-readsim, 2 × 100 bases); the by-hand stations use the first 200,000 read pairs of HM27_sensitive |
| Pipeline logs, file trees, QC reports (FastQC, MultiQC, Trim Galore, STAR, Salmon) | Real output of nf-core/rnaseq 3.27.0 and of the tools run on the simulated reads (re-recorded 2026-11-13, ADR-0009) |
| Count matrix (baseline) | Real tool output on simulated reads: `salmon.merged.gene_counts.tsv` from the pipeline run of the simulated libraries |
| Batch artefacts | **Simulated** on the pipeline's counts (documented model; GM-visible); upstream QC signatures generated consistently |
| DE results, PCA, volcano | Real DESeq2 run on each scenario at build time |

The Reality Cards state this provenance explicitly — honesty about simulation
is itself a scientific-practice lesson.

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
