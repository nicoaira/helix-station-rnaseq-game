#!/usr/bin/env Rscript
# -----------------------------------------------------------------------------
# Scenario packs for the game (ADR-0003; skill `scenario-builder`).
# For every 4:4 allocation of the 8 airway tubes to Kit A / Kit B (70 masks),
# simulate the documented Kit-B artefact on REAL airway counts and run REAL
# DESeq2 with four design formulas. Output (JSON, gitignored, regenerate):
#   <out>/genes.json          gene index (Ensembl id, symbol, baseMean)
#   <out>/truth.json          original counts, ~ cell + dex (ground truth)
#   <out>/alloc_<mask>.json   per allocation: PCA, per-design summaries,
#                             positive controls, volcano points, counts head
#   <out>/manifest.json       versions, seed, model, summary table
# Each fit is made by running the students' own scripts (packages/content/data/de/*.R,
# blanks filled in) and recording what R prints, so the game can replay it (ADR-0007 §7).
# Tube i = airway column i (SRR1039508, 09, 12, 13, 16, 17, 20, 21);
# mask bit (i-1) set = tube i prepared with Kit B (same as app shared code).
# Usage: Rscript build_scenarios.R <out_dir> [m=0.75] [workers=8]
# -----------------------------------------------------------------------------
suppressPackageStartupMessages({
  library(airway); library(DESeq2); library(SummarizedExperiment)
  library(GenomicRanges); library(jsonlite); library(parallel)
  library(AnnotationDbi); library(org.Hs.eg.db)
  library(ggplot2); library(clusterProfiler)
})
args <- commandArgs(trailingOnly = TRUE)
out_dir <- if (length(args) >= 1) args[1] else "scenarios"
m <- if (length(args) >= 2) as.numeric(args[2]) else 0.75
workers <- if (length(args) >= 3) as.integer(args[3]) else 8L
dir.create(out_dir, showWarnings = FALSE, recursive = TRUE)
out_dir <- normalizePath(out_dir)
this_file <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
script_dir <- normalizePath(file.path(dirname(this_file), "..", "..", "packages", "content", "data", "de"))
SCRIPTS <- c(deseq = "01_deseq2.R", volcano = "02_volcano.R", enrich = "03_enrichment.R")
stopifnot(all(file.exists(file.path(script_dir, SCRIPTS))))
SEED <- 20261108L
MODEL_VERSION <- "kitB-v1"

data(airway)
se <- airway
stopifnot(identical(colnames(se), c("SRR1039508", "SRR1039509", "SRR1039512", "SRR1039513",
                                    "SRR1039516", "SRR1039517", "SRR1039520", "SRR1039521")))
se$dex <- relevel(se$dex, ref = "untrt")
cts_raw <- assay(se, "counts")
keep <- rowSums(cts_raw >= 10) >= 4
cts_raw <- cts_raw[keep, ]
storage.mode(cts_raw) <- "integer"
# sample names as in the game's samplesheet (packages/shared/src/samples.ts)
GAME_NAMES <- c("N61311_untrt", "N61311_dex", "N052611_untrt", "N052611_dex",
                "N080611_untrt", "N080611_dex", "N061011_untrt", "N061011_dex")
stopifnot(identical(as.character(se$cell), sub("_.*", "", GAME_NAMES)),
          identical(as.character(se$dex), ifelse(grepl("_dex$", GAME_NAMES), "trt", "untrt")))
cd0 <- data.frame(row.names = colnames(se), cell = droplevels(se$cell), dex = se$dex)
treated <- cd0$dex == "trt"

gene_len <- sum(width(reduce(rowRanges(se)[keep])))
z_len <- as.numeric(scale(log(gene_len)))
set.seed(SEED)
base_noise <- rnorm(nrow(cts_raw))
delta <- m * (0.6 * z_len + 0.8 * base_noise)   # Kit-B log2 shift per gene

ids <- rownames(cts_raw)
symbols <- suppressMessages(mapIds(org.Hs.eg.db, keys = ids, keytype = "ENSEMBL", column = "SYMBOL", multiVals = "first"))
symbols[is.na(symbols)] <- ids[is.na(symbols)]

controls <- c(DUSP1 = "ENSG00000120129", KLF15 = "ENSG00000163884", PER1 = "ENSG00000179094",
              TSC22D3 = "ENSG00000157514", FKBP5 = "ENSG00000096060", ZBTB16 = "ENSG00000109906",
              CRISPLD2 = "ENSG00000103196")
ctrl_idx <- match(controls, ids)

fit <- function(cts, cd, design) {
  dds <- DESeqDataSetFromMatrix(cts, cd, design)
  dds <- DESeq(dds, quiet = TRUE)
  list(dds = dds, res = results(dds, contrast = c("dex", "trt", "untrt"), alpha = 0.05))
}

