/**
 * Line editing for the simulated terminal, as bash (readline) does it, kept
 * free of any terminal library so it can be unit-tested:
 * - `applyKey`: what a key does to the line being typed;
 * - `cursorLayout`: where the cursor ends up when the line is longer than the
 *   screen is wide (the line wraps over several rows);
 * - `commonPrefix`: Tab completes as far as the candidates agree;
 * - `pastedLine`: pasted text as one line (bash's backslash line continuation).
 */

export interface LineState {
  line: string;
  /** Index in `line` where the next character goes. */
  cursor: number;
  /** Last text removed by a "kill" key (Ctrl-U, Ctrl-K, Ctrl-W, Alt-Backspace, Alt-D); Ctrl-Y puts it back. */
  kill: string;
}

const isWordChar = (c: string | undefined): boolean => c !== undefined && /[\p{L}\p{N}]/u.test(c);

/** Start of the word before the cursor: skip what is not a letter or digit, then the letters and digits (readline's backward-word). */
export function wordLeft(line: string, cursor: number): number {
  let i = cursor;
  while (i > 0 && !isWordChar(line[i - 1])) i--;
  while (i > 0 && isWordChar(line[i - 1])) i--;
  return i;
}

/** End of the word after the cursor (readline's forward-word). */
export function wordRight(line: string, cursor: number): number {
  let i = cursor;
  while (i < line.length && !isWordChar(line[i])) i++;
  while (i < line.length && isWordChar(line[i])) i++;
  return i;
}

/** Start of the blank-separated word before the cursor (Ctrl-W, readline's unix-word-rubout). */
export function blankWordLeft(line: string, cursor: number): number {
  let i = cursor;
  while (i > 0 && /\s/.test(line[i - 1]!)) i--;
  while (i > 0 && !/\s/.test(line[i - 1]!)) i--;
  return i;
}

/** Key sequences as xterm.js delivers them, grouped by what they do. */
const KEYS: Record<string, string[]> = {
  home: ["\u0001", "\u001b[H", "\u001bOH", "\u001b[1~"], // Ctrl-A, Home
  end: ["\u0005", "\u001b[F", "\u001bOF", "\u001b[4~"], // Ctrl-E, End
  left: ["\u001b[D", "\u001bOD", "\u0002"], // ←, Ctrl-B
  right: ["\u001b[C", "\u001bOC", "\u0006"], // →, Ctrl-F
  wordLeft: ["\u001b[1;5D", "\u001b[1;3D", "\u001bb", "\u001b[5D", "\u001b\u001b[D"], // Ctrl-←, Alt-←, Alt-B
  wordRight: ["\u001b[1;5C", "\u001b[1;3C", "\u001bf", "\u001b[5C", "\u001b\u001b[C"], // Ctrl-→, Alt-→, Alt-F
  backspace: ["\u007f"],
  delete: ["\u001b[3~", "\u0004"], // Delete, Ctrl-D (on a non-empty line)
  killWordBack: ["\u001b\u007f", "\u0008", "\u001b\u0008"], // Alt-Backspace, Ctrl-Backspace
  killBlankWordBack: ["\u0017"], // Ctrl-W
  killWordForward: ["\u001bd", "\u001b[3;3~", "\u001b[3;5~"], // Alt-D, Alt-Delete, Ctrl-Delete
  killToStart: ["\u0015"], // Ctrl-U
  killToEnd: ["\u000b"], // Ctrl-K
  yank: ["\u0019"], // Ctrl-Y
};
const ACTION = new Map<string, string>(Object.entries(KEYS).flatMap(([action, seqs]) => seqs.map((s) => [s, action] as const)));

/**
 * Apply one key (or pasted text) to the line. Returns null when the key is
 * not a line-editing key (Enter, Tab, history arrows, …), so the caller can
 * handle it.
 */
export function applyKey(s: LineState, data: string): LineState | null {
  const { line, cursor } = s;
  const cut = (from: number, to: number, moveTo: number): LineState => ({ line: line.slice(0, from) + line.slice(to), cursor: moveTo, kill: from === to ? s.kill : line.slice(from, to) });
  switch (ACTION.get(data)) {
    case "home":
      return { ...s, cursor: 0 };
    case "end":
      return { ...s, cursor: line.length };
    case "left":
      return { ...s, cursor: Math.max(0, cursor - 1) };
    case "right":
      return { ...s, cursor: Math.min(line.length, cursor + 1) };
    case "wordLeft":
      return { ...s, cursor: wordLeft(line, cursor) };
    case "wordRight":
      return { ...s, cursor: wordRight(line, cursor) };
    case "backspace":
      return cursor > 0 ? { ...s, line: line.slice(0, cursor - 1) + line.slice(cursor), cursor: cursor - 1 } : s;
    case "delete":
      return cursor < line.length ? { ...s, line: line.slice(0, cursor) + line.slice(cursor + 1) } : s;
    case "killWordBack": {
      const from = wordLeft(line, cursor);
      return cut(from, cursor, from);
    }
    case "killBlankWordBack": {
      const from = blankWordLeft(line, cursor);
      return cut(from, cursor, from);
    }
    case "killWordForward":
      return cut(cursor, wordRight(line, cursor), cursor);
    case "killToStart":
      return cut(0, cursor, 0);
    case "killToEnd":
      return cut(cursor, line.length, cursor);
    case "yank":
      return s.kill ? { ...s, line: line.slice(0, cursor) + s.kill + line.slice(cursor), cursor: cursor + s.kill.length } : s;
    default:
      return null;
  }
}

/** Insert typed or pasted text at the cursor. */
export function insertText(s: LineState, text: string): LineState {
  return { ...s, line: s.line.slice(0, s.cursor) + text + s.line.slice(s.cursor), cursor: s.cursor + text.length };
}

/**
 * Pasted text as one line. A backslash right before a line break joins the two lines, as in bash (a long command
 * copied from the instructor's cheatsheet ends its lines with " \"); any other line break becomes a space, because a
 * paste never runs a command by itself here. xterm.js turns pasted line breaks into "\r".
 */
export function pastedLine(text: string): string {
  return text.replace(/\\(?:\r\n?|\n)/g, "").replace(/[\r\n]+/g, " ");
}

/** The longest text every candidate starts with. */
export function commonPrefix(xs: readonly string[]): string {
  if (xs.length === 0) return "";
  let p = xs[0]!;
  for (const x of xs.slice(1)) {
    let i = 0;
    while (i < p.length && i < x.length && p[i] === x[i]) i++;
    p = p.slice(0, i);
  }
  return p;
}

export interface CursorLayout {
  /** Row (0 = the row of the prompt) where the text ends, counting the column after the last character. */
  endRow: number;
  /** The text fills its last row exactly: a line feed is needed before the cursor can sit on the next row. */
  endsAtEdge: boolean;
  /** Row and column (0-based) of the cursor. */
  row: number;
  col: number;
}

/**
 * Where things are on screen when `promptLen + lineLen` characters are written
 * from column 0 on a terminal `cols` wide, with the cursor before character
 * `cursor` of the line.
 */
export function cursorLayout(promptLen: number, lineLen: number, cursor: number, cols: number): CursorLayout {
  const w = Math.max(1, cols);
  const total = promptLen + lineLen;
  const at = promptLen + cursor;
  return { endRow: Math.floor(total / w), endsAtEdge: total > 0 && total % w === 0, row: Math.floor(at / w), col: at % w };
}
