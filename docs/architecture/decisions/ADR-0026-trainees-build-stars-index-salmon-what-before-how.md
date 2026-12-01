# ADR-0026 — Trainees build STAR's index; Salmon's guide shows the what, the how goes deeper

Status: **ACCEPTED** (instructor's notes part 4, 2026-12-01), except **E**, which is
**PROPOSED** (the notes say "maybe") and waits for the instructor's confirmation.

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
F-TOOL-009) and says that the console leaves them out. A content test pins that the recording
keeps them and that neither console shows them.
This is the only place where the console shows less than the recording.

## Consequences

- Class time at the STAR station grows by the index step: the build is played back, so it
  costs the time of reading and running one given command, not the 33 minutes of the real build.
- F-IDX-001 and F-IDX-008 in the facts ledger are updated to match A and B.
- `docs/architecture/prototype-v0.md` (Indexes) points here.
