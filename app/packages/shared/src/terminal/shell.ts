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
  /** The terminal's width in characters: `ls` lays out its names to fit it (80 if not given). */
  cols?: number;
  /** The shell's own texts, from ui.yaml (content as data): the client passes them in. */
  text?: Partial<Record<ShellTextId, string>>;
}

/**
 * The shell's own texts (help, notes about what the game loads, the screen cap) live in
 * ui.yaml under these ids; each may use only the {placeholders} listed. Real tools' and
 * bash's messages stay here, word for word as the real programs print them.
 */
export const SHELL_TEXTS = {
  shell_help: [],
  shell_gzip_binary: ["path"],
  shell_head_partial: ["shown", "total"],
  shell_tail_partial: ["shown", "total"],
  shell_grep_partial: ["shown", "total"],
  shell_case_sensitive: [],
  shell_man_missing: [],
  shell_samtools_missing: [],
  shell_cut: ["max", "total"],
  shell_cut_samtools: ["typed"],
  shell_cut_file: [],
  shell_rm_kept: [],
  shell_rm_interactive: [],
  shell_rm_help: [],
} as const satisfies Record<string, readonly string[]>;
export type ShellTextId = keyof typeof SHELL_TEXTS;

/** A text of the shell with its placeholders filled; a text the client did not pass shows its id. */
function say(ctx: ShellContext, id: ShellTextId, vars: Record<string, string | number> = {}): string {
  const text = ctx.text?.[id] ?? `[${id}]`;
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in vars ? String(vars[key]) : whole));
}

/**
 * `ls` on a terminal, as GNU ls does it (`-C`): the names fill columns from top
 * to bottom, each column as wide as its longest name plus two spaces, with as
 * many columns as fit the width. Sent into a pipe, `ls` prints one name per line.
 */
export function lsColumns(names: string[], width: number, shown: (name: string) => string = (n) => n): string[] {
  const n = names.length;
  if (n === 0) return [];
  for (let rows = 1; rows <= n; rows++) {
    const cols = Math.ceil(n / rows);
    const widths = Array.from({ length: cols }, (_, c) => Math.max(...names.slice(c * rows, (c + 1) * rows).map((s) => s.length)));
    const lineLen = widths.reduce((sum, w) => sum + w, 0) + 2 * (cols - 1);
    if (lineLen < width || rows === n) {
      return Array.from({ length: rows }, (_, r) => {
        const cells: string[] = [];
        for (let c = 0; c < cols; c++) {
          const name = names[c * rows + r];
          if (name === undefined) break;
          const last = c === cols - 1 || names[(c + 1) * rows + r] === undefined;
          cells.push(shown(name) + (last ? "" : " ".repeat(widths[c]! + 2 - name.length)));
        }
        return cells.join("");
      });
    }
  }
  return [];
}

/** True when a stream holds only the first lines of a longer output. */
const partial = (s: Stream): boolean => s.virtualLines !== undefined && s.virtualLines > s.lines.length;
const dimNote = (s: string) => `\u001b[2m(${s})\u001b[0m`;

export const COMMANDS = ["ls", "cd", "pwd", "mkdir", "rm", "rmdir", "cat", "less", "head", "tail", "zcat", "wc", "grep", "echo", "clear", "help", "history", "man", "edit", "nano", "open", "wget", "gunzip", "fastqc", "trim_galore", "STAR", "salmon", "Rscript", "nextflow", "samtools"];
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
    if ((a === "-n" || a === "--lines") && args[i + 1] !== undefined) {
      n = Number.parseInt(args[++i]!, 10);
    } else if (/^--lines=\d+$/.test(a)) n = Number.parseInt(a.slice("--lines=".length), 10);
    else if (/^-n\d+$/.test(a)) n = Number.parseInt(a.slice(2), 10);
    else if (/^-\d+$/.test(a)) n = Number.parseInt(a.slice(1), 10);
    else rest.push(a);
  }
  return { n: Number.isFinite(n) ? n : fallback, rest };
}

function readStream(vfs: Vfs, cmd: string, path: string, gunzip: boolean, ctx: ShellContext): Stream {
  const f = vfs.readFile(path);
  if (f.gz && !gunzip) {
    return { lines: [`\u001b[2m${say(ctx, "shell_gzip_binary", { path })}\u001b[0m`] };
  }
  if (!f.gz && gunzip && cmd === "zcat") {
    throw new FsError(`${path}: not in gzip format`);
  }
  const lines = f.content.endsWith("\n") ? f.content.slice(0, -1).split("\n") : f.content.split("\n");
  return { lines, virtualLines: f.lines, note: f.note };
}

