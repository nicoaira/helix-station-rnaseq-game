#!/usr/bin/env bash
# Feasibility test of the pilot depth N (ADR-0019 data work step 1, ADR-0020 decision 2).
#
# Runs the keepers' commands (tools/manual-capture/capture_manual.py, COMMANDS: Trim Galore, STAR, Salmon; FastQC
# is left out, it changes no file the counts need, and so is Trim Galore's --fastqc) on the first MAX read pairs
# of all sixteen libraries (8 tubes x 2 kits), in the same containers. Then, for each DEPTH, Salmon on the
# alignments of the first DEPTH read pairs, and one gene table per kit merged with tximport as nf-core/rnaseq
# 3.27.0 does (../scenario-builder/tximport_merge.R, with the full run's tx2gene). Each WORK/depth_<DEPTH>/ has the
# layout of pipeline-output/, so the students' scripts can be run on it:
#     TTT_PIPELINE_OUTPUT=WORK/depth_<DEPTH> Rscript ../scenario-builder/build_scenarios.R WORK/depth_<DEPTH>/scenarios 4
#
# One alignment run per library serves every depth: Trim Galore and STAR (one pass, no --twopassMode) treat each
# read pair on its own, so the alignments of the first DEPTH pairs are the ones STAR makes from those pairs alone.
#
#   ./pilot_depths.sh WORK MAX DEPTH...      e.g.  ./pilot_depths.sh /data/pilot_depths 4000000 200000 1000000 4000000
# Paths: OUT and RUN from ./local.env; STAR_INDEX and TRANSCRIPTS_FA from ../manual-capture/local.env.
# Disk: about 2 GB per library at 4 million pairs. Steps already done are skipped on a second run.
set -eu   # no pipefail: `zcat | head` ends zcat early on purpose; the line counts are checked instead
here=$(cd "$(dirname "$0")" && pwd)
work=$1; max=$2; shift 2; depths=("$@")
set -a; . "$here/local.env"; . "$here/../manual-capture/local.env"; set +a
mkdir -p "$work"; work=$(cd "$work" && pwd)
TG=community.wave.seqera.io/library/trim-galore:2.3.0--6a38a479b4972363
STAR_IMG=community.wave.seqera.io/library/htslib_samtools_star_gawk:ae438e9a604351a4
SALMON=community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9
tx_dir=$(cd "$(dirname "$TRANSCRIPTS_FA")" && pwd); tx=$(basename "$TRANSCRIPTS_FA")
tx2gene="$RUN/kitA/results/star_salmon/salmon.merged.tx2gene.tsv"
for d in "${depths[@]}"; do [ "$d" -le "$max" ] || { echo "depth $d is above MAX $max" >&2; exit 1; }; done
run() { docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp "$@"; }
log() { echo "[pilot-depths $(date +%H:%M:%S)] $*" >&2; }

libs=()
for kit in kitA kitB; do for fq in "$OUT"/fastq/$kit/*_1.fastq.gz; do libs+=("$kit/$(basename "$fq" _1.fastq.gz)"); done; done
[ "${#libs[@]}" -eq 16 ] || { echo "expected 16 libraries in $OUT/fastq, found ${#libs[@]}" >&2; exit 1; }

# 1. the first MAX read pairs, then Trim Galore (the keeper's command: --paired --cores 4 --adapter AGATCGGAAGAGC)
prep() {
  local kit=${1%/*} s=${1#*/} w="$work/libs/$1"
  [ -s "$w/trimmed/${s}_2_val_2.fq.gz" ] && return 0
  mkdir -p "$w/raw_reads"
  for m in 1 2; do
    zcat "$OUT/fastq/$kit/${s}_$m.fastq.gz" | head -n $((max * 4)) | gzip -1 > "$w/raw_reads/${s}_$m.fastq.gz"
    [ "$(zcat "$w/raw_reads/${s}_$m.fastq.gz" | wc -l)" -eq $((max * 4)) ] || { echo "$1 mate $m: fewer than $max reads" >&2; return 1; }
  done
  run -v "$w:/w" -w /w "$TG" trim_galore --paired --cores 4 --adapter AGATCGGAAGAGC --output_dir trimmed \
    "raw_reads/${s}_1.fastq.gz" "raw_reads/${s}_2.fastq.gz" > "$w/trim_galore.log" 2>&1
  log "trimmed $1"
}

