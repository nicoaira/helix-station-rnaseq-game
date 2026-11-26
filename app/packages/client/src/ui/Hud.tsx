import { useMemo } from "react";
import { carriedDrive, CHECKPOINTS, driveInHands, progressIndex, t } from "@ttt/shared";
import { isPreview, useAccount } from "../account";
import { ROOMS, uiText } from "../content";
import { drive } from "../game/gfx/conduit";
import { me, useStore } from "../store";

const DECK = { bench: "Bench Deck · Act I", flow: "Flow Deck · Acts II–III", observatory: "Observatory Deck · Act IV" } as const;

export function Hud() {
  const game = useStore((s) => s.game);
  const ui = useStore((s) => s.ui);
  const setUi = useStore((s) => s.setUi);
  const admin = useAccount((s) => s.session?.admin === true);
  const p = me(game);
  const room = ROOMS.get(ui.room);
  const idx = p ? progressIndex(p.checkpoints) : -1;
  // the data drive: filled at the sequencer's workstation and kept to the end (never lost, ADR-0013)
  const onDrive = p ? carriedDrive(p.checkpoints) : null;
  const driveIcon = useMemo(() => (onDrive ? drive(onDrive).toDataURL(3) : ""), [onDrive]);
  return (
    <div className="hud" data-testid="hud">
      <div>
        <div className="room" data-testid="hud-room">{room ? t(room.name) : "Helix Station"}</div>
        <div className="deck">{room?.deck === "command" ? uiText("command_deck") : room ? DECK[room.deck] : ""}</div>
      </div>
      <div className="progress" title="Checkpoints" aria-label={`${idx + 1} of ${CHECKPOINTS.length} checkpoints`}>
        {CHECKPOINTS.map((c, i) => (
          <div key={c.id} className={`pip ${p?.checkpoints.includes(c.id) ? "done" : i === idx + 1 ? "current" : ""}`} title={c.label} />
        ))}
      </div>
      <span className="deck" data-testid="hud-next">{CHECKPOINTS[idx + 1] ? `Next: ${CHECKPOINTS[idx + 1]!.label}` : "Mission complete"}</span>
      <div className="spacer" />
      {onDrive && (
        <span
          className="drive-chip"
          data-testid="hud-drive"
          data-drive={onDrive}
          title={`${uiText("drive_title")}: ${uiText(`drive_${onDrive}`)}. ${uiText(driveInHands(p!.checkpoints) ? "drive_hint_hands" : "drive_hint_pocket")}`}
        >
          <img src={driveIcon} alt="" width={42} height={27} style={{ imageRendering: "pixelated" }} />
          <span>
            <span className="drive-name">{uiText("drive_title")}</span>
            <span className="drive-what">{uiText(`drive_${onDrive}`)}</span>
          </span>
        </span>
      )}
      <button className="btn" onClick={() => setUi({ panel: { kind: "notebook" } })} data-testid="btn-notebook">
        Lab Notebook <span className="kbd">N</span>
      </button>
      {admin && !isPreview() && (
        <button id="instructor-stations-trigger" className="btn" aria-haspopup="dialog" onClick={() => setUi({ panel: { kind: "instructor-stations" } })} data-testid="btn-instructor-stations">
          {uiText("account_stations_title")}
        </button>
      )}
      <button className="btn" onClick={() => setUi({ screen: "title", panel: null })}>Menu</button>
    </div>
  );
}
