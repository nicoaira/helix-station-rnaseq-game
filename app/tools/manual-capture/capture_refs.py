#!/usr/bin/env python3
"""Record real `wget` downloads of the three GENCODE reference files (release
RELEASE below) and `gunzip` of them, for the stations that fetch them (ADR-0007).

The game never downloads anything: it replays what wget printed here.

    python3 -I tools/manual-capture/capture_refs.py <work_dir> [--keep]

<work_dir> needs about 7 GB free while it runs (0.9 GB of downloads, 5.6 GB
unpacked); the files are deleted at the end, unless --keep is given (the
unpacked files are then left in <work_dir>/genome, e.g. to build indexes). A file whose log already exists
in <work_dir> is not downloaded again (its .gz must then still be in
<work_dir>/genome). Output:
packages/content/data/manual/refs_runs.json
"""
import json, os, re, shutil, subprocess, sys, time
from datetime import date, datetime
from pathlib import Path

RELEASE = "50"  # the newest GENCODE human release when this was written (2026-11); GRCh38.p14
BASE = f"https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_{RELEASE}"
FILES = {
    "refs.gtf": f"gencode.v{RELEASE}.annotation.gtf.gz",
    "refs.fasta": "GRCh38.primary_assembly.genome.fa.gz",
    "refs.transcripts": f"gencode.v{RELEASE}.transcripts.fa.gz",
}
FRAMES = 14  # progress-bar states kept per download (the real run redraws the bar hundreds of times)
HEAD_LINES = 12  # first lines of each unpacked file kept, so `head` works in the game
# TTT_REFS_OUT: write the recording somewhere else (staging) instead of into the app
OUT = Path(os.environ.get("TTT_REFS_OUT") or Path(__file__).resolve().parents[2] / "packages/content/data/manual/refs_runs.json")


def run_wget(work: Path, name: str) -> None:
    """wget under a pseudo-terminal (so it draws its progress bar), 100 columns wide."""
    cmd = f"stty cols 100; wget -P genome {BASE}/{name}"
    t0 = time.time()
    subprocess.run(["script", "-qfc", cmd, f"{name}.log"], cwd=work, check=True, stdout=subprocess.DEVNULL)
    size = (work / "genome" / name).stat().st_size
    with open(work / "times.txt", "a") as fh:
        fh.write(f"{name} {time.time() - t0:.1f} {size}\n")


def parse_log(work: Path, name: str) -> dict:
    raw = (work / f"{name}.log").read_bytes().decode("utf-8", "replace")
    frames = [x.rstrip() for x in re.split(r"\r\n|\r|\n", raw) if x.strip()]
    frames = [x for x in frames if not x.startswith("Script started") and not x.startswith("Script done")]
    bar = [i for i, x in enumerate(frames) if re.search(r"\d+%\[", x)]
    head, progress, tail = frames[: bar[0]], frames[bar[0] : bar[-1] + 1], frames[bar[-1] + 1 :]
    if not any("saved [" in x for x in tail):
        raise SystemExit(f"{name}: the log has no 'saved' line (download not finished?)")
    step = max(1, (len(progress) - 1) // (FRAMES - 1))
    keep = progress[::step][: FRAMES - 1] + [progress[-1]]
    # "\r" in front of a line = the terminal overwrites the previous line (how the bar moves)
    output = head + [""] + [keep[0]] + ["\r" + x for x in keep[1:]] + [""] + tail + [""]
    m = re.search(r"saved \[(\d+)/(\d+)\]", tail[-1])
    # wget stamps its first and last lines: the real duration of the download
    t0 = datetime.strptime(re.match(r"--(\S+ \S+)--", head[0]).group(1), "%Y-%m-%d %H:%M:%S")
    t1 = datetime.strptime(re.match(r"(\S+ \S+) \(", tail[-1]).group(1), "%Y-%m-%d %H:%M:%S")
    return {"command": f"wget -P genome {BASE}/{name}", "output": output, "bytes": int(m.group(1)), "seconds": (t1 - t0).total_seconds()}


def main() -> None:
    keep = "--keep" in sys.argv[2:]
    work = Path(sys.argv[1]).resolve()
    work.mkdir(parents=True, exist_ok=True)
    for name in FILES.values():
        if not (work / f"{name}.log").exists():
            run_wget(work, name)
    runs = {step: parse_log(work, name) for step, name in FILES.items()}
    # gunzip, for real: its duration, then the size and the first lines of each unpacked file
    gz = [work / "genome" / n for n in FILES.values()]
    if not all(p.exists() for p in gz):
        raise SystemExit("the downloaded .gz files are not in <work>/genome: delete the *.log files there to download again")
    t0 = time.time()
    subprocess.run(["gunzip", *map(str, gz)], check=True)
    unzip_seconds = time.time() - t0
    unpacked = []
    for n in FILES.values():
        f = work / "genome" / n[:-3]
        with open(f, errors="replace") as fh:
            first = [fh.readline() for _ in range(HEAD_LINES)]
        unpacked.append({"path": f"genome/{n[:-3]}", "size": f.stat().st_size, "text": "".join(first)})
    missing = subprocess.run(["gunzip", "genome/no_such_file.gz"], cwd=work, capture_output=True, text=True)
    err = missing.stderr.strip().replace("genome/no_such_file.gz", "{x}").splitlines()
    wget_version = subprocess.run(["wget", "--version"], capture_output=True, text=True).stdout.splitlines()[0]
    gzip_version = subprocess.run(["gzip", "--version"], capture_output=True, text=True).stdout.splitlines()[0]
    doc = {
        "source": f"GENCODE human release {RELEASE} (GRCh38.p14), {BASE}/",
        "release": RELEASE,
        "date": date.today().isoformat(),
        "generator": "app/tools/manual-capture/capture_refs.py",
        "versions": {"wget": wget_version, "gunzip": gzip_version},
        "runs": runs,
        "unzip": {"command": "gunzip genome/*.gz", "seconds": round(unzip_seconds, 1), "files": unpacked},
        "errors": {"gunzip.nofile": err},
    }
    text = json.dumps(doc, indent=1, ensure_ascii=False)
    if "/home/" in text or "/mnt/" in text or "/tmp/" in text:
        raise SystemExit("refusing to write: the output contains a local path")
    OUT.write_text(text + "\n")
    if not keep:
        shutil.rmtree(work / "genome", ignore_errors=True)
    print(f"wrote {OUT} ({len(text)} bytes); downloads {'kept in ' + str(work / 'genome') if keep else 'deleted'}")


if __name__ == "__main__":
    main()
