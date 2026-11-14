# Check of a simulated dataset from real quantification of its libraries (ADR-0010): does the kit act as a
# batch effect, does the failed tube stand out, and does the analysis find the signature?
#
#   Rscript check_pilot.R DIR COUNTS [--plots]
#     DIR     folder with design.json and genes_truth.tsv (simulate_dataset.py)
#     COUNTS  gene count table, one column per library named <sample>.kit<A|B>
#             (pilot_quant.sh, or the pipelines' salmon.merged.gene_counts.tsv joined)
#
# Every tube split the game can use keeps tube 1 in Kit A and puts 4 tubes in each kit; the failed tube is
# left out of the analysis. Reference: every tube with Kit A (no batch).
suppressPackageStartupMessages({
  library(DESeq2)
  library(jsonlite)
  library(parallel)
})
args <- commandArgs(trailingOnly = TRUE)
dir <- args[1]
design <- fromJSON(file.path(dir, "design.json"))
tab <- read.delim(gzfile(args[2]), check.names = FALSE)
truth <- read.delim(file.path(dir, "genes_truth.tsv"), check.names = FALSE)
samples <- design$samples
failed <- samples$sample[samples$failed_qc]
cts_all <- round(as.matrix(tab[, -1]))
rownames(cts_all) <- sub("\\.[0-9]+$", "", tab$gene_id)
truth$id <- sub("\\.[0-9]+$", "", truth$gene_id)

lib_of <- function(mask) {  # tube -> library column for this split
  sapply(samples$tube, function(t) sprintf("%s.kit%s", samples$sample[t], if (bitwAnd(mask, bitwShiftL(1L, t - 1L))) "B" else "A"))
}
kit_of <- function(mask) ifelse(bitwAnd(mask, bitwShiftL(1L, samples$tube - 1L)) > 0, "B", "A")
masks <- Filter(function(m) sum(as.integer(intToBits(m))[1:8]) == 4 && bitwAnd(m, 1L) == 0, 0:255)

classify <- function(mask) {
  kit <- kit_of(mask)
  res_b <- sum(kit == "B" & samples$condition == "resistant"); sen_b <- sum(kit == "B" & samples$condition == "sensitive")
  if ((res_b == 4 && sen_b == 0) || (res_b == 0 && sen_b == 4)) return("confounded")
  if (all(tapply(kit, samples$line, function(k) length(unique(k)) == 1))) return("blocked")
  if (res_b == 2 && sen_b == 2) return("crossed")
  "partial"
}

prepare <- function(mask, drop_failed = TRUE) {
  keep_s <- if (drop_failed) samples$sample != failed else rep(TRUE, nrow(samples))
  cols <- lib_of(mask)[keep_s]
  cts <- cts_all[, cols, drop = FALSE]
  colnames(cts) <- samples$sample[keep_s]
  cd <- data.frame(row.names = samples$sample[keep_s], line = factor(samples$line[keep_s]),
                   condition = factor(samples$condition[keep_s], levels = c("sensitive", "resistant")),
                   batch = factor(kit_of(mask)[keep_s], levels = c("A", "B")))
  cts <- cts[rowSums(cts >= 10) >= 3, ]
  list(cts = cts, cd = cd)
}

pca_r2 <- function(cts, cd, pcs = 2) {
  vsd <- vst(DESeqDataSetFromMatrix(cts, cd, ~ 1), blind = TRUE)
  m <- assay(vsd); top <- order(apply(m, 1, var), decreasing = TRUE)[1:500]
  p <- prcomp(t(m[top, ])); ve <- p$sdev^2 / sum(p$sdev^2)
  r2 <- function(pc, f) if (length(unique(f)) < 2) NA else summary(lm(pc ~ f))$r.squared
  lapply(seq_len(pcs), function(i) c(var = ve[i], line = r2(p$x[, i], cd$line), cond = r2(p$x[, i], cd$condition), kit = r2(p$x[, i], cd$batch)))
}

fit <- function(cts, cd, formula) {
  out <- tryCatch({
    dds <- DESeq(DESeqDataSetFromMatrix(cts, cd, formula), quiet = TRUE)
    res <- results(dds, contrast = c("condition", "resistant", "sensitive"), alpha = 0.05)
    res
  }, error = function(e) NULL)
  out
}
n_sig <- function(res) if (is.null(res)) NA else sum(res$padj < 0.05, na.rm = TRUE)

cat("libraries:", ncol(cts_all), "| genes:", nrow(cts_all), "| failed tube:", failed, "\n\n")

# ---- library-level numbers
lib_sizes <- colSums(cts_all)
cat("counted fragments per library (M):\n"); print(round(lib_sizes / 1e6, 2))

