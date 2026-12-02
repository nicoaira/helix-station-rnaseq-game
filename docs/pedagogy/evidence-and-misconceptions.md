# Evidence base, design principles & misconceptions

> Status: **DRAFT v1.5** (2026-12-02: the strandedness row follows ADR-0026 G). v1.4 (2026-11-26: spliced and multi-mapping reads row, ADR-0021). v1.3 (2026-11-23: debrief uses reports and scenes, ADR-0013). v1.2 (2026-11-13: replicates row for ADR-0010). v1.1 (2026-11-13: rows adapted to the simulated dataset,
> ADR-0009 — cell lines as replicates, strandedness on the detailed route,
> the qPCR side-quest example). v1.0 2026-11-08. Citations are keys in
> `docs/science/references.bib` (DOIs verified via Crossref). Used by the
> `pedagogy-check` skill and the `pedagogy-reviewer` agent.

## 1. What the evidence says about games and simulations

| Finding | Effect | Source |
|---|---|---|
| Serious games vs conventional instruction | learning d = 0.29, retention d = 0.36; **not** more motivating (d = 0.26, n.s.); larger gains when combined with other instruction, over multiple sessions, in groups | Wouters_2013 |
| Digital games vs non-game conditions | g = 0.33; *enhanced* designs beat standard ones by g = 0.34 — design matters more than medium | Clark_2016 |
| Simulation games | +11% declarative, +14% procedural knowledge; best as a supplement; publication bias | SITZMANN_2011 |
| Simulations in higher education | g = 0.85; novices benefit most from examples, advanced learners from reflection | Chernikova_2020 |
| Gamification | cognitive outcomes g ≈ 0.49–0.50 | Sailer_2019; Bai_2020 |
| Virtual labs (Labster) | large gains, especially blended with teaching (vendor-affiliated authors); as lab preparation ≈ live demonstration | Bonde_2014; Makransky_2016 |
| Immersive VR | more presence, *less* learning, higher cognitive load | Makransky_2019 |
| Escape-room style games | perceived learning exceeds actual learning → align mechanics with goals | Veldkamp_2020 |

**Implication:** the game earns its place only if its mechanics *are* the
learning activities and the instructor teaches around it (briefing,
freeze-frames, debrief). It is not a motivational wrapper.

## 2. Design principles adopted (and where they live in the design)

1. **Guided, not pure, discovery** — unassisted discovery underperforms
   (d = −0.38); guided discovery with feedback/examples/scaffolds helps
   (d = 0.30) (Alfieri_2011). → Each act opens with an NPC worked example, then
   completion problems, then independent work (Renkl_2003); scaffolds work even
   without adaptive fading (g = 0.46, Belland_2016). *Course map §4 scaffolding plan.*
2. **Manage cognitive load** (Sweller_2019; Mayer_2019): pre-train vocabulary
   before the terminal; one concept per modal; self-explanation prompts.
   **Seductive details** (jokes, lore) hurt learning, most when placed next to
   relevant diagrams (Sundararajan_2020) → no banter on plots or in the
   Microscope. *Skills `pedagogy-check` #5, `microscope-storyboard`.*
3. **Informative feedback** (d = 0.48, Wisniewski_2020): immediate feedback on
   procedural steps; *delayed* consequences for design choices (they surface
   in Acts III–IV by design).
4. **Productive failure is legitimate** (g = 0.36, Sinha_2021) — the
   allocation "trap" is only ethical and effective if explicit instruction
   follows it (Act IV Council debrief).
5. **Scripted debriefing is mandatory** (Crookall_2010; Fanning_2007). Use the
   PEARLS structure (Eppich_2015): reactions → description → analysis
   (learner self-assessment, focused facilitation, directive teaching) →
   summary. Evidence on *which* debrief features matter is still thin
   (Cheng_2014), so keep it simple and consistent.

## 3. Debrief template (every session, 15 min — PEARLS-based)

1. **Reactions (2 min):** "How did that feel? What surprised you?"
2. **Description (3 min):** project the class view (choices, pooled data);
   one student summarises what happened.
3. **Analysis (8 min):** "What did *you* notice in the QC/PCA/DE?" →
   focused question tied to today's LOs → instructor states the principle
   and shows a matching tool output, report or Microscope scene.
4. **Summary (2 min):** two take-aways; preview of next session's question.

## 4. Misconceptions to design against

