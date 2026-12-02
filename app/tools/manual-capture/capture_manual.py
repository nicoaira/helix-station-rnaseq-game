#!/usr/bin/env python3
"""
Real output for the game's manual tool runs (ADR-0007) — no hand-made numbers.

Runs, for real and with the exact commands the game teaches, each default tool
of nf-core/rnaseq 3.27.0 on a small practice file: the first 2,000,000 read
pairs (the pilot depth N of ADR-0020) of one simulated library (tube 1, HM27_sensitive_rep1, made with Kit A; app/tools/dataset-sim).
Tools run in containers:

    FastQC 0.12.1 · Trim Galore 2.3.0 · STAR 2.7.11b · Salmon 2.7.0

It records what each tool printed, how long it took and which files it wrote
(names, sizes, and the text of the small ones), plus the real error messages of
common mistakes, and writes

    packages/content/data/manual/manual_runs.json
    packages/client/public/data/fastqc/manual/<sample>_<mate>_fastqc.html

Keepers (ADR-0020, ADR-0021): once the trainee's command works on the slice of
tube 1, each station's keeper runs the same command on the full files in
fastq/ of all eight tubes, writing under full/. What the keepers' runs show is
assembled, not run again (ADR-0021, "How" item 4):
  * the full nf-core/rnaseq run's per-sample outputs (FULL_RUN in local.env:
    kitA/results and kitB/results): counts on the screen, reports, Log.final.out,
    quant.sf, Salmon's log ("library type: ISR" becomes "A", the typed option);
  * the 2,000,000-pair recordings of the same command on the same library for
    what does not depend on depth and holds the typed command (screen lines,
    STAR's Log.out, Salmon's cmd_info.json, the BAM headers), with the paths of
    the full files (raw_reads/ → fastq/, output folders under full/);
  * sizes of the files the full run did not keep (trimmed reads, BAM files),
    estimated from the 2,000,000-pair files, with a note that says so.
The 2,000,000-pair recordings: the four per-sample commands run for real on
the first read pairs of every other library, both kits (tubes 2–8 × Kit A/B =
14 libraries, cached in WORK/_keepers/; tube 1 always goes to Kit A and is the
trainee's own run). LIBRARIES_DIR in local.env is the dataset's fastq folder
(kitA/ and kitB/, app/tools/dataset-sim/make_reads.sh). Without LIBRARIES_DIR
and FULL_RUN no keeper run is written and the game says so at each station.
The result is `keepers` (step → library → run), fifteen libraries.

samtools (ADR-0021): `samtools view` (samtools 1.24, nf-core/rnaseq 3.27.0's
container) on the trainee's two BAM files: the header, the first records and
the number of records; the header of every keeper's BAM file (from its
2,000,000-pair BAM: a header does not depend on the reads after it), and the
real usage, version and error texts. Stored under `samtools`.

There is no practice MultiQC report any more (ADR-0020): the only MultiQC
report is the full run's (tools/pipeline-output).

The STAR genome index is NOT rebuilt (about 30 min and 32 GB of memory for the
human genome): its file listing and timed progress lines are read from an
existing index built by nf-core/rnaseq 3.27.0 (STAR 2.7.11b) from the same
genome and annotation; the set of lines STAR prints to the screen is checked
with a real `--runMode genomeGenerate` on a tiny random genome.

Local paths (reference files, the index, the cached FASTQ subsample) come from
a git-ignored file, tools/manual-capture/local.env (see local.env.example).
They are never written to the outputs: the script refuses to write a JSON that
contains a path from outside the work directory.

Usage (from app/; WORK is a scratch directory: about 40 GB with the 14 keeper libraries at 2,000,000 pairs):
    python3 -I tools/manual-capture/capture_manual.py WORK [--env FILE] [--mem 33g] [--only STEP,...]
Steps for --only: the ids of COMMANDS, plus mistakes3, versions3 and samtools (re-run samtools after star.align).

Outputs are generated files: never edit them by hand; change this script.
"""
from __future__ import annotations

import argparse
import datetime as dt
import gzip
import json
import os
import random
import re
import shutil
import subprocess
import sys
import time
import zipfile
from pathlib import Path

APP = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
SAMPLE = "HM27_sensitive_rep1"  # tube 1, its Kit A library: the practice files of the by-hand stations (app/tools/dataset-sim, ADR-0010)
READS = "raw_reads"  # the folder of the practice reads on the game's workstation
HOME = "/home/trainee/helix-station"  # the game's working directory

IMAGES = {
    "fastqc": "quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0",
    "trim_galore": "community.wave.seqera.io/library/trim-galore:2.3.0--6a38a479b4972363",
    "STAR": "community.wave.seqera.io/library/htslib_samtools_star_gawk:ae438e9a604351a4",
    "salmon": "community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9",
    # nf-core/rnaseq 3.27.0's samtools (SAMTOOLS_SORT, SAMTOOLS_INDEX, …): the BAM header step (ADR-0021)
    "samtools": "community.wave.seqera.io/library/htslib_samtools:1.24--d697cfb9dce007cd",
}

R1, R2 = f"{READS}/{SAMPLE}_1.fastq.gz", f"{READS}/{SAMPLE}_2.fastq.gz"
T1, T2 = f"trimmed/{SAMPLE}_1_val_1.fq.gz", f"trimmed/{SAMPLE}_2_val_2.fq.gz"
FA = "genome/GRCh38.primary_assembly.genome.fa"
GTF = "genome/gencode.v50.annotation.gtf"
TX = "genome/gencode.v50.transcripts.fa"

# FastQC reports shown in the game: the raw reads (FastQC), then the trimmed reads (Trim Galore --fastqc)
QC_ZIPS = [f"qc/{SAMPLE}_1_fastqc.zip", f"qc/{SAMPLE}_2_fastqc.zip", T1.replace(".fq.gz", "_fastqc.zip"), T2.replace(".fq.gz", "_fastqc.zip")]

# The per-sample steps a keeper repeats on the full files (ADR-0020, ADR-0021; the game's list: shared/src/terminal/keepers.ts).
KEEPER_STEPS = ("fastqc.run", "trimgalore.run", "star.align", "salmon.quant")
# 7 other tubes × 2 kits at 2,000,000 pairs (WORK/_keepers): whichever tube split the class has, its libraries are among these
KEEPER_LIBRARIES = 14
# The keepers' files keep less text than the trainee's (manual_runs.json is part of the game's download);
# small enough for STAR's Log.final.out and Salmon's meta_info.json to be kept whole
KEEPER_TEXT_LIMIT, KEEPER_HEAD_BYTES = 2400, 1200
# How many records of the trainee's BAM files `samtools view` shows (more than the screen's 50 lines: shell.ts)
SAMTOOLS_RECORDS = 60

