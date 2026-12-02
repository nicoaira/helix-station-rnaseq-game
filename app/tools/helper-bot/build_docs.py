#!/usr/bin/env python3
"""
Build the helper bot's searchable documentation index (ADR-0008).

The bot never gets whole manuals in its prompt. It gets two tools,
search_docs and read_doc, over the small chunks written here:

    packages/helper/docs/index.json      [{id, tool, title, text}]
    packages/helper/docs/stations.json   per console: goals, requirements, hints

Sources (all read from this repository unless noted):
  - each tool's own --help text, saved in packages/helper/docs/sources/
    (FastQC 0.12.1, Trim Galore 2.3.0, STAR 2.7.11b, Salmon 2.7.0; refresh with --refresh-help,
     which runs the tools' containers);
  - nf-core/rnaseq 3.27.0 docs/usage.md and docs/output.md (MIT licence), from a local checkout
    of the pipeline (--nfcore PATH, default ~/.nextflow/assets/nf-core/rnaseq); skipped if absent;
  - the game's own manuals, guides, Microscope scenes and facts ledger;
  - every page the characters show at the stations (sequences/*.yaml), so the bot can clarify a conversation.

Pages have fixed ids the client sends to say where the student is (ADR-0008):
    seq:<sequence id>/<n>   step n (1-based) of a sequence: a character's page, a question, a scene, a console
    guide:<guide id>/<n>    page n of an illustrated guide
    scene:<scene id>        a Magic Microscope scene, as text (longer scenes continue in scene:<id>/2 ...)
Pictures and animations never reach the model: a scene is described in words from its title, step captions and
notes, the labels drawn in it and what it simplifies. A page that shows a scene points to it (`see`).
Question pages include prompts and options. Answer keys and feedback stay out of the index.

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


def page(cid: str, tool: str, title: str, text: str, **extra) -> None:
    """One page of the game as one passage with a fixed id (pages are short: a modal page is at most 120 words)."""
    text = re.sub(r"[ \t]+\n", "\n", text).strip()
    if len(text) > MAX:
        raise SystemExit(f"[helper-docs] page {cid} is {len(text)} characters (max {MAX}): split it")
    chunks.append({"id": cid, "tool": tool, "title": title, "text": text, **extra})


def t(x) -> str:
    """Plain text of a content string; **bold** and ***bold italic*** marks are dropped (backticks stay: they mark commands)."""
    return (x if isinstance(x, str) else x.get("en", "")).replace("***", "").replace("**", "")


def blanks(x) -> str:
    """A label's text with its {n}-style placeholders (filled in by the game) shown as an ellipsis."""
    return re.sub(r"\{\w+\}", "…", t(x))


def scene_text(s: dict) -> list[str]:
    """What a Magic Microscope scene shows, in words (the model never gets the SVG or the animation)."""
    lines = [f"Magic Microscope scene \"{t(s['title'])}\": an animation the student steps through. "
             "You get this description instead of the picture.", "", "What it shows, step by step:"]
    for i, st in enumerate(s["steps"]):
        head = f"{i + 1}. " + (f"{t(st['title'])}: " if st.get("title") else "")
        lines.append(head + t(st["caption"]) + (f" ({t(st['note'])})" if st.get("note") else ""))
        lines += [f"   Option `{p['flag']}`: {t(p['note'])}" for p in st.get("params", [])]
    # labels drawn inside the picture; {n}-style blanks are filled in by the game
    labels = sorted({blanks(v) for v in (s.get("labels") or {}).values()})
    if labels:
        lines += ["", "Words drawn in the picture: " + "; ".join(labels)]
    lines += ["", f"What the picture simplifies: {t(s['simplifies'])}"]
    return lines


def scene_pages(s: dict, tool: str) -> None:
    """A scene as one or more passages: scene:<id>, then scene:<id>/2 ... when it is long (each points to the next)."""
    parts: list[list[str]] = [[]]
    for line in scene_text(s):
        if parts[-1] and sum(len(x) + 1 for x in parts[-1]) + len(line) > MAX - 60:
            parts.append([])
        parts[-1].append(line)
    for n, lines in enumerate(parts):
        cid = f"scene:{s['id']}" + (f"/{n + 1}" if n else "")
        more = {"see": f"scene:{s['id']}/{n + 2}"} if n + 1 < len(parts) else {}
        title = f"Microscope scene: {t(s['title'])}" + (f" (part {n + 1})" if len(parts) > 1 else "")
        page(cid, tool, title, "\n".join(lines), **more)


