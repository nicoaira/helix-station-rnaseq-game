/** The solo expedition state and its pure reducer. */
import { allocationFromMask, allocationMask, CLASS_SPLIT_MASK, isComplete, isPlayable, type Allocation } from "./allocation.ts";
import { CHECKPOINT_IDS, checkpointIndex } from "./checkpoints.ts";

export type ChoiceValue = string | number | boolean;

export interface PlayerState {
  id: string;
  name: string;
  room: string;
  checkpoints: string[];
  choices: Record<string, ChoiceValue>;
  /** Finished sequence parts unlock the corresponding station's computer. */
  parts: string[];
  /**
   * Multiple-choice answers for the instructor's panel (ADR-0025): per question
   * (`<sequence id>#<n>`), the options picked in order until the right one.
   * Missing in saves made before ADR-0025.
   */
  answers?: Record<string, number[]>;
}

/** Caps on what a save may hold for the instructor's panel (ADR-0025); the accounts server rejects larger saves. */
export const SAVE_LIMITS = {
  /** questions with recorded answers */
  questions: 200,
  /** picks recorded per question */
  picks: 10,
  /** highest option number */
  option: 19,
  /** terminal commands kept in the per-station log */
  log: 300,
  /** characters kept per logged command */
  command: 300,
} as const;

/** A terminal command and the console it was typed in (ADR-0025). */
export interface CommandLogEntry {
  s: string;
  c: string;
}

/** A stored log, keeping only entries the accounts server accepts (an unreadable entry must never block saving). */
export function restoreCommandLog(value: unknown): CommandLogEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((e): e is CommandLogEntry => !!e && typeof e === "object" && typeof e.s === "string" && /^[a-z]{1,16}$/.test(e.s) && typeof e.c === "string")
    .slice(-SAVE_LIMITS.log)
    .map((e) => ({ s: e.s, c: e.c.slice(0, SAVE_LIMITS.command) }));
}

/** Add a command to the per-station log, keeping only the last SAVE_LIMITS.log, each cut to SAVE_LIMITS.command characters. */
export function logCommand(log: CommandLogEntry[], consoleId: string, command: string): void {
  log.push({ s: consoleId, c: command.slice(0, SAVE_LIMITS.command) });
  if (log.length > SAVE_LIMITS.log) log.splice(0, log.length - SAVE_LIMITS.log);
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
  | { type: "answer"; playerId: string; key: string; option: number }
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
    case "answer": {
      const answers = player.answers ?? {};
      const picks = answers[action.key] ?? [];
      const valid = Number.isInteger(action.option) && action.option >= 0 && action.option <= SAVE_LIMITS.option;
      const room = action.key in answers || Object.keys(answers).length < SAVE_LIMITS.questions;
      if (!valid || !room || picks.includes(action.option) || picks.length >= SAVE_LIMITS.picks) return prev;
      update = { answers: { ...answers, [action.key]: [...picks, action.option] } };
      break;
    }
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
