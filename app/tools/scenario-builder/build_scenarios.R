#!/usr/bin/env Rscript
# -----------------------------------------------------------------------------
# Scenario packs for the game (ADR-0003, ADR-0009, ADR-0010; skill `scenario-builder`).
# Input: the gene count tables the real nf-core/rnaseq 3.27.0 made from the game's
# simulated reads (tools/dataset-sim/pipeline-output/kit<A|B>/): two melanoma cell
# lines, two cultures each of sensitive and resistant cells (8 tubes), every tube
# made into a library with Kit A and with Kit B (16 libraries, read-level kit
# differences). One tube failed QC and is left out: 7 samples are analysed.
# For every allocation of the tubes to Kit A / Kit B the game allows (4 + 4, tube 1
# with Kit A: 35 masks), take for each tube the counts of its kit's library and run
# REAL DESeq2 with four design formulas. Output (JSON, generated: never edit, regenerate):
#   <out>/genes.json          gene index (Ensembl id, symbol, baseMean)
#   <out>/truth.json          every tube with Kit A, ~ line + condition (reference analysis, no batch)
#   <out>/alloc_<mask>.json   per allocation: PCA (seven tubes, and all eight: pca8), the Sieve's run (with the
#                             first lines of its input and outputs), per-design summaries, the genes to find, volcano points
#   <out>/manifest.json       versions, seed, model, summary table
# Each fit is made by running the students' own scripts (packages/content/data/de/*.R,
# blanks filled in) and recording what R prints, so the game can replay it (ADR-0007 §7):
# the Sieve (00_filter.R) on the whole count table, then DESeq2 on the genes it kept, the
# volcano, and the enrichment against the Sieve's genes (ADR-0018, "Science review").
# Tube i = sample i of SAMPLE_NAMES below (the order of packages/shared/src/samples.ts);
# mask bit (i-1) set = tube i prepared with Kit B (same as app shared code).
# Usage: Rscript build_scenarios.R <out_dir> [workers=8]
# -----------------------------------------------------------------------------
suppressPackageStartupMessages({
  library(DESeq2); library(jsonlite); library(parallel)
  library(org.Hs.eg.db)
  library(ggplot2); library(clusterProfiler)
})
args <- commandArgs(trailingOnly = TRUE)
out_dir <- if (length(args) >= 1) args[1] else "scenarios"
workers <- if (length(args) >= 2) as.integer(args[2]) else 8L
dir.create(out_dir, showWarnings = FALSE, recursive = TRUE)
out_dir <- normalizePath(out_dir)
this_file <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
here <- normalizePath(dirname(this_file))
script_dir <- normalizePath(file.path(here, "..", "..", "packages", "content", "data", "de"))
# TTT_PIPELINE_OUTPUT (dev only): another folder of the same layout, e.g. one depth of ADR-0020's feasibility test
# (tools/dataset-sim/pilot_depths.sh). The game's packs use the full run's tables (ADR-0021).
pipeline_dir <- normalizePath(Sys.getenv("TTT_PIPELINE_OUTPUT", file.path(here, "..", "dataset-sim", "pipeline-output")))
SCRIPTS <- c(filter = "00_filter.R", deseq = "01_deseq2.R", volcano = "02_volcano.R", enrich = "03_enrichment.R")
stopifnot(all(file.exists(file.path(script_dir, SCRIPTS))))
# the Sieve's rule, as students fill it in (packages/shared/src/terminal/tools.ts, SIEVE; ADR-0018)
SIEVE <- c(min_abundance = 10L, min_samples = 3L)
SEED <- 20261108L
MODEL_VERSION <- "reads-v3"