def sequence_pages(seq: dict, speakers: dict, scenes: dict, guides: dict, consoles: dict) -> None:
    """Every step of a sequence as a page `seq:<id>/<n>`: what the character says or asks, or what the page shows."""
    steps = seq["steps"]
    for n, st in enumerate(steps, start=1):
        kind = st["type"]
        sp = speakers.get(st.get("speaker", ""))
        who = f"{sp['name']} ({sp['role']})" if sp else "The narrator"
        title = f"{t(seq['title'])}, page {n} of {len(steps)}"
        extra: dict = {}
        if kind == "info":
            title += f": {sp['name'] if sp else 'text'}" + (f", \"{t(st['title'])}\"" if st.get("title") else "")
            body = [f"{who} says:", *([f"[{t(st['title'])}]"] if st.get("title") else []), t(st["body"])]
        elif kind in ("mcq", "decision"):
            title += f": {'question' if kind == 'mcq' else 'choice'} from {sp['name'] if sp else 'the game'}"
            what = "asks (multiple choice; one option is right)" if kind == "mcq" else "asks the student to choose (the game records the choice; no option is marked right)"
            body = [f"{who} {what}:", t(st["prompt"]), "Options:", *[f"{i}. {t(o['text'])}" for i, o in enumerate(st["options"], start=1)]]
        elif kind == "microscope":
            s = scenes[st["scene"]]
            title += f": Microscope scene \"{t(s['title'])}\""
            body = [f"The student watches the Magic Microscope scene \"{t(s['title'])}\" (scene:{s['id']})."]
            extra["see"] = f"scene:{s['id']}"
        elif kind == "guide":
            g = guides[st["guide"]]
            title += f": guide \"{t(g['title'])}\""
            body = [f"The student reads the illustrated guide \"{t(g['title'])}\", page by page:"]
            for k, p in enumerate(g["pages"], start=1):
                name = t(p["title"]) if p["type"] == "slide" else f"Microscope scene \"{t(scenes[p['scene']]['title'])}\""
                body.append(f"- guide:{g['id']}/{k}: {name}")
        elif kind == "terminal":
            c = consoles[st["console"]]
            title += f": {t(c['title'])} (terminal)"
            body = [f"The student works at the {t(c['title'])} console, a simulated terminal. While it is open, its "
                    "tasks and requirements are in your station context."]
        else:  # chart, report, controls, download: interactive pictures of the class's data
            name = st.get("chart") or st.get("report") or kind
            title += f": {kind}" + (f" ({name})" if name != kind else "")
            labels = [blanks(v) for v in (st.get("labels") or {}).values()]
            body = [f"An interactive {kind} page ({name}) drawn from the class's data. You cannot see it: "
                    + ("the words on it are below; the pages around it say what it shows." if labels else "the pages around it say what it shows.")]
            body += [f"- {x}" for x in labels]
        page(f"seq:{seq['id']}/{n}", "dialogue", title, "\n".join(body), **extra)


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
        # the bot gets the whole manual: the Basic view's fields, then the Advanced view's block (optional tasks)
        adv = m.get("advanced") or {}
        lines = [t(m["summary"]), *([t(adv["summary"])] if adv.get("summary") else []), "", "How to run it:", *m["synopsis"], *adv.get("synopsis", []), "", "Options:"]
        lines += [f"  {o['flag']} {o.get('arg', '')}: {t(o['what'])}" for o in m["options"]]
        if adv.get("options"):
            lines += ["Options of the optional tasks (the manual's Advanced view):"]
            lines += [f"  {o['flag']} {o.get('arg', '')}: {t(o['what'])}" for o in adv["options"]]
        lines += ["", *[f"Example: {e}" for e in m.get("examples", []) + adv.get("examples", [])], *[t(n) for n in m.get("notes", []) + adv.get("notes", [])]]
        add(tool, f"Game manual: {m['name']} {m['version']}", "\n".join(lines))
    scenes = {}
    for f in sorted(DATA.glob("microscope*.yaml")):
        for s in yaml.safe_load(f.read_text()) or []:
            scenes[s["id"]] = s
    guide_tool = {
        "guide_fastqc": "fastqc", "guide_trim": "trim_galore", "guide_star": "STAR", "guide_star_log": "STAR", "guide_star_bam": "STAR",
        "guide_salmon": "salmon", "guide_salmon_em": "salmon", "guide_salmon_index": "salmon", "guide_nextflow": "nextflow",
        "guide_deseq": "R", "guide_deseq_model": "R", "guide_volcano": "R", "guide_enrich": "R", "guide_autode": "nextflow",
    }
    guides: dict[str, dict] = {}
    scene_tool: dict[str, str] = {}  # a scene shown in a tool's guide is searched with that tool's documentation
    for f in sorted(DATA.glob("guides*.yaml")):
        for g in yaml.safe_load(f.read_text()) or []:
            guides[g["id"]] = g
            tool = guide_tool.get(g["id"], "concepts")
            for k, p in enumerate(g["pages"], start=1):
                where = f"guide \"{t(g['title'])}\", page {k} of {len(g['pages'])}"
                if p["type"] == "slide":
                    body = [t(p["title"]), *[f"- {t(b)}" for b in p.get("bullets", [])]]
                    if p.get("code"):
                        body.append(p["code"])
                    if p.get("table"):
                        body += [" | ".join(p["table"]["head"]), *[" | ".join(r) for r in p["table"]["rows"]]]
                    if p.get("flow"):
                        # a route diagram: each lane as one line of boxes, then the box they all end in
                        for lane in p["flow"]["lanes"]:
                            # a lane's code may be a two-line params-file snippet: one line here
                            code = "; ".join(lane.get("code", "").splitlines())
                            head = t(lane["label"]) + (f" ({code})" if code else "")
                            note = f" ({t(lane['note'])})" if lane.get("note") else ""
                            body.append(f"Route {head}: " + " → ".join(t(s) for s in lane["steps"]) + note)
                        body.append("All routes end in: " + t(p["flow"]["join"]) + (f" → {p['flow']['out']}" if p["flow"].get("out") else ""))
                    body += [f"{x['flag']}: {t(x['note'])}" for x in p.get("params", [])]
                    page(f"guide:{g['id']}/{k}", tool, f"Game guide slide: {t(p['title'])} ({where})", "\n".join(body))
                else:
                    s = scenes[p["scene"]]
                    scene_tool.setdefault(s["id"], tool)
                    page(f"guide:{g['id']}/{k}", tool, f"Game guide: Microscope scene \"{t(s['title'])}\" ({where})",
                         f"The student watches the Magic Microscope scene \"{t(s['title'])}\" (scene:{s['id']}).", see=f"scene:{s['id']}")
    for sid, s in scenes.items():
        scene_pages(s, scene_tool.get(sid, "concepts"))

    # ---- what the characters say and ask at every station, page by page (the client sends these ids)
    speakers = {s["id"]: s for s in yaml.safe_load((DATA / "speakers.yaml").read_text())}
    consoles = yaml.safe_load((DATA / "terminal.yaml").read_text())
    for f in sorted((DATA / "sequences").glob("*.yaml")):
        for seq in yaml.safe_load(f.read_text()) or []:
            sequence_pages(seq, speakers, scenes, guides, {c["id"]: c for c in consoles})

    # ---- facts ledger (ground truth), one chunk per fact of the pipeline sections
    ledger = (REPO / "docs/science/facts-ledger.md").read_text()
    for m in re.finditer(r"^- \*\*(F-(?:IDX|TOOL|TRIM|QC|NF|ALIGN|QUANT|FASTQ|REF|DE|DA|ENRICH|BATCH)-\d{3}) — ([^*]+)\*\*(.*?)(?=^- \*\*F-|^## )", ledger, re.S | re.M):
        add("concepts", f"Fact {m.group(1)}: {m.group(2).strip().rstrip('.')}", re.sub(r"\s+", " ", m.group(3)))

    # ---- stations: what each console asks for (so the bot can coach without giving the answer first)
    stations = {}
    for c in consoles:
        stations[c["id"]] = {
            "title": t(c["title"]),
            # a task is a string, or {text, match} when the console ticks it (e.g. the samtools task, ADR-0021); a route
            # task (`after`) also has the goal it shows in the numbered route
            "tasks": [
                (f"{t(x['goal'])} " if x.get("goal") else "") + t(x["text"]) if isinstance(x, dict) and "text" in x else t(x)
                for x in c.get("tasks", [])
            ],
            "steps": [{"id": s["id"], "goal": t(s["goal"]), "requirements": {r["id"]: t(r["text"]) for r in s["requirements"]}} for s in c.get("steps", [])],
            "hints": [t(h) for h in c.get("hints", [])] + [t(h) for s in c.get("steps", []) for h in s.get("hints", [])[:-1]],
            "manuals": c.get("manuals", []),
        }

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "index.json").write_text(json.dumps(chunks, ensure_ascii=False, indent=0) + "\n")
    (OUT / "stations.json").write_text(json.dumps(stations, ensure_ascii=False, indent=1) + "\n")
    by_tool: dict[str, int] = {}
    for c in chunks:
        by_tool[c["tool"]] = by_tool.get(c["tool"], 0) + 1
    pages = sum(1 for c in chunks if c["id"].startswith(("seq:", "guide:", "scene:")))
    print(f"[helper-docs] {len(chunks)} chunks ({sum(len(c['text']) for c in chunks) // 1000} kB, {pages} game pages): {by_tool}")


if __name__ == "__main__":
    main()
