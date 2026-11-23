---
name: nfcore-rnaseq-reference
description: Look up or refresh the pinned nf-core/rnaseq facts the game depends on — parameter names, types, defaults and enums from the release's nextflow_schema.json, process names, output files, samplesheet rules, real log formats, -resume caching behaviour — and capture real runs as terminal fixtures. Use whenever content or code mentions a pipeline parameter, process, file, or log line, when validating simulated `nextflow run` commands, or when bumping the pinned pipeline/Nextflow version.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# nf-core/rnaseq reference (pinned release)

Pinned world: **nf-core/rnaseq 3.27.0 + Nextflow 26.04.6** (see
`docs/science/nfcore-rnaseq-reference.md`). The game must never show a
parameter, process name, file name, default, or log line that this release
would not produce.

## 1. Look something up

1. Read `docs/science/nfcore-rnaseq-reference.md` first (params table, process
   names, outputs, log formats, gotchas).
2. Not there? Query the release's schema directly — never guess:

```bash
curl -s https://raw.githubusercontent.com/nf-core/rnaseq/3.27.0/nextflow_schema.json \
 | python3 -c 'import json,sys
s=json.load(sys.stdin)
for g in s.get("$defs", s.get("definitions", {})).values():
    for k,v in g.get("properties",{}).items():
        print(k, v.get("type"), v.get("default"), v.get("enum") or v.get("pattern") or "")' \
 | grep -i "<term>"
```

   Boolean defaults live in the release's `nextflow.config`, not the schema.
3. Process names and output paths: the captured runs in
   `app/tools/nfcore-capture/captured/rnaseq-3.27.0_nextflow-26.04.6/`
   (`*_classic.log`, `results_tree.txt`), or the pipeline's output docs for
   that tag: <https://github.com/nf-core/rnaseq/blob/3.27.0/docs/output.md>.

## 2. Facts that bite (verified by running)

- Booleans typed on the CLI fail on Nextflow 26.04:
  `* --skip_alignment (true): Value is [string] but should be [boolean]` →
  use `-params-file params.yaml`.
- `-resume` reuses tasks whose hash (inputs, script, container…) is
  unchanged; one changed upstream output re-runs everything downstream;
  MultiQC always re-runs.
- Nextflow ≥ 26.04 prints an "agent logging mode" when `CLAUDECODE` or
  `AI_AGENT` is set — capture fixtures with those unset (the script does).
- Salmon 2.x (in 3.27.0) indexes are incompatible with Salmon 1.x.
- `strandedness: auto` treats an undetermined result as unstranded.

## 3. Capture fixtures (real runs → terminal replay)

```bash
app/tools/nfcore-capture/capture.sh /path/to/scratch 3.27.0            # ~12 min, ~1.5 GB
app/tools/nfcore-capture/capture.sh /path/to/scratch 3.27.0 --only-validate   # seconds
```

Outputs land in `app/tools/nfcore-capture/captured/rnaseq-<tag>_nextflow-<ver>/`,
sanitised. Never hand-edit them (the path-guard hook blocks it); update
`PROVENANCE.md` when you re-capture. These test-profile (yeast) captures are
evidence for pipeline behaviour and **format exemplars only**.

The game's own files come from the **harvest runs**: one real run of the
pinned release per kit (`app/tools/dataset-sim/run_pipeline.sh A|B`,
`use_rustqc: true`) on the game's simulated reads: 8 tubes, each made with
Kit A and with Kit B (ADR-0009, ADR-0010; skill `scenario-builder`). They
replace the single run on the 8 airway samples that ADR-0004 planned. The
game itself never executes Nextflow.

## 4. Bumping the pinned release (instructor approval required)

1. Diff the old and new `nextflow_schema.json` (added/removed/renamed params,
   changed defaults/enums) and the CHANGELOG.
2. Re-capture fixtures with the new release; diff process names and `results/` tree.
3. Update `docs/science/nfcore-rnaseq-reference.md`, then every facts-ledger
   entry tagged `[pipeline]`, then search content for affected parameter/process names.
4. Re-vendor the schema used by the terminal validator.
5. Record the bump in an ADR if game behaviour changes.
