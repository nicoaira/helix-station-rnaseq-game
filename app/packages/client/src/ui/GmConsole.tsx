import { useState } from "react";
import { broadcastView, CHECKPOINTS, idleSeconds, progressIndex, SAMPLES, t } from "@ttt/shared";
import { QUIZZES, ROOMS, uiText } from "../content";
import { useStore } from "../store";

export function GmConsole() {
  const game = useStore((s) => s.game);
  const ui = useStore((s) => s.ui);
  const dispatch = useStore((s) => s.dispatch);
  const setUi = useStore((s) => s.setUi);
  const [quizId, setQuizId] = useState([...QUIZZES.keys()][0] ?? "");
  const [grant, setGrant] = useState(CHECKPOINTS[0]!.id);
  const [summon, setSummon] = useState("briefing");
  if (!game) return null;
  const trainees = Object.values(game.players).filter((p) => p.kind === "bot");
  const bc = game.broadcast;
  const quiz = bc ? QUIZZES.get(bc.quizId) : undefined;
  // while a vote is open only "x of y have voted" is shown; the counts per option come when it is closed
  const view = bc && quiz ? broadcastView(bc, quiz.options.length, trainees.map((p) => p.id)) : null;
  const answered = view?.voted ?? 0;
  const kitTubes = (kit: "A" | "B") => SAMPLES.filter((s) => game.allocation.locked?.[s.tube] === kit).map((s) => s.tube).join(", ");

  return (
    <aside className="gm" data-testid="gm-console">
      <div className="panel">
        <header>
          <h2>Director console</h2>
          <span className="badge">{trainees.length} trainees</span>
          <button className="btn" onClick={() => setUi({ gmOpen: false })} aria-label="Close director console">
            <span className="icon-x" aria-hidden />
          </button>
        </header>
        <div className="body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className={`btn ${game.paused ? "primary" : "warn"}`} onClick={() => dispatch({ type: "gmPause", paused: !game.paused })} data-testid="gm-pause">
              {game.paused ? "Resume all" : "Pause all"}
            </button>
            {/* the Director decides live how far teams may go; nothing is planned per session (ADR-0017) */}
            <label style={{ fontSize: 13 }}>
              Teams may go up to{" "}
              <select value={game.openUpTo ?? ""} onChange={(e) => dispatch({ type: "gmOpenUpTo", checkpoint: e.target.value || null })} data-testid="gm-open-up-to">
                {CHECKPOINTS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
                <option value="">All stations</option>
              </select>
            </label>
            <button className="btn" onClick={() => setUi({ projector: true })} data-testid="gm-projector">
              Projector view <span className="kbd">P</span>
            </button>
            <label style={{ fontSize: 13 }}>
              Speed{" "}
              <select value={ui.simSpeed} onChange={(e) => setUi({ simSpeed: Number(e.target.value) })} data-testid="gm-speed">
                {[1, 2, 4, 8].map((x) => (
                  <option key={x} value={x}>
                    ×{x}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <select value={grant} onChange={(e) => setGrant(e.target.value)} aria-label="Checkpoint to grant">
              {CHECKPOINTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <button className="btn" onClick={() => dispatch({ type: "gmGrant", checkpoint: grant })}>
              Grant to all
            </button>
            <select value={summon} onChange={(e) => setSummon(e.target.value)} aria-label="Room to summon to">
              {[...ROOMS.values()].map((r) => (
                <option key={r.id} value={r.id}>
                  {t(r.name)}
                </option>
              ))}
            </select>
            {game.summonRoom ? (
              <button className="btn primary" onClick={() => dispatch({ type: "gmSummon", room: null })}>
                Release summon
              </button>
            ) : (
              <button className="btn" onClick={() => dispatch({ type: "gmSummon", room: summon })}>
                Summon all
              </button>
            )}
          </div>

          <section>
            <strong>Broadcast quiz</strong>
            <div style={{ display: "flex", gap: 8, marginTop: 6, minWidth: 0 }}>
              <select value={quizId} onChange={(e) => setQuizId(e.target.value)} style={{ flex: 1, minWidth: 0, width: "100%" }} aria-label="Quiz">
                {[...QUIZZES.values()].map((q) => (
                  <option key={q.id} value={q.id}>
                    {t(q.prompt)}
                  </option>
                ))}
              </select>
              {bc && !bc.closed ? (
                <button className="btn primary" onClick={() => dispatch({ type: "gmCloseBroadcast" })}>
                  Close ({answered}/{trainees.length})
                </button>
              ) : (
                <button className="btn" onClick={() => dispatch({ type: "gmBroadcast", quizId })} data-testid="gm-broadcast">
                  Broadcast
                </button>
              )}
            </div>
            {bc && quiz && view && (
              <div className="tally" style={{ marginTop: 8 }} data-testid="gm-tally" data-open={view.open ? "yes" : "no"}>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>{t(quiz.prompt)}</div>
                {view.tally === null ? (
                  <>
                    <div className="row" data-testid="gm-voted">
                      <span>{uiText("vote_progress", { voted: view.voted, voters: view.voters })}</span>
                      <div className="bar">
                        <div style={{ width: `${view.voters ? (100 * view.voted) / view.voters : 0}%` }} />
                      </div>
                      <span>
                        {view.voted}/{view.voters}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted)" }}>{uiText("vote_hidden")}</div>
                  </>
                ) : (
                  quiz.options.map((o, k) => (
                    <div className="row" key={k}>
                      <span>
                        {o.correct ? <span className="mk-ok" role="img" aria-label="correct" /> : null}
                        {t(o.text)}
                      </span>
                      <div className="bar">
                        <div className={o.correct ? "correct" : ""} style={{ width: `${view.voters ? (100 * (view.tally![k] ?? 0)) / view.voters : 0}%` }} />
                      </div>
                      <span>{view.tally![k] ?? 0}</span>
                    </div>
                  ))
                )}
                {bc.closed && <div className="feedback">{t(quiz.explain)}</div>}
              </div>
            )}
          </section>

          <section>
            <strong>Tube split</strong>{" "}
            <span className="badge" data-testid="gm-split">{`Kit A: tubes ${kitTubes("A")} · Kit B: tubes ${kitTubes("B")}`}</span>
          </section>

          <section>
            <strong>Trainees</strong>
            <table className="data" style={{ marginTop: 6 }}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Kit · tube</th>
                  <th>Room</th>
                  <th>Progress</th>
                  <th>Idle</th>
                </tr>
              </thead>
              <tbody>
                {trainees.map((p) => {
                  const idx = progressIndex(p.checkpoints);
                  return (
                    <tr key={p.id} data-testid="gm-row">
                      <td>
                        {p.name}
                        {p.needsHelp && <span className="help-flag" title="Needs help"> ? help</span>}
                      </td>
                      <td>{p.squad ? `${p.squad}${p.tube ? ` · tube ${p.tube}` : ""}` : "—"}</td>
                      <td>{t(ROOMS.get(p.room)?.name ?? p.room)}</td>
                      <td>
                        {idx + 1}/{CHECKPOINTS.length}
                      </td>
                      <td>{idleSeconds(game, p)}s</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section>
            <strong>Log</strong>
            <div style={{ fontSize: 12, color: "var(--muted)", maxHeight: 140, overflow: "auto" }}>
              {game.events
                .slice(-40)
                .reverse()
                .map((e, k) => (
                  <div key={k}>{e.text}</div>
                ))}
            </div>
          </section>
        </div>
      </div>
    </aside>
  );
}
