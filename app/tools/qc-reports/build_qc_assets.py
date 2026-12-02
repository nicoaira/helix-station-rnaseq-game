#!/usr/bin/env python3
"""
QC assets of the game, from the simulated libraries and the real pipeline runs
(app/tools/dataset-sim; ADR-0010: every tube has a Kit A and a Kit B library,
each kit processed by its own run in RUN/kit<A|B>). No hand-made numbers:
everything is read from the FASTQ files, from FastQC's own reports or from
the pipeline's MultiQC data. Library keys are "<sample>.kit<A|B>"; the game
picks, tube by tube, the library of the kit the players chose.

1. FastQC reports: the HTML reports nf-core/rnaseq 3.27.0 wrote for the raw
   reads of each library (results/fastqc/raw/<sample>_raw_<mate>_fastqc.html,
   FastQC 0.12.1 on the whole file) are copied to
   packages/client/public/data/fastqc/raw/kit<A|B>/, and FastQC's PASS/WARN/FAIL
   verdict per module to packages/content/data/fastq/fastqc_summary.json
   (keys "kit<A|B>/<sample>_raw_<mate>").
2. Adapter read-through: the first N reads of each file (default 200,000) are
   scanned for the adapter start AGATCGGAAGAGC; counts and example reads go to
   packages/content/data/fastq/adapter_reads.json.
3. Read previews for the terminal (zcat | head): the first reads of each file,
   <sample>.kit<A|B>_<mate>.head.fastq, and per-position quality quartiles of
   the first reads in packages/content/data/fastq/quality.json.
4. The files themselves, as the workstation lists them (ls -l, wc -l): size in
   bytes of each FASTQ file and read pairs per library, in
   packages/content/data/fastq/libraries.json.
5. What the pipeline's MultiQC reports per library (general statistics: reads,
   uniquely mapped %, duplication %, GC % ...), in
   packages/content/data/fastq/qc_metrics.json.
6. The two full MultiQC HTML reports in packages/client/public/data/multiqc/,
   with local runner metadata removed and network requests disabled.

Usage (from app/):
    python3 -I tools/qc-reports/build_qc_assets.py [--env tools/dataset-sim/local.env] [--app DIR]
    python3 -I tools/qc-reports/build_qc_assets.py --multiqc-only RUN [--app DIR]
The env file gives OUT (simulated FASTQ files and design.json) and RUN (the
pipeline run). Outputs are generated files: never edit them by hand.
"""
from __future__ import annotations

import argparse
import datetime as dt
import gzip
import json
import re
import shutil
import statistics
import sys
import zipfile
from pathlib import Path

APP = Path(__file__).resolve().parents[2]
ADAPTER = "AGATCGGAAGAGC"


def read_env(path: Path) -> dict[str, str]:
    env = {}
    for line in path.read_text().splitlines():
        line = line.split("#")[0].strip()
        if "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"')
    return env


def first_records(path: Path, n: int) -> list[tuple[str, str, str, str]]:
    out = []
    with gzip.open(path, "rt") as f:
        while len(out) < n:
            rec = [f.readline().rstrip("\n") for _ in range(4)]
            if not rec[3]:
                break
            out.append((rec[0], rec[1], rec[2], rec[3]))
    return out


def quartiles(values: list[int]) -> dict[str, float]:
    v = sorted(values)

    def pct(p: float) -> float:
        k = (len(v) - 1) * p
        f, c = int(k), min(int(k) + 1, len(v) - 1)
        return round(v[f] + (v[c] - v[f]) * (k - f), 1)

    return {"p10": pct(0.10), "q1": pct(0.25), "median": pct(0.5), "q3": pct(0.75), "p90": pct(0.90), "mean": round(statistics.fmean(v), 2)}


def fastqc_summary(zip_path: Path) -> dict:
    with zipfile.ZipFile(zip_path) as z:
        name = next(n for n in z.namelist() if n.endswith("summary.txt"))
        modules = [{"status": ln.split("\t")[0], "module": ln.split("\t")[1]} for ln in z.read(name).decode().strip().split("\n")]
        data = z.read(name.replace("summary.txt", "fastqc_data.txt")).decode().split("\n")
    basic = {}
    for ln in data:
        if ln.startswith(">>Per base sequence quality"):
            break
        if "\t" in ln and not ln.startswith(("#", ">>")):
            k, v = ln.split("\t")[:2]
            basic[k] = v
    return {"modules": modules, "basic": basic, "version": data[0].split("\t")[1] if data and data[0].startswith("##FastQC") else ""}


