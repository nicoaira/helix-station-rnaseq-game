#!/usr/bin/env python3
"""Render a `script` typescript of an ANSI Nextflow run to plain text.

Minimal VT emulation for what Nextflow's AnsiLogObserver emits: printable text,
CR/LF, cursor up/down/forward/back (CSI n A/B/C/D), erase line (CSI 2K / K),
SGR colours and private modes (ignored), and OSC 8 hyperlinks around task
hashes (stripped, keeping the visible text). The full scrollback is kept, so
the output is the terminal's final state as a human would see it.

Usage: render_ansi.py <typescript> <out.txt>
"""
from __future__ import annotations

import re
import sys

OSC = re.compile(r"\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)")       # OSC ... BEL / ST
CSI = re.compile(r"\x1b\[([0-9;?]*)([@-~])")                 # CSI params final


def render(raw: str) -> str:
    raw = OSC.sub("", raw)
    lines: list[list[str]] = [[]]
    row = col = 0
    i = 0
    while i < len(raw):
        ch = raw[i]
        if ch == "\x1b":
            m = CSI.match(raw, i)
            if m:
                params, final = m.group(1), m.group(2)
                n = int(params) if params.isdigit() else 1
                if final == "A":
                    row = max(0, row - n)
                elif final == "B":
                    row += n
                elif final == "C":
                    col += n
                elif final == "D":
                    col = max(0, col - n)
                elif final == "K":
                    while len(lines) <= row:
                        lines.append([])
                    if params in ("", "0"):
                        del lines[row][col:]
                    else:  # 1K / 2K: treat as clear whole line
                        lines[row] = []
                i = m.end()
                continue
            i += 2  # other two-byte escapes (e.g. ESC 7 / ESC 8)
            continue
        if ch == "\r":
            col = 0
        elif ch == "\n":
            row += 1
            col = 0
        elif ch in "\x07\x08\x00":
            pass
        else:
            while len(lines) <= row:
                lines.append([])
            line = lines[row]
            while len(line) < col:
                line.append(" ")
            if col < len(line):
                line[col] = ch
            else:
                line.append(ch)
            col += 1
        i += 1
    while len(lines) <= row:
        lines.append([])
    return "\n".join("".join(l).rstrip() for l in lines).strip("\n") + "\n"


def main() -> int:
    src, dst = sys.argv[1], sys.argv[2]
    raw = open(src, encoding="utf-8", errors="replace").read()
    raw = "\n".join(l for l in raw.split("\n") if not l.startswith(("Script started", "Script done")))
    open(dst, "w", encoding="utf-8").write(render(raw))
    return 0


if __name__ == "__main__":
    sys.exit(main())
