# Numbers for the "theory" Microscope scenes (expression intro, sequencing depth).
#
# Same data and design as build_scenarios.R's reference fit: the gene count
# tables the real nf-core/rnaseq made from the game's simulated reads
# (ADR-0009, ADR-0010; tools/dataset-sim/pipeline-output/kit<A|B>/), the seven
# analysed tubes with their Kit A libraries (no batch), counts rounded, DESeq2
# `~ line + condition`, sensitive cells as reference. The gene filter differs:
# here >= 10 counts in >= 3 of the 7 samples with either kit (14,171 genes);
# since 2026-11-27 the reference fit keeps the genes that pass the Sieve in the
# Kit A table (14,006; ADR-0018, "Science review"). Switching this script to the
# Sieve's rule changes the depth scene's captions in the last digits: an open
# question for the instructor.
#
# Usage (from app/):
#   Rscript tools/scenario-builder/build_intro.R packages/content/data/intro/dataset-intro.json
#
# The output is a generated file: never edit it by hand; change this script.
suppressPackageStartupMessages({
  library(DESeq2)
  library(jsonlite)
})

args <- commandArgs(trailingOnly = TRUE)
out <- if (length(args) >= 1) args[1] else "dataset-intro.json"
this_file <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
# TTT_PIPELINE_OUTPUT: another folder of the same layout (development runs on pilot data)
pipeline_dir <- normalizePath(Sys.getenv("TTT_PIPELINE_OUTPUT", file.path(dirname(this_file), "..", "dataset-sim", "pipeline-output")))

design_json <- jsonlite::read_json(file.path(pipeline_dir, "design.json"))
SAMPLE_NAMES <- vapply(design_json$samples, function(x) x$sample, "")   # tubes 1..8
FAILED <- SAMPLE_NAMES[vapply(design_json$samples, function(x) isTRUE(x$failed_qc), TRUE)]
ANALYSED <- setdiff(SAMPLE_NAMES, FAILED)
CONTRAST <- c("condition", "resistant", "sensitive")
read_kit <- function(kit) read.delim(gzfile(file.path(pipeline_dir, paste0("kit", kit), "salmon.merged.gene_counts.tsv.gz")), check.names = FALSE)
tab <- read_kit("A"); tab_b <- read_kit("B")
stopifnot(setequal(colnames(tab)[-(1:2)], SAMPLE_NAMES), identical(tab$gene_id, tab_b$gene_id))
cts <- round(as.matrix(tab[, ANALYSED]))
rownames(cts) <- tab$gene_id
keep <- rowSums(cts >= 10) >= 3 | rowSums(round(as.matrix(tab_b[, ANALYSED])) >= 10) >= 3
cts <- cts[keep, ]
storage.mode(cts) <- "integer"
symbols <- tab$gene_name[keep]
meta <- function(field) vapply(design_json$samples, function(x) as.character(x[[field]]), "")[match(ANALYSED, SAMPLE_NAMES)]
cd <- data.frame(row.names = ANALYSED, line = factor(meta("line")), condition = factor(meta("condition"), levels = CONTRAST[3:2]),
                 group = paste(meta("line"), meta("condition"), sep = "_"))
dds <- DESeqDataSetFromMatrix(cts, cd, ~ line + condition)
dds <- DESeq(dds, quiet = TRUE)
res <- results(dds, contrast = CONTRAST, alpha = 0.05)
nc <- counts(dds, normalized = TRUE)
sf <- sizeFactors(dds)

# One gene that goes up, one that does not change, one that goes down (Ensembl ids without version).
bare <- sub("\\.[0-9]+$", "", rownames(cts))
# the unchanged gene: of these widely used reference genes, the one with the smallest change in this dataset,
# among those whose counts are of the same order as EGFR's and PMEL's (the scenes draw all three on one scale)
reference_genes <- c(SDHA = "ENSG00000073578", ACTB = "ENSG00000075624", GAPDH = "ENSG00000111640", TBP = "ENSG00000112592",
                     HPRT1 = "ENSG00000165704", PGK1 = "ENSG00000102144", RPLP0 = "ENSG00000089157", B2M = "ENSG00000166710",
                     PPIA = "ENSG00000196262", GUSB = "ENSG00000169919", HMBS = "ENSG00000256269", SDHB = "ENSG00000117118",
                     POLR2A = "ENSG00000181222")
