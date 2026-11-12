# Provenance — captured nf-core/rnaseq 3.27.0 runs

- Captured: 2026-11-08 on the instructor's workstation (Ubuntu 24.04, Docker
  29.1.3) by a research agent; copied here with the scratch path replaced by
  `/home/trainee/helix-station`.
- Pipeline: nf-core/rnaseq 3.27.0 (commit a1fcddd), Nextflow 26.04.6,
  nf-schema 2.7.2, `-profile test,docker` (public nf-core test data:
  *S. cerevisiae*, GSE110004).
- Passes: A = QC + trimming only via `params_passA.yaml`; B = full run with
  `-resume`; C = B + `--extra_trimgalore_args '--quality 30'` with `-resume`;
  D = C re-run with `-ansi-log true` (rendered).
- Classic logs (`*_classic.log`) were recorded with Nextflow's
  agent-detection variables unset, i.e. in the format students will see.
  An independent end-to-end run of `capture.sh` (2026-11-08, 22:00) reproduced
  them exactly: A 47 submitted; B 25 cached / 209 submitted; C 21 cached / 213 submitted.
- `passD_ansi.typescript` (raw ANSI stream, replayable in xterm.js) and
  `passD_ansi-rendered.txt` (final frame via `render_ansi.py`) come from that
  verification run, with agent-detection variables unset. Note: Nextflow's
  "Completed at / Duration / CPU hours / Succeeded / Cached" footer appeared
  only in an earlier capture made *with* agent variables set; whether a plain
  interactive terminal prints it is [UNVERIFIED].
- `cache_map_pass{B,C}.tsv`: per-process COMPLETED vs CACHED counts from the trace.
- `trimgalore_WT_REP1_q20_vs_q30.txt`: Cutadapt command lines (read-1 reports)
  and short-pair removal (read-2 reports): 434 pairs (0.43%) at `-q 20` vs
  5,730 (5.73%) at `-q 30`.
- `format-exemplars/`: a small set of real output files from the
  verification run (STAR `Log.final.out`, Salmon `quant.sf`, merged
  count/TPM matrices, DESeq2-QC PCA and distances, Trim Galore reports,
  FastQC `fastqc_data.txt`, MultiQC general stats, `pipeline_info` trace,
  params and versions), paths sanitised. Yeast test data: use for **formats
  only** until the airway harvest run exists (ADR-0004).
- Regenerate with `app/tools/nfcore-capture/capture.sh <scratch_dir>`;
  do not hand-edit these files (the path guard hook blocks edits).
