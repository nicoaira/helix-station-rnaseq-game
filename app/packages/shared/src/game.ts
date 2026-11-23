/**
 * Game state + pure reducer shared by solo play, the in-browser class
 * rehearsal (simulated trainees) and — later — the Durable Object server
 * (ADR-0002). No DOM, no Phaser, no Node APIs here.
 */
import { allocationMask, isComplete, isPlayable, type Allocation } from "./allocation";
import { CHECKPOINTS, CHECKPOINT_IDS, checkpointIndex } from "./checkpoints";
import { PRACTICE_TUBE, SAMPLES } from "./samples";

export type Mode = "solo" | "rehearsal";
export type Squad = "alpha" | "beta";
export type ChoiceValue = string | number | boolean;

/** Students work in pairs: a team has a name and a colour (lab coats, and its lane of the Conduit). */
export interface Team {
  id: string;
  name: string;
  color: string;
  /**
   * Who the team's helper robot (K-mer) follows: a player id, or "partner" for
   * the lab partner of a solo player. Unset = the game picks one member at random.
   */
  robot?: string;
}
/** The solo player's lab partner, as a robot-follow target. */
export const PARTNER_ID = "partner";
/**
 * Colours a team can choose; the first is the default. Teal and orange are left
 * out: they mean "sensitive" and "resistant" on tubes and plots. (The solo
 * Conduit is always green.)
 */
export const TEAM_COLORS = ["#5aa9ff", "#b28dff", "#ff8fb1", "#f7c948", "#9ccc65", "#e57373"] as const;
export const DEFAULT_TEAM_NAME = "Team Helix";
/** The lab partner who works beside a solo player (follows along and prepares the other four tubes). */
export const PARTNER_NAME = "Trainee Vela";
export const MAX_TEAM_NAME = 18;

export function cleanTeamName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  const name = raw.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, MAX_TEAM_NAME);
  return name || DEFAULT_TEAM_NAME;
}

export interface PlayerState {
  id: string;
  name: string;
  kind: "human" | "bot";
  /** Team id (see GameState.teams); null for the Director. */
  team: string | null;
  squad: Squad | null;
  tube: number | null;
  room: string;
  checkpoints: string[];
  choices: Record<string, ChoiceValue>;
  /** Finished parts of sequences ("<sequence>:<brief|work|debrief>", see parts.ts): they unlock a station's computer. */
  parts: string[];
  params: Record<string, ChoiceValue>;
  lastProgressAt: number;
  needsHelp: boolean;
}

export interface Broadcast {
  quizId: string;
  openedAt: number;
  answers: Record<string, number>;
  closed: boolean;
}

export interface GameEvent {
  at: number;
  playerId?: string;
  text: string;
}

export interface GameState {
  mode: Mode;
  seed: number;
  now: number;
  paused: boolean;
  players: Record<string, PlayerState>;
  teams: Team[];
  humanId: string;
  allocation: { votes: Record<string, Allocation>; locked: Allocation | null; lockedMask: number | null };
  /** Class sessions the Director has opened (three 90-minute sessions; checkpoints carry their session). */
  releasedSession: 1 | 2 | 3;
  broadcast: Broadcast | null;
  broadcastHistory: Broadcast[];
  summonRoom: string | null;
  settings: { artefactStrength: number; nudgeConfounded: boolean; gmGates: boolean };
  events: GameEvent[];
}

