# ADR-0032 — Display analysis provenance

Status: **ACCEPTED** (first-release corrections, 2026-12-03).

## Context

The game reconstructs a PCA for the trainee's kit allocation and replays a
recorded differential abundance pipeline launch. [ADR-0024](ADR-0024-one-design-line-batch-condition.md#recording-decision-5-2026-11-26)
uses the trainee's by-hand DESeq2 results for selected files in the replay's
output directory. Students need to know where each set of results comes from.

## Decision

Label the game PCA as a classroom calculation from the allocated count table.
Its build uses a DESeq2 variance-stabilizing transformation and the 500 most
variable genes. The downloadable kit reports contain the original MultiQC
analysis, where the PCA uses all genes (F-QC-010, F-NF-005). Provide a table
with the same points as each classroom PCA.

Explain in the game that the final launch is a recording and the results
displayed in the Results lesson come from the trainee's by-hand fit. Keep the
five files described in ADR-0024, and disclose that they hold those results in
pipeline formats. Other files in that replay show their recorded names and sizes.
This supersedes only the presentation of these results as if the pipeline had
produced the same numbers.

## Consequences

Students can inspect the evidence and trace it to its analysis. For the class
split in ADR-0024, the 2026-11-27 recording found 2,286 genes at adjusted
p < 0.05, and the by-hand fit found 2,459. Those counts describe two analyses
of the simulated study and depend on the input split and analysis settings.
The simulation, scenario data and approved learning outcomes stay the same.

## Sources

- [Facts ledger](../../science/facts-ledger.md) (F-QC-010, F-NF-005, F-DA-003, F-DA-004).
- [Scenario PCA builder](../../../app/tools/scenario-builder/build_scenarios.R) (`pca8_of`, `pca_of`).
- [Replay output mapping](../../../app/packages/client/src/deFixture.ts) (`deByHand`).
