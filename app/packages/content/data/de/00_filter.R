# 00_filter.R — which genes have enough reads to count as measured?
# Replace each ____ . Lines without ____ must stay as they are.
# The same rule as nf-core/differentialabundance's step CUSTOM_MATRIXFILTER.

# the count table: whole numbers, one row per gene, one column per sample.
# (The pipeline's own salmon.merged.gene_counts.tsv also has a gene_name column
#  and decimals: drop that column and round() the counts before using it here.)
counts  <- as.matrix(read.delim("de/gene_counts.tsv", row.names = 1))
samples <- read.csv("de/samples.csv", row.names = 1)
table(samples$condition)   # how many samples in each group

# filtering_min_abundance: the fewest reads that count as "seen" in one sample
min_abundance <- ____
# filtering_min_samples: in at least how many samples (the size of the smallest group)
min_samples <- ____

keep <- rowSums(counts >= min_abundance) >= min_samples
cat("Genes in the table:", nrow(counts), "\n")
cat("Genes kept:        ", sum(keep), "\n")
write.table(counts[keep, ], "de/filtered_counts.tsv", sep = "\t", quote = FALSE, col.names = NA)
writeLines(rownames(counts)[keep], "de/kept_genes.txt")
