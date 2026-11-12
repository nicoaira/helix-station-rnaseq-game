# Research spike — does the batch-effect mechanic work on real data?

> Date: 2026-11-08 · Status: **complete** · Code:
> `app/tools/scenario-builder/batch_effect_spike.R` · Raw output:
> `docs/research/data/batch_effect_spike.json`
> Environment: R 4.3.3, DESeq2 1.42.1, airway 1.22.0, sva 3.50.0, seed 20261108.

## Question

The game's core experimental-design lesson relies on student choices (which kit
processed which sample) creating technical batch effects that **reappear
downstream**. Before building it we asked: with *real* counts and *real* DESeq2,
does that mechanic produce signals that are (a) visible, (b) teachable, and
(c) correct in what they teach?

## Method (short)

- Data: Bioconductor `airway` (Himes et al. 2014): 4 donors (cell lines
  N61311, N052611, N080611, N061011) × {untreated, dexamethasone}; 16,139
  genes after filtering (≥10 counts in ≥4 samples).
- Simulated "Kit B" artefact on the samples a team prepared with Kit B:
  gene-specific log2 shift `δ_g = m · (0.6·z(log gene length) + 0.8·N(0,1))`
  (length-dependent component + gene-specific noise; SD(δ) ≈ m), with Poisson
  resampling of all samples. **m** is the artefact strength (0.25–1.0).
- Three allocations of the 8 tubes to the 2 kits:
  - **blocked**: each donor's untreated/treated pair done with the same kit
    (batch aliased with donor);
  - **crossed**: balanced but not aliased (each kit has 2 untreated + 2
    treated from different donors);
  - **confounded**: Kit A = all untreated, Kit B = all treated.
- "Truth" = DESeq2 `~ cell + dex` on the original counts: **4,081 DE genes**
  (padj < 0.05); 7,000 "confidently null" genes (padj > 0.5) used to count
  false positives. All 7 positive controls are strongly significant
  (DUSP1, KLF15, PER1, TSC22D3, FKBP5, ZBTB16, CRISPLD2; log2FC 2.6–7.3).

## Results (padj < 0.05)

| m | Allocation | Design | DE genes | Recall vs truth | False pos. (null set) | PC1 driven by |
|---|---|---|---|---|---|---|
| 0.25 | blocked | `~ cell + dex` | 3,749 | 87% | 6 | dex |
| 0.25 | crossed | `~ cell + dex` (batch ignored) | 2,072 | 50% | 8 | dex |
| 0.25 | crossed | `~ cell + batch + dex` | 3,160 | 75% | 2 | dex |
| 0.25 | confounded | `~ cell + dex` | 5,669 | 78% | **974** | dex ≡ batch |
| 0.50 | crossed | batch ignored / adjusted | 1,055 / 3,288 | 26% / 78% | 4 / 2 | dex |
| 0.50 | confounded | `~ cell + dex` | 8,347 | 76% | **2,667** | dex ≡ batch |
| **0.75** | blocked | `~ cell + dex` | 3,941 | 90% | 8 | **kit/donor** (dex → PC2) |
| **0.75** | crossed | batch ignored | 543 | **13%** | 2 | dex |
| **0.75** | crossed | `~ cell + batch + dex` | 3,425 | **80%** | 5 | dex |
| **0.75** | crossed | ComBat-seq, then `~ cell + dex` | 4,825 | 95% | 19 | dex |
| **0.75** | confounded | `~ cell + dex` | 10,122 | 78% | **3,744** | dex ≡ batch (57% var.) |
| 1.00 | blocked | `~ cell + dex` | 4,027 | 90% | 10 | kit/donor |
| 1.00 | crossed | batch ignored / adjusted | 317 / 3,519 | 8% / 81% | 2 / 5 | **kit** |
| 1.00 | confounded | `~ cell + dex` | 11,267 | 80% | **4,439** | dex ≡ batch (61% var.) |
| any | confounded | `~ cell + batch + dex` | — | — | — | **DESeq2 error** (below) |

The adjusted confounded design fails with DESeq2's real message:

```
the model matrix is not full rank, so the model cannot be fit as specified.
One or more variables or interaction terms in the design formula are linear
combinations of the others and must be removed.
Please read the vignette section 'Model matrix not full rank': vignette('DESeq2')
```

## What this means for the game

1. **The mechanic works, and teaches three distinct lessons**, one per allocation:
   - *Confounded designs look beautiful and are wrong.* PC1 separates
     treated/untreated even more cleanly than the real data (57–61% vs. 43% of
     variance), and DE lists balloon with thousands of false positives. No
     statistical trick rescues it; DESeq2 refuses the corrected model. This is
     the Haste Lab reveal.
   - *Blocking protects you.* With the blocked allocation, a strong artefact
     makes samples cluster by kit/donor in PCA (the Act III cliffhanger), yet
     `~ cell + dex` still recovers ~90% of the truth.
   - *Invisible batch effects still cost power.* In the crossed allocation the
     artefact barely shows in PC1/PC2 at m ≤ 0.75, but ignoring it loses up to
     87% of real DE genes; adding `batch` to the design restores ~80%.
2. **Default artefact strength: m = 0.75.** It produces the PCA cliffhanger in
   the blocked case, a dramatic false-positive count in the confounded case,
   and a large but recoverable power loss in the crossed case. Expose `m` as a
   GM (instructor) setting: 0.5 = subtle, 1.0 = dramatic.
3. **ComBat-seq nuance (advanced, optional):** correcting counts and then
   testing as if they were raw recovered more genes but tripled false positives
   relative to modelling batch in the design — a good extension question for
   strong students. The game's recommended answer remains "model it in the design".
4. **Precompute, don't simulate in the browser.** With 8 tubes and 2 kits (4 per
   kit) there are only C(8,4) = 70 allocations; × 2–3 designs ≈ 200 real
   DESeq2 fits (~10 s each) → a build-time "scenario pack" generated by this R
   tool. In-browser DESeq2 (webR) becomes optional enrichment, not a dependency
   (see `engine-evaluation.md`).

## Caveats

- The artefact is simulated on real counts; real kit effects have other
  structures (GC bias, 3' bias, duplication). Upstream QC signatures (FastQC
  duplication/GC/adapter content) must be generated consistently with the
  chosen kit so the story holds from Act II onward.
- One seed per magnitude; numbers will move slightly between seeds. The
  production scenario builder should report means over several seeds and pin
  the seed used in class.
- Crossed + adjusted design has only 2 residual degrees of freedom (6
  coefficients, 8 samples) — itself a teachable point about replicates.
