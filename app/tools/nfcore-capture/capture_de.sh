#!/usr/bin/env bash
# Capture one real nf-core/differentialabundance run for the game's Command Deck (ADR-0024, decision 5).
#
# Usage: app/tools/nfcore-capture/capture_de.sh <scratch_dir> [mask]
#   scratch_dir  empty directory OUTSIDE the repo, with about 2 GB free (a copy of the reference GTF);
#                needs Docker, a few GB of container images, and the g:Profiler web service
#                (ADR-0019: only the simulated dataset's Ensembl gene IDs are sent).
#   mask         the tube split (default 170, CLASS_SPLIT_MASK; bit tube-1 set = Kit B)
# Reads RUN and GTF from app/tools/dataset-sim/local.env (the nf-core/rnaseq run of both kits, run_v4b).
#
# The launch directory holds what the game's workstation holds when the student launches:
#   results/star_salmon/salmon.merged.gene_counts.tsv and salmon.merged.gene_lengths.tsv
#       the class's nf-core/rnaseq tables: for each of the eight tubes, the column of its kit's library
#       (Salmon quantifies each sample on its own, so the columns of the two kit runs can be joined)
#   de/samples.csv        the sample table of the R stations (seven tubes; the one that failed QC is left out)
#   contrasts.csv, de_params.yaml   the two files as the student completes them for ~ line + batch + condition
#   genome/gencode.v50.annotation.gtf   the annotation of the counts
# A content test checks that these three small files equal what the game expects (packages/content/test).
#
# One difference from the game, decided by the instructor (2026-11-26) and not shown to students: the gene IDs in
# the two tables and the GTF lose their version (ENSG00000146648.23 -> ENSG00000146648). g:Profiler's gene sets use
# bare Ensembl IDs and 2.0.0 has no option to strip the version, so with GENCODE's IDs the enrichment step matches
# no gene and writes an empty table ("No results to show"; first run, 2026-11-26: 0 of 319 genes matched, 309
# without the version). The students' own 03_enrichment.R strips the version the same way. Counts are unchanged.
# Outputs are sanitised (scratch path -> /home/trainee/helix-station). Never hand-edit them.
set -euo pipefail

WD="${1:?usage: capture_de.sh <scratch_dir> [mask]}"
MASK="${2:-170}"
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$(cd "$HERE/../.." && pwd)"
set -a; . "$APP/tools/dataset-sim/local.env"; set +a
: "${RUN:?RUN not set in local.env}" "${GTF:?GTF not set in local.env}"
mkdir -p "$WD" && WD="$(cd "$WD" && pwd)"
case "$WD" in "$APP"*|"$(dirname "$APP")"*) echo "scratch_dir must be outside the repo" >&2; exit 1;; esac
[ -z "$(ls -A "$WD")" ] || { echo "scratch_dir must be empty" >&2; exit 1; }
cd "$WD"

# ---- the launch directory
mkdir -p results/star_salmon de genome
# gene IDs without their version (header): the same rule here and in the tables below
sed -E 's/gene_id "(ENSG[0-9]+)\.[0-9]+/gene_id "\1/' "$GTF" > genome/gencode.v50.annotation.gtf
python3 -I - "$RUN" "$APP/tools/dataset-sim/pipeline-output/design.json" "$MASK" <<'PY'
import json, pathlib, re, sys
run, design, mask = pathlib.Path(sys.argv[1]), json.loads(pathlib.Path(sys.argv[2]).read_text()), int(sys.argv[3])
def bare(gene_id):   # ENSG00000146648.23 -> ENSG00000146648; ENSG00000182378.15_PAR_Y -> ENSG00000182378_PAR_Y
    return re.sub(r"^(ENSG[0-9]+)\.[0-9]+", r"\1", gene_id)
