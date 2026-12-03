import { useEffect, useRef, useState } from "react";
import type * as Phaser from "phaser";
import { CHECKPOINTS, stationUse, stepsOfParts, t, waitingFor, type Sequence } from "@ttt/shared";
import { accountRequired, applyDirectorJump, canEarn, loadSession, refreshAccess, useAccount, warnUnsaved } from "./account";
import { prepareStation, resetToStation } from "./stationJump";
import { LandingPage } from "./ui/LandingPage";
import { bus } from "./bus";
import { ROOMS, SEQUENCES, STATIONS, stationsOf, uiText } from "./content";
import { createGame } from "./game/WorldScene";
import { me, useStore } from "./store";
import { Hud } from "./ui/Hud";
import { InstructorStations } from "./ui/InstructorStations";
import { Notebook } from "./ui/Notebook";
import { SequenceView } from "./ui/SequenceView";
import { Title } from "./ui/Title";
import { HelperBot } from "./ui/HelperBot";
import { setGameInstance } from "./testapi";

export function App() {
  const screen = useStore((s) => s.ui.screen);
  const panelOpen = useStore((s) => !!s.ui.panel);
  const status = useAccount((s) => s.status);
  const saveFailed = useAccount((s) => s.saveFailed);
  const saveConflict = useAccount((s) => s.saveConflict);
  useEffect(() => {
    if (!accountRequired) return;
    void loadSession();
    const timer = setInterval(() => void refreshAccess(), 8_000);
    window.addEventListener("focus", refreshAccess);
    window.addEventListener("online", refreshAccess);
    window.addEventListener("beforeunload", warnUnsaved);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshAccess);
      window.removeEventListener("online", refreshAccess);
      window.removeEventListener("beforeunload", warnUnsaved);
    };
  }, []);
  if (accountRequired && status !== "signed-in") return <LandingPage />;
  const warning = (saveFailed || saveConflict) && <div className={panelOpen ? "toast-stack over-panel" : "toast-stack"} role="alert"><div className="toast">{uiText(saveConflict ? "account_save_conflict" : "account_save_failed")}</div></div>;
  return <>{screen === "title" ? <Title /> : <GameScreen />}{warning}</>;
}