function run(vfs: Vfs, argv: string[], stdin: Stream | null, res: ShellResult, ctx: ShellContext, toScreen: boolean): Stream {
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
      case "help": {
        const [title = "", ...rest] = say(ctx, "shell_help").replace(/\n+$/, "").split("\n");
        return { lines: [`\u001b[1m${title}\u001b[0m`, ...rest] };
      }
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
          } else {
            const isDir = new Set(entries.filter(([, node]) => node.kind === "dir").map(([name]) => name));
            const names = entries.map(([name]) => name);
            if (toScreen) out.push(...lsColumns(names, ctx.cols ?? 80, (name) => colourName(name, isDir.has(name))));
            else out.push(...names);
          }
        }
        return { lines: out };
      }
      case "cat":
      case "less":
      case "zcat": {
        if (args.length === 0 && stdin) return stdin;
        if (args.length === 0) return fail(`${cmd}: missing file operand`);
        const streams = args.map((p) => readStream(vfs, cmd, p, cmd === "zcat", ctx));
        const lines = streams.flatMap((s) => s.lines);
        const virtualLines = streams.every((s) => s.virtualLines !== undefined)
          ? streams.reduce((n, s) => n + (s.virtualLines ?? 0), 0)
          : undefined;
        return { lines, virtualLines, note: streams.find((s) => s.note)?.note };
      }
      case "head":
      case "tail": {
        const { n, rest } = lineOpt(args, 10);
        const src = rest.length ? readStream(vfs, cmd, rest[0]!, false, ctx) : stdin;
        if (!src) return fail(`${cmd}: missing file operand`);
        if (cmd === "tail" && src.tailLines && n <= src.tailLines.length) return { lines: src.tailLines.slice(-n) };
        const loaded = { shown: src.lines.length, total: (src.virtualLines ?? 0).toLocaleString("en") };
        if (cmd === "tail" && partial(src)) return fail(say(ctx, "shell_tail_partial", loaded));
        if (cmd === "head" && partial(src) && n > src.lines.length) {
          return { lines: [...src.lines, dimNote(say(ctx, "shell_head_partial", loaded))] };
        }
        return { lines: cmd === "head" ? src.lines.slice(0, n) : src.lines.slice(-n) };
      }
      case "wc": {
        const flag = args.find((a) => a.startsWith("-")) ?? "";
        const files = args.filter((a) => !a.startsWith("-"));
        const src = files.length ? readStream(vfs, cmd, files[0]!, false, ctx) : stdin;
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
        const src = files.length ? readStream(vfs, cmd, files[0]!, false, ctx) : stdin;
        if (!src) return fail("grep: missing input");
        const count = args.includes("-c");
        const pool = src.tailLines ? [...src.lines, ...src.tailLines] : src.lines;
        const matched = pool.filter((l) => l.includes(pattern));
        const out = count ? [String(matched.length)] : matched;
        // grep searches what is loaded: say so when that is only part of the real output
        if (partial(src)) out.push(dimNote(say(ctx, "shell_grep_partial", { shown: pool.length, total: src.virtualLines!.toLocaleString("en") })));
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
        if (!ctx.samtools) return fail(say(ctx, "shell_samtools_missing"));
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
          else vfs.mkdirp(t, true); // the trainee's own: rm and rmdir may delete it
        }
        return { lines: [] };
      }
      case "rm":
        return rm(vfs, args, res, ctx);
      case "rmdir":
        return rmdir(vfs, args, res, ctx);
      case "man": {
        if (!args[0]) return fail(say(ctx, "shell_man_missing"));
        res.effects.push({ type: "manual", tool: args[0] });
        return { lines: [] };
      }
      default:
        if (cmd !== undefined && TOOLS.has(cmd)) {
          res.effects.push({ type: "tool", argv });
          return { lines: [] };
        }
        // a classic slip: tool names are case-sensitive (STAR, not star)
        if (cmd !== undefined && [...TOOLS].some((t) => t.toLowerCase() === cmd.toLowerCase())) return fail(`bash: ${cmd}: command not found  ${say(ctx, "shell_case_sensitive")}`);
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

