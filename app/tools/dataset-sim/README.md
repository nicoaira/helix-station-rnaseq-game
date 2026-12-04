# dataset-sim — the game's simulated RNA-seq dataset

> Status: **v3** (2026-11-13), in use by the game. Replaces the airway data by
> the instructor's decision (ADR-0009); version 3 (ADR-0010): two cell lines
> with two cultures each, every tube made with two kits whose differences are
> in the reads, and one tube that fails QC. The title screen ("About this
> game") and Dr. Vega's last pages tell students what is simulated (the Reality
> Cards that did so were removed on 2026-11-23, ADR-0013).

## The story the data serve (fictitious)

A new drug, HXS-6014 (an invented code; no record in PubChem, ChEMBL or
ClinicalTrials.gov on 2026-11-12), binds and inhibits BRAF V600E. In two melanoma cell lines it stops
the growth; after some weeks the cells grow again. Each line gives four
samples, all grown with the drug: two cultures of the **sensitive** cells and
two of the **resistant** cells derived from them (biological replicates).
Eight tubes; each is made into a library with Kit A and with Kit B (16
libraries), and the game gives the players, tube by tube, the library of the
kit they chose. Tube 6 (`HM41_sensitive_rep2`) had degraded RNA: its libraries
fail QC and the analysis uses the other seven tubes.

What students should find: the resistant cells make much more EGFR and of the
growth factors that activate it. EGFR switches on RAS, and RAS switches on
CRAF, which carries the growth signal around the blocked BRAF. A second drug
against EGFR is the answer to the final question.

## What is real and what is not

| Element | Status |
|---|---|
| Genes, pathways, the bypass route (EGFR → RAS → CRAF → MEK → ERK) | Real |
| Baseline expression | From real data: the published FPKM of M229, M238 and SK-MEL-28 grown without drug (GEO GSE65185; Hugo et al. 2015, doi:10.1016/j.cell.2015.07.061). Their mean is the common baseline; each simulated line (invented names HM27, HM41) keeps one real line's pattern of differences (M229, M238), scaled by 0.8 and softly capped at 1 log2 unit, so the lines are more alike than the real ones |
| Direction of every signature gene | Real on average across the three published resistant sub-lines of that series (several genes rest on one sub-line; see F-SIM-003 in `docs/science/facts-ledger.md`): `signature.tsv`, column `basis`; `check_basis.R` recomputes it |
| Size of the signature changes, the same change in both lines | Idealised |
| The other changes | Invented: 45% of the other expressed genes change a little (log2 SD 0.45), 3% a lot (log2 SD 1.2), chosen at random and with no common theme; each line responds a little differently. The 239 genes of the GO terms the story's enrichment rests on (`protected_genes.tsv`, made by `protected_genes.R`) are left out |
| "Blocking EGFR restores the drug's effect" | Idealised for melanoma: in Sun et al. 2014 (doi:10.1038/nature13121) one EGFR inhibitor was not enough. A BRAF inhibitor plus an EGFR antibody is an approved pair in BRAF V600E colorectal cancer (BEACON CRC; Kopetz et al. 2019, doi:10.1056/NEJMoa1908075) |
| Two cultures of each line and condition | Simulated: they differ by culture noise (log2 SD 0.15 per gene) and by counting noise |
| The two kits | Simulated in the reads (rnaseq-readsim 0.2.0 library biases): Kit A favours intermediate-GC fragments mildly (centre 0.50, width 0.22), fragments of mean 190 bases, 6 molecules per read pair; Kit B prefers AT-rich fragments (centre 0.40, width 0.12), fragments of mean 160 bases, 3 molecules per read pair, and a gene-specific capture efficiency (log2 SD 0.35, the same in every Kit B library). Both: random-hexamer bias (strength 1) and a slight 3' bias (degradation 5,000) |
| Tube 6 fails QC | Simulated: degraded RNA (3' pieces of mean 350 bases), fragments of mean 125 bases, 0.35 molecules per read pair, 55% of the depth; the night on a bench before freezing is story |
| The drug, the experiment, the counts and the reads | Invented / simulated |

Research notes behind these labels are kept outside the repository (they hold
downloaded data); their findings are summarised in the ADR.

## Steps

```bash
cp local.env.example local.env        # then fill in the paths (not in git)
python3 -I simulate_dataset.py        # abundances per library (16), design.json, genes_truth.tsv
./make_reads.sh --dir PILOT --scale 0.16   # optional pilot: about 4 M read pairs per library (4 min)
./pilot_quant.sh PILOT SALMON_INDEX   # optional: Salmon on the pilot libraries -> one gene count table
Rscript check_pilot.R PILOT PILOT/pilot_gene_counts.tsv.gz   # what the game would show: kit effect, failed tube, signature
./make_reads.sh                       # FASTQ files with rnaseq-readsim (about 25 min, 37 GB)
./run_pipeline.sh A; ./run_pipeline.sh B   # real nf-core/rnaseq 3.27.0, one run per kit (hours; resumes)
```

- `signature.tsv`: the imposed log2 fold changes (27 up, 26 down).
- `indexes.tsv`: one Illumina UDI index pair per tube (UDI0001–UDI0008); the
  Kit A and Kit B libraries of a tube carry the same pair.
- `simulate_dataset.py`: model and parameters are in its header; seed fixed.
- `check_pilot.R`: from a gene count table with one column per library, the
  failed tube's distance to the others, the reference analysis (every tube
  with Kit A) and, for the 35 tube splits the game allows, the PCA and the
  significant genes per design formula. (`check_dataset.R` is the version-2
  check from simulated counts; it does not know the kits.)
