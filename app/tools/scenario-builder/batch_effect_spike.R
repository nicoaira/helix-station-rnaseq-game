#!/usr/bin/env Rscript
# -----------------------------------------------------------------------------
# Research spike: does the "student choices -> technical batch effect" mechanic
# produce visible, teachable signals in REAL RNA-seq data analysed with REAL
# DESeq2?  (Seed of the build-time scenario generator for the game.)
#
# Data: Bioconductor `airway` (Himes et al. 2014, PLoS One 9:e99625):
#   4 human airway smooth-muscle cell lines (donors) x {untrt, dex 1 uM 18 h}.
#
# Batch model (a "library-prep kit B" artefact applied to the samples a team
# prepared with kit B): gene-specific log2 shift
#     delta_g = m * (0.6 * z(log gene length) + 0.8 * N(0,1))
# i.e. a length-dependent component (cf. 3' bias with degraded RNA + poly-A
# selection) plus gene-specific noise; SD(delta) ~= m. All samples are Poisson
# resampled so technical noise is symmetric across batches.
#
# Allocation scenarios (which kit processed which tube):
#   blocked    : each donor's untrt/trt pair done with the same kit
#                (kit A = donors 1-2, kit B = donors 3-4) -> batch aliased
#                with donor, absorbed by ~ cell + dex
#   crossed    : balanced but NOT aliased with donor
#                (kit A = d1u d2u d3t d4t; kit B = d1t d2t d3u d4u)
#                -> fit ~ cell + dex (batch ignored) vs ~ cell + batch + dex
#   confounded : kit A = all untreated, kit B = all treated
#                -> ~ cell + batch + dex is not estimable; ~ cell + dex
#                   silently attributes batch to treatment
#
# Usage: Rscript batch_effect_spike.R <out_dir>
# -----------------------------------------------------------------------------
suppressPackageStartupMessages({
  library(airway); library(DESeq2); library(SummarizedExperiment)
  library(GenomicRanges); library(jsonlite); library(sva)
})

args <- commandArgs(trailingOnly = TRUE)
out_dir <- if (length(args)) args[1] else "."
dir.create(out_dir, showWarnings = FALSE, recursive = TRUE)
SEED <- 20261108L
set.seed(SEED)

data(airway)
se <- airway
se$dex <- relevel(se$dex, ref = "untrt")
cts_raw <- assay(se, "counts")
keep <- rowSums(cts_raw >= 10) >= 4
cts_raw <- cts_raw[keep, ]
storage.mode(cts_raw) <- "integer"
cd0 <- data.frame(row.names = colnames(se),
                  cell = droplevels(se$cell), dex = se$dex)
donor <- as.integer(cd0$cell)               # 1..4 in factor-level order
treated <- cd0$dex == "trt"

gene_len <- sum(width(reduce(rowRanges(se)[keep])))
z_len <- as.numeric(scale(log(gene_len)))
base_noise <- rnorm(nrow(cts_raw))          # fixed per gene across magnitudes

fit <- function(cts, cd, design) {
  dds <- DESeqDataSetFromMatrix(cts, cd, design)
  dds <- DESeq(dds, quiet = TRUE)
  res <- results(dds, contrast = c("dex", "trt", "untrt"), alpha = 0.05)
  list(dds = dds, res = res)
}
sig_ids <- function(res) rownames(res)[which(res$padj < 0.05)]

pca_summary <- function(dds, cd) {
  m <- assay(vst(dds, blind = TRUE))
  top <- head(order(apply(m, 1, var), decreasing = TRUE), 500)
  p <- prcomp(t(m[top, ]))
  ve <- p$sdev^2 / sum(p$sdev^2)
  r2 <- function(pc, f) {
    if (nlevels(droplevels(factor(f))) < 2) return(NA_real_)
    round(summary(lm(pc ~ f))$r.squared, 2)
  }
  list(pc1_pct = round(100 * ve[1], 1), pc2_pct = round(100 * ve[2], 1),
       pc1_r2 = list(dex = r2(p$x[, 1], cd$dex), batch = r2(p$x[, 1], cd$batch),
                     cell = r2(p$x[, 1], cd$cell)),
       pc2_r2 = list(dex = r2(p$x[, 2], cd$dex), batch = r2(p$x[, 2], cd$batch),
                     cell = r2(p$x[, 2], cd$cell)))
}

allocations <- list(
  blocked    = ifelse(donor <= 2, "A", "B"),
  crossed    = ifelse(xor(treated, donor >= 3), "B", "A"),
  confounded = ifelse(treated, "B", "A")
)

simulate <- function(batch, m) {
  delta <- m * (0.6 * z_len + 0.8 * base_noise)
  out <- cts_raw
  for (j in seq_len(ncol(out))) {
    shift <- if (batch[j] == "B") delta else 0
    out[, j] <- rpois(nrow(out), cts_raw[, j] * 2^shift)
  }
  out
}

