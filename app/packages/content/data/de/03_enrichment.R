# 03_enrichment.R — do the changed genes share a biological process?
# Over-representation analysis with Gene Ontology (biological process).
# Replace each ____ . Lines without ____ must stay as they are.
library(clusterProfiler)
library(org.Hs.eg.db)

res <- read.csv("de/deseq2_results.csv", row.names = 1)
res <- res[!is.na(res$padj), ]
# Gene Ontology lists genes by their Ensembl id without the version number: ENSG00000146648.23 becomes ENSG00000146648
rownames(res) <- sub("\\.[0-9]+$", "", rownames(res))
# three lists of genes. The background: every gene the Sieve kept (de/kept_genes.txt), the genes DESeq2 tested.
# Changed = adjusted p below 0.05 and at least doubled or halved, as in your volcano plot
tested <- sub("\\.[0-9]+$", "", readLines("de/kept_genes.txt"))
up     <-rownames(res)[res$padj < 0.05 & res$log2FoldChange >  1]
down   <- rownames(res)[res$padj < 0.05 & res$log2FoldChange < -1]

# gene: the list to test. universe: the background to compare it with. pAdjustMethod: how to adjust for many tests
ego <- enrichGO(gene = ____, universe = ____, pAdjustMethod = "____",
                OrgDb = org.Hs.eg.db, keyType = "ENSEMBL", ont = "BP",
                pvalueCutoff = 0.05, qvalueCutoff = 0.05, minGSSize = 10, maxGSSize = 500)

# From here on: only saving, tidying and printing the table. Nothing to fill in.
full <- as.data.frame(ego)[, c("ID", "Description", "GeneRatio", "BgRatio", "pvalue", "p.adjust", "Count")]
write.csv(full, "de/enrichment.csv", row.names = FALSE)   # the whole table (a second run replaces it)
ratio <- function(x) vapply(strsplit(x, "/"), function(v) as.numeric(v[1]) / as.numeric(v[2]), numeric(1))
full$fold <- round(ratio(full$GeneRatio) / ratio(full$BgRatio), 1)   # times more than expected by chance
full$term <- substr(full$Description, 1, 44)
cat(nrow(full), "GO terms with adjusted p < 0.05\n")
tab <- full[full$Count >= 10, ]     # a term with only a few genes proves little
tab <- tab[order(-tab$fold), c("term", "Count", "fold", "p.adjust")]
cat(nrow(tab), "of them hold at least 10 of your genes. The 10 most enriched:\n")
print(head(tab, 10), row.names = FALSE, digits = 2)
