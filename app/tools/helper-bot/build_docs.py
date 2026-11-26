#!/usr/bin/env python3
"""
Build the helper bot's searchable documentation index (ADR-0008).

The bot never gets whole manuals in its prompt. It gets two tools,
search_docs and read_doc, over the small chunks written here:

    packages/helper/docs/index.json      [{id, tool, title, text}]
    packages/helper/docs/stations.json   per console: goals, requirements, commands, hints

Sources (all read from this repository unless noted):
  - each tool's own --help text, saved in packages/helper/docs/sources/
    (FastQC 0.12.1, Trim Galore 2.3.0, STAR 2.7.11b, Salmon 2.7.0; refresh with --refresh-help,
     which runs the tools' containers);
  - nf-core/rnaseq 3.27.0 docs/usage.md and docs/output.md (MIT licence), from a local checkout
    of the pipeline (--nfcore PATH, default ~/.nextflow/assets/nf-core/rnaseq); skipped if absent;
  - the game's own manuals, guides, Microscope captions and facts ledger.

Usage (from app/):  python3 -I tools/helper-bot/build_docs.py [--nfcore PATH] [--refresh-help]
Outputs are generated files: never edit them by hand; change this script.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

import yaml

APP = Path(__file__).resolve().parents[2]
REPO = APP.parent
OUT = APP / "packages/helper/docs"
SRC = OUT / "sources"
DATA = APP / "packages/content/data"
MAX = 1800  # characters per chunk

IMAGES = {
    "fastqc": ("quay.io/biocontainers/fastqc:0.12.1--hdfd78af_0", "fastqc --help"),
    "trim_galore": ("community.wave.seqera.io/library/trim-galore:2.3.0--6a38a479b4972363", "trim_galore --help"),
    "STAR": ("community.wave.seqera.io/library/htslib_samtools_star_gawk:ae438e9a604351a4", "STAR --help"),
    "salmon_index": ("community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9", "salmon index --help"),
    "salmon_quant": ("community.wave.seqera.io/library/salmon:2.7.0--74784226202c61b9", "salmon quant --help"),
}

chunks: list[dict] = []


def add(tool: str, title: str, text: str) -> None:
    text = re.sub(r"[ \t]+\n", "\n", text).strip()
    if len(text) < 25:
        return
    parts = [text[i : i + MAX] for i in range(0, len(text), MAX)]
    for n, part in enumerate(parts):
        cid = f"{tool}-{len(chunks) + 1}"
        chunks.append({"id": cid, "tool": tool, "title": title if len(parts) == 1 else f"{title} (part {n + 1})", "text": part})


def t(x) -> str:
    return x if isinstance(x, str) else x.get("en", "")


def help_star(text: str) -> None:
    """STAR --help: one chunk per parameter (name at column 0, description indented)."""
    section = ""
    cur: list[str] = []
    name = ""
    for line in text.split("\n"):
        if line.startswith("### "):
            section = line[4:].strip()
            continue
        if re.match(r"^[A-Za-z]\w+\s", line):
            if name:
                add("STAR", f"STAR --{name} ({section})", "\n".join(cur))
            name, cur = line.split()[0], [f"--{line.strip()}   <- parameter name and its default value"]
        elif name and (line.startswith(" ") or not line.strip()):
            cur.append(line)
    if name:
        add("STAR", f"STAR --{name} ({section})", "\n".join(cur))


def help_dash(tool: str, label: str, text: str, pattern: str) -> None:
    """Help texts whose options start a line with dashes: one chunk per option."""
    head, cur, title = [], [], ""
    for line in text.split("\n"):
        m = re.match(pattern, line)
        if m:
            if title:
                add(tool, f"{label} {title}", "\n".join(cur))
            title, cur = m.group(1).strip(), [line.strip()]
        elif title:
            cur.append(line.strip())
        else:
            head.append(line)
    if title:
        add(tool, f"{label} {title}", "\n".join(cur))
    add(tool, f"{label}: usage", "\n".join(head))


def markdown(tool: str, label: str, text: str) -> None:
    title, cur = label, []
    for line in text.split("\n"):
        if re.match(r"^#{1,4} ", line):
            add(tool, title, "\n".join(cur))
            title, cur = f"{label}: {line.lstrip('# ').strip()}", []
        else:
            cur.append(line)
    add(tool, title, "\n".join(cur))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--nfcore", type=Path, default=Path.home() / ".nextflow/assets/nf-core/rnaseq")
    ap.add_argument("--refresh-help", action="store_true")
    args = ap.parse_args()

    if args.refresh_help:
        for name, (image, cmd) in IMAGES.items():
            out = subprocess.run(["docker", "run", "--rm", image, "bash", "-c", cmd], capture_output=True, text=True)
            (SRC / f"{name}.help.txt").write_text(out.stdout + out.stderr)

    # ---- the tools' own help
    help_star((SRC / "STAR.help.txt").read_text())
    help_dash("fastqc", "fastqc", (SRC / "fastqc.help.txt").read_text(), r"^\s{2,4}(-\w(?: --[\w()-]+)?|--[\w()-]+)\s")
    help_dash("trim_galore", "trim_galore", (SRC / "trim_galore.help.txt").read_text(), r"^\s{2,6}((?:-\w+, )?--[\w-]+(?: <[^>]+>)?)\s*$")
    help_dash("salmon", "salmon index", (SRC / "salmon_index.help.txt").read_text(), r"^\s{2,6}((?:-\w, )?--[\w-]+(?: <[^>]+>(?:\.\.\.)?)?)\s")
    help_dash("salmon", "salmon quant", (SRC / "salmon_quant.help.txt").read_text(), r"^\s{2,6}((?:-\w, )?--[\w-]+(?: <[^>]+>(?:\.\.\.)?)?)\s*$")

    # ---- nf-core/rnaseq docs (MIT), if a local checkout exists
    for name in ("usage.md", "output.md"):
        f = args.nfcore / "docs" / name
        if f.exists():
            markdown("nextflow", f"nf-core/rnaseq 3.27.0 {name}", re.sub(r"<[^>]+>", "", f.read_text()))

    # ---- R help pages of the functions the by-hand scripts call (installed packages; text of the Rd pages)
    for pkg, fn in (("DESeq2", "DESeqDataSetFromMatrix"), ("DESeq2", "DESeq"), ("DESeq2", "results"), ("clusterProfiler", "enrichGO")):
        f = SRC / f"R_{pkg}_{fn}.help.txt"
        if args.refresh_help or not f.exists():
            code = f'suppressMessages(library({pkg})); tools::Rd2txt(utils:::.getHelpFile(help("{fn}", package = "{pkg}")), options = list(underline_titles = FALSE))'
            r = subprocess.run(["Rscript", "-e", code], capture_output=True, text=True)
            if r.returncode == 0 and r.stdout.strip():
                f.write_text(r.stdout)
        if f.exists():
            for block in re.split(r"\n(?=[A-Z][A-Za-z ]+:\n)", f.read_text()):
                add("R", f"{pkg} help page: {fn}", block)
    # the students' own scripts (what each line does is what the bot is most often asked)
    for f in sorted((DATA / "de").glob("*.R")):
        add("R", f"Station script {f.name} (with its blanks)", f.read_text())

    # ---- the game's own manuals, guides, scene captions
    for m in yaml.safe_load((DATA / "manuals.yaml").read_text()):
        tool = {"trimgalore": "trim_galore", "star": "STAR", "deseq2": "R", "ggplot2": "R", "clusterprofiler": "R", "differentialabundance": "nextflow"}.get(m["id"], m["id"])
        lines = [t(m["summary"]), "", "How to run it:", *m["synopsis"], "", "Options:"]
        lines += [f"  {o['flag']} {o.get('arg', '')}: {t(o['what'])}" for o in m["options"]]
        lines += ["", *[f"Example: {e}" for e in m.get("examples", [])], *[t(n) for n in m.get("notes", [])]]
        add(tool, f"Game manual: {m['name']} {m['version']}", "\n".join(lines))
    scenes = {}
    for f in sorted(DATA.glob("microscope*.yaml")):
        for s in yaml.safe_load(f.read_text()) or []:
            scenes[s["id"]] = s
    guide_tool = {
        "guide_refs": "wget", "guide_fastqc": "fastqc", "guide_trim": "trim_galore", "guide_star": "STAR", "guide_star_index": "STAR",
        "guide_salmon": "salmon", "guide_salmon_index": "salmon", "guide_nextflow": "nextflow",
        "guide_deseq": "R", "guide_volcano": "R", "guide_enrich": "R", "guide_autode": "nextflow",
    }
    for f in sorted(DATA.glob("guides*.yaml")):
        for g in yaml.safe_load(f.read_text()) or []:
            tool = guide_tool.get(g["id"], "concepts")
            for p in g["pages"]:
                if p["type"] == "slide":
                    body = [f"- {t(b)}" for b in p.get("bullets", [])]
                    if p.get("code"):
                        body.append(p["code"])
                    if p.get("table"):
                        body += [" | ".join(p["table"]["head"]), *[" | ".join(r) for r in p["table"]["rows"]]]
                    body += [f"{x['flag']}: {t(x['note'])}" for x in p.get("params", [])]
                    add(tool, f"Game guide slide: {t(p['title'])}", "\n".join(body))
                elif p["scene"] in scenes:
                    s = scenes[p["scene"]]
                    body = []
                    for i, st in enumerate(s["steps"]):
                        body.append(f"{i + 1}. {t(st['caption'])}" + (f" ({t(st['detail'])})" if st.get("detail") else ""))
                        body += [f"   {x['flag']}: {t(x['note'])}" for x in st.get("params", [])]
                    add(tool, f"Game animation: {t(s['title'])}", "\n".join(body))

    # ---- facts ledger (ground truth), one chunk per fact of the pipeline sections
    ledger = (REPO / "docs/science/facts-ledger.md").read_text()
    for m in re.finditer(r"^- \*\*(F-(?:IDX|TOOL|TRIM|QC|NF|ALIGN|QUANT|FASTQ|REF|DE|DA|ENRICH|BATCH)-\d{3}) — ([^*]+)\*\*(.*?)(?=^- \*\*F-|^## )", ledger, re.S | re.M):
        add("concepts", f"Fact {m.group(1)}: {m.group(2).strip().rstrip('.')}", re.sub(r"\s+", " ", m.group(3)))

    # ---- stations: what each console asks for (so the bot can coach without giving the answer first)
    stations = {}
    consoles = yaml.safe_load((DATA / "terminal.yaml").read_text())
    for c in consoles:
        stations[c["id"]] = {
            "title": t(c["title"]),
            # a task is a string, or {text, match} when the console ticks it (e.g. the samtools task, ADR-0021)
            "tasks": [t(x["text"]) if isinstance(x, dict) and "text" in x else t(x) for x in c.get("tasks", [])],
            "steps": [{"id": s["id"], "goal": t(s["goal"]), "requirements": {r["id"]: t(r["text"]) for r in s["requirements"]}} for s in c.get("steps", [])],
            "hints": [t(h) for h in c.get("hints", [])] + [t(h) for s in c.get("steps", []) for h in s.get("hints", [])[:-1]],
            "manuals": c.get("manuals", []),
        }
    runs = json.loads((DATA / "manual/manual_runs.json").read_text()) if (DATA / "manual/manual_runs.json").exists() else {"runs": {}}
    refs = DATA / "manual/refs_runs.json"  # the reference downloads are recorded separately (capture_refs.py)
    if refs.exists():
        r = json.loads(refs.read_text())
        runs["runs"].update({**r["runs"], "refs.unzip": {"command": r["unzip"]["command"]}})
    # the command the station accepts: the last hint of the step when it is a full command (the recording may use
    # other folder names: it built its own index, the class uses the ready-made one), else the recorded command
    TOOLS = ("fastqc ", "trim_galore ", "STAR ", "salmon ", "wget ", "gunzip ", "Rscript ")
    solved = {s["id"]: t(s["hints"][-1]) for c in consoles for s in c.get("steps", []) if s.get("hints") and t(s["hints"][-1]).startswith(TOOLS)}
    for c in stations.values():
        for s in c["steps"]:
            s["command"] = solved.get(s["id"]) or runs["runs"].get(s["id"], {}).get("command", "")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "index.json").write_text(json.dumps(chunks, ensure_ascii=False, indent=0) + "\n")
    (OUT / "stations.json").write_text(json.dumps(stations, ensure_ascii=False, indent=1) + "\n")
    by_tool: dict[str, int] = {}
    for c in chunks:
        by_tool[c["tool"]] = by_tool.get(c["tool"], 0) + 1
    print(f"[helper-docs] {len(chunks)} chunks ({sum(len(c['text']) for c in chunks) // 1000} kB): {by_tool}")


if __name__ == "__main__":
    main()