# ADR-0021: the keepers' commands read the full files in fastq/ and write under full/. Applied once to text recorded
# at 2,000,000 pairs (screen lines, Log.out, cmd_info.json, BAM headers); the game's keeperCommand does the same.
PATH_EDITS = [
    (re.compile(r"(?<![\w-])(\./)?raw_reads/"), r"\1fastq/"),
    (re.compile(r"(?<![\w-])(\./)?(qc|trimmed|aligned|quant)/"), r"\1full/\2/"),
    (re.compile(r"(--outdir|--output_dir)(\s+|=)(qc|trimmed)(?![\w./-])"), r"\1\2full/\3"),
    # (until 2026-12-01 a fourth edit renamed star_index to index/star, the station's ready-made index; the trainees now
    # build star_index themselves and align with it, instructor's notes part 4, so the 2,000,000-pair runs need no edit)
]


def edit_paths(text: str) -> str:
    for rx, rep in PATH_EDITS:
        text = rx.sub(rep, text)
    return text


def subsample(src: Path, dst: Path, pairs: int) -> int:
    """The first `pairs` reads of a FASTQ file, as the practice file holds the first read pairs of tube 1's library."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_name(dst.name + ".part")
    lines = 0
    with gzip.open(src, "rt") as f, gzip.open(tmp, "wt") as out:
        for line in f:
            if lines >= pairs * 4:
                break
            out.write(line)
            lines += 1
    tmp.rename(dst)
    return lines // 4

# The commands the game teaches (requirements: packages/content/data/terminal.yaml).
COMMANDS = {
    "fastqc.run": f"fastqc --outdir qc {R1} {R2}",
    # --fastqc: Trim Galore 2.3.0 checks the trimmed reads itself (built-in engine, FastQC 0.12.1 report format)
    # the adapter is named on the command line (instructor's decision, 2026-11-24): AGATCGGAAGAGC, the sequence the
    # trainees saw in the read-through scene; without --adapter Trim Galore detects the same one
    "trimgalore.run": f"trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC --output_dir trimmed {R1} {R2}",
    "star.index": f"STAR --runMode genomeGenerate --genomeDir star_index --genomeFastaFiles {FA} --sjdbGTFfile {GTF} --runThreadN 12",
    # star_index: the index the trainee builds with the command above (instructor's notes part 4, 2026-12-01; until then
    # the station's ready-made index/star, ADR-0021 How 7), so Log.out and the BAM's @PG line show the folder they typed
    "star.align": f"STAR --genomeDir star_index --readFilesIn {T1} {T2} --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix aligned/{SAMPLE}. --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM",
    "salmon.index": f"salmon index --transcripts {TX} --index salmon_index --kmerLen 31 --threads 8",
    "salmon.strand": f"salmon quant --index salmon_index --libType A --mates1 {T1} --mates2 {T2} --skipQuant --output strandcheck",
    # no --targets (instructor's decision, 2026-12-02, ADR-0026 H): counting from STAR's BAM needs only the alignments;
    # Salmon 2.7.0 makes -t optional in alignment mode, and on this BAM quant.sf is byte-identical without the FASTA,
    # with GENCODE's (long names that match none of the BAM's, F-TOOL-009) and with a copy whose names match (F-TOOL-015)
    "salmon.quant": f"salmon quant --alignments aligned/{SAMPLE}.Aligned.toTranscriptome.out.bam --libType A --threads 8 --output quant/{SAMPLE}",
}

# Mistakes whose real error text the game shows. {x} marks the offending value.
MISTAKES = {
    "fastqc.nodir": ("fastqc", "fastqc --outdir XDIRX {R1} {R2}", "XDIRX"),
    "fastqc.nofile": ("fastqc", "mkdir -p qc_tmp && fastqc --outdir qc_tmp raw_reads/XFILEX", "raw_reads/XFILEX"),
    "fastqc.unknown": ("fastqc", "fastqc --XOPTX 2 {R1}", "--XOPTX"),
    "trimgalore.nofile": ("trim_galore", "trim_galore --paired --output_dir trim_tmp raw_reads/XFILEX {R2}", "raw_reads/XFILEX"),
    "trim_galore.unknown": ("trim_galore", "trim_galore --XOPTX {R1} {R2}", "--XOPTX"),
    "STAR.unknown": ("STAR", "STAR --XOPTX 8", "XOPTX"),
    "star.nofasta": ("STAR", "mkdir -p idx_tmp && cd idx_tmp && STAR --runMode genomeGenerate --genomeDir out --genomeFastaFiles XFILEX --runThreadN 2", "XFILEX"),
    "star.nogtf": ("STAR", "cd _toy && STAR --runMode genomeGenerate --genomeDir idx_tmp --genomeFastaFiles toy.fa --sjdbGTFfile XFILEX --genomeSAindexNbases 6 --runThreadN 2", "XFILEX"),
    "star.noreads": ("STAR", "cd _toy && STAR --genomeDir idx --readFilesIn XFILEX ../{T2} --readFilesCommand zcat --runThreadN 2", "XFILEX"),
    "star.noindex": ("STAR", "mkdir -p noidx_tmp && cd noidx_tmp && STAR --genomeDir XDIRX --readFilesIn ../{T1} ../{T2} --readFilesCommand zcat --runThreadN 2", "XDIRX"),
    "salmon.unknown": ("salmon", "salmon quant --XOPTX", "--XOPTX"),
    "salmon.nofile": ("salmon", "salmon index --transcripts XFILEX --index sidx_tmp", "XFILEX"),
    "salmon.noindex": ("salmon", "salmon quant --index XDIRX --libType A --mates1 {T1} --mates2 {T2} --skipQuant --output strand_tmp", "XDIRX"),
}

TEXT_LIMIT = 6000  # bytes of a text file kept in full
HEAD_LINES = 30
HEAD_BYTES = 4000  # at most this much of a longer text file
LINE_MAX = 400


def read_env(path: Path) -> dict[str, str]:
    if not path.exists():
        sys.exit(f"{path} is missing: copy local.env.example and fill in your local paths.")
    env = {}
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            v = re.sub(r"\s+#.*$", "", v)  # inline comments, as in local.env.example
            env[k.strip()] = v.strip().strip('"')
    return env


class Runner:
    def __init__(self, work: Path, env: dict[str, str], mem: str):
        self.work, self.env, self.mem = work, env, mem
        self.cache = work / "_capture"
        self.cache.mkdir(parents=True, exist_ok=True)

    def docker(self, tool: str, command: str, mounts: list[tuple[str, str]] = (), mem: str | None = None, threads: int = 12, tty: bool = False) -> tuple[list[str], float, int]:
        cmd = ["docker", "run", "--rm", "-u", f"{os.getuid()}:{os.getgid()}", "--cpus", str(threads), "-e", "HOME=/tmp", "-e", "TERM=dumb", "-v", f"{self.work}:/w", "-w", "/w"]
        if tty:  # a terminal on stdin, as when a person types the command (samtools view alone then prints its usage)
            cmd.insert(2, "-t")
        if mem:
            cmd += ["--memory", mem, "--memory-swap", mem]
        for host, inside in mounts:
            cmd += ["-v", f"{host}:/w/{inside}:ro"]
        cmd += [IMAGES[tool], "bash", "-c", command]
        t0 = time.time()
        p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
        return clean(p.stdout), time.time() - t0, p.returncode


def clean(text: str) -> list[str]:
    """Terminal text as a person would see it: last state of lines redrawn with \\r, no colour codes."""
    text = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]", "", text)
    lines = []
    for raw in text.split("\n"):
        parts = [p for p in raw.split("\r") if p != ""]
        lines.append(parts[-1].rstrip() if parts else "")
    while lines and lines[-1] == "":
        lines.pop()
    return [ln.replace("/w/", HOME + "/") for ln in lines]


def head_note(kept: int, data: str) -> str:
    """The note of a text file loaded only in part. Lines are counted as a reader would: a last line without a
    newline still counts (refseq_offsets.json is one long line with none, and was reported as having 0 lines)."""
    total = data.count("\n") + (0 if data.endswith("\n") or not data else 1)
    if total <= 1:
        return "this file is one long line; only its start is loaded in the game"
    return f"only the first {kept} lines of this file are loaded in the game; the real file has {total:,} lines"


def manifest(work: Path, roots: list[str], head: dict[str, int] | None = None, text_limit: int = TEXT_LIMIT, head_bytes: int = HEAD_BYTES) -> list[dict]:
    """Files under the given directories/paths: name, real size, and text for small text files."""
    out = []
    paths: list[Path] = []
    for r in roots:
        p = work / r
        if p.is_dir():
            paths += sorted(q for q in p.rglob("*") if q.is_file())
        elif p.exists():
            paths.append(p)
    for p in paths:
        rel = p.relative_to(work).as_posix()
        entry: dict = {"path": rel, "size": p.stat().st_size}
        if rel.endswith(".gz"):
            entry["gz"] = True
        if is_text(p):
            data = p.read_bytes()
            if len(data) <= text_limit:
                entry["text"] = data.decode("utf-8", "replace").replace("/w/", HOME + "/")
            else:
                n = (head or {}).get(p.name, HEAD_LINES)
                lines = data.decode("utf-8", "replace").split("\n")
                kept: list[str] = []
                for ln in lines[:n]:
                    if sum(len(k) + 1 for k in kept) + min(len(ln), LINE_MAX) > head_bytes:
                        break
                    kept.append(ln if len(ln) <= LINE_MAX else ln[:LINE_MAX] + " …")
                entry["text"] = "\n".join(kept) + "\n"
                entry["note"] = head_note(len(kept), data.decode("utf-8", "replace"))
        out.append(entry)
    return out


def is_text(p: Path) -> bool:
    if p.suffix in {".gz", ".bam", ".zip", ".bin", ".ssi", ".mphf", ".ctab", ".ectab", ".rad", ".html", ".png"} or p.name in {"Genome", "SA", "SAindex"}:
        return False
    try:
        chunk = p.open("rb").read(4096)
    except OSError:
        return False
    return b"\x00" not in chunk


def fastq_head(path: Path, reads: int) -> str:
    out = []
    with gzip.open(path, "rt") as f:
        for i, line in enumerate(f):
            if i >= reads * 4:
                break
            out.append(line.rstrip("\n"))
    return "\n".join(out) + "\n"


def count_reads(path: Path) -> int:
    n = 0
    with gzip.open(path, "rb") as f:
        for _ in f:
            n += 1
    return n // 4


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
    return {"modules": modules, "basic": basic}


# ---------------------------------------------------------------- the keepers' full-depth records (ADR-0021)

def text_entry(rel: str, data: str, size: int | None = None, head_n: int = HEAD_LINES, text_limit: int = KEEPER_TEXT_LIMIT, head_bytes: int = KEEPER_HEAD_BYTES) -> dict:
    """A text file as manifest() stores it, from text already in hand (edited, or read from the full run)."""
    data = data.replace("/w/", HOME + "/")
    raw = data.encode()
    entry: dict = {"path": rel, "size": len(raw) if size is None else size}
    if len(raw) <= text_limit:
        entry["text"] = data
        return entry
    lines = data.split("\n")
    kept: list[str] = []
    for ln in lines[:head_n]:
        if sum(len(k) + 1 for k in kept) + min(len(ln), LINE_MAX) > head_bytes:
            break
        kept.append(ln if len(ln) <= LINE_MAX else ln[:LINE_MAX] + " …")
    entry["text"] = "\n".join(kept) + "\n"
    entry["note"] = head_note(len(kept), data)
    return entry


def estimated(rel: str, size_2m: int, ratio: float, what: str, gz: bool = False) -> dict:
    """A file the full run did not keep: its size scaled from the 2,000,000-pair file (ADR-0021, How 4)."""
    entry: dict = {"path": rel, "size": round(size_2m * ratio)}
    if gz:
        entry["gz"] = True
    entry["note"] = f"the size of this file is an estimate: the full run did not keep it, so it is the size of the same file made from 2,000,000 read pairs, scaled to the {what} of the full file"
    return entry


def timeline_seconds(results: Path) -> dict[tuple[str, str], float]:
    """Run time of each task of the full run, from Nextflow's execution timeline: (process, sample) → seconds."""
    html = next(results.glob("pipeline_info/execution_timeline_*.html")).read_text()
    i = html.index("window.data =") + len("window.data =")
    data, _ = json.JSONDecoder().raw_decode(html[i:].lstrip())
    out: dict[tuple[str, str], float] = {}
    for p in data["processes"]:
        m = re.match(r"^.*:([A-Z_0-9]+) \((.+)\)$", p["label"])
        if m and len(p["times"]) > 1:  # [submitted, running, finishing]
            t = p["times"][1]
            out.setdefault((m.group(1), m.group(2)), round((t["ending_time"] - t["starting_time"]) / 1000, 1))
    return out


