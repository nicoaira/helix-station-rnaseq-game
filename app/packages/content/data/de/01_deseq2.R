# 01_deseq2.R — which genes differ between the resistant and the sensitive cells?
# Replace each ____ . Lines without ____ must stay as they are.
library(DESeq2)

# the count table: whole numbers, one row per gene, one column per sample.
# (The pipeline's own salmon.merged.gene_counts.tsv also has a gene_name column
#  and decimals: drop that column and round() the counts before using it here.)
counts  <- as.matrix(read.delim("de/gene_counts.tsv", row.names = 1))
samples <- read.csv("de/samples.csv", row.names = 1, stringsAsFactors = TRUE)
samples$condition <- relevel(samples$condition, ref = "sensitive")   # the sensitive cells are the baseline group

# design: which columns of samples.csv explain the counts? (a formula, such as ~ condition)
dds <- DESeqDataSetFromMatrix(countData = counts, colData = samples, design = ____)
dds <- DESeq(dds)

# contrast: the column to compare, then the group of interest, then the reference group
# alpha: the false discovery rate we accept (explained at the FDR Gate)
res <- results(dds, contrast = c("condition", "____", "____"), alpha = 0.05)
summary(res)
write.csv(as.data.frame(res), "de/deseq2_results.csv")
