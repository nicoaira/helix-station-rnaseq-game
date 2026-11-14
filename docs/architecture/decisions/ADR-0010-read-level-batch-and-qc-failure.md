# ADR-0010 — The kit effect in the reads, replicates, and a tube that fails QC

- Status: **ACCEPTED** (the instructor's request of 2026-11-13: "Add these features to have batch effect
  and to make the reads more realistic. I also want that one of the samples must be excluded because of QC
  problem (the student should figure it out by seeing the qc and we shouldnt allow them to proceed using
  that sample). We could add more samples if necessary to make it better. Also consider having less number
  of cell lines (for example, we could have 2 cell lines and 2 samples of each condition for each cell
  line ...). Take the decisions on your own.") The decisions below are the author's, as asked.
- Changes ADR-0003 (the Kit B artefact added to the counts), ADR-0009 (four lines, one dish per condition)
  and ADR-0007 decision 1 (the practice sample). ADR-0009's other decisions stand.

## Context

Until now the kit (batch) effect was added to the pipeline's counts by the scenario builder: a log2 shift
per gene for the Kit B tubes, then Poisson resampling. The reads, the FastQC reports and everything the
pipeline reported knew nothing of the kits, and the QC table of the game showed made-up numbers for
mapping and duplication. The simulated reads were also cleaner than real ones: no random-hexamer bias, no
GC bias, no 3' bias, no PCR duplicates.

## Decision

1. **Two cell lines, two cultures of each condition** (HM27, HM41 × sensitive, resistant × 2): still eight
   tubes, so the bench, the tube split and the four design formulas keep their shape; the replicates add
   the idea of biological replicates, and `line` stays a blocking factor. Tube order: line, condition,
   culture (`HM27_sensitive_rep1` … `HM41_resistant_rep2`). Indexes UDI0001–UDI0008 in tube order.
2. **Every tube is made into a library twice, once per kit** (16 libraries). The kits differ in the reads
   themselves, through the new library biases of rnaseq-readsim 0.2.0: Kit A favours fragments of
   intermediate GC content mildly, Kit B prefers AT-rich fragments, makes shorter inserts and fewer
   distinct molecules (more duplicates), and captures each gene a little differently (a gene-specific
   efficiency, log2 SD 0.35, the same in every Kit B library). Both kits have random-hexamer bias and a
   slight 3' bias. Settings: `app/tools/dataset-sim/simulate_dataset.py` (`KITS`).
3. **One nf-core/rnaseq run per kit** (the eight Kit A libraries, then the eight Kit B libraries;
   `use_rustqc: true`, the instructor's instruction). The scenario builder takes, for every tube split the
   game allows, the counts of each tube's kit library: no count-level artefact any more. FastQC reports,
   read previews, file sizes and the MultiQC numbers of the QC table follow the split the same way.
4. **Tube 1 always goes to Kit A.** Its first 200,000 read pairs are the practice files of the by-hand
   stations, recorded once (`capture_manual.py`). Fixing it halves the splits to 35 (4 + 4 with tube 1 in
   Kit A) without losing a kind of design: every split has its mirror image with the kits swapped.
5. **Tube 6 (`HM41_sensitive_rep2`) fails QC, with either kit.** In the story its cells waited a night
   on a bench on Earth before they were frozen for the trip (world bible §2): degraded RNA after poly(A) selection gives a strong 3' bias, short inserts (adapter
   in the reads), low complexity (duplicates) and about half the reads. Of the FastQC modules, only Adapter
   Content fails for it alone (the healthy files also flag duplicates and the first bases). The players find it at the QC Observatory (a question on the
   reports); the Flow Engine refuses a samplesheet that lists it (and one that leaves out a tube that
   passed); the analysis uses seven samples. The Act I RIN decision, which named tube 6 in advance, becomes
   a hypothetical (the Earth team sent no RIN values); the QC Observatory explains what happened to tube 6
   after the discovery.

## Consequences

- The batch effect is real tool output end to end: students can see the kits differ in the FastQC reports
  (GC, duplicates, adapter content) and in the QC table, before the PCA.
- The pipeline replay lists seven samples; the samplesheet task now asks to add a row and remove one.
- The QC table of Acts III–IV shows the pipeline's own MultiQC numbers (GC, duplicate pairs, unique
  mapping) of each analysed tube's kit library; it no longer reacts to the PCR-cycle choice.
- Every number quoted from the second-version data (genes kept, significant genes, practice-run numbers)
  must be refreshed from the new runs; the facts ledger, the course map and the world bible change with
  them.
- Pilot (4 M read pairs per library, Salmon only): the failed tube was the clear outlier; the design held.
- Full runs (2026-11-13/14, one nf-core/rnaseq 3.27.0 run per kit, 4 h 40 min and 4 h 27 min): Kit B's files
  hold less GC (42% against 46%), more reads with adapter (43% against 37.5%, Trim Galore) and more duplicates
  (Picard 17% against 10%); tube 6 alone fails Adapter Content (FastQC) and has 68% duplicates, a 5'-3' bias of
  0.52 (Kit A) / 0.53 (Kit B) and about 14 million read pairs. With every tube in Kit A, `~ line + condition` finds 2,819 genes on
  13,780 kept, all 53 signature genes among them; in the crossed split 170 the kit in the formula raises the
  genes found from 631 to 2,529; the blocked split 240 cannot fit `~ line + batch + condition`; the confounded
  split 204 finds 5,885 with `~ condition`, mostly kit, and its enrichment tells another story (facts F-SIM-004,
  F-SIM-009, F-SIM-010).
- Leaving tube 6 out makes some 4 + 4 splits lopsided among the seven analysed tubes (three resistant tubes in
  Kit B and none of the sensitive ones: masks 108, 172, 228, 232). There the kit nearly follows the condition,
  as in the Haste Lab split; the packs show it as it is.
