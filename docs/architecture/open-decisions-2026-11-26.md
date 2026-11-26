> DRAFT v0.1 (2026-11-26). Instructor worksheet: a ticked box records your choice. Part A is
> already in the game on `dev` (commits 93e7775 and 61f0b40), so ticking "Keep" changes nothing.
> Nothing in Parts B and C has been done yet.

# Decisions after ADR-0021 (2026-11-26)

Tick **one box per item** in Parts A and B, and **any number** in Part C. Use the notes for your own
wording or a different option.

Sources: [ADR-0019](decisions/ADR-0019-differential-abundance-line-and-command-deck-finale.md),
[ADR-0020](decisions/ADR-0020-keepers-repeat-the-command-no-practice-report.md),
[ADR-0021](decisions/ADR-0021-keepers-show-the-full-run-samtools-view.md),
[facts ledger](../science/facts-ledger.md), [course map](../pedagogy/course-map.md).

## A. Choices made while building ADR-0021 (already applied, can be undone)

### A1. Nav's question on line 7 of the student's own BAM

After `samtools view … | head`, Nav asks about line 7. It is a real read from the student's BAM with
the CIGAR `76M137N23M`, and the question is: "What is the 137N?" The right answer is an intron that the
read jumps over. The wrong answer is "137 unknown bases", a documented misconception. Nav's feedback
adds that the read's mate, on line 8, jumps the same intron (`35M137N53M`). This question replaced the
earlier one about a made-up read across two exons. The read is real, and the student has just printed it.

- [x] Keep the question on line 7.
- [ ] Go back to the made-up splice question.
- [ ] Keep both (about one more minute).

**My notes / wording:**

> 

### A2. Where `_val_` is explained

Trim Galore names its paired outputs `…_val_1` and `…_val_2`, and you decided the names stay. The
explanation is in the terminal's "done" message after trimming: *"The \_val\_ in the new names means
validated: both reads of each pair are still at least 20 bases long (the length setting)."* It is also
in the Trim Galore manual page (F-TRIM-013). Cutter's dialogue doesn't mention it.

- [x] Keep it in the "done" message and the manual only.
- [ ] Move it into Cutter's dialogue.
- [ ] Both.

**My notes / wording:**

> 

### A3. Dr. Vega says what the keepers show

On her page "What is invented, what is real", Dr. Vega now says: *"The keepers' results are the
pipeline's results, labelled with your command. The pipeline used a few extra options, so some numbers
differ a little."* This is the student-facing side of F-SIM-013. The keepers show the per-sample outputs
of the full nf-core/rnaseq run. STAR's `Log.out` and Salmon's `cmd_info.json` were edited to match the
typed command, as you asked.

- [x] Keep both sentences.
- [ ] Keep only the first sentence.
- [ ] Drop it from the dialogue; the facts ledger (F-SIM-013) is enough.

**My notes / wording:**

> 

### A4. The keepers' "done" line

After each keeper's repeat, the terminal shows, for Phred: *"Phred ran your command on the full files of
all 8 tubes. The results are in full/qc; yours, from the practice slice, stay in qc. Look: ls full/qc"*.
Cutter, Nav and Salma get the same line with their own folders.

- [x] Keep.
- [ ] Shorter: *"Phred ran your command on the full files of all 8 tubes. Look: ls full/qc"*. This drops
  the reminder of where the student's own results are.
- [ ] My wording (below).

**My notes / wording:**

> 

### A5. Phred's line before the repeat

*"Your command scored Q40 on the practice slice. Now the full files in fastq/, all eight tubes. My reports
go to full/qc."* "Scored Q40" is Phred's Q-score humour (world bible §5) for "flawless". A student could
read it as a statement about the reads' quality.

- [ ] Keep the joke.
- [x] Say it plainly: *"Your command worked on the practice slice. …"*

**My notes / wording:**

> 

### A6. The "Reading one alignment" slide

A new slide in Nav's illustrated guide goes through one line of the student's BAM (line 5: `chr17`,
`75M`), column by column: read name, chromosome, position, MAPQ, CIGAR and sequence. Students see it
before the samtools task.

- [x] Keep it in the required route.
- [ ] Make it an optional "Going deeper" page.
- [ ] Drop it; Nav's question is enough.

**My notes / wording:**

> 

### A7. Time for the Alignment Starfield

The course map now estimates 24 min (range 23–26), up from 19 min. The slide, the samtools task and
Nav's question add 4–7 min. The whole route is now 224 min, plus the ending (12–14 min). If time runs
short, the look at the GTF file can become optional. The samtools task stays, because you made it
required.

- [x] Accept 24 min and time it at the rehearsal.
- [ ] Make the GTF look optional now.
- [ ] Other (below).

**My notes / wording:**

> 

### A8. Dr. Vega's sentence about an EGFR blocker (flag: this sentence predates ADR-0021)

This is on the same page as A3: *"In one study, some resistant melanoma cells made more EGFR and kept
growing when an EGFR blocker was added to the BRAF blocker."* It is true (F-CLIN-002, Sun 2014: other
receptors were active too). But students have just found EGFR as the bypass, so it can read as "your
answer is wrong". The ledger also has the other case: melanoma cells engineered to make EGFR responded
to the BRAF blocker again once gefitinib was added (Prahallad 2012).

- [ ] Keep as is.
- [ ] Add the other half, for example: *"In another study, cells given more EGFR responded again when an
  EGFR blocker was added. More EGFR is one way out, rarely the only one."* The wording needs the science
  and lore reviewers.
- [x] Drop the sentence.

**My notes / wording:**

> 

## B. Open decisions (nothing done yet)

### B1. Delete `kitB/work` (289 GB)