pca_of <- function(dds) {
  mtx <- assay(vst(dds, blind = TRUE))
  top <- head(order(apply(mtx, 1, var), decreasing = TRUE), 500)
  p <- prcomp(t(mtx[top, ]))
  ve <- p$sdev^2 / sum(p$sdev^2)
  list(pc1 = round(unname(p$x[, 1]), 2), pc2 = round(unname(p$x[, 2]), 2),
       pct = round(100 * ve[1:2], 1))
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
  colnames(cts) <- GAME_NAMES
  write.table(data.frame(gene_id = rownames(cts), cts, check.names = FALSE), "de/gene_counts.tsv",
              sep = "\t", quote = FALSE, row.names = FALSE)
  write.csv(data.frame(sample = GAME_NAMES, cell = cd$cell, dex = cd$dex, batch = cd$batch),
            "de/samples.csv", row.names = FALSE, quote = FALSE)
}
DESIGN_TEXT <- c(dex = "~ dex", cell_dex = "~ cell + dex", batch_dex = "~ batch + dex", cell_batch_dex = "~ cell + batch + dex")
# One design, start to finish: DESeq2, volcano table, GO enrichment (up and down).
student_run <- function(dn) {
  env <- new.env()
  r1 <- run_script("deseq", c(DESIGN_TEXT[[dn]], "trt", "untrt"), env)
  if (!is.null(r1$error)) return(list(error = r1$error))
  stopifnot(length(r1$warnings) == 0)
  out <- list(dds = env$dds, res = env$res, deseq = list(lines = I(r1$lines), seconds = r1$seconds),
              csv_head = I(readLines("de/deseq2_results.csv", n = 7)), csv_bytes = file.size("de/deseq2_results.csv"))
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

# ---- truth -------------------------------------------------------------------
message("truth fit ...")
truth <- fit(cts_raw, cd0, ~ cell + dex)
tr <- truth$res
truth_sig <- which(tr$padj < 0.05)
null_set <- which(tr$padj > 0.5 | is.na(tr$padj))
write_json(list(ids = ids, symbols = unname(symbols), baseMean = round(tr$baseMean, 1)),
           file.path(out_dir, "genes.json"), auto_unbox = TRUE, digits = NA)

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

write_json(list(design = "~ cell + dex", summary = summarise(tr), pca = pca_of(truth$dds),
                volcano = volcano(tr)),
           file.path(out_dir, "truth.json"), auto_unbox = TRUE, digits = NA)

# ---- all 70 allocations ---------------------------------------------------------
masks <- Filter(function(x) sum(as.integer(intToBits(x))[1:8]) == 4, 0:255)
if (nzchar(Sys.getenv("TTT_SMOKE"))) masks <- c(15L, 105L)   # quick check of the builder itself: two allocations
designs <- list(dex = ~ dex, cell_dex = ~ cell + dex, batch_dex = ~ batch + dex,
                cell_batch_dex = ~ cell + batch + dex)

one <- function(mask) {
  batch <- ifelse(bitwAnd(mask, bitwShiftL(1L, 0:7)) > 0, "B", "A")
  set.seed(SEED + mask)
  cts <- cts_raw
  for (j in seq_len(ncol(cts))) {
    shift <- if (batch[j] == "B") delta else 0
    cts[, j] <- rpois(nrow(cts), cts_raw[, j] * 2^shift)
  }
  cd <- cd0; cd$batch <- factor(batch)
  out <- list(mask = mask, batch = batch, designs = list())
  wd <- file.path(tempdir(), sprintf("alloc_%d", mask)); dir.create(wd, showWarnings = FALSE); setwd(wd)
  write_inputs(cts, cd)
  pca_done <- FALSE
  for (dn in names(designs)) {
    f <- student_run(dn)
    r <- if (!is.null(f$error)) {
      list(status = "error", formula = deparse(designs[[dn]]), message = conditionMessage(f$error))
    } else {
      if (!pca_done) { out$pca <- pca_of(f$dds); pca_done <- TRUE }
      list(status = "ok", formula = deparse(designs[[dn]]), summary = summarise(f$res), volcano = volcano(f$res),
           console = list(deseq = f$deseq, csv_head = f$csv_head, csv_bytes = f$csv_bytes, volcano = f$volcano_run, enrich = f$enrich))
    }
    out$designs[[dn]] <- r
  }
  hd <- head(order(-rowMeans(cts_raw)), 12)
  out$counts_head <- list(ids = ids[hd], symbols = unname(symbols[hd]), counts = unname(lapply(hd, function(g) unname(cts[g, ]))))
  write_json(out, file.path(out_dir, sprintf("alloc_%d.json", mask)), auto_unbox = TRUE, digits = NA)
  data.frame(mask = mask, dex = out$designs$dex$summary$n_sig %||% NA,
             cell_dex = out$designs$cell_dex$summary$n_sig %||% NA,
             batch_dex = out$designs$batch_dex$summary$n_sig %||% NA,
             cell_batch_dex = out$designs$cell_batch_dex$summary$n_sig %||% NA)
}
`%||%` <- function(a, b) if (is.null(a)) b else a

# warm clusterProfiler's GO cache once, so the workers inherit it
invisible(enrichGO(gene = ids[truth_sig][1:200], universe = ids, OrgDb = org.Hs.eg.db, keyType = "ENSEMBL", ont = "BP"))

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
  batch <- ifelse(bitwAnd(mask, bitwShiftL(1L, 0:7)) > 0, "B", "A")
  set.seed(SEED + mask)
  cts <- cts_raw
  for (j in seq_len(ncol(cts))) cts[, j] <- rpois(nrow(cts), cts_raw[, j] * 2^(if (batch[j] == "B") delta else 0))
  cd <- cd0; cd$batch <- factor(batch)
  wd <- file.path(tempdir(), sprintf("real_%d_%s", mask, dn)); dir.create(wd, showWarnings = FALSE); setwd(wd)
  write_inputs(cts, cd)
  fills <- list(deseq = c(DESIGN_TEXT[[dn]], "trt", "untrt"), volcano = c("0.05", "1", "log2FoldChange", "padj"), enrich = c("up", "tested", "BH"))
  lapply(setNames(which, which), function(nm) {
    writeLines(fill_script(nm, fills[[nm]]), SCRIPTS[[nm]])
    t1 <- Sys.time()
    lines <- suppressWarnings(system2("Rscript", SCRIPTS[[nm]], stdout = TRUE, stderr = TRUE))
    list(lines = as.character(lines), seconds = round(as.numeric(difftime(Sys.time(), t1, units = "secs")), 1))
  })
}
ok_mask <- table$mask[!is.na(table$cell_batch_dex)][1]
bad_mask <- table$mask[is.na(table$cell_batch_dex)][1]
reference <- list(ok_mask = ok_mask, bad_mask = bad_mask,
                  ok = real_rscript(ok_mask, "cell_dex", c("deseq", "volcano", "enrich")),
                  error = real_rscript(bad_mask, "cell_batch_dex", "deseq"))
