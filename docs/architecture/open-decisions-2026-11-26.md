> DRAFT v0.2 (2026-11-26, evening). Instructor worksheet: a ticked box records your choice. v0.2 adds
> a **Status** line to every item, checked against `dev` at commit c013f09 and against the SSD. Your
> ticks and notes are unchanged. v0.1 was written before ADR-0024 and before commits 75d1a98, 7fcd6e0
> and c013f09, which applied several of your ticks.

# Decisions after ADR-0021 (2026-11-26)

Tick **one box per item** in Parts A and B, and **any number** in Part C. Use the notes for your own
wording or a different option.

Sources: [ADR-0019](decisions/ADR-0019-differential-abundance-line-and-command-deck-finale.md),
[ADR-0020](decisions/ADR-0020-keepers-repeat-the-command-no-practice-report.md),
[ADR-0021](decisions/ADR-0021-keepers-show-the-full-run-samtools-view.md),
[ADR-0022](decisions/ADR-0022-solo-expeditions.md),
[ADR-0023](decisions/ADR-0023-account-saves-and-act-access.md),
[ADR-0024](decisions/ADR-0024-one-design-line-batch-condition.md),
[facts ledger](../science/facts-ledger.md), [course map](../pedagogy/course-map.md).

## Where each item stands (v0.2)

| Item           | Your choice                | Status                                                                                            |
| -------------- | -------------------------- | ------------------------------------------------------------------------------------------------- |
| A1, A2, A4, A6 | Keep                       | In the game. Nothing to do.                                                                       |
| A3             | Keep both sentences        | In the game. **Please look again**: it may conflict with your later decision on pipeline numbers. |
| A5             | Say it plainly             | Done (75d1a98).                                                                                   |
| A7             | Accept 24 min              | Nothing to do. The Oracle's time is now out of date (see A7).                                     |
| A8             | Drop the sentence          | Done (75d1a98).                                                                                   |
| B1             | Note: "Keep it"            | Kept. No box ticked; until when?                                                                  |
| B2             | Delete three folders       | Two deleted. `manualwork-v50` is still on the SSD.                                                |
| B3             | Ship both reports          | **Not done.**                                                                                     |
| B4             | No                         | Nothing to do. The Director's console no longer exists (ADR-0022).                                |
| B5             | Shrunken fold changes      | **Not done, and the item was wrong**: the students' script does not shrink. Please read B5 again. |
| B6             | Top 10 with the total      | Already what the game does. The numbers in the item were wrong.                                   |
| B7             | Leave it; "explain better" | Explanation rewritten below. Please read it and confirm your tick.                                |
| B8             | Record the real runs       | Done: ADR-0024, one design and one recorded run.                                                  |
| B9             | Not yet                    | Still not merged. `dev` is now 6 commits ahead of `origin/main`.                                  |
| C              | All six ticked             | Five done. The reviewers' second look is **not done**. One new follow-up added.                   |

## A. Choices made while building ADR-0021 (already applied, can be undone)

### A1. Nav's question on line 7 of the student's own BAM

After `samtools view … | head`, Nav asks about line 7. It is a real read from the student's BAM with
the CIGAR `76M137N23M`, and the question is: "What is the 137N?" The right answer is an intron that the
read jumps over. The wrong answer is "137 unknown bases", a documented misconception. Nav's feedback
adds that the read's mate, on line 8, jumps the same intron (`35M137N53M`). This question replaced the
earlier one about a made-up read across two exons. The read is real, and the student has just printed it.

**Status (v0.2):** in the game as ticked. Nothing to do.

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

**Status (v0.2):** in the game as ticked. Nothing to do.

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

**Status (v0.2):** both sentences are in the game. Please look at this one again. Later on 2026-11-26
you decided, for nf-core/differentialabundance, that the game does not mention differences between
the pipeline's numbers and the by-hand numbers and presents them as the same (issue #5; the guide page
on the differences was removed). The second sentence here says the same kind of thing about the
keepers. Your tick and that decision were recorded in the same commit, so I can't tell which came
first. If the later decision also covers the keepers, the second option below is the one to tick.

- [x] Keep both sentences.
- [ ] Keep only the first sentence.
- [ ] Drop it from the dialogue; the facts ledger (F-SIM-013) is enough.

**My notes / wording:**

> 

### A4. The keepers' "done" line

