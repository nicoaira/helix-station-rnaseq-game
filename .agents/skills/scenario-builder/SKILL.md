---
name: scenario-builder
description: Build, extend, validate, or debug the game's scientific data — "scenario packs" generated at build time from the real nf-core/rnaseq runs on the game's simulated libraries (ADR-0009, ADR-0010; every tube made with Kit A and with Kit B, the kit effect in the reads), analysed with real DESeq2. Use when touching app/tools/scenario-builder or app/tools/dataset-sim, when the game needs counts, PCA coordinates, DE tables, volcano data, QC metrics, or the genes to find, when changing the kit (batch) model or the classroom allocation logic, or when numbers shown to students look wrong.
metadata:
  project: rnaseq-game
  version: "0.3"
---

# Scenario builder

**Principle:** the game never invents DE results. Every count, PCA point,
p-value and fold change a student sees comes from a real DESeq2 run on the
counts the real nf-core/rnaseq made from the game's simulated reads. The
simulation (the experiment, the reads, the kit differences, the failed tube)
is disclosed on the title screen ("About this game", ADR-0013) and to the instructor.

## The data (ADR-0009, ADR-0010)

- `app/tools/dataset-sim/` makes the dataset: two cell lines × sensitive /
  resistant × two cultures = 8 tubes; every tube simulated twice, once per
  kit, with rnaseq-readsim's library biases (16 libraries); tube 6
  (`HM41_sensitive_rep2`) has degraded RNA and fails QC. Names: the README's
  "Names the game uses".
- One real nf-core/rnaseq 3.27.0 run per kit (`run_pipeline.sh A|B`,
  `use_rustqc: true`). Their gene count tables and `design.json` go to
  `app/tools/dataset-sim/pipeline-output/kit<A|B>/` (generated; never edit).
- Pilot checks before a full run: `make_reads.sh --scale`, `pilot_quant.sh`,
  `check_pilot.R` (kit effect per split class, failed tube, signature).

## The packs (`build_scenarios.R`, `build_intro.R`)

- **Scenario space:** every split the game allows: 4 tubes per kit, tube 1
  (the practice tube) with Kit A — 35 masks (bit i set = tube i+1 with Kit B)
  × designs `~ condition`, `~ line + condition`, `~ batch + condition`,
  `~ line + batch + condition`. For each split, each analysed tube takes the
  counts of its kit's library; tube 6 is left out (7 samples). Each pack also
  holds `pca8`, the PCA of all eight tubes, shown at the Control Room before
  tube 6 is left out (ADR-0015). Non-estimable
  designs store DESeq2's **verbatim** error message.
- **Reference ("truth"):** every tube with Kit A (no batch), `~ line + condition`.
- **Students' scripts:** every fit runs the students' own R scripts
  (`packages/content/data/de/*.R`, blanks filled) and records what R prints.
- **Outputs:** `genes.json`, `truth.json`, `alloc_<mask>.json` (samples,
  batch, PCA, per-design summaries, volcano points, console recordings,
  counts head, and `pipeline`: nf-core/differentialabundance's filtered
  table, size factors and normalised counts made from the by-hand fit, which
  the Command Deck shows as the pipeline's (ADR-0024, "Recording")),
  `manifest.json` (versions, model, summary table).
- `TTT_PIPELINE_OUTPUT=<dir>` builds from another folder of the same layout
  (development on pilot data); `TTT_SMOKE=1` builds two splits only.
- QC assets (FastQC reports, read previews, file sizes, MultiQC numbers per
  library key `<sample>.kit<A|B>`): `app/tools/qc-reports/build_qc_assets.py`.

## Validation gates (fail the build if violated)

1. The reference fit finds every gene to find (EGFR, EREG, HBEGF, AXL up;
   SOX10, MITF, PMEL down) at padj < 0.05, in its direction.
2. The blocked split cannot fit `~ line + batch + condition` (line and kit
   coincide); a crossed split can, and the kit then raises the genes found.
3. The confounded split cannot fit any design with `batch`.
4. No NaN in exported arrays except where DESeq2 itself returns NA.
5. The intro numbers' steady gene shows no change (|log2FC| < 0.1, padj > 0.5).

## Never

- Never hand-edit generated packs; change the generator and rebuild.
- Never present simulated data as measurements of a real study.
- Never ship a number to students that a validation gate did not cover.
