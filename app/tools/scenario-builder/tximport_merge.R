#!/usr/bin/env Rscript
# One gene count table from several Salmon runs, made the way nf-core/rnaseq 3.27.0 makes
# salmon.merged.gene_counts.tsv (F-QUANT-007; template modules/nf-core/tximeta/tximport/templates/tximport.r):
# tximport(type = "salmon", txOut = TRUE), then summarizeToGene() with the run's tx2gene and the default
# countsFromAbundance = "no". Same layout: gene_id, gene_name, one column per sample; the counts keep
# their decimals (F-QUANT-004). Used for the pilot count tables (ADR-0020).
#
#   Rscript tximport_merge.R TX2GENE OUT.tsv[.gz] QUANT_DIR...
#     TX2GENE    the run's salmon.merged.tx2gene.tsv (transcript_id, gene_id, gene_name)
#     QUANT_DIR  one Salmon output folder per sample (holding quant.sf); its name is the column name
#
# Check: on the full run's eight quant folders it gives back the run's own salmon.merged.gene_counts.tsv.
Sys.setlocale("LC_COLLATE", "C")   # as the template: summarizeToGene() orders the genes by the collation
suppressPackageStartupMessages(library(tximport))
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args) >= 3)
out <- args[2]
dirs <- args[-(1:2)]
fns <- file.path(dirs, "quant.sf")
names(fns) <- basename(dirs)
stopifnot(all(file.exists(fns)), !anyDuplicated(names(fns)))

txi <- tximport(fns, type = "salmon", txOut = TRUE)
info <- read.delim(args[1], check.names = FALSE)
stopifnot(identical(colnames(info)[1:3], c("transcript_id", "gene_id", "gene_name")))
# the pipeline warns and keeps such transcripts out of the gene tables; with its own tx2gene there are none
extra <- setdiff(rownames(txi$counts), info$transcript_id)
if (length(extra) > 0) stop(length(extra), " transcripts of quant.sf are missing from ", args[1])
gi <- summarizeToGene(txi, tx2gene = info[, c("transcript_id", "gene_id")])

tab <- data.frame(gene_id = rownames(gi$counts), gene_name = info$gene_name[match(rownames(gi$counts), info$gene_id)],
                  gi$counts, check.names = FALSE)
con <- if (grepl("\\.gz$", out)) gzfile(out, "w") else file(out, "w")
write.table(tab, con, sep = "\t", quote = FALSE, row.names = FALSE)
close(con)
message(sprintf("[tximport] %d genes x %d samples -> %s", nrow(tab), length(fns), basename(out)))