def trim_numbers(txt: str) -> dict:
    """The numbers of a Trim Galore 2.3.0 trimming report (.txt)."""
    def num(pattern: str) -> int:
        m = re.search(pattern, txt, re.M)
        if not m:
            sys.exit(f"trimming report: no match for {pattern!r}")
        return int(m.group(1).replace(",", ""))
    n = {
        "total": num(r"^Total reads processed:\s+([\d,]+)"),
        "adapters": num(r"^Reads with adapters:\s+([\d,]+)"),
        "adapters_pct": re.search(r"^Reads with adapters:\s+[\d,]+ \(([\d.]+%)\)", txt, re.M).group(1),
        "bp_total": num(r"^Total basepairs processed:\s+([\d,]+) bp"),
        "bp_quality": num(r"^Quality-trimmed:\s+([\d,]+) bp"),
        "bp_written": num(r"^Total written \(filtered\):\s+([\d,]+) bp"),
        "times": num(r"Trimmed: (\d+) times"),
        "too_short": num(r"shorter than the length cutoff of \d+ bp:\t(\d+)"),
        "too_long": num(r"longer than the upper length cutoff:\t(\d+)"),
        "too_many_n": num(r"too many N bases:\t(\d+)"),
        "lengths": {m.group(1): int(m.group(2)) for m in re.finditer(r"^(\d+)\t(\d+)\t[\d.]+\t\d+\t", txt, re.M)},
    }
    if "=== Paired-end validation ===" in txt:
        n["pairs"] = num(r"Number of sequence pairs analysed:\s+([\d,]+)")
        n["pairs_removed"] = num(r"at least one read was shorter than the length cutoff \([\d.]+%\):\s+([\d,]+)")
        n["pairs_removed_n"] = num(r"removed for N content \([\d.]+%\):\s+([\d,]+)")
        n["r1_unpaired"] = num(r"Unpaired read 1 kept:\s+([\d,]+)")
        n["r2_unpaired"] = num(r"Unpaired read 2 kept:\s+([\d,]+)")
    return n