def multiqc_general_stats(results: Path, sample: str) -> dict[str, float | str]:
    """The pipeline's MultiQC general statistics row of one sample (all columns, numbers as numbers)."""
    hits = sorted(results.glob("multiqc/**/multiqc*_data/multiqc_general_stats.txt"))
    if not hits:
        sys.exit(f"no multiqc_general_stats.txt under {results}/multiqc")
    rows = hits[0].read_text().splitlines()
    head = rows[0].split("\t")
    out: dict[str, float | str] = {}
    for line in rows[1:]:
        f = line.split("\t")
        # MultiQC lists a sample once per read file too (FastQC: <sample>_raw_1 ...): keep the sample's own rows
        if f[0] != sample:
            continue
        for k, v in zip(head[1:], f[1:]):
            if v == "":
                continue
            try:
                out[k] = round(float(v), 4)
            except ValueError:
                out[k] = v
    return out


def bundle_multiqc_reports(app: Path, run_root: Path) -> None:
    reports = {}
    for kit in ("A", "B"):
        source = run_root / f"kit{kit}/results/multiqc/star_salmon/multiqc_report.html"
        report = source.read_text(encoding="utf-8")
        if "<head>" not in report or "<title>MultiQC Report</title>" not in report:
            sys.exit(f"expected the original MultiQC HTML report for Kit {kit}")
        # MultiQC includes Nextflow config paths and the account that ran the capture.
        report = re.sub(r"<dt>userName</dt>\s*<dd><samp>[^<]*</samp></dd>", "", report)
        report = re.sub(r"/(?:home|mnt|Users|root|tmp)/[^\s<>,\"']+", "[local path]", report)
        runner = Path.home().name
        if runner and len(runner) > 3 and re.search(rf"\b{re.escape(runner)}\b", report):
            sys.exit(f"refusing to bundle Kit {kit}: a local user name is still present")
        # Keep the original plots and their data. Block the report's optional AI integrations offline.
        offline = """
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'">
    <style>a[href="#mqc_ai"], #mqc_ai, .ai-summary, [data-wrapper-div$="_ai_summary_wrapper"] { display: none !important; }</style>"""
        name = f"multiqc-kit-{kit.lower()}.html"
        reports[name] = report.replace("<head>", "<head>" + offline, 1)

    public = app / "packages/client/public/data/multiqc"
    public.mkdir(parents=True, exist_ok=True)
    for name, report in reports.items():
        (public / name).write_text(report, encoding="utf-8")
    print(f"[qc-assets] {len(reports)} full MultiQC reports -> {public}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--env", type=Path, default=APP / "tools/dataset-sim/local.env")
    ap.add_argument("--app", type=Path, default=APP, help="write under this folder instead of the app (staging)")
    ap.add_argument("--multiqc-only", type=Path, metavar="RUN", help="bundle reports from this run directory without scanning FASTQ files")
    ap.add_argument("--reads", type=int, default=200_000, help="reads scanned for the adapter in each file")
    ap.add_argument("--head", type=int, default=40, help="reads kept for the terminal preview")
    ap.add_argument("--stats", type=int, default=4000, help="reads used for the quality quartiles")
    a = ap.parse_args()
    if a.multiqc_only:
        bundle_multiqc_reports(a.app, a.multiqc_only)
        return
    env = read_env(a.env)
    sim, run_root = Path(env["OUT"]), Path(env["RUN"])
    bundle_multiqc_reports(a.app, run_root)
    design = json.loads((sim / "design.json").read_text())
    data_dir = a.app / "packages/content/data/fastq"
    reports_root = a.app / "packages/client/public/data/fastqc/raw"
    data_dir.mkdir(parents=True, exist_ok=True)
    for old in list(data_dir.glob("*.head.fastq")) + list(reports_root.rglob("*_fastqc.html")):
        old.unlink()

    adapter, quality, summary, libraries, metrics, version = {}, {}, {}, {}, {}, ""
    for lib in design["libraries"]:
        sample, kit, pairs = lib["sample"], lib["kit"], lib["read_pairs"]
        fq_dir, run = sim / "fastq" / f"kit{kit}", run_root / f"kit{kit}"
        reports_dir = reports_root / f"kit{kit}"
        reports_dir.mkdir(parents=True, exist_ok=True)
        libkey = f"{sample}.kit{kit}"
        libraries[libkey] = {"sample": sample, "kit": kit, "read_pairs": pairs,
                             "bytes": [(fq_dir / f"{sample}_{m}.fastq.gz").stat().st_size for m in (1, 2)]}
        metrics[libkey] = multiqc_general_stats(run / "results", sample)
        for mate in (1, 2):
            recs = first_records(fq_dir / f"{sample}_{mate}.fastq.gz", a.reads)
            hits = [{"header": h, "seq": q, "qual": ql, "adapter_at": q.find(ADAPTER)} for h, q, _, ql in recs if ADAPTER in q]
            hits.sort(key=lambda h: h["adapter_at"])
            step = max(1, len(hits) // 8)  # a spread of positions: long inserts to very short ones
            key = f"{libkey}_{mate}"
            adapter[key] = {
                "sample": sample, "kit": kit, "mate": mate, "reads_scanned": len(recs), "with_adapter": len(hits),
                "percent": round(100 * len(hits) / len(recs), 3), "examples": hits[::step][:8], "run_read_pairs": pairs,
            }
            (data_dir / f"{key}.head.fastq").write_text("".join(f"{h}\n{q}\n{p}\n{ql}\n" for h, q, p, ql in recs[: a.head]))
            stat = recs[: a.stats]
            length = max(len(q) for _, q, _, _ in stat)
            quality[key] = {
                "run": sample, "kit": kit, "mate": mate, "reads_sampled": len(stat), "read_length": length, "run_read_pairs": pairs,
                "per_base_quality": [quartiles([ord(ql[i]) - 33 for _, _, _, ql in stat if len(ql) > i]) for i in range(length)],
                "mean_gc_percent": round(statistics.fmean(100 * sum(c in "GC" for c in q) / max(1, len(q)) for _, q, _, _ in stat), 1),
            }
            stem = f"{sample}_raw_{mate}"
            shutil.copyfile(run / "results/fastqc/raw" / f"{stem}_fastqc.html", reports_dir / f"{stem}_fastqc.html")
            fq = fastqc_summary(run / "results/fastqc/raw" / f"{stem}_fastqc.zip")
            version = fq.pop("version") or version
            summary[f"kit{kit}/{stem}"] = fq
            print(f"{key}: {len(hits)} of {len(recs)} reads with {ADAPTER}; FastQC: " + ", ".join(f"{m['status']} {m['module']}" for m in fq["modules"] if m["status"] != "PASS"), file=sys.stderr)

    today = dt.date.today().isoformat()
    source = "Simulated libraries of the game (rnaseq-readsim; app/tools/dataset-sim)"
    common = {"source": source + f": first {a.reads:,} reads of each FASTQ file", "date": today, "generator": "tools/qc-reports/build_qc_assets.py", "reads_per_file": a.reads}
    (data_dir / "adapter_reads.json").write_text(json.dumps({**common, "adapter": ADAPTER, "files": adapter}, indent=1) + "\n")
    (data_dir / "fastqc_summary.json").write_text(json.dumps({
        "source": source + ": the reports nf-core/rnaseq 3.27.0 made of the whole raw files", "date": today,
        "generator": "tools/qc-reports/build_qc_assets.py", "fastqc": f"FastQC v{version}".replace("vv", "v"), "reports": summary}, indent=1) + "\n")
    (data_dir / "quality.json").write_text(json.dumps({
        "source": source, "date": today, "method": f"first {a.stats} reads of each file", "encoding": "Phred+33", "files": quality}, indent=1) + "\n")
    (data_dir / "libraries.json").write_text(json.dumps({
        "source": source + ": the gzip-compressed FASTQ files (size in bytes, read 1 and read 2) and read pairs per library",
        "date": today, "generator": "tools/qc-reports/build_qc_assets.py", "libraries": libraries}, indent=1) + "\n")
    (data_dir / "qc_metrics.json").write_text(json.dumps({
        "source": source + ": MultiQC general statistics of the nf-core/rnaseq 3.27.0 run of each kit (multiqc_general_stats.txt)",
        "date": today, "generator": "tools/qc-reports/build_qc_assets.py", "libraries": metrics}, indent=1) + "\n")
    text = "".join(p.read_text() for p in data_dir.glob("*.json"))
    if any(x in text for x in (str(sim), str(run_root), str(Path.home()))):
        sys.exit("refusing: a local path leaked into the outputs")
    print(f"[qc-assets] {len(summary)} reports, {len(adapter)} files scanned -> {data_dir}")


if __name__ == "__main__":
    main()
