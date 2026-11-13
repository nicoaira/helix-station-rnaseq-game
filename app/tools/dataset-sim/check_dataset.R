# Check a simulated dataset before (or after) making reads: what would the game show?
# From genes_truth.tsv (simulate_dataset.py) it draws gene counts at the libraries' depth (Poisson), adds the
# scenario builder's Kit-B artefact for a few tube splits, and reports, as the game would compute them:
#   PCA (vst, 500 most variable genes): % of variance and how well line / condition / kit explain PC1, PC2;
#   significant genes (padj < 0.05) for the four design formulas;
#   how many of the simulated changes are found, and how many genes are called without a change;
#   GO enrichment of the up and down lists with the rules of the students' script (03_enrichment.R);
#   volcano and PCA plots (PNG) in <dir>/check/.
# With --counts FILE it uses a real count table instead (e.g. salmon.merged.gene_counts.tsv of a pilot run).
#   Rscript check_dataset.R <dir> [--depth-scale 1] [--m 0.75] [--counts salmon.merged.gene_counts.tsv]
suppressPackageStartupMessages({
  library(DESeq2); library(parallel); library(clusterProfiler); library(org.Hs.eg.db); library(ggplot2)
})
a <- commandArgs(TRUE)
dir <- a[1]
opt <- function(name, default) { i <- match(name, a); if (is.na(i)) default else a[i + 1] }
depth_scale <- as.numeric(opt("--depth-scale", "1")); m <- as.numeric(opt("--m", "0.75")); counts_file <- opt("--counts", NA)
this <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1])
here <- dirname(normalizePath(this))
out <- file.path(dir, "check"); dir.create(out, showWarnings = FALSE)

S <- c("HM27_sensitive", "HM27_resistant", "HM41_sensitive", "HM41_resistant",
       "HM58_sensitive", "HM58_resistant", "HM73_sensitive", "HM73_resistant")
truth <- read.delim(file.path(dir, "genes_truth.tsv"), check.names = FALSE)
design <- jsonlite::read_json(file.path(dir, "design.json"))
depth <- setNames(vapply(design$samples, function(x) x$read_pairs, 0), vapply(design$samples, function(x) x$sample, ""))[S]
len <- read.delim(gzfile(file.path(here, "..", "scenario-builder", "gene_lengths.tsv.gz")), comment.char = "#")
set.seed(1)
if (is.na(counts_file)) {
  L <- len$length[match(truth$gene_id, len$gene_id)]
  ok <- !is.na(L); truth <- truth[ok, ]; L <- L[ok]
  w <- as.matrix(truth[, S]) * L                       # expected fragments are proportional to abundance x length
  mu <- t(t(w) / colSums(w) * depth * depth_scale * 0.97)  # about 3% of read pairs are not counted (mapping)
  cts_all <- matrix(rpois(length(mu), mu), nrow(mu), dimnames = list(truth$gene_id, S))
} else {
  tab <- read.delim(counts_file, check.names = FALSE)
  cts_all <- round(as.matrix(tab[, S])); rownames(cts_all) <- tab$gene_id
}
keep <- rowSums(cts_all >= 10) >= 4                    # the scenario builder's filter
cts_raw <- cts_all[keep, ]; storage.mode(cts_raw) <- "integer"
ids <- rownames(cts_raw); bare <- sub("\\.[0-9]+$", "", ids)
kind <- truth$kind[match(ids, truth$gene_id)]; kind[is.na(kind)] <- "none"
imposed <- truth$imposed_log2fc[match(ids, truth$gene_id)]
sym <- truth$gene_name[match(ids, truth$gene_id)]
gl <- len$length[match(ids, len$gene_id)]
set.seed(20261108)                                      # the builder's Kit-B model (SEED, MODEL kitB-v1)
delta <- m * (0.6 * as.numeric(scale(log(gl))) + 0.8 * rnorm(nrow(cts_raw)))
cd0 <- data.frame(row.names = S, line = factor(sub("_.*", "", S)), condition = factor(sub(".*_", "", S), levels = c("sensitive", "resistant")))
cat(sprintf("%d genes counted, %d pass the filter; counts per sample (M): %s\n", nrow(cts_all), nrow(cts_raw),
            paste(round(colSums(cts_all) / 1e6, 1), collapse = " ")))

