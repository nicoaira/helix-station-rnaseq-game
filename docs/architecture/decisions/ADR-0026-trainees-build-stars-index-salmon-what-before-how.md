# ADR-0026 — Trainees build STAR's index; Salmon's guide shows the what, the how goes deeper

Status: **ACCEPTED** (instructor's notes part 4, 2026-12-01), except **E**, which is
**PROPOSED** (the notes say "maybe") and waits for the instructor's confirmation.
**G** (instructor's decision, 2026-12-02) is **ACCEPTED** and amends the Salmon part of A.
**H** (instructor's decision, 2026-12-02) is **ACCEPTED** and amends F and G 1.

The instructor's notes part 4 (`RNAseq notes part 4.pdf`, 2026-12-01, and the messages of
the same day) change how the STAR and Salmon stations teach indexes and quantification. This
ADR records the changes that touch accepted decisions. It amends
[ADR-0007](ADR-0007-manual-first-pipeline.md) C and
[ADR-0021](ADR-0021-keepers-show-the-full-run-samtools-view.md) How 7; nothing else in those
ADRs changes.

## Decisions

**A. The trainees build STAR's index (amends ADR-0007 C for STAR).** The STAR console gives
the trainee the command (`STAR --runMode genomeGenerate --genomeDir star_index …`, shown in a
monospace block) and the step is required. The build is played back from the recorded build
(F-IDX-005), like every other tool. The trainee then aligns with `--genomeDir star_index`.
The workstation's README no longer lists `index/star`. Salmon's index stays ready-made
(`index/salmon`); building one by hand (`salmon_index/`) stays optional.
*Changed the same day (instructor, 2026-12-01, recorded in code comments only): `index/salmon` was
removed and building `salmon_index/` became a required step. Changed again by G (2026-12-02):
building it is optional, and there is still no ready-made `index/salmon`.*

**B. The reference and the index are explained in STAR's main guide.** The "going deeper"
guides `guide_refs` and `guide_star_index` are gone; their scenes and slides are pages of
`guide_star`. This reverses, for STAR, ADR-0007 C's move of the index animations to separate
guides. The book-index comparison is removed (a book's index lists chosen words; STAR's lists
every position, sorted: F-IDX-001, F-IDX-002).

**C. STAR's recording is made with `--genomeDir star_index` (replaces ADR-0021 How 7).** The
folder the station now teaches is the one the trainee builds, so `Log.out` and the BAM's `@PG`
line show it. `capture_manual.py` no longer renames `star_index` to `index/star`. The
recordings of 2026-12-01 replace the earlier ones.

**D. Salmon: the main guide shows what Salmon does, not how.** Scene `salmon_isoforms`: one
gene's fragments, which transcripts each one fits, Salmon's estimate per transcript, then the
gene's sum. How the shares are decided (EM, effective length) moves to a new going-deeper
guide, `guide_salmon_em`. `guide_salmon_index` opens with when Salmon needs an index at all.
Salma's question on NumReads versus TPM is replaced by one on a fragment that fits all three
transcripts.

**E. TPM is explained at the Oracle of Dispersion (PROPOSED).** The notes ask to remove TPM
from the Salmon room and suggest, with a "maybe", the DESeq2 normalisation. The `length`
scene is now the first page of the Oracle's sequence, right before the question on counts
versus TPM. If the instructor prefers another place, only that sequence changes.

**F. The Salmon console hides `WARN salmon_align` lines (amends ADR-0007's real playback).**
The console leaves out the lines matching `^\S+\s+WARN salmon_align\b` from the trainee's run
and the keepers' runs (`hide` in `TOOL_STEPS`, applied by `shownOutput`). The recording in
`manual_runs.json` keeps them; on the practice BAM what they report leaves the counts unchanged
(F-TOOL-010); and `guide_salmon_em` explains the two conditions they report (F-TOOL-008,
F-TOOL-009) and says that the console leaves them out. (Since H the run has no `--targets`, so
the F-TOOL-009 warning is gone; `guide_salmon_em` explains what the pipeline's `-t` is for
instead, F-TOOL-015.) A content test pins that the recording
keeps them and that neither console shows them.
This is the only place where the console shows less than the recording.

**G. Salmon Run: counting is the route; Salmon's index and the library-type check go deeper
(instructor, 2026-12-02; amends A for Salmon and D).** In the default `star_salmon` route Salmon
counts from STAR's transcriptome BAM and uses no index (F-IDX-007, F-QUANT-008); a required index
build taught the opposite. So:

1. **Console.** The required steps are: fetch the transcripts, unpack them, look at the first
   lines, count (`salmon quant --alignments …`, now step 4; since H counting is the only required
   step and the transcripts go deeper). Building the index (`salmon.index`,
   the command still given whole) and the library-type check (`salmon.strand`, which uses
   `salmon_index`) are both `optional: true` and appear in that order in the "Going deeper" box.
   An optional step with a `command` shows it in the box when opened. A jump past the station
   builds neither (`replayUpTo` skips optional steps); nothing later reads `salmon_index`.
2. **Main guide `guide_salmon`.** "The job" is replaced by a slide "Two routes to Salmon's
   counts" (the lecture's slide 43; content and style left to the author by the instructor),
   drawn with the new slide field `flow`. It comes after the isoforms scene and "Transcript
   counts or gene counts", just before "From idea to command" (pedagogy review). The two routes
   are shown in params-file form, as trainees write them at the Flow Engine (Nextflow 26.04
   rejects a boolean typed on the command line): `aligner: star_salmon` (this course: STAR
   places the reads, no Salmon index) and `pseudo_aligner: salmon` with `skip_alignment: true`
   (Salmon places them itself, with its own index). Both end in the same counting step
   (F-QUANT-008). "From idea to command" says what the library type is and keeps `--libType A`.
   The strand scene, the index-build slide and the check slide move out. The slide fits the
   guide at 1280×720 without scrolling (the e2e flow checks it). It is not called "one counting
   engine": in the lore the Flow Engine is Nextflow.
3. **Going-deeper guide `guide_salmon_index`** ("Salmon's own index and the library type") opens
   with when Salmon needs an index. Then come the index scenes and the two-indexes table, with a
   new row "Used in this course for". Then the build command, the strand scene and the check.
4. Text that called the index required, or said `salmon quant` uses one, is corrected. This covers
   the manual's `--index`, `guide_nextflow`, the console's texts, the helper bot's notes and the
   cheatsheet, and in the docs the world bible (v0.21, its canon lines to be confirmed by the
   instructor), the course map, `evidence-and-misconceptions.md`, the facts ledger (F-QUANT-008,
   F-IDX-008, F-TOOL-005) and §6 of `nfcore-rnaseq-reference.md`.
5. **Other ADRs.** G also amends the placement of the strand scene set by
   [ADR-0018](ADR-0018-one-route.md) (in the Salmon guide for everyone) and
   [ADR-0009](ADR-0009-simulated-dataset.md) ("Salmon on the class route"): the scene is now in
   the going-deeper guide `guide_salmon_index`, still open to everyone, not on the required path.
   Both ADRs carry a note.

**H. Salmon counts from STAR's BAM alone; the transcript sequences go deeper (instructor,
2026-12-02; amends F and G 1).** The instructor: making the method understandable matters more
than typing the exact command the pipeline runs. Salmon 2.7.0 in alignment mode does not need
`-t/--targets`: the FASTA feeds only sequence/GC bias correction and the error model, which the
pipeline leaves off by default. On the practice BAM, `quant.sf` is byte-identical without it, with
GENCODE's file as downloaded and with a copy whose names match the BAM (F-TOOL-015). So:

1. **Console.** The required step is one command, `salmon quant --alignments
   aligned/….Aligned.toTranscriptome.out.bam --libType A --threads 8 --output quant/…`. Its
   requirement `quant.bam` says to count from STAR's transcript alignments alone; a command with
   `--targets` fails that requirement (not the generic "not recorded" message, which would wrongly
   say the option changes the result). The requirement `quant.targets` is removed.
2. **Going deeper.** Downloading the transcript sequences (`refs.transcripts`), unpacking them
   (`salmon.unzip`, whose done text suggests the `head` look) become `optional: true` and come
   first in the box, before `salmon.index` and `salmon.strand`, which need the file. The `head`
   task is removed: a ticked task would block the station. A jump past the station fetches
   nothing (`replayUpTo` skips optional steps).
3. **Recording.** `capture_manual.py` records `salmon.quant` without `--targets` (the trainee's
   run and the keepers' runs on 2,000,000 pairs); the keepers' `cmd_info.json` no longer names a
   transcript file. The numbers on screen are unchanged (1,772,664 fragments, 238,829 equivalence
   classes).
4. **Texts.** Salma's briefing ("One command"), `guide_salmon` "From idea to command" (no
   `--targets`), `guide_salmon_em` (the long-names bullet becomes what the pipeline's `-t` is for),
   `guide_salmon_index` (download and unpack first), the Salmon manual (synopsis and first example
   without `--targets`; the option stays listed as optional, in the manual's Advanced view: its
   Basic view, the default, shows only the four options of the count; instructor, 2026-12-02),
   the Microscope captions, the helper
   bot's notes and the cheatsheet. In the docs: the facts ledger (F-TOOL-015 new; F-TOOL-005,
   F-TOOL-006, F-TOOL-009, F-QUANT-008 and F-SIM-013 updated), `nfcore-rnaseq-reference.md` (the
   by-hand commands), the course map and the world bible's station list.

The pipeline still passes `-t`; the guides say so, so the course's command stays honest about the
difference (as for `--libType A` against the pipeline's explicit type).

## Consequences

- Class time at the STAR station grows by the index step: the build is played back, so it
  costs the time of reading and running one given command, not the 33 minutes of the real build.
- F-IDX-001 and F-IDX-008 in the facts ledger are updated to match A and B.
- `docs/architecture/prototype-v0.md` (Indexes) points here.
- G: class time at the Salmon console shrinks by the index step. F-IDX-008 is updated, and
  F-QUANT-008 (the two routes) is new. Strandedness stays outside the learning outcomes
  (ADR-0009 decision 6).
- H: the required Salmon step is one command; the 1.6 GB transcript file is fetched only by
  trainees who go deeper. Students no longer see the long-names warning (F-TOOL-009), and the
  game's command differs from the pipeline's by one more option (`-t`), which a guide explains.