# ---- the data: the pipelines' own count tables (tools/dataset-sim/README.md, "Names the game uses")
design_json <- jsonlite::read_json(file.path(pipeline_dir, "design.json"))
SAMPLE_NAMES <- vapply(design_json$samples, function(x) x$sample, "")   # tubes 1..8
FAILED <- SAMPLE_NAMES[vapply(design_json$samples, function(x) isTRUE(x$failed_qc), TRUE)]
stopifnot(length(SAMPLE_NAMES) == 8, length(FAILED) == 1)
ANALYSED <- setdiff(SAMPLE_NAMES, FAILED)
TUBE <- setNames(seq_along(SAMPLE_NAMES), SAMPLE_NAMES)
CONTRAST <- c("condition", "resistant", "sensitive")
read_kit <- function(kit) {
  t <- read.delim(gzfile(file.path(pipeline_dir, paste0("kit", kit), "salmon.merged.gene_counts.tsv.gz")), check.names = FALSE)
  stopifnot(identical(colnames(t)[1:2], c("gene_id", "gene_name")), setequal(colnames(t)[-(1:2)], SAMPLE_NAMES), !anyDuplicated(t$gene_id))
  t
}
tab <- read_kit("A"); tab_b <- read_kit("B")
stopifnot(identical(tab$gene_id, tab_b$gene_id))
# Salmon's estimated counts have decimals: DESeq2 needs whole numbers (the students' script says so too)
counts_of <- function(t) { m <- round(as.matrix(t[, ANALYSED])); rownames(m) <- t$gene_id; storage.mode(m) <- "integer"; m }
full_a <- counts_of(tab); full_b <- counts_of(tab_b)   # the whole table: one row per gene of the annotation
stopifnot(!anyNA(full_a), !anyNA(full_b))
cts_all <- full_a
# The Sieve (00_filter.R): >= 10 counts in >= 3 of the 7 samples. Each tube split keeps its own genes, so the packs
# index one list that holds every split's: the genes that pass with, for each tube, the larger count of its two
# libraries. (A gene can pass in a split with some tubes from each kit and fail with either kit alone.)
sieve <- function(cts) rowSums(cts >= SIEVE[["min_abundance"]]) >= SIEVE[["min_samples"]]
keep <- sieve(pmax(full_a, full_b))
cts_a <- full_a[keep, ]; cts_b <- full_b[keep, ]
cts_raw <- cts_a   # the reference: every tube with Kit A
cd0 <- data.frame(row.names = ANALYSED,
                  line = factor(vapply(design_json$samples, function(x) x$line, "")[TUBE[ANALYSED]]),
                  condition = factor(vapply(design_json$samples, function(x) x$condition, "")[TUBE[ANALYSED]], levels = CONTRAST[3:2]))
stopifnot(nlevels(cd0$line) == 2)

kit_of <- function(mask) ifelse(bitwAnd(mask, bitwShiftL(1L, TUBE[ANALYSED] - 1L)) > 0, "B", "A")
# the counts the class gets: for every analysed tube, the library of its kit (the indexed genes, or the whole table)
assemble <- function(mask, a = cts_a, b = cts_b) {
  kit <- kit_of(mask)
  cts <- a
  cts[, kit == "B"] <- b[, kit == "B"]
  stopifnot(!anyNA(cts))
  cts
}

ids <- rownames(cts_raw)                        # as in the pipeline's table: Ensembl id with its version
bare_ids <- sub("\\.[0-9]+$", "", ids)           # without it (what org.Hs.eg.db knows)
stopifnot(!anyDuplicated(bare_ids))
symbols <- tab$gene_name[keep]

# the genes students are asked to find (packages/shared/src/samples.ts, GENES_TO_FIND)
controls <- c(EGFR = "ENSG00000146648", EREG = "ENSG00000124882", HBEGF = "ENSG00000113070", AXL = "ENSG00000167601",
              SOX10 = "ENSG00000100146", MITF = "ENSG00000187098", PMEL = "ENSG00000185664")
control_up <- c(TRUE, TRUE, TRUE, TRUE, FALSE, FALSE, FALSE)
ctrl_idx <- match(controls, bare_ids)
stopifnot(!anyNA(ctrl_idx), identical(symbols[ctrl_idx], names(controls)))

fit <- function(cts, cd, design) {
  dds <- DESeqDataSetFromMatrix(cts, cd, design)
  dds <- DESeq(dds, quiet = TRUE)
  list(dds = dds, res = results(dds, contrast = CONTRAST, alpha = 0.05))
}
# A fit's results on the packs' gene index (genes.json): the genes the Sieve left out get NA, as untested genes.
on_index <- function(res) {
  r <- as.data.frame(res)
  stopifnot(all(rownames(r) %in% ids))
  r[match(ids, rownames(r)), , drop = FALSE]
}

