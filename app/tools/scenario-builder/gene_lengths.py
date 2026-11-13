#!/usr/bin/env python3
"""Exonic length of every gene of a GENCODE GTF, for the Kit-B artefact model.

The model of build_scenarios.R shifts each gene by an amount that depends on
log(gene length). Gene length = number of bases covered by at least one exon of
the gene (the union of its exons), the same definition the builder used before
(sum(width(reduce(exons)))).

Usage (from app/; the GTF is the one the pipeline was run with, GENCODE human
release 50, unpacked):
    python3 -I tools/scenario-builder/gene_lengths.py /path/to/gencode.v50.annotation.gtf

Writes tools/scenario-builder/gene_lengths.tsv.gz (gene_id with its version,
length in bases). That file is generated: never edit it by hand.
"""
import gzip
import re
import sys
from pathlib import Path

GENE_ID = re.compile(r'gene_id "([^"]+)"')


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    gtf = Path(sys.argv[1])
    exons: dict[str, list[tuple[int, int]]] = {}
    release = ""
    with gtf.open() as fh:
        for line in fh:
            if line.startswith("#"):
                if line.startswith("##description:"):
                    release = line.split(":", 1)[1].strip()
                continue
            f = line.split("\t", 9)
            if f[2] != "exon":
                continue
            m = GENE_ID.search(f[8])
            if not m:
                sys.exit(f"exon line without gene_id: {line[:120]}")
            exons.setdefault(m.group(1), []).append((int(f[3]), int(f[4])))
    out = Path(__file__).resolve().parent / "gene_lengths.tsv.gz"
    # mtime=0 and no file name in the gzip header: the same GTF always gives the same bytes
    with open(out, "wb") as raw, gzip.GzipFile(filename="", mode="wb", fileobj=raw, mtime=0) as gz:
        gz.write(f"# union of exons per gene; {release}; generator: tools/scenario-builder/gene_lengths.py\n".encode())
        gz.write(b"gene_id\tlength\n")
        for gene in sorted(exons):
            total, end = 0, 0
            for a, b in sorted(exons[gene]):
                if b <= end:
                    continue
                total += b - max(a - 1, end)
                end = b
            gz.write(f"{gene}\t{total}\n".encode())
    print(f"wrote {out.name}: {len(exons)} genes")


if __name__ == "__main__":
    main()
