#!/usr/bin/env bash
# Run the real nf-core/rnaseq on the simulated libraries, with the same parameters the game teaches
# (samplesheet with strandedness auto; params.yaml: input, outdir, fasta, gtf, trimmer, aligner),
# plus use_rustqc: true (faster QC; the instructor's instruction of 2026-11-13).
# Heavy: builds a STAR index (about 35 GB of memory) and aligns every library. Hours.
#
#   ./run_pipeline.sh [rnaseq_tag]        (default 3.27.0; add nothing else: it resumes by itself)
# Needs local.env with OUT, GENOME_FA, GTF, RUN (an empty folder on the same disk as OUT; large).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
set -a; . "$here/local.env"; set +a
tag=${1:-3.27.0}
mkdir -p "$RUN/fastq" "$RUN/genome"
cd "$RUN"
# the folder looks like the game's workstation: fastq/, genome/, samplesheet.csv, params.yaml (hard links: no copies)
ln -f "$GENOME_FA" genome/ 2>/dev/null || cp -n "$GENOME_FA" genome/
ln -f "$GTF" genome/ 2>/dev/null || cp -n "$GTF" genome/
echo "sample,fastq_1,fastq_2,strandedness" > samplesheet.csv
python3 -I -c 'import json,sys; [print(s["sample"]) for s in json.load(open(sys.argv[1]))["samples"]]' "$OUT/design.json" | while read -r s; do
  for m in 1 2; do ln -f "$OUT/fastq/${s}_${m}.fastq.gz" fastq/; done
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
YAML
# this machine's limits (the pipeline asks for more memory than a desktop has)
cat > machine.config <<'CFG'
process { resourceLimits = [ cpus: 16, memory: 54.GB, time: 72.h ] }
CFG
# Nextflow refuses to overwrite the trace and report of an earlier run: keep them, renamed with their date
for f in trace.txt report.html; do [ -e "$f" ] && mv "$f" "${f%.*}.$(date -r "$f" +%Y%m%d-%H%M).${f##*.}"; done
# Nextflow >= 26.04 changes its log format when it detects a coding agent: students never see that
exec env -u CLAUDECODE -u AI_AGENT -u NXF_AGENT_MODE nextflow -log nextflow.log run nf-core/rnaseq -r "$tag" -profile docker \
  -params-file params.yaml -c machine.config -ansi-log false -resume -with-trace trace.txt -with-report report.html
