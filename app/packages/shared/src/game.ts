/** The solo expedition state and its pure reducer. */
import { allocationFromMask, allocationMask, CLASS_SPLIT_MASK, isComplete, isPlayable, type Allocation } from "./allocation";
import { CHECKPOINT_IDS, checkpointIndex } from "./checkpoints";

export type ChoiceValue = string | number | boolean;

export interface PlayerState {
  id: string;
  name: string;
  room: string;
  checkpoints: string[];
  choices: Record<string, ChoiceValue>;
  /** Finished sequence parts unlock the corresponding station's computer. */
  parts: string[];
}

export interface GameState {
  mode: "solo";
  seed: number;
  humanId: string;
  players: Record<string, PlayerState>;
  /** The tube split is set at the start of the expedition (ADR-0014). */
  allocation: { locked: Allocation | null; lockedMask: number | null };
}

export type Action =
  | { type: "enterRoom"; playerId: string; room: string }
  | { type: "reach"; playerId: string; checkpoint: string }
  | { type: "setChoice"; playerId: string; key: string; value: ChoiceValue }
  | { type: "finishPart"; playerId: string; part: string }
  | { type: "lockAllocation"; allocation: Allocation }
  | { type: "grantThrough"; checkpoint: string };

export function createGame(opts: { seed: number; humanId: string; humanName: string }): GameState {
  const player: PlayerState = {
    id: opts.humanId,
    name: opts.humanName,
    room: "docking",
    checkpoints: [],
    choices: {},
    parts: [],
  };
  return {
    mode: "solo",
    seed: opts.seed,
    humanId: player.id,
    players: { [player.id]: player },
    allocation: { locked: allocationFromMask(CLASS_SPLIT_MASK), lockedMask: CLASS_SPLIT_MASK },
  };
}

export function reduce(prev: GameState, action: Action): GameState {
  if (action.type === "lockAllocation") {
    if (!isComplete(action.allocation) || !isPlayable(action.allocation)) return prev;
    return { ...prev, allocation: { locked: action.allocation, lockedMask: allocationMask(action.allocation) } };
  }
  const id = action.type === "grantThrough" ? prev.humanId : action.playerId;
  const player = prev.players[id];
  if (!player) return prev;
  let update: Partial<PlayerState>;
  switch (action.type) {
    case "enterRoom":
      if (player.room === action.room) return prev;
      update = { room: action.room };
      break;
    case "reach":
      if (player.checkpoints.includes(action.checkpoint) || checkpointIndex(action.checkpoint) < 0) return prev;
      update = { checkpoints: [...player.checkpoints, action.checkpoint] };
      break;
    case "setChoice":
      update = { choices: { ...player.choices, [action.key]: action.value } };
      break;
    case "finishPart":
      if (player.parts.includes(action.part)) return prev;
      update = { parts: [...player.parts, action.part] };
      break;
    case "grantThrough": {
      const upTo = checkpointIndex(action.checkpoint);
      const missing = CHECKPOINT_IDS.slice(0, upTo + 1).filter((cp) => !player.checkpoints.includes(cp));
      if (!missing.length) return prev;
      update = { checkpoints: [...player.checkpoints, ...missing] };
      break;
    }
  }
  return { ...prev, players: { ...prev.players, [id]: { ...player, ...update } } };
}

export function doorOpen(state: GameState, playerId: string, checkpoint: string): boolean {
  return state.players[playerId]?.checkpoints.includes(checkpoint) ?? false;
}