After each keeper's repeat, the terminal shows, for Phred: *"Phred ran your command on the full files of
all 8 tubes. The results are in full/qc; yours, from the practice slice, stay in qc. Look: ls full/qc"*.
Cutter, Nav and Salma get the same line with their own folders.

**Status (v0.2):** in the game as ticked. "All 8 tubes" is still right: since ADR-0022 one trainee
collects all eight tubes. Nothing to do.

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

**Status (v0.2):** done in 75d1a98. Phred now says: *"Your command worked on the practice slice. Now
the full files in fastq/, all eight tubes. My reports go to full/qc."*

- [ ] Keep the joke.
- [x] Say it plainly: *"Your command worked on the practice slice. …"*

**My notes / wording:**

> 

### A6. The "Reading one alignment" slide

A new slide in Nav's illustrated guide goes through one line of the student's BAM (line 5: `chr17`,
`75M`), column by column: read name, chromosome, position, MAPQ, CIGAR and sequence. Students see it
before the samtools task.

**Status (v0.2):** in the game as ticked. Nothing to do.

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

**Status (v0.2):** nothing to do for the Starfield. Two things changed around it:

- The course map (now v0.15) still gives 224 min plus the ending. Its Oracle row still says 14 min
  "before ADR-0024, with two runs". The Oracle now has one DESeq2 run and a table, and nobody has
  estimated the new time.

- ADR-0022 removed the in-game class rehearsal and its simulated trainees. "Time it at the rehearsal"
  now means a timed play-through by a person.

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

**Status (v0.2):** done in 75d1a98. The sentence is no longer in the game.

- [ ] Keep as is.
- [ ] Add the other half, for example: *"In another study, cells given more EGFR responded again when an
  EGFR blocker was added. More EGFR is one way out, rarely the only one."* The wording needs the science
  and lore reviewers.
- [x] Drop the sentence.

**My notes / wording:**

> 

## B. Decisions (see the Status line of each item)

### B1. Delete `kitB/work` (289 GB)

This is Nextflow's work folder from the Kit B full run (run_v4b). Everything the game uses has already
been taken from it: scenario packs, QC metrics, FastQC reports and keeper records. The folder is only
needed to `-resume` that run, or to take a file from it that we haven't used yet.

**Status (v0.2):** the folder is still on the SSD (289 GB). Your note says "Keep it" and no box is
ticked, so I read it as "keep until you say otherwise". Tick the second or third box if you meant one
of those. New since v0.1: the two nf-core/differentialabundance recordings left their own work folders
next to it (`de_run_v4b_2.0.0/work`, 313 MB, and `de_run_v4b_2.0.0_bare/work`, 323 MB). They are
small, and I left them.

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

**Status (v0.2):** partly done. `manualwork-v3` and `manualwork-v4` are gone. `manualwork-v50`
(4.7 GB) is still on the SSD, and I found no record of why it was left. I did not delete it while
updating this file. `manualwork-v4b` (39 GB) is in place.

- [ ] Delete `manualwork-v4` only.
- [x] Delete `manualwork-v3`, `manualwork-v4` and `manualwork-v50`.
- [ ] Keep them all.

**My notes:**

> 

### B3. Ship the real MultiQC report?

ADR-0020 removed the practice MultiQC report. The MultiQC Room shows the full run's numbers after the
first launch. The real MultiQC HTML report from run_v4b is about 4 MB per kit. Students could open it
in the game, as they do the FastQC reports.

**Status (v0.2):** not done. There is no MultiQC HTML report in the content or in the build. The
MultiQC Room still shows the full run's numbers only.

- [x] Ship both kits' reports (about 8 MB more in the build).
- [ ] Don't ship them; the numbers in the room are enough.

**My notes:**

> 

### B4. The MultiQC report in classes that stop early

A class that stops before the first `nextflow run` never reaches the MultiQC Room. Should the Director
have a button that shows the report (or its numbers) on the projector?

**Status (v0.2):** nothing to do, and the question no longer applies as written. ADR-0022 removed the
class controls, so there is no Director's console to put a button on. If you ever want to show the
report early, you can open it from your own save with **Jump to a station** (ADR-0022) or an
instructor preview (ADR-0023), once B3 is done.

- [ ] Yes, add a projector button to the Director's console.
- [x] No.

**My notes:**

> 

### B5. The volcano plot's x-axis

