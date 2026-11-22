import { useEffect, useRef, useState } from "react";
import type * as Phaser from "phaser";
import { CHECKPOINTS, t } from "@ttt/shared";
import { bus } from "./bus";
import { ROOMS, SEQUENCES, STATIONS } from "./content";
import { createGame } from "./game/WorldScene";
import { me, useStore } from "./store";
import { Hud } from "./ui/Hud";
import { Notebook } from "./ui/Notebook";
import { SequenceView } from "./ui/SequenceView";
import { Title } from "./ui/Title";
import { GmConsole } from "./ui/GmConsole";
import { Projector } from "./ui/Projector";
import { HelperBot } from "./ui/HelperBot";
import { setGameInstance } from "./testapi";

export function App() {
  const screen = useStore((s) => s.ui.screen);
  return screen === "title" ? <Title /> : <GameScreen />;
}

function GameScreen() {
  const host = useRef<HTMLDivElement>(null);
  const ui = useStore((s) => s.ui);
  const game = useStore((s) => s.game);
  const { setUi, dispatch, toast } = useStore.getState();

  useEffect(() => {
    if (!host.current) return;
    const g: Phaser.Game = createGame(host.current);
    setGameInstance(g);
    return () => {
      setGameInstance(null);
      g.destroy(true);
    };
  }, []);

  useEffect(() => {
    const offs = [
      bus.on("nearStation", ({ stationId }) => useStore.getState().setUi({ nearStation: stationId })),
      bus.on("roomChanged", ({ roomId }) => {
        const s = useStore.getState();
        const g = s.game;
        if (g) s.dispatch({ type: "enterRoom", playerId: g.humanId, room: roomId });
        s.setUi({ room: roomId });
      }),
      bus.on("interact", ({ stationId }) => openStation(stationId)),
    ];
    return () => offs.forEach((o) => o());
  }, []);

  useEffect(() => {
    bus.emit("inputEnabled", { enabled: ui.panel === null });
  }, [ui.panel]);

  // entering an area shows its name and what happens there for a few seconds (the HUD keeps the name)
  const [banner, setBanner] = useState<string | null>(null);
  useEffect(() => {
    setBanner(ui.room);
    const timer = setTimeout(() => setBanner(null), 4500);
    return () => clearTimeout(timer);
  }, [ui.room]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable || target.closest(".xterm"))) return;
      const s = useStore.getState();
      if (e.key === "Escape" && s.ui.panel) s.setUi({ panel: null });
      else if (e.key === "Escape" && s.ui.projector) s.setUi({ projector: false });
      else if (e.key === "Escape" && s.ui.gmOpen) s.setUi({ gmOpen: false });
      if (e.key === "n" || e.key === "N") {
        // N opens the Lab Notebook and closes it again
        if (!s.ui.panel) s.setUi({ panel: { kind: "notebook" } });
        else if (s.ui.panel.kind === "notebook") s.setUi({ panel: null });
      }
      if ((e.key === "g" || e.key === "G") && s.game?.mode === "rehearsal") s.setUi({ gmOpen: !s.ui.gmOpen });
      if ((e.key === "p" || e.key === "P") && s.game?.mode === "rehearsal") s.setUi({ projector: !s.ui.projector });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const near = ui.nearStation ? STATIONS.get(ui.nearStation) : null;
  // Act I stations share one room: say clearly when one is not open yet, and what to do first.
  const nearSeq = near ? SEQUENCES.get(near.sequence) : undefined;
  const meNow = me(game);
  const lockedBy = nearSeq?.requires && meNow && !meNow.checkpoints.includes(nearSeq.requires) ? CHECKPOINTS.find((c) => c.id === nearSeq.requires) : undefined;
  const lockStation = lockedBy ? [...STATIONS.values()].find((st) => SEQUENCES.get(st.sequence)?.completes === lockedBy.id) : undefined;
  const room = ROOMS.get(ui.room);

  return (
    <div className="game-root">
      <div className="game-canvas" ref={host} data-testid="game-canvas" />
      <Hud />
      {near && !ui.panel && (
        <div className={`prompt ${lockedBy ? "locked" : ""}`} data-testid="interact-prompt">
          {lockedBy ? (
            <>
              <span className="lock" aria-hidden />
              {t(near.name)} — not yet. First: {lockedBy.label}
              {lockStation ? ` (${t(lockStation.name)})` : ""}.
            </>
          ) : (
            <>
              <span className="kbd">E</span> {near.kind === "npc" || near.kind === "hologram" ? "Talk to" : "Use"} {t(near.name)}
            </>
          )}
        </div>
      )}
      {room && !ui.panel && banner === ui.room && (
        <div className="room-banner" key={ui.room} role="status" data-testid="room-banner">
          <strong>{t(room.name)}</strong>
          <span>{t(room.blurb)}</span>
        </div>
      )}
      {ui.gmOpen && game?.mode === "rehearsal" && <GmConsole />}
      {ui.projector && game?.mode === "rehearsal" && <Projector onClose={() => setUi({ projector: false })} />}
      {ui.panel?.kind === "sequence" && <SequenceView key={ui.panel.sequenceId} sequenceId={ui.panel.sequenceId} onClose={() => setUi({ panel: null })} />}
      {ui.panel?.kind === "notebook" && (
        <div className="overlay" onClick={() => setUi({ panel: null })}>
          <Notebook onClose={() => setUi({ panel: null })} />
        </div>
      )}
      {game?.paused && game.mode === "rehearsal" && !ui.gmOpen && <div className="paused-banner"><span>The Director paused the class</span></div>}
      <HelperBot />
      <div className="toast-stack" aria-live="polite">
        {ui.toasts.map((tt) => (
          <div className="toast" key={tt.id}>
            {tt.text}
          </div>
        ))}
      </div>
    </div>
  );

  function openStation(stationId: string) {
    const st = STATIONS.get(stationId);
    const seq = st ? SEQUENCES.get(st.sequence) : undefined;
    const s = useStore.getState();
    if (!st || !seq || s.ui.panel) return;
    const p = me(s.game);
    if (seq.requires && p && !p.checkpoints.includes(seq.requires)) {
      const need = CHECKPOINTS.find((c) => c.id === seq.requires);
      toast(`Not yet — first: ${need?.label ?? seq.requires}.`);
      return;
    }
    setUi({ panel: { kind: "sequence", sequenceId: seq.id, stationId } });
    void dispatch;
  }
}
