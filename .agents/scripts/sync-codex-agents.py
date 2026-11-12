#!/usr/bin/env python3
"""Generate Codex custom-agent TOML wrappers from the Claude Code agent files.

Claude Code agents (.claude/agents/*.md) are the source of truth for agent
roles. Codex cannot preload skills from frontmatter, so each wrapper tells the
agent to read its skills first. Knowledge stays in .agents/skills/ (portable).

Usage:
  python3 .agents/scripts/sync-codex-agents.py [--out DIR]
  default DIR: docs/architecture/agent-config/codex/agents (proposal copy);
  use --out .codex/agents once the instructor has approved project agents.
"""
from __future__ import annotations

import argparse
import pathlib
import re
import sys
import tomllib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / ".claude" / "agents"


def convert(md: str) -> tuple[str, str]:
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", md, re.S)
    if not m:
        raise ValueError("missing frontmatter")
    fm, body = m.group(1), m.group(2).strip()
    name = re.search(r"^name:\s*(.+)$", fm, re.M).group(1).strip().strip('"')
    desc = re.search(r"^description:\s*(.+)$", fm, re.M).group(1).strip().strip('"')
    skills = re.findall(r"^\s+-\s+([a-z0-9-]+)\s*$", fm, re.M)
    disallowed = re.search(r"^disallowedTools:\s*(.+)$", fm, re.M)
    readonly = bool(disallowed and "Edit" in disallowed.group(1))

    preface = [
        f"Before anything else, read and follow the project skill `{s}` at "
        f".agents/skills/{s}/SKILL.md."
        for s in skills
    ]
    if name == "playtester":
        preface.append("Do not modify source files; only write screenshots/traces under app/e2e/artifacts/.")
    elif readonly:
        preface.append("You are a reviewer: do not modify any files; report findings only.")
    instr = "\n".join(preface) + "\n\n" + body
    if '"""' in instr or "'''" in desc:
        raise ValueError(f"{name}: quotes would break TOML literal strings")
    toml = (
        f'name = "{name}"\n'
        f"description = '''{desc}'''\n"
        f'developer_instructions = """\n{instr}\n"""\n'
    )
    tomllib.loads(toml)  # validate
    return name, toml


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "docs/architecture/agent-config/codex/agents"))
    out = pathlib.Path(ap.parse_args().out)
    out.mkdir(parents=True, exist_ok=True)
    for p in sorted(SRC.glob("*.md")):
        name, toml = convert(p.read_text())
        (out / f"{name}.toml").write_text(toml)
        print(f"wrote {out / (name + '.toml')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
