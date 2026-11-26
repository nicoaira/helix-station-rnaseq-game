/**
 * A tiny, deterministic shell for the simulated workstation. Supports quotes,
 * pipes (`zcat f.gz | head -n 8`), and the handful of coreutils students need.
 * Error texts mimic GNU coreutils/bash.
 */
import { runSamtools, type SamtoolsContext } from "./samtools";
import { FsError, humanSize, type Vfs } from "./vfs";

export type Effect =
  | { type: "clear" }
  | { type: "edit"; path: string }
  | { type: "nextflow"; argv: string[] }
  | { type: "tool"; argv: string[] }
  | { type: "manual"; tool: string }
  | { type: "history" }
  | { type: "open"; path: string };

export interface ShellResult {
  out: string[];
  err: string[];
  effects: Effect[];
}

interface Stream {
  lines: string[];
  /** Real number of lines when `lines` is only a sample of a large file. */
  virtualLines?: number;
  /** The real last lines, when they are known although the middle is not loaded (samtools' transcriptome header). */
  tailLines?: string[];
  note?: string;
}

/** What the shell can play back beyond the files: samtools on the BAM files (ADR-0021). */
export interface ShellContext {
  samtools?: SamtoolsContext;
}

/** True when a stream holds only the first lines of a longer output. */
const partial = (s: Stream): boolean => s.virtualLines !== undefined && s.virtualLines > s.lines.length;
const dimNote = (s: string) => `\u001b[2m(${s})\u001b[0m`;

export const COMMANDS = ["ls", "cd", "pwd", "mkdir", "cat", "less", "head", "tail", "zcat", "wc", "grep", "echo", "clear", "help", "history", "man", "edit", "nano", "open", "wget", "gunzip", "fastqc", "trim_galore", "STAR", "salmon", "Rscript", "nextflow", "samtools"];
const TOOLS = new Set(["wget", "gunzip", "fastqc", "trim_galore", "STAR", "salmon", "Rscript"]);

/**
 * Shell wildcards: `genome/*.gz` becomes the matching file names (sorted), as
 * bash does before the command runs. A pattern that matches nothing is passed
 * on unchanged, also as in bash. Only `*` in the last part of a path is handled.
 */
export function expandGlobs(vfs: Vfs, argv: string[]): string[] {
  return argv.flatMap((arg, i) => {
    if (i === 0 || !arg.includes("*") || arg.includes("://")) return [arg];
    const slash = arg.lastIndexOf("/");
    const dirPart = slash >= 0 ? arg.slice(0, slash + 1) : "";
    const pattern = slash >= 0 ? arg.slice(slash + 1) : arg;
    if (dirPart.includes("*") || !vfs.isDir(dirPart || ".")) return [arg];
    const re = new RegExp("^" + pattern.split("*").map((x) => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$");
    const hits = vfs.list(dirPart || ".").map(([name]) => name).filter((name) => !name.startsWith(".") && re.test(name));
    return hits.length ? hits.map((h) => dirPart + h) : [arg];
  });
}

/**
 * Invisible characters that must never become part of a command: C0 controls
 * (e.g. Ctrl-A typed by bash users), DEL, zero-width spaces and BOMs that come
 * with copy-paste. Without this, "\u0001cat" fails as "bash: cat: command not found".
 */
// eslint-disable-next-line no-control-regex
export const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200d\u2060\ufeff]/g;

/** Split a command line into pipeline segments of argv tokens (quotes respected). */
export function tokenize(line: string): string[][] {
  line = line.replace(INVISIBLE, "");
  const segments: string[][] = [[]];
  let cur = "";
  let quote: '"' | "'" | null = null;
  let hasToken = false;
  const push = () => {
    if (hasToken) segments[segments.length - 1]!.push(cur);
    cur = "";
    hasToken = false;
  };
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      hasToken = true;
    } else if (ch === "|") {
      push();
      segments.push([]);
    } else if (/\s/.test(ch)) push();
    else {
      cur += ch;
      hasToken = true;
    }
  }
  push();
  return segments.filter((s) => s.length > 0);
}