pca_of <- function(dds) {
  mtx <- assay(vst(dds, blind = TRUE))
  top <- head(order(apply(mtx, 1, var), decreasing = TRUE), 500)
  p <- prcomp(t(mtx[top, ]))
  ve <- p$sdev^2 / sum(p$sdev^2)
  list(pc1 = round(unname(p$x[, 1]), 2), pc2 = round(unname(p$x[, 2]), 2),
       pct = round(100 * ve[1:2], 1))
}

# The PCA of all eight tubes, as the pipeline's DESeq2 QC step sees them (ADR-0015: the suspect tube goes through
# the pipeline and is left out at the Control Room, after this picture). Same genes as the analysis, each tube with
# the library of its kit.
cts8 <- function(t) { m <- round(as.matrix(t[keep, SAMPLE_NAMES])); rownames(m) <- t$gene_id[keep]; storage.mode(m) <- "integer"; m }
cts8_a <- cts8(tab); cts8_b <- cts8(tab_b)
pca8_of <- function(mask) {
  kit <- ifelse(bitwAnd(mask, bitwShiftL(1L, seq_along(SAMPLE_NAMES) - 1L)) > 0, "B", "A")
  m <- cts8_a
  m[, kit == "B"] <- cts8_b[, kit == "B"]
  stopifnot(!anyNA(m))
  dds <- DESeqDataSetFromMatrix(m, data.frame(row.names = SAMPLE_NAMES, all = factor(rep("x", length(SAMPLE_NAMES)))), ~ 1)
  c(list(samples = SAMPLE_NAMES, batch = kit), pca_of(estimateSizeFactors(dds)))
}

