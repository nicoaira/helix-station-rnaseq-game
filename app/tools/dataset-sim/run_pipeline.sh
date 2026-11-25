#!/usr/bin/env bash
# Run the real nf-core/rnaseq on the simulated libraries, with the same parameters the game teaches
# (samplesheet with strandedness auto; params.yaml: input, outdir, fasta, gtf, trimmer, aligner),
# plus use_rustqc: true (faster QC; the instructor's instruction of 2026-11-13).
# Heavy: aligns every library (and builds a STAR index, about 35 GB of memory, unless STAR_INDEX is set). Hours.
# One run per kit (ADR-0010): the eight Kit A libraries, then the eight Kit B libraries, each in RUN/kit<A|B>
# (separate runs keep the disk use of one run's work folder at a time).
#
#   ./run_pipeline.sh A|B [rnaseq_tag]        (default 3.27.0; add nothing else: it resumes by itself)
# Needs local.env with OUT, GENOME_FA, GTF, RUN (a folder on the same disk as OUT; large) and optionally
# STAR_INDEX (a STAR 2.7.11b index of the same genome and annotation, e.g. one the pipeline built before).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
set -a; . "$here/local.env"; set +a
kit=${1:?usage: run_pipeline.sh A|B [rnaseq_tag]}
tag=${2:-3.27.0}
RUN="$RUN/kit$kit"
mkdir -p "$RUN/fastq" "$RUN/genome"
cd "$RUN"
# the folder looks like the game's workstation: fastq/, genome/, samplesheet.csv, params.yaml (hard links: no copies)
ln -f "$GENOME_FA" genome/ 2>/dev/null || cp -n "$GENOME_FA" genome/
ln -f "$GTF" genome/ 2>/dev/null || cp -n "$GTF" genome/
echo "sample,fastq_1,fastq_2,strandedness" > samplesheet.csv
python3 -I -c 'import json,sys; [print(s["sample"]) for s in json.load(open(sys.argv[1]))["samples"]]' "$OUT/design.json" | while read -r s; do
  for m in 1 2; do ln -f "$OUT/fastq/kit$kit/${s}_${m}.fastq.gz" fastq/; done
  echo "$s,fastq/${s}_1.fastq.gz,fastq/${s}_2.fastq.gz,auto" >> samplesheet.csv
done
cat > params.yaml <<YAML
input: samplesheet.csv
outdir: results
fasta: genome/$(basename "$GENOME_FA")
gtf: genome/$(basename "$GTF")
trimmer: trimgalore
aligner: star_salmon
# the instructor's instruction (2026-11-13): RustQC replaces Qualimap, RSeQC, dupRadar, Preseq, biotype QC and
# samtools stats (experimental in 3.27.0); the default QC made the second run take about 10 hours
use_rustqc: true
skip_bigwig: true
skip_stringtie: true
YAML
[ -n "${STAR_INDEX:-}" ] && echo "star_index: $STAR_INDEX" >> params.yaml
[ -n "${SALMON_INDEX:-}" ] && echo "salmon_index: $SALMON_INDEX" >> params.yaml
# this machine's limits (the pipeline asks for more memory than a desktop has)
cat > machine.config <<'CFG'
process {
  resourceLimits = [ cpus: 16, memory: 54.GB, time: 72.h ]
  withName: '.*STAR_ALIGN' { maxForks = 1 }
}
CFG
# Nextflow refuses to overwrite the trace and report of an earlier run: keep them, renamed with their date
for f in trace.txt report.html; do [ -e "$f" ] && mv "$f" "${f%.*}.$(date -r "$f" +%Y%m%d-%H%M).${f##*.}"; done
# Nextflow >= 26.04 changes its log format when it detects a coding agent: students never see that
exec env -u CLAUDECODE -u AI_AGENT -u NXF_AGENT_MODE nextflow -log nextflow.log run nf-core/rnaseq -r "$tag" -profile docker \
  -params-file params.yaml -c machine.config -ansi-log false -resume -with-trace trace.txt -with-report report.html