/**
 * GNU option parsing, as rm and rmdir do it: options may come before or after the file names (`rm raqqq -rf`),
 * `-rf` is `-r -f`, `--` ends the options, and a long option may be shortened while it stays unambiguous. Returns
 * the option letters (long options map to a letter) or the messages GNU prints for an unknown option.
 */
function gnuOptions(cmd: string, args: string[], short: string, long: Record<string, string>): { flags: Set<string>; operands: string[]; error?: string[] } {
  const flags = new Set<string>();
  const operands: string[] = [];
  const tryHelp = `Try '${cmd} --help' for more information.`;
  let ended = false;
  for (const a of args) {
    if (ended || a === "-" || !a.startsWith("-")) operands.push(a);
    else if (a === "--") ended = true;
    else if (a.startsWith("--")) {
      const name = a.slice(2).split("=")[0]!;
      const hits = Object.keys(long).filter((l) => l.startsWith(name));
      const key = long[name] ?? (hits.length === 1 ? long[hits[0]!] : undefined);
      if (key) flags.add(key);
      else if (hits.length > 1) return { flags, operands, error: [`${cmd}: option '${a}' is ambiguous; possibilities: ${hits.map((h) => `'--${h}'`).join(" ")}`, tryHelp] };
      else return { flags, operands, error: [`${cmd}: unrecognized option '${a}'`, tryHelp] };
    } else
      for (const ch of a.slice(1)) {
        if (!short.includes(ch)) return { flags, operands, error: [`${cmd}: invalid option -- '${ch}'`, tryHelp] };
        flags.add(ch);
      }
  }
  return { flags, operands };
}

/** Every path under a node, children before their directory, as `rm -rv` reports them. */
function removalOrder(vfs: Vfs, shown: string): Array<{ path: string; isDir: boolean }> {
  const node = vfs.get(shown);
  if (!node) return [];
  if (node.kind === "file") return [{ path: shown, isDir: false }];
  const base = shown.replace(/\/+$/, "");
  return [...Object.keys(node.children).sort().flatMap((name) => removalOrder(vfs, `${base}/${name}`)), { path: shown, isDir: true }];
}

/** The game's own notes among rm's errors: printed in grey, not in the red of the error lines. */
const greyNote = (ctx: ShellContext, id: "shell_rm_kept" | "shell_rm_interactive") => `\u001b[0m${dimNote(say(ctx, id))}`;
const keptNote = (ctx: ShellContext) => greyNote(ctx, "shell_rm_kept");

/**
 * rm (GNU coreutils), with its real messages. Only what the trainee made can go (Vfs.protectedIn): a station's file
 * gets "Permission denied", as a file of another user would, and nothing of that argument is deleted.
 */
function rm(vfs: Vfs, args: string[], res: ShellResult, ctx: ShellContext): Stream {
  const o = gnuOptions("rm", args, "rRfvdiI", {
    recursive: "r", force: "f", verbose: "v", dir: "d", interactive: "i", "one-file-system": "O", "preserve-root": "P", "no-preserve-root": "N", help: "h", version: "V",
  });
  if (o.error) {
    res.err.push(...o.error);
    return { lines: [] };
  }
  if (o.flags.has("h") || o.flags.has("V")) return { lines: say(ctx, "shell_rm_help").split("\n") };
  if (o.flags.has("i") || o.flags.has("I")) {
    res.err.push(greyNote(ctx, "shell_rm_interactive"));
    return { lines: [] };
  }
  const force = o.flags.has("f");
  const recursive = o.flags.has("r") || o.flags.has("R");
  if (o.operands.length === 0) {
    if (!force) res.err.push("rm: missing operand", "Try 'rm --help' for more information.");
    return { lines: [] };
  }
  const out: string[] = [];
  let kept = false;
  for (const t of o.operands) {
    const last = t.replace(/\/+$/, "").split("/").pop();
    const node = vfs.get(t);
    if (recursive && vfs.normalize(t) === "/") {
      res.err.push("rm: it is dangerous to operate recursively on '/'", "rm: use --no-preserve-root to override this failsafe");
      continue;
    }
    if ((last === "." || last === "..") && node?.kind === "dir" && (recursive || o.flags.has("d"))) {
      res.err.push(`rm: refusing to remove '.' or '..' directory: skipping '${t}'`);
      continue;
    }
    if (!node) {
      if (!force) res.err.push(`rm: cannot remove '${t}': No such file or directory`);
      continue;
    }
    if (node.kind === "dir" && !recursive) {
      if (!o.flags.has("d")) res.err.push(`rm: cannot remove '${t}': Is a directory`);
      else if (Object.keys(node.children).length) res.err.push(`rm: cannot remove '${t}': Directory not empty`);
      else if (!node.own) {
        res.err.push(`rm: cannot remove '${t}': Permission denied`);
        kept = true;
      } else {
        if (o.flags.has("v")) out.push(`removed directory '${t}'`);
        vfs.remove(t);
      }
      continue;
    }
    const blocked = vfs.protectedIn(t);
    if (blocked) {
      res.err.push(`rm: cannot remove '${blocked}': Permission denied`);
      kept = true;
      continue;
    }
    if (o.flags.has("v")) out.push(...removalOrder(vfs, t).map((r) => (r.isDir ? `removed directory '${r.path}'` : `removed '${r.path}'`)));
    vfs.remove(t);
  }
  if (kept) res.err.push(keptNote(ctx));
  return { lines: out };
}

