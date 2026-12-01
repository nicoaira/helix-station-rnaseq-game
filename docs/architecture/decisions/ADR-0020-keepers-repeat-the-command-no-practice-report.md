# ADR-0020 — The keepers repeat the trainee's command on every tube; no practice MultiQC report

- Status: **ACCEPTED** (instructor, 2026-11-26: "Ok, yes, implement all these changes"). The
  decisions under "Asked by the instructor" come from the instructor's messages of 2026-11-26. The
  choices under "How" are the author's and are **PROPOSED** until the instructor has played them.
- **Amended 2026-11-26** by [ADR-0021](ADR-0021-keepers-show-the-full-run-samtools-view.md)
  (instructor's decision): the keepers run the command on the full files of all eight tubes, tube 1
  included, into `full/`, and show the full run's outputs edited to the typed command; Salma's
  table is the full run's count table (decisions 2 and 5; "How", items 2–6; the data work, steps
  3–4). The feasibility test and the g:Profiler check stay as history.
- **Amended 2026-12-01** by [ADR-0028](ADR-0028-launch-nf-core-rnaseq-right-after-salmon.md)
  (instructor's decision): finishing Salmon Run opens the passage and the Launch Bay hatch, not the
  way down (decision 4), and Salma hands over no count table (decision 5): the trainee launches
  nf-core/rnaseq next and meets the count table in the MultiQC Room.
- Amends [ADR-0007](ADR-0007-manual-first-pipeline.md) (decision 1: one practice sample;
  consequence "Manual runs use one practice sample for everyone"),
  [ADR-0016](ADR-0016-command-deck-and-multiqc.md) (decision 2 and the consequences: the practice
  report and what opens the passage) and
  [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md) ("How", items 1 and 2:
  the practice report opens the Observatory and Dr. Vega hands over the pilot count table;
  "Amendment (2026-11-26)", item 3).
- Number: ADR-0018 was reserved for the single route; it is now [ADR-0018](ADR-0018-one-route.md).

## Context

Since ADR-0007 the trainee runs each tool by hand once, on the practice reads of tube 1 (the first
200,000 read pairs of HM27_sensitive_rep1, Kit A). MultiQC then gathered those runs into a
*practice report* in the MultiQC Room (ADR-0016). ADR-0019 added a **pilot count table** (the first
*N* read pairs of the seven tubes without a flag) for the statistics by hand, and only *said* that
the station made it "by running the trainee's own commands on a slice of each tube".

The instructor asked (2026-11-26) what processing the eight tubes would cost instead of 200,000
reads of one, then proposed: "you do it with 1 sample to actually teach the character in that room
how to do it and then they will 'run' each for the 8 samples", and then: "we wouldn't have a
'practice report', we can just show the full MultiQC".

The world bible's Hand-Run Rule (§3) already says each keeper "knows *what* their run must achieve
but only ever pressed a button; the trainee helps them find the tool's options". This record adds
the second half: once the command works on tube 1, the keeper runs it on the other tubes.

## Decision

### Asked by the instructor (2026-11-26)

1. **The keepers repeat the trainee's command.** The trainee runs each by-hand tool once, on
   tube 1. The station's keeper then runs **the same command, with only the sample name changed**,
   on the other seven tubes: Phred (FastQC), Cutter (Trim Galore), Nav (STAR) and Salma (Salmon).
   The terminal plays the keeper's runs back from real recordings, quickly, and they can be
   skipped.
2. **One depth for every tube.** All eight tubes, tube 1 included, use the same depth: the first
   *N* read pairs, with *N* set by the feasibility test (ADR-0019, data work step 1). Until then the
   trainee's tube-1 files stay the first 200,000 read pairs. If the test sets another *N*, the
   trainee's recordings are made again at *N*.
3. **No practice report.** The practice MultiQC report, its checkpoint `manual_qc` and its screen
   wall `practice_wall` are removed. The only MultiQC report in the game is the full run's, read in
   the MultiQC Room after the first launch (ADR-0019, "Amendment (2026-11-26)").
4. **Salmon Run leads down to the Observatory Deck.** Finishing Salmon Run (`quant`) opens the way
   down to the Observatory Deck (the door in the MultiQC Room's floor) and the passage between
   FASTQ Intake and the MultiQC Room. The MultiQC Room's screens stay dark until the first launch.
5. **Two pages move.**
   - **"The pilot count table"** moves to Salma, at the end of Salmon Run, rewritten: the trainee
     has just watched the keepers; tube 6 stays aside; the seven other tubes make the pilot table;
     one sentence says how the separate Salmon results become one gene table (tximport, as the
     pipeline does); take it downstairs.
   - **"Trimming changes read length"** moves to the Trimming Mill, after the trainee has opened
     the FastQC report of the trimmed reads.

### How (author's choices, to approve)

1. **What the keepers repeat:** the per-sample steps only: `fastqc.run`, `trimgalore.run`,
   `star.align` and `salmon.quant`. They do not repeat the downloads, the unpacking, the index
   builds (made once for everyone, world bible §9) or the strand check (an optional step of the
   detailed route; since ADR-0018, an optional step beside the one route).
2. **Which libraries:** for each tube, the library of the team's tube split (Kit A or Kit B,
   ADR-0014). The class split needs seven keeper libraries. The instructor's preview of other
   splits needs both kits of tubes 2–8, and recording them at pilot depth takes minutes, so all
   fourteen are recorded. Tube 1 is always in Kit A (every valid split) and is the trainee's own
   run, so with it the game holds all the libraries it can need at pilot depth.
3. **Recording** (`app/tools/manual-capture/capture_manual.py`): a keeper pass runs, for every
   library, the four recorded commands of tube 1 with only the sample name changed, on that
   library's first *N* read pairs, in the same containers. The output, the timing and the output
   files (names and sizes; small text files in full) go into `manual_runs.json` under `keepers`
   (per step, then per library), and each library's input files under `keeper_inputs`. The tool
   no longer builds the practice MultiQC report.
4. **The pilot count table** is made from the keepers' and the trainee's own `quant.sf` files, not
   from a separate nf-core/rnaseq run as ADR-0019 preferred: the trainee then holds a table made by
   the runs they watched. For each tube split, the scenario builder merges the seven libraries with
   tximport the way nf-core/rnaseq 3.27.0 does (`QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT:CUSTOM_TX2GENE`,
   then `TXIMETA_TXIMPORT`; template `modules/nf-core/tximeta/tximport/templates/tximport.r`) and
   writes the gene counts in the format of `salmon.merged.gene_counts.tsv`. The table is generated
   and read-only, and labelled as a subsample. Its numbers differ from the full run's for two
   reasons: the depth, and the simpler commands taught by hand (for example Trim Galore with
   `--adapter`, fewer STAR options). Both are said where the two are compared (Launch Bay,
   ADR-0019).
5. **Playback:** right after the trainee's own run has played back, the terminal prints the
   keeper's line (content: `terminal.yaml`), then each other tube's recorded command and output,
   tubes 2 to 8 in order. Any key skips ahead; with reduced motion everything is printed at once.
   The keeper's output files are written to the workstation, so `ls qc` lists every tube.
6. **Until the recordings exist** (dev only): after the trainee's run the station says that the
   keeper's runs are not recorded in this build, as it already does for any missing recording.
   **dev is not merged into main before the keeper recordings and the pilot table exist.**
7. **Dialogue:** Phred, the first keeper, gets a page after the FastQC console: test a command on
   one sample and check what it made, then run the identical command on every sample; that is what
   the Flow Engine will do for every step. Cutter, Nav and Salma say it in their terminal line.
8. **Saves and previews:** old saves lose `manual_qc` when they load. The title screen's jump list
   no longer offers it.

## Consequences

- ✅ The trainee still types each command once: no extra class time and no `for` loop. They see
  why pipelines exist: the same command, repeated for every sample (F-NF-006). That is a new
  metaphor, with a row in the world bible's ledger (§6).
- ✅ The pilot count table comes from runs the trainee watched, not from a page that tells them.
- ✅ MultiQC is taught once, on the full run, where tube 6 stands out on every measure (half the
  reads, duplicates, adapter, 3′ bias).
- ⚠️ Students meet MultiQC only after the first launch, which comes after the Observatory Deck. A
  session that stops earlier does not see it; the Director decides how far a class goes
  (ADR-0017).
- ⚠️ LO8 ("interpret FastQC/MultiQC modules") keeps its FastQC part at the QC Observatory and the
  Trimming Mill; its MultiQC part moves to the full-run report in the MultiQC Room (course map).
- ⚠️ At equal depth tube 6 stands out less in the keepers' outputs: its low read count disappears,
  and duplication levels depend on depth. The QC Observatory still shows the sixteen full-depth
  FastQC reports, which flag it.
- ⚠️ More to record and to ship: fourteen libraries × four commands at pilot depth, and a larger
  `manual_runs.json` (binary outputs keep only their names and sizes).
- The workstation's README (`station.ts`) gives the depth and says that the keepers add the same
  slice of the other tubes to `raw_reads/` (2026-11-26).

### Data work (after `run_v4b`, together with ADR-0019's)

1. Feasibility test (ADR-0019) → *N*.
2. If *N* ≠ 200,000: record the trainee's tube-1 commands again at *N*.
3. Keeper pass for the fourteen libraries at *N* (`LIBRARIES_DIR` in the capture's `local.env`).
4. Pilot tables per tube split (tximport, as above, with the default `countsFromAbundance = "no"`,
   the pipeline's `gene_counts.tsv`: F-QUANT-007); then the four hand R scripts recorded on them.
   The counts have decimals (F-QUANT-004); `01_deseq2.R` expects whole numbers in
   `de/gene_counts.tsv`, so the builder rounds them, as the pipeline's DESeq2 QC does, and keeps
   the unrounded table beside it. `build_scenarios.R` has no tximport step yet.
5. Science review of the new numbers; update F-TRIM-009, F-TOOL-006 and the guides' "practice run"
   numbers if *N* changed.

### Implementation notes (2026-11-26, author's choices)

- **Capture:** the keeper pass is written in `capture_manual.py` but not run yet. The depth is the
  practice file's own number of read pairs, so the keepers follow tube 1: to change *N*, cut
  FASTQ1/FASTQ2 again. The keepers' files keep less text (in full up to 2,000 bytes, otherwise a
  1,200-byte head) and their read files show 8 reads, to keep `manual_runs.json` small. The
  practice MultiQC report (`public/data/multiqc/practice.html`) is deleted.
- **Playback pace:** about 1.2 s per tube (`KEEPER_REPLAY_MS`), so about 8 s for seven tubes; any
  key skips.
- **The keepers' FastQC reports:** they have the same names as the pipeline's whole-file reports
  in `results/fastqc/raw/`, so `open` on one of them says it is a keeper's report instead of
  showing the wrong file (ui `keeper_report`). A viewer for them would need their HTML files and
  summaries: future work, readable from the capture's work folder without running anything again.
- **Previews and old saves:** a jump to a later station writes the keepers' files too, also when
  the trainee's own run is already on the workstation (a save from before this ADR).
- **To check once recorded:** after the FastQC console, `raw_reads/` holds every tube's reads, so a
  wildcard such as `raw_reads/*.fastq.gz` at the Trimming Mill matches sixteen files and the
  command is refused. Decide then whether that message needs its own hint.

### Feasibility test (2026-11-26): *N* = 2,000,000 read pairs

Data work step 1 (ADR-0019, data work step 1), on `run_v4b`'s reads. Script:
`app/tools/dataset-sim/pilot_depths.sh` (the keepers' Trim Galore, STAR and Salmon commands on the
first 4 million read pairs of all sixteen libraries; Salmon on the alignments of the first *D* pairs;
one gene table per kit merged with tximport as nf-core/rnaseq 3.27.0 does). Then
`build_scenarios.R` on each depth: its truth fit and gate, and the students' four designs on all
35 tube splits. Salmon counted about 88.6% of the read pairs at every depth.

| Read pairs | Genes kept | Truth fit (`~ line + condition`) | Class split (mask 170), four designs | 35 splits, all seven genes past the cut-offs (per design) | 35 splits, EGFR up and pigmentation down on top |
|---|---|---|---|---|---|
| 200,000 | 5,359 | gate fails: EREG and HBEGF filtered out | not built | – | – |
| 500,000 | 8,111 | 396 significant, gate passes | EREG misses the cut-offs in every design; top up term "wound healing" or "chemotaxis"; the printed down table is empty (no term with 10 or more genes) | 21, 13, 15/34, 4/33 | 5, 1, 3, 2 |
| 1,000,000 | 9,614 | 731 | all seven, GO terms up and down, EGFR and pigmentation on top, in every design | 32, 35, 31/34, 31/33 | 28, 27, 25, 18 |
| 2,000,000 | 10,686 | 1,124 | the same | 35, 35, 32/34, 33/33 | 32, 31, 30, 32 |
| 4,000,000 | 11,636 | 1,635 | the same | 35, 35, 32/34, 33/33 | 31, 30, 34, 33 |
| full run (all reads) | 14,171 | 2,693 | the same | 35, 35, 31/34, 33/33 | 30, 30, 34, 33 |

Designs in order: `~ condition`, `~ line + condition`, `~ batch + condition`,
`~ line + batch + condition` (a design that cannot be fitted on a split is left out: 34 and 33
splits). "/34" and "/33" give how many splits could be fitted.

**Choice: 2,000,000**, the smallest depth at which the pilot is as robust as the full run.
- 1,000,000 passes on the class split, but close to the cut-off: HBEGF padj 0.02 (`~ condition`),
  EREG padj 0.008 (`~ line + condition`). At 2,000,000 the weakest of the seven is HBEGF at 0.004
  to 0.009, and EREG is below 1e-6.
- At 1,000,000 fewer splits find all seven genes than with the full run (32 of 35 with
  `~ condition`), and the instructor's preview shows other splits (How, item 2).
- The extra cost is small: the recordings take longer (machine time) and the files the trainee
  lists are bigger; the binary outputs are not shipped (Implementation notes).

**g:Profiler (checked 2026-11-26).** The GO terms in the table come from the scenario builder's
`clusterProfiler::enrichGO` (biological process; background = the filtered genes; BH correction),
not from g:Profiler, which the hand script will use (ADR-0019, decision 5 and How 14). So the class
split was also run the way the hand scripts will run it (ADR-0019, How 11–14): the Sieve (at least
10 counts in at least 3 samples), DESeq2, `lfcShrink(type = "ashr")`, `padj ≤ 0.05` and
|log2FC| ≥ 1, then two g:Profiler queries (GO:BP, up and down lists, the Sieve's genes as
`custom_bg`, `fdr` correction) through g:Profiler's web API (gprofiler2 is not installed on the
build machine; the API is what it calls). Scratch scripts, not in the repository.

| Class split (mask 170) | Genes after the Sieve | Up / down genes, four designs | Top up term | Top down term |
|---|---|---|---|---|
| 2,000,000 read pairs | 10,405 | 72/68, 75/69, 82/77, 105/92 | ERBB signaling pathway (530–720 terms) | developmental pigmentation (30–50 terms) |
| full run | 13,867 | 83/93, 104/112, 104/120, 163/176 | ERBB or EGFR signaling pathway (370–560 terms) | developmental pigmentation (26–53 terms) |

All seven genes are in the lists in every design at both depths. *N* = 2,000,000 stands.

**Follow-up:** tube 1 is recorded again at 2,000,000 read pairs (data work step 2), in the same
capture as the keeper pass (step 3). The practice files are the first 2,000,000 pairs of
HM27_sensitive_rep1 (Kit A); their first 200,000 pairs are identical to the previous practice files.
Every FastQC verdict of the practice files is the same as at 200,000 (Sequence Duplication Levels
still passes, 87% of reads unique). The practice-run numbers in the guides, scenes, questions and
facts ledger (F-TRIM-007 to -009, F-TOOL-006) are those of the new recording, and a content test
checks them against `manual_runs.json`.

### Verification

- Unit tests: `quant` opens the Observatory door and the passage; no checkpoint between `quant`
  and `filter`; the keeper runs are chosen from the team's tube split; previews ("jump to a
  station") write the keepers' files.
- End-to-end: after Salmon Run the way down is open; the keeper's line follows each by-hand run.
- Screenshots of the four consoles after the keeper playback, once recorded.