r2 <- function(x, f) if (length(unique(f)) < 2) NA else round(summary(lm(x ~ factor(f)))$r.squared, 2)
designs <- list(condition = ~ condition, line_condition = ~ line + condition, batch_condition = ~ batch + condition,
                line_batch_condition = ~ line + batch + condition)
fit_n <- function(cts, cd, f) tryCatch({
  dds <- DESeq(DESeqDataSetFromMatrix(cts, cd, f), quiet = TRUE)
  res <- results(dds, contrast = c("condition", "resistant", "sensitive"), alpha = 0.05)
  list(n = sum(res$padj < 0.05, na.rm = TRUE), res = res)
}, error = function(e) list(n = NA, res = NULL))
one_split <- function(mask) {
  batch <- ifelse(bitwAnd(mask, bitwShiftL(1L, 0:7)) > 0, "B", "A")
  cts <- cts_raw
  if (mask > 0) {
    set.seed(20261108 + mask)
    for (j in seq_len(ncol(cts))) cts[, j] <- rpois(nrow(cts), cts_raw[, j] * 2^(if (batch[j] == "B") delta else 0))
  }
  cd <- cd0; cd$batch <- factor(batch)
  v <- assay(vst(DESeqDataSetFromMatrix(cts, cd, ~ 1), blind = TRUE))
  top <- head(order(apply(v, 1, var), decreasing = TRUE), 500)
  p <- prcomp(t(v[top, ])); pct <- round(100 * p$sdev[1:2]^2 / sum(p$sdev^2), 1)
  fits <- if (mask == 0) designs[1:2] else designs
  n <- lapply(fits, function(f) fit_n(cts, cd, f))
  list(mask = mask, pct = pct, pc = p$x[, 1:2], batch = batch,
       r2 = sapply(list(line = cd$line, condition = cd$condition, kit = batch), function(f) c(PC1 = r2(p$x[, 1], f), PC2 = r2(p$x[, 2], f))),
       n = sapply(n, `[[`, "n"), res = lapply(n, `[[`, "res"))
}
splits <- c(none = 0L, blocked = 240L, crossed = 105L, confounded = 170L)
R <- mclapply(splits, one_split, mc.cores = 4); names(R) <- names(splits)

cat("\nPCA (500 most variable genes) and significant genes per design (padj < 0.05)\n")
for (k in names(R)) {
  x <- R[[k]]
  cat(sprintf("  %-10s PC1 %4.1f%% (line %.2f, cond %.2f, kit %s)  PC2 %4.1f%% (line %.2f, cond %.2f, kit %s)\n", k,
              x$pct[1], x$r2["PC1", "line"], x$r2["PC1", "condition"], format(x$r2["PC1", "kit"]),
              x$pct[2], x$r2["PC2", "line"], x$r2["PC2", "condition"], format(x$r2["PC2", "kit"])))
  cat("             ", paste(sprintf("%s %s", names(x$n), ifelse(is.na(x$n), "cannot be fitted", x$n)), collapse = " | "), "\n")
}

res <- R$none$res$line_condition
sig <- !is.na(res$padj) & res$padj < 0.05
cat("\nReference fit ~ line + condition (no kit effect):\n")
cat(sprintf("  significant %d (up %d, down %d); with |log2FC| > 1: up %d, down %d\n", sum(sig),
            sum(sig & res$log2FoldChange > 0), sum(sig & res$log2FoldChange < 0),
            sum(sig & res$log2FoldChange > 1), sum(sig & res$log2FoldChange < -1)))
for (k in c("signature", "big", "small")) {
  i <- kind == k
  cat(sprintf("  %-9s %5d genes, found %5d (%3.0f%%)", k, sum(i), sum(sig[i]), 100 * mean(sig[i])))
  if (k != "signature") cat(sprintf("; of those with |imposed| > 1: found %d of %d", sum(sig[i & abs(imposed) > 1]), sum(i & abs(imposed) > 1)))
  cat("\n")
}
cat(sprintf("  called without a simulated change: %d of %d significant (%.1f%%)\n", sum(sig & kind %in% c("none", "protected")), sum(sig),
            100 * sum(sig & kind %in% c("none", "protected")) / max(1, sum(sig))))
