/**
 * App store: the authoritative GameState (via the shared reducer) + UI state.
 * Solo games are saved to localStorage; class rehearsals are not.
 */
import { create } from "zustand";
import { cleanTeamName, createGame, DEFAULT_TEAM_NAME, reduce, TEAM_COLORS, type Action, type GameState, type Mode } from "@ttt/shared";
import { loadAvatar, loadGuideLevel, loadTeam, loadTextSpeed, saveAvatar, saveGuideLevel, saveTeam, saveTextSpeed, type AvatarId, type GuideLevel, type TextSpeed } from "./ui/prefs";

export interface Toast {
  id: number;
  text: string;
}

export interface UiState {
  screen: "title" | "game";
  panel: { kind: "sequence"; sequenceId: string; stationId: string } | { kind: "notebook" } | null;
  gmOpen: boolean;
  projector: boolean;
  nearStation: string | null;
  room: string;
  toasts: Toast[];
  reducedMotion: boolean;
  simSpeed: number;
  textSpeed: TextSpeed;
  avatar: AvatarId;
  guideLevel: GuideLevel;
  /** What the helper bot may know about the console the player has open (ADR-0008). */
  /** The player's team name and colour (title screen; lab coat and, in a class, the team's Conduit lane). */
  team: { name: string; color: string };
  /** True once the server says the helper bot is switched on: the team robots then appear in the world. */
  helperOn: boolean;
  helper: { console: string; attempt?: { command: string; unmet: string[] }; done?: string[] } | null;
}

interface Store {
  game: GameState | null;
  ui: UiState;
  dispatch: (a: Action) => void;
  start: (mode: Mode, opts?: { seed?: number; name?: string }) => void;
  setUi: (patch: Partial<UiState>) => void;
  toast: (text: string) => void;
  loadSaved: () => boolean;
  setTextSpeed: (v: TextSpeed) => void;
  setAvatar: (v: AvatarId) => void;
  setGuideLevel: (v: GuideLevel) => void;
  setTeam: (v: { name: string; color: string }) => void;
}

export const SAVE_KEY = "ttt.solo.v3"; // v3: reference download, by-hand differential abundance (new checkpoints)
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
    gmOpen: false,
    projector: false,
    nearStation: null,
    room: "docking",
    toasts: [],
    reducedMotion: prefersReducedMotion(),
    simSpeed: 1,
    textSpeed: loadTextSpeed(prefersReducedMotion()),
    avatar: loadAvatar(),
    guideLevel: loadGuideLevel(),
    team: loadTeam() ?? { name: DEFAULT_TEAM_NAME, color: TEAM_COLORS[0] },
    helperOn: false,
    helper: null,
  },
  dispatch: (a) => {
    const g = get().game;
    if (!g) return;
    const next = reduce(g, a);
    if (next !== g) {
      set({ game: next });
      if (next.mode === "solo") persist(next);
    }
  },
  start: (mode, opts = {}) => {
    const seed = opts.seed ?? Math.floor(Date.now() % 100000);
    const humanId = mode === "solo" ? "you" : "director";
    const game = createGame({ mode, seed, humanId, humanName: opts.name ?? (mode === "solo" ? "You" : "Director"), now: Date.now(), team: get().ui.team });
    set({ game, ui: { ...get().ui, screen: "game", panel: null, gmOpen: mode === "rehearsal", room: "docking" } });
    if (mode === "solo") persist(game);
  },
  setUi: (patch) => set({ ui: { ...get().ui, ...patch } }),
  toast: (text) => {
    const id = ++toastId;
    set({ ui: { ...get().ui, toasts: [...get().ui.toasts, { id, text }] } });
    setTimeout(() => set({ ui: { ...get().ui, toasts: get().ui.toasts.filter((t) => t.id !== id) } }), 4500);
  },
  setAvatar: (v) => {
    saveAvatar(v);
    set({ ui: { ...get().ui, avatar: v } });
  },
  setTeam: (v) => {
    const team = { name: v.name.slice(0, 40), color: v.color };
    saveTeam({ name: cleanTeamName(team.name), color: team.color });
    set({ ui: { ...get().ui, team } });
  },
  setGuideLevel: (v) => {
    saveGuideLevel(v);
    set({ ui: { ...get().ui, guideLevel: v } });
  },
  setTextSpeed: (v) => {
    saveTextSpeed(v);
    set({ ui: { ...get().ui, textSpeed: v } });
  },
  loadSaved: () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const game = JSON.parse(raw) as GameState;
      set({ game, ui: { ...get().ui, screen: "game", panel: null, room: game.players[game.humanId]?.room ?? "docking" } });
      return true;
    } catch {
      return false;
    }
  },
}));

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist(g: GameState): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(g));
    } catch {
      /* storage unavailable (private mode) — play continues without saving */
    }
  }, 300);
}

export function hasSave(): boolean {
  try {
    return localStorage.getItem(SAVE_KEY) !== null;
  } catch {
    return false;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(TERM_KEY);
  } catch {
    /* ignore */
  }
}

export const TERM_KEY = "ttt.solo.terminal.v3";

/** Convenience: the human player's state. */
export function me(g: GameState | null) {
  return g ? g.players[g.humanId] : undefined;
}