This is Nextflow's work folder from the Kit B full run (run_v4b). Everything the game uses has already
been taken from it: scenario packs, QC metrics, FastQC reports and keeper records. The folder is only
needed to `-resume` that run, or to take a file from it that we haven't used yet.

- [ ] Delete it now.
- [ ] Keep it until `dev` is merged into `main` and the first class has run.
- [ ] Move it to another disk.

**My notes:**

> Keep it

### B2. Old manual-capture folders

These are on the SSD:

- `manualwork-v4` (2.4 GB): the 200,000-pair capture of 2026-11-25. The 2,000,000-pair capture replaced
  it.
- `manualwork-v4b` (39 GB): the current capture. Keep it.
- `manualwork-v3` (2.4 GB) and `manualwork-v50` (4.7 GB): older captures from 2026-11-13.

The capture settings (`local.env`) point only at `manualwork-v4b`.

- [ ] Delete `manualwork-v4` only.
- [x] Delete `manualwork-v3`, `manualwork-v4` and `manualwork-v50`.
- [ ] Keep them all.

**My notes:**

> 

### B3. Ship the real MultiQC report?

ADR-0020 removed the practice MultiQC report. The MultiQC Room shows the full run's numbers after the
first launch. The real MultiQC HTML report from run_v4b is about 4 MB per kit. Students could open it
in the game, as they do the FastQC reports.

- [x] Ship both kits' reports (about 8 MB more in the build).
- [ ] Don't ship them; the numbers in the room are enough.

**My notes:**

> 

### B4. The MultiQC report in classes that stop early

A class that stops before the first `nextflow run` never reaches the MultiQC Room. Should the Director
have a button that shows the report (or its numbers) on the projector?

- [ ] Yes, add a projector button to the Director's console.
- [x] No.

**My notes:**

> 

### B5. The volcano plot's x-axis

In each design, 5–7 genes have no reads of their own. Their reads come from similar genes elsewhere in
the genome (for example the pseudogene FGF7P4), which gives log2 fold changes of up to ±22. The chart
has no axis limit, so it stretches to fit them and squashes the main cloud.

- [ ] Limit the axis (for example to ±10) and draw the genes beyond it as arrows at the edge.
- [x] Plot the shrunken fold changes (`lfcShrink(type = "ashr")`, already in the students' script
  according to ADR-0019). These genes then move towards 0.
- [ ] Show the data as they come, and add one sentence explaining the outliers.

**My notes:**

> 

### B6. Too many g:Profiler terms

Students now use the full counts. With their filters (ADR-0019, How 11–14), the "up" list returns about
370–560 significant GO terms and the "down" list 26–53. ERBB/EGFR signalling is at the top in every
design (ADR-0020, g:Profiler check). Nobody reads 500 terms in class.

- [x] Show the top 10 of each list, with the total number of terms.
- [ ] First use g:Profiler's own filter for "driver" GO terms (`highlight = TRUE` in `gost`, to be checked
  against the documentation), then show the top 10.
- [ ] Show them all in a scrolling table.

**My notes:**

> 

### B7. F-TOOL-009 (Salmon and GENCODE's long transcript names)

I flagged this facts-ledger entry earlier, and my notes no longer say why. Here is what I can see now.
Its numbers come from the release 48 practice BAM and from the recording of 2026-11-13. The practice
recording was made again on 2026-11-26 (2,000,000 read pairs, GENCODE release 50). So the entry
describes an older recording.

- [ ] Check it again on the current recording (one Salmon run in the pipeline's container) and update
  the numbers.
- [ ] Mark it as describing the earlier recording, without a new run.
- [x] Leave it.

**My notes:**

> Explain this problem a bit better. I didnt get it

### B8. Real nf-core/differentialabundance runs

ADR-0019 adds nf-core/differentialabundance as the second launch on the Command Deck. If students read
its results at the end, those results should be real. With the fixed tube split, that is one run per
design. It costs a few GB of container images, plus a call to the g:Profiler web service during the
recording only (ADR-0019 allows this with the dataset's Ensembl gene IDs).

- [x] Record the real runs.
- [ ] Keep the placeholders for now.

**My notes:**

> What do you mean with 
> 
> "that is one run per design"
> 
> How many designs can we run? Shouldnt we require the student to run the analysis with the correct design?

### B9. Bring today's work to `main`

`origin/main` has everything except today's two commits on `dev`: the playtest fixes (61f0b40) and the
code graph (1c0496e). The full-run keeper records and the samtools recordings, which had to exist before
a merge, are now on `dev`. Your `main` checkout is 8 commits behind `origin/main`. It also has your
unsaved edits to `docs/pedagogy/single-route-review.md` and the graph files.

- [ ] Yes. Push the two commits to `main` and update your checkout (your edit to
  `single-route-review.md` is kept).
- [x] Not yet.

**My notes:**

> 

## C. Small follow-ups (tick the ones to do)

- [x] Move the Pathway Gardens label that sits over a plant.
- [x] Lay out `ls` in columns. Today a long `ls` breaks file names mid-word where the line wraps; a real
  `ls` lines them up in columns. Cosmetic only.
- [x] Move player-facing text out of the code and into the content files (golden rule 4): the samtools
  "Output cut" note and the other shell messages in `shell.ts`, plus "Going deeper (not needed in class)"
  and some DESeq2 messages in `TerminalStep.tsx`.
- [x] Ask the science, pedagogy and lore reviewers to look at the ADR-0021 changes again. They reviewed
  them once and their fixes are applied; the second look was skipped to save usage.
- [x] Add the optional facts-ledger note on Trim Galore's "Unpaired R1 kept".
- [x] Delete the playtester's screenshots and scripts in `app/e2e/artifacts/playtest-adr0021/` in your
  `main` checkout. Git ignores that folder, so the files exist only on this machine.

**My notes:**

> 
