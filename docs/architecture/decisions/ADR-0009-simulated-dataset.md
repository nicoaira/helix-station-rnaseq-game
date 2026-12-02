# ADR-0009 — A simulated dataset with a fictitious drug replaces the airway data

- Status: **ACCEPTED** by the instructor's decisions of 2026-11-12 (listed
  below), with the instructor's further decisions of 2026-11-13 (decision
  11, names; story decisions 1–4) and the review fixes of that day.
  Implemented on the development branch on 2026-11-13: every station now
  plays recordings of the simulated reads (see "Stations re-recorded" below).
- Changes golden rule 2 ("never fabricate scientific results") and ADR-0003
  (scenario packs from real airway counts): results are now *real tool output
  on simulated reads*, with the simulation labelled wherever students meet it.
- Superseded in part by [ADR-0018](ADR-0018-one-route.md) (2026-11-27): there is one route; the
  strand scene is in the Salmon guide for everyone, shown and not assessed ("Salmon on the class
  route" below). The strand-check command stays optional. *Changed 2026-12-02 by
  [ADR-0026](ADR-0026-trainees-build-stars-index-salmon-what-before-how.md) G: the strand scene is
  in the going-deeper guide on Salmon's own index, and the check follows the optional index build
  in the console's "Going deeper" box.*
- Tool: `app/tools/dataset-sim/` (its README holds the real / idealised table).

## Context

The airway dataset is real but tells no story students care about. The
instructor asked for a motivating example: a drug stops working, RNA-seq
finds out why, a second drug follows. He wants "a really clean signature",
real genes and pathways, and accepts invented data.

Two real settings were checked in the literature first (research notes kept
outside the repository):

- **Melanoma, BRAF inhibitor, EGFR.** The EGFR rise is real in laboratory
  resistant lines, but in the founding paper an EGFR inhibitor did not restore
  sensitivity (Sun et al. 2014, doi:10.1038/nature13121), and the switch is a
  minority event in patients.
- **Colorectal cancer, BRAF inhibitor, cetuximab.** The ending is true and
  approved (BEACON CRC; Kopetz et al. 2019, doi:10.1056/NEJMoa1908075), but
  EGFR mRNA does not change: RNA-seq shows the loss of ERK-dependent brake
  genes. The instructor found this "a little complicated" for the course.

## Decision (the instructor's, 2026-11-12)

1. **A fictitious story.** "We found a new drug that binds and inhibits BRAF
   V600E." In cell lines "it stops the growth, then after some weeks the cells
   grow again." Students use the RNA-seq data to find the bypass; a final
   question asks which protein a second drug should block.
2. **A simple mechanism.** Resistant cells make much more EGFR and of its
   growth factors. EGFR switches on RAS, RAS switches on CRAF, and CRAF
   carries the signal around the blocked BRAF. EGFR is in the DE table and
   EGFR-pathway terms lead the enrichment.
3. **Real names, idealised numbers.** Genes, pathways and the bypass route are
   real; every signature gene moves in the direction published for resistant
   melanoma lines (GEO GSE65185). Sizes are tidied, all lines respond alike,
   no other gene changes.
4. **Paired design, eight libraries**: four cell lines, sensitive and
   resistant cells of each. This keeps the game's structure (four donors ×
   two conditions): tubes, kits and design formulas keep working.
5. **Libraries of about 25 million read pairs, not all the same size**, to
   show technical variation (24.1 to 26.6 million read pairs, second
   version).
