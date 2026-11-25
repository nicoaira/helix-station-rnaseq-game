#!/usr/bin/env python3
"""
Real output for the game's manual tool runs (ADR-0007) — no hand-made numbers.

Runs, for real and with the exact commands the game teaches, each default tool
of nf-core/rnaseq 3.27.0 on a small practice file: the first 200,000 read
pairs of one simulated library (tube 1, HM27_sensitive_rep1, made with Kit A; app/tools/dataset-sim).
Tools run in containers:

    FastQC 0.12.1 · Trim Galore 2.3.0 · STAR 2.7.11b · Salmon 2.7.0

It records what each tool printed, how long it took and which files it wrote
(names, sizes, and the text of the small ones), plus the real error messages of
common mistakes, and writes

    packages/content/data/manual/manual_runs.json
    packages/client/public/data/fastqc/manual/<sample>_<mate>_fastqc.html
    packages/client/public/data/multiqc/practice.html

The STAR genome index is NOT rebuilt (about 30 min and 32 GB of memory for the
human genome): its file listing and timed progress lines are read from an
existing index built by nf-core/rnaseq 3.27.0 (STAR 2.7.11b) from the same
genome and annotation; the set of lines STAR prints to the screen is checked
with a real `--runMode genomeGenerate` on a tiny random genome.

Local paths (reference files, the index, the cached FASTQ subsample) come from
a git-ignored file, tools/manual-capture/local.env (see local.env.example).
They are never written to the outputs: the script refuses to write a JSON that
contains a path from outside the work directory.

Usage (from app/; WORK is a scratch directory, about 3 GB):
    python3 -I tools/manual-capture/capture_manual.py WORK [--env FILE] [--mem 33g] [--only STEP,...]
    python3 -I tools/manual-capture/capture_manual.py WORK --multiqc-only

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
import tempfile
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
}
MULTIQC_IMAGE = "community.wave.seqera.io/library/multiqc:1.35--c17fb751507e9dfc"

R1, R2 = f"{READS}/{SAMPLE}_1.fastq.gz", f"{READS}/{SAMPLE}_2.fastq.gz"
T1, T2 = f"trimmed/{SAMPLE}_1_val_1.fq.gz", f"trimmed/{SAMPLE}_2_val_2.fq.gz"
FA = "genome/GRCh38.primary_assembly.genome.fa"
GTF = "genome/gencode.v50.annotation.gtf"
TX = "genome/gencode.v50.transcripts.fa"

# FastQC reports shown in the game: the raw reads (FastQC), then the trimmed reads (Trim Galore --fastqc)
QC_ZIPS = [f"qc/{SAMPLE}_1_fastqc.zip", f"qc/{SAMPLE}_2_fastqc.zip", T1.replace(".fq.gz", "_fastqc.zip"), T2.replace(".fq.gz", "_fastqc.zip")]


def capture_multiqc(work: Path, app: Path) -> None:
    """Aggregate the exact reports produced at the manual stations."""
    inputs = [
        *QC_ZIPS,
        *[f"trimmed/{SAMPLE}_{mate}.fastq.gz_trimming_report.json" for mate in (1, 2)],
        f"aligned/{SAMPLE}.Log.final.out",
        f"quant/{SAMPLE}/aux_info/meta_info.json",
        f"quant/{SAMPLE}/cmd_info.json",
    ]
    with tempfile.TemporaryDirectory(prefix="ttt-practice-multiqc-") as temp:
        stage = Path(temp)
        for name in inputs:
            target = stage / "input" / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(work / name, target)
        subprocess.run([
            "docker", "run", "--rm", "--network", "none", "-u", f"{os.getuid()}:{os.getgid()}",
            "-e", "HOME=/tmp", "-v", f"{stage}:/report", "-w", "/report",
            MULTIQC_IMAGE, "multiqc", "input", "--outdir", ".", "--filename", "practice.html",
            "--title", "Manual practice run", "--module", "fastqc", "--module", "trim_galore", "--module", "star", "--module", "salmon",
            "--require-logs", "--no-data-dir", "--no-ansi", "--cl-config",
            "{show_analysis_paths: false, show_analysis_time: false, no_ai: true}",
        ], check=True)
        output = app / "packages/client/public/data/multiqc/practice.html"
        output.parent.mkdir(parents=True, exist_ok=True)
        # The sandbox blocks origin storage. MultiQC reads cookies during setup
        # and stores report preferences locally. Keep both scoped to this page.
        isolated_head = """<head>
    <meta http-equiv="Content-Security-Policy" content="connect-src 'none'">
    <script>
      if (window.origin === 'null') {
        const values = new Map();
        Object.defineProperty(document, 'cookie', { value: '' });
        Object.defineProperty(window, 'localStorage', { value: {
          getItem(key) { return values.get(String(key)) ?? null; },
          setItem(key, value) { values.set(String(key), String(value)); },
          removeItem(key) { values.delete(String(key)); },
          clear() { values.clear(); },
          key(index) { return [...values.keys()][index] ?? null; },
          get length() { return values.size; },
        } });
      }
    </script>"""
        report = (stage / "practice.html").read_text(encoding="utf-8")
        output.write_text(report.replace("<head>", isolated_head, 1), encoding="utf-8")
        print(f"[capture] wrote {output.relative_to(app)}")

# The commands the game teaches (requirements: packages/content/data/terminal.yaml).
COMMANDS = {
    "fastqc.run": f"fastqc --outdir qc {R1} {R2}",
    # --fastqc: Trim Galore 2.3.0 checks the trimmed reads itself (built-in engine, FastQC 0.12.1 report format)
    # the adapter is named on the command line (instructor's decision, 2026-11-24): AGATCGGAAGAGC, the sequence the
    # trainees saw in the read-through scene; without --adapter Trim Galore detects the same one
    "trimgalore.run": f"trim_galore --paired --cores 4 --fastqc --adapter AGATCGGAAGAGC --output_dir trimmed {R1} {R2}",
    "star.index": f"STAR --runMode genomeGenerate --genomeDir star_index --genomeFastaFiles {FA} --sjdbGTFfile {GTF} --runThreadN 12",
    "star.align": f"STAR --genomeDir star_index --readFilesIn {T1} {T2} --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix aligned/{SAMPLE}. --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM",
    "salmon.index": f"salmon index --transcripts {TX} --index salmon_index --kmerLen 31 --threads 8",
    "salmon.strand": f"salmon quant --index salmon_index --libType A --mates1 {T1} --mates2 {T2} --skipQuant --output strandcheck",
    "salmon.quant": f"salmon quant --targets {TX} --alignments aligned/{SAMPLE}.Aligned.toTranscriptome.out.bam --libType A --threads 8 --output quant/{SAMPLE}",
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
            env[k.strip()] = v.strip().strip('"')
    return env


class Runner:
    def __init__(self, work: Path, env: dict[str, str], mem: str):
        self.work, self.env, self.mem = work, env, mem
        self.cache = work / "_capture"
        self.cache.mkdir(parents=True, exist_ok=True)

    def docker(self, tool: str, command: str, mounts: list[tuple[str, str]] = (), mem: str | None = None, threads: int = 12) -> tuple[list[str], float, int]:
        cmd = ["docker", "run", "--rm", "-u", f"{os.getuid()}:{os.getgid()}", "--cpus", str(threads), "-e", "HOME=/tmp", "-e", "TERM=dumb", "-v", f"{self.work}:/w", "-w", "/w"]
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


def manifest(work: Path, roots: list[str], head: dict[str, int] | None = None) -> list[dict]:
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
            if len(data) <= TEXT_LIMIT:
                entry["text"] = data.decode("utf-8", "replace").replace("/w/", HOME + "/")
            else:
                n = (head or {}).get(p.name, HEAD_LINES)
                lines = data.decode("utf-8", "replace").split("\n")
                kept: list[str] = []
                for ln in lines[:n]:
                    if sum(len(k) + 1 for k in kept) + min(len(ln), LINE_MAX) > HEAD_BYTES:
                        break
                    kept.append(ln if len(ln) <= LINE_MAX else ln[:LINE_MAX] + " …")
                entry["text"] = "\n".join(kept) + "\n"
                entry["note"] = f"only the first {len(kept)} lines of this file are loaded in the game; the real file has {len(lines) - 1:,} lines"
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


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("work", type=Path)
    ap.add_argument("--env", type=Path, default=HERE / "local.env")
    ap.add_argument("--app", type=Path, default=APP, help="write the outputs under this folder instead of the app (staging)")
    ap.add_argument("--mem", default="40g", help="memory cap of the STAR alignment container")
    ap.add_argument("--only", default="", help="comma-separated step ids to (re)run; others are reused from WORK/_capture")
    ap.add_argument("--multiqc-only", action="store_true", help="aggregate the existing manual reports in WORK")
    args = ap.parse_args()
    work = args.work.resolve()
    if args.multiqc_only:
        capture_multiqc(work, args.app)
        return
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
    for d in ("genome", "star_index"):
        (work / d).mkdir(exist_ok=True)
    ref_mounts = [(env["GTF"], GTF), (env["TRANSCRIPTS_FA"], TX)]

    def cached(step: str, fn):
        f = R.cache / f"{step}.json"
        if f.exists() and step not in only:
            return json.loads(f.read_text())
        print(f"[capture] {step} …", flush=True)
        res = fn()
        f.write_text(json.dumps(res))
        return res

    runs: dict[str, dict] = {}

    def run_step(step: str, tool: str, roots: list[str], pre: str = "", mounts=(), mem=None, threads=12, head=None):
        def go():
            for r in roots:
                shutil.rmtree(work / r, ignore_errors=True)
            out, secs, code = R.docker(tool, (pre + " && " if pre else "") + COMMANDS[step], mounts=mounts, mem=mem, threads=threads)
            if code != 0:
                sys.exit(f"{step} failed ({code}):\n" + "\n".join(out[-30:]))
            return {"command": COMMANDS[step], "output": out, "seconds": round(secs, 1)}
        runs[step] = cached(step, go)
        runs[step]["files"] = manifest(work, roots, head)  # always from the files on disk

    # ---- 1. FastQC, 2. Trim Galore
    run_step("fastqc.run", "fastqc", ["qc"], pre="mkdir qc", threads=2)
    run_step("trimgalore.run", "trim_galore", ["trimmed"], threads=8)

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
        files = [{"path": f"star_index/{p.name}", "size": p.stat().st_size} for p in sorted(index.iterdir()) if p.is_file() and p.name != "Log.out"]
        for name in ("chrName.txt", "chrLength.txt", "chrNameLength.txt"):
            entry = next(f for f in files if f["path"].endswith("/" + name))
            entry["text"] = (index / name).read_text()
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
    run_step("star.align", "STAR", ["aligned"], mounts=[(env["STAR_INDEX"], "star_index")], mem=args.mem, threads=12, head={"SJ.out.tab": 12})

    # ---- 5–7. Salmon: index of the transcripts, strandedness check, counting from STAR's transcriptome BAM
    run_step("salmon.index", "salmon", ["salmon_index"], mounts=ref_mounts, threads=8)
    run_step("salmon.strand", "salmon", ["strandcheck"], mounts=ref_mounts, threads=8)
    run_step("salmon.quant", "salmon", ["quant"], mounts=ref_mounts, threads=8, head={"quant.sf": 25})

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

    versions = cached("versions2", lambda: {tool: version(tool) for tool in IMAGES})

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
    capture_multiqc(work, args.app)


if __name__ == "__main__":
    main()
