#!/usr/bin/env python3
"""
Real QC assets for the game (no hand-made numbers):

1. Downloads the beginning of each airway FASTQ file from ENA (HTTP range
   request) and keeps the first N complete reads (default 200,000).
2. Runs real FastQC on those subsamples, staged the way nf-core/rnaseq
   3.27.0's FASTQC module stages reads (a link named <sample>_raw_<mate>.gz, so
   the report's Filename reads e.g. N61311_untrt_raw_1.gz, as in the captured
   run's WT_REP1_raw_1.gz), and copies the HTML reports
   (<sample>_raw_<mate>_fastqc.html) to packages/client/public/data/fastqc/raw/.
3. Scans the same reads for the TruSeq adapter start AGATCGGAAGAGC (adapter
   read-through, F-TRIM-002 / F-LIB-015) and writes counts plus real example
   reads to packages/content/data/fastq/adapter_reads.json.
4. Writes FastQC's PASS/WARN/FAIL summary per module to
   packages/content/data/fastq/fastqc_summary.json.

Usage (from app/; downloads go to WORK, which should be a scratch directory):
    python3 -I tools/qc-reports/build_qc_assets.py WORK [--reads 200000] [--fastqc PATH]

Outputs are generated files: never edit them by hand; change this script.
"""
from __future__ import annotations

import argparse
import datetime as dt
import gzip
import json
import shutil
import subprocess
import sys
import urllib.request
import zipfile
import zlib
from pathlib import Path

APP = Path(__file__).resolve().parents[2]
SAMPLES = [  # same table as packages/shared/src/samples.ts
    ("SRR1039508", "N61311_untrt"), ("SRR1039509", "N61311_dex"),
    ("SRR1039512", "N052611_untrt"), ("SRR1039513", "N052611_dex"),
    ("SRR1039516", "N080611_untrt"), ("SRR1039517", "N080611_dex"),
    ("SRR1039520", "N061011_untrt"), ("SRR1039521", "N061011_dex"),
]
ENA = "https://www.ebi.ac.uk/ena/portal/api/filereport?accession=SRP033351&result=read_run&fields=run_accession,fastq_ftp,read_count&format=tsv"
ADAPTER = "AGATCGGAAGAGC"  # start of the TruSeq read-through sequence on both reads (Illumina doc 1000000002694)
UA = {"User-Agent": "tube-to-truth-course-tool/1.0"}


def ena_urls() -> dict[str, tuple[list[str], int]]:
    with urllib.request.urlopen(urllib.request.Request(ENA, headers=UA), timeout=60) as r:
        rows = r.read().decode().strip().split("\n")
    head = rows[0].split("\t")
    out = {}
    for line in rows[1:]:
        rec = dict(zip(head, line.split("\t")))
        urls = sorted(u for u in rec["fastq_ftp"].split(";") if u.endswith(("_1.fastq.gz", "_2.fastq.gz")))
        out[rec["run_accession"]] = (urls, int(rec["read_count"]))
    return out


def first_reads(url: str, n: int) -> list[str]:
    """First n complete FASTQ records (4 lines each) from the start of a gzipped file (3 attempts)."""
    nbytes = 14_000_000
    for attempt in range(3):
        try:
            while True:
                req = urllib.request.Request("https://" + url, headers={**UA, "Range": f"bytes=0-{nbytes - 1}"})
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = r.read()
                d = zlib.decompressobj(16 + zlib.MAX_WBITS)
                text = d.decompress(data).decode("ascii", errors="replace")
                lines = text.split("\n")[:-1]  # drop the possibly truncated last line
                complete = len(lines) // 4
                if complete >= n or len(data) < nbytes:
                    return lines[: min(complete, n) * 4]
                nbytes *= 2
        except OSError as e:  # timeouts, resets: try again
            print(f"  retry {attempt + 1} for {url}: {e}", file=sys.stderr)
    raise RuntimeError(f"could not download {url}")


def subsample(url: str, out: Path, n: int) -> list[str]:
    """Reuse an earlier download if it is complete (the tool can be re-run after a network failure)."""
    if out.exists():
        with gzip.open(out, "rt") as fh:
            lines = fh.read().split("\n")[:-1]
        if len(lines) // 4 >= n:
            return lines[: n * 4]
    lines = first_reads(url, n)
    tmp = out.with_suffix(".part")
    with gzip.open(tmp, "wt") as fh:
        fh.write("\n".join(lines) + "\n")
    tmp.rename(out)
    return lines


