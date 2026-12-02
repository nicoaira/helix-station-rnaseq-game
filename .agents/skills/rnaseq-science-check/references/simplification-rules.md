# Simplification rules and misconception list

Each pair shows an acceptable novice-level statement and a statement that must
never appear (because it contradicts the mechanism or reinforces a known
misconception). Use the "never" column to build quiz distractors.

| Topic | OK for novices | Never (misconception) |
|---|---|---|
| Why cDNA | Sequencers read DNA, so RNA is copied into complementary DNA (cDNA) by reverse transcriptase. | "The sequencer reads the RNA directly" (true only for direct-RNA nanopore, not Illumina RNA-seq). |
| Poly-A selection | Oligo-dT beads catch RNAs with poly(A) tails (mostly mRNA), leaving most rRNA behind. | "Poly-A selection captures all RNA, including non-polyadenylated RNAs." |
| rRNA depletion | Depletion removes rRNA and keeps both polyadenylated and non-polyadenylated RNA. | "Depletion and poly-A selection give the same library." |
| Fragmentation | RNA (or cDNA) is broken into short pieces because short-read sequencers read only a few hundred bases per fragment. | "Fragmentation removes introns." |
| Strandedness (dUTP) | The second cDNA strand is made with dUTP and is not amplified, so reads keep the information about which DNA strand the RNA came from. | "Stranded means both strands are sequenced." |
| A-tailing & ligation | A single A overhang on fragments pairs with a T overhang on adapters, which favours fragment–adapter joins over fragment–fragment joins. | "Adapters are pieces of the gene." |
| Adapters | Adapters carry the flow-cell binding sites, sequencing-primer sites and the index (barcode) that identifies the sample. | "The index is read as part of the biological sequence." |
| PCR | Each cycle roughly doubles the library molecules until reagents run out (plateau); too many cycles add bias and over-amplification artefacts. | "More PCR cycles give more information." / "PCR copies the RNA." / "Duplicates are mainly caused by too many PCR cycles." (Duplication is driven mainly by input amount/library complexity and sequencing depth — Fu et al. 2018.) |
| Library QC | The size trace should show one broad peak of library fragments; a sharp peak well below the library size suggests adapter dimers; qPCR counts only complete library molecules, Qubit counts all double-stranded DNA. | "A bigger peak always means a better library." / "Qubit and qPCR measure the same thing." |
| SBS | Each cycle adds one labelled, reversibly terminated nucleotide per cluster; the colour imaged identifies the base. | "The sequencer reads the whole fragment in one go." |
| Paired-end | Read 1 and read 2 come from the two ends of the same fragment. | "Read 2 is a technical replicate of read 1." |
| Phred | Q = −10·log10(P error): Q20 = 1 in 100, Q30 = 1 in 1,000. In FASTQ (Phred+33) the character's ASCII code minus 33 is Q. | "Q30 means 30% error." |
| Adapter read-through | If the insert is shorter than the read length, the read continues into the adapter, which must be trimmed. | "Adapters appear in reads because of contamination." |
| Duplicates in RNA-seq | High duplication can be biological (very highly expressed genes) and rises when input is low or depth is high, so duplicates are usually not removed for DE (UMIs are the tool for true PCR duplicates). | "Always remove duplicates as in DNA-seq." |
| FastQC flags | Some FastQC "fail" flags are expected for RNA-seq — e.g., per-base sequence content in the first ~12 bases is biased by random-hexamer priming. Interpret flags, don't obey them. | "Any red FastQC flag means the data are bad." |
| Strandedness setting | Declaring the wrong strandedness silently distorts counts (antisense reads miscounted); nf-core/rnaseq's `auto` infers it from a read subsample. | "Strandedness is a cosmetic setting." |
| Reference | Genome FASTA and GTF annotation must come from the same build and compatible release. | "Any human genome file works with any annotation." |
| Spliced alignment | A splice-aware aligner (STAR) can split one read across an intron to map it to two exons. | "Reads spanning exons fail to align and are lost." |
| Quantification | Salmon estimates reads per transcript, sharing ambiguous reads in proportion to how likely each transcript is (EM). | "Multi-mapping reads are thrown away." |
| Routes to Salmon's counts | In nf-core/rnaseq's default `star_salmon` STAR places the reads and Salmon counts from STAR's transcript BAM with no Salmon index; with `pseudo_aligner: salmon` Salmon places them itself, with its own index. The counting is the same; the estimates are close, not identical; with `skip_alignment: true` the genome-alignment QC does not run (F-QUANT-008). | "The two routes count differently" (`routes-count-differently`); "Salmon never needs an index" / "Salmon always needs its index" (`salmon-never-needs-index`); "Salmon alone still runs the genome-alignment QC" (`salmon-alone-has-genome-qc`). |
| Counts vs TPM | DESeq2 takes raw (un-normalised) counts and normalises internally; TPM is for within-sample comparisons/visualisation. | "Feed TPM or FPKM into DESeq2." |
| Size factors | Median-of-ratios size factors correct for sequencing depth and RNA composition. | "Normalisation removes batch effects." |
| Dispersion | Biological replicates vary more than Poisson noise; DESeq2 models this with a negative binomial and shares information across genes. | "Replicates should give identical counts." |
| Replicates | Biological replicates (different donors/cultures) are needed to infer about the population; more replicates often help more than more depth. | "Sequencing one sample twice gives two replicates." |
| p vs padj | padj (Benjamini–Hochberg) controls the expected proportion of false discoveries among genes called significant. | "padj < 0.05 means the gene has a 95% chance of being truly DE." |
| Fold change | log2FC = 1 means doubled; −1 means halved; significance and effect size are different questions. | "The smallest p-value is the most biologically important gene." |
| PCA | PCA shows the largest axes of variation; samples clustering by batch means the technical effect is at least comparable to the biology. | "PCA proves which genes are DE." |
| Confounding | If batch and condition are perfectly confounded, no statistical method can separate them; the design must be fixed before the experiment. | "ComBat (or any correction) can rescue a confounded design." |
| Batch correction | Prefer modelling batch in the design formula (`~ batch + condition`); corrected matrices (e.g., `removeBatchEffect`) are for visualisation. | "Correct the counts first, then test as if nothing happened." |
| Enrichment | Enrichment needs an appropriate background (genes tested) and corrected p-values; up- and down-regulated genes are usually analysed separately. | "Enrichment of a pathway proves the pathway is activated." |
| Reproducibility | Pin the pipeline release (`-r 3.x.y`), keep the params file, use containers, deposit raw data. | "Running `nextflow run nf-core/rnaseq` without `-r` is reproducible." |
