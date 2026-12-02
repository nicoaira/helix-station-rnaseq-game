# nf-core/rnaseq reference — pinned to release 3.27.0

> Status: **pinned v1** (verified 2026-11-08). **Pipeline:** nf-core/rnaseq
> **3.27.0** "Vanadium Vulture" (2026-09-23, commit `a1fcddd`), latest release
> on that date. **Engine:** Nextflow **26.04.6**, nf-schema 2.7.2, `-profile
> test,docker`. Sources: the release's `nextflow_schema.json`, pipeline code
> and docs, and four real runs (`docs/research/nfcore-resume-experiment.md`;
> raw captures in `app/tools/nfcore-capture/captured/`). Content authors copy
> names from here, never from memory. Downstream: nf-core/differentialabundance 2.0.0.

## 1. The game's world uses these exact versions

| Component | Version | Component | Version |
|---|---|---|---|
| nf-core/rnaseq | 3.27.0 | STAR | 2.7.11b |
| Nextflow | 26.04.6 | Salmon | **2.7.0** (Rust rewrite; index incompatible with 1.x) |
| FastQC | 0.12.1 | Trim Galore | 2.3.0 (self-contained Rust rewrite; writes a Cutadapt-format report) |
| fq (lint) | 0.12.0 | samtools | 1.24 |
| MultiQC | 1.35 | Picard | 3.5.0 |
| RSeQC | 5.0.4 | Qualimap | 2.3 |
| dupRadar | 1.38.0 | StringTie | 3.0.3 |
| DESeq2 (QC step) | 1.46.0 | BBMap (BBSplit) | 39.18 |

## 2. Command shape (what students build up)

```bash
nextflow run nf-core/rnaseq -r 3.27.0 -profile docker \
  -params-file params.yaml
```

```yaml
# params.yaml — written at the Flow Engine after the by-hand stations
input: samplesheet.csv          # required, must match ^\S+\.csv$
outdir: results                 # required
fasta: genome/GRCh38.primary_assembly.genome.fa.gz
gtf: genome/gencode.annotation.gtf.gz
trimmer: trimgalore             # default; or fastp
extra_trimgalore_args: "--quality 20"
aligner: star_salmon            # default
```

**Booleans must go in the params file.** On Nextflow 26.04.6 the strict
parser rejects `--skip_alignment` typed on the CLI, before any task runs:
`* --skip_alignment (true): Value is [string] but should be [boolean]`.
String params on the CLI work (`--extra_trimgalore_args '--quality 30'`).

## 3. Parameters students will plausibly touch (schema 3.27.0)

Only `input` and `outdir` are required. Boolean defaults (from
`nextflow.config`) are `false` unless stated.

