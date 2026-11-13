#!/usr/bin/env python3
"""
What the detailed route ("Advanced") adds to the class route ("Simple"), challenge by challenge.

Reads the game's content files and writes docs/pedagogy/advanced-route.md. Nothing is typed by hand:
rerun after any content change.
    python3 -I tools/content-report/advanced_route.py        (from app/)

Sources of detailed-route material (packages/shared/src/content-schema.ts):
  - sequence steps with `advanced: true` (skipped in Simple);
  - guide pages with `advanced: true` (guides.yaml);
  - "going deeper" guides offered beside a console (`deeper:` in terminal.yaml; `deeper: true` guides);
  - Microscope captions with a `detail:` line (shown only in Advanced);
  - optional console steps (`optional: true` in terminal.yaml): never needed to finish the station;
  - manual options with `advanced: true` (manuals.yaml): the Simple/Advanced switch of a manual page.
"""
from __future__ import annotations

import datetime as dt
import re
from pathlib import Path

import yaml

APP = Path(__file__).resolve().parents[2]
DATA = APP / "packages/content/data"
OUT = APP.parent / "docs/pedagogy/advanced-route.md"
ACTS = [("Act I — Bench Deck", "sequences/act1.yaml"), ("Act II — Launch Bay to Trimming Mill", "sequences/act2.yaml"),
        ("Acts III–IV — Flow Deck and Observatory Deck", "sequences/act34.yaml")]


def load(name: str):
    return yaml.safe_load((DATA / name).read_text())


def text(v) -> str:
    if v is None:
        return ""
    if isinstance(v, dict):
        v = v.get("en", "")
    return re.sub(r"\s+", " ", str(v)).strip()


def short(v, n: int = 170) -> str:
    s = text(v)
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + " …"


def md(s: str) -> str:
    return s.replace("|", "\\|")


speakers = {s["id"]: text(s.get("name")) for s in load("speakers.yaml")}
guides = {g["id"]: g for g in load("guides.yaml")}
consoles = {c["id"]: c for c in load("terminal.yaml")}
manuals = {m["id"]: m for m in load("manuals.yaml")}
cards = {c["id"]: c for c in load("cards.yaml")}
scenes: dict[str, dict] = {}
for f in sorted(DATA.glob("microscope*.yaml")):
    for sc in yaml.safe_load(f.read_text()):
        scenes[sc["id"]] = sc


def who(step) -> str:
    sp = step.get("speaker")
    return f"{speakers.get(sp, sp)}: " if sp else ""


def describe(step) -> str:
    t = step["type"]
    if t == "info":
        return f"Info page — {who(step)}**{md(text(step.get('title')))}**: {md(short(step.get('body')))}"
    if t == "mcq":
        return f"Question — {who(step)}{md(short(step.get('prompt')))}"
    if t == "decision":
        return f"Decision — {who(step)}{md(short(step.get('prompt')))}"
    if t == "microscope":
        sc = scenes.get(step["scene"], {})
        return f"Magic Microscope scene **{md(text(sc.get('title')) or step['scene'])}** ({len(sc.get('steps', []))} steps)"
    if t == "guide":
        g = guides.get(step["guide"], {})
        return f"Illustrated guide **{md(text(g.get('title')) or step['guide'])}**"
    if t == "card":
        return f"Reality Card **{md(text(cards.get(step['card'], {}).get('title')) or step['card'])}**"
    if t == "chart":
        return f"Chart: {step['chart']}"
    if t == "terminal":
        return f"Console **{md(text(consoles.get(step['console'], {}).get('title')) or step['console'])}**"
    return f"{t} step"


def guide_extras(gid: str) -> list[str]:
    g = guides.get(gid)
    if not g:
        return []
    out = []
    for p in g.get("pages", []):
        if p.get("advanced"):
            if p.get("type") == "scene":
                sc = scenes.get(p["scene"], {})
                out.append(f"extra page: Microscope scene **{md(text(sc.get('title')) or p['scene'])}**")
            else:
                first = short(" ".join(text(b) for b in (p.get("bullets") or [])), 140)
                out.append(f"extra page **{md(text(p.get('title')))}**" + (f" — {md(first)}" if first else ""))
    return out


def scene_details(sid: str) -> list[str]:
    sc = scenes.get(sid, {})
    return [f"step {i + 1}: {md(short(s['detail'], 200))}" for i, s in enumerate(sc.get("steps", [])) if s.get("detail")]