Use these to design quiz distractors and the feedback that explains them. The
canonical wording rules are in
`.agents/skills/rnaseq-science-check/references/simplification-rules.md`.

| Misconception | Evidence / correction | Where it is tackled |
|---|---|---|
| Transcription "converts" DNA into RNA, or RNA pre-exists (36% of undergraduates) | Wright_2014 | Act I opening; reads as "copies of fragments of copies" |
| Read counts = absolute expression | Counts are compositional (Quinn_2018); normalisation can hide global shifts (Lov_n_2012) | Oracle (size factors) |
| TPM/FPKM are "already normalised" for DE | Zhao_2020; DESeq2 needs counts (Love_2014) | Salmon Run; Oracle |
| Technical replicates = biological replicates | Hansen_2011; the two cultures of each line and condition are the biological replicates in the game's dataset, and the two lines block (F-SIM-001, F-DE-014) | Briefing Room; Oracle |
| Depth beats replicates | 3 replicates find 20–40% of DE genes (Schurch_2016); > ~10 M reads, replicates win (Liu_2013) | Briefing Room |
| Smallest p = most important | ASA statement (Wasserstein_2016); thresholds/shrinkage (McCarthy_2009; Zhu_2018) | Volcano |
| No need to correct 20,000 tests | ~1,000 false hits at p < 0.05 (Noble_2009; Bennett_2009) | FDR Gate |
| Duplicates = too many PCR cycles; always remove them | Input/depth drive duplication (Fu_2018); removal can hurt (Parekh_2016) | Cold Room; QC Observatory (duplication warning); Control Room |
| Any red FastQC flag = bad data | Random-hexamer bias makes per-base content "fail" for RNA-seq (Hansen_2010) | QC Observatory |
| Strandedness is cosmetic | Wrong setting distorts counts (Signal_2022; Zhao_2015) | Shown, not assessed (ADR-0009, ADR-0018, ADR-0026 G): the strand scene in the going-deeper guide on Salmon's own index; the optional strand-check command, after the optional index build, in the Salmon console's "Going deeper" box; in class, `--libType A` and the samplesheet's `auto` |
| Alignment is a "search" that should map 100% | Placement on a reference incl. splicing; ~70–90% typical (Conesa_2016) | Alignment Starfield |
| Reads that span an intron fail to align and are lost; multi-mapping reads are thrown away | A splice-aware aligner places the read's parts on two exons and writes the intron as `N` in the CIGAR; a read that fits several places gets one line per place (Dobin_2012; F-ALIGN-001, F-ALIGN-002, F-ALIGN-003, F-TOOL-006; wording in `simplification-rules.md`) | Alignment Starfield: Nav's questions on line 7 and lines 1–4 of the trainee's own BAM (ADR-0021) |
| Batch correction can rescue any design | Confounding is fatal (Leek_2010); corrections can inflate confidence (Nygaard_2015) | Council Chamber |

RNA-seq-specific education research is sparse; several rows rest on methods
papers rather than classroom studies — flag this when presenting the evidence.

## 5. Related resources (learn from / differentiate)

| Resource | Takeaway for us |
|---|---|
| Labster *Next Generation Sequencing* | DNA library prep + clustering; no RNA steps, no downstream consequences → our gap |
| Galaxy Training Network, reference-based RNA-seq (Batut_2018) | Five strandedness checks; DESeq2 with sequencing type as a factor — a ready batch example |
| Bioconductor rnaseqGene (airway; Love_2016) | `~ cell + dex` and SVA/RUV recovering cell line as a hidden batch: the model for the game's `~ line + condition` (the game's own data are now simulated, ADR-0009) |
| Prochazkova_2019 | Answer-gated tasks on real data inside one narrative → same mechanic as our doors |
| Phylo story mode (Drogaris_2023) | Progressive concepts + instructor dashboard → our GM console |
| Vedova_2025 | Sequencing simulation in a CURE: used before the lab and over several days → spaced, multi-session use |
| RNA-seq CUREs (Procko_2019; Militello_2019) | Earlier exposure to coding; qRT-PCR validation → optional "validate EGFR by qPCR or western blot" side quest (RNA-seq shows the mRNA; a western blot shows the protein) |
| Terminus; Command Line Murders | Real commands inside a story work for novices |

No published game found that covers wet lab → FASTQ → DE with consequential
choices — this project fills a real gap (search as of 2026-11-08; not exhaustive).
