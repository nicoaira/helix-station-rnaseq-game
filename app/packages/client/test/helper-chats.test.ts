import { describe, expect, it } from "vitest";
import {
  activeChat,
  addQuestion,
  addReply,
  chatTitle,
  deleteChat,
  emptyChats,
  historyOf,
  MAX_CHATS,
  MAX_MSGS,
  openChat,
  startNew,
  TITLE_LENGTH,
  type Chats,
} from "../src/ui/helperChats";

const ask = (s: Chats, q: string): Chats => addQuestion(s, q).chats;

describe("K-mer conversations (helperChats)", () => {
  it("starts with no conversation listed; the first question creates one, titled from it", () => {
    const s0 = emptyChats();
    expect(s0.list).toEqual([]);
    expect(activeChat(s0)).toBeUndefined();
    const { chats, id } = addQuestion(s0, "What does  --stringency\n do?");
    expect(id).toBe("c1");
    expect(chats.active).toBe("c1");
    expect(chats.list).toHaveLength(1);
    expect(chats.list[0]!.title).toBe("What does --stringency do?");
    expect(chats.list[0]!.msgs).toEqual([{ role: "user", text: "What does  --stringency\n do?" }]);
  });

  it("keeps asking in the open conversation until a new one is started", () => {
    let s = ask(emptyChats(), "first");
    s = addReply(s, "c1", { role: "assistant", text: "answer" });
    s = ask(s, "follow-up");
    expect(s.list).toHaveLength(1);
    expect(s.list[0]!.msgs.map((m) => m.text)).toEqual(["first", "answer", "follow-up"]);

    s = startNew(s);
    expect(s.active).toBeNull();
    expect(s.list).toHaveLength(1); // an empty new conversation is not listed
    expect(startNew(s)).toBe(s);
    s = ask(s, "second topic");
    expect(s.list.map((c) => c.id)).toEqual(["c2", "c1"]); // newest first
    expect(s.active).toBe("c2");
    expect(s.list[1]!.msgs).toHaveLength(3); // the first conversation is untouched
  });

  it("switches between conversations and ignores unknown ids", () => {
    let s = ask(startNew(ask(emptyChats(), "one")), "two");
    s = openChat(s, "c1");
    expect(activeChat(s)?.title).toBe("one");
    expect(openChat(s, "c99")).toBe(s);
    s = ask(s, "more on one");
    expect(s.list.find((c) => c.id === "c1")!.msgs.map((m) => m.text)).toEqual(["one", "more on one"]);
    expect(s.list.find((c) => c.id === "c2")!.msgs).toHaveLength(1);
  });

  it("files an answer under the conversation that asked, even after switching; drops it if that one was deleted", () => {
    const first = addQuestion(emptyChats(), "slow question");
    let s = startNew(first.chats);
    s = addReply(s, first.id, { role: "assistant", text: "late answer" });
    expect(s.active).toBeNull();
    expect(s.list[0]!.msgs.at(-1)).toEqual({ role: "assistant", text: "late answer" });

    const again = addQuestion(s, "another");
    const gone = deleteChat(again.chats, again.id);
    expect(addReply(gone, again.id, { role: "assistant", text: "x" })).toBe(gone);
  });

  it("deletes a conversation; deleting the open one leaves a new empty conversation open", () => {
    let s = ask(startNew(ask(emptyChats(), "one")), "two"); // c2 open
    s = deleteChat(s, "c1");
    expect(s.list.map((c) => c.id)).toEqual(["c2"]);
    expect(s.active).toBe("c2");
    s = deleteChat(s, "c2");
    expect(s.list).toEqual([]);
    expect(s.active).toBeNull();
    expect(deleteChat(s, "c2")).toBe(s);
  });

  it(`keeps at most ${MAX_CHATS} conversations, dropping the oldest`, () => {
    let s = emptyChats();
    for (let i = 1; i <= MAX_CHATS + 1; i++) s = ask(startNew(s), `question ${i}`);
    expect(s.list).toHaveLength(MAX_CHATS);
    expect(s.list[0]!.title).toBe(`question ${MAX_CHATS + 1}`);
    expect(s.list.some((c) => c.id === "c1")).toBe(false);
    expect(s.list.at(-1)!.id).toBe("c2");
    expect(s.active).toBe(`c${MAX_CHATS + 1}`);
  });

  it(`keeps at most ${MAX_MSGS} messages per conversation`, () => {
    let s = ask(emptyChats(), "q0");
    for (let i = 1; i < MAX_MSGS + 5; i++) s = addReply(s, "c1", { role: "assistant", text: `a${i}` });
    const msgs = s.list[0]!.msgs;
    expect(msgs).toHaveLength(MAX_MSGS);
    expect(msgs.at(-1)!.text).toBe(`a${MAX_MSGS + 4}`);
    expect(s.list[0]!.title).toBe("q0"); // the title stays
  });

  it("shortens long titles at a word, with an ellipsis", () => {
    expect(chatTitle("  short\tone ")).toBe("short one");
    const long = chatTitle("Why does my STAR command say that the genome directory is missing?");
    expect(long.length).toBeLessThanOrEqual(TITLE_LENGTH);
    expect(long).toBe("Why does my STAR command say that the…");
    const noSpaces = chatTitle("x".repeat(80));
    expect(noSpaces).toBe(`${"x".repeat(TITLE_LENGTH - 1)}…`);
  });

  it("sends only the open conversation's last six turns, without error notes, each cut like the server does", () => {
    let s = ask(emptyChats(), "other conversation");
    s = ask(startNew(s), "q1");
    s = addReply(s, "c2", { role: "assistant", text: "K-mer cannot be reached", error: true });
    for (let i = 2; i <= 5; i++) {
      s = ask(s, `q${i}`);
      s = addReply(s, "c2", { role: "assistant", text: i === 5 ? "y".repeat(2000) : `a${i}` });
    }
    const history = historyOf(activeChat(s));
    expect(history).toHaveLength(6);
    expect(history.map((h) => h.text.slice(0, 2))).toEqual(["q3", "a3", "q4", "a4", "q5", "yy"]);
    expect(history.some((h) => h.text.includes("other") || h.text.includes("cannot be reached"))).toBe(false);
    expect(history.at(-1)!.text).toHaveLength(1500);
    expect(history.every((h) => !("error" in h))).toBe(true);
    expect(historyOf(undefined)).toEqual([]);
  });
});
