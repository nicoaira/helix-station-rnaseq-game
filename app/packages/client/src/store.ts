/**
 * App store: the authoritative GameState (via the shared reducer) + UI state.
 * Expeditions are saved to localStorage.
 */
import { accountHasSave, accountRequired, canEarn, getAccountData, isPreview, setAccountData, useAccount } from "./account";
import { create } from "zustand";
import { allocationFromMask, CLASS_SPLIT_MASK, CHECKPOINTS, checkpointAllowed, createGame, partKey, reduce, routePrefix, type Action, type GameState, type PartId, type PlayerState } from "@ttt/shared";
import { loadTextSpeed, type TextSpeed } from "./ui/prefs";

import { DEFAULT_CUSTOM, isCustomAvatar } from "./game/gfx/characters";
import { resetTerminal } from "./terminalState";

export interface Toast {
  id: number;
  text: string;
}

export interface UiState {
  screen: "title" | "game";
  /** An open station: `play` are the parts of the sequence it plays, `part` what finishing them finishes (null: a revisit). */
  panel: { kind: "sequence"; sequenceId: string; stationId: string; play: PartId[]; part: PartId | null } | { kind: "notebook" } | { kind: "instructor-stations" } | null;
  nearStation: string | null;
  room: string;
  toasts: Toast[];
  reducedMotion: boolean;
  textSpeed: TextSpeed;
  avatar: string;
  /** True once the server says the helper bot is switched on. */
  helperOn: boolean;
  /** What the helper bot may know about the console the player has open (ADR-0008). */
  helper: { console: string; attempt?: { command: string; unmet: string[] }; done?: string[] } | null;
  /** The sequence page open (index into its steps) and the pages played before it, for the helper bot (ADR-0008). */
  helperPage: { sequence: string; step: number; passed: number[] } | null;
  /** The guide page open (over a sequence, beside a console or in the notebook), for the helper bot. */
  helperGuide: { guide: string; page: number } | null;
}

interface Store {
  game: GameState | null;
  ui: UiState;
  dispatch: (a: Action) => void;
  start: (avatar: string, options?: { replaceSave?: boolean }) => boolean;
  setUi: (patch: Partial<UiState>) => void;
  /** `ms`: how long the toast stays (default 4.5 s). */
  toast: (text: string, ms?: number) => void;
  loadSaved: () => boolean;
  /** Replace the human player's progress and save it (the instructor's "Start this station over", ADR-0029). */
  replacePlayer: (patch: Pick<PlayerState, "checkpoints" | "parts" | "room">) => void;
}

const currentSoloSave = { game: "ttt.solo.v4", terminal: "ttt.solo.terminal.v4" };
// These stations have a new place on the route or different work in saves made before ADR-0019 or ADR-0028 (the
// Sieve and the other Observatory rooms now come after the first launch): a save moved to today's route plays them again
// from their start.
const movedSequences = new Set(["practice_multiqc", "flow_engine", "control_room", "sieve", "oracle", "fdr_wardens", "volcano", "pathway_gardens", "council", "flow_engine_de", "finale"]);
const previousSoloSave = { game: "ttt.solo.v3", terminal: "ttt.solo.terminal.v3" };
// Keep an existing game's terminal and progress under the same version.
let soloSave = currentSoloSave;
let toastId = 0;

const prefersReducedMotion = (): boolean => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

