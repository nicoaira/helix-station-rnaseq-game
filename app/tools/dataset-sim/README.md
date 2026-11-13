# dataset-sim — the game's simulated RNA-seq dataset

> Status: **DRAFT** (2026-11-12). Replaces the airway data by the instructor's
> decision. Needs a new ADR (it changes golden rule 2 and ADR-0003) and a
> Reality Card before the data reach students.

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
| Baseline expression of three of the four lines | Real: published FPKM of M229, M238 and SK-MEL-28 grown without drug (GEO GSE65185; Hugo et al. 2015, doi:10.1016/j.cell.2015.07.061). The simulated lines have invented names (HM27, HM41, HM58); HM73 is a blend of the three with noise |
| Direction of every signature gene | Real: the same direction in the three published resistant sub-lines of that series (`signature.tsv`, column `basis`; `check_basis.R` recomputes it) |
| Size of the changes, the same change in all four lines, no other gene changing | Idealised |
| "Blocking EGFR restores the drug's effect" | Idealised for melanoma: in Sun et al. 2014 (doi:10.1038/nature13121) one EGFR inhibitor was not enough. A BRAF inhibitor plus an EGFR antibody is an approved pair in BRAF V600E colorectal cancer (BEACON CRC; Kopetz et al. 2019, doi:10.1056/NEJMoa1908075) |
| The drug, the experiment, the counts and the reads | Invented / simulated |

Research notes behind these labels are kept outside the repository (they hold
downloaded data); their findings are summarised in the ADR.

## Steps

```bash
cp local.env.example local.env        # then fill in the paths (not in git)
python3 -I simulate_dataset.py        # abundances per library, design.json, genes_truth.tsv
./make_reads.sh                       # FASTQ files with rnaseq-readsim (about 4 min, 21 GB)
./run_pipeline.sh                     # real nf-core/rnaseq 3.27.0 on them (hours; resumes)
```

- `signature.tsv`: the imposed log2 fold changes (27 up, 26 down).
- `indexes.tsv`: one Illumina UDI index pair per library (UDI0001–UDI0008).
- `simulate_dataset.py`: model and parameters are in its header; seed fixed.
- Reads: reverse-stranded, 2 × 100 bases, 21 to 26 million read pairs per
  library (drawn around 25 million: the technical variation the instructor
  asked for), simulated by
  [rnaseq-readsim](https://github.com/nicoaira/rnaseq-readsim) from the GENCODE
  release 50 transcript sequences. What that simulator does not model (priming
  bias, PCR duplicates, intronic reads…) is listed in its README.
- `run_pipeline.sh` uses exactly the parameters the game teaches
  (`strandedness: auto`; `input`, `outdir`, `fasta`, `gtf`, `trimmer`,
  `aligner`) plus this machine's resource limits.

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

`pipeline-output/` holds what the real nf-core/rnaseq 3.27.0 run of
2026-11-12/13 produced from the simulated reads and the game needs as input:
`salmon.merged.gene_counts.tsv.gz` (the pipeline's gene count table, 78,733
genes × 8 samples, unchanged), `software_versions.yml`, and `design.json` (the
simulation's sample list and library sizes). Check of that run: with
`~ line + condition`, DESeq2 finds all 53 signature genes (correlation between
imposed and estimated log2 fold change 0.999) and 7 other genes at adjusted
p < 0.05, all with small changes; STAR mapped 97.7–98.1% of the read pairs
uniquely; the library type was inferred as reverse-stranded.

## Not done yet

Scenario packs, tool recordings, FASTQ heads, FastQC reports and all game text
still use the airway data. They are being rebuilt from the outputs of the
steps above (see the commit history of this folder).