# ---- the students' scripts, run for real ---------------------------------------
fill_script <- function(name, fills) {
  txt <- readLines(file.path(script_dir, SCRIPTS[[name]]))
  code <- !grepl("^\\s*#", txt)           # blanks are filled in code lines only (comments mention ____ too)
  for (f in fills) {
    i <- which(code & grepl("____", txt, fixed = TRUE))[1]
    txt[i] <- sub("____", f, txt[i], fixed = TRUE)
  }
  stopifnot(!any(grepl("____", txt[code], fixed = TRUE)))
  txt
}
# Run a filled script as R would at top level; return everything it prints (stdout and stderr, in order).
run_script <- function(name, fills, env) {
  tf <- tempfile(fileext = ".R"); writeLines(fill_script(name, fills), tf)
  log <- character(); warns <- character()
  con <- textConnection("log", "w", local = TRUE)
  sink(con); sink(con, type = "message")
  t0 <- proc.time()[["elapsed"]]
  err <- tryCatch({
    withCallingHandlers(source(tf, local = env, print.eval = TRUE),
                        warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
    NULL
  }, error = function(e) e, finally = { sink(type = "message"); sink(); close(con) })
  list(lines = log, error = err, warnings = warns, seconds = round(proc.time()[["elapsed"]] - t0, 1))
}
write_inputs <- function(cts, cd) {
  dir.create("de", showWarnings = FALSE)
  write.table(data.frame(gene_id = rownames(cts), cts, check.names = FALSE), "de/gene_counts.tsv",
              sep = "\t", quote = FALSE, row.names = FALSE)
  write.csv(data.frame(sample = ANALYSED, line = cd$line, condition = cd$condition, batch = cd$batch),
            "de/samples.csv", row.names = FALSE, quote = FALSE)
}
# Three files nf-core/differentialabundance 2.0.0 writes from a DESeq2 fit, made from the trainee's own fit: the
# Command Deck shows them in the pipeline's result folder, because the game presents the pipeline's results as the
# by-hand ones (instructor, 2026-11-26; ADR-0024 "Recording", issue #5). First lines only, as for csv_head.
# - filtered_head: the rows of de/deseq2_results.csv that pass the pipeline's filter (module
#   custom/filterdifferentialtable: log2FoldChange and padj not NA, |log2FoldChange| >= log2(differential_min_fold_change),
#   padj <= differential_max_qval; defaults 2 and 0.05), in the same CSV format (the game puts it in the pipeline's columns)
# - sizefactors: <contrast>.deseq2.sizefactors.tsv, whole (one row per sample)
# - normalised_head: all.normalised_counts.tsv (DESeq2's normalised counts, tab-separated, gene_id first)
pipeline_files <- function(dds, res) {
  res <- as.data.frame(res)
  keep <- !is.na(res$log2FoldChange) & !is.na(res$padj) & abs(res$log2FoldChange) >= log2(2) & res$padj <= 0.05
  sf <- sizeFactors(dds)
  stopifnot(identical(names(sf), colnames(dds)), all(is.finite(sf) & sf > 0))
  lines_of <- function(write) { tf <- tempfile(); write(tf); x <- readLines(tf); unlink(tf); x }
  filtered <- lines_of(function(f) write.csv(res[keep, ], f))
  sizes <- lines_of(function(f) write.table(data.frame(sample = names(sf), sizeFactor = unname(sf)), f, sep = "\t", quote = FALSE, row.names = FALSE))
  nc <- head(counts(dds, normalized = TRUE), 6)
  norm <- lines_of(function(f) write.table(data.frame(gene_id = rownames(nc), nc, check.names = FALSE), f, sep = "\t", quote = FALSE, row.names = FALSE))
  list(filtered_head = I(head(filtered, 7)), n_filtered = sum(keep), sizefactors = I(sizes), normalised_head = I(norm))
}
DESIGN_TEXT <- c(condition = "~ condition", line_condition = "~ line + condition", batch_condition = "~ batch + condition",
                 line_batch_condition = "~ line + batch + condition")
# One design, start to finish: DESeq2, volcano table, GO enrichment (up and down).
student_run <- function(dn) {
  env <- new.env()
  r1 <- run_script("deseq", c(DESIGN_TEXT[[dn]], CONTRAST[2:3]), env)
  if (!is.null(r1$error)) return(list(error = r1$error))
  stopifnot(length(r1$warnings) == 0)
  out <- list(dds = env$dds, res = env$res, deseq = list(lines = I(r1$lines), seconds = r1$seconds),
              csv_head = I(readLines("de/deseq2_results.csv", n = 7)), csv_bytes = file.size("de/deseq2_results.csv"))
  out$pipeline <- pipeline_files(env$dds, env$res)
  r2 <- run_script("volcano", c("0.05", "1", "log2FoldChange", "padj"), new.env())
  stopifnot(is.null(r2$error))
  out$volcano_run <- list(lines = I(r2$lines), seconds = r2$seconds, warnings = I(r2$warnings), png_bytes = file.size("de/volcano.png"))
  out$enrich <- list()
  for (dir in c("up", "down")) {
    e3 <- new.env()
    r3 <- run_script("enrich", c(dir, "tested", "BH"), e3)
    if (!is.null(r3$error)) { out$enrich[[dir]] <- list(lines = I(c(r3$lines, paste("Error:", conditionMessage(r3$error)))), seconds = r3$seconds, n = 0, top = list(), failed = TRUE); next }
    stopifnot(length(r3$warnings) == 0)
    tab <- head(e3$tab, 10)
    out$enrich[[dir]] <- list(lines = I(r3$lines), seconds = r3$seconds, n = nrow(e3$full), n_listed = nrow(e3$tab), n_genes = length(e3[[dir]]), n_tested = length(e3$tested),
                              csv_head = I(readLines("de/enrichment.csv", n = 6)), csv_bytes = file.size("de/enrichment.csv"),
                              top = lapply(seq_len(nrow(tab)), function(k) list(term = tab$term[k], count = tab$Count[k], fold = tab$fold[k], padj = signif(tab$p.adjust[k], 3))))
  }
  out
}

# ---- truth: every tube with Kit A, the genes the Sieve keeps in that table -------
message("truth fit ...")
truth <- fit(cts_raw[sieve(cts_raw), ], cd0, ~ line + condition)
tr <- on_index(truth$res)
truth_sig <- which(tr$padj < 0.05)
null_set <- which(tr$padj > 0.5 | is.na(tr$padj))
# gate: the reference analysis finds every gene students are asked to look for, in its direction
stopifnot(all(ctrl_idx %in% truth_sig), identical(tr$log2FoldChange[ctrl_idx] > 0, control_up))
write_json(list(ids = ids, symbols = symbols, baseMean = round(tr$baseMean, 1)),   # null: left out by the reference's Sieve
           file.path(out_dir, "genes.json"), auto_unbox = TRUE, digits = NA, na = "null")

volcano <- function(res) {
  # all genes with padj < 0.1 or |LFC| > 1, plus a fixed 2500-gene background sample
  lfc <- res$log2FoldChange; padj <- res$padj
  keepv <- which((!is.na(padj) & padj < 0.1) | (!is.na(lfc) & abs(lfc) > 1))
  set.seed(SEED + 1)
  others <- setdiff(which(!is.na(padj)), keepv)
  keepv <- sort(unique(c(keepv, sample(others, min(2500, length(others))), ctrl_idx)))
  nlp <- ifelse(is.na(padj), 0, pmin(-log10(pmax(padj, 1e-300)), 300))
  list(i = keepv - 1L, lfc = round(lfc[keepv], 2), nlp = round(nlp[keepv], 2))
}

summarise <- function(res) {
  s <- which(res$padj < 0.05)
  list(n_sig = length(s),
       n_up = sum(res$log2FoldChange[s] > 0, na.rm = TRUE),
       n_down = sum(res$log2FoldChange[s] < 0, na.rm = TRUE),
       recall_pct = round(100 * length(intersect(s, truth_sig)) / length(truth_sig), 1),
       false_pos_null = length(intersect(s, null_set)),
       controls = lapply(seq_along(controls), function(k) list(
         symbol = names(controls)[k],
         lfc = round(res$log2FoldChange[ctrl_idx[k]], 2),
         padj = signif(res$padj[ctrl_idx[k]], 3))))
}

write_json(list(design = "~ line + condition", summary = summarise(tr), pca = pca_of(truth$dds),
                volcano = volcano(tr)),
           file.path(out_dir, "truth.json"), auto_unbox = TRUE, digits = NA)

# ---- all 35 allocations (4 + 4, tube 1 with Kit A; packages/shared/src/allocation.ts) ---------------
masks <- Filter(function(x) sum(as.integer(intToBits(x))[1:8]) == 4 && bitwAnd(x, 1L) == 0, 0:255)
stopifnot(length(masks) == 35)
if (nzchar(Sys.getenv("TTT_SMOKE"))) masks <- c(240L, 30L)   # quick check of the builder itself: blocked and crossed
# packs of splits the game no longer allows must not stay behind (a full build owns the folder)
if (!nzchar(Sys.getenv("TTT_SMOKE"))) unlink(setdiff(Sys.glob(file.path(out_dir, "alloc_*.json")), file.path(out_dir, sprintf("alloc_%d.json", masks))))
designs <- list(condition = ~ condition, line_condition = ~ line + condition, batch_condition = ~ batch + condition,
                line_batch_condition = ~ line + batch + condition)
stopifnot(identical(names(designs), names(DESIGN_TEXT)))

one <- function(mask) {
  batch <- kit_of(mask)
  cts <- assemble(mask)
  cd <- cd0; cd$batch <- factor(batch, levels = c("A", "B"))
  out <- list(mask = mask, samples = ANALYSED, batch = batch, designs = list())
  wd <- file.path(tempdir(), sprintf("alloc_%d", mask)); dir.create(wd, showWarnings = FALSE); setwd(wd)
  write_inputs(assemble(mask, full_a, full_b), cd)   # de/gene_counts.tsv: the whole table, every gene of the annotation
  # The Sieve, once per split (it does not depend on the design): DESeq2 fits the genes it kept, and they are the
  # enrichment's background. Gate: the script keeps exactly the indexed genes the rule keeps, the genes to find among them.
  rf <- run_script("filter", as.character(SIEVE), new.env())
  stopifnot(is.null(rf$error), length(rf$warnings) == 0)
  kept <- readLines("de/kept_genes.txt")
  stopifnot(identical(kept, ids[sieve(cts)]), all(ids[ctrl_idx] %in% kept))
  out$filter <- list(lines = I(rf$lines), seconds = rf$seconds, n_table = nrow(cts_all), n_kept = length(kept),
                     table_head = I(readLines("de/gene_counts.tsv", n = 7)), table_bytes = file.size("de/gene_counts.tsv"),
                     filtered_head = I(readLines("de/filtered_counts.tsv", n = 7)), filtered_bytes = file.size("de/filtered_counts.tsv"),
                     kept_head = I(head(kept, 6)), kept_bytes = file.size("de/kept_genes.txt"))
  pca_done <- FALSE
  for (dn in names(designs)) {
    f <- student_run(dn)
    r <- if (!is.null(f$error)) {
      list(status = "error", formula = deparse(designs[[dn]]), message = conditionMessage(f$error))
    } else {
      stopifnot(identical(rownames(f$res), kept))
      if (!pca_done) { out$pca <- pca_of(f$dds); pca_done <- TRUE }
      list(status = "ok", formula = deparse(designs[[dn]]), summary = summarise(on_index(f$res)), volcano = volcano(on_index(f$res)),
           console = list(deseq = f$deseq, csv_head = f$csv_head, csv_bytes = f$csv_bytes, volcano = f$volcano_run, enrich = f$enrich),
           pipeline = f$pipeline)
    }
    out$designs[[dn]] <- r
  }
  out$pca8 <- pca8_of(mask)
  write_json(out, file.path(out_dir, sprintf("alloc_%d.json", mask)), auto_unbox = TRUE, digits = NA)
  data.frame(mask = mask, condition = out$designs$condition$summary$n_sig %||% NA,
             line_condition = out$designs$line_condition$summary$n_sig %||% NA,
             batch_condition = out$designs$batch_condition$summary$n_sig %||% NA,
             line_batch_condition = out$designs$line_batch_condition$summary$n_sig %||% NA)
}
`%||%` <- function(a, b) if (is.null(a)) b else a

# warm clusterProfiler's GO cache once, so the workers inherit it
invisible(enrichGO(gene = head(bare_ids[truth_sig], 200), universe = bare_ids, OrgDb = org.Hs.eg.db, keyType = "ENSEMBL", ont = "BP"))

message(sprintf("fitting %d allocations x %d designs on %d workers ...", length(masks), length(designs), workers))
t0 <- Sys.time()
rows <- mclapply(masks, one, mc.cores = workers)
bad <- vapply(rows, inherits, logical(1), "try-error")
if (any(bad)) stop("some allocations failed: ", paste(masks[bad], collapse = ","))
table <- do.call(rbind, rows)

# ---- the same scripts through a real `Rscript`, once: what the console prints around the results
# (package start-up messages; the error text and "Execution halted" of a design that cannot be fitted)
message("reference Rscript runs ...")
real_rscript <- function(mask, dn, which) {
  cd <- cd0; cd$batch <- factor(kit_of(mask), levels = c("A", "B"))
  wd <- file.path(tempdir(), sprintf("real_%d_%s", mask, dn)); dir.create(wd, showWarnings = FALSE); setwd(wd)
  write_inputs(assemble(mask, full_a, full_b), cd)
  fills <- list(filter = as.character(SIEVE), deseq =c(DESIGN_TEXT[[dn]], CONTRAST[2:3]), volcano = c("0.05", "1", "log2FoldChange", "padj"), enrich = c("up", "tested", "BH"))
  lapply(setNames(which, which), function(nm) {
    writeLines(fill_script(nm, fills[[nm]]), SCRIPTS[[nm]])
    t1 <- Sys.time()
    lines <- suppressWarnings(system2("Rscript", SCRIPTS[[nm]], stdout = TRUE, stderr = TRUE))
    list(lines = as.character(lines), seconds = round(as.numeric(difftime(Sys.time(), t1, units = "secs")), 1))
  })
}
ok_mask <- table$mask[!is.na(table$line_batch_condition)][1]
bad_mask <- table$mask[is.na(table$line_batch_condition)][1]
reference <- list(ok_mask = ok_mask, bad_mask = bad_mask,
                  ok = real_rscript(ok_mask, "line_condition", c("filter", "deseq", "volcano", "enrich")),
                  error = real_rscript(bad_mask, "line_batch_condition", c("filter", "deseq")))
# What Rscript prints before the script's own output (package start-up messages) = the reference
# run minus the lines recorded in-process for the same allocation and design. Gate: the recorded
# lines must be exactly the end of what the real Rscript printed.
ok_pack <- jsonlite::read_json(file.path(out_dir, sprintf("alloc_%d.json", ok_mask)), simplifyVector = FALSE)
ref_pack <- ok_pack$designs$line_condition$console
recorded <- list(filter = unlist(ok_pack$filter$lines), deseq =unlist(ref_pack$deseq$lines), volcano = unlist(ref_pack$volcano$lines), enrich = unlist(ref_pack$enrich$up$lines))
preamble <- lapply(setNames(names(recorded), names(recorded)), function(nm) {
  real <- reference$ok[[nm]]$lines; rec <- recorded[[nm]]
  n <- length(real) - length(rec)
  if (n < 0 || !identical(trimws(real[(n + 1):length(real)], "right"), trimws(rec, "right")))
    stop("recorded output of ", nm, " is not the end of the real Rscript output:\n", paste(real, collapse = "\n"))
  I(real[seq_len(n)])
})
err_real <- reference$error$deseq$lines
err_at <- grep("^Error", err_real)[1]
stopifnot(!is.na(err_at))
rscript <- list(mask = ok_mask, design = "~ line + condition", preamble = preamble,
                seconds = lapply(reference$ok, function(x) x$seconds),
                error = list(mask = bad_mask, design = "~ line + batch + condition", lines = I(err_real[err_at:length(err_real)]),
                             seconds = reference$error$deseq$seconds))
setwd(out_dir)
go_info <- org.Hs.eg_dbInfo()
sw <- readLines(file.path(pipeline_dir, "kitA", "software_versions.yml"))
pipeline_version <- trimws(sub("^.*nf-core/rnaseq:", "", grep("nf-core/rnaseq:", sw, value = TRUE)[1]))
stopifnot(nzchar(pipeline_version), !is.na(pipeline_version))
input <- list(counts = "tools/dataset-sim/pipeline-output/kit{A,B}/salmon.merged.gene_counts.tsv.gz",
              note = paste("Simulated reads (ADR-0009, ADR-0010) quantified by the real pipeline, one run per kit; counts rounded;",
                           "the whole table goes to the Sieve (00_filter.R: >= 10 counts in >= 3 of the 7 analysed samples), and DESeq2",
                           "fits the genes it keeps in each split; n_genes indexes the genes that pass with, per tube, the larger count of its two libraries"),
              pipeline = paste("nf-core/rnaseq", pipeline_version))
write_json(list(generated = format(Sys.time(), "%Y-%m-%d %H:%M %Z"), seed = SEED,
                data = c(input, list(samples = ANALYSED, failed_qc = FAILED,
                                          contrast = CONTRAST, genes_in_table = nrow(cts_all),
                                          sieve = as.list(SIEVE))),
                model_version = MODEL_VERSION,
                model = paste("Every tube was made into a library with Kit A and with Kit B (rnaseq-readsim library biases: GC preference,",
                              "fragment length, complexity; Kit B also a gene-specific capture efficiency); each allocation takes, per tube,",
                              "the counts of its kit's library; the failed tube is left out"),
                versions = list(R = R.version.string, DESeq2 = as.character(packageVersion("DESeq2")),
                                ggplot2 = as.character(packageVersion("ggplot2")),
                                clusterProfiler = as.character(packageVersion("clusterProfiler")),
                                org.Hs.eg.db = as.character(packageVersion("org.Hs.eg.db")),
                                GO_source_date = go_info$value[go_info$name == "GOSOURCEDATE"]),
                scripts = as.list(SCRIPTS), rscript = rscript,
                n_genes = nrow(cts_raw), truth_n_sig = length(truth_sig), summary = table),
           file.path(out_dir, "manifest.json"), auto_unbox = TRUE, digits = NA, pretty = TRUE)
message(sprintf("done in %.1f min", as.numeric(difftime(Sys.time(), t0, units = "mins"))))
