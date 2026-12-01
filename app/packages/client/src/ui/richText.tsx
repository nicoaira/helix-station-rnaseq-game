import type { ReactNode } from "react";

/**
 * The little markup of the workstations' task texts (terminal.yaml: tasks, goals, requirements, done lines),
 * instructor's notes part 4 (2026-12-01):
 * - `**qc**` is a keyword the task depends on (a folder to write into, a release): drawn in bold;
 * - `` `head -n 7 genome/gencode.v50.annotation.gtf` `` is a command given to type as it is: drawn on its own line,
 *   in monospace, so it stands apart from the sentence;
 * - `***s***` is a symbol that stands for a number, as in a formula ("at least ***s*** tubes have at least ***a***
 *   reads"): drawn in bold italic (instructor's notes on the Sieve, 2026-12-01).
 * The dialogue pages use the same markup (CrawlText). Nothing else is interpreted, and the text is never parsed as HTML.
 */
const MARKUP = /(\*\*\*[^*\n]+\*\*\*|\*\*[^*\n]+\*\*|`[^`\n]+`)/;

export interface MarkupPart {
  /** text: plain; kw: a keyword (bold); sym: a symbol (bold italic); cmd: a command (own line, monospace). */
  kind: "text" | "kw" | "sym" | "cmd";
  /** The part's text, without its marks. */
  text: string;
}

/** The text cut into its parts, the marks removed. */
export function parseMarkup(text: string): MarkupPart[] {
  return text.split(MARKUP).flatMap((p, i): MarkupPart[] => {
    if (i % 2 === 0) return p ? [{ kind: "text", text: p }] : [];
    if (p.startsWith("***")) return [{ kind: "sym", text: p.slice(3, -3) }];
    if (p.startsWith("**")) return [{ kind: "kw", text: p.slice(2, -2) }];
    return [{ kind: "cmd", text: p.slice(1, -1) }];
  });
}

function partNode(kind: MarkupPart["kind"], text: string, key: number): ReactNode {
  switch (kind) {
    case "text":
      return text;
    case "kw":
      return <strong key={key} className="kw">{text}</strong>;
    case "sym":
      return (
        <strong key={key} className="kw sym">
          <em>{text}</em>
        </strong>
      );
    case "cmd":
      return (
        <code key={key} className="cmd-block">
          {text}
        </code>
      );
  }
}

/**
 * The parts between two positions of the plain text, each with its own look (the dialogue crawl shows a page letter
 * by letter: the letters shown, then the rest, which keeps its place on the page).
 */
export function richSlice(parts: readonly MarkupPart[], from: number, to: number): ReactNode[] {
  const out: ReactNode[] = [];
  let pos = 0;
  parts.forEach((p, i) => {
    const a = Math.max(from, pos);
    const b = Math.min(to, pos + p.text.length);
    if (a < b) out.push(partNode(p.kind, p.text.slice(a - pos, b - pos), i));
    pos += p.text.length;
  });
  return out;
}

export function richText(text: string): ReactNode {
  const parts = parseMarkup(text);
  if (parts.every((p) => p.kind === "text")) return text;
  return richSlice(parts, 0, Infinity);
}

/** The text without its markup (what a student would copy; the cheatsheet and the helper bot read the YAML). */
export function plainText(text: string): string {
  return parseMarkup(text)
    .map((p) => p.text)
    .join("");
}

/**
 * The same markup in the terminal itself (a step's `done` line, written in the colour `sgr`, e.g. "1;32"): keywords
 * and symbols lose their stars; a command goes on its own indented line, in yellow, and the sentence carries on below it.
 */
export function ansiRich(text: string, sgr: string): string {
  const parts = text.replace(/\*\*\*([^*\n]+)\*\*\*/g, "$1").replace(/\*\*([^*\n]+)\*\*/g, "$1").split(/(`[^`\n]+`)/);
  let out = "";
  parts.forEach((p, i) => {
    if (i % 2 === 1) {
      out += `\r\n    \u001b[0;33m${p.slice(1, -1)}\u001b[0;${sgr}m`;
      return;
    }
    const s = i > 0 ? p.trimStart() : p;
    const piece = i < parts.length - 1 ? s.trimEnd() : s;
    if (piece) out += i > 0 ? `\r\n${piece}` : piece;
  });
  return out;
}