/** rmdir (GNU coreutils): removes empty directories only; -p also removes the parents named in the path. */
function rmdir(vfs: Vfs, args: string[], res: ShellResult, ctx: ShellContext): Stream {
  const o = gnuOptions("rmdir", args, "pv", { parents: "p", verbose: "v", "ignore-fail-on-non-empty": "F", help: "h", version: "V" });
  if (!o.error && (o.flags.has("h") || o.flags.has("V"))) return { lines: say(ctx, "shell_rm_help").split("\n") };
  if (o.error || o.operands.length === 0) {
    res.err.push(...(o.error ?? ["rmdir: missing operand", "Try 'rmdir --help' for more information."]));
    return { lines: [] };
  }
  const out: string[] = [];
  let kept = false;
  /** Remove one directory; false when it stays (the error is already printed). GNU words a parent's error (-p) apart. */
  const one = (t: string, parent = false): boolean => {
    if (o.flags.has("v")) out.push(`rmdir: removing directory, '${t}'`); // GNU says it before it tries
    const node = vfs.get(t);
    const last = t.replace(/\/+$/, "").split("/").pop();
    const why = !node
      ? "No such file or directory"
      : node.kind === "file"
        ? "Not a directory"
        : last === "." || last === ".."
          ? "Invalid argument"
          : Object.keys(node.children).length
            ? o.flags.has("F") ? null : "Directory not empty"
            : node.own
              ? undefined
              : "Permission denied";
    if (why === null) return false; // --ignore-fail-on-non-empty: silently left
    if (why) {
      res.err.push(`rmdir: failed to remove ${parent ? "directory " : ""}'${t}': ${why}`);
      if (why === "Permission denied") kept = true;
      return false;
    }
    vfs.remove(t);
    return true;
  };
  for (const t of o.operands) {
    if (!one(t) || !o.flags.has("p")) continue;
    // -p: a/b/c, then a/b, then a, as long as each is empty and may go
    const parts = t.replace(/\/+$/, "").split("/");
    for (let n = parts.length - 1; n > 0 && parts.slice(0, n).join("/") !== ""; n--) if (!one(parts.slice(0, n).join("/"), true)) break;
  }
  if (kept) res.err.push(keptNote(ctx));
  return { lines: out };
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
  for (let i = 0; i < segments.length; i++) {
    stream = run(vfs, expandGlobs(vfs, segments[i]!), stream, res, ctx, i === segments.length - 1);
  }
  if (stream) res.out.push(...capScreen(stream, segments[segments.length - 1] ?? [], ctx));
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
function capScreen(stream: Stream, last: string[], ctx: ShellContext): string[] {
  const lastCmd = last[0];
  if (!lastCmd || !PRINTS_FILES.has(lastCmd) || stream.lines.length <= MAX_SCREEN_LINES) return stream.lines;
  const total = Math.max(stream.virtualLines ?? 0, stream.lines.length);
  const yellow = (s: string) => `\u001b[33m${s}\u001b[0m`;
  return [
    ...stream.lines.slice(0, MAX_SCREEN_LINES),
    yellow(say(ctx, "shell_cut", { max: MAX_SCREEN_LINES, total: total.toLocaleString("en") })),
    yellow(lastCmd === "samtools" ? say(ctx, "shell_cut_samtools", { typed: last.join(" ") }) : say(ctx, "shell_cut_file")),
  ];
}
