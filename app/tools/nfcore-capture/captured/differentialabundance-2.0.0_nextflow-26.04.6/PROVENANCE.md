# Provenance — captured nf-core/differentialabundance 2.0.0 run

- Captured: 2026-11-27 (launch 11:01:53, 2 min 55 s, 13 tasks, exit 0) on the
  instructor's workstation (Ubuntu, Docker 29.1.3) by a coding agent, with
  `app/tools/nfcore-capture/capture_de.sh <scratch_dir>` (ADR-0024, decision 5).
  This replaces the first recording (2026-11-26), which used the pipeline's
  default filter (1 read in 1 sample): since the single route (ADR-0018) the
  params file gives the pipeline the Sieve's rule, `filtering_min_abundance: 10`
  and `filtering_min_samples: 3` (`00_filter.R`, F-DA-003).
  Scratch path replaced by `/home/trainee/helix-station`, home directory by
  `/home/trainee`, user name by `trainee`.
- Pipeline: nf-core/differentialabundance 2.0.0 (commit 30ed7741fc), Nextflow
  26.04.6, `-profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml`,
  `-ansi-log true` in a 200 × 60 pseudo-terminal (`script`), with Nextflow's
  agent-detection variables (`CLAUDECODE`, `AI_AGENT`, `NXF_AGENT_MODE`) unset:
  the format students see. Containers were pulled before the run, so the
  timings are the tools' own (`containers.txt`: the 9 images of the 12 modules
  this profile runs).
- Inputs (`inputs/`): the files the game's workstation holds when the trainee
  launches, for the class's tube split (mask 170, `CLASS_SPLIT_MASK`):
  `samples.csv` (seven tubes; tube 6 failed QC), and `contrasts.csv` and
  `de_params.yaml` as completed at the station for `~ line + batch + condition`.
  A content test checks that they equal what the game writes
  (`packages/content/test/content.test.ts`). The count and length tables are
  the nf-core/rnaseq run of both kits (run_v4b, GENCODE release 50): for each
  tube, the column of its kit's library.
- **One difference from the game, not shown to students** (instructor,
  2026-11-26): the gene IDs of the two tables and of the GTF lost their version
  (ENSG00000146648.23 → ENSG00000146648). g:Profiler's gene sets use bare
  Ensembl IDs and 2.0.0 has no option to strip the version; a first run with
  GENCODE's IDs matched 0 of the 319 filtered genes and wrote an empty
  enrichment table. Counts are unchanged. Follow-up: GitHub issue #4.
- Software (`software_versions.yml`): DESeq2 1.34.0 on R 4.1.3, gprofiler2
  0.2.2 with g:Profiler data `e114_eg62_p19_9dc92ac8` (Ensembl 114), shinyngs
  2.4.0, csvtk 0.37.0, atlas-gene-annotation-manipulation 1.1.1.
- Files: `run_ansi.typescript` + `run_ansi.timing` (raw stream, scriptreplay
  format), `run_ansi-rendered.txt` (final frame via `render_ansi.py`),
  `trace.txt`, `results_files.tsv` (every result file with its size),
  `heads/` (first 6 lines, at most 400 characters each, of every `.tsv`,
  `.csv` and `.txt` result; `/` in paths written `~`).
- The game's replay data (`packages/content/data/manual/de_run.json`) is
  generated from this folder by `build_de_run.py`; `capture_de.sh` runs it.
  It holds the log's outputs and closing lines and the result files' names and
  sizes, not their contents: the game presents the pipeline's results as the
  trainee's by-hand ones (instructor, 2026-11-26). Five files show the by-hand
  results instead (the client fills them from the scenario pack; ADR-0024,
  "Recording"): the DESeq2 table `…deseq2.results.tsv` (the first rows of
  `de/deseq2_results.csv` in the header and columns of `heads/`, without
  `stat`), the filtered table, the size factors and the normalised counts (made
  by the scenario builder from the same by-hand fit), and the volcano plot. The
  measured differences are in GitHub issue #5: at padj < 0.05 this recording
  finds 2,286 genes (13,851 tested) against 2,459 by hand (13,867 tested: the
  Sieve's genes, since 2026-11-27; before, 2,436 of 14,171); the first
  recording, with the pipeline's default filter, found 2,201.
  Regenerate both with `capture_de.sh`; do not hand-edit (this file is the only
  hand-written one, and the script keeps it).
