# ADR-0021 — The keepers show the full run; the statistics by hand use the full count table; samtools shows a BAM's first alignments

- Status: **ACCEPTED** (instructor, 2026-11-26: "I want you to start implementing all these but DO
  edit Log.out and cmd_info.json to make them look like our manual run. _val_1 stays", then "The
  samstools step should be required", then "I want them to check the head of reads alignments
  instead of the header"). The decisions under "Asked by the instructor" come from the
  instructor's messages of 2026-11-26. The choices under "How" are the author's and are
  **PROPOSED** until the instructor has played them.
- Amends [ADR-0020](ADR-0020-keepers-repeat-the-command-no-practice-report.md): decision 2 (one
  depth for every tube), decision 5 (Salma's page on the pilot count table), "How" items 2–6, the
  data work (steps 3–4) and the implementation note on the keepers' FastQC reports. Its feasibility
  test and g:Profiler check stay as history.
- Amends [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md): decision 11
  and "How" item 2 (the pilot count table), item 3 ("recorded on the pilot table"), item 5.4 (the
  trainee's "pilot lists") and item 13 ("pilot and full numbers differ only because of the data").
- **Amended 2026-12-01** by [ADR-0028](ADR-0028-launch-nf-core-rnaseq-right-after-salmon.md)
  (instructor's decision): the statistics by hand still use the full run's count table (decision
  2), but Salma no longer hands it over. The trainee launches nf-core/rnaseq right after Salmon Run
  and receives the table, without tube 6, in the MultiQC Room.
- Number: ADR-0018 was reserved for the single route; it is now [ADR-0018](ADR-0018-one-route.md).

## Context

ADR-0020 had the keepers repeat the trainee's four per-sample commands on the other seven tubes, at
the trainee's depth (the first 2,000,000 read pairs), and ADR-0019 merged those runs into a *pilot
count table* for the statistics by hand. Both were recorded on 2026-11-26 (`manual_runs.json`,
2,000,000 read pairs, 14 keeper libraries).

The instructor then asked what the statistics by hand were computing ("aren't we supposed to use
the count matrix of the full run?"), why the full table could only come after the launch, and
proposed: "We could just simplify it pretending that the output is the same, we dont need to be so
strict about a bit identical result here... we would just use the pipelines output as they where
the tools outputs." Asked which visible outputs would then differ from what the typed commands
produce, the author listed them (below, "What still differs"). The instructor asked to edit the
files that show the pipeline's command instead of the typed one, kept Trim Galore's `_val_1` names,
and asked for a samtools step: first on the BAM header, then, the same day, on the first read
alignments instead ("check the head of reads alignments instead of the header").

## Decision

### Asked by the instructor (2026-11-26)

1. **The keepers show full-depth outputs.** The trainee's own run stays a test on a slice: the
   first 2,000,000 read pairs of tube 1 (HM27_sensitive_rep1, Kit A). Then each keeper runs the
   same command on the full files in `fastq/`, for every tube. What the keepers' runs show are the
   per-sample outputs of the full nf-core/rnaseq run (`run_v4b`, the run behind the scenario packs).
2. **The statistics by hand use the full count table.** No pilot count table: no pilot builder,
   no pilot numbers.
3. **Where a full-run file would show the pipeline's command instead of the typed one, it is
   edited to match the typed command**: STAR's `Log.out` and Salmon's `cmd_info.json` (instructor's
   words), and in the same spirit Salmon's log line "library type" and the file names inside the
   reports.
4. **`_val_1` stays.** Trim Galore's real names are kept, with one sentence: *val* = validated,
   both reads of the pair are still long enough after trimming (in the station's message after the
   trainee's trimming run, and in the Trim Galore manual; it was first planned for Cutter's line,
   which became too long).
5. **A required samtools step** at the Alignment Starfield: the trainee looks at the first read
   alignments of their BAM (`samtools view … | head`), not at its header, then answers one
   question from Nav. Real output of samtools 1.24, the version nf-core/rnaseq 3.27.0 uses
   (`pipeline-output/kit*/software_versions.yml`).

### How (author's choices, to approve)

1. **All eight tubes, tube 1 included.** The keepers' runs cover tube 1 too: the trainee's
   2,000,000 pairs were a test, and the full file of tube 1 still has to be processed. Fifteen
   libraries are recorded: tube 1 (Kit A, every split) and tubes 2–8 with both kits.
2. **A separate folder, `full/`.** The keepers write to `full/qc`, `full/trimmed`, `full/aligned`
   and `full/quant`. Their tube-1 files would otherwise replace the trainee's own files of the same
   names, which later questions read.
3. **The keeper's command** is the trainee's command with three changes, all shown in the
   playback: the sample name, the input folder (`raw_reads/` → `fastq/`, the full files), and the
   output folders (under `full/`). Code: `keeperCommand` in `shared/src/terminal/keepers.ts`.
4. **How each keeper record is assembled** (`capture_manual.py`, from the full run's published
   results and the 2,000,000-pair recordings of the same command; nothing is run again):

   | Part | Source | Edit |
   |---|---|---|
   | Screen lines that do not depend on depth (FastQC's progress, Trim Galore's banner and poly-G scan, STAR's command and version lines, Salmon's warnings) | the 2,000,000-pair recording of the keeper's command on that library | paths: `raw_reads/` → `fastq/`, output folders under `full/` |
   | Counts on the screen (Trim Galore's summary, Salmon's fragments and equivalence classes) | the full run's trimming reports and Salmon logs | none |
   | STAR's screen times | the full run's `Log.final.out` ("Started job on", "Started mapping on", "Finished on") and `Log.out` ("finished mapping") | STAR mapped twice in the pipeline (two-pass mode); the typed command maps once, so the screen shows the job's start, then the final mapping pass, the one `Log.final.out` reports |
   | Salmon's screen times and phase timings | the 2,000,000-pair recording's offsets, spread over the full run's real start and end | scaled (no full-depth screen log was kept for Kit A) |
   | Trim Galore reports (`.txt`) | the full run's | input names (`_trimmed_1` → `_1`) |
   | Trim Galore JSON reports | the 2,000,000-pair JSON | numbers replaced by the full run's report's; only the file's start is shipped (as for every long keeper file: `KEEPER_TEXT_LIMIT`, `KEEPER_HEAD_BYTES` in `capture_manual.py`), so `total_bp_written`, which the `.txt` report cannot give, is not shown |
   | FastQC reports (raw and trimmed; names, sizes, verdicts) | the full run's | names only |
   | STAR `Log.final.out`, `SJ.out.tab` (first lines) | the full run's | none |
   | STAR `Log.progress.out` | the full run's | its final pass only (as one pass) |
   | STAR `Log.out` (first lines) | the 2,000,000-pair recording (it holds the typed command) | paths |
   | Salmon `quant.sf`, `ambig_info.tsv`, `meta_info.json`, `flenDist.txt`, `lib_format_counts.json`, bias files | the full run's | none |
   | Salmon `cmd_info.json` | the 2,000,000-pair recording (the typed command) | paths |
   | Salmon `logs/salmon_quant.log` | the full run's | "library type: ISR" → "A" (what the typed `--libType A` prints) |
   | Trimmed reads, `Aligned.out.bam`, `Aligned.toTranscriptome.out.bam` | not kept by the full run | size estimated: the 2,000,000-pair file's size × the full file's read pairs ÷ 2,000,000; a note says so |

5. **What still differs** from what the typed commands would give on the full files (the full run
   used the pipeline's options): STAR mapped in two passes (the second adds the junctions found in
   the first; the trainee's index already holds the annotated ones), with
   `--alignSJDBoverhangMin 1`, kept reads with up to 20 loci and wrote more tags, so its percentages differ by up to 0.7 points from a one-pass run
   (on tube 1: uniquely mapped 81.9% against 82.6% at 2,000,000 pairs; "too many loci" 0.02%
   against 0.13%). Salmon used transcript sequences whose names match the BAM, so its error and
   bias models contributed; the typed command's sequences (GENCODE's long names) do not match
   and Salmon warns that they contribute nothing. FastQC's duplication verdict depends on depth
   (WARN on the full files, PASS on the slice): that is a real effect of depth, not an edit. These
   are listed in the facts ledger (F-SIM-013) and on Dr. Vega's page on what is invented.
6. **samtools.** A required task on the Alignment Starfield console (a console task with a
   pattern, like the GTF task: the station is complete only when it is done):
   `samtools view aligned/HM27_sensitive_rep1.Aligned.out.bam | head`. It can only succeed after
   `star.align`, since the BAM does not exist before. The first 60 records of each of the trainee's
   two BAM files are recorded (samtools 1.24, the pipeline's container
   `community.wave.seqera.io/library/htslib_samtools:1.24--d697cfb9dce007cd`), with each file's
   real number of records (4,243,530 and 76,634,092). `head` shows the first ten. They happen to show
   the three cases the station teaches: a pair that fits two places (`NH:i:2`, MAPQ 3, two lines per
   read), pairs that fit one place (`NH:i:1`, MAPQ 255), and a spliced pair (`76M137N23M`).
   **Nav's question** is about that spliced read: what the `137N` in its CIGAR is. It replaces the
   station's earlier hypothetical question on a read that spans two exons, so the station does not
   ask about splicing twice; its numbers (890,621 splices, 109,987 junctions) move to the new
   question's feedback. The game still plays back `samtools view -H` (header, with samtools' own
   `@PG` line holding the command as typed; the transcriptome BAM's 644,293 header lines are
   loaded at their start and end, the count is real), `-h`, `-c` and `--no-PG`, for whoever
   explores; none of them is required. The keepers' BAM headers come from their 2,000,000-pair
   BAMs (a header does not depend on how many reads follow it), with the paths edited as above;
   the keepers' records are not kept, and `samtools view` on them says so. `man samtools` opens a
   manual page for `view`.
7. **STAR's recording is made again with `--genomeDir index/star`**, the folder the station
   teaches, so the BAM header's `@PG` line and `Log.out` show the command the trainee typed (the
   recording used `star_index`, the folder of the optional index build). *Replaced 2026-12-01
   by [ADR-0026](ADR-0026-trainees-build-stars-index-salmon-what-before-how.md) C: the trainees
   now build `star_index` themselves, and STAR is recorded with `--genomeDir star_index`.*
8. **`open` on a keeper's FastQC report** (`full/qc/…_fastqc.html`) opens the full run's report of
   that library, the one the QC Observatory shows (`results/fastqc/raw/`; the pipeline's file name
   has `_raw` in it). The trimmed reads' reports of the keepers are not shipped; `open` says so.
9. **The pilot tooling is retired.** `app/tools/manual-capture/pilot_tables.sh` is deleted.
   `app/tools/dataset-sim/pilot_depths.sh` stays as the record of ADR-0020's feasibility test.
   `build_scenarios.R` keeps its `TTT_PIPELINE_OUTPUT` switch (used by that test), dev only.
10. **`manual_runs.json`:** `keepers` (step → library → run) now holds fifteen libraries, tube 1's
    included, and `keeper_inputs` is gone (the keepers read `fastq/`). A new `samtools` block holds
    the headers and first records.
11. **Merge condition** (replaces ADR-0020, How 6): dev is not merged into main before the
    full-run keeper records and the samtools recordings exist.

## Consequences

- ✅ One count table everywhere: the statistics by hand, the Command Deck's results and the
  scenario packs all start from `salmon.merged.gene_counts.tsv` of the full run. The trainee's
  numbers by hand and the pipeline's differ only by what the two lines do differently, not by data.
- ✅ The keepers' outputs show what full files look like: tube 6 stands out again (about half the
  reads, more duplicates), and the trainee sees the size of a full run next to their slice.
- ✅ The trainee reads real alignments: where each read lies (chromosome, position), how (the
  CIGAR, with an intron jumped), and how many places it fits (`NH`), the numbers behind STAR's
  summary.
- ⚠️ The keepers' files are the pipeline's outputs presented as the typed command's, with the
  edits listed above. This is a documented simplification (facts ledger F-SIM-013), not a
  recording of the typed command at full depth. A student who compares tube 1's practice
  `Log.final.out` with the keeper's sees both the depth and the option differences.
- ⚠️ The Alignment Starfield gets one more required task (about 2 minutes; the question replaces
  one, so the number of questions does not change). Alignment lines are wide (238–374
  characters): each wraps over several terminal lines.
- ⚠️ ADR-0020's 2,000,000-pair keeper recordings stay in the capture's work folder: they now give
  the screen lines, `Log.out`, `cmd_info.json` and BAM headers, not the numbers.

### Verification

- Unit tests: the keeper command (`fastq/`, `full/`), all eight tubes, the samtools playback
  (`| head` gives the first ten records, the `@PG` line of `-H` holds the typed command, pipes,
  errors), the task's pattern, the station complete only after it.
- Content test: the keeper outputs' numbers equal the full run's reports in `manual_runs.json`;
  Nav's question quotes the CIGAR that the recorded line 7 holds.
- End-to-end: the Alignment Starfield with the samtools task; screenshots of the four consoles
  after the keepers' playback and of the first alignments.