samples = [s["sample"] for s in design["samples"]]                     # tubes 1..8
kit = {s: ("B" if mask >> i & 1 else "A") for i, s in enumerate(samples)}
for table in ("salmon.merged.gene_counts.tsv", "salmon.merged.gene_lengths.tsv"):
    rows = {}
    for k in "AB":
        lines = (run / f"kit{k}" / "results" / "star_salmon" / table).read_text().splitlines()
        head = lines[0].split("\t")
        assert head[:2] == ["gene_id", "gene_name"] and sorted(head[2:]) == sorted(samples), table
        rows[k] = [l.split("\t") for l in lines[1:]]
        rows[k + "head"] = head
    assert [r[0] for r in rows["A"]] == [r[0] for r in rows["B"]], "gene order differs between the kits"
    ids = [bare(r[0]) for r in rows["A"]]
    assert len(set(ids)) == len(ids) and all(i.startswith("ENSG") and "." not in i for i in ids), table
    col = {s: rows[kit[s] + "head"].index(s) for s in samples}
    out = ["\t".join(["gene_id", "gene_name", *samples])]
    for gid, ra, rb in zip(ids, rows["A"], rows["B"]):
        pick = {"A": ra, "B": rb}
        out.append("\t".join([gid, ra[1], *(pick[kit[s]][col[s]] for s in samples)]))   # values copied as written
    pathlib.Path("results/star_salmon", table).write_text("\n".join(out) + "\n")
# de/samples.csv exactly as the game writes it (packages/client/src/deFixture.ts, samplesCsv)
rows = ["sample,line,condition,batch"] + [f"{s['sample']},{s['line']},{s['condition']},{kit[s['sample']]}"
                                          for s in design["samples"] if not s.get("failed_qc")]
pathlib.Path("de/samples.csv").write_text("\n".join(rows) + "\n")
PY
# contrasts.csv and de_params.yaml as completed in the game (packages/shared/src/terminal/de-pipeline.ts,
# contrastsComplete(DE_REQUIRED_DESIGN) and deParamsComplete())
printf 'id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,line;batch\n' > contrasts.csv
cat > de_params.yaml <<'YAML'
study_name: hxs6014_resistance
input: de/samples.csv
contrasts: contrasts.csv
matrix: results/star_salmon/salmon.merged.gene_counts.tsv
feature_length_matrix: results/star_salmon/salmon.merged.gene_lengths.tsv
gtf: genome/gencode.v50.annotation.gtf
filtering_min_abundance: 10
filtering_min_samples: 3
outdir: results_de
gprofiler2_organism: hsapiens
YAML

# Nextflow >= 26.04 switches to an "agent logging mode" when it detects a coding agent. Students never see
# that format, so strip the detection variables (as capture.sh does).
nf() { env -u CLAUDECODE -u AI_AGENT -u NXF_AGENT_MODE nextflow "$@"; }
NFVER="$(nf -version 2>/dev/null | grep -oE 'version [0-9.]+' | head -1 | cut -d' ' -f2)"
LAUNCH=(run nf-core/differentialabundance -r 2.0.0 -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml)

# ---- pull the containers first, so the recorded timings are the tools', not the downloads'
# `nextflow inspect` lists all 26 modules of the pipeline; this profile runs 12 of them (13 tasks: DESEQ2_DIFFERENTIAL
# runs as DESEQ2_NORM and DESEQ2_DIFFERENTIAL). Module names as inspect prints them (aliases in the run log:
# GTF_TO_TABLE, VALIDATOR, PLOT_EXPLORATORY, PLOT_DIFFERENTIAL, MAKE_REPORT_BUNDLE), from the run of 2026-11-26.
MODULES="ATLASGENEANNOTATIONMANIPULATION_GTF2FEATUREANNOTATION SHINYNGS_VALIDATEFOMCOMPONENTS CUSTOM_MATRIXFILTER
DESEQ2_DIFFERENTIAL CUSTOM_FILTERDIFFERENTIALTABLE CSVTK_JOIN SHINYNGS_STATICEXPLORATORY SHINYNGS_STATICDIFFERENTIAL
SHINYNGS_APP GPROFILER2_GOST QUARTONOTEBOOK ZIP"
echo ">> pulling containers"
nf inspect nf-core/differentialabundance -r 2.0.0 -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml \
  -format json > inspect.json 2> inspect.err || { cat inspect.err >&2; exit 1; }
