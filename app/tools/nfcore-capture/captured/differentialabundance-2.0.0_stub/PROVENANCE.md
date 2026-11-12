# nf-core/differentialabundance 2.0.0 — stub run

> Status: captured 2026-11-12. Used by the game's Council console
> (`packages/shared/src/terminal/de-pipeline.ts`; facts F-DA-001, F-DA-002).

What this is: the log of

    nextflow run nf-core/differentialabundance -r 2.0.0 \
        -profile rnaseq_deseq2_gprofiler2 -params-file params.yaml -stub-run

run with Nextflow 26.04.6, **without containers**, on placeholder inputs (one
gene, eight samples) laid out like the game's files (`samples.csv`,
`contrasts.csv`, `params.yaml` in this folder). In a stub run each process
executes a placeholder command instead of its tool, so the log shows **which
processes the pipeline submits, in which order and with which tags**, and the
parameter header, but no real results and no real timings.

What it shows:

- the header groups and the parameters that differ from the defaults;
- twelve submitted processes, from GTF_TO_TABLE to QUARTONOTEBOOK;
- the run stopped at QUARTONOTEBOOK because Quarto is not installed on the
  capture machine ("quarto: command not found"). Processes after it (for
  example the report bundle) were therefore **not observed**;
- the shape of Nextflow's error block for a failed process.

What it does not show: a run with containers on the real count matrix. That
run was not made (it needs several GB of container images); it needs the
instructor's approval. Until then the game shows no timings and no result
files for this pipeline.

Local paths and the user name were replaced by `<launchDir>`, `<assets>`,
`<home>` and `<user>`.

Also read for the console (not copied here): `docs/usage.md`,
`docs/output.md` and `nextflow_schema.json` at tag 2.0.0 of
https://github.com/nf-core/differentialabundance.