| Group | Parameter | Type / allowed values | Default |
|---|---|---|---|
| Input/output | `input` | string, `^\S+\.csv$` | — (required) |
| | `outdir` | string | — (required) |
| Reference | `genome` | iGenomes key (e.g. `GRCh38`, `R64-1-1`) | — |
| | `fasta` | `^\S+\.fn?a(sta)?(\.gz)?$` | — |
| | `gtf` / `gff` | `^\S+\.gtf(\.gz)?$` / `^\S+\.gff3?(\.gz)?$` | — |
| | `transcript_fasta`, `star_index`, `salmon_index`, `kallisto_index`, `additional_fasta` | path | — |
| Trimming | `trimmer` | `trimgalore` \| `fastp` | `trimgalore` |
| | `extra_trimgalore_args`, `extra_fastp_args` | string | — |
| | `min_trimmed_reads` | integer | `10000` |
| Alignment | `aligner` | `star_salmon` \| `star_rsem` \| `hisat2` \| `bowtie2_salmon` | `star_salmon` |
| | `pseudo_aligner` | `salmon` \| `kallisto` | null |
| | `salmon_quant_libtype` | `A`, `IU`, `ISR`, `ISF`, `U`, `SR`, `SF`, … | — |
| | `min_mapped_reads` | number (%) | `5` |
| Strandedness | `stranded_threshold` / `unstranded_threshold` | number | `0.8` / `0.1` |
| rRNA | `remove_ribo_rna` | boolean | `false` |
| | `ribo_removal_tool` | `sortmerna` \| `ribodetector` \| `bowtie2` | `sortmerna` |
| UMI | `with_umi` | boolean (needs `umitools_bc_pattern`) | `false` |
| QC | `deseq2_vst` | boolean (false → rlog) | **`true`** |
| | `contaminant_screening` | `kraken2` \| `kraken2_bracken` \| `sylph` | null |
| Skips | `skip_trimming`, `skip_alignment`, `skip_pseudo_alignment`, `skip_fastqc`, `skip_markduplicates`, `skip_qc`, `skip_deseq2_qc`, `skip_multiqc`, `skip_stringtie`, `skip_bigwig`, `skip_rseqc`, `skip_qualimap`, `skip_dupradar`, `skip_biotype_qc`, `skip_linting`, `skip_gtf_filter` | boolean | `false` (`skip_bbsplit`, `skip_preseq`: **`true`**) |
| Saves | `save_trimmed`, `save_reference`, `save_align_intermeds`, `save_unaligned`, `save_merged_fastq`, … | boolean | `false` |

Cross-parameter rules worth turning into in-game errors: `fasta` is required
unless `skip_alignment` with `transcript_fasta`/an index; `gtf` or `gff` is
required (GTF wins if both); unknown `--genome` keys fail; `with_umi` needs
`umitools_bc_pattern`; `contaminant_screening_input unmapped` needs alignment.

## 4. Samplesheet

```csv
sample,fastq_1,fastq_2,strandedness
DEX_N61311,SRR1039509_1.fastq.gz,SRR1039509_2.fastq.gz,auto
```

Required columns: `sample`, `fastq_1`, `strandedness` (`forward` | `reverse` |
`unstranded` | `auto`); `fastq_2` empty for single-end. Rows with the same
`sample` are concatenated (same strandedness/layout required). `auto`
subsamples 1 M reads and runs Salmon: ≥ 0.8 on one strand → stranded;
forward/reverse difference ≤ 0.1 → unstranded; otherwise "undetermined" and
**treated as unstranded**. (The airway libraries are unstranded — `auto` should
say so.)

## 5. Default path — process names as they appear in the log

All prefixed `NFCORE_RNASEQ:`. Samplesheet validation happens in the head job
(no task).