def trim_json(j: dict, n: dict, pairs: dict | None) -> dict:
    """Trim Galore's JSON report with the numbers of a .txt report (`pairs`: the read 2 report's pair validation)."""
    j = json.loads(json.dumps(j))
    j["read_processing"].update(
        total_reads=n["total"], reads_with_adapter=n["adapters"], reads_written=n["total"] - n["too_short"],
        reads_too_short=n["too_short"], reads_too_long=n["too_long"], reads_too_many_n=n["too_many_n"],
    )
    # total_bp_written counts after the length filter, which the .txt does not give: the size only (not shipped)
    j["basepair_processing"].update(total_bp_processed=n["bp_total"], quality_trimmed_bp=n["bp_quality"], total_bp_written=n["bp_written"])
    j["adapter_trimming"][0].update(times_trimmed=n["times"], length_distribution=n["lengths"])
    if j.get("pair_validation") and pairs:
        j["pair_validation"].update(
            pairs_analyzed=pairs["pairs"], pairs_removed=pairs["pairs_removed"], pairs_removed_n=pairs["pairs_removed_n"],
            r1_unpaired=pairs["r1_unpaired"], r2_unpaired=pairs["r2_unpaired"],
        )
    return j


def trim_screen(lines: list[str], r1: dict, r2: dict) -> list[str]:
    """Trim Galore's screen summary with the numbers of the two reports, each number ending in the same column."""
    out, sec = [], None
    for ln in lines:
        if ln.startswith("=== Summary (Read 1)"):
            sec = r1
        elif ln.startswith(("=== Summary (Read 2)", "=== Paired-end validation")):
            sec = r2
        m = re.match(r"^(Total reads processed:|Reads with adapters:|Pairs analyzed:|Pairs removed:|Unpaired R1 kept:|Unpaired R2 kept:)(\s+)(\d+)( \([\d.]+%\))?$", ln)
        if m and sec is not None:
            label = m.group(1)
            value, pct = {
                "Total reads processed:": (sec["total"], None),
                "Reads with adapters:": (sec["adapters"], sec["adapters_pct"]),
                "Pairs analyzed:": (r2["pairs"], None),
                "Pairs removed:": (r2["pairs_removed"], f"{100 * r2['pairs_removed'] / r2['pairs']:.1f}%"),
                "Unpaired R1 kept:": (r2["r1_unpaired"], None),
                "Unpaired R2 kept:": (r2["r2_unpaired"], None),
            }[label]
            end = len(m.group(1)) + len(m.group(2)) + len(m.group(3))
            ln = label + " " * max(1, end - len(label) - len(str(value))) + str(value) + (f" ({pct})" if m.group(4) else "")
        out.append(ln)
    return out


ISO = re.compile(r"^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6})Z")
STAMP = re.compile(r"^([A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2}) ")


def salmon_counts(meta: dict) -> dict:
    """Aligned fragments, quantified fragments, equivalence classes and BAM records read, from Salmon's meta_info.json."""
    records = next((int(m.group(1)) for d in meta.get("diagnostics", []) for m in [re.search(r"\((\d+) records read\)", d.get("message", ""))] if m), None)
    return {"aligned": meta["num_processed"], "quantified": meta["num_mapped"], "eq": meta["num_eq_classes"], "records": records}


def salmon_screen(lines: list[str], c: dict, start: dt.datetime | None = None, end: dt.datetime | None = None) -> list[str]:
    """Salmon's screen lines with another run's counts; times spread linearly over that run's start and end."""
    stamps = [dt.datetime.fromisoformat(m.group(1)) for ln in lines for m in [ISO.match(ln)] if m]
    a, b = stamps[0], stamps[-1]
    scale = 1.0
    if start and end:
        start = start.replace(microsecond=a.microsecond)
        scale = (end.replace(microsecond=b.microsecond) - start).total_seconds() / max((b - a).total_seconds(), 1e-6)
    pct = lambda x, y: f"{100 * x / y:.2f}"
    out = []
    for ln in lines:
        m = ISO.match(ln)
        if m and start:
            t = start + (dt.datetime.fromisoformat(m.group(1)) - a) * scale
            ln = t.strftime("%Y-%m-%dT%H:%M:%S.%f") + ln[len(m.group(1)):]
            ln = re.sub(r"elapsed_s=([\d.]+)", lambda e: f"elapsed_s={float(e.group(1)) * scale:.9f}", ln)
        if c["records"] is not None:
            ln = re.sub(r"\(\d+ records read\)", f"({c['records']} records read)", ln)
        ln = re.sub(r"wrote \d+ / \d+ aligned fragments \([\d.]+%\)", f"wrote {c['aligned']} / {c['aligned']} aligned fragments (100.00%)", ln)
        ln = re.sub(r"mapped \d+ / \d+ fragments from RAD", f"mapped {c['quantified']} / {c['aligned']} fragments from RAD", ln)
        ln = re.sub(
            r"\d+ fragments from intermediate RAD, \d+ quantified \([\d.]+%\); \d+ equivalence classes",
            f"{c['aligned']} fragments from intermediate RAD, {c['quantified']} quantified ({pct(c['quantified'], c['aligned'])}%); {c['eq']} equivalence classes",
            ln,
        )
        out.append(ln)
    return out


def star_final(text: str) -> dict:
    def field(name: str) -> str:
        m = re.search(rf"^\s*{re.escape(name)} \|\t(.+)$", text, re.M)
        if not m:
            sys.exit(f"Log.final.out: no {name!r}")
        return m.group(1).strip()
    return {"job": field("Started job on"), "mapping": field("Started mapping on"), "finished": field("Finished on"), "reads": int(field("Number of input reads"))}


def star_time(s: str) -> dt.datetime:
    return dt.datetime.strptime("2026 " + s, "%Y %b %d %H:%M:%S")