# ---- Ground truth: original data, correct design ---------------------------
cat("Fitting ground truth (~ cell + dex on original counts)...\n")
truth_fit <- fit(cts_raw, cd0, ~ cell + dex)
truth <- sig_ids(truth_fit$res)
null_ids <- rownames(truth_fit$res)[which(truth_fit$res$padj > 0.5 |
                                          is.na(truth_fit$res$padj))]
cat(sprintf("Truth: %d DE genes (padj<0.05); %d confidently-null genes\n",
            length(truth), length(null_ids)))

score <- function(res) {
  s <- sig_ids(res)
  list(n_sig = length(s),
       recall_pct = round(100 * length(intersect(s, truth)) / length(truth), 1),
       false_pos_from_null = length(intersect(s, null_ids)))
}

results_list <- list()
magnitudes <- c(0.25, 0.5, 0.75, 1.0)
for (m in magnitudes) {
  for (sc in names(allocations)) {
    set.seed(SEED + round(100 * m))
    cd <- cd0; cd$batch <- factor(allocations[[sc]])
    cts <- simulate(allocations[[sc]], m)
    designs <- switch(sc,
      blocked    = list(naive = ~ cell + dex),
      crossed    = list(naive = ~ cell + dex, adjusted = ~ cell + batch + dex),
      confounded = list(naive = ~ cell + dex, adjusted = ~ cell + batch + dex))
    for (dn in names(designs)) {
      key <- sprintf("m%.2f_%s_%s", m, sc, dn)
      cat("Fitting", key, "...\n")
      r <- tryCatch({
        f <- fit(cts, cd, designs[[dn]])
        c(list(status = "ok", design = deparse(designs[[dn]])),
          score(f$res), list(pca = pca_summary(f$dds, cd)))
      }, error = function(e) list(status = "error",
                                  design = deparse(designs[[dn]]),
                                  message = conditionMessage(e)))
      results_list[[key]] <- c(list(magnitude = m, scenario = sc, fit = dn), r)
    }
    if (sc == "crossed" && m == 0.75) {
      cat("Fitting ComBat-seq corrected crossed scenario...\n")
      adj <- ComBat_seq(cts, batch = cd$batch, group = cd$dex,
                        covar_mod = model.matrix(~ cell, cd))
      f <- fit(adj, cd, ~ cell + dex)
      results_list[["m0.75_crossed_combatseq"]] <- c(
        list(magnitude = m, scenario = sc, fit = "combat_seq", status = "ok",
             design = "ComBat_seq(batch, group = dex, covar = cell) then ~ cell + dex"),
        score(f$res), list(pca = pca_summary(f$dds, cd)))
    }
  }
}

# Known dexamethasone-responsive genes (positive controls for the game)
controls <- c(DUSP1 = "ENSG00000120129", KLF15 = "ENSG00000163884",
              PER1 = "ENSG00000179094", TSC22D3 = "ENSG00000157514",
              FKBP5 = "ENSG00000096060", ZBTB16 = "ENSG00000109906",
              CRISPLD2 = "ENSG00000103196")
ctrl_tab <- as.data.frame(truth_fit$res[intersect(controls, rownames(truth_fit$res)),
                                        c("baseMean", "log2FoldChange", "padj")])
ctrl_tab$symbol <- names(controls)[match(rownames(ctrl_tab), controls)]

out <- list(
  generated = format(Sys.time(), "%Y-%m-%d %H:%M %Z"),
  seed = SEED,
  versions = list(R = R.version.string,
                  DESeq2 = as.character(packageVersion("DESeq2")),
                  airway = as.character(packageVersion("airway")),
                  sva = as.character(packageVersion("sva"))),
  n_genes_tested = nrow(cts_raw),
  truth = list(n_sig = length(truth), n_null = length(null_ids),
               pca = pca_summary(truth_fit$dds, transform(cd0, batch = factor("A")))),
  positive_controls = ctrl_tab,
  scenarios = results_list)
write_json(out, file.path(out_dir, "batch_effect_spike.json"),
           auto_unbox = TRUE, pretty = TRUE, digits = NA)

# ---- Console summary --------------------------------------------------------
cat("\n=== SUMMARY (padj < 0.05) ===\n")
cat(sprintf("%-34s %-7s %6s %8s %9s %7s %s\n", "scenario", "status", "n_sig",
            "recall%", "FP(null)", "PC1%", "PC1 driver (R2 dex/batch/cell)"))
for (k in names(results_list)) {
  r <- results_list[[k]]
  if (r$status == "ok") {
    cat(sprintf("%-34s %-7s %6d %8.1f %9d %7.1f %.2f/%.2f/%.2f\n", k, r$status,
                r$n_sig, r$recall_pct, r$false_pos_from_null, r$pca$pc1_pct,
                r$pca$pc1_r2$dex, r$pca$pc1_r2$batch, r$pca$pc1_r2$cell))
  } else {
    cat(sprintf("%-34s %-7s %s\n", k, r$status, gsub("\n", " ", r$message)))
  }
}
cat("\nPositive controls (truth fit):\n"); print(ctrl_tab)
