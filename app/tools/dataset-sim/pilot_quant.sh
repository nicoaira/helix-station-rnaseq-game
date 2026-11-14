#!/usr/bin/env bash
# Pilot check of a simulated dataset without the full pipeline: Salmon (reads mode, the pipeline's container)
# on every library of DIR/fastq/kit<A|B>/, then one gene count table with a column per library
# (<sample>.kit<A|B>), for check_pilot.R.
#   ./pilot_quant.sh DIR SALMON_INDEX
# SALMON_INDEX: a Salmon index of the GENCODE transcripts (names ENST…|ENSG…|…), e.g. the one the manual capture builds.
set -euo pipefail
dir=$(cd "$1" && pwd); index=$(cd "$2" && pwd)
image=community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9
for fq in "$dir"/fastq/kit*/*_1.fastq.gz; do
  kit=$(basename "$(dirname "$fq")"); s=$(basename "$fq" _1.fastq.gz)
  out="$dir/quant/$kit/$s"
  [ -s "$out/quant.sf" ] && continue
  mkdir -p "$out"
  docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$dir:/d" -v "$index:/idx:ro" "$image" \
    salmon quant --index /idx --libType A --mates1 "/d/fastq/$kit/${s}_1.fastq.gz" --mates2 "/d/fastq/$kit/${s}_2.fastq.gz" \
    --threads 16 --output "/d/quant/$kit/$s" > "$out.log" 2>&1
  echo "[pilot] $kit $s: $(grep -o 'Mapping rate = [0-9.]*%' "$out/logs/salmon_quant.log" 2>/dev/null || tail -1 "$out.log")" >&2
done
python3 -I - "$dir" <<'PY'
import sys, csv, gzip
from pathlib import Path
d = Path(sys.argv[1]); cols, genes = [], {}
for q in sorted(d.glob("quant/kit*/*/quant.sf")):
    col = f"{q.parent.name}.{q.parent.parent.name}"; cols.append(col)
    with open(q) as f:
        next(f)
        for line in f:
            name, _, _, _, reads = line.rstrip("\n").split("\t")
            gid = name.split("|")[1] if "|" in name else name
            genes.setdefault(gid, {})
            genes[gid][col] = genes[gid].get(col, 0.0) + float(reads)
with gzip.open(d / "pilot_gene_counts.tsv.gz", "wt") as f:
    f.write("gene_id\t" + "\t".join(cols) + "\n")
    for g in sorted(genes):
        f.write(g + "\t" + "\t".join(f"{genes[g].get(c, 0.0):.3f}" for c in cols) + "\n")
print(f"[pilot] {len(genes)} genes x {len(cols)} libraries -> {d/'pilot_gene_counts.tsv.gz'}", file=sys.stderr)
PY