cat(sprintf("  naive ~ condition finds %d (%.0f%% of the paired design)\n", R$none$n["condition"], 100 * R$none$n["condition"] / sum(sig)))
find <- c("EGFR", "EREG", "HBEGF", "AXL", "SOX10", "MITF", "PMEL")
cat("  genes to find:", paste(sprintf("%s %+.2f (%.0e)", find, res$log2FoldChange[match(find, sym)], res$padj[match(find, sym)]), collapse = "; "), "\n")

enrich <- function(res, dir) {
  ok <- !is.na(res$padj); tested <- bare[ok]
  g <- bare[ok & res$padj < 0.05 & (if (dir == "up") res$log2FoldChange > 1 else res$log2FoldChange < -1)]
  e <- as.data.frame(enrichGO(g, universe = tested, OrgDb = org.Hs.eg.db, keyType = "ENSEMBL", ont = "BP", pAdjustMethod = "BH",
                              pvalueCutoff = 0.05, qvalueCutoff = 0.05, minGSSize = 10, maxGSSize = 500))
  ratio <- function(x) vapply(strsplit(x, "/"), function(v) as.numeric(v[1]) / as.numeric(v[2]), numeric(1))
  e$fold <- round(ratio(e$GeneRatio) / ratio(e$BgRatio), 1)
  t10 <- e[e$Count >= 10, ]; t10 <- t10[order(-t10$fold), ]
  cat(sprintf("  %-4s %d genes; %d terms at adj. p < 0.05, %d with >= 10 genes. Top by fold: %s\n", dir, length(g), nrow(e), nrow(t10),
              paste(sprintf("%s (x%.0f, %d)", substr(t10$Description, 1, 40), t10$fold, t10$Count)[seq_len(min(5, nrow(t10)))], collapse = "; ")))
}
cat("\nEnrichment with the students' rules (padj < 0.05, |log2FC| > 1, universe = tested genes):\n")
cat(" reference fit:\n"); enrich(res, "up"); enrich(res, "down")
cat(" blocked split, ~ line + condition:\n"); enrich(R$blocked$res$line_condition, "up"); enrich(R$blocked$res$line_condition, "down")
cat(" blocked split, ~ condition:\n"); enrich(R$blocked$res$condition, "up"); enrich(R$blocked$res$condition, "down")

vol <- function(res, file, title) {
  d <- data.frame(lfc = res$log2FoldChange, p = -log10(res$pvalue), padj = res$padj, kind = kind, sym = sym)
  d <- d[!is.na(d$p), ]; d$p <- pmin(d$p, 300)
  d$class <- ifelse(!is.na(d$padj) & d$padj < 0.05 & abs(d$lfc) > 1, "padj < 0.05 and |log2FC| > 1", "other")
  g <- ggplot(d, aes(lfc, p, colour = class)) + geom_point(size = 0.6, alpha = 0.6) +
    geom_text(data = d[d$sym %in% find, ], aes(label = sym), colour = "black", size = 3, vjust = -0.6) +
    scale_colour_manual(values = c("grey60", "firebrick")) + labs(title = title, x = "log2 fold change", y = "-log10 p") + theme_minimal()
  ggsave(file, g, width = 7, height = 5, dpi = 110)
}
vol(res, file.path(out, "volcano_reference.png"), "Reference fit ~ line + condition")
vol(R$blocked$res$line_condition, file.path(out, "volcano_blocked_line_condition.png"), "Blocked split, ~ line + condition")
pcs <- do.call(rbind, lapply(names(R), function(k) data.frame(split = k, PC1 = R[[k]]$pc[, 1], PC2 = R[[k]]$pc[, 2],
                                                               line = cd0$line, condition = cd0$condition, kit = R[[k]]$batch)))
g <- ggplot(pcs, aes(PC1, PC2, colour = line, shape = condition)) + geom_point(size = 3) + geom_text(aes(label = kit), colour = "black", size = 2.5, vjust = -1.2) +
  facet_wrap(~ split, scales = "free") + theme_minimal()
ggsave(file.path(out, "pca.png"), g, width = 9, height = 7, dpi = 100)
cat("\nplots:", out, "\n")
