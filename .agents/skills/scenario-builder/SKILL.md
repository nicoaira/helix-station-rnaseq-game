---
name: scenario-builder
description: Build, extend, validate, or debug the game's scientific data — "scenario packs" generated at build time from real RNA-seq data (Bioconductor airway) with documented, simulated batch artefacts, analysed with real DESeq2. Use when touching app/tools/scenario-builder, when the game needs counts, PCA coordinates, DE tables, volcano data, QC metrics, or positive-control genes, when changing the batch-artefact model or the classroom allocation logic, or when numbers shown to students look wrong.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Scenario builder

**Principle:** the game never invents DE results. Every count, PCA point,
p-value and fold change a student sees comes from a real DESeq2 run on real
counts, with *documented* simulated artefacts layered on top. The simulation
is disclosed on Reality Cards and to the instructor.

## What exists

- `app/tools/scenario-builder/batch_effect_spike.R` — validated prototype
  (results and interpretation: `docs/research/batch-effect-spike.md`).
  Run: `Rscript app/tools/scenario-builder/batch_effect_spike.R <out_dir>`
  (~2 min; R 4.3.3, DESeq2 1.42.1, airway 1.22.0, sva 3.50.0).

## Production pack (to implement — keep this spec in sync)

- **Inputs:** `airway` counts (8 samples: 4 donors × untrt/trt), gene
  lengths from `rowRanges`, symbols via `org.Hs.eg.db`. Later: replace with
  `salmon.merged.gene_counts.tsv` from a real nf-core/rnaseq run on the
  study's SRA data so upstream files are genuine too.
- **Scenario space:** every 4:4 allocation of the 8 tubes to Kit A/Kit B
  (C(8,4) = 70) × artefact strength `m ∈ {0.5, 0.75, 1.0}` (GM setting;
  default 0.75) × designs `~ dex`, `~ cell + dex`, `~ batch + dex`,
  `~ cell + batch + dex`. Non-estimable designs store DESeq2's **verbatim**
  error message (the terminal shows it).
- **Artefact model (v1):** gene-specific log2 shift for Kit B samples,
  `δ_g = m · (0.6·z(log length) + 0.8·N(0,1))`, Poisson resampling of all
  samples, fixed seed per pack. Document any change in the research note and
  bump the pack `model_version`.
- **Outputs (per allocation, lazy-loaded by the client):** counts (int32),
  PCA coordinates + % variance (VST, top-500 genes), per-design arrays of
  `log2FoldChange, lfcSE, pvalue, padj` (float32, gene-index aligned),
  summary stats, and the **upstream QC signature** per sample (duplication %,
  adapter content, GC deviation, insert size) consistent with the kit and the
  student's Act I choices.
- **Index file:** one `manifest.json` with versions (R, Bioconductor,
  DESeq2), seed(s), model description, git commit, gene index, and a summary
  table for all 70 × m × design combinations (so the GM console can preview).
- **Parallelism & reproducibility:** BiocParallel across allocations; pin R +
  Bioconductor with `renv` or a `bioconductor/bioconductor_docker` image tag.

## Validation gates (fail the build if violated)

1. Truth fit (`~ cell + dex`, original counts) reports the 7 positive controls
   (DUSP1, KLF15, PER1, TSC22D3, FKBP5, ZBTB16, CRISPLD2) at padj < 1e-10.
2. Blocked allocations with `~ cell + dex` keep recall ≥ 80% at every m.
3. Confounded allocations: `~ cell + batch + dex` errors; false positives from
   the null set increase monotonically with m.
4. No NaN in exported arrays except where DESeq2 itself returns NA (document why:
   independent filtering, outliers).
5. Re-running with the same seed reproduces identical files (hash check).

## Never

- Never hand-edit generated packs; change the generator and rebuild.
- Never present simulated artefacts as properties of the real study.
- Never ship a number to students that a validation gate did not cover.
