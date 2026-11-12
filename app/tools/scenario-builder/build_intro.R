# Real numbers for the "theory" Microscope scenes (expression intro, sequencing depth).
#
# Same data, filtering and design as build_scenarios.R's truth fit:
# Bioconductor `airway` (Himes et al. 2014), genes with >= 10 counts in >= 4
# samples, DESeq2 `~ cell + dex`, untreated as reference.
#
# Usage (from app/):
#   Rscript tools/scenario-builder/build_intro.R packages/content/data/intro/airway-intro.json
#
# The output is a generated file: never edit it by hand; change this script.
suppressPackageStartupMessages({
  library(airway)
  library(DESeq2)
  library(jsonlite)
})

args <- commandArgs(trailingOnly = TRUE)
out <- if (length(args) >= 1) args[1] else "airway-intro.json"

data(airway)
se <- airway
se$dex <- relevel(se$dex, ref = "untrt")
cts <- assay(se, "counts")
keep <- rowSums(cts >= 10) >= 4
cts <- cts[keep, ]
storage.mode(cts) <- "integer"
cd <- data.frame(row.names = colnames(se), cell = droplevels(se$cell), dex = se$dex)
dds <- DESeqDataSetFromMatrix(cts, cd, ~ cell + dex)
dds <- DESeq(dds, quiet = TRUE)
res <- results(dds, contrast = c("dex", "trt", "untrt"), alpha = 0.05)
nc <- counts(dds, normalized = TRUE)
sf <- sizeFactors(dds)

# Ensembl ids (fixed, so the output does not depend on annotation package versions)
genes <- c(FKBP5 = "ENSG00000096060",   # strongly induced by dexamethasone (F-DE-007)
           SDHA = "ENSG00000073578",    # stable: |log2FC| < 0.05, padj > 0.8
           VCAM1 = "ENSG00000162692")   # strongly repressed
untrt <- cd$dex == "untrt"
gene_rows <- lapply(names(genes), function(sym) {
  i <- match(genes[[sym]], rownames(cts))
  list(symbol = sym, id = genes[[sym]],
       untrt_mean = round(mean(nc[i, untrt])), trt_mean = round(mean(nc[i, !untrt])),
       untrt = unname(round(nc[i, untrt])), trt = unname(round(nc[i, !untrt])),
       log2fc = round(res$log2FoldChange[i], 2), padj = signif(res$padj[i], 3),
       baseMean = round(res$baseMean[i]))
})

# Sequencing depth: two dexamethasone-treated libraries with very different depths
pair <- c("SRR1039513", "SRR1039517")
sdha <- match(genes[["SDHA"]], rownames(cts))
depth_rows <- lapply(pair, function(run) list(
  run = run, donor = as.character(cd[run, "cell"]), dex = as.character(cd[run, "dex"]),
  counted_reads = sum(cts[, run]), size_factor = round(unname(sf[run]), 3),
  raw = unname(cts[sdha, run]), normalised = round(unname(nc[sdha, run]))))

doc <- list(
  source = "Bioconductor airway (Himes et al. 2014, GEO GSE52778)",
  method = sprintf("DESeq2 %s, design ~ cell + dex (untrt reference); genes with >= 10 counts in >= 4 samples (%d genes); means of DESeq2-normalised counts over the 4 donors",
                   as.character(packageVersion("DESeq2")), nrow(cts)),
  generator = "tools/scenario-builder/build_intro.R",
  genes = gene_rows,
  depth = list(gene = "SDHA", samples = depth_rows),
  library_sizes = as.list(setNames(as.numeric(colSums(cts)), colnames(cts))),
  size_factors = as.list(setNames(round(as.numeric(sf), 3), colnames(cts)))
)
dir.create(dirname(out), showWarnings = FALSE, recursive = TRUE)
write_json(doc, out, auto_unbox = TRUE, pretty = TRUE, digits = NA)
message("wrote ", out)
