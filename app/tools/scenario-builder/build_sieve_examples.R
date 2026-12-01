#!/usr/bin/env Rscript
# A few real rows of the count table the Sieve filters (de/gene_counts.tsv), for every tube split: the table shown
# before Tally's question (instructor's notes on the Sieve, 2026-12-01). Runs in seconds, after build_scenarios.R
# (`pnpm -C app scenarios` runs both):
#   Rscript tools/scenario-builder/build_sieve_examples.R packages/client/public/data/scenarios
#
# The samples and their kits come from the packs themselves (alloc_<mask>.json: the header of `filter.table_head` and
# `batch`), so whatever build_scenarios.R decides about the tubes (which are analysed, tube 6 left out or not) holds
# here too. The counts are those of build_scenarios.R: per tube, the rounded count of its kit's library in the
# pipeline's table. Gate: the rows rebuilt here equal the first rows each pack stores.
#
# Rows: the first HEAD rows of the table (what a student sees with `head de/gene_counts.tsv`: genes with hundreds of
# reads in every tube, and one with none), and the FEW genes further down, a few reads each. A FEW gene's row must be
# the same in every split: Tally's question quotes it.
suppressPackageStartupMessages(library(jsonlite))

HEAD <- 4L
FEW <- c("ENSG00000122585")   # NPY: the question's gene

this_file <- normalizePath(sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1]))
here <- dirname(this_file)
args <- commandArgs(TRUE)
out_dir <- normalizePath(if (length(args) >= 1) args[1] else file.path(here, "..", "..", "packages", "client", "public", "data", "scenarios"))
pipeline_dir <- normalizePath(Sys.getenv("TTT_PIPELINE_OUTPUT", file.path(here, "..", "dataset-sim", "pipeline-output")))

read_kit <- function(kit) {
  t <- read.delim(gzfile(file.path(pipeline_dir, paste0("kit", kit), "salmon.merged.gene_counts.tsv.gz")), check.names = FALSE)
  stopifnot(identical(colnames(t)[1:2], c("gene_id", "gene_name")), !anyDuplicated(t$gene_id))
  t
}
tab_a <- read_kit("A"); tab_b <- read_kit("B")
stopifnot(identical(tab_a$gene_id, tab_b$gene_id))

packs <- Sys.glob(file.path(out_dir, "alloc_*.json"))
stopifnot(length(packs) > 0)
masks <- sort(as.integer(sub("^alloc_([0-9]+)\\.json$", "\\1", basename(packs))))

# the class's table for one split, as build_scenarios.R writes it (whole table, rounded, the pack's samples and kits)
table_of <- function(pack) {
  samples <- strsplit(pack$filter$table_head[[1]], "\t", fixed = TRUE)[[1]][-1]
  kit <- unlist(pack$batch)
  stopifnot(length(kit) == length(samples))
  m <- round(as.matrix(tab_a[, samples]))
  m[, kit == "B"] <- round(as.matrix(tab_b[, samples[kit == "B"]]))
  storage.mode(m) <- "integer"
  rownames(m) <- tab_a$gene_id
  m
}
tables <- lapply(masks, function(mask) {
  pack <- read_json(file.path(out_dir, sprintf("alloc_%d.json", mask)))
  m <- table_of(pack)
  # gate: the first rows equal the pack's (the builder's de/gene_counts.tsv)
  head_rows <- vapply(seq_len(length(pack$filter$table_head) - 1), function(i) {
    paste(c(rownames(m)[i], m[i, ]), collapse = "\t")
  }, "")
  stopifnot(identical(head_rows, unlist(pack$filter$table_head)[-1]), nrow(m) == pack$filter$n_table)
  m
})
samples <- colnames(tables[[1]])
stopifnot(all(vapply(tables, function(m) identical(colnames(m), samples), TRUE)))

few <- match(FEW, sub("\\.[0-9]+$", "", tab_a$gene_id))
stopifnot(!anyNA(few), all(few > HEAD))
for (i in few) {
  rows <- t(vapply(tables, function(m) m[i, ], integer(length(samples))))
  if (any(apply(rows, 2, function(x) length(unique(x)) > 1))) stop("the row of ", tab_a$gene_id[i], " differs between tube splits")
}
pick <- c(seq_len(HEAD), sort(few))

out <- list(
  generated_by = "tools/scenario-builder/build_sieve_examples.R",
  source = paste("de/gene_counts.tsv of every tube split, as build_scenarios.R writes it: per tube, the rounded counts of its",
                 "kit's library in tools/dataset-sim/pipeline-output/kit<A|B>/salmon.merged.gene_counts.tsv.gz"),
  samples = samples,
  n_table = nrow(tables[[1]]),
  genes =lapply(pick, function(i) list(id = tab_a$gene_id[i], name = tab_a$gene_name[i], line = i + 1L, few = i %in% few)),
  rows = setNames(lapply(tables, function(m) unname(lapply(pick, function(i) unname(m[i, ])))), as.character(masks))
)
write_json(out, file.path(out_dir, "sieve_examples.json"), auto_unbox = TRUE, pretty = FALSE)
message(sprintf("sieve_examples.json: %d genes x %d splits", length(pick), length(masks)))