function GameScreen() {
  const host = useRef<HTMLDivElement>(null);
  const ui = useStore((s) => s.ui);
  const game = useStore((s) => s.game);
  const { setUi, toast } = useStore.getState();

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

  const assignedJump = useAccount((s) => s.session?.jump?.id);
  useEffect(() => {
    // Let the trainee finish any open activity before moving them.
    if (!assignedJump || ui.panel) return;
    // The room banner names the room; this notice stays longer so it can be read beside it.
    const done = applyDirectorJump((jump) => (jump.reset ? resetToStation(jump.checkpoint) : prepareStation(jump.checkpoint, true)));
    // The restart notice asks for an action, so it stays long enough for a slower reader (pedagogy review, 2026-12-02).
    if (done) toast(uiText(done.reset ? "account_director_reset" : "account_director_jump"), done.reset ? 12000 : 8000);
  }, [assignedJump, ui.panel, toast]);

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
      if (e.key === "n" || e.key === "N") {
        // N opens the Lab Notebook and closes it again
        if (!s.ui.panel) s.setUi({ panel: { kind: "notebook" } });
        else if (s.ui.panel.kind === "notebook") s.setUi({ panel: null });
      }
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
  // a computer stays locked until the character beside it has explained the task
  // a station that waits for another talk first (the tubes wait for Dr. Vega's talk and question)
  const waiting = nearSeq && meNow && !lockedBy ? waitingFor(nearSeq, meNow, SEQUENCES) : null;
  const nearUse = near && nearSeq && meNow && !lockedBy && !waiting ? stationUse(near, nearSeq, meNow) : null;
  const nearTalker = nearSeq ? stationsOf(nearSeq.id).talk : undefined;
  const room = ROOMS.get(ui.room);

  return (
    <div className="game-root">
      <div className="game-canvas" ref={host} data-testid="game-canvas" />
      <Hud />
      {near && !ui.panel && (
        <div className={`prompt ${lockedBy || waiting || nearUse?.kind === "locked" ? "locked" : ""}`} data-testid="interact-prompt">
          {lockedBy ? (
            <>
              <span className="lock" aria-hidden />
              {uiText("prompt_locked_checkpoint", { station: t(near.name), checkpoint: lockedBy.label, where: lockStation ? ` (${t(lockStation.name)})` : "" })}
            </>
          ) : waiting ? (
            <>
              <span className="lock" aria-hidden />
              {uiText("prompt_locked_after", { station: t(near.name), talker: talkerOf(waiting) })}
            </>
          ) : nearUse?.kind === "locked" ? (
            <>
              <span className="lock" aria-hidden />
              {uiText("prompt_locked_brief", { station: t(near.name), talker: nearTalker ? t(nearTalker.name) : "" })}
            </>
          ) : (
            <>
              <span className="kbd">E</span> {uiText(near.kind === "npc" || near.part === "talk" ? "prompt_talk" : "prompt_use", { station: t(near.name) })}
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
      {ui.panel?.kind === "sequence" && (
        <SequenceView
          key={`${ui.panel.sequenceId}:${ui.panel.stationId}:${ui.panel.part ?? "revisit"}`}
          sequenceId={ui.panel.sequenceId}
          play={ui.panel.play}
          part={ui.panel.part}
          onClose={() => setUi({ panel: null })}
        />
      )}
      {ui.panel?.kind === "notebook" && (
        <div className="overlay" onClick={() => setUi({ panel: null })}>
          <Notebook onClose={() => setUi({ panel: null })} />
        </div>
      )}
      {ui.panel?.kind === "instructor-stations" && <InstructorStations />}
      <HelperBot />
      {/* Toasts are raised in the world and outlive it by up to 4.5 s: over a panel only the newest shows, in the strip
          above it (two stacked toasts reached its title and the terminal's first line: playtest 2026-11-27). */}
      <div className={ui.panel ? "toast-stack over-panel" : "toast-stack"} aria-live="polite">
        {(ui.panel ? ui.toasts.slice(-1) : ui.toasts).map((tt) => (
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
    const completes = CHECKPOINTS.find((c) => c.id === seq.completes);
    if (completes && !canEarn(completes)) {
      toast(uiText("account_stage_locked"));
      return;
    }
    const p = me(s.game);
    if (seq.requires && p && !p.checkpoints.includes(seq.requires)) {
      const need = CHECKPOINTS.find((c) => c.id === seq.requires);
      toast(uiText("toast_locked_checkpoint", { checkpoint: need?.label ?? seq.requires }));
      return;
    }
    // a character explains; the computer opens its work directly, once the task has been explained (ADR-0013)
    const first = waitingFor(seq, p ?? { checkpoints: [], parts: [] }, SEQUENCES);
    if (first) return toast(uiText("toast_locked_after", { talker: talkerOf(first) }));
    const use = stationUse(st, seq, p ?? { checkpoints: [], parts: [] });
    const { talk, work } = stationsOf(seq.id);
    if (use.kind === "locked") return toast(uiText("toast_locked_brief", { talker: talk ? t(talk.name) : "" }));
    if (use.kind === "wait") return toast(uiText("toast_wait_work", { talker: t(st.name), computer: work ? t(work.name) : "" }));
    if (!stepsOfParts(seq, use.play).length) return;
    setUi({ panel: { kind: "sequence", sequenceId: seq.id, stationId, play: use.play, part: use.part } });
  }
}

/** Who to talk to for a sequence: its character, or the station that plays it whole (Dr. Vega). */
function talkerOf(seq: Sequence): string {
  const { talk, all } = stationsOf(seq.id);
  const st = talk ?? all[0];
  return st ? t(st.name) : "";
}
