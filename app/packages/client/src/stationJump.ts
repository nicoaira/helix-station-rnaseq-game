import { CHECKPOINTS } from "@ttt/shared";
import { canEarn } from "./account";
import { bus } from "./bus";
import { partsBeforeCheckpoint } from "./content";
import { me, useStore } from "./store";
import { prepareUpTo } from "./terminalState";

/** Prepare the route before the destination without recording any quiz answers or commands. */
export function prepareStation(checkpoint: string, jump: boolean): boolean {
  const store = useStore.getState();
  const game = store.game;
  if (!game) return false;
  const index = CHECKPOINTS.findIndex((c) => c.id === checkpoint);
  const target = CHECKPOINTS[index];
  if (!target || !CHECKPOINTS.slice(0, index + 1).every(canEarn)) return false;

  const playerId = game.humanId;
  const reached = me(game)?.checkpoints.length ?? 0;
  for (const c of CHECKPOINTS.slice(reached, index)) store.dispatch({ type: "reach", playerId, checkpoint: c.id });
  for (const part of partsBeforeCheckpoint(checkpoint)) store.dispatch({ type: "finishPart", playerId, part });
  prepareUpTo(me(useStore.getState().game)?.checkpoints ?? []);
  if (jump) {
    store.dispatch({ type: "enterRoom", playerId, room: target.room });
    store.setUi({ room: target.room, nearStation: null });
    bus.emit("teleport", { roomId: target.room });
  }
  return true;
}
