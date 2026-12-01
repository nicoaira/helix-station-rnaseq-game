/**
 * K-mer, the optional helper bot (ADR-0008). The button only appears when the
 * server says the bot is switched on (app/.env). Questions go to this game's
 * own server, which adds the station's requirements and the open page's text
 * (from the ids in askBody) and asks the model; the API key never reaches the
 * browser.
 */
import { useEffect, useRef, useState } from "react";
import { bus } from "../bus";
import { uiText } from "../content";
import { useStore } from "../store";
import { activeChat, addQuestion, addReply, deleteChat, emptyChats, historyOf, MAX_CHATS, openChat, startNew, type Chats } from "./helperChats";
import { askBody, quizSuggestion } from "./helperWhere";

function clientId(): string {
  try {
    let id = sessionStorage.getItem("ttt.helper.id");
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem("ttt.helper.id", id);
    }
    return id;
  } catch {
    return "anon";
  }
}

/** Plain text with `code` spans; no HTML from the model is ever rendered. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`\n]+`)/g).map((part, i) =>
        part.startsWith("`") && part.endsWith("`") && part.length > 2 ? <code key={i}>{part.slice(1, -1)}</code> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export function HelperBot() {
  const [status, setStatus] = useState<{ enabled: boolean; name: string } | null>(null);
  const [open, setOpen] = useState(false);
  // the conversations live in this panel's memory only: nothing is stored (ADR-0008)
  const [chats, setChats] = useState<Chats>(emptyChats);
  /** The conversation waiting for an answer: one question at a time. */
  const [pending, setPending] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);
  const [draft, setDraft] = useState("");
  const suggestion = useStore((state) => quizSuggestion(state.ui));
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const listToggle = useRef<HTMLButtonElement>(null);
  const chat = activeChat(chats);
  const busy = pending !== null;
  const thinking = busy && pending === chats.active;

  useEffect(() => {
    let alive = true;
    fetch("api/helper/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (!alive) return;
        const next = s && typeof s.enabled === "boolean" ? s : { enabled: false, name: "" };
        setStatus(next);
        useStore.getState().setUi({ helperOn: next.enabled });
      })
      .catch(() => alive && setStatus({ enabled: false, name: "" })); // static hosting: no server, no bot
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => bus.on("openHelper", () => setOpen(true)), []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [chat, thinking, showList]);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 30);
  }, [open]);

  if (!status?.enabled) return null;

  const focusInput = () => setTimeout(() => input.current?.focus(), 30);

  const ask = async (prompt = draft) => {
    const question = prompt.trim();
    if (!question || busy) return;
    const history = historyOf(chat);
    const { chats: next, id } = addQuestion(chats, question);
    setChats(next);
    setDraft("");
    setPending(id);
    try {
      const res = await fetch("api/helper/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Helper-Client": clientId() },
        // ids of the open page and the pages passed, never their text or pictures; no nickname (ADR-0008)
        body: JSON.stringify(askBody(question, history, useStore.getState().ui)),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      setChats((s) => addReply(s, id, data.answer ? { role: "assistant", text: data.answer } : { role: "assistant", text: data.error ?? uiText("helper_no_answer"), error: true }));
    } catch {
      setChats((s) => addReply(s, id, { role: "assistant", text: uiText("helper_unreachable"), error: true }));
    } finally {
      setPending(null);
      focusInput();
    }
  };

  const newChat = () => {
    setChats(startNew);
    setShowList(false);
    focusInput();
  };
  const pick = (id: string) => {
    setChats((s) => openChat(s, id));
    setShowList(false);
    focusInput();
  };
  const remove = (id: string) => {
    setChats((s) => deleteChat(s, id));
    listToggle.current?.focus();
  };

  return (
    <div className="helper" data-testid="helper">
      {open && (
        <div className="helper-panel" role="dialog" aria-label={uiText("helper_dialog_label", { name: status.name })} data-testid="helper-panel">
          <header>
            <strong>{status.name}</strong>
            <span className="badge">{uiText("helper_badge")}</span>
            <button className="btn" onClick={() => setOpen(false)} aria-label={uiText("helper_close")} data-testid="helper-close">
              <span className="icon-x" aria-hidden />
            </button>
          </header>
          <div className="helper-bar">
            <button
              ref={listToggle}
              className="btn"
              onClick={() => setShowList(!showList)}
              aria-expanded={showList}
              aria-controls="helper-chats"
              data-testid="helper-chats-toggle"
            >
              {uiText("helper_conversations", { n: chats.list.length })}
            </button>
            <button className="btn" onClick={newChat} disabled={!showList && chats.active === null} data-testid="helper-new">
              {uiText("helper_new")}
            </button>
          </div>
          {showList ? (
            <div className="helper-list helper-chats" id="helper-chats" data-testid="helper-chat-list">
              {chats.list.length === 0 ? (
                <div className="helper-empty">{uiText("helper_chats_empty")}</div>
              ) : (
                <ul>
                  {chats.list.map((c) => (
                    <li key={c.id} className={c.id === chats.active ? "open" : undefined}>
                      <button className="helper-chat" onClick={() => pick(c.id)} aria-current={c.id === chats.active || undefined} data-testid="helper-chat">
                        <span className="title">{c.title}</span>
                        {c.id === chats.active && <span className="badge">{uiText("helper_chat_open")}</span>}
                      </button>
                      <button className="btn" onClick={() => remove(c.id)} aria-label={uiText("helper_delete", { title: c.title })} data-testid="helper-chat-delete">
                        <span className="icon-x" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="helper-empty">{uiText("helper_chats_note", { max: MAX_CHATS })}</div>
            </div>
          ) : (
            <div className="helper-list" ref={list} aria-live="polite">
              {!chat && (
                <div className="helper-empty">
                  {uiText("helper_intro")}
                  <p>{uiText("helper_privacy")}</p>
                </div>
              )}
              {chat?.msgs.map((m, i) => (
                <div key={i} className={`helper-msg ${m.role} ${m.error ? "error" : ""}`} data-testid={`helper-msg-${m.role}`}>
                  <Rich text={m.text} />
                </div>
              ))}
              {thinking && <div className="helper-msg assistant thinking">{uiText("helper_thinking")}</div>}
            </div>
          )}
          {!showList && suggestion && (
            <div className="helper-bar">
              <button className="btn" onClick={() => void ask(suggestion)} disabled={busy} data-testid="helper-quiz-suggestion">
                {suggestion}
              </button>
            </div>
          )}
          {!showList && (
            <div className="helper-input">
              <textarea
                ref={input}
                value={draft}
                maxLength={600}
                rows={2}
                placeholder={uiText("helper_placeholder")}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation(); // typing must not move the trainee or turn pages
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void ask();
                  }
                  if (e.key === "Escape") setOpen(false);
                }}
                data-testid="helper-input"
              />
              <button className="btn primary" onClick={() => void ask()} disabled={busy || !draft.trim()} data-testid="helper-send">
                {uiText("helper_ask")}
              </button>
            </div>
          )}
          <div className="helper-note">{uiText("helper_note")}</div>
        </div>
      )}
      <button className="helper-fab" onClick={() => setOpen(!open)} aria-expanded={open} data-testid="helper-toggle">
        {uiText(open ? "helper_hide" : "helper_show", { name: status.name })}
      </button>
    </div>
  );
}