# ---- the failed tube: an outlier among all eight Kit A libraries
all_a <- prepare(0L, drop_failed = FALSE)
r <- pca_r2(all_a$cts, all_a$cd)
vsd <- vst(DESeqDataSetFromMatrix(all_a$cts, all_a$cd, ~ 1), blind = TRUE)
d <- as.matrix(dist(t(assay(vsd))))
cat("\nmean distance to the other tubes (all Kit A, vst):\n"); print(round(sort(rowMeans(d), decreasing = TRUE), 1))
genes_detected <- colSums(cts_all >= 10)
cat("\ngenes with >= 10 counts per library:\n"); print(genes_detected)

# ---- reference: every tube with Kit A, failed tube left out
ref <- prepare(0L)
res_ref <- fit(ref$cts, ref$cd, ~ line + condition)
sig_ref <- rownames(res_ref)[which(res_ref$padj < 0.05)]
tr <- truth[match(rownames(res_ref), truth$id), ]
cat(sprintf("\nreference (all Kit A, %d samples, %d genes): ~ line + condition finds %d (up %d, down %d); |lfc|>1: %d\n",
            ncol(ref$cts), nrow(ref$cts), length(sig_ref), sum(res_ref$log2FoldChange[res_ref$padj < 0.05] > 0, na.rm = TRUE),
            sum(res_ref$log2FoldChange[res_ref$padj < 0.05] < 0, na.rm = TRUE), sum(res_ref$padj < 0.05 & abs(res_ref$log2FoldChange) > 1, na.rm = TRUE)))
sig_kind <- table(factor(tr$kind[which(res_ref$padj < 0.05)], levels = c("signature", "big", "small", "protected", "none")))
cat("  significant genes by simulated kind:\n"); print(sig_kind)
cat(sprintf("  signature found: %d of %d\n", sum(tr$kind == "signature" & res_ref$padj < 0.05, na.rm = TRUE), sum(truth$kind == "signature")))
find <- c(EGFR = "ENSG00000146648", EREG = "ENSG00000124882", HBEGF = "ENSG00000113070", AXL = "ENSG00000167601",
          SOX10 = "ENSG00000100146", MITF = "ENSG00000187098", PMEL = "ENSG00000185664")
for (g in names(find)) {
  i <- match(find[[g]], rownames(res_ref))
  cat(sprintf("  %-6s log2FC %6.2f padj %.2g\n", g, res_ref$log2FoldChange[i], res_ref$padj[i]))
}
res_naive <- fit(ref$cts, ref$cd, ~ condition)
cat(sprintf("  ~ condition finds %d\n", n_sig(res_naive)))
r <- pca_r2(ref$cts, ref$cd)
cat(sprintf("  PCA: PC1 %.1f%% (line %.2f, cond %.2f)  PC2 %.1f%% (line %.2f, cond %.2f)\n",
            100 * r[[1]]["var"], r[[1]]["line"], r[[1]]["cond"], 100 * r[[2]]["var"], r[[2]]["line"], r[[2]]["cond"]))

# ---- the kit as a batch: every split
cat("\nkit splits (tube 1 in Kit A, 4 tubes per kit, failed tube left out):\n")
rows <- mclapply(masks, function(m) {
  p <- prepare(m); r <- pca_r2(p$cts, p$cd)
  data.frame(mask = m, class = classify(m), pc1 = 100 * r[[1]]["var"], pc1_kit = r[[1]]["kit"], pc1_cond = r[[1]]["cond"],
             pc1_line = r[[1]]["line"], pc2_kit = r[[2]]["kit"], pc2_cond = r[[2]]["cond"])
}, mc.cores = 8)
pcs <- do.call(rbind, rows)
print(aggregate(cbind(pc1, pc1_kit, pc1_cond, pc1_line, pc2_kit, pc2_cond) ~ class, data = pcs, FUN = function(x) round(mean(x), 2)))
cat("splits per class:\n"); print(table(pcs$class))

# ---- DE in named splits
named <- c(blocked = 240L, confounded = 204L, crossed = pcs$mask[pcs$class == "crossed"][1])
for (nm in names(named)) {
  p <- prepare(named[[nm]])
  ns <- sapply(list(`~ condition` = ~ condition, `~ line + condition` = ~ line + condition, `~ batch + condition` = ~ batch + condition,
                    `~ line + batch + condition` = ~ line + batch + condition), function(f) n_sig(fit(p$cts, p$cd, f)))
  r <- pca_r2(p$cts, p$cd)
  cat(sprintf("%-10s mask %3d | PC1 %.0f%% (kit %.2f cond %.2f line %.2f) | %s\n", nm, named[[nm]], 100 * r[[1]]["var"], r[[1]]["kit"],
              r[[1]]["cond"], r[[1]]["line"], paste(names(ns), ns, sep = ": ", collapse = " | ")))
}