export type Action =
  | { type: "join"; id: string; name: string; kind: "human" | "bot"; room?: string; team?: string }
  | { type: "addTeam"; team: Team }
  | { type: "robotFollow"; team: string; follow: string }
  | { type: "enterRoom"; playerId: string; room: string }
  | { type: "reach"; playerId: string; checkpoint: string }
  | { type: "setChoice"; playerId: string; key: string; value: ChoiceValue }
  | { type: "setParams"; playerId: string; params: Record<string, ChoiceValue> }
  | { type: "finishPart"; playerId: string; part: string }
  | { type: "help"; playerId: string; needsHelp: boolean }
  | { type: "voteAllocation"; playerId: string; allocation: Allocation }
  | { type: "lockAllocation"; allocation: Allocation }
  | { type: "gmPause"; paused: boolean }
  | { type: "gmReleaseSession"; session: 1 | 2 | 3 }
  | { type: "gmGrant"; checkpoint: string }
  | { type: "gmSummon"; room: string | null }
  | { type: "gmBroadcast"; quizId: string }
  | { type: "gmCloseBroadcast" }
  | { type: "answerBroadcast"; playerId: string; option: number }
  | { type: "gmSettings"; settings: Partial<GameState["settings"]> }
  | { type: "tick"; now: number };

export function createGame(opts: { mode: Mode; seed: number; humanId: string; humanName: string; now?: number; team?: { name: string; color: string } }): GameState {
  const now = opts.now ?? 0;
  // a solo player is a team of two with the partner NPC; the Director of a class has no team
  // the team's robot starts beside one of the two members, picked by the game's seed; the helper panel can change it
  const ownTeam: Team | null =
    opts.mode === "solo"
      ? { id: "team-1", name: cleanTeamName(opts.team?.name ?? ""), color: opts.team?.color ?? TEAM_COLORS[0], robot: opts.seed % 2 === 0 ? opts.humanId : PARTNER_ID }
      : null;
  const base: GameState = {
    mode: opts.mode,
    seed: opts.seed,
    now,
    paused: false,
    players: {},
    teams: ownTeam ? [ownTeam] : [],
    humanId: opts.humanId,
    allocation: { votes: {}, locked: null, lockedMask: null },
    releasedSession: opts.mode === "solo" ? 3 : 1,
    broadcast: null,
    broadcastHistory: [],
    summonRoom: null,
    settings: { artefactStrength: 0.75, nudgeConfounded: false, gmGates: opts.mode === "rehearsal" },
    events: [],
  };
  return reduce(base, { type: "join", id: opts.humanId, name: opts.humanName, kind: "human", team: ownTeam?.id });
}

const MAX_EVENTS = 200;

function log(s: GameState, text: string, playerId?: string): void {
  s.events = [...s.events.slice(-(MAX_EVENTS - 1)), { at: s.now, playerId, text }];
}

function player(s: GameState, id: string): PlayerState {
  const p = s.players[id];
  if (!p) throw new Error(`unknown player ${id}`);
  return p;
}

