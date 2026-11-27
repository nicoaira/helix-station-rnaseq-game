import { useEffect, useRef, useState } from "react";
import { CHECKPOINTS, t } from "@ttt/shared";
import { isPreview, syncSave, useAccount } from "../account";
import { bus } from "../bus";
import { partsBeforeCheckpoint, ROOMS, uiText } from "../content";
import { me, useStore } from "../store";
import { prepareUpTo } from "../terminalState";

export function InstructorStations() {
  const dialog = useRef<HTMLDialogElement>(null);
  const admin = useAccount((s) => s.session?.admin === true);
  const checkpoints = useStore((s) => me(s.game)?.checkpoints);
  const [station, setStation] = useState(() => CHECKPOINTS.find((c) => !checkpoints?.includes(c.id))?.id ?? CHECKPOINTS[0]!.id);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      if (element?.open) element.close();
      queueMicrotask(() => {
        const { ui } = useStore.getState();
        if (ui.screen === "game" && !ui.panel) document.getElementById("instructor-stations-trigger")?.focus();
      });
    };
  }, []);
  const close = () => useStore.getState().setUi({ panel: null });

  useEffect(() => {
    if (!admin || isPreview()) close();
  }, [admin]);

  function apply(jump: boolean) {
    const store = useStore.getState();
    if (!useAccount.getState().session?.admin || isPreview() || !store.game) return;
    const index = CHECKPOINTS.findIndex((c) => c.id === station);
    const target = CHECKPOINTS[index];
    if (!target) return;
    const previous = CHECKPOINTS[index - 1];
    if (previous) store.dispatch({ type: "grantThrough", checkpoint: previous.id });
    for (const part of partsBeforeCheckpoint(target.id)) store.dispatch({ type: "finishPart", playerId: store.game.humanId, part });
    prepareUpTo(me(useStore.getState().game)?.checkpoints ?? []);
    if (jump) {
      store.dispatch({ type: "enterRoom", playerId: store.game.humanId, room: target.room });
      store.setUi({ room: target.room, nearStation: null });
      bus.emit("teleport", { roomId: target.room });
    }
    store.toast(uiText(jump ? "account_stations_jumped" : "account_stations_unlocked", {
      station: t(ROOMS.get(target.room)?.name ?? target.label),
    }));
    close();
    void syncSave();
  }

  return (
    <dialog
      ref={dialog}
      className="panel instructor-stations"
      aria-labelledby="instructor-stations-title"
      aria-describedby="instructor-stations-info"
      data-testid="instructor-stations"
      onCancel={(event) => { event.preventDefault(); close(); }}
    >
      <header><h2 id="instructor-stations-title">{uiText("account_stations_title")}</h2></header>
      <div className="body">
        <p id="instructor-stations-info">{uiText("account_stations_info")}</p>
        <label>
          {uiText("account_stations_pick")}
          <select value={station} onChange={(event) => setStation(event.target.value)} data-testid="instructor-station-select">
            {CHECKPOINTS.map((c) => (
              <option key={c.id} value={c.id}>{t(ROOMS.get(c.room)?.name ?? c.label)} / {c.label}</option>
            ))}
          </select>
        </label>
      </div>
      <footer>
        <button className="btn" onClick={close} data-testid="instructor-stations-cancel">{uiText("character_cancel")}</button>
        <button className="btn" onClick={() => apply(false)} data-testid="instructor-stations-unlock">{uiText("account_stations_unlock")}</button>
        <button className="btn primary" onClick={() => apply(true)} data-testid="instructor-stations-jump">{uiText("account_stations_jump")}</button>
      </footer>
    </dialog>
  );
}