| Stage (game chamber) | Process names | Key outputs |
|---|---|---|
| Reference prep (Reference Vault) | `PREPARE_GENOME_REFERENCES:GUNZIP_GTF`, `CUSTOM_GTFFILTER`, `CUSTOM_CATADDITIONALFASTA`, `SAMTOOLS_FAIDX`, `EAUTILS_GTF2BED`; `PREPARE_GENOME_INDICES:STAR_GENOMEGENERATE`, `UNTAR_SALMON_INDEX`/`SALMON_INDEX` | indices |
| Read QC (QC Observatory) | `RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:CAT_FASTQ`, `FQ_LINT`, `FASTQ_FASTQC_UMITOOLS_TRIMGALORE:FASTQC` | `fastqc/raw/` |
| Trimming (Trimming Mill) | `…:FASTQ_FASTQC_UMITOOLS_TRIMGALORE:TRIMGALORE`, `FQ_LINT_AFTER_TRIMMING` (fastp path: `FASTQ_FASTQC_UMITOOLS_FASTP:FASTP`) | `trimgalore/*_trimming_report.txt`, `fastqc/trim/` |
| Strandedness | `…:FASTQ_SUBSAMPLE_FQ_SALMON:FQ_SUBSAMPLE`, `:SALMON_QUANT` (only `auto` samples) | MultiQC "Strandedness checks" |
| Alignment (Alignment Starfield) | `RNASEQ:ALIGN_STAR:STAR_ALIGN`, `BAM_SORT_STATS_SAMTOOLS:SAMTOOLS_SORT`/`INDEX`/`STATS`/`FLAGSTAT`/`IDXSTATS` | `star_salmon/<sample>.markdup.sorted.bam`, `star_salmon/log/` |
| Quantification (Salmon Run) | `RNASEQ:QUANTIFY_BAM_SALMON:SALMON_QUANT`, `QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:CUSTOM_TX2GENE`, `TXIMETA_TXIMPORT`, `SE_GENE_UNIFIED`, `SE_TRANSCRIPT_UNIFIED` | `star_salmon/salmon.merged.gene_counts.tsv`, `…gene_counts_length_scaled.tsv`, `…gene_counts_scaled.tsv`, `…gene_tpm.tsv`, `…gene_lengths.tsv`, `…transcript_counts.tsv`, `…transcript_tpm.tsv`, `…tx2gene.tsv`, `*.SummarizedExperiment.rds` |
| Duplicates & BAM QC (Control Room) | `RNASEQ:BAM_MARKDUPLICATES_PICARD:PICARD_MARKDUPLICATES`, `BAM_QC_RNASEQ:QUALIMAP_RNASEQ`, `DUPRADAR`, `BAM_RSEQC:RSEQC_*` (7 modules), `SUBREAD_FEATURECOUNTS` | `star_salmon/{picard_metrics,qualimap,dupradar,rseqc}/` |
| Sample QC (Control Room) | `RNASEQ:DESEQ2_QC_BAM_SALMON` (VST, PCA, sample distances) | `star_salmon/deseq2_qc/deseq2.pca.vals.txt`, `deseq2.sample.dists.txt`, `deseq2.plots.pdf` |
| Extras | `RNASEQ:STRINGTIE_STRINGTIE`, `BEDTOOLS_GENOMECOV_*`, `UCSC_BEDGRAPHTOBIGWIG` | `stringtie/`, `bigwig/` |
| Report (Control Room wall) | `RNASEQ:MULTIQC_RNASEQ:MULTIQC` | `multiqc/star_salmon/multiqc_report.html` |

Off by default: fastp, rRNA removal (`FASTQ_REMOVE_RRNA:SORTMERNA`), UMI
handling, BBSplit (on in the test profile), Preseq, contamination screening.
Pseudo-aligner path (`pseudo_aligner: salmon`) writes `salmon/salmon.merged.*`
and its own `DESEQ2_QC_PSEUDO`.

## 6. Log formats (replay these, verbatim)