/** Pure reducer: returns a new state (structural sharing at the top level). */
export function reduce(prev: GameState, action: Action): GameState {
  const s: GameState = { ...prev, players: { ...prev.players } };
  const touch = (id: string): PlayerState => {
    const p = { ...player(s, id) };
    s.players[id] = p;
    return p;
  };

  switch (action.type) {
    case "join": {
      if (s.players[action.id]) return prev;
      s.players[action.id] = {
        id: action.id,
        name: action.name,
        kind: action.kind,
        team: action.team ?? null,
        squad: null,
        tube: null,
        room: action.room ?? "docking",
        checkpoints: [],
        choices: {},
        parts: [],
        params: {},
        lastProgressAt: s.now,
        needsHelp: false,
      };
      log(s, `${action.name} joined`, action.id);
      return s;
    }
    case "addTeam": {
      if ((s.teams ?? []).some((t) => t.id === action.team.id)) return prev;
      s.teams = [...(s.teams ?? []), { ...action.team, name: cleanTeamName(action.team.name) }];
      return s;
    }
    case "robotFollow": {
      const team = (s.teams ?? []).find((t) => t.id === action.team);
      const ok = action.follow === PARTNER_ID ? s.mode === "solo" : s.players[action.follow]?.team === action.team;
      if (!team || !ok || team.robot === action.follow) return prev;
      s.teams = s.teams.map((t) => (t.id === action.team ? { ...t, robot: action.follow } : t));
      return s;
    }
    case "enterRoom": {
      const p = touch(action.playerId);
      if (p.room === action.room) return prev;
      p.room = action.room;
      return s;
    }
    case "reach": {
      const p = touch(action.playerId);
      if (p.checkpoints.includes(action.checkpoint) || checkpointIndex(action.checkpoint) < 0) return prev;
      p.checkpoints = [...p.checkpoints, action.checkpoint];
      p.lastProgressAt = s.now;
      p.needsHelp = false;
      const cp = CHECKPOINTS.find((c) => c.id === action.checkpoint);
      log(s, `${p.name}: ${cp?.label ?? action.checkpoint}`, p.id);
      return s;
    }
    case "setChoice": {
      const p = touch(action.playerId);
      p.choices = { ...p.choices, [action.key]: action.value };
      return s;
    }
    case "setParams": {
      const p = touch(action.playerId);
      p.params = { ...action.params };
      return s;
    }
    case "finishPart": {
      const p = touch(action.playerId);
      if ((p.parts ?? []).includes(action.part)) return prev;
      p.parts = [...(p.parts ?? []), action.part];
      return s;
    }
    case "help": {
      const p = touch(action.playerId);
      p.needsHelp = action.needsHelp;
      if (action.needsHelp) log(s, `${p.name} asked for help`, p.id);
      return s;
    }
    case "voteAllocation": {
      if (s.allocation.locked) return prev;
      s.allocation = { ...s.allocation, votes: { ...s.allocation.votes, [action.playerId]: action.allocation } };
      return s;
    }
    case "lockAllocation": {
      if (!isComplete(action.allocation) || !isPlayable(action.allocation)) return prev;
      s.allocation = { ...s.allocation, locked: action.allocation, lockedMask: allocationMask(action.allocation) };
      assignSquads(s, action.allocation);
      log(s, `Design locked (allocation ${allocationMask(action.allocation)})`);
      return s;
    }
    case "gmPause":
      s.paused = action.paused;
      log(s, action.paused ? "Director paused everyone" : "Director resumed play");
      return s;
    case "gmReleaseSession":
      s.releasedSession = Math.max(s.releasedSession, action.session) as GameState["releasedSession"];
      log(s, `Session ${action.session} opened`);
      return s;
    case "gmGrant": {
      for (const id of Object.keys(s.players)) {
        const p = touch(id);
        const upTo = checkpointIndex(action.checkpoint);
        const need = CHECKPOINT_IDS.slice(0, upTo + 1).filter((c) => !p.checkpoints.includes(c));
        if (need.length) {
          p.checkpoints = [...p.checkpoints, ...need];
          p.lastProgressAt = s.now;
        }
      }
      log(s, `Director granted "${action.checkpoint}" to everyone`);
      return s;
    }
    case "gmSummon":
      s.summonRoom = action.room;
      if (action.room) log(s, `Director summoned everyone to ${action.room}`);
      return s;
    case "gmBroadcast":
      if (s.broadcast && !s.broadcast.closed) s.broadcastHistory = [...s.broadcastHistory, { ...s.broadcast, closed: true }];
      s.broadcast = { quizId: action.quizId, openedAt: s.now, answers: {}, closed: false };
      log(s, `Director broadcast quiz "${action.quizId}"`);
      return s;
    case "gmCloseBroadcast":
      if (!s.broadcast) return prev;
      s.broadcastHistory = [...s.broadcastHistory, { ...s.broadcast, closed: true }];
      s.broadcast = { ...s.broadcast, closed: true };
      return s;
    case "answerBroadcast":
      if (!s.broadcast || s.broadcast.closed || s.broadcast.answers[action.playerId] !== undefined) return prev;
      s.broadcast = { ...s.broadcast, answers: { ...s.broadcast.answers, [action.playerId]: action.option } };
      return s;
    case "gmSettings":
      s.settings = { ...s.settings, ...action.settings };
      return s;
    case "tick":
      if (action.now === prev.now) return prev;
      s.now = action.now;
      return s;
  }
}

