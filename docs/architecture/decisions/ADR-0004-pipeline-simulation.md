# ADR-0004 — Pipeline simulation: schema-validated terminal + replayed real runs

- Status: **PROPOSED** (2026-11-08) — instructor to accept
- Evidence: `docs/research/nfcore-resume-experiment.md`; reference
  `docs/science/nfcore-rnaseq-reference.md`; skill `terminal-simulation`

## Context

Acts II–III teach nf-core/rnaseq through an in-game workstation. Students
should type commands a bioinformatician would type and see output a
bioinformatician would see, while parameters are introduced one stage at a
time (in production they are declared up front). Running the real pipeline
per student in class is infeasible (containers, compute, minutes per run).

## Decision

1. **Pin the world:** nf-core/rnaseq **3.27.0** on Nextflow **26.04.6**.
2. **Dummy runs only — the game never executes Nextflow.** Every in-game
   `nextflow run` is validated in the browser against the **vendored 3.27.0
   `nextflow_schema.json`** plus the documented cross-parameter rules
   (nf-schema-style messages, including the real `Value is [string] but should
   be [boolean]` error for CLI booleans) and then *played back*. No containers,
   no compute, no waiting in class.
3. **Played back from a real *harvest run*.** The pipeline is run for real
   **once, offline**, on the game's own dataset (the 8 airway samples). Its
   input files (samplesheet, params file, FASTQ excerpts) and output files
   (console logs, `results/` tree, FastQC/MultiQC reports, Trim Galore reports,
   STAR and Salmon summaries, count/TPM matrices, DESeq2-QC PCA,
   `pipeline_info/`) become the game's virtual filesystem and console
   playback. Process names, formats and numbers are therefore genuine for the
   students' own samples. Until the harvest exists, captures of the pipeline's
   test profile (yeast) serve as format exemplars
   (`app/tools/nfcore-capture/captured/`).
4. **Checkpoint Protocol (lore + mechanic):** each chamber's console accepts
   only its stage's parameters, appends them to `params.yaml`, and relaunches
   with `-resume`. A pure *run planner* decides which processes are cached,
   submitted or skipped using real cache semantics (changed inputs propagate
   downstream; MultiQC always re-runs); the console explains re-runs.
5. **Results become files:** each successful stage adds its real output paths
   to the virtual filesystem and unlocks the chamber's door.
6. **Final transfer task (Master Launch Key):** students write the full
   `params.yaml` + samplesheet unaided; checked by the same validator.

## Harvest run (one-time, offline)

- **Data:** SRA/ENA SRP033351 — SRR1039508/09/12/13/16/17/20/21; HiSeq 2000,
  paired 2×63 bp, 21–43 M pairs per run, ~23 GB gzipped in total (`_1`/`_2`
  files only).
- **Pipeline:** nf-core/rnaseq 3.27.0, Nextflow 26.04.6, GRCh38 + a matching
  GENCODE annotation, default `star_salmon` + Trim Galore, booleans via
  `params.yaml`, staged A (QC + trimming) → B (full, `-resume`) so the real
  caching behaviour on this dataset is captured too; agent-detection
  variables unset; classic and ANSI logs recorded.
- **Compute:** a human STAR index needs ~32 GB RAM to build/load — run on HPC
  (e.g. MareNostrum 5) or on the workstation with an existing GRCh38 index and
  enough free memory. Full depth is preferred: the same
  `salmon.merged.gene_counts.tsv` can then also replace the Bioconductor
  airway counts as the scenario builder's base (ADR-0003), so the files
  students open and the numbers in Act IV come from one run.
- **Keep (harvest list):** samplesheet, params, first ~1,000 reads of each
  FASTQ, logs, results tree, MultiQC HTML + data, FastQC data, Trim Galore
  reports, STAR `Log.final.out`, Salmon summaries, merged matrices, DESeq2-QC
  outputs, `pipeline_info/`. Large binaries (BAMs, bigWigs) are listed in the
  tree but not shipped.

## Consequences

- ✅ Every visible pipeline string is real or explicitly labelled simulated.
- ✅ Teaches a genuine everyday practice (params files, `-resume`, `work/`)
  and a genuine gotcha (CLI booleans on Nextflow 26).
- ✅ Works offline; no compute in class.
- ⚠️ Timings are compressed (GM-adjustable); Reality Cards say so.
- ⚠️ Replay fidelity depends on fixtures → re-capture when bumping the pin
  (skill `nfcore-rnaseq-reference` §4).
- ⚠️ Needs the one-time harvest run (HPC, or a workstation with a GRCh38
  index and ~32 GB free RAM); until then terminal work uses the yeast
  test-profile exemplars.
