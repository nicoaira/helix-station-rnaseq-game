# Recompute the `basis` column of signature.tsv from the published matrix (documentation check).
a <- commandArgs(TRUE); fpkm <- read.delim(gzfile(a[1]), check.names = FALSE)
sig <- read.delim(a[2], comment.char = "#")
par <- c("M229-DMSO2D", "M238-DMSO2D", "SKMel28-DMSO"); res <- c("M229R5-PLX", "M238R1-PLX", "SKMel28R1-PLX")
m <- fpkm[match(sig$gene, fpkm$Gene), ]
sig$real <- round(rowMeans(log2((as.matrix(m[, res]) + 1) / (as.matrix(m[, par]) + 1))), 1)
sig$same_direction <- sign(sig$real) == sign(sig$log2fc)
print(sig[abs(sig$real - sig$basis) > 0.05 | !sig$same_direction | is.na(sig$real), c("gene", "log2fc", "basis", "real", "same_direction")], row.names = FALSE)
cat(nrow(sig), "genes;", sum(sig$same_direction, na.rm = TRUE), "with the published direction\n")
