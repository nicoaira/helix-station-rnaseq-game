import { CHECKPOINTS, progressIndex, t, teamOf } from "@ttt/shared";
import { ROOMS } from "../content";
import { me, useStore } from "../store";

const DECK = { bench: "Bench Deck · Act I", flow: "Flow Deck · Acts II–III", observatory: "Observatory Deck · Act IV" } as const;

export function Hud() {
  const game = useStore((s) => s.game);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const p = me(game);
  const room = ROOMS.get(ui.room);
  const idx = p ? progressIndex(p.checkpoints) : -1;
  const team = game ? teamOf(game, game.humanId) : null;
  return (
    <div className="hud" data-testid="hud">
      <div>
        <div className="room" data-testid="hud-room">{room ? t(room.name) : "Helix Station"}</div>
        <div className="deck">{room ? DECK[room.deck] : ""}</div>
      </div>
      <div className="progress" title="Checkpoints" aria-label={`${idx + 1} of ${CHECKPOINTS.length} checkpoints`}>
        {CHECKPOINTS.map((c, i) => (
          <div key={c.id} className={`pip ${p?.checkpoints.includes(c.id) ? "done" : i === idx + 1 ? "current" : ""}`} title={`${c.label} (session ${c.session})`} />
        ))}
      </div>
      <span className="deck" data-testid="hud-next">{CHECKPOINTS[idx + 1] ? `Next: ${CHECKPOINTS[idx + 1]!.label}` : "Mission complete"}</span>
      <div className="spacer" />
      {team && (
        <span className="team-chip" data-testid="hud-team" title="Your team">
          <span className="dot" style={{ background: team.color }} aria-hidden />
          {team.name}
        </span>
      )}
      {game?.mode === "rehearsal" && (
        <button className="btn" onClick={() => setUi({ gmOpen: !ui.gmOpen })} data-testid="btn-gm">
          Director console <span className="kbd">G</span>
        </button>
      )}
      <button className="btn" onClick={() => setUi({ panel: { kind: "notebook" } })} data-testid="btn-notebook">
        Lab Notebook <span className="kbd">N</span>
      </button>
      <button className="btn" onClick={() => setUi({ screen: "title", panel: null, gmOpen: false })}>Menu</button>
    </div>
  );
}