6. **Stranded reads, strandedness not explained** in the game.
7. **GENCODE release 50.**
8. Reads come from `rnaseq-readsim` (written for this project, public:
   https://github.com/nicoaira/rnaseq-readsim) and go through the **real**
   nf-core/rnaseq 3.27.0, FastQC, Trim Galore, STAR and Salmon. Counts, QC
   reports, logs and DE results shown to students are those tools' outputs.

9. **Melanoma cell lines** (confirmed by the instructor).
10. **The drug is called HXS-6014**: the instructor asked for an invented name
    "that looks like a code" and for a check that it is not real. On
    2026-11-12 the code had no record in PubChem (name lookup), ChEMBL (exact
    name), ClinicalTrials.gov (0 studies) or a web search (rechecked
    2026-11-13 with Europe PMC too, F-SIM-002). That shows it is not a
    published compound, not that no company uses it internally.

11. **Names** (first proposed as the author's defaults; approved by the
    instructor on 2026-11-13): invented line names HM27, HM41, HM58, HM73
    (Cellosaurus has no lines of these names, F-SIM-008); sample names
    `<line>_sensitive` / `<line>_resistant`.

## Second version of the data (2026-11-13)

The first run through the real pipeline worked, but the data taught badly:
the PCA showed only the four cell lines (they were as different as three real
published lines), only the 53 signature genes changed (a volcano plot of about
55 dots on a flat floor), and the naive design's enrichment was empty. The
instructor: "re-simulate the data to solve these problems and to make it look
more realistic (I want a natural volcano plot)", and suggested trying fewer
reads first.

Changes (details and checks in `app/tools/dataset-sim/README.md`, "Tuning"):
- the lines keep the pattern of real lines but are closer together (scaled,
  with a soft cap on the largest differences);
- besides the signature, many genes change a little and a few hundred a lot,
  chosen at random with no common theme; genes of the GO terms the story's
  enrichment rests on are left out of these random changes;
- each line responds a little differently; libraries 24.1–26.6 M read pairs.

Tuned first on simulated counts (minutes per attempt, `check_dataset.R`), then
confirmed with 5 million reads per library counted by Salmon, then run at full
depth through nf-core/rnaseq. The aim was the behaviour of the airway data the
game was written for: PC1 the condition, PC2 the line; blocked and confounded
tube splits as before; the paired design finding several times more genes
than the naive one.

## Story decisions of 2026-11-13 (the instructor's)

Canon in `docs/lore/world-bible.md` §2 (v0.5).

1. **The Haste Lab signature.** The Haste Lab published its resistance
   signature for HXS-6014 "last year" (not "two years ago"). Dr. Vega hints at
   it once in Act I ("the Haste Lab sent the team a 'resistance signature' of
   thousands of genes that nobody has reproduced; I have a guess why, but I
   would rather you find out"). The explanation stays in the Council.
2. **Hidden example genes.** Act I's opening Microscope scene does not name
   its three example genes ("gene ↑", "gene =", "gene ↓"). Dr. Vega reveals
   them in Act IV just before students click the marked genes: the one that
   rose is EGFR, the one that fell is PMEL, the steady one is a housekeeping
   gene chosen from the data.
3. **The hologram's second line:** "Some of our genes were surely real. We
   could never say which." (confounding hides real effects, too).
4. **A two-road diagram** (Magic Microscope scene `bypass`) comes before the
   second-drug question: the normal road (BRAF V600E → MEK → ERK, blocked by
   HXS-6014) and the side road (EGFR → RAS → CRAF) meeting at MEK.

## Review fixes (2026-11-13)

Science, pedagogy and lore reviews of the story commit came back on
2026-11-13. Applied in the documents: facts ledger v0.9 (F-BIO-003/004 and
F-DE-014 verified against abstracts and the DESeq2 vignette; the signature's
directions are "real on average", several genes resting on one sub-line,
F-SIM-003; new facts on SOX10 and EGFR, the bypass and MEK, dual-index reads
and library anatomy, the invented line names; clinical facts made more
careful); world bible v0.5 (the answer stated as a hypothesis; stale canon
cleaned); course map (sensitive/resistant tubes, `~ condition` then `line`,
the seven genes to find, the ending run as the debrief); the dataset README
("on average" across the three published sub-lines).

## Stations re-recorded (2026-11-13)

The second-version reads went through the real nf-core/rnaseq 3.27.0 (its
last Qualimap job was killed for memory while other work ran on the machine;
nothing the game uses came from it). From that run and from new runs of the
by-hand commands:

- **Practice reads:** the first 200,000 read pairs of HM27_sensitive, in the
  folder `raw_reads/` (instructor's note of 2026-11-12, item 4: "Reads should
  not be in a directory called `practice`").
- **Recordings:** FastQC, Trim Galore, STAR (alignment; the index listing is
  the pipeline's own build) and Salmon run for real on those reads with
  GENCODE release 50 (`capture_manual.py`); the 16 raw FastQC reports are
  the pipeline's own, on the whole files (`build_qc_assets.py`).
- **Salmon on the class route** (decision 6, "strandedness not explained"):
  one counting command with `--libType A`, which lets Salmon find the type
  itself; the strand check (`--skipQuant`) becomes an optional step and its
  Microscope scene an Advanced page. This changes ADR-0007 decision 1 for the
  class route only: the strand check stays in the game, for after class.
- **Salmon's warnings are kept** as the real tool prints them, including the
  one about GENCODE's long transcript names (F-TOOL-009): the recording uses
  the transcript file exactly as students download it.
- **Pipeline replay:** processes and tags follow the real run with GENCODE:
  biotype QC is skipped with the pipeline's real warning (GENCODE has
  `gene_type`, not `gene_biotype`), forward and reverse bigWigs are made for
  the stranded reads, and the Salmon index for the strand check is built
  inside `FASTQ_SUBSAMPLE_FQ_SALMON`.

## Consequences

- **A Reality Card is mandatory** at the end of the story: the drug, the
  experiment and the data are invented; the pathway is real; in real melanoma
  cells one EGFR blocker was not enough; a BRAF blocker plus an EGFR blocker is
  an approved pair in BRAF V600E colorectal cancer.
- Golden rule 2 becomes: never present simulated results as measurements;
  simulated data are produced only by the documented generator and are
  labelled in the game.
- Everything derived from airway must be rebuilt: scenario packs, tool
  recordings, FASTQ heads, FastQC reports, pipeline log fixtures, facts
  (F-QC-004, F-TRIM-007/008/009/010, F-FASTQ-003 and others describe airway
  reads), quizzes that quote airway numbers, the Act I question and the
  positive-control genes of Act IV.
- Teaching points that relied on quirks of the real airway reads (adapter
  dimers, the 12 bases removed by the authors) disappear; the simulated reads
  are cleaner. New ones must come from what the real tools report on the new
  reads.
- The batch artefact (Kit A / Kit B) stays a documented addition at the count
  level, as in ADR-0003.
- Science, pedagogy and lore reviews are needed for the whole rewrite.
