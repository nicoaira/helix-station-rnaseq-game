import { CHECKPOINTS, progressBefore } from "@ttt/shared";
import { canEarn } from "./account";
import { bus } from "./bus";
import { partsBeforeCheckpoint, SEQUENCES } from "./content";
import { me, useStore } from "./store";
import { prepareUpTo, rebuildWorkstation } from "./terminalState";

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
  if (jump) moveTo(playerId, target.room);
  return true;
}

/**
 * Start the trainee over at a station (ADR-0029, "Start this station over"): the progress and the workstation a
 * trainee arriving there now has (the checkpoints before it, a new filesystem with their files), in the station's
 * room. Quiz answers, decisions and the command log are kept.
 */
export function resetToStation(checkpoint: string): boolean {
  const store = useStore.getState();
  const player = me(store.game);
  if (!player) return false;
  const index = CHECKPOINTS.findIndex((c) => c.id === checkpoint);
  const target = CHECKPOINTS[index];
  const progress = progressBefore(checkpoint, player, SEQUENCES);
  if (!target || !progress || !CHECKPOINTS.slice(0, index + 1).every(canEarn)) return false;

  // No reducer action takes checkpoints away: the player's progress is replaced, as a loaded save replaces it.
  store.replacePlayer({ ...progress, room: target.room });
  rebuildWorkstation(progress.checkpoints);
  moveTo(player.id, target.room);
  return true;
}

function moveTo(playerId: string, room: string): void {
  const store = useStore.getState();
  store.dispatch({ type: "enterRoom", playerId, room });
  store.setUi({ room, nearStation: null });
  bus.emit("teleport", { roomId: room });
}