- Reads: reverse-stranded, 2 × 100 bases, about 25 million read pairs per
  library (23.0 to 27.9 million; tube 6: 13.8 million), simulated by
  [rnaseq-readsim](https://github.com/nicoaira/rnaseq-readsim) 0.2.0 from the
  GENCODE release 50 transcript sequences, with the library biases of each
  kit (`make_reads.sh` passes them). What that simulator does not model
  (intronic reads, rRNA, 5' bias…) is listed in its README.
- `run_pipeline.sh` uses the parameters the game teaches
  (`strandedness: auto`; `input`, `outdir`, `fasta`, `gtf`, `trimmer`,
  `aligner`) plus this machine's resource limits and, from 2026-11-13 on,
  `use_rustqc: true` (the instructor's instruction: RustQC replaces Qualimap,
  RSeQC, dupRadar, Preseq, biotype QC and samtools stats; the run of
  2026-11-13 still used the default QC and took about 10 hours).

## Names the game uses (single source for code, content and recordings)

| Thing | Value |
|---|---|
| Tubes 1–8 (samples) | `HM27_sensitive_rep1`, `HM27_sensitive_rep2`, `HM27_resistant_rep1`, `HM27_resistant_rep2`, `HM41_sensitive_rep1`, `HM41_sensitive_rep2` (fails QC), `HM41_resistant_rep1`, `HM41_resistant_rep2` |
| Libraries | `<sample>.kitA`, `<sample>.kitB` (keys of the game's QC assets); files in `OUT/fastq/kit<A|B>/` |
| Full FASTQ files | `fastq/<sample>_1.fastq.gz`, `fastq/<sample>_2.fastq.gz` (the kit the players chose for that tube) |
| Reads for the by-hand stations | `raw_reads/HM27_sensitive_rep1_1.fastq.gz` and `_2`: the first 2,000,000 read pairs of tube 1's Kit A library (tube 1 always goes to Kit A; the instructor's note: not a folder called `practice`) |
| Sample table columns | `sample` (the seven that passed QC), `line` (HM27, HM41), `condition` (`sensitive` = reference, `resistant`), `batch` (Kit A / Kit B, from the players' tube split) |
| Design formulas | `~ condition`, `~ line + condition`, `~ batch + condition`, `~ line + batch + condition`; contrast `c("condition", "resistant", "sensitive")` |
| Reference | GENCODE human release 50: `genome/gencode.v50.annotation.gtf`, `genome/GRCh38.primary_assembly.genome.fa`, `genome/gencode.v50.transcripts.fa` |
| Drug | HXS-6014 (invented) |
| Genes to find (the old "positive controls") | up: EGFR (ENSG00000146648), EREG (ENSG00000124882), HBEGF (ENSG00000113070), AXL (ENSG00000167601); down: SOX10 (ENSG00000100146), MITF (ENSG00000187098), PMEL (ENSG00000185664) |

## Tuning (2026-11-13)

The first version (lines as different as the published ones, only the
signature changing) gave a PCA that showed nothing but the cell lines, a flat
volcano plot (about 55 genes) and an empty enrichment for the naive design.
The instructor asked for a re-simulation "to make it look more realistic (I
want a natural volcano plot)". Target: behave like the airway data the game
was written for (PC1 treatment, PC2 donor; the paired design finds about four
times as many genes as the naive one).

| Check (no kit effect unless stated) | airway | v2, simulated counts | v2, 5 M reads + Salmon | v2, 25 M reads + nf-core/rnaseq |
|---|---|---|---|---|
| PC1 / PC2 | treatment 43% / donor 25% | condition 47% / line 28% | condition 46% / line 28% | condition 47% / line 27% |
| Blocked split: PC1 / PC2 | donor + kit / treatment | line + kit / condition | line + kit / condition | line + kit / condition |
| Confounded split: PC1 | treatment + kit | condition + kit | condition + kit | condition + kit |
| Significant genes, `~ line + condition` | 4,081 | 2,570 (25 M) | 1,798 (5 M) | 2,623 |
| `~ condition` as a share of that | 22% | 20% | 26% | 20% |
| Called without a simulated change | — | 1.0% | 0.9% | 1.2% |
| Top GO term, up / down list | — | EGFR signalling / developmental pigmentation | the same | the same |

In the crossed split the kit is on PC1 (airway: hidden) and `~ line + condition`
finds only 328 genes against 2,461 with the kit in the formula (25 M reads).

The table above describes the second-version data (2026-11-13) and is kept as
the record of the tuning.

`pipeline-output/kit{A,B}/` holds what the real nf-core/rnaseq 3.27.0 runs
(`use_rustqc: true`, `run_pipeline.sh`) produced from the current reads, one
run per kit (run_v4b, 2026-11-25/26, 138 tasks completed and none failed in
each), and the game needs as input: `salmon.merged.gene_counts.tsv.gz` (the
pipeline's gene count table, 78,733 genes × 8 samples, unchanged apart from
the gzip), `software_versions.yml` (the pipeline and containers), and, beside
them, `design.json` (the simulation's sample list and library sizes). Check of
these runs: with `~ line + condition` on the seven tubes that pass QC (Kit A
libraries; the 14,006 genes the Sieve keeps, ≥ 10 counts in ≥ 3 samples),
DESeq2 finds 2,694 genes at adjusted p < 0.05, all 53 signature
genes among them (`build_scenarios.R`, `truth.json`); STAR mapped 81.8–82.0%
of the read pairs uniquely in the healthy libraries and 80.5% / 80.6% in tube 6
(facts ledger F-SIM-010); the library type was inferred as reverse-stranded
(ISR) in all sixteen libraries. The MultiQC Wall links to one offline HTML
report for the fixed class split (replicate 1 with Kit A, replicate 2 with
Kit B). Rebuild it with
`python3 app/tools/qc-reports/build_qc_assets.py --multiqc-only RUN --multiqc-config CONFIG`,
where `RUN` contains both kits' results and `CONFIG` is the nf-core/rnaseq
3.27.0 `assets/multiqc_config.yml`. It reuses the recorded per-library QC.
The original all-one-kit DESeq2 PCA and clustering each describe a
different set of libraries, so the class HTML omits those two plots.

## What the game uses (2026-11-26)

Built from the outputs above: the scenario packs and the intro numbers
(`tools/scenario-builder`), the FASTQ previews, FastQC reports and file sizes
(`tools/qc-reports/build_qc_assets.py`), and the by-hand tool recordings
(`tools/manual-capture/capture_manual.py`): the trainee's on the first
2,000,000 read pairs of HM27_sensitive_rep1 (tube 1, Kit A), recorded line by
line in the pipeline's containers. The keepers' runs on the full files of all
eight tubes (fifteen libraries: tube 1 is made with Kit A only) are not run
again: the capture assembles them from the per-sample outputs of the full
nf-core/rnaseq runs above (run_v4b), edited to the trainee's command (ADR-0021; facts ledger F-SIM-013). The statistics by
hand use the full run's count table above; the pilot count tables of ADR-0020
are retired.

`pilot_depths.sh` stays as the record of ADR-0020's feasibility test (the
students' analysis on the first N read pairs of each library, for several N;
`TTT_PIPELINE_OUTPUT` points `build_scenarios.R` at one depth, dev only).