In each design, 5–7 genes have no reads of their own. Their reads come from similar genes elsewhere in
the genome (for example the pseudogene FGF7P4), which gives log2 fold changes of up to ±22. The chart
has no axis limit, so it stretches to fit them and squashes the main cloud.

**Status (v0.2):** not done, and v0.1 described the ticked option wrongly. Please read this before
you confirm the tick.

- v0.1 said `lfcShrink` was "already in the students' script according to ADR-0019". ADR-0019
  (How 13) does say that, but the script does not do it. `01_deseq2.R` and the scenario builder call
  `results()` only. `lfcShrink()` appears only on the DESeq2 manual page. The pipeline does shrink.

- So the ticked option is more than a change to the plot. It adds `lfcShrink` to the students'
  script and to the scenario builder, and the packs must be regenerated (about 20 min). The by-hand
  fold changes then change, and so do the gene lists that use the fold-change cut-off, the enrichment
  and the Command Deck's result files.

- It bears on issue #5. On the class split the by-hand table has 524 genes and the pipeline's 319,
  and ADR-0024 gives the pipeline's shrinkage as the reason. Shrinking by hand would probably bring
  the two closer. I have not measured it.

- The numbers for the one design students now run (`~ line + batch + condition`, class split): the
  plotted fold changes run from −19.67 to +7.16, and 2 genes lie beyond ±10. Since ADR-0024 the
  other three designs are not plotted.

- [ ] Limit the axis (for example to ±10) and draw the genes beyond it as arrows at the edge. This
  changes the chart only.

- [ ] Shrink the fold changes in the students' script (`lfcShrink(type = "ashr")`, as ADR-0019 How 13
  says and as the pipeline does) and plot those. The by-hand numbers change downstream, as described
  above.

- [ ] Show the data as they come, and add one sentence explaining the outliers.

**My notes:**

> Limit the axis (for example to ±10) and draw the genes beyond it capped there (do not mention this just equals their value to the cap value)

### B6. Too many g:Profiler terms

Students now use the full counts. With their filters (ADR-0019, How 11–14), the "up" list returns about
370–560 significant GO terms and the "down" list 26–53. ERBB/EGFR signalling is at the top in every
design (ADR-0020, g:Profiler check). Nobody reads 500 terms in class.

**Status (v0.2):** nothing to do. The game already does what you ticked, and the numbers above do not
describe what students see.

- At the Pathway Gardens the scenario builder keeps the first 10 terms of each list, and the page
  shows the total above them ("253 genes · 111 GO terms at adjusted p < 0.05").

- For the one design students now run, on the class split, the by-hand lists give 111 GO terms (up,
  253 genes) and 16 (down, 271 genes). EGFR signalling is the first "up" term and developmental
  pigmentation the first "down" term.

- The by-hand script `03_enrichment.R` uses clusterProfiler's `enrichGO`. g:Profiler is what
  nf-core/differentialabundance uses. Its enrichment tables are listed on the Command Deck by name
  and size and cannot be opened (ADR-0024), so no student sees a long g:Profiler table.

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

**Status (v0.2):** nothing done. You ticked "Leave it" and asked for a better explanation. Here it is.

- What the entry says. GENCODE's transcript file names each transcript with a long name
  (`ENST…|ENSG…|…`). STAR's BAM uses the short name (`ENST…`). When students run `salmon quant` on
  that BAM with the untouched GENCODE file, Salmon prints a warning that none of the transcripts in
  the BAM were found in the file. The entry states that the counts are still right, and it warns
  against telling students "the warning means the counts are wrong".

- What is still true. The game's current recording (2026-11-26) still shows that warning. Students
  see it.

- What is out of date. The entry's proof that the counts are unchanged is a comparison made on
  2026-11-12 with the old release 48 practice BAM: `quant.sf` was identical with long and with short
  names (385,669 rows, 175,950 fragments). The entry also gives 2026-11-13 as the date of the game's
  recording. Nobody repeated the comparison on the current reads and release 50.

- What the options mean. "Leave it" keeps a true statement with old numbers and an old date beside
  it. The first option repeats the comparison, which takes one Salmon run. The second adds a sentence
  saying the proof comes from the earlier files.

- My recommendation is the second option. It costs one sentence, and the claim itself is unlikely to
  have changed.

