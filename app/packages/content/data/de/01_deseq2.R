# 01_deseq2.R — which genes differ between the resistant and the sensitive cells?
# Replace each ____ . Lines without ____ must stay as they are.
library(DESeq2)

# the Sieve's count table (00_filter.R wrote it): one row per gene kept, one column per sample.
counts  <- as.matrix(read.delim("de/filtered_counts.tsv", row.names = 1))
samples <- read.csv("de/samples.csv", row.names = 1, stringsAsFactors = TRUE)
samples$condition <- relevel(samples$condition, ref = "sensitive")   # the sensitive cells are the baseline group

# design: which columns of samples.csv explain the counts? (a formula, such as ~ condition)
dds <- DESeqDataSetFromMatrix(countData = counts, colData = samples, design = ____)
dds <- DESeq(dds)

# contrast: the column to compare, then the group of interest, then the reference group
# alpha: the false discovery rate we accept (explained at the Volcano)
res <- results(dds, contrast = c("condition", "____", "____"), alpha = 0.05)
summary(res)
write.csv(as.data.frame(res), "de/deseq2_results.csv")
