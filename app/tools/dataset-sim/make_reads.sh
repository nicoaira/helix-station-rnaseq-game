#!/usr/bin/env bash
# Simulate the reads of every library with rnaseq-readsim (reverse-stranded, 2 x 100 bases), with the
# library biases of its kit (design.json, written by simulate_dataset.py; ADR-0010).
# Needs local.env (see local.env.example) and the outputs of simulate_dataset.py.
#   ./make_reads.sh [--dir DIR] [--scale F] [--kit A|B] [SAMPLE ...]
#     --dir    folder with design.json and the abundance tables (default: OUT of local.env)
#     --scale  fraction of each library's read pairs and molecules (pilot runs; default 1)
#     --kit    only the libraries of this kit
# Writes DIR/fastq/kit<A|B>/<sample>_1.fastq.gz and _2, with rnaseq-readsim's report and truth table.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
set -a; . "$here/local.env"; set +a
dir="$OUT"; scale=1; kit=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dir) dir=$2; shift 2 ;;
    --scale) scale=$2; shift 2 ;;
    --kit) kit=$2; shift 2 ;;
    *) break ;;
  esac
done
python3 -I - "$dir/design.json" "$scale" "$kit" "$@" <<'PY' > "$dir/.libraries.tsv"
import json, sys
design, scale, kit, only = json.load(open(sys.argv[1])), float(sys.argv[2]), sys.argv[3], set(sys.argv[4:])
for lib in design["libraries"]:
    if (kit and lib["kit"] != kit) or (only and lib["sample"] not in only):
        continue
    print("\t".join(str(x) for x in (lib["sample"], lib["kit"], int(lib["read_pairs"] * scale), lib["read_seed"],
          max(1, int(lib["library_molecules"] * scale)), lib["fragment_mean"], lib["fragment_sd"], lib["gc_bias_center"],
          lib["gc_bias_width"], lib["hexamer_bias"], lib["degradation"])))
PY
while IFS=$'\t' read -r s k pairs seed molecules fmean fsd gcc gcw hex deg; do
  read -r i7 i5 < <(awk -F'\t' -v s="$s" '$1==s {print $3, $4}' "$here/indexes.tsv")
  [ -n "${i7:-}" ] || { echo "no index pair for $s in indexes.tsv" >&2; exit 1; }
  mkdir -p "$dir/fastq/kit$k"
  echo "[reads] $s Kit $k: $pairs read pairs, seed $seed, $molecules molecules, indexes $i7+$i5" >&2
  extra=()
  [ -n "${QUALITY_PROFILE:-}" ] && extra+=(--quality-profile "$QUALITY_PROFILE")
  [ -n "${BACKGROUND_FASTA:-}" ] && extra+=(--background-fasta "$BACKGROUND_FASTA" --background-rate "${BACKGROUND_RATE:-0.08}")
  [ -n "${UNMAPPED_RATE:-}" ] && extra+=(--unmapped-rate "$UNMAPPED_RATE")
  "$READSIM" simulate --transcripts "$TRANSCRIPTS_FA" --abundance "$dir/$s.kit$k.abundance.tsv" \
    --output-prefix "$dir/fastq/kit$k/$s" --num-fragments "$pairs" --seed "$seed" \
    --library-type reverse --read-length 100 --index1 "$i7" --index2 "$i5" \
    --fragment-mean "$fmean" --fragment-sd "$fsd" --gc-bias-center "$gcc" --gc-bias-width "$gcw" \
    --hexamer-bias "$hex" --degradation "$deg" --library-molecules "$molecules" "${extra[@]}" --quiet
done < "$dir/.libraries.tsv"
rm -f "$dir/.libraries.tsv"