- [ ] Check it again on the current recording (one Salmon run in the pipeline's container) and update
  the numbers.

- [ ] Mark it as describing the earlier recording, without a new run.

- [x] Leave it.

**My notes:**

> ### B8. Real nf-core/differentialabundance runs

ADR-0019 adds nf-core/differentialabundance as the second launch on the Command Deck. If students read
its results at the end, those results should be real. With the fixed tube split, that is one run per
design. It costs a few GB of container images, plus a call to the g:Profiler web service during the
recording only (ADR-0019 allows this with the dataset's Ensembl gene IDs).

**Status (v0.2):** done. Your questions below led to ADR-0024, and commits 75d1a98, 7fcd6e0 and
c013f09 are on `dev`.

- The answer to your note. There were four designs, and v0.1 meant one recording for each. You
  decided that students must use the correct one, so the Oracle and the differentialabundance launch
  accept only `~ line + batch + condition`. The other three are read in a table and not run.

- One real nf-core/differentialabundance 2.0.0 run was recorded on the class split, and the Command
  Deck replays it.

- The pipeline's own numbers are not shown. Its results table, filtered table, size factors,
  normalised counts and volcano plot open the trainee's by-hand results in the pipeline's format.
  The other 47 files show their name and real size only (issues #4 and #5).

- [x] Record the real runs.

- [ ] Keep the placeholders for now.

**My notes:**

> I understand that this is already done.

### B9. Bring today's work to `main`

`origin/main` has everything except today's two commits on `dev`: the playtest fixes (61f0b40) and the
code graph (1c0496e). The full-run keeper records and the samtools recordings, which had to exist before
a merge, are now on `dev`. Your `main` checkout is 8 commits behind `origin/main`. It also has your
unsaved edits to `docs/pedagogy/single-route-review.md` and the graph files.

**Status (v0.2):** not merged, as ticked. The numbers above are out of date. `dev` and `origin/dev`
are at c013f09, 6 commits ahead of `origin/main` (62d1589): the two named above, this worksheet
(133e2f8), and the three ADR-0024 commits (75d1a98, 7fcd6e0, c013f09). Your `main` checkout is still
8 commits behind `origin/main`, with the same unsaved edits. A merge now would bring ADR-0024 and the
Command Deck changes to `main`, so "Yes" means all six commits.

- [ ] Yes. Push the six commits to `main` and update your checkout (your edit to
  `single-route-review.md` is kept).
- [x] Not yet.

**My notes:**

> 

## C. Small follow-ups (tick the ones to do)

**Status (v0.2):** five of the six are done. The reviewers' second look is not. Each line says which.
One follow-up is new.

- [x] Move the Pathway Gardens label that sits over a plant. **Done (75d1a98):** the corner by the
  console is left unplanted, and the label sits there.
- [x] Lay out `ls` in columns. Today a long `ls` breaks file names mid-word where the line wraps; a real
  `ls` lines them up in columns. Cosmetic only. **Done (75d1a98).**
- [x] Move player-facing text out of the code and into the content files (golden rule 4): the samtools
  "Output cut" note and the other shell messages in `shell.ts`, plus "Going deeper (not needed in class)"
  and some DESeq2 messages in `TerminalStep.tsx`. **Done (75d1a98)** for the texts named here. Two
  messages about saving and loading a file ("Saved … to your Downloads", "Loaded …") are still written
  in `TerminalStep.tsx`.
- [x] Ask the science, pedagogy and lore reviewers to look at the ADR-0021 changes again. They reviewed
  them once and their fixes are applied; the second look was skipped to save usage. **Not done.** I
  found no trace of a second review. The player-facing text of ADR-0024 has been added since, so one
  review could cover both.
- [x] Add the optional facts-ledger note on Trim Galore's "Unpaired R1 kept". **Done (75d1a98),** in
  F-TRIM-013.
- [x] Delete the playtester's screenshots and scripts in `app/e2e/artifacts/playtest-adr0021/` in your
  `main` checkout. Git ignores that folder, so the files exist only on this machine. **Done:** the
  folder is gone.
- [ ] **New in v0.2.** Correct two statements in the docs that the code contradicts. The course map
  calls the Pathway Gardens step "g:Profiler by hand", but the script uses clusterProfiler's
  `enrichGO`. ADR-0019 (How 13) says the hand DESeq2 script shrinks the fold changes, and it does
  not (see B5). Wait for your answer on B5 before changing the second one.

**My notes:**

> 