export const useStore = create<Store>((set, get) => ({
  game: null,
  ui: {
    screen: "title",
    panel: null,
    nearStation: null,
    room: "docking",
    toasts: [],
    reducedMotion: prefersReducedMotion(),
    textSpeed: loadTextSpeed(prefersReducedMotion()),
    avatar: DEFAULT_CUSTOM,
    helperOn: false,
    helper: null,
    helperPage: null,
    helperGuide: null,
  },
  dispatch: (a) => {
    const g = get().game;
    if (!g) return;
    if (accountRequired) {
      const session = useAccount.getState().session;
      if (!session || a.type === "lockAllocation" || (!session.admin && a.type === "grantThrough")) return;
      if (a.type === "reach") {
        const next = CHECKPOINTS[me(g)?.checkpoints.length ?? 0];
        if (!next || next.id !== a.checkpoint || !checkpointAllowed(next, session)) return;
      }
    }
    const next = reduce(g, a);
    if (next !== g) {
      set({ game: next });
      persist(next);
    }
  },
  start: (avatar, { replaceSave = false } = {}) => {
    if (!isCustomAvatar(avatar)) return false;
    if (accountRequired && !useAccount.getState().session) return false;
    if (!isPreview() && !replaceSave && (accountRequired ? accountHasSave() : hasSave())) return false;
    const seed = Math.floor(Date.now() % 100000);
    const game = createGame({ seed, humanId: "you", humanName: "You" });
    soloSave = currentSoloSave;
    // Prepare a fresh workstation before writing the replacement game. Account
    // mode coalesces these writes into a single, versioned save request.
    resetTerminal(game.allocation.locked ?? allocationFromMask(CLASS_SPLIT_MASK));
    set({ game, ui: { ...get().ui, screen: "game", avatar, panel: null, room: "docking", nearStation: null, toasts: [], helper: null, helperPage: null, helperGuide: null } });
    persist(game, true);
    return true;
  },
  replacePlayer: (patch) => {
    const g = get().game;
    const player = me(g);
    if (!g || !player) return;
    const next = { ...g, players: { ...g.players, [player.id]: { ...player, ...patch } } };
    set({ game: next });
    persist(next);
  },
  setUi: (patch) => set({ ui: { ...get().ui, ...patch } }),
  toast: (text, ms = 4500) => {
    const id = ++toastId;
    set({ ui: { ...get().ui, toasts: [...get().ui.toasts, { id, text }] } });
    setTimeout(() => set({ ui: { ...get().ui, toasts: get().ui.toasts.filter((t) => t.id !== id) } }), ms);
  },
  loadSaved: () => {
    try {
      const current = accountRequired ? getAccountData("game") : localStorage.getItem(currentSoloSave.game);
      const raw = current ?? (accountRequired ? null : localStorage.getItem(previousSoloSave.game));
      if (!raw) return false;
      const saved = JSON.parse(raw) as GameState & { avatar?: unknown };
      const player = saved.players[saved.humanId];
      if (saved.mode !== "solo" || !player) return false;
      const { id, name, choices, answers } = player;
      let { room } = player;
      let parts = player.parts ?? [];
      // A save from an earlier order keeps what is still on today's route and resumes at the first checkpoint it lacks
      // (ADR-0028: a Sieve done before the launch of nf-core/rnaseq is done again after it).
      const checkpoints = routePrefix(player.checkpoints);
      if (checkpoints.length !== player.checkpoints.length || checkpoints.some((id, i) => id !== player.checkpoints[i])) {
        const next = CHECKPOINTS[checkpoints.length];
        room = next && canEarn(next) ? next.room : CHECKPOINTS[checkpoints.length - 1]?.room ?? room;
        parts = parts.filter((part) => !movedSequences.has(part.split(":")[0]!));
      }
      // Older saves could leave this station before finishing its questions.
      if (!checkpoints.includes("reads")) parts = parts.filter((part) => part !== partKey("launch_bay", "work"));
      const game: GameState = {
        mode: "solo",
        seed: saved.seed,
        humanId: saved.humanId,
        players: { [saved.humanId]: { id, name, room, choices, checkpoints, parts, ...(answers ? { answers } : {}) } },
        allocation: saved.allocation?.locked
          ? saved.allocation
          : { locked: allocationFromMask(CLASS_SPLIT_MASK), lockedMask: CLASS_SPLIT_MASK },
      };
      const legacyAvatar = accountRequired ? null : localStorage.getItem("ttt.avatar");
      const avatar = typeof saved.avatar === "string" && isCustomAvatar(saved.avatar)
        ? saved.avatar
        : legacyAvatar && /^custom-[0-9a-z]{10}$/.test(legacyAvatar)
          ? legacyAvatar + "0"
          : DEFAULT_CUSTOM;
      soloSave = current === null ? previousSoloSave : currentSoloSave;
      set({ game, ui: { ...get().ui, screen: "game", avatar, panel: null, room: room ?? "docking" } });
      return true;
    } catch {
      return false;
    }
  },
}));

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist(g: GameState, immediate = false): void {
  if (saveTimer) clearTimeout(saveTimer);
  const key = soloSave.game;
  const avatar = useStore.getState().ui.avatar;
  if (accountRequired) {
    setAccountData("game", { ...g, avatar });
    return;
  }
  const write = () => {
    try {
      localStorage.setItem(key, JSON.stringify({ ...g, avatar }));
    } catch {
      /* storage unavailable (private mode) — play continues without saving */
    }
  };
  if (immediate) write();
  else saveTimer = setTimeout(write, 300);
}

export function hasSave(): boolean {
  try {
    return (localStorage.getItem(currentSoloSave.game) ?? localStorage.getItem(previousSoloSave.game)) !== null;
  } catch {
    return false;
  }
}

export function soloTerminalKey(): string {
  return soloSave.terminal;
}

/** Convenience: the human player's state. */
export function me(g: GameState | null) {
  return g ? g.players[g.humanId] : undefined;
}
