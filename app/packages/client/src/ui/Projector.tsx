/** Read-only big-screen class view for the projector (Director toggles with P). */
import { broadcastView, CHECKPOINTS, SAMPLES, t } from "@ttt/shared";
import { QUIZZES, uiText } from "../content";
import { useStore } from "../store";

export function Projector({ onClose }: { onClose: () => void }) {
  const game = useStore((s) => s.game);
  if (!game) return null;
  const trainees = Object.values(game.players).filter((p) => p.kind === "bot" || p.id !== game.humanId);
  const n = Math.max(1, trainees.length);
  const bc = game.broadcast ?? game.broadcastHistory[game.broadcastHistory.length - 1] ?? null;
  const quiz = bc ? QUIZZES.get(bc.quizId) : undefined;
  // an open vote shows only how many have voted (no bias); the counts per option appear when the Director closes it
  const view = bc && quiz ? broadcastView(bc, quiz.options.length, trainees.map((p) => p.id)) : null;
  const stuck = trainees.filter((p) => p.needsHelp).length;
  const alloc = game.allocation.locked;
  return (
    <div className="overlay projector" style={{ placeItems: "stretch", padding: 28 }} data-testid="projector">
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 24, alignContent: "start" }}>
        <section>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <h1 style={{ margin: 0, fontSize: 34 }}>Helix Station — class progress</h1>
            {game.settings.gmGates && (
              <span className="badge">{game.openUpTo === null ? "All stations open" : `Open up to: ${CHECKPOINTS.find((c) => c.id === game.openUpTo)?.label ?? game.openUpTo}`}</span>
            )}
            {game.paused && <span className="badge" style={{ color: "var(--warn)" }}>paused</span>}
          </div>
          <div className="tally" style={{ marginTop: 18, gap: 8 }}>
            {CHECKPOINTS.map((c) => {
              const k = trainees.filter((p) => p.checkpoints.includes(c.id)).length;
              return (
                <div className="row" key={c.id} style={{ gridTemplateColumns: "280px 1fr 40px", fontSize: 20 }}>
                  <span>{c.label}</span>
                  <div className="bar" style={{ height: 16 }}>
                    <div style={{ width: `${(100 * k) / n}%` }} />
                  </div>
                  <span>{k}</span>
                </div>
              );
            })}
          </div>
          <p className="muted-big" style={{ color: "var(--muted)", fontSize: 18 }}>
            {trainees.length} trainees · {stuck} asking for help
          </p>
        </section>
        <section style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {quiz && bc && view ? (
            <div className="stat" style={{ padding: 18 }} data-testid="projector-quiz" data-open={view.open ? "yes" : "no"}>
              <div className="muted-big" style={{ color: "var(--muted)" }}>{bc.closed ? "Last quiz" : "Live quiz"}</div>
              <h2 style={{ margin: "6px 0 14px", fontSize: 26 }}>{t(quiz.prompt)}</h2>
              {view.tally === null && (
                <div className="tally" style={{ gap: 10, marginBottom: 14 }} data-testid="projector-voted">
                  <div className="row" style={{ gridTemplateColumns: "1fr 200px 70px", fontSize: 20 }}>
                    <strong>{uiText("vote_progress", { voted: view.voted, voters: view.voters })}</strong>
                    <div className="bar" style={{ height: 16 }}>
                      <div style={{ width: `${view.voters ? (100 * view.voted) / view.voters : 0}%` }} />
                    </div>
                    <span>
                      {view.voted}/{view.voters}
                    </span>
                  </div>
                </div>
              )}
              <div className="tally" style={{ gap: 10 }}>
                {quiz.options.map((o, k) => (
                  <div className="row" key={k} style={{ gridTemplateColumns: view.tally ? "1fr 200px 40px" : "1fr", fontSize: 18 }}>
                    <span>
                      {bc.closed && o.correct ? <span className="mk-ok" role="img" aria-label="correct" /> : null}
                      {t(o.text)}
                    </span>
                    {view.tally && (
                      <>
                        <div className="bar" style={{ height: 16 }}>
                          <div className={o.correct ? "correct" : ""} style={{ width: `${(100 * (view.tally[k] ?? 0)) / n}%` }} />
                        </div>
                        <span>{view.tally[k] ?? 0}</span>
                      </>
                    )}
                  </div>
                ))}
              </div>
              {view.tally === null && <div style={{ fontSize: 16, color: "var(--muted)", marginTop: 10 }}>{uiText("vote_hidden")}</div>}
              {bc.closed && <div className="feedback" style={{ fontSize: 18 }}>{t(quiz.explain)}</div>}
            </div>
          ) : (
            <div className="stat muted-big" style={{ padding: 18, fontSize: 20 }}>No quiz yet — broadcast one from the Director console.</div>
          )}
          <div className="stat" style={{ padding: 18 }}>
            <div className="muted-big" style={{ color: "var(--muted)", marginBottom: 8 }}>Our experimental design</div>
            {alloc ? (
              <div className="tubes">
                {SAMPLES.map((s) => (
                  <div key={s.tube} className={`tube kit-${alloc[s.tube]}`} style={{ cursor: "default" }}>
                    <strong>Tube {s.tube}</strong> · Kit {alloc[s.tube]}
                    <div className={`cond ${s.condition}`}>{s.condition}</div>
                    <div style={{ fontSize: 16 }}>cell line {s.line}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: 18 }}>Not locked yet — the class is voting at the Briefing Corner.</div>
            )}
          </div>
        </section>
      </div>
      <button className="btn" onClick={onClose} style={{ position: "absolute", top: 16, right: 16 }} aria-label="Close projector view">
        Close <span className="kbd">P</span>
      </button>
    </div>
  );
}
