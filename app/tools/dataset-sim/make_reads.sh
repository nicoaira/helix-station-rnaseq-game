#!/usr/bin/env bash
# Simulate the reads of every library with rnaseq-readsim (reverse-stranded, 2 x 100 bases).
# Needs local.env (see local.env.example) and the outputs of simulate_dataset.py.
#   ./make_reads.sh            all samples
#   ./make_reads.sh HM27_sensitive ...   only these
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
set -a; . "$here/local.env"; set +a
mkdir -p "$OUT/fastq"
samples=("$@")
if [ ${#samples[@]} -eq 0 ]; then
  mapfile -t samples < <(python3 -I -c 'import json,sys; [print(s["sample"]) for s in json.load(open(sys.argv[1]))["samples"]]' "$OUT/design.json")
fi
for s in "${samples[@]}"; do
  read -r pairs seed < <(python3 -I -c 'import json,sys; d=[x for x in json.load(open(sys.argv[1]))["samples"] if x["sample"]==sys.argv[2]][0]; print(d["read_pairs"], d["read_seed"])' "$OUT/design.json" "$s")
  read -r i7 i5 < <(awk -F'\t' -v s="$s" '$1==s {print $3, $4}' "$here/indexes.tsv")
  [ -n "${i7:-}" ] || { echo "no index pair for $s in indexes.tsv" >&2; exit 1; }
  echo "[reads] $s: $pairs read pairs, seed $seed, indexes $i7+$i5" >&2
  "$READSIM" simulate --transcripts "$TRANSCRIPTS_FA" --abundance "$OUT/$s.abundance.tsv" \
    --output-prefix "$OUT/fastq/$s" --num-fragments "$pairs" --seed "$seed" \
    --library-type reverse --read-length 100 --index1 "$i7" --index2 "$i5" --quiet
done
