#!/usr/bin/env python3
"""Sample REAL reads of the 8 airway runs from ENA for the game's terminal.

Downloads only the first `--bytes` of each paired FASTQ (HTTP range request),
decompresses the complete gzip prefix, keeps whole records, and writes:
  <out>/<run>_<1|2>.head.fastq   first --head reads (shown by zcat | head)
  <out>/quality.json             per-position quality quartiles per file
                                 (FastQC-style boxplot data) + metadata
Usage: python3 -I sample_ena.py <out_dir> [--bytes 524288] [--head 40] [--stats 4000]
Note: the first reads of a file can all come from one tile of the flow cell, so
they may not represent the whole run (stated under the FastQC chart).
"""
from __future__ import annotations

import argparse
import json
import pathlib
import statistics
import sys
import urllib.request
import zlib
from datetime import date

RUNS = ["SRR1039508", "SRR1039509", "SRR1039512", "SRR1039513",
        "SRR1039516", "SRR1039517", "SRR1039520", "SRR1039521"]
ENA = "https://www.ebi.ac.uk/ena/portal/api/filereport?accession={acc}&result=read_run&fields=run_accession,fastq_ftp,read_count,base_count&format=tsv"


def ena_meta() -> dict[str, dict]:
    with urllib.request.urlopen(ENA.format(acc="SRP033351"), timeout=60) as r:
        rows = r.read().decode().strip().split("\n")
    head = rows[0].split("\t")
    meta = {}
    for line in rows[1:]:
        rec = dict(zip(head, line.split("\t")))
        if rec["run_accession"] in RUNS:
            urls = [u for u in rec["fastq_ftp"].split(";") if u.endswith(("_1.fastq.gz", "_2.fastq.gz"))]
            meta[rec["run_accession"]] = {"urls": sorted(urls), "read_count": int(rec["read_count"]),
                                          "base_count": int(rec["base_count"])}
    return meta


def fetch_prefix(url: str, nbytes: int) -> bytes:
    req = urllib.request.Request("https://" + url, headers={"Range": f"bytes=0-{nbytes - 1}",
                                                            "User-Agent": "rnaseq-game-fastq-sampler/0.1"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def gunzip_prefix(data: bytes) -> str:
    d = zlib.decompressobj(16 + zlib.MAX_WBITS)
    return d.decompress(data).decode("ascii", errors="replace")


def records(text: str) -> list[tuple[str, str, str, str]]:
    lines = text.split("\n")
    lines = lines[: (len(lines) - 1) // 4 * 4]  # drop the trailing partial record
    out = []
    for i in range(0, len(lines), 4):
        h, s, p, q = lines[i:i + 4]
        if h.startswith("@") and p.startswith("+") and len(s) == len(q):
            out.append((h, s, p, q))
    return out


def quartiles(values: list[int]) -> dict[str, float]:
    v = sorted(values)
    def pct(p: float) -> float:
        k = (len(v) - 1) * p
        f, c = int(k), min(int(k) + 1, len(v) - 1)
        return round(v[f] + (v[c] - v[f]) * (k - f), 1)
    return {"p10": pct(0.10), "q1": pct(0.25), "median": pct(0.5), "q3": pct(0.75), "p90": pct(0.90),
            "mean": round(statistics.fmean(v), 2)}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--bytes", type=int, default=524288)
    ap.add_argument("--head", type=int, default=40)
    ap.add_argument("--stats", type=int, default=4000)
    a = ap.parse_args()
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    meta = ena_meta()
    report = {"source": "ENA SRP033351 (airway; Himes et al. 2014)", "date": date.today().isoformat(),
              "method": f"first {a.bytes} bytes of each gzip file; first {a.stats} complete records for statistics",
              "encoding": "Phred+33", "files": {}}
    for run in RUNS:
        recs_by_mate = {}
        for url in meta[run]["urls"]:
            mate = "1" if url.endswith("_1.fastq.gz") else "2"
            recs_by_mate[mate] = records(gunzip_prefix(fetch_prefix(url, a.bytes)))
        n = min(len(recs_by_mate["1"]), len(recs_by_mate["2"]))
        for mate, recs in recs_by_mate.items():
            recs = recs[:n]
            (out / f"{run}_{mate}.head.fastq").write_text("".join(f"{h}\n{s}\n{p}\n{q}\n" for h, s, p, q in recs[: a.head]))
            stat = recs[: a.stats]
            length = max(len(s) for _, s, _, _ in stat)
            per_pos = [quartiles([ord(q[i]) - 33 for _, _, _, q in stat if len(q) > i]) for i in range(length)]
            gc = [100 * sum(c in "GC" for c in s) / max(1, len(s)) for _, s, _, _ in stat]
            report["files"][f"{run}_{mate}"] = {
                "run": run, "mate": int(mate), "reads_sampled": len(stat), "read_length": length,
                "run_read_pairs": meta[run]["read_count"], "per_base_quality": per_pos,
                "mean_gc_percent": round(statistics.fmean(gc), 1),
                "url": "https://" + next(u for u in meta[run]["urls"] if u.endswith(f"_{mate}.fastq.gz")),
            }
        print(f"{run}: {n} complete read pairs sampled", file=sys.stderr)
    (out / "quality.json").write_text(json.dumps(report, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