Classic (`-ansi-log false`) — one line per task:
```
N E X T F L O W  ~  version 26.04.6
Launching `https://github.com/nf-core/rnaseq` [loquacious_poincare] - revision: a1fcdddd3b [3.27.0]
[4e/714141] Cached process > NFCORE_RNASEQ:RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:CAT_FASTQ (RAP1_UNINDUCED_REP2)
[09/21886e] Submitted process > NFCORE_RNASEQ:RNASEQ:ALIGN_STAR:STAR_ALIGN (RAP1_UNINDUCED_REP1)
-[nf-core/rnaseq] Pipeline completed successfully -
```

ANSI (interactive terminal) — one redrawn line per process, then a summary:
```
executor >  local (1)
[99/87551b] process > NFCORE_RNASEQ:RNASEQ:FASTQ_QC_TRIM_FILTER_SETSTRANDEDNESS:FASTQ_FASTQC_UMITOOLS_TRIMGALORE:TRIMGALORE (WT_REP1)  [100%] 5 of 5, cached: 5 ✔
[-        ] process > NFCORE_RNASEQ:RNASEQ:BAM_QC_RNASEQ:PRESEQ_LCEXTRAP  -
Completed at: 08-Nov-2026 21:34:27
Duration    : 1m 4s
CPU hours   : 0.5 (98.2% cached)
Succeeded   : 1
Cached      : 233
```

The `Completed at … Cached` footer above appeared in a capture made with
agent-detection variables set and was absent in a capture with them unset;
whether an ordinary interactive terminal prints it is [UNVERIFIED] — do not
show it in the game until confirmed in a real terminal.
The nf-core/differentialabundance 2.0.0 capture of 2026-11-26 (Nextflow 26.04.6,
agent variables unset, recorded in a pseudo-terminal with `script`) did print it,
after its `Outputs:` block (`app/tools/nfcore-capture/captured/differentialabundance-2.0.0_nextflow-26.04.6/`);
the Command Deck replays that run. For nf-core/rnaseq the rule above still holds.

In the ANSI log the `Launching` line has no ` - ` before `revision:`
(`passD_ansi-rendered.txt`); the classic log above has one.

Nextflow ≥ 26.04 switches to an **agent logging mode** when it detects a
coding agent (`CLAUDECODE`, `AI_AGENT` env vars). Students never see that
format — capture fixtures with those variables unset.

Realistic failure/warning lines to reuse:
`Please check MultiQC report: N/M samples failed strandedness check.`;
`Pipeline completed successfully with skipped sampl(es)` (samples with
≤ 10,000 trimmed reads or < 5% mapped are dropped, listed in MultiQC
"Sample status checks").

## 7. Caching facts from the historical Checkpoint Protocol experiment

The Conduit replaced the station-by-station pipeline launches in ADR-0007.
These measurements document the behaviour of `-resume`.

- Measured: QC+trim-only run (47 tasks) → full run with `-resume` reused **25
  of 47**; read QC and trimming were cached, reference preparation re-ran
  because the full run filters the GTF (`CUSTOM_GTFFILTER`), changing inputs
  downstream.
- Changing a trimming parameter re-ran Trim Galore and everything after it
  (213 re-ran, 21 cached).
- MultiQC re-runs on every launch.
- `-resume` needs both `.nextflow/` and `work/`; it reuses the last session.

## 8. Downstream: nf-core/differentialabundance 2.0.0

```bash
nextflow run nf-core/differentialabundance -r 2.0.0 -profile rnaseq,docker \
  --input samplesheet.csv --contrasts contrasts.yaml \
  --matrix salmon.merged.gene_counts.tsv \
  --feature_length_matrix salmon.merged.gene_lengths.tsv --gtf genes.gtf
```

Profiles pick the method (`rnaseq` = DESeq2; `rnaseq_limma`; `rnaseq_dream`).
Contrasts CSV: `id,variable,reference,target[,blocking]`. DESeq2 defaults:
Wald test, parametric fit, alpha 0.1 with BH, `lfcShrink` on, blind VST;
reported thresholds fold change ≥ 2 and q ≤ 0.05.

## 8b. The same tools by hand (ADR-0007)

The game's manual stations run these commands (recorded for real by
`app/tools/manual-capture/capture_manual.py`; options checked against each
tool's `--help` in the pipeline's containers). Paths are the game's.

```bash
mkdir qc
fastqc --outdir qc raw_reads/HM27_sensitive_rep1_1.fastq.gz raw_reads/HM27_sensitive_rep1_2.fastq.gz
trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC --output_dir trimmed raw_reads/HM27_sensitive_rep1_1.fastq.gz raw_reads/HM27_sensitive_rep1_2.fastq.gz   # the pipeline's TRIMGALORE leaves --adapter out: Trim Galore detects the same adapter (F-TOOL-002)
STAR --runMode genomeGenerate --genomeDir star_index --genomeFastaFiles genome/GRCh38.primary_assembly.genome.fa \
     --sjdbGTFfile genome/gencode.v50.annotation.gtf --runThreadN 12        # required, given whole (ADR-0026 A)
