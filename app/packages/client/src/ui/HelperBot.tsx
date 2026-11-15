/**
 * K-mer, the optional helper bot (ADR-0008). The button only appears when the
 * server says the bot is switched on (app/.env). Questions go to this game's
 * own server, which adds the station's requirements and asks the model; the
 * API key never reaches the browser. Nothing is stored.
 */
import { useEffect, useRef, useState } from "react";
import { PARTNER_ID, PARTNER_NAME, robotTarget, t, teamOf } from "@ttt/shared";
import { bus } from "../bus";
import { ROOMS } from "../content";
import { useStore } from "../store";

interface Msg {
  role: "user" | "assistant";
  text: string;
  error?: boolean;
}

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
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const ctx = useStore((s) => s.ui.helper);
  const room = useStore((s) => s.ui.room);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let alive = true;
    fetch("api/helper/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (!alive) return;
        const next = s && typeof s.enabled === "boolean" ? s : { enabled: false, name: "" };
        setStatus(next);
        useStore.getState().setUi({ helperOn: next.enabled }); // the team robots appear in the world
      })
      .catch(() => alive && setStatus({ enabled: false, name: "" })); // static hosting: no server, no bot
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => bus.on("openHelper", () => setOpen(true)), []); // a click on the team's robot
  const game = useStore((s) => s.game);
  const dispatch = useStore((s) => s.dispatch);
  const team = game ? teamOf(game, game.humanId) : null;
  const follows = game && team ? robotTarget(game, team) : null;
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs, busy]);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 30);
  }, [open]);

  if (!status?.enabled) return null;

  const ask = async () => {
    const question = draft.trim();
    if (!question || busy) return;
    const history = msgs.filter((m) => !m.error).map(({ role, text }) => ({ role, text }));
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setDraft("");
    setBusy(true);
    try {
      const res = await fetch("api/helper/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Helper-Client": clientId() },
        body: JSON.stringify({ console: ctx?.console, place: t(ROOMS.get(room)?.name), question, history, attempt: ctx?.attempt, done: ctx?.done }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      setMsgs((m) => [...m, data.answer ? { role: "assistant", text: data.answer } : { role: "assistant", text: data.error ?? "No answer.", error: true }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", text: "K-mer cannot be reached right now. The manual and the hints still work.", error: true }]);
    } finally {
      setBusy(false);
      setTimeout(() => input.current?.focus(), 30);
    }
  };

  return (
    <div className="helper" data-testid="helper">
      {open && (
        <div className="helper-panel" role="dialog" aria-label={`${status.name}, the helper bot`} data-testid="helper-panel">
          <header>
            <strong>{status.name}</strong>
            <span className="badge">AI helper</span>
            <button className="btn" onClick={() => setOpen(false)} aria-label="Close the helper" data-testid="helper-close">
              <span className="icon-x" aria-hidden />
            </button>
          </header>
          {team && game?.mode === "solo" && (
            <div className="helper-follow" role="group" aria-label="Who K-mer follows">
              K-mer follows:
              {[
                [game.humanId, "You"],
                [PARTNER_ID, PARTNER_NAME],
              ].map(([id, label]) => (
                <button key={id} className={`btn ${follows === id ? "primary" : ""}`} aria-pressed={follows === id} onClick={() => dispatch({ type: "robotFollow", team: team.id, follow: id! })} data-testid={`helper-follow-${id}`}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="helper-list" ref={list} aria-live="polite">
            {msgs.length === 0 && (
              <div className="helper-empty">
                Ask about a tool, an option, an error message or an idea. I see which station you are at and what your last command did not
                meet. I give hints first, not answers.
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`helper-msg ${m.role} ${m.error ? "error" : ""}`} data-testid={`helper-msg-${m.role}`}>
                <Rich text={m.text} />
              </div>
            ))}
            {busy && <div className="helper-msg assistant thinking">thinking…</div>}
          </div>
          <div className="helper-input">
            <textarea
              ref={input}
              value={draft}
              maxLength={600}
              rows={2}
              placeholder="Your question…"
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
              Ask
            </button>
          </div>
          <div className="helper-note">
            Your question is sent to an AI service (Anthropic) through this station's server. Do not write names or personal information.
            The AI can be wrong: the manual and the tool's own messages have the last word.
          </div>
        </div>
      )}
      <button className="helper-fab" onClick={() => setOpen(!open)} aria-expanded={open} data-testid="helper-toggle">
        {open ? "Hide" : "Ask"} {status.name}
      </button>
    </div>
  );
}
