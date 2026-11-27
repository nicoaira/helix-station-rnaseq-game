/**
 * K-mer's conversations (ADR-0008): pure state for the helper panel. It lives
 * only in the panel's memory, like the single chat before it: nothing is
 * stored, so the conversations end when the page reloads or the player leaves
 * the game.
 */

export interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  error?: boolean;
}

export interface Chat {
  id: string;
  /** The first question, shortened. */
  title: string;
  msgs: ChatMsg[];
}

export interface Chats {
  /** Newest first. */
  list: Chat[];
  /** The open conversation; null = a new one with no question yet (not listed). */
  active: string | null;
  /** Number of the next conversation id (no randomness, no clock). */
  next: number;
}

export const MAX_CHATS = 20;
export const MAX_MSGS = 60;
export const TITLE_LENGTH = 40;
// The server keeps the same (helper.ts MAX_HISTORY; 1,500 characters per turn).
const HISTORY_TURNS = 6;
const HISTORY_CHARS = 1500;

export const emptyChats = (): Chats => ({ list: [], active: null, next: 1 });

export function activeChat(s: Chats): Chat | undefined {
  return s.list.find((c) => c.id === s.active);
}

/** The question on one line, cut at a word to at most TITLE_LENGTH characters. */
export function chatTitle(question: string): string {
  const flat = question.replace(/\s+/g, " ").trim();
  if (flat.length <= TITLE_LENGTH) return flat;
  const cut = flat.slice(0, TITLE_LENGTH - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space >= TITLE_LENGTH / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

export function startNew(s: Chats): Chats {
  return s.active === null ? s : { ...s, active: null };
}

export function openChat(s: Chats, id: string): Chats {
  return s.list.some((c) => c.id === id) ? { ...s, active: id } : s;
}

export function deleteChat(s: Chats, id: string): Chats {
  const list = s.list.filter((c) => c.id !== id);
  if (list.length === s.list.length) return s;
  return { ...s, list, active: s.active === id ? null : s.active };
}

/** Adds a question to the open conversation, or starts one with it. Returns the id the answer goes to. */
export function addQuestion(s: Chats, question: string): { chats: Chats; id: string } {
  const msg: ChatMsg = { role: "user", text: question };
  const open = activeChat(s);
  if (open) return { chats: withMsg(s, open.id, msg), id: open.id };
  const id = `c${s.next}`;
  const chat: Chat = { id, title: chatTitle(question), msgs: [msg] };
  return { chats: { list: [chat, ...s.list].slice(0, MAX_CHATS), active: id, next: s.next + 1 }, id };
}

/** Files the answer under the conversation that asked, even if another one is open now. */
export function addReply(s: Chats, id: string, msg: ChatMsg): Chats {
  return withMsg(s, id, msg);
}

function withMsg(s: Chats, id: string, msg: ChatMsg): Chats {
  if (!s.list.some((c) => c.id === id)) return s; // deleted while K-mer was answering
  return { ...s, list: s.list.map((c) => (c.id === id ? { ...c, msgs: [...c.msgs, msg].slice(-MAX_MSGS) } : c)) };
}

/** What goes with a new question: only this conversation's last turns, without error notes. */
export function historyOf(chat: Chat | undefined): Array<{ role: ChatMsg["role"]; text: string }> {
  return (chat?.msgs ?? [])
    .filter((m) => !m.error)
    .slice(-HISTORY_TURNS)
    .map(({ role, text }) => ({ role, text: text.slice(0, HISTORY_CHARS) }));
}
