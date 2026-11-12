#!/usr/bin/env bash
# Capture real nf-core/rnaseq runs as fixtures for the game's simulated terminal.
#
# Usage: app/tools/nfcore-capture/capture.sh <scratch_dir> [rnaseq_tag] [--only-validate]
#   scratch_dir      empty directory OUTSIDE the repo (needs ~1.5 GB; Docker required)
#   rnaseq_tag       nf-core/rnaseq release (default 3.27.0)
#   --only-validate  only reproduce the CLI-boolean validation error (seconds)
# Env: CAPTURE_DEST  override the output folder (default: captured/rnaseq-<tag>_nextflow-<ver>)
#
# Passes (see docs/research/nfcore-resume-experiment.md):
#   A  QC + trimming only (booleans via params file)
#   B  full default path, -resume
#   C  stricter trimming (--quality 30), -resume
#   D  same as C, ANSI log rendered with `script` (what a human sees)
# Outputs are sanitised (scratch path -> /home/trainee/helix-station). Never hand-edit them.
set -euo pipefail

WD="${1:?usage: capture.sh <scratch_dir> [rnaseq_tag] [--only-validate]}"
TAG="${2:-3.27.0}"
ONLY_VALIDATE="${3:-}"
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$WD" && WD="$(cd "$WD" && pwd)"
cd "$WD"

# Nextflow >= 26.04 switches to an "agent logging mode" when it detects a coding
# agent. Students never see that format, so strip the detection variables.
nf() { env -u CLAUDECODE -u AI_AGENT -u NXF_AGENT_MODE nextflow "$@"; }
NFVER="$(nf -version 2>/dev/null | grep -oE 'version [0-9.]+' | head -1 | cut -d' ' -f2)"
common=(run nf-core/rnaseq -r "$TAG" -profile test,docker --outdir "$WD/results" -w "$WD/work")

echo ">> CLI boolean validation check (expected to fail validation)"
nf "${common[@]}" --skip_alignment --skip_pseudo_alignment -ansi-log false \
  > cli_boolean_flag_error.log 2>&1 || true
grep "should be \[boolean\]" cli_boolean_flag_error.log | sort -u > cli_boolean_flag_error.txt || true
if [ "$ONLY_VALIDATE" = "--only-validate" ]; then cat cli_boolean_flag_error.txt; exit 0; fi

printf '# Pass A: QC + trimming only\nskip_alignment: true\nskip_pseudo_alignment: true\n' > params_passA.yaml
echo ">> Pass A"
nf "${common[@]}" -params-file params_passA.yaml -ansi-log false 2>&1 | tee passA_qc-trim-only_classic.log
# Paired-end: command line is in the read-1 report, pair-removal stats in the read-2 report.
for r in 1 2; do cp "results/trimgalore/WT_REP1_trimmed_${r}.fastq.gz_trimming_report.txt" "trim_q20_${r}.txt" 2>/dev/null || true; done
echo ">> Pass B"
nf "${common[@]}" -resume -ansi-log false -with-trace trace_passB.txt 2>&1 | tee passB_full-run-resume_classic.log
echo ">> Pass C"
nf "${common[@]}" -resume -ansi-log false -with-trace trace_passC.txt \
  --extra_trimgalore_args '--quality 30' 2>&1 | tee passC_trim-q30-resume_classic.log
for r in 1 2; do cp "results/trimgalore/WT_REP1_trimmed_${r}.fastq.gz_trimming_report.txt" "trim_q30_${r}.txt" 2>/dev/null || true; done
echo ">> Pass D (ANSI)"
# Raw ANSI stream + timing = exact replay material for xterm.js (scriptreplay format).
script -q -T passD_ansi.timing -c "stty cols 200 rows 60; env -u CLAUDECODE -u AI_AGENT -u NXF_AGENT_MODE nextflow ${common[*]} -resume -ansi-log true --extra_trimgalore_args '--quality 30'" passD_ansi.typescript >/dev/null
# Plain-text final frame (minimal VT emulation: redraws, erase-line, OSC 8 links).
python3 -I "$HERE/render_ansi.py" passD_ansi.typescript passD_ansi-rendered.txt

python3 -I - "$WD" <<'PY'
import collections, csv, pathlib, re, sys
wd = pathlib.Path(sys.argv[1])
# Per-process COMPLETED/CACHED counts from the traces.
for p in ("B", "C"):
    t = wd / f"trace_pass{p}.txt"
    if not t.exists():
        continue
    counts = collections.Counter()
    with t.open() as fh:
        for row in csv.DictReader(fh, delimiter="\t"):
            counts[(row["name"].split(" (")[0], row["status"])] += 1
    out = ["process\tstatus\tn"] + [f"{k[0]}\t{k[1]}\t{n}" for k, n in sorted(counts.items())]
    (wd / f"cache_map_pass{p}.tsv").write_text("\n".join(out) + "\n")
# Trim Galore q20 vs q30 extract: Cutadapt-format command line (read 1) + pair removal (read 2).
parts = []
for q in ("q20", "q30"):
    r1, r2 = wd / f"trim_{q}_1.txt", wd / f"trim_{q}_2.txt"
    if r1.exists():
        parts += [l for l in r1.read_text().splitlines() if l.startswith("Command line parameters")]
    if r2.exists():
        ls = r2.read_text().splitlines()
        for i, l in enumerate(ls):
            if "removed because at least one read was shorter" in l:
                parts += [l, ls[i + 1].strip() if i + 1 < len(ls) else ""]
(wd / "trimgalore_WT_REP1_q20_vs_q30.txt").write_text("\n".join(parts) + "\n")
PY
tree -L 3 results > results_tree.txt 2>/dev/null || find results -maxdepth 3 | sort > results_tree.txt
cp results/pipeline_info/nf_core_*software_mqc_versions.yml software_versions.yml 2>/dev/null || true

DEST="${CAPTURE_DEST:-$HERE/captured/rnaseq-${TAG}_nextflow-${NFVER}}"
mkdir -p "$DEST"
for f in cli_boolean_flag_error.txt params_passA.yaml passA_qc-trim-only_classic.log \
         passB_full-run-resume_classic.log passC_trim-q30-resume_classic.log \
         passD_ansi-rendered.txt passD_ansi.typescript passD_ansi.timing \
         cache_map_passB.tsv cache_map_passC.tsv \
         trimgalore_WT_REP1_q20_vs_q30.txt results_tree.txt software_versions.yml; do
  [ -f "$f" ] || { echo "missing: $f" >&2; continue; }
  sed -e "s#$WD#/home/trainee/helix-station#g" -e "s#$HOME#/home/trainee#g" -e "s/$(id -un)/trainee/g" "$f" > "$DEST/$f"
done
if grep -rl "$WD" "$DEST" >/dev/null 2>&1; then echo "WARNING: unsanitised paths remain in $DEST" >&2; fi
echo ">> Fixtures written to $DEST"