/** Kit A -> squad Alpha, kit B -> squad Beta; tubes dealt to squad members. */
function assignSquads(s: GameState, allocation: Allocation): void {
  if (s.mode === "solo") return;
  const ids = Object.keys(s.players).sort();
  const squads: Record<"alpha" | "beta", string[]> = { alpha: [], beta: [] };
  ids.forEach((id, i) => squads[i % 2 === 0 ? "alpha" : "beta"].push(id));
  for (const [squad, kit] of [["alpha", "A"], ["beta", "B"]] as const) {
    const tubes = SAMPLES.filter((x) => allocation[x.tube] === kit).map((x) => x.tube);
    squads[squad].forEach((id, i) => {
      const p = { ...player(s, id), squad, tube: tubes[i] ?? null };
      s.players[id] = p;
    });
  }
}

// ---------------------------------------------------------------- selectors

/** Door after checkpoint `cp` is open for a player when they reached it and
 * (in class mode with gates) the session it leads into has been opened. */
export function doorOpen(s: GameState, playerId: string, cp: string): boolean {
  const p = s.players[playerId];
  if (!p || !p.checkpoints.includes(cp)) return false;
  if (!s.settings.gmGates) return true;
  const next = CHECKPOINTS[checkpointIndex(cp) + 1];
  return !next || next.session <= s.releasedSession;
}

export function idleSeconds(s: GameState, p: PlayerState): number {
  return Math.max(0, Math.round((s.now - p.lastProgressAt) / 1000));
}

export function broadcastTally(b: Broadcast, nOptions: number): number[] {
  const counts = new Array<number>(nOptions).fill(0);
  for (const opt of Object.values(b.answers)) if (opt >= 0 && opt < nOptions) counts[opt] = (counts[opt] ?? 0) + 1;
  return counts;
}

/**
 * What a screen may show of a class question (instructor's decision, 2026-11-23). While the vote is open: only how
 * many have voted, so that nobody is steered by the others' answers. Once the Director closes it: the count of each
 * option. Always anonymous: counts, never names.
 */
export interface BroadcastView {
  open: boolean;
  /** Votes cast so far, and how many people can vote. */
  voted: number;
  voters: number;
  /** Votes per option: null while the vote is open. */
  tally: number[] | null;
}
export function broadcastView(b: Broadcast, nOptions: number, voterIds: readonly string[]): BroadcastView {
  const voted = voterIds.filter((id) => b.answers[id] !== undefined).length;
  return { open: !b.closed, voted, voters: voterIds.length, tally: b.closed ? broadcastTally(b, nOptions) : null };
}

/** Majority vote per tube across votes (ties -> kit A). */
export function majorityAllocation(votes: Record<string, Allocation>): Allocation {
  const out: Allocation = {};
  for (const smp of SAMPLES) {
    let b = 0;
    let n = 0;
    for (const v of Object.values(votes)) {
      if (v[smp.tube] === "B") b++;
      n++;
    }
    out[smp.tube] = n > 0 && b > n / 2 ? "B" : "A";
  }
  out[PRACTICE_TUBE] = "A"; // always made with Kit A (allocation.ts)
  return out;
}

export function teamOf(s: GameState, playerId: string): Team | null {
  const id = s.players[playerId]?.team;
  return (s.teams ?? []).find((t) => t.id === id) ?? null;
}

/** Checkpoints a team has reached: a station counts once every member has done it. */
export function teamCheckpoints(s: GameState, teamId: string): string[] {
  const members = Object.values(s.players).filter((p) => p.team === teamId);
  if (!members.length) return [];
  return CHECKPOINT_IDS.filter((cp) => members.every((p) => p.checkpoints.includes(cp)));
}

/** Who a team's robot follows: the chosen member, or (unset) one member picked from the team id and the game's seed. */
export function robotTarget(s: GameState, team: Team): string | null {
  if (team.robot) return team.robot;
  const members = Object.values(s.players)
    .filter((p) => p.team === team.id)
    .map((p) => p.id)
    .sort();
  if (!members.length) return null;
  let h = s.seed >>> 0;
  for (const ch of team.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return members[h % members.length]!;
}
