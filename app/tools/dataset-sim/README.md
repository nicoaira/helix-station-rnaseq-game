# dataset-sim — the game's simulated RNA-seq dataset

> Status: **v2** (2026-11-13), in use by the game. Replaces the airway data by
> the instructor's decision (ADR-0009). Needs a Reality Card before the data
> reach students.

## The story the data serve (fictitious)

A new drug, HXS-6014 (an invented code; no record in PubChem, ChEMBL or
ClinicalTrials.gov on 2026-11-12), binds and inhibits BRAF V600E. In four melanoma cell lines it stops
the growth; after some weeks the cells grow again. Each line gives two
samples, both grown with the drug: the **sensitive** cells and the
**resistant** cells derived from them. Eight libraries, paired by cell line.

What students should find: the resistant cells make much more EGFR and of the
growth factors that activate it. EGFR switches on RAS, and RAS switches on
CRAF, which carries the growth signal around the blocked BRAF. A second drug
against EGFR is the answer to the final question.

## What is real and what is not

| Element | Status |
|---|---|
| Genes, pathways, the bypass route (EGFR → RAS → CRAF → MEK → ERK) | Real |
| Baseline expression | From real data: the published FPKM of M229, M238 and SK-MEL-28 grown without drug (GEO GSE65185; Hugo et al. 2015, doi:10.1016/j.cell.2015.07.061). Their mean is the common baseline; each simulated line (invented names HM27, HM41, HM58) keeps one real line's pattern of differences, scaled by 0.8 and softly capped at 1 log2 unit, so the lines are more alike than the real ones; HM73 gets random differences of the same size |
| Direction of every signature gene | Real on average across the three published resistant sub-lines of that series (several genes rest on one sub-line; see F-SIM-003 in `docs/science/facts-ledger.md`): `signature.tsv`, column `basis`; `check_basis.R` recomputes it |
| Size of the signature changes, the same change in all four lines | Idealised |
| The other changes | Invented: 45% of the other expressed genes change a little (log2 SD 0.45), 3% a lot (log2 SD 1.2), chosen at random and with no common theme; each line responds a little differently. The 239 genes of the GO terms the story's enrichment rests on (`protected_genes.tsv`, made by `protected_genes.R`) are left out |
| "Blocking EGFR restores the drug's effect" | Idealised for melanoma: in Sun et al. 2014 (doi:10.1038/nature13121) one EGFR inhibitor was not enough. A BRAF inhibitor plus an EGFR antibody is an approved pair in BRAF V600E colorectal cancer (BEACON CRC; Kopetz et al. 2019, doi:10.1056/NEJMoa1908075) |
| The drug, the experiment, the counts and the reads | Invented / simulated |

Research notes behind these labels are kept outside the repository (they hold
downloaded data); their findings are summarised in the ADR.

## Steps

```bash
cp local.env.example local.env        # then fill in the paths (not in git)
python3 -I simulate_dataset.py        # abundances per library, design.json, genes_truth.tsv
Rscript check_dataset.R OUT           # optional: what the game would show (minutes, from simulated counts)
./make_reads.sh                       # FASTQ files with rnaseq-readsim (about 4 min, 21 GB)
./run_pipeline.sh                     # real nf-core/rnaseq 3.27.0 on them (hours; resumes)
```

- `signature.tsv`: the imposed log2 fold changes (27 up, 26 down).
- `indexes.tsv`: one Illumina UDI index pair per library (UDI0001–UDI0008).
- `simulate_dataset.py`: model and parameters are in its header; seed fixed.
- `check_dataset.R`: draws gene counts at the libraries' depth, adds the
  scenario builder's Kit-B artefact for four tube splits and reports the PCA,
  the significant genes per design formula, how many simulated changes are
  found, the enrichment with the students' rules, and volcano/PCA plots. With
  `--counts` it checks a real count table instead.
- Reads: reverse-stranded, 2 × 100 bases, 24.1 to 26.6 million read pairs per
  library (drawn around 25 million: the technical variation the instructor
  asked for), simulated by
  [rnaseq-readsim](https://github.com/nicoaira/rnaseq-readsim) from the GENCODE
  release 50 transcript sequences. What that simulator does not model (priming
  bias, PCR duplicates, intronic reads…) is listed in its README.
- `run_pipeline.sh` uses the parameters the game teaches
  (`strandedness: auto`; `input`, `outdir`, `fasta`, `gtf`, `trimmer`,
  `aligner`) plus this machine's resource limits and, from 2026-11-13 on,
  `use_rustqc: true` (the instructor's instruction: RustQC replaces Qualimap,
  RSeQC, dupRadar, Preseq, biotype QC and samtools stats; the run of
  2026-11-13 still used the default QC and took about 10 hours).

## Names the game uses (single source for code, content and recordings)

| Thing | Value |
|---|---|
| Tubes 1–8 (samples) | `HM27_sensitive`, `HM27_resistant`, `HM41_sensitive`, `HM41_resistant`, `HM58_sensitive`, `HM58_resistant`, `HM73_sensitive`, `HM73_resistant` |
| Full FASTQ files | `fastq/<sample>_1.fastq.gz`, `fastq/<sample>_2.fastq.gz` |
| Reads for the by-hand stations | `raw_reads/HM27_sensitive_1.fastq.gz` and `_2`: the first 200,000 read pairs of that library (the instructor's note: not a folder called `practice`) |
| Sample table columns | `sample`, `line` (HM27…HM73), `condition` (`sensitive` = reference, `resistant`), `batch` (Kit A / Kit B, added by the scenario builder) |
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

`pipeline-output/` holds what the real nf-core/rnaseq 3.27.0 run produced from
the second-version reads (2026-11-13) and the game needs as input:
`salmon.merged.gene_counts.tsv.gz` (the pipeline's gene count table, 78,733
genes × 8 samples, unchanged), `software_versions.yml` (the same pipeline and
containers as the first-version run), and `design.json` (the simulation's
sample list and library sizes). Check of that run (`check_dataset.R
--counts`): with `~ line + condition`, DESeq2 finds 2,623 genes at adjusted
p < 0.05, all 53 signature genes among them; STAR mapped 97.8–98.0% of the
read pairs uniquely; the library type was inferred as reverse-stranded (ISR)
in all eight libraries. The run stopped at its last Qualimap job (killed for
memory while other work ran on the machine), so it made no MultiQC report;
nothing the game uses comes from those steps. Any new run uses
`use_rustqc: true` (`run_pipeline.sh`).

## What the game uses (2026-11-13)

Built from the outputs above: the scenario packs and the intro numbers
(`tools/scenario-builder`), the FASTQ previews, FastQC reports and file sizes
(`tools/qc-reports/build_qc_assets.py`), and the by-hand tool recordings on
the first 200,000 read pairs of HM27_sensitive
(`tools/manual-capture/capture_manual.py`).
