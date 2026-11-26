#!/usr/bin/env python3
"""
Game data for the Command Deck's nf-core/differentialabundance replay (ADR-0024, decision 5), taken from the real
run that capture_de.sh recorded. Writes packages/content/data/manual/de_run.json (generated: never hand-edit):

  outputs    the "Outputs:" block the run printed after "Pipeline completed successfully". Nextflow prints each
             output with its full metadata (up to 6,000 characters on one line); every line is kept up to
             KEEP characters with its real length, and the game cuts it at the terminal width with "…"
             (instructor, 2026-11-26).
  closing    the real Duration, CPU hours and Succeeded lines, and when "Completed at" came after the launch.
  files      every file of the result folder: its path under the outdir and its real size. No contents: the game
             does not show the pipeline's numbers, it presents them as the trainee's by-hand results (instructor,
             2026-11-26; the measured differences are in ADR-0024 and GitHub issue #5). The first lines of the
             tables stay in the capture folder (heads/) for developers.
  study, contrast   the recorded study_name and contrast id, which the game replaces with the trainee's own
             (the pipeline names its files and tags after them).
  ts         the recorded launch timestamp (trace_report_suffix), written {ts} in file names; the params file is
             written {ts_params}, params_offset_s seconds later, as in the recording.

Usage: python3 -I app/tools/nfcore-capture/build_de_run.py [capture_dir]
"""
import json
import pathlib
import re
import sys
from datetime import datetime

HERE = pathlib.Path(__file__).resolve().parent
APP = HERE.parent.parent
CAPTURE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "captured" / "differentialabundance-2.0.0_nextflow-26.04.6"
OUT = APP / "packages" / "content" / "data" / "manual" / "de_run.json"
KEEP = 240  # wider than any terminal the game opens

log = (CAPTURE / "run_ansi-rendered.txt").read_text().split("\n")
log = [l.rstrip() for l in log]


def find(pred, start=0):
    for i in range(start, len(log)):
        if pred(log[i]):
            return i
    sys.exit(f"{CAPTURE.name}: line not found in run_ansi-rendered.txt")


done = find(lambda l: "Pipeline completed successfully" in l)
outputs_at = find(lambda l: l == "Outputs:", done)
completed_at = find(lambda l: l.startswith("Completed at:"), outputs_at)
block = log[outputs_at:completed_at]
while block and not block[-1]:
    block.pop()
outputs = [[l[:KEEP], len(l)] for l in block]

closing = {}
for l in log[completed_at:]:
    m = re.match(r"^(Completed at|Duration|CPU hours|Succeeded)\s*:\s*(.*)$", l)
    if m:
        closing[m.group(1)] = m.group(2)
assert set(closing) == {"Completed at", "Duration", "CPU hours", "Succeeded"}, closing

suffix = next(re.search(r":\s*(\S+)$", l).group(1) for l in log if l.strip().startswith("trace_report_suffix"))
t0 = datetime.strptime(suffix, "%Y-%m-%d_%H-%M-%S")
completed_offset = int((datetime.strptime(closing.pop("Completed at"), "%d-%b-%Y %H:%M:%S") - t0).total_seconds())

params_yaml = dict(re.findall(r"^(\w+):\s*(\S+)", (CAPTURE / "inputs" / "de_params.yaml").read_text(), re.M))
contrast_rows = (CAPTURE / "inputs" / "contrasts.csv").read_text().strip().split("\n")
study, contrast = params_yaml["study_name"], contrast_rows[1].split(",")[0]

files, params_offset = [], None
for row in (CAPTURE / "results_files.tsv").read_text().strip().split("\n"):
    path, size = row.split("\t")
    stamps = re.findall(r"\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d", path)
    for s in stamps:
        if s == suffix:
            path = path.replace(s, "{ts}")
        elif path.startswith("pipeline_info/params_"):
            params_offset = int((datetime.strptime(s, "%Y-%m-%d_%H-%M-%S") - t0).total_seconds())
            path = path.replace(s, "{ts_params}")
        else:
            sys.exit(f"{path}: timestamp {s} is not this run's ({suffix}); was the folder clean before the run?")
    files.append({"path": path, "size": int(size)})
assert params_offset is not None, "no params_<timestamp>.json in the result folder"
enriched = next(f for f in files if f["path"].endswith(".gprofiler2.all_enriched_pathways.tsv"))
assert enriched["size"] > 0, "g:Profiler found nothing: see capture_de.sh (gene ID versions)"

data = {
    "source": f"app/tools/nfcore-capture/captured/{CAPTURE.name}",
    "generator": "app/tools/nfcore-capture/build_de_run.py",
    "recorded": t0.strftime("%Y-%m-%d"),
    "study": study,
    "contrast": contrast,
    "ts": suffix,
    "params_offset_s": params_offset,
    "completed_offset_s": completed_offset,
    "closing": closing,
    "outputs": outputs,
    "files": files,
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
print(f">> {OUT.relative_to(APP)}: {len(files)} files, {len(outputs)} output lines")
