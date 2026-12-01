# ADR-0015 — Tube 6: flagged at the QC Observatory, confirmed and left out at the Control Room

- Status: **ACCEPTED** for the decisions under "Asked by the instructor" (messages of 2026-11-24);
  the choices under "How" are the author's and are **PROPOSED** until the instructor has played them.
- Builds on ADR-0010 (a tube made from degraded RNA; real nf-core/rnaseq runs of all eight tubes with
  both kits) and ADR-0007 (every tool by hand, then the pipeline).
- Supersedes in part: ADR-0010 where the trainees decide at the QC Observatory to leave tube 6 out
  and the Flow Engine refuses a samplesheet that lists it. That followed the instructor's request
  of 2026-11-13 ("we shouldnt allow them to proceed using that sample"), which the instructor
  changed on 2026-11-24.
- Superseded in part by [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md)
  (2026-11-25), for where tube 6 is left out: it is kept out of the pilot count table on the
  Observatory Deck, then confirmed and left out on the Command Deck screens after the automated
  run (there is no Control Room). The flag at the QC Observatory and the samplesheet of all eight
  tubes are unchanged. *Amended 2026-11-26 (instructor decision, ADR-0019 "Amendment"): tube 6 is
  confirmed and left out in the MultiQC Room, on the full run's report, between the two launches.*
  *Amended 2026-12-01 ([ADR-0028](ADR-0028-launch-nf-core-rnaseq-right-after-salmon.md), instructor
  decision): the first launch comes right after Salmon Run, so tube 6 is left out before the
  statistics by hand, which use the run's count table of the seven other tubes.*

## Context

At the QC Observatory the trainees see FastQC reports only. Tube 6 (`HM41_sensitive_rep2`) fails
"Adapter Content", has more duplicates and about half the reads. The game asked them to drop it
there. The instructor's objection (2026-11-24): "Cant we just fix that by trimming the adapter?"
That is right for the adapter. What trimming cannot repair is the degraded RNA behind it, and the
evidence for that (coverage shifted to the 3' ends, duplicates after alignment, the sample's place
in the PCA) exists only after alignment (F-QC-006, F-QC-007, F-SIM-010). Degradation is normally
diagnosed before sequencing, with an RNA integrity measurement, which the story does not have.

## Decision

### Asked by the instructor

1. **Flag early, confirm later.** The QC Observatory makes tube 6 a suspect; the decision to leave
   it out is taken after alignment.
2. **Tube 6 goes through the pipeline.** The samplesheet of the automated run lists all eight
   tubes.
3. **The trainee leaves tube 6 out after seeing the MultiQC table and a PCA of the eight samples**
   ("The student should leave out tube 6 from anaylsis after viewing all this").

### How (author's choices)

4. **QC Observatory.** Phred's question becomes "which tube's reports stand apart from all the
   others?". His page ("A suspect, not a verdict") says what the reports fit, that trimming will
   cut the adapter off but cannot bring back lost parts of the genes, and that only alignment
   shows where the reads fall along a gene.
5. **Flow Engine.** The samplesheet check asks for a row for each of the eight tubes and no longer
   refuses tube 6; a sheet without it is sent back. The pipeline replay, its task counts and its
   result files cover eight samples.
6. **Control Room.** The MultiQC table shows eight rows and gains the column "5'-3' bias" (real
   numbers of the runs: 0.52 / 0.53 for tube 6 against 0.98–1.16; `qc_metrics.json`). A question
   on that number follows, then a PCA of the eight samples with tube numbers (`pca8` in every
   scenario pack: real DESeq2 `vst`, the 500 most variable genes, the genes of the analysis; built
   by `build_scenarios.R`), then the question that leaves tube 6 out, then the PCA of the seven
   samples as before.
7. **From the Oracle on, nothing changes**: `de/samples.csv`, the count table and every DESeq2
   result hold the seven samples (`ANALYSED_SAMPLES`). The game hands over the seven-sample
   tables; the trainee does not edit a file to remove tube 6.

## Consequences

- The firm call is taken where the evidence is. A trainee who answers "keep it" at the Control
  Room reads why not and goes on; the game does not let the analysis run with eight samples.
- The Control Room gains four pages (a question, a page, a chart, a question): about 4 minutes of
  class time in Session 2 or 3.
- The automated run's log shows 8 tasks per per-sample process instead of 7.
- LO3 (RNA integrity) is now met by tube 6 at two stations; the course map says so.
- Reviews: science and pedagogy reviews of the new texts are recorded in the commit that adds
  this ADR, or listed there as not done.
