# ADR-0003 — Scientific data comes from precomputed scenario packs

- Status: **PROPOSED** (2026-11-08) — instructor to accept
- Deciders: instructor; drafted by Claude Code
- Evidence: `docs/research/batch-effect-spike.md`

## Context

The game must show students counts, QC metrics, PCA plots, DE tables and
volcano plots whose behaviour depends on class decisions (which kit processed
which tube; GM-set artefact strength) and on student choices in Act IV (the
design formula). The course promise is that these numbers are *real*, not
invented. Options:

1. Hand-authored numbers per outcome.
2. A JavaScript re-implementation of DESeq2-like statistics in the browser.
3. Real DESeq2 in the browser via webR (R compiled to WebAssembly).
4. Real DESeq2 at **build time** over the whole (small) scenario space,
   shipped as compact data packs.

## Decision

Use **option 4**: an R "scenario builder" (`app/tools/scenario-builder/`)
enumerates every 4:4 allocation of the 8 `airway` tubes to the two kits
(C(8,4) = 70) × artefact strengths `m ∈ {0.5, 0.75, 1.0}` × designs
(`~ dex`, `~ cell + dex`, `~ batch + dex`, `~ cell + batch + dex`), runs real
DESeq2, and exports gene-indexed binary/JSON packs plus a manifest. The client
lazy-loads the pack for the class's allocation and its counterfactual.
Non-estimable designs ship DESeq2's verbatim error message.

webR (option 3) is kept as an **optional enrichment** for a future "free R
console" side quest, not as a dependency of the core path.

## Consequences

- ✅ Every number is reproducible from a pinned R/Bioconductor environment and a seed.
- ✅ No heavy runtime downloads or WebAssembly start-up in class; works offline.
- ✅ The spike already demonstrated the three lessons (confounded / blocked /
  crossed) at the default `m = 0.75`.
- ⚠️ The scenario space must stay small: in v1 only *allocation × m* changes
  counts; other student choices change QC visuals and narration only.
- ⚠️ Build time ≈ 840 DESeq2 fits (minutes with BiocParallel); packs must be
  lazy-loaded (~0.25 MB per allocation × design, before compression).
- ⚠️ Free-form designs beyond the four precomputed formulas are not possible
  without webR (accepted for v1).

## Follow-ups

- Production builder (`build_scenarios.R`), pinned via `renv` or a
  `bioconductor/bioconductor_docker` tag; validation gates in the
  `scenario-builder` skill.
- Upstream QC signatures generated consistently with the kit choices.
- Planned: switch the base counts to `salmon.merged.gene_counts.tsv` from the
  one-time nf-core/rnaseq harvest run on the airway samples (ADR-0004), so the
  files students open in the terminal and the Act IV numbers come from the same run.