def console_extras(cid: str) -> list[str]:
    c = consoles.get(cid)
    if not c:
        return []
    out = []
    for s in c.get("steps", []):
        if s.get("optional"):
            out.append(f"optional command (not needed to finish): **{md(text(s.get('goal')))}**")
    for gid in c.get("deeper", []):
        g = guides.get(gid, {})
        pages = [text(p.get("title")) or ("Microscope: " + (text(scenes.get(p.get("scene", ""), {}).get("title")) or p.get("scene", ""))) for p in g.get("pages", [])]
        out.append(f"\"Going deeper\" guide **{md(text(g.get('title')) or gid)}** ({len(pages)} pages: {md(', '.join(p for p in pages if p))})")
    for mid in c.get("manuals", []):
        m = manuals.get(mid, {})
        adv = [o for o in m.get("options", []) if o.get("advanced")]
        if adv:
            flags = ", ".join(f"`{o['flag']}{(' ' + o['arg']) if o.get('arg') else ''}`" for o in adv)
            out.append(f"manual **{md(text(m.get('name')) or mid)}**, Advanced shows {len(adv)} more option(s): {flags}")
    return out


lines = [
    "# The detailed route: what Advanced adds, challenge by challenge",
    "",
    f"> Generated {dt.date.today().isoformat()} by `app/tools/content-report/advanced_route.py` from the content files"
    " (`app/packages/content/data/`). Do not edit by hand: rerun the script after content changes.",
    "",
    "In class the game runs on the **class route** (\"Simple\"). The **Simple / Advanced** switch (Lab Notebook, guides,"
    " Microscope and manual pages) turns on the **detailed route** for students who want more after class. Advanced adds:",
    "",
    "- **extra steps** in a challenge (pages, questions, scenes, charts marked `advanced`), which Simple skips;",
    "- **extra guide pages** inside the illustrated guides;",
    "- a **detail line** under some Magic Microscope captions;",
    "- **\"Going deeper\" guides** offered beside a console (after-class reading);",
    "- **optional console commands** (for example building an index yourself), never needed to finish a station;",
    "- **more options** on the tool manual pages.",
    "",
    *(["Items marked `[TBD: …]` are placeholders for numbers that wait for the data run (ADR-0009).", ""]
      if any("[TBD" in f.read_text() for f in DATA.rglob("*.yaml")) else []),
]

summary, body = [], []
for act, fname in ACTS:
    body += [f"## {act}", ""]
    for seq in load(fname):
        title = text(seq.get("title"))
        steps = seq.get("steps", [])
        extra = [describe(s) for s in steps if s.get("advanced")]
        # guides of the challenge: guide steps and the guide of each console (once each)
        guide_ids = list(dict.fromkeys([s["guide"] for s in steps if s["type"] == "guide"]
                                       + [consoles[s["console"]]["guide"] for s in steps if s["type"] == "terminal" and consoles.get(s["console"], {}).get("guide")]))
        g_extra = [f"guide **{md(text(guides.get(g, {}).get('title')) or g)}**: {e}" for g in guide_ids for e in guide_extras(g)]
        # Microscope scenes the challenge shows: its own steps, bench steps, and the scene pages of its guides
        shown = [(s["scene"], s.get("advanced", False)) for s in steps if s["type"] in ("microscope", "bench") and s.get("scene")]
        shown += [(p["scene"], p.get("advanced", False)) for g in guide_ids for p in guides.get(g, {}).get("pages", []) if p.get("type") == "scene"]
        details = []
        for sid, adv in dict.fromkeys(shown):
            d = scene_details(sid)
            if d:
                details.append((text(scenes.get(sid, {}).get("title")) or sid, d, adv))
        c_extra = [e for s in steps if s["type"] == "terminal" for e in console_extras(s["console"])]
        n = len(extra) + len(g_extra) + sum(len(d) for _, d, _ in details) + len(c_extra)
        summary.append(f"| {md(act.split(' — ')[0])} | {md(title)} (`{seq['id']}`) | {len(extra)} | {len(g_extra)} | {sum(len(d) for _, d, _ in details)} | {len(c_extra)} |")
        body += [f"### {title}", "", f"`{seq['id']}`" + (f" · completes `{seq['completes']}`" if seq.get("completes") else ""), ""]
        if n == 0:
            body += ["No detailed-route material: Simple and Advanced are the same here.", ""]
            continue
        if extra:
            body += ["**Extra steps (Advanced only):**", ""] + [f"- {e}" for e in extra] + [""]
        if g_extra:
            body += ["**Extra pages in the guides of this challenge:**", ""] + [f"- {e}" for e in g_extra] + [""]
        for name, d, adv in details:
            body += [f"**Microscope detail lines — {md(name)}**" + (" (the scene itself is Advanced only)" if adv else "") + ":", ""] + [f"- {x}" for x in d] + [""]
        if c_extra:
            body += ["**At the console:**", ""] + [f"- {e}" for e in c_extra] + [""]

lines += ["## Overview", "", "| Part | Challenge | Extra steps | Extra guide pages | Microscope detail lines | Console extras |",
          "|---|---|---|---|---|---|", *summary, ""]
lines += body
OUT.write_text("\n".join(lines).rstrip() + "\n")
print(f"wrote {OUT.relative_to(APP.parent)} ({len(summary)} challenges)")