python3 -I -c '
import json, sys
keep = set(sys.argv[2].split())
procs = json.load(open(sys.argv[1]))["processes"]
missing = keep - {p["name"].split(":")[-1] for p in procs}
if missing: sys.exit("modules not in this pipeline release: " + " ".join(sorted(missing)))
print("\n".join(sorted({p["container"] for p in procs if p.get("container") and p["name"].split(":")[-1] in keep})))
' inspect.json "$MODULES" > containers.txt
while read -r img; do docker pull -q "$img" >/dev/null || echo "pull failed: $img (the run will pull it)" >&2; done < containers.txt
# inspect writes .nextflow/, .nextflow.log and results_de/pipeline_info/ (execution report, timeline, DAG):
# start the recorded run from a clean directory, so the result folder holds only what the run made
rm -rf .nextflow .nextflow.log* work results_de inspect.err

# ---- the run, as a human sees it: raw ANSI stream + timing (scriptreplay format), with a trace
echo ">> nf-core/differentialabundance 2.0.0"
status=0
script -q -e -T run_ansi.timing -c "stty cols 200 rows 60; env -u CLAUDECODE -u AI_AGENT -u NXF_AGENT_MODE nextflow ${LAUNCH[*]} -ansi-log true -with-trace trace.txt" run_ansi.typescript >/dev/null || status=$?
echo ">> nextflow exit status: $status"
python3 -I "$HERE/render_ansi.py" run_ansi.typescript run_ansi-rendered.txt

# ---- the result folder: every file with its size, and the first lines of the tables
find results_de -type f -printf '%P\t%s\n' 2>/dev/null | sort > results_files.tsv
mkdir -p heads
while IFS=$'\t' read -r f _; do
  case "$f" in *.tsv|*.csv|*.txt) head -n 6 "results_de/$f" | cut -c1-400 > "heads/$(echo "$f" | tr '/' '~')";; esac
done < results_files.tsv
cp results_de/pipeline_info/*software*versions*.yml software_versions.yml 2>/dev/null || true

DEST="${CAPTURE_DEST:-$HERE/captured/differentialabundance-2.0.0_nextflow-${NFVER}}"
# a new capture replaces the old one whole (no stale heads); PROVENANCE.md is hand-written and kept
case "$DEST" in "$HERE/captured/"?*) find "$DEST" -mindepth 1 ! -name PROVENANCE.md -delete 2>/dev/null || true;; esac
mkdir -p "$DEST/inputs" "$DEST/heads"
san() { sed -e "s#$WD#/home/trainee/helix-station#g" -e "s#$HOME#/home/trainee#g" -e "s/$(id -un)/trainee/g" "$1" > "$2"; }
for f in run_ansi.typescript run_ansi.timing run_ansi-rendered.txt trace.txt results_files.tsv software_versions.yml containers.txt; do
  [ -f "$f" ] && san "$f" "$DEST/$f" || echo "missing: $f" >&2
done
for f in de/samples.csv contrasts.csv de_params.yaml; do san "$f" "$DEST/inputs/$(basename "$f")"; done
for f in heads/*; do [ -f "$f" ] && san "$f" "$DEST/$f"; done
if grep -rlI -e "$WD" -e "/mnt/" -e "$(id -un)" "$DEST" >/dev/null 2>&1; then echo "WARNING: unsanitised paths remain in $DEST" >&2; grep -rlI -e "$WD" -e "/mnt/" -e "$(id -un)" "$DEST" >&2; fi
echo ">> Fixtures written to $DEST"
# the game's data for the replay (packages/content/data/manual/de_run.json), from the default capture folder only
if [ "$status" -eq 0 ] && [ -z "${CAPTURE_DEST:-}" ]; then python3 -I "$HERE/build_de_run.py" "$DEST"; fi
exit "$status"