def full_keeper_runs(step: str, s: str, kit: str, res: Path, two: Path, two_run: dict, tl: dict, cmd: str) -> dict:
    """
    One keeper run on the full files of library (s, kit), assembled from the full run's results `res` and the
    2,000,000-pair recording of the same command (`two`: its work folder; `two_run`: its cached screen and time).
    """
    edited = [edit_paths(ln) for ln in two_run["output"]]
    run: dict = {"command": edit_paths(cmd), "output": edited, "seconds": two_run["seconds"]}
    files: list[dict] = []
    if step == "fastqc.run":
        run["seconds"] = tl.get(("FASTQC", s), run["seconds"])
        for mate in (1, 2):
            for ext in ("html", "zip"):
                src = res / f"fastqc/raw/{s}_raw_{mate}_fastqc.{ext}"
                # the pipeline's names carry "_raw"; the HTML holds the input's name, 4 bytes shorter here each time
                size = src.stat().st_size - (4 * src.read_bytes().count(f"{s}_raw_".encode()) if ext == "html" else 0)
                files.append({"path": f"full/qc/{s}_{mate}_fastqc.{ext}", "size": size})
    elif step == "trimgalore.run":
        run["seconds"] = tl.get(("TRIMGALORE", s), run["seconds"])
        rep = {m: (res / f"trimgalore/{s}_trimmed_{m}.fastq.gz_trimming_report.txt").read_text() for m in (1, 2)}
        rep = {m: re.sub(rf"{re.escape(s)}_trimmed_([12])\.fastq\.gz", rf"{s}_\1.fastq.gz", t) for m, t in rep.items()}
        full_n = {m: trim_numbers(t) for m, t in rep.items()}
        two_rep = {m: (two / f"trimmed/{s}_{m}.fastq.gz_trimming_report.txt").read_text() for m in (1, 2)}
        two_n = {m: trim_numbers(t) for m, t in two_rep.items()}
        # the parsers and the screen rewrite reproduce the 2,000,000-pair run exactly, then take the full run's numbers
        if trim_screen(two_run["output"], two_n[1], two_n[2]) != two_run["output"]:
            sys.exit(f"{s}.kit{kit}: Trim Galore's screen summary changed format")
        run["output"] = trim_screen(edited, full_n[1], full_n[2])
        written = {k: n["pairs"] - n["pairs_removed"] for k, n in (("full", full_n[2]), ("two", two_n[2]))}
        for m in (1, 2):
            jpath = two / f"trimmed/{s}_{m}.fastq.gz_trimming_report.json"
            jraw = jpath.read_text()
            j2 = json.loads(jraw)
            check = trim_json(j2, two_n[m], two_n[2])
            check["basepair_processing"]["total_bp_written"] = j2["basepair_processing"]["total_bp_written"]
            if check != j2:
                sys.exit(f"{s}.kit{kit}: Trim Galore's JSON report no longer matches its .txt report")
            jfull = trim_json(j2, full_n[m], full_n[2])
            jfull["command_line"] = edit_paths(jfull["command_line"])
            dump = lambda x: json.dumps(x, indent=2, ensure_ascii=False)
            size = len(edit_paths(jraw).encode()) + len(dump(jfull).encode()) - len(dump({**j2, "command_line": jfull["command_line"]}).encode())
            jentry = text_entry(f"full/trimmed/{s}_{m}.fastq.gz_trimming_report.json", edit_paths(jraw), size=size)
            if "note" not in jentry or str(two_n[m]["total"]) in jentry["text"]:
                sys.exit(f"{s}.kit{kit}: the JSON report's loaded lines would show 2,000,000-pair numbers")
            files.append(jentry)
            files.append(text_entry(f"full/trimmed/{s}_{m}.fastq.gz_trimming_report.txt", rep[m], head_n=40))
            val = f"{s}_{m}_val_{m}"
            files.append(estimated(f"full/trimmed/{val}.fq.gz", (two / f"trimmed/{val}.fq.gz").stat().st_size, written["full"] / written["two"], "read pairs", gz=True))
            for ext in ("html", "zip"):
                src = res / f"fastqc/trim/{s}_trimmed_{m}_val_{m}_fastqc.{ext}"
                size = src.stat().st_size - (8 * src.read_bytes().count(f"{s}_trimmed_".encode()) if ext == "html" else 0)
                files.append({"path": f"full/trimmed/{val}_fastqc.{ext}", "size": size})
    elif step == "star.align":
        final_text = (res / f"star_salmon/log/{s}.Log.final.out").read_text()
        fin = star_final(final_text)
        two_final = star_final((two / f"aligned/{s}.Log.final.out").read_text())
        log = (res / f"star_salmon/log/{s}.Log.out").read_text(errors="replace").split("\n")
        mapped = next((m.group(1) for ln in log for m in [re.match(r"^(\w{3} \d\d \d\d:\d\d:\d\d) \.\.\.\.\. finished mapping", ln)] if m), fin["finished"])
        msgs = [STAMP.sub("", ln) for ln in edited if STAMP.match(ln)]
        expect = ["..... started STAR run", "..... loading genome", "..... started mapping", "..... finished mapping", "..... finished successfully"]
        if msgs != expect:
            sys.exit(f"{s}.kit{kit}: STAR's screen lines changed: {msgs}")
        # one mapping pass on the screen: the full run's job start, then its (second, final) mapping pass, as in Log.final.out
        times = [fin["job"], fin["job"], fin["mapping"], mapped, fin["finished"]]
        run["output"] = [ln for ln in edited if not STAMP.match(ln)] + [f"{t} {m}" for t, m in zip(times, expect)]
        run["seconds"] = (star_time(fin["finished"]) - star_time(fin["job"])).total_seconds()
        ratio = fin["reads"] / two_final["reads"]
        for name in ("Aligned.out.bam", "Aligned.toTranscriptome.out.bam"):
            files.append(estimated(f"full/aligned/{s}.{name}", (two / f"aligned/{s}.{name}").stat().st_size, ratio, "read pairs"))
        files.append(text_entry(f"full/aligned/{s}.Log.final.out", final_text))
        files.append(text_entry(f"full/aligned/{s}.Log.out", edit_paths((two / f"aligned/{s}.Log.out").read_text(errors="replace"))))
        # the pipeline mapped twice (two-pass mode): its progress lines of the final pass, as for one pass
        prog = (res / f"star_salmon/log/{s}.Log.progress.out").read_text().split("\n")
        cut = next((i for i, ln in enumerate(prog) if "Finished 1st pass mapping" in ln), None)
        body = [ln for ln in (prog[cut + 1 :] if cut is not None else prog[2:]) if ln and "pass mapping" not in ln]
        files.append(text_entry(f"full/aligned/{s}.Log.progress.out", "\n".join(prog[:2] + body) + "\n"))
        files.append(text_entry(f"full/aligned/{s}.SJ.out.tab", (res / f"star_salmon/log/{s}.SJ.out.tab").read_text(), head_n=12))
    elif step == "salmon.quant":
        q = res / f"star_salmon/{s}"
        meta = json.loads((q / "aux_info/meta_info.json").read_text())
        two_meta = json.loads((two / f"quant/{s}/aux_info/meta_info.json").read_text())
        log = (q / "logs/salmon_quant.log").read_text()
        when = lambda key: dt.datetime.strptime(re.search(rf"^{key}:\s+(.+)$", log, re.M).group(1).strip(), "%a %b %d %H:%M:%S %Y")
        if salmon_screen(two_run["output"], salmon_counts(two_meta)) != two_run["output"]:
            sys.exit(f"{s}.kit{kit}: Salmon's screen lines changed format")
        run["output"] = salmon_screen(edited, salmon_counts(meta), when("start"), when("end"))
        run["seconds"] = (when("end") - when("start")).total_seconds()
        if "library type: ISR" not in log:
            sys.exit(f"{s}.kit{kit}: the full run's salmon_quant.log has no 'library type: ISR' line")
        typed = {
            "cmd_info.json": edit_paths((two / f"quant/{s}/cmd_info.json").read_text()),  # the typed command (instructor, 2026-11-26)
            "logs/salmon_quant.log": log.replace("library type: ISR", "library type: A"),  # what --libType A prints
        }
        heads = {"quant.sf": 25}
        for p in sorted(x for x in q.rglob("*") if x.is_file() and x.name != "quant.genes.sf"):  # the typed command has no -g
            rel = p.relative_to(q).as_posix()
            out = f"full/quant/{s}/{rel}"
            if rel in typed:
                files.append(text_entry(out, typed[rel]))
            elif is_text(p):
                files.append(text_entry(out, p.read_text(errors="replace"), head_n=heads.get(p.name, HEAD_LINES)))
            else:
                files.append({"path": out, "size": p.stat().st_size, **({"gz": True} if rel.endswith(".gz") else {})})
    run["files"] = files
    return run


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("work", type=Path)
    ap.add_argument("--env", type=Path, default=HERE / "local.env")
    ap.add_argument("--app", type=Path, default=APP, help="write the outputs under this folder instead of the app (staging)")
    ap.add_argument("--mem", default="40g", help="memory cap of the STAR alignment container")
    ap.add_argument("--only", default="", help="comma-separated step ids to (re)run; others are reused from WORK/_capture (the keepers' 2,000,000-pair runs are only run when missing)")
    args = ap.parse_args()
    work = args.work.resolve()
    env = read_env(args.env)
    work.mkdir(parents=True, exist_ok=True)
    R = Runner(work, env, args.mem)
    only = {s for s in args.only.split(",") if s}

    # ---- inputs: the practice read pairs
    (work / READS).mkdir(exist_ok=True)
    for src, dst in ((env["FASTQ1"], R1), (env["FASTQ2"], R2)):
        if not (work / dst).exists():
            shutil.copyfile(src, work / dst)
    pairs = count_reads(work / R1)
    assert pairs == count_reads(work / R2), "the two practice files must hold the same number of reads"
    for d in ("genome", "star_index"):  # mount points
        (work / d).mkdir(parents=True, exist_ok=True)
    ref_mounts = [(env["GTF"], GTF), (env["TRANSCRIPTS_FA"], TX)]

    def cached(step: str, fn, runner: Runner | None = None):
        runner = runner or R
        f = runner.cache / f"{step}.json"
        if f.exists() and (step not in only or runner is not R):
            return json.loads(f.read_text())
        print(f"[capture] {step}{'' if runner is R else ' · ' + runner.work.name} …", flush=True)
        res = fn()
        f.write_text(json.dumps(res))
        return res

    runs: dict[str, dict] = {}
    # how each per-sample step is run (the trainee's and the keepers'): tool, output folders, and docker options
    plan = {
        "fastqc.run": dict(tool="fastqc", roots=["qc"], pre="mkdir qc", threads=2),
        "trimgalore.run": dict(tool="trim_galore", roots=["trimmed"], threads=8),
        "star.align": dict(tool="STAR", roots=["aligned"], mounts=[(env["STAR_INDEX"], "star_index")], mem=args.mem, threads=12, head={"SJ.out.tab": 12}),
        "salmon.quant": dict(tool="salmon", roots=["quant"], threads=8, head={"quant.sf": 25}),  # reads only STAR's BAM
    }

    def run_step(step: str, tool: str, roots: list[str], pre: str = "", mounts=(), mem=None, threads=12, head=None, runner: Runner | None = None, command: str | None = None) -> dict:
        runner = runner or R
        command = command or COMMANDS[step]
        def go():
            for r in roots:
                shutil.rmtree(runner.work / r, ignore_errors=True)
            out, secs, code = runner.docker(tool, (pre + " && " if pre else "") + command, mounts=mounts, mem=mem, threads=threads)
            if code != 0:
                sys.exit(f"{step} failed ({code}) in {runner.work.name}:\n" + "\n".join(out[-30:]))
            return {"command": command, "output": out, "seconds": round(secs, 1)}
        res = cached(step, go, runner)
        # always from the files on disk; the keepers' with less text
        limits = {} if runner is R else {"text_limit": KEEPER_TEXT_LIMIT, "head_bytes": KEEPER_HEAD_BYTES}
        res["files"] = manifest(runner.work, roots, head, **limits)
        return res

    # ---- 1. FastQC, 2. Trim Galore
    runs["fastqc.run"] = run_step("fastqc.run", **plan["fastqc.run"])
    runs["trimgalore.run"] = run_step("trimgalore.run", **plan["trimgalore.run"])

    # ---- 3. STAR index: listing + timed progress lines of the existing full-size index
    def star_index():
        # which lines does STAR print to the screen? real genomeGenerate on a tiny random genome
        toy = work / "_toy"
        shutil.rmtree(toy, ignore_errors=True)
        toy.mkdir()
        rng = random.Random(2026)
        seq = "".join(rng.choice("ACGT") for _ in range(20000))
        (toy / "toy.fa").write_text(">toy\n" + "\n".join(seq[i : i + 60] for i in range(0, len(seq), 60)) + "\n")
        (toy / "toy.gtf").write_text(
            'toy\tsim\texon\t1001\t1500\t.\t+\t.\tgene_id "g1"; transcript_id "t1";\n'
            'toy\tsim\texon\t3001\t3500\t.\t+\t.\tgene_id "g1"; transcript_id "t1";\n'
        )
        out, _, code = R.docker("STAR", "cd _toy && STAR --runMode genomeGenerate --genomeDir idx --genomeFastaFiles toy.fa --sjdbGTFfile toy.gtf --sjdbOverhang 62 --genomeSAindexNbases 6 --runThreadN 2", threads=2)
        if code != 0:
            sys.exit("toy genomeGenerate failed:\n" + "\n".join(out))
        stamp = re.compile(r"^[A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2} ")
        screen_msgs = [stamp.sub("", ln) for ln in out if stamp.match(ln)]
        banner = [ln for ln in out if "STAR version" in ln]
        # the same messages, with the real times of the full-size build
        index = Path(env["STAR_INDEX"])
        log = (index / "Log.out").read_text(errors="replace").split("\n")
        timed = {}
        for ln in log:
            if stamp.match(ln):
                timed.setdefault(stamp.sub("", ln), ln)
        missing = [m for m in screen_msgs if m not in timed and "started STAR run" not in m]
        if missing:
            sys.exit(f"index Log.out lacks screen lines: {missing}")
        first = next(ln for ln in log if stamp.match(ln))
        lines = ["\t" + COMMANDS["star.index"].replace("STAR ", "/opt/conda/bin/STAR-avx2 ", 1)] + banner
        for m in screen_msgs:
            lines.append(timed.get(m) or first[:15] + " " + m)
        t = [dt.datetime.strptime("2026 " + ln[:15], "%Y %b %d %H:%M:%S") for ln in lines if stamp.match(ln)]
        threads = re.search(r"--runThreadN\s+(\d+)", (index / "genomeParameters.txt").read_text())
        junctions = next((ln for ln in log if ln.startswith("Total junctions:")), "")
        # every file but Genome, SA and SAindex is a text table (instructor's notes part 4: `cat` must not call them
        # binary); the small ones are kept whole, the big ones by their first lines, as manifest() does
        files = []
        for p in sorted(index.iterdir()):
            if not p.is_file() or p.name == "Log.out":
                continue
            rel = f"star_index/{p.name}"
            if not is_text(p):
                files.append({"path": rel, "size": p.stat().st_size})
                continue
            entry = text_entry(rel, p.read_text(errors="replace"), size=p.stat().st_size, head_n=12, text_limit=TEXT_LIMIT, head_bytes=HEAD_BYTES)
            if p.name == "genomeParameters.txt":
                entry["note"] = (
                    "this index was not built by your command but by nf-core/rnaseq 3.27.0 (see the note of the run), so its "
                    "first line records the pipeline's own command: its folder star/, 16 threads, a RAM limit, and its "
                    "filtered copy of the GTF"
                )
            files.append(entry)
        return {
            "command": COMMANDS["star.index"],
            "output": lines,
            "seconds": (t[-1] - t[0]).total_seconds(),
            "files": files,
            "threads": int(threads.group(1)) if threads else None,
            "junctions": int(junctions.split(":")[1]) if junctions else None,
        }

    runs["star.index"] = cached("star.index", star_index)
    if not (work / "_toy/idx/SA").exists():
        star_index()  # rebuild the tiny toy index used to record STAR's error messages

    # ---- 4. STAR alignment against that index (the only memory-hungry step)
    runs["star.align"] = run_step("star.align", **plan["star.align"])

    # ---- 5–7. Salmon: index of the transcripts, strandedness check, counting from STAR's transcriptome BAM
    runs["salmon.index"] = run_step("salmon.index", "salmon", ["salmon_index"], mounts=ref_mounts, threads=8)
    runs["salmon.strand"] = run_step("salmon.strand", "salmon", ["strandcheck"], mounts=ref_mounts, threads=8)
    runs["salmon.quant"] = run_step("salmon.quant", **plan["salmon.quant"])

    # ---- 8. the keepers run the per-sample commands on the full files of every tube (ADR-0020, ADR-0021)
    # 8a. the same commands at 2,000,000 read pairs on the other libraries: what does not depend on depth
    keepers: dict[str, dict[str, dict]] = {step: {} for step in KEEPER_STEPS}
    keeper_homes: dict[str, tuple[str, str, Path, Runner]] = {f"{SAMPLE}.kitA": (SAMPLE, "A", work, R)}  # tube 1: the trainee's own run
    libraries_dir = Path(env["LIBRARIES_DIR"]) if env.get("LIBRARIES_DIR") else None
    full_run = Path(env["FULL_RUN"]) if env.get("FULL_RUN") else None
    if libraries_dir is None or full_run is None:
        print("[capture] LIBRARIES_DIR or FULL_RUN is not set: no keeper runs written (the game says so at each station)", flush=True)
    else:
        found = sorted((fq.name[: -len("_1.fastq.gz")], fq.parent.name[-1]) for fq in libraries_dir.glob("kit[AB]/*_1.fastq.gz"))
        libraries = [(s, kit) for s, kit in found if s != SAMPLE]
        if len(libraries) != KEEPER_LIBRARIES:
            sys.exit(f"LIBRARIES_DIR: expected {KEEPER_LIBRARIES} libraries of the other tubes in kitA/ and kitB/, found {len(libraries)}")
        for s, kit in libraries:
            library = f"{s}.kit{kit}"
            home = work / "_keepers" / library
            for mate in (1, 2):
                rel = f"{READS}/{s}_{mate}.fastq.gz"
                if not (home / rel).exists() and subsample(libraries_dir / f"kit{kit}" / f"{s}_{mate}.fastq.gz", home / rel, pairs) != pairs:
                    sys.exit(f"{library}: fewer than {pairs:,} read pairs")
            for d in ("genome", "star_index"):  # mount points of the reference files and the index
                (home / d).mkdir(parents=True, exist_ok=True)
            keeper = Runner(home, env, args.mem)
            for step in KEEPER_STEPS:
                run_step(step, **plan[step], runner=keeper, command=COMMANDS[step].replace(SAMPLE, s))  # cached after the first time
            keeper_homes[library] = (s, kit, home, keeper)
        # 8b. assembled with the full run's outputs: fifteen libraries, tube 1 included
        timelines = {kit: timeline_seconds(full_run / f"kit{kit}/results") for kit in "AB"}
        for library, (s, kit, home, runner) in sorted(keeper_homes.items()):
            res = full_run / f"kit{kit}/results"
            if not (res / f"star_salmon/{s}/quant.sf").exists():
                sys.exit(f"FULL_RUN: no results for {library}")
            for step in KEEPER_STEPS:
                two_run = json.loads((runner.cache / f"{step}.json").read_text())
                keepers[step][library] = full_keeper_runs(step, s, kit, res, home, two_run, timelines[kit], COMMANDS[step].replace(SAMPLE, s))
        print(f"[capture] keepers: {len(keeper_homes)} libraries × {len(KEEPER_STEPS)} steps, full run", flush=True)

    # ---- 9. samtools view on the BAM files (ADR-0021, How 6)
    def samtools_rec():
        def sh(cmd: str, runner: Runner = R) -> list[str]:
            return runner.docker("samtools", cmd, threads=4)[0]
        bam = f"aligned/{SAMPLE}.Aligned.out.bam"
        txb = f"aligned/{SAMPLE}.Aligned.toTranscriptome.out.bam"
        header = sh(f"samtools view -H {bam}")
        sq = [ln for ln in header if ln.startswith("@SQ\t")]
        pg = [i for i, ln in enumerate(header) if ln.startswith("@PG\tID:samtools")]
        if len(pg) != 1 or not header[pg[0]].endswith(f"\tCL:samtools view -H {bam}"):
            sys.exit(f"samtools: unexpected @PG lines: {[header[i] for i in pg]}")
        pg_genome = header[pg[0]][: -len(f"samtools view -H {bam}")]
        def shape(lines: list[str]) -> list[str]:
            """The header without its @SQ lines (one {SQ} mark) and without samtools' own @PG line ({PG} mark)."""
            out: list[str] = []
            for ln in lines:
                if ln.startswith("@SQ\t"):
                    if "{SQ}" not in out:
                        out.append("{SQ}")
                elif ln.startswith("@PG\tID:samtools"):
                    out.append("{PG}")
                else:
                    out.append(ln)
            return out
        tx_head = sh(f"samtools view -H {txb} | head -n {SAMTOOLS_RECORDS}")
        tx_tail = sh(f"samtools view -H {txb} | tail -n 6")
        tx_lines = int(sh(f"samtools view -H {txb} | wc -l")[0])
        if not tx_tail[-1].startswith("@PG\tID:samtools") or not tx_tail[-1].endswith(f"\tCL:samtools view -H {txb}"):
            sys.exit(f"samtools: unexpected last line of the transcriptome header: {tx_tail[-1]}")
        pg_tx = tx_tail[-1][: -len(f"samtools view -H {txb}")]
        tx_md5 = sh(f"samtools view -H --no-PG {txb} | md5sum")[0].split()[0]
        records = {}
        for path in (bam, txb):
            records[path] = {"first": sh(f"samtools view {path} | head -n {SAMTOOLS_RECORDS}"), "count": int(sh(f"samtools view -c {path}")[0])}
        rec = {
            "version": sh("samtools --version"),
            "usage": sh("samtools"),
            # typed at a terminal, `samtools view` without a file prints its usage (without one it reads stdin)
            "view_usage": R.docker("samtools", "samtools view", threads=1, tty=True)[0],
            # real error texts; {x} marks the file name as typed
            "errors": {
                "missing": [ln.replace("no_such_file.bam", "{x}") for ln in sh("samtools view -H no_such_file.bam") if ln.strip()],
                "not_bam": [ln.replace(f"aligned/{SAMPLE}.Log.final.out", "{x}") for ln in sh(f"samtools view -H aligned/{SAMPLE}.Log.final.out") if ln.strip()],
            },
            "sq": sq,
            "pg": {"genome": pg_genome, "transcriptome": pg_tx},
            "transcriptome_header": {"head": tx_head, "tail": tx_tail[:-1], "lines": tx_lines - 1},
            "trainee": {"genome": shape(header)},
            "keepers": {},
            "records": records,
        }
        # the keepers' headers: from each library's 2,000,000-pair BAM, with the paths of the full files
        for library, (s, kit, home, runner) in sorted(keeper_homes.items()):
            kb = f"aligned/{s}.Aligned.out.bam"
            kh = sh(f"samtools view -H --no-PG {kb}", runner)
            if [ln for ln in kh if ln.startswith("@SQ\t")] != sq:
                sys.exit(f"samtools: {library}'s BAM has other reference sequences")
            if sh(f"samtools view -H --no-PG aligned/{s}.Aligned.toTranscriptome.out.bam | md5sum", runner)[0].split()[0] != tx_md5:
                sys.exit(f"samtools: {library}'s transcriptome BAM has another header")
            shaped = [edit_paths(ln) for ln in shape(kh)]
            at = max(i for i, ln in enumerate(shaped) if ln.startswith("@PG"))  # samtools adds its @PG line after the last one
            rec["keepers"][library] = {"genome": shaped[: at + 1] + ["{PG}"] + shaped[at + 1 :]}
        mine = rec["trainee"]["genome"]
        if mine[max(i for i, ln in enumerate(mine) if ln.startswith("@PG")) + 1] != "{PG}":
            sys.exit("samtools: its @PG line is not right after the last @PG line; the keepers' headers assume it is")
        return rec

    sam = cached("samtools", samtools_rec)

    # ---- real error messages of common mistakes
    def mistakes():
        out = {}
        for key, (tool, template, marker) in MISTAKES.items():
            cmd = template.format(R1=R1, R2=R2, T1=T1, T2=T2)
            lines, _, code = R.docker(tool, cmd, mounts=ref_mounts, threads=2)
            lines = [ln for ln in lines if ln.strip()]
            bare = marker.lstrip("-")
            if not any(bare.lower() in ln.lower() for ln in lines):
                sys.exit(f"mistake {key}: the tool's message does not name the offending value: {lines[:5]}")
            if code == 0:  # the tool only warned and carried on: keep the warning itself
                lines = [ln for ln in lines if bare.lower() in ln.lower()]
            # {x} = the value as typed, {xb} = without leading dashes, {xl} = lower-cased without dashes
            out[key] = [ln.replace(marker, "{x}").replace(bare, "{xb}").replace(bare.lower(), "{xl}") for ln in lines][:12]
        for tmp in ("qc_tmp", "trim_tmp", "idx_tmp", "noidx_tmp", "sidx_tmp", "strand_tmp", "_toy/idx_tmp"):
            shutil.rmtree(work / tmp, ignore_errors=True)
        for stray in (work / READS).glob("*_fastqc.*"):
            stray.unlink()
        return out

    errors = cached("mistakes3", mistakes)

    def version(tool: str) -> str:
        lines = [ln.strip() for ln in R.docker(tool, f"{tool} --version", threads=1)[0] if re.search(r"\d+\.\d+", ln)]
        return lines[0] if lines else tool

    versions = cached("versions3", lambda: {tool: version(tool) for tool in IMAGES})

    # ---- inputs shown in the game's file system
    inputs = [
        {"path": R1, "size": (work / R1).stat().st_size, "gz": True, "text": fastq_head(work / R1, 40), "lines": pairs * 4},
        {"path": R2, "size": (work / R2).stat().st_size, "gz": True, "text": fastq_head(work / R2, 40), "lines": pairs * 4},
        {"path": FA, "size": Path(env["GENOME_FA"]).stat().st_size},
        {"path": GTF, "size": Path(env["GTF"]).stat().st_size},
        {"path": TX, "size": Path(env["TRANSCRIPTS_FA"]).stat().st_size, "text": "".join(open(env["TRANSCRIPTS_FA"]).readline() for _ in range(12))},
    ]

    idx = runs["star.index"]
    idx["note"] = (
        f"Not re-run for the game: file sizes and times are those of the same index built by nf-core/rnaseq 3.27.0 "
        f"(STAR 2.7.11b, {idx.pop('threads')} threads, {round(idx['seconds'] / 60)} min), with {idx.pop('junctions'):,} annotated junctions from the GTF. "
        "The first line shows your command; the real build's own line had the pipeline's file names."
    )

    result = {
        "source": f"Real runs of the tools on the first {pairs:,} read pairs of the simulated library {SAMPLE} "
        "(reads simulated with rnaseq-readsim, app/tools/dataset-sim), GRCh38 primary assembly + GENCODE v50, "
        "in the containers listed under versions.",
        "date": dt.date.today().isoformat(),
        "generator": "app/tools/manual-capture/capture_manual.py",
        "sample": SAMPLE,
        "read_pairs": pairs,
        "versions": versions,
        "images": IMAGES,
        "inputs": inputs,
        "runs": {k: runs[k] for k in COMMANDS},
        "errors": errors,
        "fastqc": {Path(z).name.replace("_fastqc.zip", ""): fastqc_summary(work / z) for z in QC_ZIPS},
    }
    if all(keepers[step] for step in KEEPER_STEPS):
        result["keepers"] = keepers
    result["samtools"] = sam
    text = json.dumps(result, indent=1, ensure_ascii=False)
    # never leak a local path (reference folders, the index, home directories)
    forbidden = {str(Path(v).parent) for v in env.values()} | {str(work), str(Path.home())}
    leaked = [f for f in forbidden if f and f != "/" and f in text]
    if leaked or re.search(r"/(mnt|media|Users)/", text):
        sys.exit(f"refusing to write: local paths found in the output ({len(leaked)} patterns)")
    out = args.app / "packages/content/data/manual/manual_runs.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text + "\n")
    pub = args.app / "packages/client/public/data/fastqc/manual"
    pub.mkdir(parents=True, exist_ok=True)
    for z in QC_ZIPS:
        html = z.replace("_fastqc.zip", "_fastqc.html")
        shutil.copyfile(work / html, pub / Path(html).name)
    print(f"[capture] wrote {out.relative_to(args.app)} ({len(text) // 1000} kB) and {len(QC_ZIPS)} FastQC reports")


if __name__ == "__main__":
    main()