function lineOpt(args: string[], fallback: number): { n: number; rest: string[] } {
  let n = fallback;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === "-n" && args[i + 1] !== undefined) {
      n = Number.parseInt(args[++i]!, 10);
    } else if (/^-n\d+$/.test(a)) n = Number.parseInt(a.slice(2), 10);
    else if (/^-\d+$/.test(a)) n = Number.parseInt(a.slice(1), 10);
    else rest.push(a);
  }
  return { n: Number.isFinite(n) ? n : fallback, rest };
}

function readStream(vfs: Vfs, cmd: string, path: string, gunzip: boolean): Stream {
  const f = vfs.readFile(path);
  if (f.gz && !gunzip) {
    return { lines: ["\u001b[2m(binary gzip data — try: zcat " + path + " | head)\u001b[0m"] };
  }
  if (!f.gz && gunzip && cmd === "zcat") {
    throw new FsError(`${path}: not in gzip format`);
  }
  const lines = f.content.endsWith("\n") ? f.content.slice(0, -1).split("\n") : f.content.split("\n");
  return { lines, virtualLines: f.lines, note: f.note };
}

function run(vfs: Vfs, argv: string[], stdin: Stream | null, res: ShellResult, ctx: ShellContext): Stream {
  const [cmd, ...args] = argv;
  const fail = (msg: string): Stream => {
    res.err.push(msg);
    return { lines: [] };
  };
  try {
    switch (cmd) {
      case "pwd":
        return { lines: [vfs.cwd] };
      case "cd":
        vfs.cd(args[0] ?? "~");
        return { lines: [] };
      case "echo":
        return { lines: [args.join(" ")] };
      case "clear":
        res.effects.push({ type: "clear" });
        return { lines: [] };
      case "history":
        res.effects.push({ type: "history" });
        return { lines: [] };
      case "help":
        return { lines: HELP };
      case "ls": {
        const long = args.some((a) => a.startsWith("-") && a.includes("l"));
        const targets = args.filter((a) => !a.startsWith("-"));
        const out: string[] = [];
        for (const t of targets.length ? targets : ["."]) {
          const entries = vfs.list(t);
          if (targets.length > 1) out.push(`${t}:`);
          if (long) {
            for (const [name, node] of entries) {
              const size = node.kind === "dir" ? 4096 : (node.size ?? node.content.length);
              const kind = node.kind === "dir" ? "d" : "-";
              out.push(`${kind}rw-r--r-- 1 trainee helix ${humanSize(size).padStart(6)} Nov  8 09:00 ${colourName(name, node.kind === "dir")}`);
            }
          } else out.push(entries.map(([name, node]) => colourName(name, node.kind === "dir")).join("  "));
        }
        return { lines: out };
      }
      case "cat":
      case "less":
      case "zcat": {
        if (args.length === 0 && stdin) return stdin;
        if (args.length === 0) return fail(`${cmd}: missing file operand`);
        const streams = args.map((p) => readStream(vfs, cmd, p, cmd === "zcat"));
        const lines = streams.flatMap((s) => s.lines);
        const virtualLines = streams.every((s) => s.virtualLines !== undefined)
          ? streams.reduce((n, s) => n + (s.virtualLines ?? 0), 0)
          : undefined;
        return { lines, virtualLines, note: streams.find((s) => s.note)?.note };
      }
      case "head":
      case "tail": {
        const { n, rest } = lineOpt(args, 10);
        const src = rest.length ? readStream(vfs, cmd, rest[0]!, false) : stdin;
        if (!src) return fail(`${cmd}: missing file operand`);
        if (cmd === "tail" && src.tailLines && n <= src.tailLines.length) return { lines: src.tailLines.slice(-n) };
        if (cmd === "tail" && partial(src)) {
          return fail(`tail: only the first ${src.lines.length} lines of this file are loaded in the simulation (the real file has ${src.virtualLines!.toLocaleString("en")} lines)`);
        }
        if (cmd === "head" && partial(src) && n > src.lines.length) {
          return { lines: [...src.lines, dimNote(`only the first ${src.lines.length} of ${src.virtualLines!.toLocaleString("en")} lines are loaded in the game`)] };
        }
        return { lines: cmd === "head" ? src.lines.slice(0, n) : src.lines.slice(-n) };
      }
      case "wc": {
        const flag = args.find((a) => a.startsWith("-")) ?? "";
        const files = args.filter((a) => !a.startsWith("-"));
        const src = files.length ? readStream(vfs, cmd, files[0]!, false) : stdin;
        if (!src) return fail("wc: missing file operand");
        const nLines = src.virtualLines ?? src.lines.length;
        const label = files[0] ? ` ${files[0]}` : "";
        if (flag.includes("l")) {
          const out = [`${nLines}${label}`];
          if (src.virtualLines === undefined && src.note) out.push(`\u001b[2m(${src.note})\u001b[0m`);
          return { lines: out };
        }
        const words = src.lines.join(" ").split(/\s+/).filter(Boolean).length;
        const chars = src.lines.join("\n").length + 1;
        return { lines: [`${nLines} ${words} ${chars}${label}`] };
      }
      case "grep": {
        const pattern = args.find((a) => !a.startsWith("-"));
        if (!pattern) return fail("Usage: grep PATTERN [FILE]");
        const files = args.filter((a) => !a.startsWith("-") && a !== pattern);
        const src = files.length ? readStream(vfs, cmd, files[0]!, false) : stdin;
        if (!src) return fail("grep: missing input");
        const count = args.includes("-c");
        const pool = src.tailLines ? [...src.lines, ...src.tailLines] : src.lines;
        const matched = pool.filter((l) => l.includes(pattern));
        const out = count ? [String(matched.length)] : matched;
        // grep searches what is loaded: say so when that is only part of the real output
        if (partial(src)) out.push(dimNote(`grep searched only the ${pool.length} lines loaded in the game, not all ${src.virtualLines!.toLocaleString("en")}`));
        return { lines: out };
      }
      case "edit":
      case "nano": {
        if (!args[0]) return fail(`${cmd}: missing file name`);
        res.effects.push({ type: "edit", path: vfs.normalize(args[0]) });
        return { lines: [] };
      }
      case "open": {
        if (!args[0]) return fail("open: missing file operand");
        vfs.readFile(args[0]); // throws "No such file or directory" like the others
        res.effects.push({ type: "open", path: vfs.normalize(args[0]) });
        return { lines: [] };
      }
      case "nextflow":
        res.effects.push({ type: "nextflow", argv: args });
        return { lines: [] };
      case "samtools": {
        if (!ctx.samtools) return fail("samtools: not recorded in this build");
        const o = runSamtools(vfs, argv, ctx.samtools);
        res.err.push(...o.err);
        return { lines: o.lines, virtualLines: o.virtualLines, tailLines: o.tailLines };
      }
      case "mkdir": {
        const parents = args.some((a) => a === "-p" || a === "--parents");
        const targets = args.filter((a) => !a.startsWith("-"));
        if (targets.length === 0) return fail("mkdir: missing operand");
        for (const t of targets) {
          if (vfs.exists(t)) {
            if (!parents) res.err.push(`mkdir: cannot create directory ‘${t}’: File exists`);
            continue;
          }
          const norm = vfs.normalize(t);
          const parent = norm.slice(0, norm.lastIndexOf("/")) || "/";
          if (!parents && !vfs.isDir(parent)) res.err.push(`mkdir: cannot create directory ‘${t}’: No such file or directory`);
          else vfs.mkdirp(t);
        }
        return { lines: [] };
      }
      case "man": {
        if (!args[0]) return fail("What manual page do you want?\nFor example, try 'man STAR'.");
        res.effects.push({ type: "manual", tool: args[0] });
        return { lines: [] };
      }
      default:
        if (cmd !== undefined && TOOLS.has(cmd)) {
          res.effects.push({ type: "tool", argv });
          return { lines: [] };
        }
        // a classic slip: tool names are case-sensitive (STAR, not star)
        if (cmd !== undefined && [...TOOLS].some((t) => t.toLowerCase() === cmd.toLowerCase())) return fail(`bash: ${cmd}: command not found  (tool names are case-sensitive)`);
        return fail(`bash: ${cmd}: command not found`);
    }
  } catch (e) {
    if (e instanceof FsError) {
      const msg = e.message;
      if (cmd === "cd") return fail(`bash: ${msg}`);
      if (cmd === "ls") return fail(`ls: ${msg}`);
      if (cmd === "head" || cmd === "tail") return fail(`${cmd}: cannot open '${args.filter((a) => !a.startsWith("-") && !/^\d+$/.test(a)).pop()}' for reading: No such file or directory`);
      return fail(`${cmd}: ${msg}`);
    }
    throw e;
  }
}