ref_idx <- match(reference_genes, bare)
stopifnot(!anyNA(ref_idx), identical(symbols[ref_idx], names(reference_genes)))
in_range <- res$baseMean[ref_idx] > 300 & res$baseMean[ref_idx] < 5000
stopifnot(any(in_range))
stable_sym <- names(reference_genes)[in_range][which.min(abs(res$log2FoldChange[ref_idx][in_range]))]
genes <- c(EGFR = "ENSG00000146648",                       # the bypass: much higher in resistant cells
           setNames(reference_genes[[stable_sym]], stable_sym),
           PMEL = "ENSG00000185664")                       # a pigment gene: much lower in resistant cells
ref <- cd$condition == CONTRAST[3]
gene_rows <- lapply(names(genes), function(sym) {
  i <- match(genes[[sym]], bare)
  stopifnot(!is.na(i), symbols[i] == sym)
  list(symbol = sym, id = genes[[sym]],
       sensitive_mean = round(mean(nc[i, ref])), resistant_mean = round(mean(nc[i, !ref])),
       sensitive = unname(round(nc[i, ref])), resistant = unname(round(nc[i, !ref])),
       log2fc = round(res$log2FoldChange[i], 2), padj = signif(res$padj[i], 3),
       baseMean = round(res$baseMean[i]))
})
names(gene_rows) <- names(genes)
stopifnot(gene_rows$EGFR$log2fc > 1, gene_rows$EGFR$padj < 0.05, gene_rows$PMEL$log2fc < -1, gene_rows$PMEL$padj < 0.05,
          abs(gene_rows[[stable_sym]]$log2fc) < 0.1, gene_rows[[stable_sym]]$padj > 0.5)

# Sequencing depth: two cultures of the same cells (same line and condition: only chance and depth differ), the
# pair whose numbers of counted reads differ most; deeper library first. The example gene: of the reference genes
# without evidence of change (padj > 0.5), the one whose normalised counts agree best in these two samples. It is
# picked as a clear example (the libraries differ in depth by a few tenths, and for many genes noise is as large);
# the scene says so (F-SIM-006).
lib <- colSums(cts)
groups <- Filter(function(g) sum(cd$group == g) == 2, unique(cd$group))
depth_ratio <- sapply(groups, function(g) { x <- lib[rownames(cd)[cd$group == g]]; max(x) / min(x) })
pair <- rownames(cd)[cd$group == groups[which.max(depth_ratio)]]
pair <- pair[order(-lib[pair])]
calm <- ref_idx[!is.na(res$padj[ref_idx]) & res$padj[ref_idx] > 0.5]
stopifnot(length(calm) > 0)
stable <- calm[which.min(abs(log(nc[calm, pair[1]] / nc[calm, pair[2]])))]
depth_sym <- symbols[stable]
depth_rows <- lapply(unname(pair), function(s) list(
  sample = s, line = as.character(cd[s, "line"]), condition = as.character(cd[s, "condition"]),
  counted_reads = unname(lib[s]), size_factor = round(unname(sf[s]), 3),
  raw = unname(cts[stable, s]), normalised = round(unname(nc[stable, s]))))

doc <- list(
  source = "Simulated reads (ADR-0009, ADR-0010) quantified by the real nf-core/rnaseq: tools/dataset-sim/pipeline-output/kitA/salmon.merged.gene_counts.tsv.gz",
  method = sprintf("DESeq2 %s, design ~ line + condition (sensitive reference); the 7 analysed tubes, Kit A libraries; counts rounded; genes with >= 10 counts in >= 3 of the 7 samples with either kit (%d genes); means of DESeq2-normalised counts per condition",
                   as.character(packageVersion("DESeq2")), nrow(cts)),
  generator = "tools/scenario-builder/build_intro.R",
  genes = unname(gene_rows),
  depth = list(gene = depth_sym, id = bare[stable], log2fc = round(res$log2FoldChange[stable], 2),
               padj = signif(res$padj[stable], 3), samples = depth_rows),
  library_sizes = as.list(setNames(as.numeric(lib), ANALYSED)),
  size_factors = as.list(setNames(round(as.numeric(sf), 3), ANALYSED))
)
dir.create(dirname(out), showWarnings = FALSE, recursive = TRUE)
write_json(doc, out, auto_unbox = TRUE, pretty = TRUE, digits = NA)
message("wrote ", out)
