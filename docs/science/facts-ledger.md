# Facts ledger — scientific ground truth for all content

> Status: **v0.34** (2026-12-02, ADR-0026 H: F-TOOL-015 (counting from STAR's BAM needs no
> transcript FASTA) added; F-TOOL-005, F-TOOL-006, F-TOOL-009 and F-QUANT-008 updated. Checked
> against Salmon 2.7.0's help, the pipeline's module and config, and three real runs. Author's
> reading, not yet reviewed.)
> v0.33 (2026-12-01, ADR-0028: F-SIM-014 (from the pipeline's count table to
> `de/gene_counts.tsv`) added, proposed and verified by the science review of ADR-0028.)
> v0.32 (2026-12-01, the trainees build Salmon's index (instructor's decision): F-IDX-009
> (building Salmon's index) and F-IDX-010 (using it: selective alignment; for a read pair the score
> threshold applies to each mate) added; F-IDX-006 (95 s) and F-IDX-008 updated; Srivastava_2020,
> Almodaresi_2018, Khan_2021 and Pibiri_2022 added to `references.bib`; verification method [code]
> added. Checked against the papers, Salmon 2.7.0's help and source, piscem-rs 0.10.0, the recorded
> build and the course's toy build. Author's reading, not yet reviewed.)
> v0.31 (2026-12-01, the Oracle's pages on sequencing depth and size factors: F-DE-016
> (sequencing reads a sample of the library), F-DE-017 (the median of ratios), F-DE-018 (the design
> formula) and F-DE-019 (reading `summary(res)`) added; Anders_2010 added to `references.bib`. Checked
> against Anders_2010, Love_2014, the DESeq2 1.42.1 vignette and help pages, and a run of
> `estimateSizeFactorsForMatrix`. Author's reading, not yet reviewed.)
> v0.30 (2026-11-27, ADR-0018's science review fixed: DESeq2 fits the Sieve's table and
> the enrichment's background is the Sieve's list. F-SIM-004 re-read from the regenerated packs
> (14,006 genes, 2,694 at padj < 0.05); F-SIM-006 names the intro's own filter; F-ENRICH-002 and
> F-DA-003 updated earlier the same day. Author's reading, not yet re-reviewed. v0.29 and v0.30 were
> numbered v0.27 and v0.28 on the `single-route` branch, renumbered when it was merged into `dev`.)
> v0.29 (2026-11-27, ADR-0018 and its science review: F-DA-002 and F-DA-003 updated for
> the run recorded again with the Sieve's filter, F-DA-003 with the decimal-versus-rounded difference
> (13,851 against 13,867 genes); F-DE-011 gains the Wald default; F-DE-015 (shrunken fold changes) and
> F-ENRICH-004 (GSEA, verification pending) added; Subramanian_2005 added to `references.bib`.
> Author's reading, not yet re-reviewed.)
> v0.28 (2026-11-27: F-FASTQ-004 (a paired-end sample gives two FASTQ files, Read 1 and Read 2, with the
> pairs in the same order) and F-FASTQ-005 (why the offset is 33, and Phred's table computed from the first read of
> HM27_sensitive_rep1_1) added for the Lumen's new questions and Phred's lesson; checked against Cock_2009 (Europe PMC
> full text), Illumina's FASTQ help page, the Trim Galore docs and the recorded reads. Author's reading, not yet
> reviewed.)
> v0.27 (2026-11-27: F-TOOL-012 (`ls`, `head`, `wc`), F-TOOL-013 (`zcat`) and F-TOOL-014 (the
> pipe `|`) added for the manuals of the FASTQ inspection computer; checked against the GNU Coreutils, Gzip and
> Bash manuals, the tools' `--help` on Ubuntu 24.04 and runs in bash 5.2.21. Author's reading, not yet reviewed.)
> v0.26 (2026-11-26: F-TRIM-013 extended with Trim Galore's "Unpaired R1/R2 kept" lines, which
> count reads that are not written without `--retain_unpaired`; checked against trimgalore.com and the
> `trimgalore.run` recording. Author's reading, not yet reviewed.)
> v0.25 (2026-11-26, ADR-0021: F-SIM-013 (the keepers' runs are the full run's outputs, edited to
> the typed command), F-TRIM-013 (`_val_`: validated pairs), F-ALIGN-002 (SAM alignment lines, CIGAR),
> F-ALIGN-003 (STAR's tags and MAPQ), F-TOOL-011 (`samtools view`) added. Checked against SAMv1 of 12 Aug
> 2025, SAMtags of 9 Sep 2024, the STAR 2.7.11b manual, trimgalore.com and the recordings. Author's
> reading, not yet reviewed.)
> v0.24 (2026-11-26: the practice run recorded again at 2,000,000 read pairs, the pilot depth of
> ADR-0020; F-TRIM-007, F-TRIM-008, F-TRIM-009 and F-TOOL-006 re-read from it. Author's reading, not yet
> reviewed.)
> v0.23 (2026-11-26: F-SIM-004, F-SIM-005 and F-SIM-006 re-read from the scenario packs and
> `dataset-intro.json` rebuilt on run_v4b's count tables; they still quoted the 2026-11-14 version-3 runs. The
> depth example is now PGK1, picked by the same rule. Science review the same day (refit of the truth fit,
> MultiQC tables): numbers confirmed; F-SIM-004's calls without an imposed change described exactly,
> F-SIM-006's gene set stated, F-SIM-010's Kit B adapter range 51.2% (not 51.3%), F-QC-007 sourced from run_v4b
> and the Qualimap documentation quoted.)
> v0.22 (2026-11-26: the full-run figures of F-SIM-010, F-SIM-012 and F-QC-007 re-read from
> nf-core/rnaseq 3.27.0 run again on the current reads (run_v4b, both kits); the "reads before fed2aeb" caveat
> removed. The full runs now quality-trim 6.8% of bases, like the practice recording (F-TRIM-009). Author's
> reading, not yet re-reviewed.)
> v0.21 (2026-11-25: F-SIM-009, F-TRIM-009 and F-TOOL-006 re-read from the current reads and practice
> recording (commit fed2aeb re-simulated the reads with a new quality profile); the full-run figures of F-SIM-010,
> F-SIM-012 and F-QC-007 marked as describing the reads before fed2aeb, until nf-core/rnaseq is run again on the
> current reads; F-TRIM-008's and F-TOOL-006's commit reference corrected. Author's reading, not yet re-reviewed.
> The version-3 files cited below as sources or checks (the `out_v3`, `run_v3` and `pilot_v3` folders of the
> 2026-11-14 runs) were deleted on 2026-11-25, by the instructor's decision, to make room for that new run; the
> figures citing them can no longer be re-read from those files).
> v0.20 (2026-11-25: F-SIM-012 and F-TRIM-012 added; F-SIM-009, F-SIM-010, F-QC-007, F-TOOL-006 and
> F-TRIM-007/008/009 refreshed from the realistic-reads recordings; F-TRIM-011, F-QUANT-006 and F-QC-010 extended after the
> science review of the single-route changes, items 1–9 of `docs/pedagogy/single-route-review.md` (science-reviewer,
> 2026-11-25). F-SIM-012 and the refreshed figures are the author's, read from the recordings, not yet re-reviewed).
> v0.19 (2026-11-25: F-TRIM-011, F-QUANT-006 and F-QC-010 added for the single content route, items 5, 7 and 9
> of `docs/pedagogy/single-route-review.md`; science review pending).
> v0.18 (2026-11-25: F-LIB-023 added for fragment-specific PCR amplification bias).
> v0.17 (2026-11-24: F-TOOL-002 extended with the real Trim Galore run that names the adapter with `--adapter`).
> v0.16 (2026-11-24: F-QC-009 extended with the colour of FastQC's whiskers, read in its source and by the science reviewer).
> v0.15 (2026-11-23: F-SEQ-009 added for the bridge-amplification steps of the sequencing Microscope).
> v0.14 (2026-11-23: F-BIO-003 expanded and F-BIO-010 added for the BRAF Microscope).
> v0.13 (2026-11-14: version-3 data, ADR-0010 — F-SIM-001/004/005/006/009/010, F-FASTQ-003,
> F-TRIM-007/008/009, F-TOOL-006, F-IDX-005/006 and F-QC-005 refreshed from the two kit runs and the new practice
> recording; F-SIM-007/008 for the new tube names; F-TOOL-010 marked as checked on the second-version files).
> v0.12 (2026-11-13: science review of the re-recording — F-TOOL-010, F-NF-007, F-QC-005 added; F-REF-004,
> F-LIB-004, F-SIM-006, F-SIM-009 amended.
> v0.11 2026-11-13: stations re-recorded on the simulated reads and GENCODE release 50 — F-FASTQ-003,
> F-REF-002/004, F-IDX-004/005/006, F-TRIM-007/008/009, F-TOOL-006/009 rewritten, F-LIB-004 extended, F-TRIM-010 marked.
> v0.10 2026-11-13: numbers of the second-version data run — F-SIM-004/005/006 filled, F-SIM-001
> verified, F-SIM-009 added.
> v0.9 2026-11-13: review fixes — science review of the story commit: F-BIO-003/004 and F-DE-014 verified;
> F-BIO-005, F-SIM-001/002/003/007, F-CLIN-001…004 amended; F-BIO-006/007/008, F-SIM-008, F-SEQ-008 and
> F-LIB-020 added; facts that describe the airway data marked; F-REF-002 notes release 50.
> v0.8 2026-11-13: simulated dataset, ADR-0009 — F-BIO-003/004/005, sections SIM and CLIN added; F-BIO-002, F-DE-007/009/010 retired; numbers marked [TBD] wait for the data run. v0.7 2026-11-12: F-TRIM-009/010, quality check of the trimmed reads; F-REF-004; F-FASTQ-003; F-QC-004 and F-TRIM-006 amended. v0.6 2026-11-12, reference download and differential abundance by hand, ADR-0007 §7:
> F-REF-002/003, F-IDX-008, F-DE-011/012/013, F-ENRICH-001 verified, F-ENRICH-002/003, section DA.
> v0.5 2026-11-11, manual-first pipeline, ADR-0007: sections IDX and TOOL added,
> F-TRIM-008, F-NF-006; all from tool help texts, the pinned pipeline code and real runs of
> `app/tools/manual-capture`. v0.4 2026-11-09, science review of the theory scenes: F-LIB-016/017/018,
> F-TRIM-007, F-QC-004 added; F-SEQ-007, F-QUANT-005, F-DE-010 amended. v0.3 2026-11-09:
> theory scenes — F-BIO-001/002, F-LIB-014/015,
> F-SEQ-007, F-DE-009/010, F-QUANT-005, F-TRIM-005/006 added; v0.2 2026-11-08: science-review
> fixes, F-LIB-013, F-TRIM-004, F-QUANT-004, F-NF-005). Every player-facing claim cites one of these
> IDs. Add facts only through the `rnaseq-science-check` skill. Citation keys
> refer to `docs/science/references.bib` (DOIs Crossref-verified 2026-11-08).
> Verification methods: **[lit]** source checked via Crossref + read by the
> research agent; **[vendor]** Illumina document read; **[run]** executed by
> us (see linked research note); **[pipeline]** pinned nf-core/rnaseq 3.27.0
> code/docs; **[help]** the tool's own `--help` text, read in the container
> of the version the pipeline uses (for R packages: the installed help page);
> **[code]** the tool's source code read at the tag of the version used;
> **[pipeline-da]** nf-core/differentialabundance 2.0.0 docs and schema at its tag; **[data]** recomputed
> from a public dataset; **[web]** a database or web lookup (an absence is dated). Anything marked [UNVERIFIED] must not ship to students.

Format: **ID — title.** Statement. *Simplify:* allowed novice wording.
*Avoid:* misconception. *Source.* *Verified.*

## BIO — the biological question

- **F-BIO-001 — Same genes, different amounts.** The cells of one donor carry
  the same genes; how many mRNA copies each gene makes depends on cell type
  and conditions, and RNA-seq estimates these levels by sequencing and counting
  fragments of the RNA. *Simplify:* "Same genes, different amounts of each
  RNA." *Avoid:* "The treatment changes the genes (the DNA)." *Source:*
  Wang_2009; Stark_2019. *Verified:* [lit] 2026-11-09.
- **F-BIO-002 — The glucocorticoid receptor.** *Retired 2026-11-13 (no dexamethasone in the game any more).* Glucocorticoids act through the
  glucocorticoid receptor (GR), a ligand-dependent transcription factor.
  Without hormone, GR sits mostly in the cytoplasm; hormone-bound GR moves into
  the nucleus and induces or represses the transcription of many genes.
  *Avoid:* "Dexamethasone changes the DNA sequence." *Source:* Oakley_2013
  (abstract; full text PMC4084612). *Verified:* [lit] 2026-11-09.

- **F-BIO-003 — BRAF V600E keeps the growth signal on.** BRAF is a kinase
  in the chain RAS → RAF → MEK → ERK that tells a cell to divide. The V600E
  mutation makes BRAF active on its own, without a signal from RAS; it is
  common in melanoma. The mutation disturbs interactions that stabilise the
  inactive kinase conformation. Davies_2002 and Wan_2004 use V599E, the
  original numbering of the same change. BRAF inhibitors (vemurafenib,
  dabrafenib, encorafenib) block the mutant enzyme, and ERK activity falls in
  cells with mutant BRAF. *Simplify:* "BRAF V600E is a switch stuck on; the
  drug switches it off." A shift in the drawn outline can represent the
  mutation. *Avoid:* "The drug repairs the mutation." *Source:*
  Davies_2002 (doi:10.1038/nature00766: elevated kinase activity; "RAS
  function is not required for the growth of cancer cell lines with the V599E
  mutation"); Wan_2004 (doi:10.1016/S0092-8674(04)00215-6, kinase activation);
  Lito_2012 ("BRAF(V600E) activation is Ras independent");
  Poulikakos_2010 (RAF inhibitors "inhibit ERK signalling in cells with mutant
  BRAF"); Chapman_2011 (doi:10.1056/NEJMoa1103782; vemurafenib, a survival
  trial); Long_2014 (dabrafenib); Kopetz_2019 (encorafenib). *Verified:*
  [lit] 2026-11-23 (Wan_2004, abstract);
  [lit] 2026-11-13 science reviewer (abstracts); abstracts re-read by the
  author 2026-11-13; Chapman_2011 also full text, research agent 2026-11-12.
- **F-BIO-004 — The bypass: EGFR → RAS → CRAF.** A growth factor bound to
  EGFR switches on RAS. Active RAS brings RAF proteins together in pairs
  (dimers; for example CRAF with BRAF or with CRAF), and a pair activates MEK
  and then ERK. In BRAF V600E melanoma cells RAS activity is low and the
  mutant BRAF works alone (as a monomer); BRAF inhibitors block mutant BRAF
  working alone far better than RAF working in pairs, so a cell with active
  EGFR, and hence active RAS, can pass the growth signal around the blocked
  BRAF. In BRAF V600E colorectal cancer cells, ERK came back after
  vemurafenib through EGFR-driven activation of RAS and CRAF, and combined RAF
  and EGFR inhibition blocked this (Corcoran_2012); BRAF inhibition causes a
  rapid feedback activation of EGFR, and EGFR blockers act together with the
  BRAF blocker (Prahallad_2012). *Simplify:* "EGFR opens a side road around
  the blocked BRAF." *Avoid:* "EGFR switches BRAF V600E back on"; "the drug
  stopped binding BRAF". *Source:* Poulikakos_2010 (doi:10.1038/nature08902:
  RAS-dependent CRAF–CRAF and CRAF–BRAF dimers); Lito_2012
  (doi:10.1016/j.ccr.2012.10.009: BRAF V600E "signals as a
  RAF-inhibitor-sensitive monomer"; RAF-inhibitor-resistant dimers); Yao_2015
  (doi:10.1016/j.ccell.2015.08.001: "RAF inhibitors effectively inhibit mutant
  monomers, but not dimers"); Poulikakos_2011 (doi:10.1038/nature10662:
  "Activated RAS promotes dimerization of members of the RAF kinase family");
  Hatzivassiliou_2010 (doi:10.1038/nature08833: in KRAS-mutant and RAS/RAF
  wild-type tumours, RAF inhibitors "activate the RAF-MEK-ERK pathway in a
  RAS-dependent manner"); Corcoran_2012 (doi:10.1158/2159-8290.CD-11-0341) for the RAS/CRAF
  reactivation; Prahallad_2012 (doi:10.1038/nature10868) for the EGFR
  feedback. *Verified:* [lit] 2026-11-13 science reviewer (abstracts);
  abstracts re-read by the author 2026-11-13; Corcoran_2012 and
  Prahallad_2012 also by the research agent 2026-11-12 (author manuscripts).
- **F-BIO-005 — Melanocyte genes.** SOX10 and MITF are transcription factors
  that drive the melanocyte (pigment cell) programme; PMEL and TYR are genes of
  pigment making. In BRAF-inhibitor-resistant melanoma lines derived in the
  laboratory these genes often fall while the cells take on another state
  (dedifferentiation); in patients this is one route among several. In
  Sun_2014, suppressing SOX10 activated TGF-β signalling, which raised EGFR and
  PDGFRB, and these receptors conferred resistance to BRAF and MEK inhibitors;
  knocking down MITF alone did not raise EGFR (F-BIO-006). *Simplify:* "The
  resistant cells look less like pigment cells." *Avoid:* "Losing
  pigment-making genes (PMEL, TYR) causes the resistance." *Source:* Tsoi_2018
  (doi:10.1016/j.ccell.2018.03.017); Muller_2014 (doi:10.1038/ncomms6712);
  Hugo_2015 (GEO GSE65185); Sun_2014 (doi:10.1038/nature13121). *Verified:*
  [lit][data] research agent 2026-11-12; Sun_2014 abstract 2026-11-13 (the
  MITF knockdown is in the full text: science reviewer 2026-11-13).
- **F-BIO-006 — Losing SOX10 can raise EGFR in melanoma.** In Sun_2014, 6 of
  16 melanomas that had become resistant to BRAF or MEK inhibitors had
  acquired EGFR expression. In a short-hairpin RNA screen, suppressing SOX10
  activated TGF-β signalling and so raised EGFR and PDGFRB, which conferred
  resistance to BRAF and MEK inhibitors; knocking down MITF alone did not
  raise EGFR. SOX10 loss and/or TGF-β activation was found in 4 of the 6
  EGFR-positive patient samples. Without the drug, EGFR-high cells grew slowly;
  with it they were enriched, and this reversed when the drug was stopped.
  *Simplify:* "Losing SOX10 is one way melanoma cells come to make more
  EGFR." *Avoid:* "Blocking SOX10 would help": losing SOX10 is what raises
  EGFR. *Source:* Sun_2014 (doi:10.1038/nature13121; abstract; the MITF
  knockdown in the full text). *Verified:* [lit] 2026-11-13 (abstract read by
  the author; full-text detail from the science reviewer 2026-11-13 and the
  research agent's reading of the author manuscript 2026-11-12).
- **F-BIO-007 — How much EGFR decides the bypass.** Melanoma cells usually
  express little EGFR, so blocking BRAF V600E does not trigger the EGFR
  feedback seen in colorectal cancer; ectopic EGFR in melanoma cells "is
  sufficient to cause resistance to PLX4032" (vemurafenib) (Prahallad_2012).
  BRAF V600E colorectal cancer cells, which carry more active EGFR than BRAF
  V600E melanomas, reactivate ERK through EGFR, RAS and CRAF within a day of
  vemurafenib (P-ERK back by 24 hours; Corcoran_2012): this resistance is
  intrinsic, present from the start. In melanoma cells, BRAF V600E signals as
  an inhibitor-sensitive monomer; RAF inhibition relieves ERK-dependent
  feedback, Ras-GTP rises and inhibitor-resistant RAF dimers form, whose
  signal stays sensitive to MEK inhibitors (Lito_2012; Yao_2015).
  *Simplify:* "Cells with a lot of EGFR can switch the bypass on; melanoma
  cells usually have little." *Avoid:* "The colorectal escape comes after
  weeks": it comes within hours to a day; the story's weeks-long resistance
  is acquired. *Source:* Prahallad_2012 (abstract); Corcoran_2012 (abstract;
  "by 24 hours" in the full text, PMC3308191); Lito_2012; Yao_2015.
  *Verified:* [lit] 2026-11-13 (abstracts and the Corcoran_2012 passage read
  by the author).
- **F-BIO-008 — The two roads meet at MEK.** BRAF and CRAF are both RAF
  kinases that phosphorylate MEK, so the normal road (BRAF V600E → MEK → ERK)
  and the side road (EGFR → RAS → CRAF → MEK → ERK) share MEK and ERK. In
  BRAF V600E melanoma cells, the ERK signal that returns through RAF dimers
  after a RAF inhibitor is "RAF inhibitor resistant, and MEK inhibitor
  sensitive", and combined inhibition deepened the block of the ERK pathway
  (Lito_2012). BRAF + MEK inhibitor pairs were tested in patients to prevent
  or delay the resistance seen with a BRAF inhibitor alone, and they improved
  progression-free survival (Long_2014; Larkin_2014; F-CLIN-004). This is one
  reason the pairs are used. *Simplify:* "Both roads pass through MEK; that is
  why real patients get a MEK blocker with the BRAF blocker." *Avoid:* "A
  BRAF + MEK pair stops resistance for good": resistance still develops, and
  in Sun_2014 EGFR and PDGFRB conferred resistance to BRAF and MEK inhibitors.
  *Source:* Lito_2012 (abstract; "MEK phosphorylation by RAF" in the full
  text, PMC3713778); Corcoran_2012 (full text: BRAF V600 mutations lead to
  "phosphorylation of MEK and ERK kinases"); Poulikakos_2010 (CRAF in RAF
  dimers drives ERK signalling); Long_2014; Larkin_2014 (abstracts: combined
  BRAF and MEK inhibition to prevent or delay resistance). *Verified:* [lit]
  2026-11-13, each sentence checked against these abstracts and the two
  full-text passages by the author ("this is why" softened to "one reason":
  the trial abstracts give the rationale, not the mechanism).


- **F-BIO-009 — EREG and HBEGF are growth factors that switch EGFR on.**
  Seven ligands bind and activate EGFR: EGF, TGFA, HBEGF, BTC, AREG, EREG and
  EPGN. HBEGF is a high-affinity ligand, EREG a low-affinity one. *Simplify:*
  "EREG and HBEGF are growth factors that switch EGFR on." *Avoid:* "More
  ligand mRNA proves that EGFR is active." *Source:* Singh_2016 (abstract).
  *Verified:* [lit] 2026-11-22 (science-reviewer, abstract read on Europe PMC).

- **F-BIO-010 — ERK can increase expression of genes involved in cell division.**
  Active ERK can phosphorylate nuclear gene regulators, including Elk-1.
  Experiments in fibroblasts found that sustained ERK activity supports
  cyclin D1 expression in G1. *Simplify:* "ERK signals to proteins in the
  nucleus that turn up genes for cell division." *Avoid:* "ERK binds the
  DNA to turn on every gene for division." *Source:* Gille et al. (1995,
  PMID 7889942) and Weber et al. (1997, doi:10.1042/bj3260061).
  *Verified:* [lit] 2026-11-23 (primary study abstracts).

## SIM — the game's simulated dataset (ADR-0009)

- **F-SIM-001 — The game's data are simulated.** The story is invented: a new
  drug, HXS-6014, blocks BRAF V600E; in melanoma cell lines it stopped the
  growth, and after some weeks the cells grew again. The game's experiment
  (ADR-0010) uses two lines, HM27 and HM41: two cultures of the sensitive
  cells and two of the resistant cells per line, all grown with the drug
  (eight tubes). Also part of the story, not a measurement: the drug still
  binds BRAF in the resistant cells, and their DNA shows no new mutation.
  Expression: a common baseline from three published melanoma lines grown
  without drug (GEO GSE65185); HM27 and HM41 each keep one real line's
  pattern of differences (M229, M238), brought closer together; the two
  cultures of a line and condition differ by culture noise (log2 SD 0.15 per
  gene). On top: the signature (F-SIM-003) and random changes without a
  common theme; the genes of the GO terms the story's enrichment rests on are
  kept out of the random changes (`protected_genes.tsv`). Reads: every tube
  simulated as a Kit A and a Kit B library by rnaseq-readsim 0.2.0 with
  library biases (random-hexamer bias, GC preference, a slight 3' bias
  setting not visible in the 5'-3' bias metric, limited distinct molecules; Kit B also a gene-specific capture efficiency),
  reverse-stranded, 2 × 100 bases, 23.0–27.9 million read pairs per healthy
  library; tube 6 damaged (F-SIM-010). Each kit's eight libraries processed
  by the real nf-core/rnaseq 3.27.0 (`use_rustqc: true`); everything
  downstream is real tool output. *Simplify:* "The experiment and the reads
  are invented; the tools, the genes and the pathway are real." *Avoid:*
  "These are measurements from a real lab." *Source:*
  `app/tools/dataset-sim/README.md`; ADR-0009; ADR-0010. *Verified:* [run]
  2026-11-14 (simulation; both kit runs completed, 2026-11-13 23:45 to
  2026-11-14 08:53).
- **F-SIM-002 — HXS-6014 is an invented code.** The code had no record in
  PubChem (name lookup), ChEMBL (exact name), ClinicalTrials.gov (0 studies)
  or a web search on 2026-11-12. Rechecked 2026-11-13: PubChem name lookup
  "NotFound" ("No CID found"), ClinicalTrials.gov 0 studies, Europe PMC 0
  hits for "HXS-6014". This shows it is not a published compound, not that no
  company uses it internally. *Verified:* [web] 2026-11-12; 2026-11-13
  (science reviewer; repeated by the author the same day).
- **F-SIM-003 — The signature's directions are real on average; its sizes are
  tidied.** 27 genes go up and 26 down in the simulated resistant cells. Each
  moves in the direction seen, on average, in three published
  vemurafenib-resistant melanoma sub-lines against their parental lines
  (M229R5, M238R1, SKMel28R1; GSE65185, Hugo_2015): for example EGFR, AXL and
  PDGFRB up; SOX10, MITF and PMEL down. Several genes rest on one sub-line
  (log2 changes in the three sub-lines): EREG 0.0 / 0.0 / +4.0, with a
  parental FPKM of about 0; HBEGF −0.5 / +3.4 / +1.7; GPR143 +0.2 / +0.8 /
  −5.7; OCA2, TRPM1, SLC45A2, ITGA1, TGFB1 and MYO5A reach 2-fold in one
  sub-line only. The basis compares the resistant sub-lines on drug (PLX) with
  the parental lines in DMSO, while the game compares sensitive and resistant
  cells both on drug, so acute drug effects are not modelled. The genes were
  chosen so that EGFR signalling leads the enrichment; in the real sub-lines
  wound-healing and TGF-β terms lead and the EGFR term ranks about 400th. The
  sizes are tidied and the same in every line (plus small noise). *Avoid:*
  "Every resistant melanoma does this": real tumours vary, and the EGFR switch
  is a minority event in patients (EGFR gained in 6 of 16 post-treatment
  biopsies in Sun_2014). *Source:* `app/tools/dataset-sim/signature.tsv`,
  `check_basis.R`; Hugo_2015 (doi:10.1016/j.cell.2015.07.061); Sun_2014
  (doi:10.1038/nature13121). *Verified:* [data] 2026-11-12; per-sub-line
  values, the drug/DMSO comparison and the enrichment ranks from the science
  reviewer's recomputation, 2026-11-13.
- **F-SIM-004 — What the reference analysis finds.** DESeq2 1.42.1 `~ line +
  condition` on the pipeline's gene counts of the seven tubes that passed QC,
  every tube with its Kit A library (no batch; counts rounded; sensitive as
  reference): 14,006 of 78,733 genes pass the Sieve's rule in that table
  (≥ 10 counts in ≥ 3 of the 7 samples, as students apply it); 2,694 have
  padj < 0.05 (1,358 up, 1,336 down), 542 of them also |log2FC| > 1 (268
  up, 274 down). log2 fold change (padj): EGFR +3.78 (1e-151), EREG +2.92
  (9e-81), HBEGF +2.30 (4e-63), AXL +1.83 (7e-60), SOX10 −4.02 (4e-208),
  MITF −2.68 (1e-97), PMEL −5.12 (padj reported as 0: below the smallest
  number R stores; the game shows "<1e-300"). The design `~ condition`,
  which ignores the pairing by line, finds 1,200. All 53 signature genes are
  found, in their direction. 58 of the 2,694 (2.2%) have no imposed change
  (imposed log2FC 0; 57 of kind none, 1 protected); their simulated cultures
  still differ by chance (culture noise), in the direction DESeq2 reports. 40
  more (1.5%) are genes the simulation gave no reads (absent from
  `genes_truth.tsv`; 27 pseudogenes, 6 lncRNAs, 4 protein-coding, 3 other):
  their counts are reads simulated from other genes that Salmon assigned to
  them, and some have extreme log2 fold changes (TAF9P2 −10.8). Enrichment
  with the students' rules (the Sieve's genes as background): in 30 or more of
  the 35 tube splits, with each design that fits, the top GO terms by fold are
  "epidermal growth factor receptor signaling pathway" (up) and
  "developmental pigmentation" (down) (`~ condition` 31 of 35, `~ line +
  condition` 30 of 35, `~ batch + condition` 34 of 34, `~ line + batch +
  condition` 33 of 33); in the splits where the kit almost follows the
  condition (masks 108, 172, 204, 228, 232) `~ condition` and `~ line +
  condition` show other terms in at least one list ("sterol transport" or
  "organic hydroxy compound transport" up; "melanin biosynthetic process"
  down) or none. Until 2026-11-27 the reference kept the genes that passed
  with either kit (14,171) and found 2,693; ADR-0018, "Science review".
  Replaces F-DE-007. *Source:* `app/tools/scenario-builder/build_scenarios.R`
  (`truth.json`, `alloc_*.json`); the counts by kind from `genes_truth.tsv`
  (`dataset-sim/out_v4`); gene types from the GENCODE v50 GTF. *Verified:*
  [run] 2026-11-27 (count tables of run_v4b; the builder's truth fit
  reproduced, 2,694 genes, by the author; the same script with the old filter
  gives back every number of the 2026-11-26 entry).
- **F-SIM-005 — Introduction examples.** Means of DESeq2-normalised counts
  (the seven analysed tubes, Kit A libraries, `~ line + condition`),
  sensitive → resistant: EGFR 193 → 2,646 (log2FC +3.78), PMEL 4,833 → 114
  (−5.12), SDHB 2,654 → 2,591 (+0.03, padj 0.96: the unchanged gene, chosen
  by rule among 13 common reference genes as the one with the smallest change
  at a similar count level). Replaces F-DE-009. *Source:*
  `app/tools/scenario-builder/build_intro.R` (`dataset-intro.json`).
  *Verified:* [run] 2026-11-26 (count tables of run_v4b).
- **F-SIM-006 — Sequencing depth of the simulated libraries.** Read pairs
  counted on the 14,171 genes the intro keeps (`build_intro.R`: ≥ 10 counts
  in ≥ 3 samples with either kit; the reference fit now uses the Sieve's
  rule, F-SIM-004), Kit A libraries of the seven analysed
  tubes: 20.8–25.1 million (HM27_resistant_rep2 20,788,211 to
  HM41_resistant_rep2 25,118,693); DESeq2 size factors 0.894–1.100. The depth
  example uses the two cultures of the same line and condition with the
  largest difference (HM27_resistant_rep1 24,060,076, size factor 1.036;
  HM27_resistant_rep2 20,788,211, 0.894) and PGK1, picked as a clear example
  (of the reference genes without evidence of change, the one whose
  normalised counts agree best in these two samples): raw 39,961 and 36,262,
  normalised 38,589 and 40,567. With depths this close, random noise is as
  large as the depth effect in many genes; the scene says the gene was
  picked. PGK1 carries no imposed change between conditions
  (`genes_truth.tsv`: kind none, imposed log2FC 0); the simulation gave the
  second culture slightly more of it (abundance 423.5 and 443.2), about the
  5% by which its normalised count is higher (log2: raw +0.14 = depth +0.21,
  culture −0.07). Among the 6,239 genes with padj > 0.5, baseMean > 100 and a
  count in both samples, the SD of the raw log2 ratio HM27_resistant_rep1 /
  HM27_resistant_rep2 is 0.27, against a depth offset of 0.21. Replaces
  F-DE-010. *Source:* `build_intro.R`. *Verified:* [run] 2026-11-26 (count
  tables of run_v4b).

- **F-SIM-007 — The simulated libraries' indexes.** Each library carries one
  pair of Illumina unique dual indexes (IDT for Illumina – TruSeq DNA and RNA
  UD Indexes, UDI0001–UDI0008 in tube order; the Kit A and Kit B libraries of
  a tube carry the same pair, ADR-0010): index 1 (i7) 8 bases, index 2
  (i5) 8 bases. HM27_sensitive_rep1: UDI0001, i7 CCGCGGTT, i5 AGCGCTAG (in the
  read header as its reverse complement, CTAGCGCT); HM27_sensitive_rep2:
  UDI0002, i7 TTATAACC, i5 GATATCGA (header TCGATATC). The reverse-complement form of
  i5 appears in the header only on reverse-complement-workflow instruments
  (NovaSeq 6000 with v1.5 reagents, NovaSeq X, NextSeq, iSeq 100; F-SEQ-008).
  The simulated header imitates a NovaSeq 6000 (instrument A00001, flow cell
  H7SIMDSXX: `@A00001:1:H7SIMDSXX:1:1101:1212:1000 1:N:0:CCGCGGTT+CTAGCGCT`);
  a forward-strand MiSeq run would show AGCGCTAG. *Source:* Illumina Adapter
  Sequences, document 1000000002694 v22, page "IDT for Illumina–TruSeq DNA
  and RNA UD Indexes" (read 2026-11-12);
  `app/tools/dataset-sim/indexes.tsv`; Illumina Indexed Sequencing Overview
  (F-SEQ-008). *Verified:* [vendor] 2026-11-12; header [run] 2026-11-13 (first
  record of the simulated HM27_sensitive_rep1 read-1 files, both kits).
- **F-SIM-011 — The other index pairs of the run.** At the sequencer's
  workstation a team picks, among sixteen index pairs, the eight on its own
  tubes (UDI0001–UDI0008, F-SIM-007). The other eight are the next pairs of
  the same real index set, UDI0009–UDI0016 (i7, then i5 as in the read
  header, the reverse complement of the adapter's bases): AGTTCAGG+TCTGTTGG,
  GACCTGAA+CTCACCAA, TCTCTACT+GAACCGCG, CTCTCGTC+AGGTTATA, CCAAGTCT+TCATCCTT,
  TTGGACTC+CTGCTTCC, GGCTTAAG+GGTCACGA, AATCCGGA+AACTGTAG. No reads were
  simulated for them: the screen lists index pairs only, with no read counts.
  *Source:* Illumina Adapter Sequences, document 1000000002694 v22, page "IDT
  for Illumina–TruSeq DNA and RNA UD Indexes"
  (https://support-docs.illumina.com/SHARE/AdapterSequences/Content/UDIndexes.htm,
  columns "i7 Bases in Adapter" and "i5 Bases for Sample Sheet in Reverse
  Complement Orientation", read 2026-11-23); `OTHER_RUN_INDEXES` in
  `app/packages/shared/src/samples.ts`. *Verified:* [vendor] 2026-11-23.
- **F-SIM-008 — The cell-line names are invented.** Cellosaurus
  (api.cellosaurus.org) has no cell line named HM27/HM-27, HM41/HM-41,
  HM58/HM-58 or HM73/HM-73 (0 results on 2026-11-13). A control search found
  A-375 and HM3KO (CVCL_5620): HM3KO is a real melanoma line with the same
  prefix. Since ADR-0010 the game uses two of them, HM27 and HM41. *Simplify:*
  "The cell lines are invented." *Avoid:* "HM27 is a real
  melanoma line." *Source:* Cellosaurus API, 2026-11-13. *Verified:* [web]
  2026-11-13 (science reviewer; name searches repeated by the author the same
  day).
- **F-SIM-009 — FastQC on the simulated reads (ADR-0010).** FastQC 0.12.1
  reports on the 32 raw read files (16 per kit) of the current reads, made on
  2026-11-25 after commit fed2aeb re-simulated the reads with a new quality
  profile (they replace the reports nf-core/rnaseq made of the earlier reads).
  - "Per base sequence content" flags the first bases (positions 1–3 in
    read 1, position 1 in read 2): warn in all 14 healthy Kit A files; fail in
    the 7 healthy Kit B read-1 files and warn in their read-2 files. Tube 6:
    fail in read 1 with both kits; read 2 passes with Kit A and warns with
    Kit B. This is rnaseq-readsim's random-hexamer bias, as in real libraries
    (F-QC-001). Base 1 of HM27_sensitive_rep1 Kit A read 1: G 27.2%, A 36.0%,
    T 16.9%, C 19.9%.
  - "Sequence Duplication Levels" warns in all 28 healthy files: 39.9–44.1%
    duplicates with Kit A, 42.3–46.5% with Kit B (100 − FastQC's "Total
    Deduplicated Percentage"; read 2 a little lower than read 1). They come
    from expression, depth and the libraries' limited number of distinct
    molecules (`--library-molecules`, F-SIM-012).
  - GC ("Basic Statistics"): 46–47% with Kit A, 43–44% with Kit B.
    "Per sequence GC content" passes in all 32.
  - "Adapter Content" warns in all 28 healthy files: at the last position
    5.8% of reads with Kit A, 5.5% with Kit B (Illumina Universal Adapter).
    In the version-3 files Kit B had more adapter at the read end (6.5%
    against 2.9%); in the current files it does not (F-TRIM-007).
  - "Per base sequence quality" passes in all 32. HM27_sensitive_rep1 Kit A
    read 1 (27,760,262 reads): mean quality 32.0 at base 1 and 24.9 at base 100
    (the new profile; the version-3 files had 36.4 and 35.5).
  - Tube 6: F-SIM-010.

  *Simplify:* "Every file warns about duplicates, normal for deep RNA-seq;
  Kit B's reads hold less GC." *Avoid:* "Real RNA-seq reads pass every FastQC
  check." *Source:* `results/fastqc/raw/*_raw_{1,2}_fastqc.zip` of the two kit
  run folders (FastQC 0.12.1 re-run on the current reads, 2026-11-25; the same
  reports feed `app/packages/content/data/fastq/fastqc_summary.json`).
  *Verified:* [run] re-read 2026-11-25 from the 32 reports.

- **F-SIM-010 — Tube 6 fails QC (ADR-0010).** The libraries of tube 6
  (`HM41_sensitive_rep2`), with either kit, were simulated from degraded RNA:
  rnaseq-readsim `--degradation 350` (poly(A) selection keeps 3' pieces of
  mean 350 bases), fragments of mean 125 bases (SD 40), library complexity
  0.35 molecules per read pair, and 55% of the depth drawn for the other
  libraries (13,815,307 read pairs with Kit A, 13,855,153 with Kit B, against
  23.0–27.9 million). FastQC on its whole files (current reads, F-SIM-009):
  "Adapter Content" fails in all four (15.0–15.2% of reads with adapter at
  the last position; no other file fails it, the healthy files warn at
  5.5–5.8%), "Sequence Duplication Levels" fails in all four (61.4–62.9%
  duplicates, against 39.9–46.5%). MultiQC of the full nf-core/rnaseq runs
  on the current reads (run_v4b, 2026-11-25/26; Kit A / Kit B; healthy
  libraries in brackets): reads with adapter (Trim Galore, per read file)
  50.0–50.1% / 50.8–51.2% (39.5–40.8% / 41.2–42.1%); FastQC duplicates
  (raw reads, per library) 61.9% / 62.4% (40.8–43.4% / 43.1–45.8%);
  duplicates (Picard MarkDuplicates) 57.5% / 57.6% (7.6–8.0% / 13.3–13.8%);
  uniquely mapped (STAR) 80.5% / 80.6% (81.8–82.0% across both kits); 5'-3' bias
  0.52 / 0.51 (1.10–1.14 / 0.98–1.04) (below 1: coverage shifted to the 3'
  end; computed by RustQC, `use_rustqc: true`, and read by MultiQC's
  Qualimap module). On a pilot
  (4 million read pairs, Salmon), it was the outlier among the eight Kit A
  libraries (mean distance 81 against 50 in variance-stabilised counts).
  The cells waiting a night on a bench before they were frozen is part of
  the story, not a measurement. *Simplify:* "Tube 6's RNA was damaged: its
  library fails QC and stays out of the analysis." *Avoid:* "Any FastQC fail
  means a sample must be dropped" (F-QC-001). *Source:*
  `app/tools/dataset-sim/simulate_dataset.py` (`FAILED`), `design.json`;
  `results/fastqc/raw/` (FastQC re-run on the current reads) and
  `results/multiqc/star_salmon/multiqc_report_data/multiqc_general_stats.txt` and
  `multiqc_trim_galore.txt` (run_v4b; each kit's run: 138 tasks completed, none failed);
  `app/packages/content/data/fastq/qc_metrics.json` (the same MultiQC table). *Verified:* [run]
  pilot 2026-11-13; FastQC figures re-read 2026-11-25 from the reports of the current reads; MultiQC
  figures re-read 2026-11-26 from run_v4b (author's reading, not yet re-reviewed).

- **F-SIM-012 — Why the Kit B libraries show more duplicates.** rnaseq-readsim's
  `--library-molecules` sets how many different molecules a simulated library
  holds. It was set to 6 × the read pairs for every healthy Kit A library, 3 ×
  for every healthy Kit B library and 0.35 × for tube 6 (`molecules_per_read`
  in `simulate_dataset.py`; `design.json`), at similar depth (healthy
  libraries 23.1–27.9 million read pairs with Kit A, 23.0–27.3 million with
  Kit B). Picard MarkDuplicates (MultiQC general statistics,
  `PERCENT_DUPLICATION`; full runs on the current reads, run_v4b, F-SIM-010):
  healthy Kit A 7.6–8.0%, healthy Kit B 13.3–13.8%,
  tube 6 57.5% (Kit A) / 57.6% (Kit B). FastQC on the current reads shows the
  same order (F-SIM-009): 39.9–44.1% (Kit A) against 42.3–46.5% (Kit B). The simulation has no PCR-cycle
  setting. Kit B's narrower fragment-length spread (SD 50 against 60) and
  stronger GC preference may add a little to its rate. *Simplify:* "Kit B's
  libraries started from fewer different molecules, so at the same depth more
  read pairs repeat." *Avoid:* "Kit B used more PCR cycles." *Source:*
  `app/tools/dataset-sim/simulate_dataset.py` (`KITS`, `FAILED`),
  `app/tools/dataset-sim/pipeline-output/design.json`;
  `app/packages/content/data/fastq/qc_metrics.json`. *Verified:* [run] 2026-11-25.

- **F-SIM-013 — The keepers' runs are the full run's outputs, shown as the
  typed command's (ADR-0021).** In the story the keepers repeat the trainee's
  command on the full files of all eight tubes (`full/`). Nothing is run
  again: `capture_manual.py` (`full_keeper_runs`) assembles each keeper run
  from two real sources.
  - Numbers come from the full nf-core/rnaseq run of that library (run_v4b):
    Trim Galore's summary and reports, the FastQC reports, STAR's
    `Log.final.out` and `SJ.out.tab`, Salmon's `quant.sf`, `meta_info.json`
    and its other result files.
  - Lines that do not depend on depth (banners, progress, warnings), and the
    two files that hold the command (STAR's `Log.out`, Salmon's
    `cmd_info.json`) come from the 2,000,000-pair run of the same command on
    that library, with the paths changed (`raw_reads/` → `fastq/`, outputs
    under `full/`).
  - Edits: Salmon's log line "library type: ISR" → "library type: A" (what
    `--libType A` prints); the pipeline's `_trimmed` and `_raw` taken out of
    the file names inside the reports; STAR's screen times are the job's
    start and its final mapping pass (the pipeline mapped twice), and
    `Log.progress.out` keeps the final pass; Salmon's screen times are the
    2,000,000-pair run's, spread over the full run's start and end.
  - The trimmed reads and both BAM files were not kept by the full run: their
    sizes are estimated (the 2,000,000-pair file's size × the library's read
    pairs ÷ the 2,000,000-pair run's), and the game says so.
  - What still differs from the typed command on the full files: STAR ran with
    the pipeline's options (two passes, the second adding the junctions found
    in the first; `--alignSJDBoverhangMin 1`; up to 20 loci).
    Tube 1's keeper `Log.final.out` reports 81.88% uniquely mapped, 9.01% to
    multiple loci and 0.02% to too many loci, against 82.55%, 8.29% and 0.13%
    in the trainee's one-pass run on 2,000,000 pairs (F-TOOL-006). Salmon
    was also given the transcript sequences, with names that match the BAM
    (`-t`); with the pipeline's default options they change nothing in the
    counts (F-TOOL-015; corrected 2026-12-02: this line said that Salmon's
    models contributed). FastQC's duplication verdict depends on depth:
    a real effect, not an edit.

  *Simplify:* "The keepers' results are the full pipeline run's, shown as
  your command's results on the full files." *Avoid:* "The keepers' numbers
  are exactly what your command gives on the full files." *Source:*
  ADR-0021; `app/tools/manual-capture/capture_manual.py`
  (`full_keeper_runs`); `manual_runs.json` (`keepers`). *Verified:* [run]
  2026-11-26 (author's reading).

- **F-SIM-014 — From the pipeline's count table to `de/gene_counts.tsv`
  (ADR-0028).** `de/gene_counts.tsv`, the table the Observatory Deck scripts
  read, is built by `app/tools/scenario-builder/build_scenarios.R` from the
  real nf-core/rnaseq 3.27.0 `star_salmon/salmon.merged.gene_counts.tsv` of
  each kit's full run (run_v4b). For each tube it takes the column from the
  run of the kit that tube went to, drops tube 6 (`HM41_sensitive_rep2`),
  drops the `gene_name` column and rounds the estimated counts to whole
  numbers (F-QUANT-004). It keeps every gene of the annotation: filtering is
  the Sieve's job. The pipeline's own file has `gene_id`, `gene_name` and
  decimal counts (`tximport.r`, `build_table`).

  *Simplify:* "Without tube 6, and rounded to whole numbers, the pipeline's
  salmon.merged.gene_counts.tsv becomes de/gene_counts.tsv." *Avoid:*
  "nf-core/rnaseq writes de/gene_counts.tsv"; "the pipeline's gene counts are
  already whole numbers." *Source:* `build_scenarios.R` (l.57–65, 82,
  162–165, 272); `app/packages/content/data/de/00_filter.R` (l.5–7);
  nf-core/rnaseq 3.27.0 (a1fcddd)
  `modules/nf-core/tximeta/tximport/templates/tximport.r` (l.51–53, 269).
  *Verified:* [code] 2026-12-01 by the science reviewer (read the builder and
  the pinned pipeline code).

## CLIN — the real-world context of the story (final Reality Card)

- **F-CLIN-001 — Resistance without a mutation is common.** In tumours that
  progressed on BRAF inhibitors, a genetic resistance driver was found in
  about 58% (Rizos_2014: 59 metastases). Johnson_2015 pools Rizos_2014 with
  two other published cohorts (132 samples, 100 patients), also finds 58%, and
  reports that ">40% of tumor progression samples harbored no identified
  resistance drivers"; the two 58% are therefore not independent. *Simplify:*
  "In about 4 in 10 resistant tumours, no known genetic cause was found."
  *Avoid:* "No mutation found means the cause is a
  change in expression": not finding a mutation is not proof. *Source:*
  Rizos_2014 (doi:10.1158/1078-0432.CCR-13-3122); Johnson_2015
  (doi:10.1016/j.ejca.2015.08.022). *Verified:* [lit] research agent
  2026-11-12 (Rizos abstract; Johnson full text).
- **F-CLIN-002 — In melanoma cells, one EGFR blocker was not enough.** In
  SOX10-knockdown A375 melanoma cells, which make much EGFR, vemurafenib plus
  the EGFR inhibitor gefitinib did not stop proliferation; vemurafenib plus a
  PI3K inhibitor did (Sun_2014): other receptors (PDGFRB) were on too
  (F-BIO-006). This is not a general rule: melanoma cells engineered to make
  EGFR were re-sensitised to vemurafenib by gefitinib (Prahallad_2012).
  *Simplify:* "In melanoma cells that switched EGFR on by losing SOX10, adding
  an EGFR blocker to the BRAF blocker was not enough: other receptors were on
  too." *Avoid:* "EGFR blockers are a melanoma treatment." *Source:* Sun_2014
  (doi:10.1038/nature13121); Prahallad_2012 (doi:10.1038/nature10868).
  *Verified:* [lit] research agent 2026-11-12 (Sun_2014 author manuscript);
  Prahallad_2012's gefitinib result from the full text, science reviewer
  2026-11-13.
- **F-CLIN-003 — A BRAF blocker plus an EGFR antibody: approved for colorectal
  cancer.** BRAF V600E colorectal cancers respond poorly to a BRAF inhibitor
  alone (vemurafenib: 1 confirmed partial response in 21 patients,
  Kopetz_2015) — in cell experiments, mainly because EGFR feeds the signal
  back (F-BIO-004, F-BIO-007). In patients, Kopetz_2015 found that EGFR
  expression did not predict benefit. Encorafenib plus the EGFR antibody
  cetuximab improved survival in the BEACON CRC trial in previously treated
  metastatic disease (median overall survival 9.3 against 5.9 months in the
  updated analysis; confirmed response 19.5%) and was approved by the FDA on
  8 April 2020 for previously treated metastatic BRAF V600E colorectal cancer.
  *Simplify:* "In colorectal cancer, blocking BRAF and EGFR together is an
  approved treatment." *Avoid:* "It cures the cancer": resistance still
  develops. *Source:* Kopetz_2015 (doi:10.1200/JCO.2015.63.2497); Kopetz_2019
  (doi:10.1056/NEJMoa1908075); Tabernero_2021 (doi:10.1200/JCO.20.02088); FDA
  approval date: The ASCO Post, 9 April 2020
  (https://ascopost.com/news/april-2020/fda-approves-encorafenibcetuximab-for-braf-v600e-mutated-metastatic-colorectal-cancer/;
  the FDA page returned 404). *Verified:* [lit] research agent 2026-11-12;
  science reviewer 2026-11-13; abstracts and the ASCO Post page re-read by the
  author 2026-11-13.
- **F-CLIN-004 — In melanoma, BRAF blockers are paired with MEK blockers.**
  BRAF + MEK inhibitor pairs improved progression-free survival over a BRAF
  inhibitor alone (vemurafenib + cobimetinib: 9.9 against 6.2 months,
  Larkin_2014; dabrafenib + trametinib: 9.3 against 8.8 months, hazard ratio
  0.75, Long_2014) and became the standard targeted treatment for BRAF
  V600-mutant melanoma; immunotherapy is often given first (in DREAMseq,
  starting with nivolumab + ipilimumab gave a better 2-year survival than
  starting with dabrafenib + trametinib, 71.8% against 51.5%; Atkins_2023).
  *Simplify:* "Real melanoma patients who get a BRAF blocker get it together
  with a MEK blocker." *Source:* Larkin_2014 (doi:10.1056/NEJMoa1408868);
  Long_2014 (doi:10.1056/NEJMoa1406037); Atkins_2023
  (doi:10.1200/JCO.22.01763). *Verified:* [lit] research agent 2026-11-12
  (abstracts); Long_2014 numbers and the Atkins_2023 abstract read by the
  author 2026-11-13 (the "immunotherapy first" point was raised by the science
  reviewer; no treatment guideline was read).

## RNA — extraction & integrity

- **F-RNA-001 — RNA integrity.** RIN/RQN (1–10) summarises RNA degradation
  from an electrophoresis trace; Illumina recommends RIN/RQN ≥ 8 for TruSeq
  Stranded mRNA, and degraded RNA combined with poly-A capture gives 3′ coverage
  bias. *Simplify:* "Broken RNA loses its far end; poly-A capture then keeps
  mostly the tail end." *Avoid:* "A low RIN only lowers the yield." *Source:*
  Illumina TruSeq Stranded mRNA Reference Guide (doc 1000000040498).
  *Verified:* [vendor] 2026-11-08.
- **F-RNA-002 — Why cDNA.** Short-read Illumina sequencers read DNA, so RNA is
  reverse-transcribed into complementary DNA before library construction.
  *Avoid:* "The sequencer reads RNA directly." *Source:* Stark_2019; Head_2014.
  *Verified:* [lit].

- **F-RNA-003 — Lysis pools the RNA of many cells.** To extract RNA, the cells
  of a sample are broken open (lysed) in a solution that also inactivates
  RNases (classically guanidinium thiocyanate), and the RNA of all the cells
  is purified together. A bulk RNA-seq sample is therefore the pooled RNA of
  very many cells: it measures their average, not single cells. The TruSeq
  RNA v2 kit starts from this purified total RNA (0.1–1 µg in Rev. F) and has
  no lysis reagent of its own. *Simplify:* "Break
  the cells open; their RNA ends up together in one tube." *Avoid:* "RNA-seq
  reads the RNA of one cell" (that is single-cell RNA-seq). *Source:*
  Chomczynski_1987; Illumina_TruSeqRNAv2 (input requirements). *Verified:*
  [lit] DOI checked via Crossref 2026-11-11; [vendor].

## LIB — library preparation

- **F-LIB-001 — Poly-A selection vs rRNA depletion.** Oligo(dT) beads capture
  polyadenylated RNA (mostly mRNA); rRNA depletion (e.g., Ribo-Zero Plus) keeps
  non-polyadenylated RNA too. *Avoid:* "Poly-A selection keeps all RNA."
  *Source:* Illumina Stranded mRNA Prep guide (doc 1000000124518); Stranded
  Total RNA guide (doc 1000000124514); Stark_2019. *Verified:* [vendor][lit].
- **F-LIB-002 — Fragmentation.** mRNA is fragmented with divalent cations at
  elevated temperature (e.g., 94 °C for 8 min in Illumina Stranded mRNA Prep).
  *Avoid:* "Fragmentation removes introns." *Source:* docs 1000000124518,
  1000000040498. *Verified:* [vendor].
- **F-LIB-003 — First-strand synthesis.** Random hexamers prime reverse
  transcription; actinomycin D in the mix prevents spurious DNA-dependent
  synthesis. *Simplify:* "Short random primers start copying RNA everywhere."
  *Source:* doc 1000000124518. *Verified:* [vendor].
- **F-LIB-004 — Stranded libraries (dUTP).** In the second strand dUTP replaces
  dTTP; that strand is not amplified, so reads retain the RNA's strand of
  origin. Sequenced paired-end, read 1 then comes from the strand opposite to
  the RNA and read 2 from the RNA's own strand: Salmon's library type ISR
  ("reverse" in nf-core/rnaseq's samplesheet). The game's simulated libraries
  are reverse-stranded, like dUTP libraries (F-SIM-001); the practice reads
  give ISR (F-TOOL-006).
  *Avoid:* "Stranded means both strands are sequenced"; "read 1 on the
  opposite strand means a failed library." *Source:* Parkhomchuk_2009; doc
  1000000124518; Salmon documentation, "What's this LIBTYPE?"
  (https://salmon.readthedocs.io/en/latest/library_type.html: fr-firststrand =
  ISR); TopHat manual, `--library-type`
  (https://ccb.jhu.edu/software/tophat/manual.shtml: "fr-firststrand … dUTP,
  NSR, NNSR"). *Verified:*
  [lit][vendor]; ISR of the practice reads [run] 2026-11-13.
- **F-LIB-005 — The airway study's libraries.** *Describes the airway data
  (retired from the game, ADR-0009).* Himes et al. used Illumina
  TruSeq RNA v2 (**unstranded**), HiSeq 2000, 2×75 bp, ERCC spike-ins and Qubit
  quantification, and trimmed the first 12 bases (random-hexamer bias).
  The `airway` package's `avgLength` of 126 is consistent with 2×(75−12).
  *Source:* Himes_2014 (Methods); airway_pkg. *Verified:* [lit] + package metadata.
- **F-LIB-006 — A-tailing and forked adapters.** A single 3′ A overhang on
  fragments pairs with a T overhang on forked (Y-shaped) adapters, favouring
  fragment–adapter ligation. *Source:* Bentley_2008; Head_2014. *Verified:* [lit].
- **F-LIB-007 — What adapters carry.** Flow-cell binding sites, sequencing-
  primer binding sites and sample indexes; Illumina Stranded mRNA Prep adds
  10-bp unique dual indexes during PCR. *Avoid:* "The index is part of the
  biological read." *Source:* Bentley_2008; doc 1000000124518. *Verified:* [lit][vendor].
- **F-LIB-008 — PCR enrichment.** Each cycle roughly doubles amplifiable
  library molecules until reagents limit (plateau). Recommended cycles scale
  with input (Illumina Stranded mRNA Prep: 15/13/10 cycles for 25/100/1000 ng;
  TruSeq Stranded mRNA: 15). *Avoid:* "PCR copies the RNA." *Source:* docs
  1000000124518, 1000000040498. *Verified:* [vendor].
- **F-LIB-009 — Library size.** TruSeq Stranded mRNA libraries show a band of
  ~260 bp; Illumina Stranded mRNA Prep libraries are ~300–400 bp. A sharp peak
  well below the library size indicates adapter dimers (exact dimer size
  depends on the adapter set). *Source:* docs 1000000040498, 1000000124518.
  *Verified:* [vendor] (dimer size range [UNVERIFIED]).
- **F-LIB-010 — What drives duplication.** In RNA-seq the duplication rate is
  driven mainly by input amount (library complexity) and sequencing depth, not
  by PCR cycle number; much duplication is natural (highly expressed genes),
  and coordinate-based duplicate removal can hurt power and FDR control.
  *Avoid:* "Duplicates mean too many PCR cycles; always remove them."
  *Source:* Fu_2018; Parekh_2016. *Verified:* [lit].
- **F-LIB-011 — UMIs.** Unique molecular identifiers tag original molecules so
  true PCR duplicates can be collapsed. *Source:* Kivioja_2011; Fu_2018. *Verified:* [lit].
- **F-LIB-012 — Quantifying libraries.** qPCR counts only amplifiable,
  adapter-ligated molecules; Qubit measures all double-stranded DNA (including
  adapter dimers) and can overestimate. *Source:* Illumina support,
  "Library quantification" (support-docs.illumina.com). *Verified:* [vendor].

- **F-LIB-013 — airway reads were deposited pre-trimmed.** *Describes the
  airway data (retired from the game, ADR-0009).* The airway FASTQ
  files on ENA hold 63-base reads (75 − 12): the authors trimmed the biased
  first 12 bases before deposit, so per-base sequence content is flat
  (≤ 4.4% A/T or G/C difference at any cycle in the first ~20,000 reads of
  SRR1039508_1 and SRR1039513_1; FastQC warns above 10%). *Simplify:* "The
  authors cut off the biased start before sharing." *Avoid:* "Every FASTQ
  shows the hexamer flag." *Source:* Himes_2014 (Methods: "the first 12
  bases of all reads were trimmed with the FASTX Toolkit"); ENA SRP033351.
  *Verified:* [lit][run] 2026-11-08 (science-reviewer ran FastQC; per-base
  content recomputed independently).
- **F-LIB-014 — The TruSeq RNA v2 workflow.** The TruSeq RNA v2 kit (used for
  the airway study; the game's simulated libraries are stranded and
  dual-indexed, F-LIB-020) runs these steps in order:
  1. Poly-A mRNA is purified with oligo-dT magnetic beads.
  2. The mRNA is fragmented with divalent cations at elevated temperature
     (94 °C, 8 min).
  3. Reverse transcriptase and random primers make the first cDNA strand.
  4. DNA polymerase I and RNase H "remove the RNA template and synthesize a
     replacement strand" (double-stranded cDNA).
  5. End repair leaves blunt ends.
  6. A single A is added to the 3′ ends; the adapters carry a single 3′ T.
  7. Ligation.
  8. PCR, 15 cycles, with a primer cocktail "that anneals to the ends of the
     adapters". It enriches fragments with adapters on both ends; fragments
     without adapters "cannot hybridize to surface-bound primers in the flow
     cell".

  *Source:* Illumina_TruSeqRNAv2 (Part # 15026495 Rev. F, pp. 1, 24, 31, 38).
  *Verified:* [vendor] 2026-11-09.
- **F-LIB-015 — Library anatomy (TruSeq single index).** Read 5′→3′ on one
  strand, every finished TruSeq single-index library molecule (such as the
  airway study's; the game's simulated libraries carry two indexes, F-LIB-020)
  contains:
  - **P5** (flow-cell binding);
  - the **Read 1 sequencing-primer site**;
  - the **insert** (cDNA);
  - the **Read 2 / Index-read primer site**;
  - the 6-base **index (i7)**;
  - **P7** (flow-cell binding).

  The adapter sequences are:
  - TruSeq Universal Adapter `AATGATACGGCGACCACCGAGATCTACAC|TCTTTCCCTACACGACGCTCTTCCGATCT`;
  - index adapters `GATCGGAAGAGCACACGTCTGAACTCCAGTCAC[index]ATCTCGTATGCCGTCTTCTGCTTG`.

  Read 1 running into the adapter shows `AGATCGGAAGAGCACACGTCTGAACTCCAGTCA`.
  The index differs per sample, so samples can be pooled.
  *Avoid:* "The index is part of the biological read." *Source:*
  Illumina_AdapterSeq (doc 1000000002694 v22, TruSeq Single Indexes);
  Illumina_IndexedSeq (doc 15057455 v08); Bentley_2008. *Verified:* [vendor] 2026-11-09.
- **F-LIB-016 — TruSeq RNA v2 PCR program and insert size.**
  - PCR: 98 °C 30 s; then 15 cycles of 98 °C 10 s, 60 °C 30 s, 72 °C 30 s;
    then 72 °C 5 min.
  - With the standard 8 min at 94 °C, inserts are 120–210 bp (median 155 bp,
    measured by paired-end sequencing); the average final library is 309 bp
    on a Bioanalyzer.

  *Simplify:* "Melt at 98, bind at 60, copy at 72 °C, 15 times." *Avoid:*
  "PCR copies the RNA." *Source:* Illumina_TruSeqRNAv2 (Part # 15026495
  Rev. F, "Enrich DNA Fragments"; Table 12, p. 109). *Verified:* [vendor]
  2026-11-09 (science-reviewer; re-read by the author).
- **F-LIB-017 — Second strand by nick translation.** RNase H nicks the RNA in
  the RNA:cDNA hybrid. The remaining RNA pieces give 3′-OH primers to DNA
  polymerase I, which extends them and replaces the RNA as it goes.
  *Simplify:* "Leftover RNA pieces prime DNA polymerase I." *Avoid:* "A
  polymerase starts without a primer." *Source:* Gubler_1983; Illumina_TruSeqRNAv2
  ("remove the RNA template and synthesize a replacement strand").
  *Verified:* [lit][vendor] 2026-11-09 (Crossref + PubMed 6198242).
- **F-LIB-018 — Histone mRNAs lack poly(A).** Replication-dependent (canonical)
  histone mRNAs end in a unique 3′ structure instead of a poly(A) tail, so
  oligo-dT capture misses them; variant histone mRNAs are polyadenylated.
  *Avoid:* "Every mRNA has a poly(A) tail." *Source:* Marzluff_2008 (abstract
  read, PubMed 18927579). *Verified:* [lit] 2026-11-09.

- **F-LIB-019 — TruSeq RNA v2: one step elutes, fragments and primes.** The
  kit starts from 0.1–1 µg of purified total RNA (no lysis reagent). After two
  rounds of oligo-dT bead binding (first elution: 80 °C, 2 min), the beads are
  resuspended in Elute, Prime, Fragment Mix, which "contains random hexamers
  for RT priming and serves as the first strand cDNA synthesis reaction
  buffer"; 94 °C for 8 min then elutes, fragments and primes the mRNA in one
  incubation. End Repair Mix and A-Tailing Mix are separate reagents and
  steps. *Simplify:* the game shows release, cutting and priming as separate
  actions, with a note that the kit does them in one step. *Avoid:* "Hexamers
  are added after fragmentation as a separate reagent in this kit." *Source:*
  Illumina_TruSeqRNAv2 (Part # 15026495 Rev. F). *Verified:* [vendor]
  2026-11-11 (science review).

- **F-LIB-020 — Library anatomy with unique dual indexes.** Read 5′→3′ on one
  strand, a finished library molecule made with IDT for Illumina – TruSeq DNA
  and RNA UD Indexes (the game's simulated libraries, F-SIM-007) contains:
  - **P5** (flow-cell binding);
  - the **index 2 (i5)**, 8 bases;
  - the **Read 1 sequencing-primer site**;
  - the **insert** (cDNA);
  - the **Read 2 / Index 1 sequencing-primer site**;
  - the **index 1 (i7)**, 8 bases;
  - **P7** (flow-cell binding).

  The adapter sequences are:
  - index 2 (i5) adapters
    `AATGATACGGCGACCACCGAGATCTACAC[i5]ACACTCTTTCCCTACACGACGCTCTTCCGATCT`;
  - index 1 (i7) adapters
    `(A)GATCGGAAGAGCACACGTCTGAACTCCAGTCAC[i7]ATCTCGTATGCCGTCTTCTGCTTG` (the A
    in brackets is the base added by A-tailing).

  UDI0001: i7 CCGCGGTT; i5 AGCGCTAG ("i5 Bases in Adapter"; reverse
  complement CTAGCGCT). Adapter-trimming sequences: Read 1
  `AGATCGGAAGAGCACACGTCTGAACTCCAGTCA`, Read 2
  `AGATCGGAAGAGCGTCGTGTAGGGAAAGAGTGT`. Both indexes differ between libraries,
  so a read whose index pair is not on the sample sheet (index hopping) can be
  set aside (F-SEQ-005). *Simplify:* "Each library carries two barcodes, one
  near each end." *Avoid:* "The indexes are part of the biological read."
  *Source:* Illumina Adapter Sequences, document 1000000002694 v22, page "IDT
  for Illumina–TruSeq DNA and RNA UD Indexes"
  (https://support-docs.illumina.com/SHARE/AdapterSequences/Content/UDIndexes.htm,
  read 2026-11-13); F-LIB-015 for the parts. *Verified:* [vendor] 2026-11-13.

- **F-LIB-021 — The RNA piece that primes the second strand is not replaced.**
  In second-strand synthesis with RNase H and DNA polymerase I, the RNA piece
  from the mRNA fragment's 5′ end (8–21 nucleotides) primes the second strand
  and is not replaced by DNA; its sequence is normally lost when the ends are
  made blunt. *Simplify:* "The priming RNA piece is removed and the end
  trimmed blunt." *Avoid:* "DNA polymerase I replaces every RNA piece,
  including the one it started from." *Source:* DAlessio_1988 (abstract).
  *Verified:* [lit] 2026-11-22 (science-reviewer, abstract read on Europe PMC).
- **F-LIB-022 — One adapter: linear, not exponential.** A fragment with a
  forked adapter on one end only has a PCR primer site on one strand, and the
  copy of that strand has none. Each cycle adds at most one copy: at most 11
  after ten cycles, against up to 2^10 = 1,024 for a fragment with both
  adapters. *Simplify:* "A fragment with one adapter falls far behind."
  *Avoid:* "Fragments with one adapter are not copied at all." *Source:*
  derivation from the adapter and primer sequences of F-LIB-015 and F-LIB-020;
  the vendor's text (Illumina_TruSeqRNAv2, "Enrich DNA Fragments") was not
  re-read. *Verified:* [derivation] 2026-11-22 (science-reviewer).

- **F-LIB-023 — Fragment-specific PCR amplification bias.** PCR enrichment
  can amplify library DNA fragments with different efficiencies and alter
  their relative representation. Base composition is one source of this bias.
  *Simplify:* "Real fragments can amplify at different rates."
  *Avoid:* "PCR always preserves the starting ratios."
  *Source:* [Aird et al., 2011](https://doi.org/10.1186/gb-2011-12-2-r18), abstract and results.
  *Verified:* [lit] 2026-11-25 (science-reviewer, paper read).

## SEQ — sequencing

- **F-SEQ-001 — Sequencing by synthesis.** Clusters incorporate one fluorescently
  labelled, reversibly terminated nucleotide per cycle; imaging identifies the
  base, then the terminator and label are removed. *Avoid:* "The fragment is
  read in one go." *Source:* Bentley_2008. *Verified:* [lit].
- **F-SEQ-002 — Clusters.** Older instruments (e.g., HiSeq 2000, used for
  airway) amplify clusters by bridge amplification on random flow cells;
  patterned flow cells (e.g., NovaSeq X) use ExAmp, combining seeding and
  amplification. *Source:* Bentley_2008; Illumina documentation. *Verified:* [lit][vendor].
- **F-SEQ-003 — Two-colour chemistry.** NextSeq/NovaSeq 6000: A = red+green,
  C = red, T = green, G = dark. XLEAP-SBS (NovaSeq X): C = blue+green, A = blue,
  T = green, G = dark. Because G is "no signal", failed clusters read as poly-G
  tails; fastp trims poly-G by default. *Source:* Illumina 2-channel SBS page;
  Illumina knowledge-base 000008422; fastp README. *Verified:* [vendor].
- **F-SEQ-004 — Paired-end reads.** Read 1 and Read 2 come from the two ends of
  the same fragment. *Avoid:* "Read 2 is a replicate of Read 1." *Source:*
  Bentley_2008. *Verified:* [lit].
- **F-SEQ-005 — Demultiplexing and index hopping.** Reads are assigned to
  samples by their index; on patterned flow cells 0.1–2% of reads can hop
  indexes, and unique dual indexes allow those to be filtered out.
  *Source:* Illumina index-hopping page. *Verified:* [vendor].
- **F-SEQ-006 — Depth & replicates (ENCODE).** ENCODE long-RNA standards: ≥ 2
  replicates, ≥ 30 M aligned reads per replicate, reads ≥ 50 bp, replicate
  Spearman correlation > 0.9. *Source:* encodeproject.org/data-standards/rna-seq/long-rnas/.
  *Verified:* [lit].
- **F-SEQ-007 — Read order on a single-indexed paired-end run.** (The airway
  study's libraries had one index; the game's simulated libraries have two,
  F-SEQ-008.)
  1. **Read 1**, from the Read 1 sequencing primer. The template hangs from
     P7 during Read 1 and the index read.
  2. The Read 1 product is removed. The **Index 1 (i7)** sequencing primer
     anneals to the same template and reads the index.
  3. **Read 2 resynthesis:** the original template bridges again and
     regenerates its complementary strand (anchored at P5); the original is
     then removed. (Often called the "paired-end turnaround".)
  4. The Read 2 sequencing primer anneals for **Read 2**, from the other end.

  The surface carries grafted P5 and P7 oligos.
  *Source:* Illumina_IndexedSeq (doc 15057455 v08, "Single-Indexed Sequencing
  Overview"). *Verified:* [vendor] 2026-11-09.
- **F-SEQ-008 — Read order on a dual-indexed paired-end run.** On a
  paired-end flow cell a dual-indexed run reads **Read 1 → Index 1 (i7) →
  Index 2 (i5) → Read 2**. Two workflows differ in where i5 is read:
  - **Forward strand** (MiSeq; MiniSeq with rapid reagents): i5 is read before
    the Read 2 resynthesis, on the forward strand (after seven chemistry-only
    cycles), so its bases come out as in the adapter (UDI0001: AGCGCTAG).
  - **Reverse complement** (iSeq 100, MiniSeq with standard reagents, NextSeq,
    NovaSeq 6000 with v1.5 reagents, NovaSeq X): i5 is read after the Read 2
    resynthesis, so its bases come out as the reverse complement (UDI0001:
    CTAGCGCT).

  The MiSeq i100 Series reads the indexes first by default ("index-first":
  index 1, index 2, Read 1, resynthesis, Read 2); read-first can be selected.
  *Simplify:* "Read 1, then the two short index reads, then Read 2."
  *Avoid:* "The index is read as part of Read 1"; "every instrument reports
  i5 the same way". *Source:* Illumina Indexed Sequencing Overview, document
  15057455 v10, "Dual-Indexed Workflow on a Paired-End Flow Cell"
  (https://support-docs.illumina.com/SHARE/IndexedSeq/Content/SHARE/IndexedSequencing/DualIndexWorkflowPE.htm)
  and "Dual-Indexed Sequencing Overview"; Illumina technical note "MiSeq i100
  Series index-first sequencing" (M-GL-02415 v1.0). *Verified:* [vendor]
  2026-11-13 (pages read by the author).
- **F-SEQ-009 — Bridge amplification and linearisation before Read 1.** A
  single library strand anneals by its adapter end to a complementary oligo
  grafted on the flow cell. A polymerase extends the grafted oligo from its 3′
  end, making a copy that is fixed to the surface; the original strand is
  removed by denaturation. The free 3′ adapter end of the copy anneals to a
  nearby grafted oligo of the other kind (a bridge), and that oligo is
  extended. Repeated cycles of denaturation, annealing and extension
  (isothermal) give a cluster that holds both complementary strands, each
  fixed by its 5′ end. Before Read 1 the cluster is linearised: one strand is
  cleaved within its adapter sequence and removed. The strands left for Read 1
  hang from P7 (F-SEQ-007), so the strands removed are those anchored at P5;
  they are regenerated at the Read 2 resynthesis, after which the P7-anchored
  strand is cleaved. *Simplify:* "The copy bends over to a P5 oligo and is
  copied; this repeats. Then the strands on P5 oligos are cut away, and the
  strands that stay are identical." Drawing a few rounds and about a dozen
  strands is allowed if labelled. *Avoid:* "The strand that landed stays in
  the cluster"; "copies float free in solution"; "both strands of the cluster
  are sequenced in Read 1". *Source:* Bentley_2008, Fig. 1b–c legend
  (PMC2581791); which strand is removed is derived from F-SEQ-007
  (Illumina_IndexedSeq) together with Fig. 1c. The cleavage chemistry and the
  number of copies per cluster are not part of this fact. *Verified:* [lit]
  2026-11-23 (figure legend read in the Europe PMC full text by the science
  reviewer, not by the author).

## FASTQ

- **F-FASTQ-001 — Record structure.** Four lines: `@` header, sequence, `+`,
  quality string of equal length. *Source:* Cock_2009. *Verified:* [lit].
- **F-FASTQ-002 — Phred+33.** Q = −10·log10(P error); Q20 = 1 in 100, Q30 = 1 in
  1,000; the quality character's ASCII code minus 33 gives Q. *Avoid:* "Q30 =
  30% error." *Source:* Cock_2009. *Verified:* [lit]. (Instrument-specific
  quality binning values: [UNVERIFIED].)
- **F-FASTQ-004 — A paired-end sample gives two FASTQ files.** Read 1 and Read
  2 of a paired-end run are written to two files per sample (Illumina names
  them `_R1_` and `_R2_`; the game's files end in `_1` and `_2`). The two files
  hold the same fragments in the same order: record *n* of one file and record
  *n* of the other are the two ends of one fragment, with the same read name
  (the header's read-number field says 1 or 2). Tools that take pairs rely on
  that order. In the game's data, the 40 recorded records of
  HM27_sensitive_rep1 (Kit A) `_1` and `_2` have the same names in the same
  order (the first: `@A00001:1:H7SIMDSXX:1:1101:1315:1000`, with `1:N:0:` and
  `2:N:0:`). *Simplify:* "Two files per sample, Read 1 and Read 2, with the
  pairs in the same order." *Avoid:* "Read 1 and Read 2 are joined into one
  longer read"; "the two files hold the two strands of the genome" (each file
  holds one end of every fragment, F-SEQ-004). *Source:* Cock_2009 (for
  paired-end reads "two matched FASTQ files are often used"); Illumina
  BaseSpace Sequence Hub help, "FASTQ files"
  (https://help.basespace.illumina.com/files-used-by-basespace/fastq-files,
  read 2026-11-27: "For a paired-end run, there is at least one file with R2 in
  the file name for Read 2"; the header's `<read>` field); Trim Galore v2.6.0
  documentation, "Paired-end data" (https://www.trimgalore.com/guide/paired-end/,
  read 2026-11-27: "R1 and R2 are read, trimmed, and validated together. The
  per-read order is preserved, which most aligners require");
  `app/packages/content/data/fastq/HM27_sensitive_rep1.kitA_1.head.fastq` and
  `…kitA_2.head.fastq`. *Verified:* [lit][vendor][doc][run] 2026-11-27 by the
  author (pages and recorded reads read; not yet reviewed).
- **F-FASTQ-005 — Why the offset is 33; Phred's table.** FASTQ (Sanger, and
  Illumina 1.8 and later) writes Q0–Q93 as the ASCII codes 33–126: code 32 is
  the space, so code 33, `!`, the first printable character that is not a
  space, is Q0, and every score is one visible character. `@` and `+` can occur
  inside quality strings too. From Q to the error probability: P = 10^(−Q/10)
  (F-FASTQ-002): divide Q by 10, put a minus sign in front, raise 10 to that
  power.
  - The first record of HM27_sensitive_rep1 Kit A, read 1 (shown by the scene
    "Inside a FASTQ file") has the quality line
    `CCCFFFFFHHHH?<BGIIIG>@<BEEFFIJI@FJIGJIJHGIJIAGCFFFB?7-25&&0(;<=CDDBDB@CDDDDCDDDDDDDDDDDDDDDDDDDDD<@>`:
    qualities from Q5 (`&`, bases 57–58) to Q41 (`J`, first at base 30).
  - Phred's table, computed exactly (Python `decimal`, 30 digits):

    | Char | Code | Q | P = 10^(−Q/10) | 1/P | Shown | Bases |
    |---|---|---|---|---|---|---|
    | `&` | 38 | 5 | 0.316228 | 3.16 | ≈ 0.3, about 1 in 3 | 57, 58 |
    | `5` | 53 | 20 | 0.01 | 100 | 0.01, 1 in 100 | 56 |
    | `?` | 63 | 30 | 0.001 | 1,000 | 0.001, 1 in 1,000 | 13, 52 |
    | `C` | 67 | 34 | 0.000398107 | 2,511.9 | ≈ 0.0004, about 1 in 2,500 | 1–3, … |
    | `F` | 70 | 37 | 0.000199526 | 5,011.9 | ≈ 0.0002, about 1 in 5,000 | 4–8, … |
    | `I` | 73 | 40 | 0.0001 | 10,000 | 0.0001, 1 in 10,000 | 17–19, … |
    | `J` | 74 | 41 | 0.0000794328 | 12,589 | ≈ 0.00008, about 1 in 13,000 | 30, … |

    Rounding: decimals to one significant figure; "1 in N" to two significant
    figures, and to a whole number below 10 (as "about 1 in 5,000" for Q37 in
    F-FASTQ-002's texts). `F` is Phred's question, so the slide leaves it out.
    Checks used in feedback: a 30% chance of error is about Q5
    (−10·log10 0.3 = 5.2); 1 in 30 is about Q15 (10·log10 30 = 14.8).
  - Across the 32 recorded FASTQ heads (40 records each) the qualities run
    from `#` (Q2) to `J` (Q41).

  *Simplify:* "Subtract 33 from the character's code to get Q; `!` is Q0."
  *Avoid:* "Q is the ASCII code itself"; "Q is a percentage". *Source:*
  Cock_2009 ("since ASCII 32 is the space character, Sanger FASTQ files use
  ASCII 33–126 to encode PHRED qualities from 0 to 93 (i.e. PHRED scores with
  an ASCII offset of 33)"; "The '@' and '+' characters have dual usage as line
  markers or anywhere within the quality string"); for Illumina's own FASTQ
  files (Cock_2009 predates Illumina 1.8): Illumina BaseSpace help, "Quality
  Scores" (https://help.basespace.illumina.com/files-used-by-basespace/quality-scores:
  "the quality score is represented as the character with an ASCII code equal
  to its value + 33"); the recorded reads in
  `app/packages/content/data/fastq/`. *Verified:* [lit] 2026-11-27 (Europe PMC
  full text, PMC2847217, read by the author); [vendor] 2026-11-27 (Illumina
  page read; source added after the science review of 2026-11-27); [run]
  2026-11-27 (characters and positions read from the head files). Science
  review 2026-11-27: numbers recomputed, approved.

- **F-FASTQ-003 — Size of the Launch Bay file.**
  - The simulated library HM27_sensitive_rep1 (tube 1, always Kit A,
    ADR-0010) holds 27,760,262 read pairs (`design.json` of the version-3
    dataset).
  - Each of its two FASTQ files therefore has 27,760,262 records, that is
    111,041,048 lines (4 per record, F-FASTQ-001). File sizes: 1,391,855,221
    and 1,434,655,351 bytes (gzip). FastQC's "Total Sequences" for
    HM27_sensitive_rep1_raw_1 is 27,760,262.

  *Simplify:* "about 28 million reads in this file". *Avoid:* "The number of
  lines is the number of reads." *Source:*
  `app/packages/content/data/fastq/libraries.json`
  (`app/tools/qc-reports/build_qc_assets.py`); the pipeline's FastQC report.
  *Verified:* [run] 2026-11-13. (Until 2026-11-13 this fact described the
  airway run SRR1039508: 22,935,521 read pairs.)
## QC

- **F-QC-001 — Expected FastQC "fails".** Random-hexamer priming biases base
  composition over the first ~12 bases, so FastQC's per-base sequence content
  module flags nearly all RNA-seq libraries. *Avoid:* "Any red flag means bad
  data." *Source:* Hansen_2010; FastQC documentation (Andrews_FastQC).
  *Verified:* [lit].
- **F-QC-002 — MultiQC.** Aggregates per-sample QC from many tools into one
  report. *Source:* Ewels_2016. *Verified:* [lit].
- **F-QC-003 — Mapping rate.** Typical human RNA-seq maps ~70–90% of reads to
  the genome (including multi-mapping reads). *Source:* Conesa_2016. *Verified:* [lit].
- **F-QC-006 — What degraded RNA does to a poly(A) library.** RNA
  integrity is measured as a RIN (F-RNA-001). When degraded RNA is selected
  with oligo-dT (poly-T capture), only the pieces still joined to the poly(A)
  tail are kept: coverage shifts to the 3' end of the transcripts, long
  transcripts are under-represented and duplicate reads increase as the RIN
  falls (Sigurgeirsson_2014). Degradation changes the measured expression in
  a way that differs between genes, and degraded samples separate from intact
  ones along the first principal component (Gallego_Romero_2014, which finds
  that these gene-specific effects are not explained by the distance from the
  poly(A) tail alone). In the game's simulation the damage also gives short
  inserts (adapter read-through) and few distinct molecules, as low-input
  libraries do (F-SIM-010). *Simplify:* "Broken RNA gives a library of short,
  repeated 3' ends." *Avoid:* "Low RIN only lowers the number of reads."
  *Source:* Sigurgeirsson_2014 (doi:10.1371/journal.pone.0091851, PMID
  24632678); Gallego_Romero_2014 (doi:10.1186/1741-7007-12-42); Illumina
  TruSeq Stranded mRNA Reference Guide (doc 1000000040498). *Verified:* [lit]
  DOIs checked on Crossref (2026-11-13, 2026-11-14); Sigurgeirsson_2014
  abstract read 2026-11-14 (systematic effects of RIN on gene coverage,
  false positives in DE and duplicate reads); the 3' bias and long-transcript
  wording from its full text, per the science review of 2026-11-14.
- **F-QC-007 — Qualimap's 5'-3' bias.** Over the 1,000 most-covered
  transcripts, the median ratio of the mean coverage of the 5'-most 100
  bases to that of the 3'-most 100 bases: 1 = even coverage, below 1 =
  coverage shifted to the 3' end (as with degraded RNA in poly(A) libraries).
  In the game's runs RustQC 0.2.1 computed it (`use_rustqc: true`) and
  MultiQC read it with its Qualimap module: 1.10–1.14 (healthy Kit A),
  0.98–1.04 (healthy Kit B), 0.52 / 0.51 (tube 6, Kit A / Kit B; full runs on
  the current reads, run_v4b, F-SIM-010; `qc_metrics.json`). *Simplify:* "Below 1:
  reads pile up at the 3' end." *Avoid:* "Above 1 means degraded."
  *Source:* Okonechnikov_2016 (doi:10.1093/bioinformatics/btv566); Qualimap
  documentation, RNA-seq QC, Transcript coverage profile
  (http://qualimap.conesalab.org/doc_html/analysis.html, read 2026-11-26):
  "5’-3’ bias is the ratio between both biases. To compute these values for
  each transcript mean coverage along with mean coverage in first 100 bp (5’
  region) and last 100 bp (3’region) are calculated and collected.
  Afterwards, the collected values are sorted and median is selected from
  each array to compute the ratios." The page does not give the number of
  transcripts; the 1,000 is RustQC's ("5'-3' bias number of top transcripts
  = 1000"). RustQC `star_salmon/rustqc/qualimap/<sample>/rnaseq_qc_results.txt`
  of run_v4b (tube 6, Kit A: region size 100, 1,000 top transcripts, 5' bias
  0.30, 3' bias 0.69, 5'-3' bias 0.52). *Verified:* [run] 2026-11-26
  (science review of run_v4b; documentation quoted).
- **F-QC-008 — FastQC's duplication and adapter thresholds.** Sequence
  Duplication Levels warns above 20% non-unique reads and fails above 50%;
  Adapter Content warns when any adapter is in more than 5% of reads at a
  position and fails above 10%. The version-3 files match (49.4% duplicates
  warns, 51.0% fails; 6.5% adapter warns, 18% fails). *Simplify:* "Half the
  reads repeated: red." *Avoid:* "A duplication fail means a bad library."
  *Source:* FastQC help pages (Andrews_FastQC); the version-3 reports.
  *Verified:* [run] 2026-11-14 (science review); help-page wording not yet
  quoted.
- **F-QC-009 — FastQC's "Per base sequence quality" plot.** Each box shows
  the quality distribution at one position or a group of nearby positions.
  The central red line is the median, the yellow box the
  inter-quartile range (25–75%), the whiskers the 10% and 90% points, the
  blue line the mean. FastQC 0.12.1 draws the whiskers and the box outline
  in black, each whisker with a horizontal end mark
  (`uk/ac/babraham/FastQC/Graphs/QualityBoxPlot.java`, tag v0.12.1, read
  2026-11-24). The background divides the y axis into very good
  (green), reasonable (orange) and poor (red) quality; the plots of FastQC
  0.12.1 draw the limits at Q28 and Q20. Quality on most platforms falls as
  the run progresses, so calls in the orange area towards the end of a read
  are common. The module warns when the lower quartile of any position is
  below 10 or its median below 25, and fails below 5 or 20. *Simplify:* "one
  box per position; boxes in the green are good". *Avoid:* "a warning means
  the file is unusable". *Source:* FastQC help, "Per Base Sequence Quality"
  (https://www.bioinformatics.babraham.ac.uk/projects/fastqc/Help/3%20Analysis%20Modules/2%20Per%20Base%20Sequence%20Quality.html,
  read 2026-11-23); the band limits from the game's own FastQC 0.12.1
  reports (`app/packages/client/public/data/fastqc/`). *Verified:* [doc]
  2026-11-23; band limits [run] 2026-11-23.
- **F-QC-010 — How to read a PCA plot of samples.** Principal component
  analysis turns each sample's expression of thousands of genes into a few
  new axes. PC1 is the direction of the largest variance between the
  samples, PC2 the largest of what remains, at right angles to PC1; the
  percentage on each axis is the share of the total variance it explains.
  The game's PCA (`build_scenarios.R`, `pca_of`) and DESeq2's `plotPCA` use
  the variance-stabilised values of the 500 most variable genes, so the
  percentages are shares of that variance. Samples close together have
  similar expression profiles. The axes are not in counts (the scores are
  weighted sums of the transformed values), and the sign of a component is
  arbitrary (the plot can come out
  mirrored), so only distances and groupings matter. The cause of a split
  is found by colouring the points by a known variable (condition, batch,
  cell line). nf-core/rnaseq's DESeq2 QC step draws such a PCA (F-NF-005).
  *Simplify:* "A map of the samples: close means similar; PC1 shows the
  biggest difference." *Avoid:* "Left means low expression"; "The split
  along PC1 is always the biology being studied" (a batch can drive it,
  F-BATCH-001). *Source:* Jolliffe_2016 (Phil Trans R Soc A,
  doi:10.1098/rsta.2015.0202); Love_2016 (F1000Research RNA-seq workflow,
  doi:10.12688/f1000research.7035.2). *Verified:* [lit] 2026-11-25
  science-reviewer (DOIs on Crossref, abstracts on Europe PMC).
- **F-QC-005 — FastQC's "Per sequence GC content" warning.** The module
  compares the reads' GC distribution with a normal distribution fitted to
  the observed data; it warns when the summed deviation exceeds 15% of reads
  and fails above 30%. In the game's 32 whole files (ADR-0010) it passes in
  all; in the second-version files it warned in 8 of 16. *Simplify:* "FastQC expects a bell curve and warns
  when more than 15% of reads lie off it." *Avoid:* "A GC warning means
  contamination." Why RNA-seq curves deviate is not stated in the game
  ([UNVERIFIED] for these reads). *Source:* FastQC help, "Per Sequence GC
  Content"; `packages/content/data/fastq/fastqc_summary.json`. *Verified:*
  [doc][run] 2026-11-13 (science review); version-3 files [run] 2026-11-14.
- **F-QC-004 — Adapter dimers in the real airway FastQC reports.** *Describes
  the airway data (retired from the game, ADR-0009).*
  - FastQC 0.12.1 flags "Overrepresented sequences" when one sequence exceeds
    0.1% of reads (fail above 1%). "Adapter Content" warns above 5% (fail
    above 10%).
  - On the first 200,000 reads of each airway file, every module passes
    except "Overrepresented sequences", which warns in two files. In
    SRR1039508_1, 0.28% of reads are one sequence; in SRR1039509_1 it is 0.81%.
    FastQC names the source "TruSeq Adapter, Index 2" and "Index 4" — each
    sample's own index adapter.
  - These reads are pure adapter: two adapters joined with no cDNA (adapter
    dimers). Their adapter start was inside the 12 bases the authors removed
    (F-LIB-013). So Trim Galore's rules keep 562 of the 563 such reads in
    SRR1039508_1 (read 1 on its own; in the paired run 377 of these pairs are
    removed because read 2 falls below 20 bases, F-TRIM-010).

  *Simplify:* "A small share of adapter dimers: noted, not a reason to
  re-sequence." *Avoid:* "Any warning means the run failed."
  *Source:* `packages/content/data/fastq/fastqc_summary.json` and the
  FastQC data files (`tools/qc-reports/build_qc_assets.py`); FastQC 0.12.1
  `Configuration/limits.txt`; Trim Galore check with `trimRead()` (matches
  Trim Galore 2.3.0 on 48 reads, science review 2026-11-09). *Verified:* [run] 2026-11-09.

## TRIM

- **F-TRIM-001 — Trimmers in nf-core/rnaseq.** Default `--trimmer trimgalore`
  (enum: `trimgalore`, `fastp`). In 3.27.0 Trim Galore is version 2.3.0, a
  self-contained program (F-TRIM-004). *Source:* vendored 3.27.0
  `nextflow_schema.json`; pinned reference (`nfcore-rnaseq-reference.md`).
  *Verified:* [pipeline][run].
- **F-TRIM-002 — Adapter read-through.** When the insert is shorter than the
  read length, the read continues into the adapter; Trim Galore finds and
  removes it (`AGATCGGAAGAGC`, the Illumina adapter prefix, auto-detected).
  *Avoid:* "Adapters in reads mean contamination." *Source:* Martin_2011
  (concept); captured Trim Galore 2.3.0 report. *Verified:* [lit][run].
- **F-TRIM-003 — Stricter trimming discards more data.** On the nf-core test
  data, raising the quality cutoff from 20 to 30 increased WT_REP1 read pairs
  removed as too short from 0.43% to 5.73%. *Source:*
  `docs/research/nfcore-resume-experiment.md`. *Verified:* [run].

- **F-TRIM-004 — Trim Galore 2.x is self-contained.** Trim Galore v2.0 is a
  Rust rewrite, "a single binary with zero external dependencies"; 2.3.0
  trims adapters itself and writes a Cutadapt-format report ("This is
  cutadapt 4.0 (compatible; for MultiQC backwards compatibility)").
  *Simplify:* "Trim Galore cuts off adapters and poor-quality ends."
  *Avoid:* "nf-core/rnaseq 3.27.0 runs Cutadapt." *Source:* TrimGalore (README,
  read 2026-11-08); captured 3.27.0 trimming report. *Verified:* [run] + tool documentation.

- **F-TRIM-005 — Trim Galore 2.3.0 settings in nf-core/rnaseq 3.27.0.**
  - 3′ quality trimming at `--quality` (default 20; 30 in our q30 run).
  - Adapter `AGATCGGAAGAGC`, auto-detected, with a maximum error rate of 0.1.
  - Stringency 1 bp: even a single trailing base matching the adapter start
    is trimmed. That is why the nf-core test data showed 38.9% of reads "with
    adapters", mostly 1–2 bases.
  - A pair is removed if either read ends up shorter than 20 bp.

  *Avoid:* "Only reads containing the whole adapter are trimmed." *Source:*
  captured Trim Galore 2.3.0 report
  (`app/tools/nfcore-capture/captured/…/format-exemplars/trimgalore/WT_REP1_trimmed_1.fastq.gz_trimming_report.txt`).
  *Verified:* [run] 2026-11-09.
- **F-TRIM-006 — Trimmed read files and their QC.**
  - Trim Galore writes `<sample>_trimmed_1_val_1.fq.gz` and
    `<sample>_trimmed_2_val_2.fq.gz`.
  - nf-core/rnaseq publishes them only with `--save_trimmed`
    (default `false`).
  - Trim Galore's built-in quality check runs on them (the pipeline passes
    `--fastqc_args`; F-TRIM-009, F-TRIM-010):
    `results/fastqc/trim/<sample>_trimmed_1_val_1_fastqc.html`.
  - The reports are saved as
    `results/trimgalore/<sample>_trimmed_1.fastq.gz_trimming_report.txt`.

  *Source:* captured 3.27.0 results tree; vendored `nextflow_schema.json`
  (`save_trimmed`). *Verified:* [run][pipeline] 2026-11-09.
- **F-TRIM-007 — How often reads run into the adapter.**
  - 11,259 of the first 200,000 reads of HM27_sensitive_rep1_1 (Kit A; 5.6%)
    contain the full `AGATCGGAAGAGC`; in the healthy Kit A files 5.5–5.7%,
    in the healthy Kit B files 5.3–5.4%, in tube 6's files about 14.6%
    (F-SIM-010). (Recording of 2026-11-25, realistic-reads data; the
    version-3 files gave 2.8–2.9% for Kit A and 6.3–6.5% for Kit B, so the
    claim that Kit B gives more read-through no longer holds for these
    files.)
  - Read-through needs an insert shorter than the 100 bases sequenced. The
    simulated fragments of the practice run have a mean length of 183 bases
    (SD 76; Salmon's estimate from the alignments, `meta_info.json`).

  *Simplify:* "Most inserts are longer than the read." *Avoid:* "Every read
  ends in adapter." *Source:* `packages/content/data/fastq/adapter_reads.json`;
  `manual_runs.json` (run `salmon.quant`). *Verified:* [run] 2026-11-14; adapter
  counts re-read from `adapter_reads.json` (dated 2026-11-25) on 2026-11-25; the
  fragment length re-read 2026-11-26 from the 2,000,000-pair recording
  (ADR-0020; the 200,000-pair recording gave 182, SD 74). (The
  airway reads of the earlier recording: 0.18%, 75-base reads.)
- **F-TRIM-008 — The practice run's trimming report (real).**
  - Trim Galore 2.3.0, default settings, on the first 2,000,000 read pairs of
    HM27_sensitive_rep1 (`raw_reads/HM27_sensitive_rep1_{1,2}.fastq.gz`).
  - "Reads with adapters": 790,809 of read 1 (39.5%) and 810,495 of read 2
    (40.5%). In read 1, 445,337 of them lost 1 base, 133,444 lost 2 and
    39,315 lost 3 (stringency 1, F-TRIM-005); the adapter's first base is A,
    and about one read in four ends in A by chance (the report's "expect"
    column: 500,000).
  - 13,634,689 bp (6.8%) of read 1 were quality-trimmed.
  - 5,379 pairs (0.27%) were removed because a read fell below 20 bases;
    1,994,621 pairs remain. The report also counts 2,628 read-1 and 2,643
    read-2 reads whose mate alone was too short; without `--retain_unpaired`
    they are not written to any file.

  *Avoid:* "A third of the reads contained adapter." *Source:*
  `packages/content/data/manual/manual_runs.json` (run `trimgalore.run`,
  `app/tools/manual-capture/capture_manual.py`). *Verified:* [run] re-read
  2026-11-26 from the recording at 2,000,000 read pairs (ADR-0020; the
  200,000-pair recording of fed2aeb gave 79,238 reads with adapters (39.6%)
  and 509 pairs removed (0.25%)); science review of the 200,000-pair figures
  2026-11-25.
- **F-TRIM-009 — Quality check of the trimmed practice reads (real).**
  - `trim_galore --fastqc` checks the trimmed files when the trimming is done.
    Trim Galore 2.3.0 does it with a built-in engine ("bundled fastqc-rust
    library; no external Java or FastQC binary needed") and writes "FastQC
    0.12.1-compatible" `*_fastqc.html` / `*_fastqc.zip` next to each trimmed
    file (`trimmed/HM27_sensitive_rep1_1_val_1_fastqc.html`).
  - Read 1, before → after trimming: 2,000,000 → 1,994,621 sequences; length
    100 → 20–100.
  - Before trimming every module passes except "Per base sequence content"
    and "Adapter Content", which warn (random-hexamer bias at the first
    bases, F-SIM-009; the whole files also warn or fail on duplication).
    After trimming "Adapter Content" passes.
  - "Sequence Length Distribution": PASS → WARN (the reads now differ in
    length).
  - "Per base sequence content" now fails (before trimming it warned), and
    the last position is new: at position 100 A is 0.0% (G 24.4, T 39.3,
    C 36.3); at positions 98–99 A is 22.2%. Before trimming A was 26.0% at
    position 100. Of the 880,950 trimmed read-1 reads still 100 bases long,
    none ends in A (T 346,020, C 320,135, G 214,795): every read that ended
    in A lost that base (stringency 1, F-TRIM-005, F-TRIM-008).
  - Read 2 shows the same: "Per base sequence content" warn → fail; at
    position 100 A is 0.0% (G 25.9, T 39.1, C 35.0); 865,766 reads still 100
    bases long, none ending in A.
  - (Recording of 2026-11-26 at 2,000,000 read pairs, ADR-0020. The
    200,000-pair recording of fed2aeb gave the same module verdicts and base
    percentages within 0.2 points, with 87,754 full-length read-1 reads.)

  *Simplify:* "After trimming, the reads that are still full length never end
  in A, so the base mix of the last position is uneven too." *Avoid:* "The FAIL
  means the trimmed reads are bad"; "FastQC (the Java program) ran": the
  check is Trim Galore's own. *Source:* real run of the practice commands
  (`app/tools/manual-capture/capture_manual.py`, `manual_runs.json` →
  `fastqc`; the trimmed files and their `*_val_{1,2}_fastqc.zip`);
  `trim_galore --help` (2.3.0). *Verified:* [run] 2026-11-13; statuses, base
  percentages and counts re-read 2026-11-26 from the 2,000,000-pair
  recording (the FastQC data of the trimmed files and the trimmed reads).
- **F-TRIM-010 — Why "Overrepresented sequences" passes after trimming; the built-in check equals FastQC.**
  *The first three points describe the airway recording (retired, ADR-0009):
  the game's simulated reads have no adapter dimers, and their
  "Overrepresented sequences" passes before and after trimming. The last
  point still holds.*
  - In the practice run, 377 of the 563 adapter-dimer pairs of read 1
    (F-QC-004) are removed by the pair filter because their read 2 is
    quality-trimmed below 20 bases; none is removed through read 1. 186
    remain, 182 of them still sharing the first 50 bases: 0.092% of 198,182
    reads, just under FastQC's 0.1% limit, so the module passes. The dimer
    sequence itself is not cut (its adapter start was removed by the authors,
    F-LIB-013).
  - Java FastQC 0.12.1 run on the same trimmed files gives the same 11
    verdicts and the same per-base values as Trim Galore 2.3.0's built-in
    check.
  - Of the 128,694 trimmed read-1 reads still 63 bases long, none ends in A
    (C 47,930, T 47,240, G 33,524); 50,615 of the 200,000 raw reads ended in A.
  - The check is built in since Trim Galore 2.1.0; earlier versions started
    an external `fastqc`. nf-core/rnaseq 3.27.0 runs TRIMGALORE with
    `--fastqc_args '-t N'` and publishes its `*.{html,zip}` to `fastqc/trim`:
    the same built-in check.

  *Simplify:* "Most adapter-dimer pairs had an unreadable read 2 and were
  removed as too short; the few left are below FastQC's limit." *Avoid:*
  "Trimming cut the adapter dimers out"; "PASS means none are left".
  *Source:* science-reviewer's re-run of the recorded command and of FastQC
  0.12.1 (`quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0`) on its output;
  Trim Galore CHANGELOG (2.1.0); `conf/modules/trimgalore.config` (3.27.0).
  *Verified:* [run][pipeline] 2026-11-12 (by the science reviewer; not
  re-run by the author).
- **F-TRIM-011 — The order of Trim Galore's steps.** For each read Trim
  Galore first trims low-quality 3′ ends (`--quality`), then the adapter
  (`--adapter`, `--stringency`), and then removes reads now shorter than
  `--length` (default 20); in paired-end mode the pair is removed if either
  read is too short (F-TRIM-005). Because quality trimming comes first, an
  adapter that lies in a poor 3′ end can be removed by the quality step. The
  game's `trimRead()` (`shared/src/terminal/trim.ts`) follows this order.
  *Simplify:* "First the poor ends, then the adapter, then the reads now too
  short." *Avoid:* "Trim Galore cuts the adapter first." *Source:* Trim
  Galore documentation, overview ("The pipeline runs in this order: Quality
  trimming… Adapter trimming… Length filtering… Paired-end validation",
  https://www.trimgalore.com/guide/overview/, read 2026-11-25; the page
  documents v2.6.0, the pin is 2.3.0). *Verified:* [doc] 2026-11-25 (author);
  [run] 2026-11-25 science-reviewer: Trim Galore 2.3.0 on a read whose adapter
  starts inside a Q2 tail kept 81 bases (quality first), not 84 (adapter
  first); the six `TRIM_EXAMPLES` reads give the same lengths in Trim Galore
  2.3.0 and Cutadapt 5.0 (100, 85, 62, 70, 99, 16; read 6 removed with its
  mate).

- **F-TRIM-012 — How Trim Galore finds the poor 3′ end.** `--quality`
  trimming (Cutadapt's `-q`; Trim Galore 2.x: "Phred-based, from the 3' end
  (BWA algorithm)") subtracts the cutoff (default 20) from each base's Phred
  score, sums these from the 3′ end, and cuts where the sum is lowest (it
  stops once the sum turns positive). It removes the 3′ stretch whose
  qualities are, on balance, below the cutoff: a good base among poor ones
  can go, and an isolated poor base among good ones stays. The game's
  `qualityCut()` (`shared/src/terminal/trim.ts`) implements this; on
  `TRIM_EXAMPLES` it gives the same lengths as Trim Galore 2.3.0 and Cutadapt
  5.0. *Simplify:* "Trim Galore cuts the poor 3′ end, where the quality falls
  below 20." *Avoid:* "Every base below Q20 is removed, wherever it is"; "The
  read is cut at its first base below 20." *Source:* Cutadapt documentation,
  Algorithm details → Quality trimming algorithm
  (https://cutadapt.readthedocs.io/en/stable/algorithms.html, read
  2026-11-25); Trim Galore overview (https://www.trimgalore.com/guide/overview/,
  v2.6.0 docs, read 2026-11-25). *Verified:* [doc + run] 2026-11-25
  science-reviewer (Trim Galore 2.3.0 container; Cutadapt 5.0).
- **F-TRIM-013 — `_val_`: the pairs that passed validation.** With
  `--paired`, after trimming each read, Trim Galore checks every pair: if
  both reads are still at least `--length` long (default 20 bp), the pair is
  written to `READ1_val_1.fq.gz` and `READ2_val_2.fq.gz`; if either read is
  shorter, the pair is removed (by default). *val* stands for validated
  ("validated R1"). Read 2's trimming report counts the pairs under
  "=== Paired-end validation ===": in the practice run, 5,379 of 2,000,000
  pairs removed (0.27%). Trim Galore 2.3.0 `--help` on `--length`: "In
  paired-end mode, both reads must pass". The same block on the terminal
  also prints "Unpaired R1 kept: 2628" and "Unpaired R2 kept: 2643" (in the
  JSON report: `pair_validation.r1_unpaired` and `r2_unpaired`). The docs do
  not define these two counters; read with the docs' `--retain_unpaired`
  ("keeps the surviving read in a separate file", per-side cutoffs
  `--length_1`/`--length_2`, default 35 bp), they count removed pairs whose
  read 1 (or read 2) survived on its own. Nothing of a removed pair is
  written unless `--retain_unpaired` is given (files `…_unpaired_1.fq.gz`,
  `…_unpaired_2.fq.gz`); the game's command does not give it, and the
  recording's outputs have no unpaired file, so these reads leave with their
  pair despite the word "kept". 5,379 − 2,628 − 2,643 = 108 removed pairs are
  in neither count. *Simplify:* "val = validated: both
  reads of the pair are still long enough after trimming." *Avoid:* "val
  means the reads were checked for quality"; "the unpaired reads are kept
  in another file" (only with `--retain_unpaired`). *Source:*
  https://www.trimgalore.com/guide/paired-end/ and
  https://www.trimgalore.com/guide/outputs/ (read 2026-11-26); `trim_galore
  --help` in the pipeline's Trim Galore 2.3.0 container; `manual_runs.json`
  (run `trimgalore.run`). *Verified:* [doc + run] 2026-11-26.

## REF / ALIGN / QUANT

- **F-REF-001 — Matching references.** Genome FASTA and GTF annotation must
  come from the same assembly and a compatible release. *Source:* Conesa_2016.
  *Verified:* [lit].
- **F-REF-002 — Where the reference comes from.** The game's reference is
  GENCODE human release 50 (GRCh38.p14, Ensembl 116; GTF dated 2026-04-08).
  Its release page (`gencodegenes.org/human/release_50.html`, title "GENCODE -
  Human Release 50") lists, with links to
  `https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/`:
  "Comprehensive gene annotation", region CHR, GTF →
  `gencode.v50.annotation.gtf.gz` (124,527,720 bytes); "Genome sequence,
  primary assembly (GRCh38)", region PRI → `GRCh38.primary_assembly.genome.fa.gz`
  (845,635,028 bytes); "Transcript sequences" → `gencode.v50.transcripts.fa.gz`
  (183,554,921 bytes). On 2026-11-13 release 50 was the newest human release
  (the GENCODE human page shows "Release 50"; release_51.html does not exist);
  the game keeps 50 when newer releases appear. *Simplify:* "Genome,
  annotation and transcripts come from one release of one provider." *Avoid:*
  "Take the newest files": an index built from another release no longer
  matches. *Source:* GENCODE pages read 2026-11-13; wget's own lines in
  `app/packages/content/data/manual/refs_runs.json`; Mudge_2025. *Verified:*
  [web][run] 2026-11-13.
- **F-REF-003 — wget and gunzip.** `wget -P DIR URL` saves the file into
  `DIR` ("-P, --directory-prefix=PREFIX save files to PREFIX/..") and creates
  the folder; `gunzip FILE.gz` replaces the file by its unpacked version
  (`-k` keeps the original). Real runs on 2026-11-12 (GNU Wget 1.21.4, one
  home connection): the durations, the unpacked sizes and the first lines of
  each unpacked file are recorded in
  `app/packages/content/data/manual/refs_runs.json` (durations from wget's
  own first and last lines). The transcript file names each sequence
  `>ENST…|ENSG…|…|gene type|`. *Source:* `wget --help`, `gunzip --help`;
  `app/tools/manual-capture/capture_refs.py`. *Verified:* [help][run]
  2026-11-12.

- **F-REF-004 — GENCODE's transcript file covers more than the CHR annotation.**
  - "Transcript sequences" (`gencode.v50.transcripts.fa.gz`) is region ALL:
    "Nucleotide sequences of all transcripts on the reference chromosomes,
    scaffolds, assembly patches and alternate loci (haplotypes)".
  - It holds 670,670 sequences (`grep -c '^>'`; Salmon index: 654,828 kept +
    15,842 exact duplicates removed), while the CHR annotation names 644,292
    transcripts (`num_valid_targets` of the recorded `salmon quant`: the
    transcripts in STAR's transcriptome BAM).
  - In alignment mode Salmon uses only the transcripts named in the BAM
    (F-TOOL-009).

  *Simplify:* "The transcript file holds every annotated transcript, including
  some on alternative copies of regions." *Avoid:* "The transcript file and
  the CHR annotation list exactly the same transcripts." *Source:*
  gencodegenes.org/human/release_50.html, read 2026-11-13; `manual_runs.json`
  (runs `salmon.index`, `salmon.quant`). *Verified:* [web][run] 2026-11-13.
- **F-ALIGN-001 — Spliced alignment.** STAR aligns reads to the genome and can
  split a read across an intron. *Source:* Dobin_2012. *Verified:* [lit].
- **F-ALIGN-002 — An alignment line (SAM).** SAM is a tab-separated text
  format: an optional header (lines starting with `@`), then one line per
  alignment. BAM is the same content compressed. Each alignment line has 11
  fixed columns: 1 QNAME (read name), 2 FLAG (bitwise flag), 3 RNAME
  (reference sequence: a chromosome, or a transcript in the transcriptome
  BAM), 4 POS (1-based leftmost position), 5 MAPQ (mapping quality), 6
  CIGAR, 7 RNEXT and 8 PNEXT (the mate's reference and position; `=` for the
  same reference), 9 TLEN (observed template length), 10 SEQ, 11 QUAL; then
  optional tags `TAG:TYPE:VALUE`. In the CIGAR, each number counts the bases
  of one operation: M alignment match ("can be a sequence match or
  mismatch"), I insertion, D deletion, N skipped region from the reference,
  S soft clipping, among others. "For mRNA-to-genome alignment, an N
  operation represents an intron." M, I, S, = and X add up to the length of
  SEQ; N does not consume read bases. In the trainee's genome BAM, line 7
  (read 1 of a pair, chr2:27071388) is `76M137N23M`: 99 read bases, an
  intron of 137 bases jumped; its mate on line 8 is `35M137N53M`.
  *Simplify:* "137N: the read jumps over 137 bases of the genome, an
  intron." *Avoid:* "N in a CIGAR is an unknown base" (that is N in SEQ);
  "N counts mismatches." *Source:* SAMv1 specification, 12 Aug 2025
  (https://samtools.github.io/hts-specs/SAMv1.pdf, §1.4); `manual_runs.json`
  (`samtools.records`). *Verified:* [doc + run] 2026-11-26.
- **F-ALIGN-003 — STAR's tags and mapping quality.** STAR writes the tags NH
  HI AS nM by default: NH, the number of loci the read maps to (1 = unique);
  HI, which of them this line is (from 1); AS, the alignment score (for pairs,
  of both mates); nM, the mismatches of the (paired) alignment. MAPQ is 255
  for unique reads and int(−10·log10(1 − 1/Nmap)) for multi-mapping reads:
  3 for two loci, 1 for three or four, 0 for more. (In the SAM specification
  255 means "not available"; STAR uses it for unique reads.) Every locus of a
  multi-mapping read gets its own line; all but one are flagged secondary
  (FLAG bit 0x100). In the trainee's BAM the first pair fits two places on
  chr8 (`NH:i:2`, MAPQ 3): four lines, flags 163/83 and 419/339; lines 5–6
  and 9–10 are unique pairs (`NH:i:1`, MAPQ 255); the spliced pair on lines
  7–8 has `nM:i:1`. *Simplify:* "NH:i:2: the read fits two places, and each
  place has its own line." *Avoid:* "A multi-mapping read is written once."
  *Source:* STAR manual 2.7.11b (25 Jan 2024), §5.2.1–5.2.2; SAMtags
  specification, 9 Sep 2024 (NH, HI); `manual_runs.json`. *Verified:*
  [doc + run] 2026-11-26.
- **F-QUANT-001 — Salmon.** Estimates transcript abundances, sharing
  multi-mapping reads probabilistically (EM-style inference). *Avoid:*
  "Multi-mapping reads are discarded." *Source:* Patro_2017. *Verified:* [lit].
- **F-QUANT-002 — nf-core/rnaseq quantification outputs.** Default
  `--aligner star_salmon` writes `star_salmon/salmon.merged.gene_counts.tsv`,
  `…gene_tpm.tsv`, `…gene_counts_length_scaled.tsv`, `…transcript_counts.tsv`
  and others. *Source:* pinned reference. *Verified:* [pipeline][run].
- **F-QUANT-003 — Gene-level summarisation.** tximport summarises transcript
  estimates to genes and supplies length offsets or length-scaled counts for
  count-based DE tools. *Source:* Soneson_2016. *Verified:* [lit].

- **F-QUANT-004 — Salmon counts are estimates.** Gene counts from Salmon
  (`salmon.merged.gene_counts.tsv`) are expected counts and can have decimals
  (e.g. 298.72 in the captured 3.27.0 output); the pipeline's DESeq2 QC script
  rounds them (`DESeqDataSetFromMatrix(countData=round(counts), …)`).
  *Simplify:* "Estimated counts (they may have decimals)." *Avoid:* "Counts
  are always integers." *Source:* captured 3.27.0 outputs; `bin/deseq2_qc.r`
  l.96. *Verified:* [pipeline][run].
- **F-QUANT-005 — Longer transcripts, more reads.**
  - At equal numbers of molecules, a longer transcript is cut into more
    fragments and so gives more reads.
  - TPM divides by transcript length (per kilobase) and then scales each
    sample to one million, to compare genes *within* a sample.
  - DESeq2 compares the *same* gene *between* samples using counts, so length
    cancels — as long as the gene's effective length is the same in every
    sample (nf-core passes Salmon's length estimates on for the rest).

  *Avoid:* "More reads always means more molecules." *Source:* Wagner_2012;
  Zhao_2020; Conesa_2016. *Verified:* [lit] 2026-11-09.
- **F-QUANT-006 — Isoforms; transcript and gene tables.**
  - A gene's exons can be joined in more than one way (alternative
    splicing); each version is one transcript of the gene, an isoform.
    Isoforms share some exons and differ in others; transcripts also differ
    by alternative start and polyadenylation sites. Most human multi-exon
    genes are alternatively spliced: 92–94% of human genes (Wang_2008), about
    95% of multi-exon genes (Pan_2008).
  - A read from a shared exon fits several isoforms; Salmon shares such
    reads between them (F-QUANT-001) and writes one row per transcript in
    `quant.sf`.
  - nf-core/rnaseq joins the samples into `salmon.merged.transcript_counts.tsv`
    and, with tximport, adds up each gene's transcripts into
    `salmon.merged.gene_counts.tsv` (F-QUANT-002, F-QUANT-003; 3.27.0
    `modules/nf-core/tximeta/tximport/templates/tximport.r`: `txOut = TRUE`
    for the transcript table, l.211/228; `summarizeToGene`, which sums each
    gene's transcripts, for the gene table, l.235/269). The game's DESeq2
    analysis uses the gene counts.

  *Simplify:* "One gene, several transcripts (isoforms); the pipeline gives
  counts for both." *Avoid:* "One gene makes one RNA"; "Salmon counts
  genes directly." *Source:* Wang_2008 (Nature, doi:10.1038/nature07509);
  Pan_2008 (Nat Genet, doi:10.1038/ng.259); pinned reference (output files).
  *Verified:* [pipeline] (output files; `tximport.r` read by the
  science-reviewer, 2026-11-25); [lit] 2026-11-25 science-reviewer (DOIs on
  Crossref, abstracts on Europe PMC).
- **F-QUANT-007 — One tximport run merges every sample's Salmon results.**
  In nf-core/rnaseq 3.27.0 (`--aligner star_salmon`),
  `QUANTIFY_BAM_SALMON:QUANT_TXIMPORT_SUMMARIZEDEXPERIMENT` runs
  `CUSTOM_TX2GENE`, then `TXIMETA_TXIMPORT` once over all samples (meta id
  `all_samples`, prefix `salmon.merged.gene`) unless merging is skipped. It
  reads each `quant.sf` with `tximport(type = 'salmon', txOut = TRUE)`;
  `summarizeToGene` with the default `countsFromAbundance = "no"` sums each
  gene's transcript counts into `gene_counts.tsv`; `"lengthScaledTPM"` gives
  `gene_counts_length_scaled.tsv` and `"scaledTPM"` `gene_counts_scaled.tsv`.
  The game's pilot count table (ADR-0020) must be built the same way, with
  the default table (its counts have decimals: F-QUANT-004).
  *Simplify:* "Salmon counts each sample's transcripts; tximport joins the
  samples into one table and adds up each gene's transcripts." *Avoid:*
  "Salmon counts genes directly"; "gene_counts.tsv is length-scaled."
  *Source:* 3.27.0 `subworkflows/nf-core/quant_tximport_summarizedexperiment/main.nf`
  l.60–70; `modules/nf-core/tximeta/tximport/templates/tximport.r` l.211,
  235–237, 269–271; `conf/modules/quantify_bam_salmon.config` l.36;
  tximport 1.30.0 `summarizeToGene` signature. *Verified:* [pipeline]
  2026-11-26 science-reviewer (local 3.27.0 checkout, a1fcddd, and R); line
  numbers re-read by the author the same day.
- **F-QUANT-008 — Two routes to Salmon's counts.** In nf-core/rnaseq 3.27.0
  the default `--aligner star_salmon` has STAR align the reads to the genome
  and also write them as transcript alignments (`--quantMode
  TranscriptomeSAM`, `Aligned.toTranscriptome.out.bam`); Salmon counts from
  that BAM in alignment mode (`-t transcripts.fa -a BAM`), with no Salmon
  index (F-IDX-007). (The FASTA changes nothing with the pipeline's default
  options; the course's command leaves it out, F-TOOL-015.) `--pseudo_aligner salmon` runs Salmon in reads mode on
  the FASTQ files (`--index`): Salmon places the reads on the transcripts
  itself (selective alignment, F-IDX-010) with its own index. Both routes run
  the same `SALMON_QUANT` process and the same inference (F-QUANT-001), which
  shares out reads that fit several transcripts and writes `quant.sf`. The
  placements are weighted differently: STAR's transcriptome BAM carries no
  alignment score, so every placement of a fragment weighs the same
  (F-TOOL-008), while Salmon weights its own placements by their scores. The
  estimates are therefore close, not identical. The pseudo-aligner runs *in
  addition to* the `--aligner` workflow unless `--skip_alignment` is set,
  "mainly because it allows you to obtain QC metrics with respect to the
  genomic alignments"; with `--skip_alignment` there is no genome BAM, so the
  genome-alignment QC (RSeQC, Qualimap, dupRadar, duplicate marking) does not
  run. Combined with `--skip_quantification_merge`, pseudo-alignment only is
  the docs' "fastest possible per-sample quantification". In a params file
  (the form the game shows, nfcore-rnaseq-reference §2) the settings are
  `aligner: star_salmon`, or `pseudo_aligner: salmon` with
  `skip_alignment: true`: Nextflow 26.04 rejects a boolean typed on the
  command line. *Simplify:* "Two routes to Salmon's counts: only the step that
  decides which transcripts each read fits differs, and the counting is the
  same. STAR's route also gives genome alignments for quality checks; Salmon
  alone is faster." *Avoid:* "Salmon always needs its index"; "the two routes
  use different counting methods"; "the two routes give identical counts";
  "Salmon alone runs the genome-alignment QC". *Source:* 3.27.0
  `docs/usage.md` l.296 ("Alignment options") and l.466–503 ("Per-sample
  quantification (`--skip_quantification_merge`)"); `docs/output.md` l.342
  ("By default, the transcriptome-level BAM files generated by STAR are
  provided to Salmon") and l.291–293 (`star_salmon/`,
  `*.Aligned.toTranscriptome.out.bam`); `conf/modules/align_star.config`
  l.17, 25 (`--quantMode TranscriptomeSAM`);
  `conf/modules/quantify_pseudo_alignment.config` l.6–7 (one `SALMON_QUANT`
  selector for both routes); `modules/nf-core/salmon/quant/main.nf`
  (alignment mode with a BAM and `transcript_fasta`, reads mode with
  `--index`); `workflows/rnaseq/main.nf` l.202–223, l.273 (STAR only
  without `skip_alignment`), l.520–535 and l.566 ff. (duplicate marking and
  the QC run on the genome BAM channel); Salmon 2.7.0 `salmon quant --help`. *Verified:* [pipeline] 2026-12-02 (local 3.27.0 checkout,
  a1fcddd; line numbers re-read by the author; science review the same day).

## IDX — indexes (why and how aligners look reads up)

- **F-IDX-001 — Why an index.** Comparing each read with every position of
  the reference is far too slow: the human genome has about 3.1 billion
  letters and a sample has tens of millions of reads. Aligners therefore
  build an index of the reference once and then look each read up; the index
  is reused for every sample aligned to the same reference. *Simplify:* "The
  slow work is done once; then each read is looked up." *Avoid:* "The index is
  a compressed copy of the genome", and the index at the back of a book: a
  book's index lists chosen words, STAR's lists every position of the genome
  in sorted order (F-IDX-002; comparison removed from the game, instructor's
  notes part 4, 2026-12-01). The "3 years at a billion
  comparisons per second" figure used in the game is an illustration, not a
  benchmark (3.1 × 10⁹ × 3 × 10⁷ comparisons). *Source:* Dobin_2012;
  Patro_2017. *Verified:* [lit] 2026-11-11.
- **F-IDX-002 — STAR's index is a sorted list of genome positions.** STAR
  stores every position of the genome sorted by the sequence that follows it
  (an uncompressed suffix array, file `SA`; the sequence itself is file
  `Genome`). A read is looked up by binary search: each step halves the
  candidates, so about 32 steps cover 3.1 billion positions (2³² ≈ 4.3
  billion; the real array holds both strands: 5,897,255,510 genome entries,
  6,175,964,710 with the annotated junctions of F-IDX-004, so 33 steps). A
  prefix table (`SAindex`, 1.57 GB, `--genomeSAindexNbases`, default 14)
  gives, for every possible first 14 letters, where that block of `SA`
  starts, and replaces most of the first halvings; STAR needs all three files
  (`Genome`, `SA`, `SAindex`) to align. *Simplify:* "Sorted like a dictionary;
  each step halves the list"; "SAindex: shortcuts into SA". *Source:*
  Dobin_2012; STAR 2.7.11b `--help` (`genomeSAindexNbases`); the game's index
  (`SA` 25,475,854,432 bytes of 33-bit entries, `GstrandBit 32` in
  `genomeParameters.txt`). *Verified:* [lit][help] 2026-11-11; entry count
  with junctions [run] 2026-12-01 (instructor's question on `SAindex`).
- **F-IDX-003 — STAR's search.** STAR finds the longest stretch from the
  start of the read that matches the genome exactly (maximal mappable prefix),
  starts a new search where the match ends, and stitches nearby pieces into
  one alignment; the skipped genome between two pieces of a spliced read is
  the intron (`N` in the CIGAR string, e.g. `51M800N49M`). The same mechanism
  lets STAR find junctions that are not in the annotation. *Source:*
  Dobin_2012. *Verified:* [lit] 2026-11-11.
- **F-IDX-004 — Annotated junctions are built into STAR's index.** With
  `--sjdbGTFfile` at index building, STAR inserts the annotated junctions
  (`--sjdbOverhang` letters on each side; default 100, "ideally = (mate_length
  - 1)"). The GTF gave the game's index (GRCh38 primary assembly + GENCODE v50, built by
  nf-core/rnaseq 3.27.0) 696,803 annotated junctions, of which STAR inserted
  696,773 ("number of new junctions" in `Log.out`). **Where they go:** each
  junction becomes one joined sequence (the last 100 letters of the upstream
  exon + the first 100 of the downstream exon) appended after the last
  chromosome in `Genome`, with one spacer letter after each: `Genome` is
  3,278,439,341 bytes = 3,138,387,968 (the chromosomes with padding, last
  line of `chrStart.txt`) + 696,773 × 201 = 140,051,373. Their positions are
  sorted into `SA` with the genome's own: 696,773 × 200 × 2 strands =
  278,709,200 extra entries (F-IDX-002). A read that matches a joined
  sequence is reported back on the genome as a spliced alignment (`N` in the
  CIGAR). Minimum overhang (letters of the read on the short side of the
  junction) for an alignment across an annotated junction:
  `--alignSJDBoverhangMin`, STAR default 3, nf-core/rnaseq 1; across a new
  junction `--alignSJoverhangMin` 5 (to be listed in `SJ.out.tab`, a new
  junction needs more: `--outSJfilterOverhangMin 30 12 12 12` by motif).
  nf-core/rnaseq's `--twopassMode Basic` re-inserts junctions found in a
  first pass. *Simplify:* "STAR adds each known junction to the index as a
  joined sequence"; "at a junction not in the annotation, each piece of the
  read needs at least 5 letters". *Source:* STAR 2.7.11b `--help`; `Log.out`,
  `chrStart.txt`, `sjdbInfo.txt` and `genomeParameters.txt` of the index
  build; `conf/modules/align_star.config` (3.27.0). *Verified:* [help][pipeline]
  2026-11-11; junction counts [run] 2026-11-13; placement in `Genome` and
  `SA` [run] 2026-12-01 (file-size arithmetic, exact).
- **F-IDX-005 — Size and cost of the human STAR index (real).** GRCh38
  primary assembly + GENCODE v50, STAR 2.7.11b: `Genome` 3.28 GB, `SA`
  25.5 GB, `SAindex` 1.57 GB (about 30 GB in all, loaded into memory to
  align); nf-core/rnaseq built it in 33 min with 16 threads. Loading it for
  the practice alignment took 38 s; aligning 199,993 read pairs then took 6 s.
  `--genomeFastaFiles` must be plain text ("they *cannot* be zipped").
  *Source:* index built by nf-core/rnaseq 3.27.0 (file sizes, `Log.out`);
  `manual_runs.json` (runs `star.index`, `star.align`). *Verified:* [run]
  2026-11-13.
- **F-IDX-006 — Salmon's index is a dictionary of words.** `salmon index`
  cuts the transcript sequences into overlapping words of k letters (k-mers;
  default 31), stores each different word once and records which transcripts
  contain it and where. A read's words are looked up exactly; the candidate
  placements are then scored by alignment (selective alignment). The game's
  index of the GENCODE v50 transcripts (Salmon 2.7.0, no decoys) holds
  654,828 sequences after 15,842 exact duplicates were removed, took 95 s
  with 8 threads and is 2.1 GB on disk. How it is built and used: F-IDX-009,
  F-IDX-010. *Simplify:* "A dictionary of
  31-letter words: one lookup says which transcripts contain the word."
  *Source:* Patro_2017; Salmon 2.7.0 `salmon index --help`;
  `manual_runs.json` (run `salmon.index`). *Verified:* [lit][help] 2026-11-11;
  [run] 2026-11-13; time re-read 2026-12-01 from the current recording (95.1 s).
- **F-IDX-007 — Salmon's index in nf-core/rnaseq.** When a genome FASTA is
  given, the pipeline's `SALMON_INDEX` adds the genome as decoys
  (`-d decoys.txt` on a transcripts + genome file): a read that fits the
  genome better than any transcript is discarded. In the default
  `star_salmon` route the Salmon index is built only for the strandedness
  check of samples marked `auto` (F-NF-004); counting uses STAR's
  transcriptome BAM. `--star_index` and `--salmon_index` reuse existing
  indexes. The game's manual station builds the index without decoys (a
  stated simplification). In the `star_salmon` + `auto` route the index is
  built inside the strandedness subworkflow. *Source:*
  `modules/nf-core/salmon/index/main.nf`, `workflows/rnaseq/main.nf`
  l.200–223, `subworkflows/nf-core/fastq_subsample_fq_salmon/main.nf`,
  `subworkflows/local/prepare_genome_indices/main.nf`,
  `nextflow_schema.json` (3.27.0). *Verified:* [pipeline] 2026-11-11.

- **F-IDX-008 — An index is built once and shared.** An index depends only on
  the reference files and the tool version, not on the samples, so it is
  built once and reused. nf-core/rnaseq accepts ready-made indexes
  (`star_index`, `salmon_index`) and builds them itself only when they are
  missing. In the game the trainees build STAR's index themselves, with a
  command they are given whole, at the STAR station (`star_index/`, played
  back from the recorded build of F-IDX-005; instructor's notes part 4,
  2026-12-01). Salmon's index is an optional step of the Salmon console
  (instructor's decision, 2026-12-02; ADR-0026 amendment), also given whole:
  `salmon index --transcripts genome/gencode.v50.transcripts.fa --index
  salmon_index --kmerLen 31 --threads 8`, which writes `salmon_index/` and is
  played back from the recorded build of F-IDX-006. Counting (`salmon quant`
  on STAR's transcriptome BAM, the required step) uses no index (F-IDX-007);
  only the optional library-type check uses `salmon_index`. The workstation
  has no ready-made `index/salmon`.
  *Simplify:* "Made once from the reference, then used for every sample."
  *Source:* pinned pipeline 3.27.0 parameters; F-IDX-005, F-IDX-006;
  `manual_runs.json` (run `salmon.index`). *Verified:* [pipeline] 2026-11-12;
  game wording updated 2026-12-02.
- **F-IDX-009 — Building Salmon's index.** What `salmon index` (Salmon 2.7.0,
  `--kmerLen 31`) does with the transcripts:
  - **Words.** It reads every k-letter word (k-mer, k = 31) of every
    transcript, one starting at each letter: a transcript of L letters has
    L − 30 words (none if L < 31). Each different word is kept once; a word
    and its reverse complement count as one (canonical k-mers; `info.json`:
    `"canonical": true`).
  - **Stretches.** Words that always follow one another are joined into one
    stretch (a unitig of the compacted de Bruijn graph, built with Cuttlefish's
    method: `cf1_rs` in the build log). Salmon 2.7.0 also ends a stretch where
    a transcript starts or ends, so every transcript is a series of whole
    stretches. Neighbouring stretches overlap by k − 1 = 30 letters, so a
    stretch of n letters holds n − 30 words.
  - **Position table.** A table records where each stretch lies in each
    transcript, and on which strand (the contig table, `index.ctab`). The
    transcripts themselves are kept too (`refseq.bin`): the alignment step
    compares the read with them (F-IDX-010).
  - **The toy gene of the instructor's class** (three isoforms; letters
    counted from 0): T1 2,000 letters, T2 1,800, T3 900 → 1,970 + 1,770 + 870
    = 4,610 words, 1,999 different. 6 stretches: U1 400 letters (T1 at 0, T2
    at 0), U2 259 (T1 370), U6 59 (T2 370), U3 31 (T1 599, T2 399), U4 900 (T1
    600, T2 400, T3 0), U5 530 (T1 1,470, T2 1,270). They hold 2,179 letters
    (1,999 + 30 × 6) instead of 4,700. U3 is a single word: it starts where T1
    and T2 join again and ends because T3 starts at the next word; U4 ends
    because T3 ends there.
  - **Human, this game** (GENCODE v50, `genome/gencode.v50.transcripts.fa`):
    670,670 transcripts, 1,480,179,158 letters, 1,460,059,760 words of 31
    letters (65 transcripts are shorter than 31 letters). Salmon replaced
    100,016 non-ACGT letters with random bases, clipped poly-A tails from
    11,533 transcripts and removed 15,842 exact duplicates → 654,828
    transcripts; 207,227,960 different (canonical) words; 2,977,206 stretches
    holding 296,544,140 letters (= 207,227,960 + 30 × 2,977,206); a position
    table of 48,030,464 entries. 2.13 GB on disk: `refseq.bin` 1.46 GB (the
    transcript sequences), `index.ctab` 0.24 GB (the positions), `index.ssi`
    0.20 GB (the stretches and the dictionary), `index.ectab` 0.13 GB (which
    transcripts contain each stretch: 2,371,658 different sets),
    `index.refinfo` 0.08 GB (transcript names and lengths), `index.ssi.mphf`
    8 MB (the hash function, F-IDX-010) and small files. Built in 95 s with 8
    threads (F-IDX-006).

  *Simplify:* "Every 31-letter word kept once; words that always come together
  stored once as a stretch, with where each stretch lies." *Avoid:* "The index
  is a compressed copy of the reads" (it is made from the transcripts alone,
  before any read is seen; F-IDX-008); "each word is stored once per
  transcript" (a word shared by many transcripts is stored once; the position
  table says where). *Source:* Almodaresi_2018 (compacted de Bruijn graph;
  the table of where each unitig lies in the references, `utab` there); Khan_2021 (Cuttlefish); Pibiri_2022 (SSHash); Salmon 2.7.0
  `salmon index --help`; `manual_runs.json` (run `salmon.index`: build log,
  file sizes, `info.json`); the course's toy run built with Salmon 2.7.0
  (`toy-run/out/salmon_index_cdbg/cdbg.cf_seg` and `cdbg.cf_seq`, outside the
  repository); the transcripts file counted in Python. *Verified:* [run][lit]
  2026-12-01.
- **F-IDX-010 — Using Salmon's index (selective alignment).** How `salmon
  quant` (Salmon 2.7.0, default settings) places a read with the index of
  F-IDX-009:
  - **Lookup by hashing.** Each 31-letter word of the read is looked up by
    hashing, not by searching a sorted list (no halving as in STAR,
    F-IDX-002). Salmon's dictionary (SSHash) hashes a 19-letter piece of the
    word (its minimizer; `info.json`: `"m": 19`) with a minimal perfect hash
    function, which gives each of the index's 27,864,707 minimizers its own
    slot; the slot says where in the stored stretches to look, and the word is
    confirmed there by comparing letters (94.8% of slots point to a single
    place). A hit gives a stretch and a letter in it; the position table turns
    that into places in every transcript that contains the stretch.
  - **Walking the stretch.** After a hit, the next words are not looked up
    again: Salmon jumps ahead along the same stretch and compares the read with
    the stored stretch, and looks a word up only where they differ or the
    stretch ends (piscem-rs "permissive" skipping, the default). Each hit is
    extended to the longest exact match inside its stretch, a uni-MEM
    (`--uniMEMs`, the default).
  - **Words must match exactly.** A 100-letter read has 70 words. One
    mismatch spoils the 31 words that cover it: at letter 50, 39 words are
    left; two mismatches at 33 and 66 leave 8; three at 25, 50 and 75 leave 0:
    no seed, so the read is not placed by this route (its mate may still be).
  - **Scoring.** The exact matches on each transcript are chained; a
    transcript whose best chain scores below 0.65 of the read's best chain is
    dropped before alignment (`--consensusSlack` 0.35). Salmon then aligns the
    read at each remaining place: match +2 (`--ma`), mismatch −4 (`--mp`), a
    gap of n letters −(6 + 2n) (`--go` 6, `--ge` 2). A placement is kept if it
    scores at least 0.65 of the perfect score, 2 × the read length
    (`--minScoreFraction`; Salmon 2.7.0 requires a score above
    ⌊0.65 × 2 × L⌋ computed in single precision: 130 or more for L = 100).
    Example: 98 matches and 2 mismatches score 98 × 2 − 2 × 4 = 188 of 200
    (94%); 12 mismatches score 128 and fail.
  - **Paired reads: each mate is tested on its own.** The threshold applies to
    each mate against its own perfect score: with 2 × 100 letters, each mate
    must score at least 130 of 200 on the transcript. The pair is kept on that
    transcript only if both mates pass, and its score is then the sum (out of
    400). If only one mate passes, that mate alone is kept for the transcript
    (an orphan), but a fragment's orphans are dropped as soon as it has a
    proper pair on any transcript. So 270 = 200 + 70 is rejected as a pair
    although 270 is more than 260 (0.65 × 400), and a pair totalling 210 is
    always rejected (at least one mate is below 130).
  - **Keeping the best.** Among a fragment's surviving placements, each is
    weighted exp(−(best − score)) (`--scoreExp` 1) and dropped below
    `--minAlnProb` 10⁻⁵, i.e. more than 11 points under the best: one extra
    mismatch costs 6 points and is kept with a small weight, two cost 12 and
    are dropped.
  - **Then counting.** The transcripts that survive form the fragment's
    equivalence class; fragments with the same class are counted together
    (Salmon also splits classes by the placements' weights,
    `--rangeFactorizationBins` 4) and the EM-style inference of F-QUANT-001
    shares them out. Decoys: F-IDX-007.

  *Simplify:* "Each word of the read is found in one step and the stretch says
  where else it occurs; the read is then aligned at each candidate and kept if
  it scores at least 65% of perfect; for a pair, each read must pass." *Avoid:*
  "Salmon compares each read with every transcript"; "every word of the read
  must match" (one exact word is enough to find a candidate; mismatches are
  scored by the alignment); "a pair passes if its two scores add up to 65% of
  the pair's perfect score" (each mate is tested on its own).
  *Source:* Srivastava_2020 (selective alignment: uni-MEMs extended to the end
  of a unitig, chaining, the 0.65 threshold, decoys; the paper does not say
  whether the threshold is per mate, hence the code below); Almodaresi_2018
  (uni-MEMs, the unitig position table); Pibiri_2022 (SSHash lookup through minimizers);
  Patro_2017 (equivalence classes); Salmon 2.7.0 `salmon quant --help`
  (`app/packages/helper/docs/sources/salmon_quant.help.txt`); Salmon source at
  tag v2.7.0 (github.com/COMBINE-lab/salmon): `crates/salmon-map/src/align.rs`
  l.124–131 and 202 (threshold per read), `crates/salmon-map/src/mapper.rs`
  l.325–328 (both mates must pass), 347 (pair score = sum), 360–388 (one
  passing mate kept as an orphan), 440–445 (orphans dropped when a proper pair
  exists), `crates/salmon-map/src/score.rs` l.323–337 (weights,
  `--minAlnProb`), `crates/salmon-map/src/collect.rs` l.66–73 (permissive
  skipping, consensus 0.65); piscem-rs 0.10.0 (the version pinned in Salmon
  2.7.0's `Cargo.lock`) `src/mapping/hit_searcher.rs` (skipping along
  stretches); the same per-mate rule in C++ pufferfish `src/PuffAligner.cpp`
  l.775–777, 815–816, 836–837 (commit e559576); minimizer count and slot
  figure from the `salmon.index` build log. *Verified:* [lit][help][code]
  2026-12-01.

## TOOL — running each tool by hand

- **F-TOOL-001 — FastQC on the command line.** `fastqc [options] file1
  file2 …` writes `<file>_fastqc.html` and `<file>_fastqc.zip` per input.
  `-o/--outdir`: "this directory must exist as the program will not create
  it" (real error: `Specified output directory 'qc' does not exist`).
  `-t/--threads`: "the number of files which can be processed
  simultaneously"; 512 MB of memory each by default (`--memory`; the 250 MB
  in the `-t` help line is outdated: the launcher sets 512). *Source:* FastQC 0.12.1 `--help`;
  `manual_runs.json` (errors). *Verified:* [help][run] 2026-11-11.
- **F-TOOL-002 — Trim Galore on the command line.** `trim_galore --paired
  R1 R2` trims pairs together ("both reads must pass" the length filter).
  Defaults: `-q/--quality` 20, `--length` 20, `--stringency` 1, `-e` 0.1,
  adapter auto-detected (Illumina `AGATCGGAAGAGC`) unless `-a/--adapter`
  names one, `-j/--cores` 1. The game's by-hand command names it
  (`--adapter AGATCGGAAGAGC`, instructor's decision 2026-11-24): Trim Galore
  2.3.0 then prints "Adapter: user-specified (AGATCGGAAGAGC)" in place of its
  auto-detection lines, and the trimmed reads, the counts of the summary and
  the trimming reports are the same as with auto-detection (both real runs
  on the practice file, 2026-11-13 and 2026-11-24; the decompressed trimmed
  FASTQ files have the same checksums);
  `-o/--output_dir` is created if missing; output compression mirrors the
  input. Paired outputs: `<R1 stem>_val_1.fq.gz`, `<R2 stem>_val_2.fq.gz`,
  and `<input>_trimming_report.txt`. The nf-core module adds `--paired
  --gzip --cores N` and `--fastqc_args`. *Source:* Trim Galore 2.3.0
  `--help`; `modules/nf-core/trimgalore/main.nf`, `conf/modules/trimgalore.config`
  (3.27.0); `manual_runs.json`. *Verified:* [help][pipeline][run] 2026-11-11.
- **F-TOOL-003 — STAR on the command line.** Index: `STAR --runMode
  genomeGenerate --genomeDir D --genomeFastaFiles F --sjdbGTFfile G
  --runThreadN N`. Align: `STAR --genomeDir D --readFilesIn R1 R2
  --readFilesCommand zcat --outFileNamePrefix P --outSAMtype BAM Unsorted
  --quantMode TranscriptomeSAM --runThreadN N` (default `--outSAMtype` is
  SAM). nf-core/rnaseq 3.27.0 (`star_salmon`) also passes `--sjdbGTFfile`,
  `--outSAMattributes NH HI AS NM MD`, `--twopassMode Basic`, `--runRNGseed
  0`, `--outFilterMultimapNmax 20` (STAR default 10), `--alignSJDBoverhangMin
  1`, `--outSAMstrandField intronMotif`, `--quantTranscriptomeSAMoutput
  BanSingleEnd` and a read-group line. Option names are case-sensitive;
  an unknown one stops STAR with `EXITING: FATAL INPUT ERROR: unrecognized
  parameter name`. *Source:* STAR 2.7.11b `--help`;
  `modules/nf-core/star/{genomegenerate,align}/main.nf`,
  `conf/modules/align_star.config` (3.27.0); `manual_runs.json` (errors).
  *Verified:* [help][pipeline][run] 2026-11-11.
- **F-TOOL-004 — STAR's transcriptome BAM.** With `--quantMode
  TranscriptomeSAM` STAR also writes `Aligned.toTranscriptome.out.bam`: each
  genome alignment translated into the coordinates of every annotated
  transcript it is compatible with (one record per transcript). Alignments
  that fit no annotated transcript (for example inside an intron) get no
  record, so Salmon never counts them. Outputs of an alignment run:
  `Aligned.out.bam`, `Aligned.toTranscriptome.out.bam`, `Log.final.out`,
  `Log.out`, `Log.progress.out`, `SJ.out.tab`. *Source:* STAR 2.7.11b
  `--help` (`quantMode`); `manual_runs.json` (run `star.align`).
  *Verified:* [help][run] 2026-11-11.
- **F-TOOL-005 — Salmon on the command line.** `salmon index
  -t/--transcripts F -i/--index D [-k/--kmerLen 31] [-p/--threads N]`.
  Reads mode: `salmon quant -i D -l TYPE -1 R1 -2 R2 -o OUT`; alignment mode:
  `salmon quant -a BAM -l TYPE -o OUT [-t F]` (a BAM of reads aligned to the
  transcriptome; `-t` is optional, F-TOOL-015). Library types: `A` = detect; `IU` = paired-end inward,
  unstranded; `ISR`/`ISF` = stranded. `--skipQuant` maps and reports the
  library type without counting; the result is in `lib_format_counts.json`
  (`expected_format`). nf-core/rnaseq runs the strandedness check with
  `--skipQuant` and no `--libType`, and the main quantification with
  `--libType=IU|ISR|ISF` from the samplesheet. Salmon 2.7.0's sub-commands
  are `index`, `quant`, `quantmerge` and `debug-map` (plus `help`); the game
  uses `index` and `quant`. *Source:* Salmon 2.7.0 `salmon --help`, `salmon
  index --help`, `salmon quant --help`;
  `conf/modules/{strandedness,quantify_pseudo_alignment}.config` (3.27.0).
  *Verified:* [help][pipeline] 2026-11-11; sub-commands 2026-12-02 (science
  review).
- **F-TOOL-006 — Results of the practice run (real).** First 2,000,000 read
  pairs of the simulated library HM27_sensitive_rep1 (Kit A), default
  commands of the game, GRCh38 + GENCODE v50.
  - STAR (`Log.final.out`): 1,994,621 input pairs; uniquely mapped 1,646,460
    (82.55%); multiple loci 165,282 (8.29%); too many loci 2,496 (0.13%);
    unmapped "too short" 179,667 (9.01%), "other" 716 (0.04%); 890,621
    splices (splice events in uniquely mapped reads), 890,501 of them
    annotated; mismatch rate 0.28% per base.
  - STAR's `SJ.out.tab` (one row per junction) lists 109,987 different
    junctions: 109,817 annotated in the GTF (column 6), 170 not; 4,454 of them
    are crossed only by multi-mapping reads (column 7 = 0). The game loads its
    first 30 rows; the count was read from the whole file of the same run.
    The simulated reads come from annotated transcripts only; real human
    libraries also map about 70–90% (F-QC-003, F-SIM-001).
  - Salmon strand check (`lib_format_counts.json`): 1,811,373 of 1,994,621
    fragments mapped; ISF 91,479, ISR 1,743,939 (strand_mapping_bias 0.050),
    expected_format `ISR`: reverse-stranded, as simulated (F-LIB-004).
  - Salmon counting from STAR's BAM with `--libType A`: library type found
    ISR; 1,772,282 of 1,772,664 fragments quantified (99.98%) in 238,829
    equivalence classes; fragment length mean 183 (SD 76). Salmon warns that no alignment carries an `AS` tag
    (F-TOOL-008) and that `-l A` infers the type from the alignments the
    aligner reported. Since 2026-12-02 the command has no `--targets`
    (ADR-0026 H, F-TOOL-015), so the warning that the GENCODE FASTA's names do
    not match the BAM's (F-TOOL-009) is gone; the numbers are unchanged.

  *Source:* `packages/content/data/manual/manual_runs.json`
  (`app/tools/manual-capture/capture_manual.py`). *Verified:* [run] re-read
  2026-11-26 from the recording at 2,000,000 read pairs (ADR-0020); `SJ.out.tab`
  counted 2026-11-26 from the whole file of that run. (The 200,000-pair
  recording of fed2aeb, reviewed 2026-11-25: 82.75% unique, 8.12% multiple
  loci, 37,273 junctions, 65,305 equivalence classes; more reads find more
  rare junctions and more distinct groups of transcripts.)
- **F-TOOL-007 — STAR creates its output folders.** STAR 2.7.11b creates the
  folder(s) named in `--outFileNamePrefix` (nested ones too) and, with
  `--runMode genomeGenerate`, the `--genomeDir` folder, when they do not
  exist. FastQC, by contrast, requires `--outdir` to exist (F-TOOL-001).
  *Simplify:* "STAR makes its output folder; FastQC does not." *Avoid:* "Every
  tool needs mkdir first." *Source:* runs of STAR 2.7.11b, locally and in the
  pipeline's container (`--outFileNamePrefix nodir2/sub/x.` finished
  successfully). *Verified:* [run] 2026-11-11 (science review).
- **F-TOOL-008 — STAR's transcriptome BAM carries no alignment score.**
  Records in `Aligned.toTranscriptome.out.bam` carry only the tags NH and HI,
  with default attributes and also with nf-core/rnaseq's `--outSAMattributes
  NH HI AS NM MD`; the genome BAM carries AS. Salmon 2.7.0 in alignment mode
  therefore warns "no alignment in this BAM carries an AS tag" and weights
  every placement of a fragment equally. *Avoid:* "Salmon re-uses STAR's
  alignment scores." *Source:* STAR 2.7.11b on a toy genome (both attribute
  settings); `manual_runs.json` (run `salmon.quant`, WARN line). *Verified:*
  [run] 2026-11-11 (science review).

- **F-TOOL-009 — Salmon and GENCODE's long names.** GENCODE's transcript
  FASTA names each sequence `ENST…|ENSG…|…`, while STAR's transcriptome BAM
  names transcripts by the GTF `transcript_id` (`ENST…`). Salmon 2.7.0 in
  alignment mode (`salmon quant --targets … --alignments …`) run on the
  untouched GENCODE file warns "none of the … reference(s) in the alignment
  input were found in … The error and sequence-bias models will contribute
  nothing" and still quantifies every fragment; on the release 48 practice
  BAM the `quant.sf` was identical, row for row, to a run with a copy whose
  names were cut to the transcript ID (385,669 rows, 175,950 fragments,
  51,113 equivalence classes). The game's recording (2026-11-13) uses the
  untouched release 50 file, as students download it. `salmon index` has
  `--gencode` to cut the names at the first `|`. *Avoid:* "The warning means
  the counts are wrong." *Source:* runs of 2026-11-12 and 2026-11-13 in the
  pipeline's Salmon container (`manual_runs.json`, run `salmon.quant`).
  *Verified:* [run] 2026-11-12, 2026-11-13. *Note (2026-12-02):* the game's
  counting command no longer passes `--targets` (ADR-0026 H, F-TOOL-015), so
  students no longer see this warning; the fact still explains the
  pipeline's own runs and the downloaded file's names.
- **F-TOOL-010 — Salmon's warnings on the practice BAM leave the counts
  unchanged (real).** Checked on the second-version practice files (the
  game's recording is now of HM27_sensitive_rep1, F-TOOL-006; the same
  warnings appear). Salmon 2.7.0 in alignment mode on
  `aligned/HM27_sensitive.Aligned.toTranscriptome.out.bam` (GENCODE v50) gives
  a byte-identical `quant.sf` with `--libType A` and with `--libType ISR`,
  and with the untouched `gencode.v50.transcripts.fa` and a copy whose names
  are cut at the first `|` (195,470 fragments, 72,396 equivalence classes).
  Adding `--errorModel` (cut names) moves 97 of 195,470 fragments between
  transcripts (largest change 18.5 reads in one transcript). The warning
  about missing alignment scores (F-TOOL-008) also concerns the pipeline's own
  runs, which count from the same kind of BAM. *Simplify:* "These warnings
  are notes, not errors; here they do not change the counts." *Avoid:* "A
  WARN line means the counts are wrong." *Source:* runs in
  `community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9` on the
  recorded practice files. *Verified:* [run] 2026-11-13 (science review).
- **F-TOOL-011 — `samtools view`.** samtools 1.24 (the version nf-core/rnaseq
  3.27.0 uses, `software_versions.yml`) prints a BAM file's alignments as SAM
  text, without the header by default (usage: "--no-header Print SAM
  alignment records only [default]"); `-h` adds the header, `-H` prints only
  the header, `-c` prints the number of records. When it prints a header,
  samtools adds its own `@PG` line holding the command it was given
  (`--no-PG`: "Do not add a PG line"). `samtools view FILE.bam | head` shows
  the first ten alignment lines. In STAR's unsorted BAM "the paired ends of
  an alignment are always adjacent, and multiple alignments of a read are
  adjacent as well"; the reads keep the FASTQ order only with one thread
  (the station's command uses 12). The trainee's genome BAM
  (2,000,000 pairs) holds 4,243,530 records, the transcriptome BAM
  76,634,092 (one line per transcript a read fits). *Simplify:* "samtools
  view turns a BAM file back into text, one line per alignment." *Avoid:*
  "`samtools view` prints the header first by default." *Source:* `samtools
  view` usage in `community.wave.seqera.io/library/htslib_samtools:1.24--d697cfb9dce007cd`;
  STAR manual 2.7.11b §5.3 (unsorted BAM);
  `manual_runs.json` (`samtools`); recording of 2026-11-26. *Verified:*
  [run] 2026-11-26.
- **F-TOOL-012 — `ls`, `head` and `wc` (GNU coreutils).** `ls [OPTION]...
  [FILE]...` lists a folder's contents ("If no non-option argument is
  specified, ls operates on the current directory"); `-l` "use a long listing
  format": file type, mode bits, links, owner, group, size and timestamp
  ("normally the modification timestamp") before each name. Into a pipe, ls
  lists "one file name per line, with no other information. This is the
  default for ls when standard output is not a terminal." `head` prints "the
  first part (10 lines by default)"; `-n NUM`/`--lines=NUM` "print the first
  NUM lines instead of the first 10". `wc` prints newline, word and byte
  counts by default; `-l`/`--lines` "print the newline counts" only; "if the
  file was given as an argument, it prints the file name following the
  counts" (read from a pipe: the count alone). head and wc read standard input
  "With no FILE, or when FILE is -". The game's `ls -l` writes sizes as
  `ls -lh` does (1.3G); real `ls -l` writes bytes. *Simplify:* "ls lists a
  folder; head prints the first lines (10, or -n N); wc -l counts lines;
  without a file name, head and wc read what a pipe sends them." *Avoid:*
  "wc -l counts reads" (a FASTQ record is four lines, F-FASTQ-001). *Source:*
  `ls --help`, `head --help`, `wc --help` (GNU coreutils 9.4, Ubuntu 24.04);
  GNU Coreutils manual 9.12,
  https://www.gnu.org/software/coreutils/manual/html_node/ls-invocation.html,
  …/What-information-is-listed.html, …/General-output-formatting.html,
  …/head-invocation.html, …/wc-invocation.html; runs in bash 5.2.21
  (`ls d | wc -l`, `wc -l d/a.fastq` → `8 d/a.fastq`, `zcat d/a.fastq.gz | wc -l`
  → `8`). *Verified:* [help][web][run] 2026-11-27.
- **F-TOOL-013 — `zcat`.** "zcat is identical to 'gunzip -c'. zcat
  uncompresses either a list of files on the command line or its standard
  input and writes the uncompressed data on standard output"; `-c`: "Write
  output on standard output; keep original files unchanged." `cat`, `head` and
  `wc` given a `.gz` file read its compressed bytes, not the text. *Simplify:*
  "zcat prints the text of a .gz file; the file stays compressed." *Avoid:*
  "zcat unpacks the file on disk" (that is `gunzip`, F-REF-003). *Source:* GNU
  Gzip manual (version 1.15, 3 January 2026) §1 Overview and §3 Invoking gzip,
  https://www.gnu.org/software/gzip/manual/gzip.html; `zcat --help` (gzip 1.12);
  run: after `zcat d/a.fastq.gz | head -n 4` the file `d/a.fastq.gz` is still
  there. *Verified:* [help][web][run] 2026-11-27.
- **F-TOOL-014 — The pipe `|`.** "A pipeline is a sequence of one or more
  commands separated by one of the control operators '|' or '|&'. … The output
  of each command in the pipeline is connected via a pipe to the input of the
  next command. That is, each command reads the previous command's output."
  Only the last command's standard output reaches the terminal; error
  messages (standard error) of every command still do (with `|`, not `|&`).
  Spaces around `|` are optional (`zcat d/a.fastq.gz|head -n 4` runs). The
  game's shell splits a line into commands at every unquoted `|`, with or
  without spaces, and passes each command's output to the next
  (`tokenize`, `runShell` in `app/packages/shared/src/terminal/shell.ts`); it
  has no `|&`. *Simplify:* "command1 | command2: the output of command1
  becomes the input of command2." *Avoid:* "The pipe saves the output in a
  file", "the command after | needs a file name". *Source:* GNU Bash Reference
  Manual §3.2.3 Pipelines,
  https://www.gnu.org/software/bash/manual/html_node/Pipelines.html; runs in
  GNU bash 5.2.21 (`ls d | wc -l` prints the number of names in `d`).
  *Verified:* [web][run] 2026-11-27.
- **F-TOOL-015 — Counting from STAR's BAM needs no transcript FASTA.** In
  Salmon 2.7.0's alignment mode `-t/--targets` is optional: the help calls it
  the "Transcriptome FASTA for alignment mode (`-a`) and RAD-input mode
  (`--rad`): supplies the reference sequences that seq/GC bias correction
  needs, and (under `--online -a`) enables the alignment error model";
  `--errorModel` in the default deterministic mode "requires `-t`" and is
  "Off by default"; `--seqBias` and `--gcBias` are off unless given.
  nf-core/rnaseq 3.27.0's `SALMON_QUANT` requires the FASTA in alignment mode
  and passes `-t transcripts.fa -a BAM` (F-QUANT-008), but its other
  arguments are `--libType` plus `extra_salmon_quant_args`, which is `null`
  by default, so none of these options is on. On the practice BAM
  (HM27_sensitive_rep1, 2,000,000 read pairs, F-TOOL-006) `salmon quant
  --alignments … --libType A --threads 8 --output …` with no `--targets`
  gives a `quant.sf` byte-identical to a run with the untouched GENCODE v50
  FASTA (long names, F-TOOL-009) and to a run with a copy whose names are cut
  at the first `|`, so that they match the BAM's (whole files, 644,292
  transcripts; 1,772,282 of 1,772,664 fragments quantified in 238,829
  equivalence classes in all three). The
  course's command leaves `--targets` out (ADR-0026 H); the transcript FASTA
  is downloaded only for the optional `salmon index`. *Simplify:* "Counting
  from STAR's alignments needs only the BAM: it already says which
  transcripts each read fits. The pipeline also gives Salmon the transcript sequences, for
  corrections it leaves off." *Avoid:* "Salmon reads the transcript
  sequences to count", "without the FASTA the counts differ", "the pipeline
  corrects for sequence bias by default". *Source:* Salmon 2.7.0 `salmon quant
  --help` (`app/packages/helper/docs/sources/salmon_quant.help.txt`);
  nf-core/rnaseq 3.27.0 `modules/nf-core/salmon/quant/main.nf`,
  `conf/modules/quantify_pseudo_alignment.config`, `nextflow.config`
  (`extra_salmon_quant_args = null`, `salmon_quant_libtype = null`); runs in
  `community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9` on the
  recorded practice BAM (`manual_runs.json`, run `salmon.quant`).
  *Verified:* [help][pipeline][run] 2026-12-02.
## DE — statistics

- **F-DE-001 — Counts, not TPM.** DESeq2 takes un-normalised counts and
  estimates its own size factors; TPM/FPKM are not already "normalised" for
  between-sample DE. *Source:* Love_2014; Zhao_2020. *Verified:* [lit].
- **F-DE-002 — Size factors.** Median-of-ratios size factors correct for
  sequencing depth and RNA composition. *Source:* Love_2014. *Verified:* [lit].
- **F-DE-003 — Negative binomial & dispersion.** Counts vary more than Poisson
  between biological replicates; DESeq2 fits a negative-binomial GLM and shrinks
  gene-wise dispersions towards a trend. *Source:* Love_2014. *Verified:* [lit].
- **F-DE-004 — Multiple testing.** 20,000 null tests at p < 0.05 give ~1,000
  false positives; Benjamini–Hochberg `padj` controls the expected false
  discovery proportion among genes called significant. *Avoid:* "padj < 0.05 =
  95% chance the gene is DE." *Source:* Noble_2009; Bennett_2009. *Verified:* [lit].
- **F-DE-005 — Effect size vs significance.** p-values do not measure effect
  size; use (shrunken) log2 fold changes or threshold tests. *Source:*
  Wasserstein_2016; McCarthy_2009; Zhu_2018. *Verified:* [lit].
- **F-DE-006 — Replicates.** With 3 replicates tools find only ~20–40% of DE
  genes; ≥ 6 recommended; beyond ~10 M reads extra replicates help more than
  extra depth. *Source:* Schurch_2016; Liu_2013. *Verified:* [lit].
- **F-DE-007 — airway ground truth.** *Retired 2026-11-13 (the game no longer uses airway, ADR-0009); see F-SIM-004.* DESeq2 `~ cell + dex` on airway (16,139
  filtered genes) gives 4,081 genes at padj < 0.05; DUSP1, KLF15, PER1,
  TSC22D3, FKBP5, ZBTB16 and CRISPLD2 are strongly up-regulated (log2FC
  2.6–7.3). *Source:* `docs/research/batch-effect-spike.md`; Himes_2014.
  *Verified:* [run][lit].
- **F-DE-014 — Pairs from the same source.** When each source (a donor, a
  cell line) gives one sample of each condition, comparing within each source
  accounts for the differences between sources. In DESeq2 the source goes
  into the design (`~ line + condition`, like `~ cell + dex` in the DESeq2
  vignette) and the condition is tested after accounting for it. A good
  control differs from the treated sample in as few ways as possible.
  *Simplify:* "Compare each line with itself." *Avoid:* "Any untreated cells
  make a good control." *Source:* Love_2014; DESeq2 1.42.1 vignette
  (Bioconductor 3.18), FAQ "Can I use DESeq2 to analyze paired samples?":
  "you should use a multi-factor design which includes the sample information
  as a term in the design formula … e.g. ~ subject + condition"; `~ cell +
  dex` in the section "SummarizedExperiment input". *Verified:* [lit]
  2026-11-13 science reviewer (vignette); quotes re-read by the author the same
  day (added 2026-11-13).
- **F-DE-008 — Non-estimable designs.** With perfectly confounded factors
  DESeq2 stops: "the model matrix is not full rank, so the model cannot be fit
  as specified…". *Source:* batch-effect spike (DESeq2 1.42.1). *Verified:* [run].
- **F-DE-009 — Intro examples (airway).** *Retired 2026-11-13; see F-SIM-005.* Real airway data
  (`~ cell + dex`, 16,139 genes), means of DESeq2-normalised counts over the
  4 donors, untreated → dexamethasone:

  | Gene | Untreated | Dexamethasone | log2FC | padj |
  |---|---|---|---|---|
  | FKBP5 | 315 | 4,818 | 4.04 | 7.4e-26 |
  | VCAM1 | 943 | 77 | −3.70 | 1.9e-81 |
  | SDHA | 2,126 | 2,168 | 0.03 | 0.87 (no change) |

  *Source:* `app/tools/scenario-builder/build_intro.R`
  (`packages/content/data/intro/airway-intro.json`). *Verified:* [run] 2026-11-09.
- **F-DE-010 — Sequencing depth in airway.** *Retired 2026-11-13; see F-SIM-006.*
  - Read pairs counted on the 16,139 kept genes range from 15.1 M
    (SRR1039513) to 30.8 M (SRR1039517). airway counts fragments (read
    pairs: `summarizeOverlaps(…, singleEnd = FALSE, fragments = TRUE)`).
    DESeq2 size factors range from 0.668 to 1.399.
  - For SDHA (unchanged), the raw counts in these two dexamethasone-treated
    libraries are 1,392 vs 2,838. Divided by their size factors they become
    2,083 vs 2,028.
  - Raw counts mix biology with depth; size factors remove depth.

  *Source:* build_intro.R output; Love_2014. *Verified:* [run][lit] 2026-11-09.

- **F-DE-011 — DESeq2 in three calls.** `DESeqDataSetFromMatrix(countData,
  colData, design)` joins the count matrix, the sample table and a design
  formula; `DESeq()` estimates size factors and dispersions and fits the
  model; `results(dds, contrast = c(factor, numerator, denominator), alpha)`
  extracts one comparison: "the name of a factor in the design formula, the
  name of the numerator level for the fold change, and the name of the
  denominator level". `alpha` is "the significance cutoff used for optimizing
  the independent filtering (by default 0.1)" and should equal the FDR
  cutoff used. `DESeq()` tests each gene with the Wald test by default
  (`test = "Wald"`; the other choice is `"LRT"`, a likelihood ratio test).
  *Simplify:* "Group of interest first, reference last."
  *Avoid:* reading a positive fold change without knowing which group was the
  reference. *Source:* DESeq2 1.42.1 help pages `?results` and `?DESeq`
  (`formals(DESeq)$test`); Love_2014. *Verified:* [help] 2026-11-12; the Wald
  default [help] 2026-11-27.
- **F-DE-012 — The by-hand scripts were run for real.** The three student
  scripts (`app/packages/content/data/de/*.R`) were executed with R 4.3.3,
  DESeq2 1.42.1, ggplot2 4.0.2 and clusterProfiler 4.10.1 for each of the 70
  tube splits and each of the four designs; the console output is stored in
  the scenario packs. For one tube split and one design (`~ cell + dex`,
  enrichment of the up genes) the builder also runs each script through a
  real `Rscript` and stops unless the stored lines are exactly the end of what
  it printed; the lines before them (package start-up messages) are kept and
  shown before every replay.
  A design that cannot be fitted gives DESeq2's full-rank error (F-DE-008)
  followed by "Execution halted". The counts are the airway counts with the
  simulated Kit B effect (ADR-0003). *Source:*
  `app/tools/scenario-builder/build_scenarios.R`. *Verified:* [run] 2026-11-12.
- **F-DE-013 — Volcano conventions.** x = log2 fold change, y = −log10 of the
  adjusted p-value; a common rule calls a gene changed at padj < 0.05 and
  |log2 fold change| > 1 (at least doubled or halved). These are also the
  reporting defaults of nf-core/differentialabundance 2.0.0
  (`differential_min_fold_change` 2, `differential_max_qval` 0.05). Genes
  without an adjusted p-value (not tested after independent filtering, or
  flagged as outliers) cannot be placed on the plot. *Source:* F-DE-005;
  pipeline schema 2.0.0; DESeq2 `?results`. *Verified:* [pipeline-da][help]
  2026-11-12.
- **F-DE-015 — Shrunken fold changes.** A gene with few reads, or with very
  variable replicates, can get a large log2 fold change by chance.
  `lfcShrink()` pulls such estimates towards zero and leaves well-measured
  large changes almost unchanged, so fold changes can be ranked and compared.
  In DESeq2 1.42.1 its default is `type = "apeglm"` (the other choices are
  `"ashr"` and `"normal"`); nf-core/differentialabundance 2.0.0 uses `"ashr"`
  (F-DA-004). Shrinkage changes the fold changes, not the p-values of
  `results()`. The game's by-hand scripts do not shrink; the DESeq2 manual
  names the function. *Simplify:* "Pulls the fold changes of genes with few
  reads or very variable replicates towards zero, so they do not look like
  large effects by accident." *Avoid:* "shrinkage makes genes significant" or
  "shrinkage removes noisy genes". *Source:* Love_2014; Zhu_2018; DESeq2 1.42.1
  help page `?lfcShrink` (`formals(lfcShrink)$type`). *Verified:* [help]
  2026-11-27 (author; proposed by the science review of 2026-11-27).
- **F-DE-016 — Sequencing reads a sample of the library: depth.** A library
  is a pool of fragments; the sequencer reads a random sample of them, and how
  many are read and counted on genes (the sequencing depth) differs between
  samples. The expected count of gene *i* in sample *j* is a value
  proportional to the concentration of the gene's fragments times a size
  factor *s_j*, which "represents the coverage, or sampling depth, of library
  j" (Anders_2010, Methods, Eq. 2). So an unchanged gene gets more reads in a
  deeper sample, and one gene's raw counts cannot be compared directly between
  samples. In the game's data (F-SIM-006), HM27_resistant_rep1 and
  HM27_resistant_rep2 (24.1 M and 20.8 M read pairs counted on genes): PGK1
  raw 39,961 and 36,262 (the first 10% higher), normalised 38,589 and 40,567
  (the second about 5% higher): compared raw, the difference points the wrong
  way. *Simplify:* "The sequencer reads a random handful of each library's
  fragments; the handful is bigger in some samples than in others: that is
  sequencing depth." *Avoid:* "More reads means the gene is more expressed";
  "every sample is sequenced to the same depth". *Source:* Anders_2010
  (Methods, Eq. 2 and the sentence after it); Love_2014 (Methods, "Model and
  normalization": the size factor "accounts for differences in sequencing
  depth between samples"); `dataset-intro.json` for the numbers.
  *Verified:* [lit] 2026-12-01 (author; both papers re-read on the
  publisher's page); numbers [run] (F-SIM-006).
- **F-DE-017 — The median of ratios.** DESeq2's default size factors
  (Anders_2010, Eq. 5; Love_2014, "median-of-ratios method"):
  - for each gene, the geometric mean of its counts across all samples, "a
    pseudo-reference sample obtained by taking the geometric mean across
    samples";
  - for each sample, the ratio of each gene's count to that geometric mean;
  - the sample's size factor is the median of these ratios: "each size factor
    estimate is computed as the median of the ratios of the j-th sample's
    counts to those of the pseudo-reference". Genes with a geometric mean of
    zero (a zero in any sample) are skipped (`?estimateSizeFactorsForMatrix`).
    Normalised count = count ÷ size factor.
  - Why it works: for a gene that is not differentially expressed, the ratio
    of its expected counts in two samples equals the ratio of their size
    factors (Anders_2010). While most genes do not change, their ratios fill
    the middle of each sample's sorted list; the few genes that change move
    only its ends, which the median ignores. The total count is not robust: "a
    few highly and differentially expressed genes may have strong influence on
    the total read count" (Anders_2010).
  - The guide's example (`guide_deseq`) is invented: three genes, two samples
    A/B, X 80/125, Y 160/250, Z 20/180; geometric means 100, 200 and 60;
    ratios 0.80/1.25, 0.80/1.25 and 0.33/3.00. DESeq2 1.42.1's
    `estimateSizeFactorsForMatrix` gives it size factors 0.80 and 1.25
    (re-run 2026-12-01).

  *Simplify:* "Each gene's average over the samples is a reference; a
  sample's size factor is the middle (median) of its genes' ratios to that
  reference. It works because most genes do not change." *Avoid:* "the size
  factor is the sample's total reads"; "normalisation removes biological
  differences" or "batch effects". *Source:* Anders_2010 (Methods, Eq. 5 and
  the paragraph before it); Love_2014 (Methods, "Model and normalization");
  DESeq2 1.42.1 `?estimateSizeFactorsForMatrix` and its code
  (`exp(median(log(cnts) - loggeomeans))` over finite geometric means and
  positive counts). *Verified:* [lit][help][run] 2026-12-01 (author).
- **F-DE-018 — The design formula.** "The design formula expresses the
  variables which will be used in modeling. The formula should be a tilde (~)
  followed by the variables with plus signs between them"; "the design
  formula is used to estimate the dispersions and to estimate the log2 fold
  changes of the model" (DESeq2 1.42.1 vignette, "The DESeqDataSet"). The
  variables are columns of the sample table (`colData`). "You should put the
  variable of interest at the end of the formula"; then `results()` "will by
  default pull the condition results unless contrast or name arguments are
  specified" (vignette, "The DESeqDataSet" and "Multi-factor designs"). The
  game's scripts name the comparison with `contrast`, so the condition goes
  last by convention. *Simplify:* "After the ~, the columns of the sample
  table that explain the counts, joined by +; the condition you test goes
  last." *Avoid:* "the design changes the counts". *Source:* DESeq2 1.42.1
  vignette (Bioconductor 3.18), sections "The DESeqDataSet" and
  "Multi-factor designs"; `?results` (contrast). *Verified:* [help]
  2026-12-01 (author; installed vignette `DESeq2.Rmd`).
- **F-DE-019 — Reading summary(res).** `summary(res)` prints "basic
  tallies" of a results table (vignette, "p-values and adjusted p-values"):
  the genes "with nonzero total read count"; at the adjusted p-value cutoff
  (the `alpha` given to `results()`, 0.05 in the game's script) the genes with
  LFC > 0 (up) and LFC < 0 (down), the log2 fold change of the contrast
  (group of interest over reference); then "outliers [1]" and "low counts
  [2]". Outliers: a gene with a sample whose Cook's distance is above the
  cutoff gets its p-value and adjusted p-value set to NA; low counts: a gene
  removed by independent filtering for a low mean normalised count gets only
  its adjusted p-value set to NA (vignette, "More information on results
  columns"; `?results`, `cooksCutoff`). The tally applies no fold-change
  cut-off. *Simplify:* "Up and down: genes significantly higher or lower in
  the group of interest, at your alpha. Outliers and low counts: genes left
  without an adjusted p-value." *Avoid:* "up and down are the genes that at
  least doubled or halved"; "low counts are genes with no reads". *Source:*
  DESeq2 1.42.1 vignette and `?results`; the recorded console output
  (F-DE-012). *Verified:* [help][run] 2026-12-01 (author).
- **F-DE-020 — One test per gene: the null hypothesis.** "DESeq2 performs
  for each gene a hypothesis test to see whether evidence is sufficient to
  decide against the null hypothesis that there is zero effect of the
  treatment on the gene and that the observed difference between treatment
  and control was merely caused by experimental variability (i.e., the type
  of variability that you can expect between different samples in the same
  treatment group)" (Love_2016, section "Building the results table"). In
  `results()` the default `lfcThreshold = 0` corresponds "to a test that the
  log2 fold changes are equal to zero" (DESeq2 1.42.1 `?results`). A null
  hypothesis "represents, essentially, the scenario that we are not
  interested in" (Noble_2009). *Simplify:* "Each test starts from the
  assumption that the gene did not change between the two groups; any
  difference would then come only from the variation between replicates."
  *Avoid:* "DESeq2 assumes the gene changed and checks it"; "the test proves
  that a gene changed". *Source:* Love_2016 (PMC4670015, the text of version 1
  read); Noble_2009 (PMC2907892); DESeq2 1.42.1 `?results` (`lfcThreshold`,
  `altHypothesis`). *Verified:* [lit][help] 2026-12-01 (author; Volcano
  room, instructor's notes of 2026-12-01).
- **F-DE-021 — What a p-value says.** "A p value indicates the probability
  that a fold change as strong as the observed one, or even stronger, would
  be seen under the situation described by the null hypothesis" (Love_2016);
  "the probability that a score at least as large as the observed score would
  occur in data drawn according to the null hypothesis—is called the p-value"
  (Noble_2009). "P-values do not measure the probability that the studied
  hypothesis is true, or the probability that the data were produced by
  random chance alone" (ASA statement, principle 2; Wasserstein_2016). Under
  the null hypothesis, "by the definition of the p value, we expect up to 5%
  of the genes to have a p value below 0.05" (Love_2016; F-DE-004).
  *Simplify:* "If the gene did not change, how often would replicate variation
  alone give a difference at least this large? A small p-value means rarely:
  evidence against the null hypothesis." *Avoid:* "p is the probability that
  the gene did not change"; "1 − p is the probability that the gene changed".
  *Source:* Love_2016; Noble_2009; Wasserstein_2016 (the six principles as
  listed in the ASA's press release of 2016-03-07,
  https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf; the journal
  page could not be downloaded). *Verified:* [lit] 2026-12-01 (author).
- **F-DE-022 — Fold change and log2 fold change.** The fold change of a gene
  is its normalised expression in the group of interest divided by that in
  the reference group (here resistant ÷ sensitive): above 1 up, below 1 down,
  1 no change. On that plain scale up and down are not symmetric (doubling
  2, halving 0.5; every decrease lies between 0 and 1). DESeq2 reports it "on
  a logarithmic scale to base 2: for example, a log2 fold change of 1.5 means
  that the gene's expression is increased by a multiplicative factor of
  2^1.5 ≈ 2.82" (Love_2016); on that scale doubling is +1, halving −1, no
  change 0. DESeq2's log2FoldChange is the estimate of its model, not the
  log2 of the ratio of two group means: with `~ line + condition` it is the
  condition's effect after the cell line. In the intro data (F-SIM-005) the
  log2 of the ratio of the means is +3.78 (EGFR, 2,646 / 193 = 13.7), −0.03
  (SDHB, 2,591 / 2,654 = 0.98) and −5.41 (PMEL, 114 / 4,833 = 0.024, 1/42);
  DESeq2 gives +3.78, +0.03 and −5.12. The per-line log2 ratios of the means
  (HM27, HM41) are +3.69 and +3.92 (EGFR), +0.10 and −0.08 (SDHB), −5.17 and
  −5.04 (PMEL), whose averages (+3.80, +0.01, −5.10) are close to DESeq2's: the
  pooled means mix the lines unevenly (two HM27 and one HM41 sensitive tube,
  tube 6 left out), and PMEL's level differs about fourfold between the lines
  in sensitive cells. *Simplify:* "Fold change = resistant ÷ sensitive;
  log2 makes it symmetric: +1 doubled, −1 halved, 0 unchanged." *Avoid:*
  "a log2 fold change of −2 means the expression fell by 2"; "the fold change
  is resistant minus sensitive". *Source:* Love_2016 (section "Building the
  results table"); `dataset-intro.json` (`build_intro.R`, F-SIM-005) for the
  numbers. *Verified:* [lit][run] 2026-12-01 (author; the ratios computed
  from `dataset-intro.json`).

## BATCH

- **F-BATCH-001 — Sources and prevalence.** Processing date, technician,
  reagent lot, instrument, lane/flow cell and protocol create technical
  variation that can dominate top principal components. *Source:* Leek_2010;
  Gilad_2015; Zhao_2015. *Verified:* [lit].
- **F-BATCH-002 — Confounding is fatal.** If batch and condition coincide, no
  method can separate them; design (balance/blocking/randomisation) must
  prevent it. *Source:* Leek_2010; Conesa_2016; spike. *Verified:* [lit][run].
- **F-BATCH-003 — Correction.** Prefer a batch term in the design; ComBat-seq
  returns adjusted counts (use it *or* a batch term, not both);
  `limma::removeBatchEffect` is for plotting; corrections in unbalanced designs
  can inflate confidence. *Source:* Zhang_2020; Nygaard_2015; limma
  documentation. *Verified:* [lit].
- **F-BATCH-004 — Hidden batches.** Unknown batch structure can be estimated
  with svaseq or RUV. *Source:* Leek_2014; Risso_2014. *Verified:* [lit].
- **F-BATCH-005 — Cautionary cases.** Mouse/human ENCODE comparison: samples
  clustered by species until lane/flow-cell confounding was accounted for
  (Lin_2014; Gilad_2015). Ancestry differences confounded with array processing
  date (Spielman_2007; Akey_2007). *Verified:* [lit].

## NF — Nextflow & nf-core

- **F-NF-001 — Task cache.** A task's hash covers its inputs, script (after
  parameter interpolation), container and more; `-resume` reuses cached tasks
  whose hash is unchanged, and re-run tasks propagate new inputs downstream.
  *Source:* Nextflow documentation; `nfcore-resume-experiment.md`. *Verified:* [run].
- **F-NF-002 — Params files.** On Nextflow 26.04.6 with nf-core/rnaseq 3.27.0,
  boolean params typed on the CLI fail validation (`Value is [string] but should
  be [boolean]`); a YAML `-params-file` works. *Source:* experiment. *Verified:* [run].
- **F-NF-003 — Pin the release.** Reproducible runs pin the pipeline release
  (`-r 3.27.0`) and use containers. *Source:* Ewels_2020; Di_Tommaso_2017. *Verified:* [lit].
- **F-NF-004 — Strandedness `auto`.** nf-core/rnaseq subsamples reads and
  runs Salmon: ≥ 0.8 of reads on one strand → stranded; forward/reverse
  difference ≤ 0.1 → unstranded; otherwise "undetermined", treated as
  unstranded. *Source:* pinned pipeline 3.27.0. *Verified:* [pipeline].

- **F-NF-005 — The pipeline's two PCA views.** `bin/deseq2_qc.r` (3.27.0)
  runs PCA on VST counts of the 500 most variable genes and of all genes
  (`ntop <- c(500, Inf)`); `*.pca.vals.txt`, which MultiQC plots, comes from
  the all-genes run. *Source:* `bin/deseq2_qc.r` l.136–193 (release 3.27.0,
  commit a1fcddd). *Verified:* [pipeline].

- **F-NF-006 — The pipeline runs the same tools.** Each manual command of
  the game is a process of nf-core/rnaseq 3.27.0: `fastqc` → `FASTQC`;
  `trim_galore --paired` → `TRIMGALORE` (`trimmer: trimgalore`, extra options
  through `extra_trimgalore_args`); `STAR --runMode genomeGenerate` →
  `STAR_GENOMEGENERATE`; `STAR --readFilesIn …` → `STAR_ALIGN`; `salmon
  index` → `SALMON_INDEX`; `salmon quant --skipQuant` → `SALMON_QUANT` of the
  strandedness subworkflow; `salmon quant -a` → `QUANTIFY_BAM_SALMON:SALMON_QUANT`
  (`aligner: star_salmon`). The pipeline runs them for every row of the
  samplesheet and adds steps not run by hand (FASTQ linting, BAM sorting,
  duplicate marking, RSeQC, Qualimap, dupRadar, DESeq2 QC, MultiQC).
  *Source:* `workflows/rnaseq/main.nf`, modules and `conf/modules/*.config`
  (3.27.0); pinned reference §5. *Verified:* [pipeline] 2026-11-11.
- **F-NF-007 — What a 3.27.0 run creates with the game's parameters.** With
  an unpacked GENCODE v50 GTF, `aligner: star_salmon`, `strandedness: auto`
  and no `salmon_index`, nf-core/rnaseq 3.27.0 creates 55 processes.
  Processes that are never invoked (e.g. GUNZIP_GTF, the BBSplit processes,
  QUANTIFY_PSEUDO_ALIGNMENT) are not created and the log does not list them;
  created processes without tasks (RNASEQ:SAMTOOLS_INDEX, CAT_FASTQ,
  PRESEQ_LCEXTRAP, the biotype QC pair) show as `[-        ] … -`. In creation
  order MAKE_TRANSCRIPTS_FASTA comes after EAUTILS_GTF2BED and before
  SAMTOOLS_FAIDX, and FASTQ_SUBSAMPLE_FQ_SALMON:SALMON_INDEX (tag "null")
  before FQ_SUBSAMPLE. The biotype QC warning is printed only when neither
  `skip_qc` nor `skip_biotype_qc` is set and the GTF lacks the attribute
  (`gene_biotype` by default, `gene_type` with `gencode`) on exon rows; it
  does not depend on alignment. *Simplify:* "The log lists only the steps the
  pipeline set up for your settings." *Avoid:* "Every process of the
  pipeline appears in every run's log." *Source:* `dataset-sim/run/nextflow.log`
  of 2026-11-13 ("Creating process" lines; the warning); `main.nf`;
  `subworkflows/local/utils_nfcore_rnaseq_pipeline/main.nf` (defineQcTools),
  release 3.27.0; captured ANSI log `passD_ansi-rendered.txt`. *Verified:*
  [run][pipeline] 2026-11-13 (science review).

## DA — nf-core/differentialabundance

- **F-DA-001 — The pipeline's inputs.** nf-core/differentialabundance 2.0.0
  (released 2026-06-23) takes a sample table (`input`), a contrasts file
  (`contrasts`), an abundance matrix (`matrix`) and, for RNA-seq, a GTF
  (`gtf`). The CSV contrasts file has the columns
  `id,variable,reference,target,blocking`: `reference` is "the base/
  reference level for the comparison", `target` the other level (higher in
  target = positive fold change), `blocking` "semicolon-delimited, any
  additional variables … that should be modelled alongside the contrast
  variable". With counts from nf-core/rnaseq the docs ask for the gene
  lengths too (`matrix: salmon.merged.gene_counts.tsv` with
  `feature_length_matrix: salmon.merged.gene_lengths.tsv`). The analysis is
  chosen with a profile: `rnaseq` (DESeq2), `rnaseq_deseq2_gprofiler2`
  (DESeq2 + g:Profiler over-representation), and others. Defaults relevant to
  the game: fold changes are shrunk (`deseq2_shrink_lfc` true); `deseq2_alpha`
  0.1; reporting thresholds fold change 2 and q 0.05. *Simplify:* "The
  contrasts file is the design formula and the contrast, written as a table
  row." *Avoid:* assuming the order of `reference` and `target` is the same
  as in R's `contrast` (it is the opposite). The schema's help text calls
  `blocking` "colon-separated", while `usage.md` and its example use a
  semicolon; the game follows `usage.md`. *Source:* `docs/usage.md` and
  `nextflow_schema.json` at tag 2.0.0; Zenodo 10.5281/zenodo.7568000.
  *Verified:* [pipeline-da] 2026-11-12.
- **F-DA-002 — Processes of a run.** A stub run of 2.0.0 with `-profile
  rnaseq_deseq2_gprofiler2` and one contrast submitted, in this order:
  GTF_TO_TABLE, VALIDATOR, CUSTOM_MATRIXFILTER, DESEQ2_DIFFERENTIAL,
  DESEQ2_NORM, CUSTOM_FILTERDIFFERENTIALTABLE, CSVTK_JOIN, PLOT_EXPLORATORY,
  PLOT_DIFFERENTIAL, SHINYNGS_APP, GPROFILER2_GOST, QUARTONOTEBOOK. The stub
  run stopped at QUARTONOTEBOOK (no Quarto on the capture machine), so any
  later process was not observed. The process tags of the stub
  (`contrast1_…`) come from a placeholder contrasts file the stub writes.
  A real run with Docker on the class split (Nextflow 26.04.6; first recorded
  2026-11-26, recorded again 2026-11-27 with the Sieve's filter, F-DA-003)
  ran 13 tasks and completed: the twelve above (DESEQ2_DIFFERENTIAL's module
  runs as DESEQ2_NORM and DESEQ2_DIFFERENTIAL) and MAKE_REPORT_BUNDLE. Its
  log lists 30 process lines; the 17 without a task show `[-        ]`. The
  tags are the study name, the samples file name, `<contrast id>_<study name>`
  and, for PLOT_EXPLORATORY, the contrast variable. The game replays that
  run; its message for a design DESeq2 cannot fit is still reconstructed.
  *Source:* `app/tools/nfcore-capture/captured/differentialabundance-2.0.0_stub/`
  and `…/differentialabundance-2.0.0_nextflow-26.04.6/` (ADR-0024).
  *Verified:* [run] (stub) 2026-11-12; [run] 2026-11-26, 2026-11-27.
- **F-DA-003 — The low-count filter (the Sieve, ADR-0019).** Before DESeq2,
  nf-core/differentialabundance 2.0.0 runs `CUSTOM_MATRIXFILTER`: a gene is
  kept when at least `filtering_min_samples` samples have a count of at least
  `filtering_min_abundance` (`sum(x >= minimum_abundance) >= minimum_samples`;
  pipeline defaults 1 and 1; `filtering_min_proportion` overrides the number of
  samples; with `filtering_grouping_var` the number of samples becomes the size
  of the smallest group of that column, `min(table(...))`, matrixfilter.R
  l.179–191). The filtered matrix goes to DESeq2 and, with
  `gprofiler2_background_file: auto`, becomes g:Profiler's background
  (F-ENRICH-003). The DESeq2 1.42.1 vignette ("Pre-filtering"): pre-filtering
  "is not necessary" for DESeq2, but removes rows with very few reads, which
  have "no information for differential expression"; it suggests "a count of
  at least 10" in at least the smallest group size of samples
  (`rowSums(counts(dds) >= 10) >= smallestGroupSize`), and independent
  filtering in `results()` already handles low counts for `padj`. With the
  pilot's seven tubes the smallest condition group has 3 samples. The game's
  Sieve (`00_filter.R`) keeps a gene with at least 10 reads in at least 3
  samples, and the Command Deck gives the pipeline the same rule in
  `de_params.yaml` (`filtering_min_abundance: 10`, `filtering_min_samples: 3`;
  ADR-0018); the real run of 2026-11-27 prints both in its header. By hand, as
  in the pipeline, DESeq2 fits the Sieve's table (`01_deseq2.R` reads
  `de/filtered_counts.tsv`) and the enrichment's background is the Sieve's
  list (`03_enrichment.R` reads `de/kept_genes.txt`; F-ENRICH-002). One
  difference stays: the pipeline filters Salmon's decimal counts, the Sieve
  the rounded counts of `de/gene_counts.tsv` (F-QUANT-004). On the class split
  (mask 170, seven tubes) the pipeline keeps 13,851 genes and the Sieve 13,867;
  the 16 others have counts between 9.5 and 10 that reach 10 only when rounded.
  The game does not show this difference (issue #5). *Simplify:*
  "A gene seen in too few tubes, too few times, cannot be measured; the genes
  kept are the genes this experiment could detect." *Avoid:* "DESeq2 needs
  the filter to work" or "the filter removes genes that did not change".
  *Source:* `modules/nf-core/custom/matrixfilter/templates/matrixfilter.R`
  l.214–241, `conf/modules.config` l.82–88, `nextflow.config` and
  `nextflow_schema.json` at tag 2.0.0 (commit `30ed7741`); DESeq2 1.42.1
  vignette, section "Pre-filtering"; the recorded run
  (`…/differentialabundance-2.0.0_nextflow-26.04.6/`); the 13,851 / 13,867
  count, from run_v4b's `salmon.merged.gene_counts.tsv` of both kits.
  *Verified:* [pipeline-da][help] 2026-11-25, [run] 2026-11-27 (the rule's
  equivalence: science review 2026-11-27; the count: author, 2026-11-27).
- **F-DA-004 — The pipeline's cut-offs and shrinkage.** In 2.0.0,
  `CUSTOM_FILTERDIFFERENTIALTABLE` keeps a DESeq2 row when `padj ≤
  differential_max_qval` (default 0.05) and `|log2FoldChange| ≥
  log2(differential_min_fold_change)` (default 2, so |log2 fold change| ≥ 1),
  and passes the kept rows on as one table, up and down together (it also
  writes `_filtered_up.tsv` and `_filtered_down.tsv`, which g:Profiler is not
  given). `differential_max_pval` is not used by this filter. With
  `deseq2_shrink_lfc: true` (default) the fold changes in the pipeline's
  table come from `lfcShrink(dds, type = "ashr", …)`. *Source:*
  `subworkflows/nf-core/abundance_differential_filter/main.nf`,
  `modules/nf-core/custom/filterdifferentialtable/main.nf`,
  `modules/nf-core/deseq2/differential/templates/deseq2_differential.R` at tag
  2.0.0 (commit `30ed7741`). *Verified:* [pipeline-da] 2026-11-25 (author;
  science review pending).

- **F-DA-005 — Very few reads give little evidence of a difference.** Sampling
  variability makes differences in very low counts hard to interpret. Low or
  zero counts do not establish that a gene is inactive. *Simplify:* "With
  only a few reads, a difference between the groups could be due to chance."
  *Avoid:* "No reads means that the gene is switched off" or "the tube with
  more reads proves a change." *Source:* DESeq2 1.42.1 vignette, sections
  "Pre-filtering" (rows with very few reads have "no information for
  differential expression") and "Independent filtering and multiple testing"
  ("Genes with very low counts are not likely to see significant differences
  typically due to high dispersion"). *Verified:* [lit] 2026-12-01 (author,
  installed vignette; science review the same day: OK).
- **F-DA-006 — The Sieve's count table excerpt.** The rows shown are rounded
  Salmon estimates from the simulated study, drawn from the same input as
  `de/gene_counts.tsv` for the chosen kit split. The display groups columns by
  condition. In all 35 splits, NPY (`ENSG00000122585.10`) has counts 1, 2, 0
  in the sensitive tubes and 0, 0, 0, 0 in the resistant tubes. *Simplify:*
  Compare the two condition groups for one gene at a time. *Avoid:* Treating
  raw counts as a test of expression or the simulated study as patient data.
  *Source:* `app/tools/scenario-builder/build_sieve_examples.R` and the
  recorded `salmon.merged.gene_counts.tsv.gz` of both kits.
  *Verified:* [run] 2026-12-01 (author: regenerated against all 35 scenario
  packs; science review the same day reproduced the rows from both Salmon
  tables: OK).

## ENRICH

- **F-ENRICH-001 — Enrichment guardrails.** Use adjusted p-values; use the
  genes the experiment could detect as background, not the whole genome;
  report an effect size (fold enrichment), not only p; do not rank by p-value
  alone; keep the gene list neither too large nor too small (a few hundred
  genes); test up- and down-regulated genes separately; use current gene sets
  and identifiers; report methods so the analysis can be repeated.
  *Simplify:* the instructor's four rules (background = tested genes; up and
  down separately; adjusted p; size of the enrichment). *Avoid:* "The top
  term is what the drug does": an enrichment is a hypothesis. *Source:*
  Bora_2026 (section headings 1–10 read 2026-11-12); Timmons_2015.
  *Verified:* [lit] 2026-11-12.
- **F-ENRICH-002 — Over-representation with clusterProfiler.**
  `enrichGO(gene, universe, OrgDb, keyType, ont, pAdjustMethod, …)` tests each
  Gene Ontology term with a hypergeometric test: are the genes of the list in
  the term more often than in the background (`universe`: "background genes")?
  Defaults: `pAdjustMethod = "BH"`, `minGSSize = 10`, `maxGSSize = 500`.
  `GeneRatio` = list genes in the term / list genes with any annotation;
  `BgRatio` = the same for the background; fold enrichment = GeneRatio /
  BgRatio. The game's runs use clusterProfiler 4.10.1 with org.Hs.eg.db 3.18.0
  (Gene Ontology dated 2023-07-27), biological process, Ensembl gene IDs.
  The gene lists are the genes at padj < 0.05 that at least double or halve
  (|log2 fold change| > 1), as in the volcano script; the background is the
  genes the Sieve kept (`de/kept_genes.txt`), the genes DESeq2 tested, as the
  pipeline's g:Profiler step uses the filtered matrix (F-DA-003, F-ENRICH-003).
  The script lists terms with at least 10
  genes of the list, most enriched first, and saves the whole table. GO
  terms overlap, so several top terms can be one signal. *Source:*
  clusterProfiler help page `?enrichGO`; Wu_2021; Ashburner_2000; scenario
  builder. *Verified:* [help][run] 2026-11-12; the Sieve's background [run]
  2026-11-27 (ADR-0018, "Science review").
- **F-ENRICH-003 — The pipeline's background.** In
  nf-core/differentialabundance the g:Profiler step runs "with a background
  list of genes that passed the abundance filter (i.e. those genes that
  actually had some expression)" by default. g:Profiler is a web service: the
  step sends gene lists to it. It differs from the by-hand script in more
  than the tool: it takes the pipeline's list of differential genes (fold
  change ≥ 2 and q ≤ 0.05, on shrunken fold changes) without splitting up and
  down, corrects with g:SCS by default (`gprofiler2_correction_method`), and
  does not restrict the gene-set sources (`gprofiler2_sources` unset). Its
  results were not recorded. *Source:* `docs/usage.md`
  2.0.0; Kolberg_2023. *Verified:* [pipeline-da] 2026-11-12.
- **F-ENRICH-004 — Ranking methods need no cut-off.** Over-representation
  (F-ENRICH-002) tests a list cut from the results (padj and fold change).
  Gene set enrichment analysis (GSEA) instead ranks every gene, for example
  by fold change or test statistic, and asks whether a gene set's genes sit
  near the top or the bottom of the ranking more than by chance, so it needs
  no cut-off. Either way the result is a hypothesis about processes, not proof.
  *Simplify:* "Other methods rank all genes and need no cut-off (GSEA)."
  *Avoid:* "GSEA is always better" or "GSEA proves the pathway is active".
  The game names the method only; no run uses it. *Source:* Subramanian_2005
  (doi:10.1073/pnas.0506580102; metadata checked on Crossref 2026-11-27).
  *Verified:* pending (author, 2026-11-27; proposed by the science review of
  2026-11-27; the paper's text not re-read).
