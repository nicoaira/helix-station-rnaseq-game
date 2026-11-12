# 02_volcano.R — one dot per gene: how much it changes (x) against how sure we are (y).
# Replace each ____ . Lines without ____ must stay as they are.
library(ggplot2)

res <- read.csv("de/deseq2_results.csv", row.names = 1)
res <- res[!is.na(res$padj), ]      # leave out the genes DESeq2 gave no adjusted p-value

padj_cut <- ____     # the false discovery rate you accept
lfc_cut  <- ____     # the smallest change you care about, in log2 units

# label each gene: up, down or no change
res$change <- "no change"
res$change[res$padj < padj_cut & res$log2FoldChange >  lfc_cut] <- "up"
res$change[res$padj < padj_cut & res$log2FoldChange < -lfc_cut] <- "down"
table(res$change)

# x: the column with the size of the change. y: a column with a p-value (-log10 puts small p-values at the top)
p <- ggplot(res, aes(x = ____, y = -log10(____), colour = change)) + geom_point(size = 0.6)
ggsave("de/volcano.png", p, width = 6, height = 5)