function colourName(name: string, isDir: boolean): string {
  if (isDir) return `\u001b[1;34m${name}\u001b[0m`;
  if (name.endsWith(".gz")) return `\u001b[1;31m${name}\u001b[0m`;
  return name;
}

export function runShell(vfs: Vfs, line: string, ctx: ShellContext = {}): ShellResult {
  const res: ShellResult = { out: [], err: [], effects: [] };
  const segments = tokenize(line);
  let stream: Stream | null = null;
  for (const argv of segments) {
    stream = run(vfs, expandGlobs(vfs, argv), stream, res, ctx);
  }
  if (stream) res.out.push(...capScreen(stream, segments[segments.length - 1] ?? []));
  return res;
}

/** Most lines one command may print to the screen (instructor's decision, 2026-11-23). */
export const MAX_SCREEN_LINES = 50;

/**
 * A long file sent to the screen (`cat counts.tsv`) stops after MAX_SCREEN_LINES
 * lines, followed by a note that says so and how to look at part of a file. A
 * real terminal would print every line. Only the commands that print file
 * contents are cut; `head -n N` and `tail -n N` ask for a number of lines
 * themselves and are left alone. samtools cannot be given a file for head, so its
 * note repeats the typed command (`-H` included) with `| head` and `| tail`.
 */