# 2. STAR (the keeper's command), one library at a time: the index takes about 30 GB of memory
align() {
  local s=${1#*/} w="$work/libs/$1"
  [ -s "$w/aligned/$s.Log.final.out" ] && return 0   # STAR writes it last: a run cut short is done again
  mkdir -p "$w/aligned"
  run --memory 40g -v "$w:/w" -v "$STAR_INDEX:/idx:ro" -w /w "$STAR_IMG" STAR --genomeDir /idx \
    --readFilesIn "trimmed/${s}_1_val_1.fq.gz" "trimmed/${s}_2_val_2.fq.gz" --readFilesCommand zcat --runThreadN 12 \
    --outFileNamePrefix "aligned/$s." --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM > "$w/star.log" 2>&1
  rm -f "$w/aligned/$s.Aligned.out.bam"   # the genome alignments: the counts need only the transcriptome ones
  log "aligned $1: $(grep -m1 'Uniquely mapped reads %' "$w/aligned/$s.Log.final.out" | tr -s ' \t' ' ')"
}

# 3. Salmon (the keeper's command) on the alignments of the first DEPTH read pairs
quant() {
  local kit=${1%/*} s=${1#*/} w="$work/libs/$1" d=$2
  local q="$work/depth_$d/quant/$kit/$s" bam="aligned/$s.Aligned.toTranscriptome.out.bam"
  [ -s "$q/quant.sf" ] && return 0
  if [ "$d" -lt "$max" ]; then
    zcat "$w/raw_reads/${s}_1.fastq.gz" | head -n $((d * 4)) | awk 'NR % 4 == 1 { print substr($1, 2) }' > "$w/first_$d.names"
    [ "$(wc -l < "$w/first_$d.names")" -eq "$d" ] || { echo "$1: could not list $d read names" >&2; return 1; }
    run -v "$w:/w" -w /w "$STAR_IMG" samtools view -b -N "first_$d.names" -o "aligned/$s.first_$d.bam" "$bam"
    bam="aligned/$s.first_$d.bam"
  fi
  # as the capture tool: Salmon makes its output folder itself
  mkdir -p "${q%/*}"
  run -v "$w:/w" -v "$tx_dir:/tx:ro" -v "${q%/*}:/out" -w /w "$SALMON" salmon quant --targets "/tx/$tx" --alignments "$bam" \
    --libType A --threads 8 --output "/out/$s" > "$q.log" 2>&1
  [ "$d" -lt "$max" ] && rm -f "$w/$bam"
  log "quant $1 at $d: $(grep -ho 'Mapping rate = [0-9.]*%' "$q/logs/salmon_quant.log" 2>/dev/null || echo 'see the log')"
}

log "16 libraries, first $max read pairs; depths ${depths[*]}"
# trimming: three libraries at a time (4 cores each)
n=0
for l in "${libs[@]}"; do prep "$l" & n=$((n + 1)); [ $((n % 3)) -eq 0 ] && wait; done; wait
for l in "${libs[@]}"; do [ -s "$work/libs/$l/trimmed/${l#*/}_2_val_2.fq.gz" ] || { echo "trimming failed: $l" >&2; exit 1; }; done
for l in "${libs[@]}"; do align "$l"; done
for d in "${depths[@]}"; do
  n=0
  for l in "${libs[@]}"; do quant "$l" "$d" & n=$((n + 1)); [ $((n % 2)) -eq 0 ] && wait; done; wait
  for l in "${libs[@]}"; do [ -s "$work/depth_$d/quant/$l/quant.sf" ] || { echo "Salmon failed: $l at $d (see its .log)" >&2; exit 1; }; done
  for kit in kitA kitB; do
    mkdir -p "$work/depth_$d/$kit"
    tl="$work/depth_$d/$kit/tximport.log"
    Rscript "$here/../scenario-builder/tximport_merge.R" "$tx2gene" "$work/depth_$d/$kit/salmon.merged.gene_counts.tsv.gz" \
      "$work/depth_$d/quant/$kit"/*/ > "$tl" 2>&1 || { tail -n 20 "$tl" >&2; exit 1; }
    grep '^\[tximport\]' "$tl" >&2
    cp "$here/pipeline-output/$kit/software_versions.yml" "$work/depth_$d/$kit/"
  done
  cp "$here/pipeline-output/design.json" "$work/depth_$d/"
done
log "done: $(printf 'depth_%s ' "${depths[@]}")in $work"