def fastqc_summary(zip_path: Path) -> dict:
    with zipfile.ZipFile(zip_path) as z:
        name = next(x for x in z.namelist() if x.endswith("/summary.txt"))
        rows = z.read(name).decode().strip().split("\n")
        data_name = next(x for x in z.namelist() if x.endswith("/fastqc_data.txt"))
        data = z.read(data_name).decode()
    modules = [{"status": r.split("\t")[0], "module": r.split("\t")[1]} for r in rows]
    basic = {}
    for line in data.split(">>Basic Statistics")[1].split(">>END_MODULE")[0].strip().split("\n")[2:]:
        k, v = line.split("\t", 1)
        basic[k] = v
    return {"modules": modules, "basic": basic}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("work", type=Path)
    ap.add_argument("--reads", type=int, default=200_000)
    ap.add_argument("--fastqc", default=shutil.which("fastqc") or "fastqc")
    a = ap.parse_args()
    work = a.work.resolve()
    (work / "fastq").mkdir(parents=True, exist_ok=True)
    (work / "fastqc").mkdir(parents=True, exist_ok=True)
    (work / "staged").mkdir(parents=True, exist_ok=True)
    version = subprocess.run([a.fastqc, "--version"], capture_output=True, text=True, check=True).stdout.strip()

    meta = ena_urls()
    jobs = []
    for run, sample in SAMPLES:
        urls, total = meta[run]
        for url in urls:
            mate = 1 if url.endswith("_1.fastq.gz") else 2
            jobs.append((run, sample, mate, url, total))

    def one(job):
        run, sample, mate, url, total = job
        out = work / "fastq" / f"{sample}_raw_{mate}.fastq.gz"
        lines = subsample(url, out, a.reads)
        n = len(lines) // 4
        hits = []
        for i in range(n):
            seq = lines[4 * i + 1]
            pos = seq.find(ADAPTER)
            if pos >= 0:
                hits.append({"header": lines[4 * i], "seq": seq, "qual": lines[4 * i + 3], "adapter_at": pos})
        hits.sort(key=lambda h: h["adapter_at"])
        step = max(1, len(hits) // 8)  # a spread of positions: long inserts to very short ones
        print(f"{run}_{mate}: {n} reads, {len(hits)} with {ADAPTER}", file=sys.stderr)
        staged = work / "staged" / f"{sample}_raw_{mate}.gz"  # nf-core: "${prefix}_${i}.${extension}"
        if staged.is_symlink() or staged.exists():
            staged.unlink()
        staged.symlink_to(out)
        return staged, f"{run}_{mate}", {
            "sample": sample, "mate": mate, "reads_scanned": n, "with_adapter": len(hits),
            "percent": round(100 * len(hits) / n, 3) if n else 0,
            "examples": hits[::step][:8], "run_read_pairs": total,
        }

    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(one, jobs))
    files = [r[0] for r in results]
    adapter = {key: stats for _, key, stats in results}

    subprocess.run([a.fastqc, "--quiet", "--threads", "4", "--outdir", str(work / "fastqc"), *map(str, files)], check=True)
    dest = APP / "packages/client/public/data/fastqc/raw"
    dest.mkdir(parents=True, exist_ok=True)
    summary = {}
    for f in files:
        stem = f.name.removesuffix(".gz")
        shutil.copy(work / "fastqc" / f"{stem}_fastqc.html", dest / f"{stem}_fastqc.html")
        summary[stem] = fastqc_summary(work / "fastqc" / f"{stem}_fastqc.zip")

    today = dt.date.today().isoformat()
    common = {
        "source": "ENA SRP033351 (airway, Himes et al. 2014): first reads of each FASTQ file",
        "date": today,
        "generator": "tools/qc-reports/build_qc_assets.py",
        "reads_per_file": a.reads,
    }
    out_dir = APP / "packages/content/data/fastq"
    (out_dir / "adapter_reads.json").write_text(json.dumps({**common, "adapter": ADAPTER, "files": adapter}, indent=1) + "\n")
    (out_dir / "fastqc_summary.json").write_text(json.dumps({**common, "fastqc": version, "reports": summary}, indent=1) + "\n")
    print("done", file=sys.stderr)


if __name__ == "__main__":
    main()