const PRINTS_FILES = new Set(["cat", "zcat", "less", "grep", "samtools"]);
function capScreen(stream: Stream, last: string[]): string[] {
  const lastCmd = last[0];
  if (!lastCmd || !PRINTS_FILES.has(lastCmd) || stream.lines.length <= MAX_SCREEN_LINES) return stream.lines;
  const total = Math.max(stream.virtualLines ?? 0, stream.lines.length);
  const typed = last.join(" ");
  return [
    ...stream.lines.slice(0, MAX_SCREEN_LINES),
    `\u001b[33m◆ Output cut after ${MAX_SCREEN_LINES} of ${total.toLocaleString("en")} lines: a real terminal would print them all, and you could not read them.\u001b[0m`,
    lastCmd === "samtools"
      ? `\u001b[33m  To see the first lines, send them to head: ${typed} | head   (the last ones: ${typed} | tail)\u001b[0m`
      : "\u001b[33m  To see part of a file use head -n 20 <file> or tail -n 20 <file>; to count its lines, wc -l <file>.\u001b[0m",
  ];
}

const HELP = [
  "\u001b[1mHelix Station workstation — available commands\u001b[0m",
  "  ls [-l] [dir]         list files            cd <dir>      change directory",
  "  cat <file>            print a file          pwd           where am I?",
  "  head [-n N] <file>    first lines           tail [-n N]   last lines",
  "  zcat <file.gz>        decompress to screen  wc -l <file>  count lines",
  "  grep <text> [file]    find lines            clear         clear screen",
  "  edit <file>           open the built-in editor (or use ⬇/⬆ to edit on your computer)",
  "  open <report.html>    view an HTML report (e.g. results/fastqc/raw/…_fastqc.html)",
  "  mkdir <dir>           make a directory      man <tool>    this station's manual page",
  "  wget <url> · gunzip <file.gz>          fetch and unpack the reference files (Alignment Starfield, Salmon Run)",
  "  fastqc · trim_galore · STAR · salmon   the pipeline's tools, each at its own station",
  "  samtools view <file.bam> | head        a BAM file's first alignments, as text (Alignment Starfield)",
  "  Rscript <script.R>                     run an R script (Observatory Deck)",
  "  nextflow run nf-core/rnaseq -r 3.27.0 -profile docker -params-file params.yaml [-resume]",
  "Pipes work too:  zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 8",
];