STAR --genomeDir star_index --readFilesIn trimmed/HM27_sensitive_rep1_1_val_1.fq.gz trimmed/HM27_sensitive_rep1_2_val_2.fq.gz \
     --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix aligned/HM27_sensitive_rep1. \
     --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM
salmon quant --alignments aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam \
     --libType A --threads 8 --output quant/HM27_sensitive_rep1   # required: counts from STAR's BAM alone, no index, no FASTA (F-QUANT-008, F-TOOL-015, ADR-0026 H)
wget -P genome https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/gencode.v50.transcripts.fa.gz   # optional, for the index (ADR-0026 H)
gunzip genome/gencode.v50.transcripts.fa.gz                                                                         # optional
salmon index --transcripts genome/gencode.v50.transcripts.fa --index salmon_index --kmerLen 31 --threads 8   # optional step, given whole (ADR-0026 G)
salmon quant --index salmon_index --libType A --mates1 trimmed/HM27_sensitive_rep1_1_val_1.fq.gz \
     --mates2 trimmed/HM27_sensitive_rep1_2_val_2.fq.gz --skipQuant --output strandcheck   # optional step (ADR-0009, ADR-0026 G)
```

The practice reads are the first 2,000,000 read pairs of the simulated library
`HM27_sensitive_rep1` (tube 1, Kit A, ADR-0010). No index is ready-made: the trainees build
`star_index` (required) and, if they choose, `salmon_index` (ADR-0026 A and G). Differences from what the pipeline runs (stated in the
game's manuals and guides): the pipeline adds `--gzip` to Trim Galore and
asks for its quality check with `--fastqc_args '-t N'` (the game: `--fastqc`);
many extra STAR options (`--twopassMode Basic`, `--outFilterMultimapNmax 20`,
`--alignSJDBoverhangMin 1`, `--outSAMstrandField intronMotif`,
`--quantTranscriptomeSAMoutput BanSingleEnd`, `--outSAMattributes NH HI AS NM
MD`, `--runRNGseed 0`, a read-group line, `--sjdbGTFfile` at alignment);
STAR creates the output folder itself, FastQC does not (F-TOOL-007); genome
decoys in the Salmon index; the strandedness check on a 1 M-pair subsample
without `--libType`, then the explicit type (here ISR) for the counting
(the game: `--libType A`); and `--geneMap` for Salmon. The pipeline also
passes the transcript FASTA it makes itself (`-t`; `MAKE_TRANSCRIPTS_FASTA`,
names = transcript IDs); the game's command leaves it out (ADR-0026 H),
because with the pipeline's default options it changes nothing in the counts
(F-TOOL-015). GENCODE's `gencode.v50.transcripts.fa`, as downloaded, has
long names that do not match the BAM's (F-TOOL-009); the game uses it only
for the optional `salmon index`.

The real run of the game's reads (GENCODE release 50 GTF) also shows:
biotype QC is skipped with a warning, because GENCODE's GTF has `gene_type`
and not `gene_biotype` (set `featurecounts_group_type: gene_type` or
`gencode: true` to keep it); for stranded reads forward, reverse and combined
bigWigs are made.

## 9. Teaching gotchas (verified)

- `gene_tpm.tsv` never goes into DESeq2; use counts (F-DE-001).
- Transcript-level files are per isoform; gene-level files are summed via tx2gene.
- Wrong strandedness → fail row in MultiQC "Strandedness checks".
- Salmon 1.x cannot read a Salmon 2.x index (version pinning matters).
- Test-profile data (used for the captured logs): *S. cerevisiae* R64-1-1,
  chromosome I + GFP, GSE110004, 50,000 reads/file, samples `WT_REP1/2`,
  `RAP1_UNINDUCED_REP1/2`, `RAP1_IAA_30M_REP1`. These are format exemplars.
  Game files come from two real harvest runs on the simulated reads, one per
  kit (ADR-0009, ADR-0010). The browser replays captured results.