# What Rscript prints before the script's own output (package start-up messages) = the reference
# run minus the lines recorded in-process for the same allocation and design. Gate: the recorded
# lines must be exactly the end of what the real Rscript printed.
ref_pack <- jsonlite::read_json(file.path(out_dir, sprintf("alloc_%d.json", ok_mask)), simplifyVector = FALSE)$designs$cell_dex$console
recorded <- list(deseq = unlist(ref_pack$deseq$lines), volcano = unlist(ref_pack$volcano$lines), enrich = unlist(ref_pack$enrich$up$lines))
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
rscript <- list(mask = ok_mask, design = "~ cell + dex", preamble = preamble,
                seconds = lapply(reference$ok, function(x) x$seconds),
                error = list(mask = bad_mask, design = "~ cell + batch + dex", lines = I(err_real[err_at:length(err_real)]),
                             seconds = reference$error$deseq$seconds))
setwd(out_dir)
go_info <- org.Hs.eg_dbInfo()
write_json(list(generated = format(Sys.time(), "%Y-%m-%d %H:%M %Z"), seed = SEED, m = m,
                model_version = MODEL_VERSION,
                model = "Kit B samples: log2 shift delta_g = m*(0.6*z(log gene length)+0.8*N(0,1)); all samples Poisson-resampled",
                versions = list(R = R.version.string, DESeq2 = as.character(packageVersion("DESeq2")),
                                airway = as.character(packageVersion("airway")),
                                ggplot2 = as.character(packageVersion("ggplot2")),
                                clusterProfiler = as.character(packageVersion("clusterProfiler")),
                                org.Hs.eg.db = as.character(packageVersion("org.Hs.eg.db")),
                                GO_source_date = go_info$value[go_info$name == "GOSOURCEDATE"]),
                scripts = as.list(SCRIPTS), rscript = rscript,
                n_genes = nrow(cts_raw), truth_n_sig = length(truth_sig), summary = table),
           file.path(out_dir, "manifest.json"), auto_unbox = TRUE, digits = NA, pretty = TRUE)
message(sprintf("done in %.1f min", as.numeric(difftime(Sys.time(), t0, units = "mins"))))
