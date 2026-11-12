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

## Not done yet

Scenario packs, tool recordings, FASTQ heads, FastQC reports and all game text
still use the airway data. They are rebuilt from the outputs of the steps
above.
