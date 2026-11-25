/**
 * Class rehearsal: simulated trainees walk the station, work at stations,
 * vote, answer broadcast quizzes and sometimes get stuck — so the instructor
 * can test the classroom flow alone. Runs entirely in the browser.
 */
import {
  botAnswer,
  botGetsStuck,
  botStationSeconds,
  CHECKPOINTS,
  createRng,
  doorOpen,
  makeBots,
  type BotProfile,
  type ClassProfile,
  type GameState,
  type Rng, TEAM_COLORS } from "@ttt/shared";
import { QUIZZES, SEQUENCES, STATIONS } from "./content";
import { buildGrid, Cell, doorCells, DOORS, findPath, hatchToward, nearestFloor, roomAt, roomCenter, SPAWN, stationTile, TEAM_TABLES, TILE, walkable, type Tile } from "./game/map";
import { useStore } from "./store";

interface BotRuntime {
  profile: BotProfile;
  x: number;
  y: number;
  ox: number;
  oy: number;
  path: Array<{ tx: number; ty: number }>;
  goalKey: string;
  phase: "walk" | "work" | "wait" | "stuck" | "idle";
  workUntil: number;
  stuckSince: number;
  room: string | null;
  retryAt: number;
}

export interface SimSprite {
  x: number;
  y: number;
  name: string;
  phase: BotRuntime["phase"];
  help: boolean;
}

/** Read by the Phaser scene every frame. */
export const simPositions = new Map<string, SimSprite>();

const SPEED_TILES_PER_S = 2.6;
/** Where trainees stand around a station (tile offsets from its "use" tile), so a class does not pile up on one tile. */
const CROWD: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0], [0, 2], [-2, 1], [2, 1], [-1, 2], [1, 2],
];
const doorAt = new Map<string, string | null>(DOORS.flatMap((d) => doorCells(d).map((c) => [`${c.tx},${c.ty}`, d.cp] as const)));

function stationForCheckpoint(cp: string): string | null {
  const seq = [...SEQUENCES.values()].find((s) => s.completes === cp);
  if (!seq) return null;
  return [...STATIONS.values()].find((st) => st.sequence === seq.id)?.id ?? null;
}

/** Names of the simulated teams (real teams choose their own on the title screen). */
const TEAM_LABELS = ["Adenine", "Cytosine", "Guanine", "Thymine", "Uracil", "Inosine"];

class ClassSim {
  private bots: BotRuntime[] = [];
  private grid = buildGrid();
  private rng: Rng = createRng(1);
  private last = 0;
  private quizAt = new Map<string, number>();
  running = false;

  start(n: number, profile: ClassProfile, seed: number): void {
    this.stop();
    this.rng = createRng(seed);
    const { dispatch } = useStore.getState();
    const starts = this.startTiles(n);
    this.bots = makeBots(n, seed, profile).map((p, i) => {
      // trainees work in pairs: one team per two trainees, each with its own colour
      const k = Math.floor(i / 2);
      const team = `team-${k + 1}`;
      if (i % 2 === 0) dispatch({ type: "addTeam", team: { id: team, name: `Team ${TEAM_LABELS[k % TEAM_LABELS.length]}`, color: TEAM_COLORS[k % TEAM_COLORS.length]! } });
      dispatch({ type: "join", id: p.id, name: p.name, kind: "bot", room: "docking", team });
      return {
        profile: p,
        x: starts[i]!.tx * TILE + TILE / 2,
        y: starts[i]!.ty * TILE + TILE / 2,
        ox: (this.rng.next() - 0.5) * 12,
        oy: (this.rng.next() - 0.5) * 10,
        path: [],
        goalKey: "",
        phase: "idle",
        workUntil: 0,
        stuckSince: 0,
        room: "docking",
        retryAt: 0,
      };
    });
    this.running = true;
    this.last = performance.now();
  }

  /** Free floor tiles around the arrival pad, nearest first. */
  private startTiles(n: number): Tile[] {
    const out: Tile[] = [];
    for (let r = 0; r < 6 && out.length < n; r++)
      for (let dy = -r; dy <= r && out.length < n; dy++)
        for (let dx = -r; dx <= r && out.length < n; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const t = { tx: SPAWN.tx + dx, ty: SPAWN.ty + 1 + dy };
          if (walkable(this.grid[t.ty]?.[t.tx])) out.push(t);
        }
    while (out.length < n) out.push(SPAWN);
    return out;
  }

  stop(): void {
    this.running = false;
    this.bots = [];
    this.quizAt.clear();
    simPositions.clear();
  }

  tick(): void {
    if (!this.running) return;
    const nowPerf = performance.now();
    const dt = Math.min(0.1, (nowPerf - this.last) / 1000);
    this.last = nowPerf;
    const store = useStore.getState();
    const g = store.game;
    if (!g) return;
    const speed = store.ui.simSpeed;
    const now = Date.now();
    if (now - g.now > 1000) store.dispatch({ type: "tick", now });

    this.answerQuizzes(g, now, speed);
    for (const b of this.bots) {
      if (!g.paused) this.stepBot(b, g, dt * speed, now, speed);
      simPositions.set(b.profile.id, {
        x: b.x + b.ox,
        y: b.y + b.oy,
        name: b.profile.name.replace("Trainee ", ""),
        phase: b.phase,
        help: g.players[b.profile.id]?.needsHelp ?? false,
      });
    }
  }

  private answerQuizzes(g: GameState, now: number, speed: number): void {
    const bc = g.broadcast;
    if (!bc || bc.closed) return;
    const quiz = QUIZZES.get(bc.quizId);
    if (!quiz) return;
    for (const b of this.bots) {
      const key = `${bc.openedAt}:${b.profile.id}`;
      if (bc.answers[b.profile.id] !== undefined) continue;
      if (!this.quizAt.has(key)) this.quizAt.set(key, now + (2000 + this.rng.next() * 10000) / speed);
      if (now >= this.quizAt.get(key)!) {
        useStore.getState().dispatch({ type: "answerBroadcast", playerId: b.profile.id, option: botAnswer(b.profile, quiz.options, this.rng) });
      }
    }
  }

  private stepBot(b: BotRuntime, g: GameState, dt: number, now: number, speed: number): void {
    const { dispatch } = useStore.getState();
    const me = g.players[b.profile.id];
    if (!me) return;

    // Where should this bot be?
    let goal: { tx: number; ty: number } | null = null;
    let goalKey = "";
    let nextCp: string | null = null;
    if (g.summonRoom) {
      const c = roomCenter(g.summonRoom);
      goal = nearestFloor(this.grid, { tx: c.tx + ((Number(b.profile.id.slice(4)) % 5) - 2), ty: c.ty + ((Number(b.profile.id.slice(4)) % 3) - 1) });
      goalKey = `summon:${g.summonRoom}`;
    } else {
      nextCp = CHECKPOINTS.find((c) => !me.checkpoints.includes(c.id))?.id ?? null;
      const st = nextCp ? stationForCheckpoint(nextCp) : null;
      if (st) {
        // the tube split happens at each team's own sample table
        const teamNo = Number(/(\d+)$/.exec(me.team ?? "")?.[1] ?? 1) - 1;
        const table = nextCp === "alloc" ? TEAM_TABLES[teamNo] : undefined;
        const t = table ? table.use : stationTile(st);
        const [ox, oy] = table ? [Number(b.profile.id.slice(4)) % 2, 0] : CROWD[Number(b.profile.id.slice(4)) % CROWD.length]!;
        goal = nearestFloor(this.grid, { tx: t.tx + ox, ty: t.ty + oy });
        goalKey = `cp:${nextCp}`;
      }
    }
    if (!goal) {
      b.phase = "idle";
      return;
    }

    if (goalKey !== b.goalKey) {
      b.goalKey = goalKey;
      b.path = [];
      b.phase = "walk";
      b.retryAt = 0;
    }

    const tx = Math.floor(b.x / TILE);
    const ty = Math.floor(b.y / TILE);
    const room = roomAt(tx, ty);
    if (room && room !== b.room) {
      b.room = room;
      dispatch({ type: "enterRoom", playerId: b.profile.id, room });
    }

    if (b.phase === "walk" || b.phase === "wait") {
      if (b.path.length === 0) {
        const hatch = hatchToward(ty, goal.ty);
        if (hatch && tx === hatch.x && ty === hatch.y && (!hatch.cp || doorOpen(g, b.profile.id, hatch.cp))) {
          b.x = (hatch.landing.tx + 0.5) * TILE;
          b.y = (hatch.landing.ty + 0.5) * TILE;
          return;
        }
        if (tx === goal.tx && ty === goal.ty) {
          if (goalKey.startsWith("summon:")) {
            b.phase = "idle";
            return;
          }
          b.phase = "work";
          b.workUntil = now + (botStationSeconds(b.profile, nextCp ?? "", this.rng) * 1000) / speed;
          return;
        }
        if (now < b.retryAt) return;
        const waypoint = hatch ? { tx: hatch.x, ty: hatch.y } : goal;
        const path = findPath(this.grid, { tx, ty }, waypoint, (cell, x, y) => {
          if (cell === Cell.DOOR) {
            const cp = doorAt.get(`${x},${y}`);
            return cp === null || cp === undefined || doorOpen(g, b.profile.id, cp);
          }
          return cell === Cell.FLOOR;
        });
        if (!path) {
          b.phase = "wait"; // a blast door is still closed for this trainee
          b.retryAt = now + 1500;
          return;
        }
        b.path = path.slice(1);
        b.phase = "walk";
      }
      const next = b.path[0];
      if (!next) return;
      const tx2 = next.tx * TILE + TILE / 2;
      const ty2 = next.ty * TILE + TILE / 2;
      const dx = tx2 - b.x;
      const dy = ty2 - b.y;
      const dist = Math.hypot(dx, dy);
      const stepPx = SPEED_TILES_PER_S * TILE * dt * b.profile.pace ** -0.5;
      if (dist <= stepPx) {
        b.x = tx2;
        b.y = ty2;
        b.path.shift();
      } else {
        b.x += (dx / dist) * stepPx;
        b.y += (dy / dist) * stepPx;
      }
      return;
    }

    if (b.phase === "work" && nextCp) {
      if (now < b.workUntil) return;
      if (botGetsStuck(b.profile, this.rng) && !me.needsHelp) {
        b.phase = "stuck";
        b.stuckSince = now;
        dispatch({ type: "help", playerId: b.profile.id, needsHelp: true });
        return;
      }
      dispatch({ type: "reach", playerId: b.profile.id, checkpoint: nextCp });
      b.phase = "walk";
      b.goalKey = "";
      return;
    }

    if (b.phase === "stuck" && nextCp) {
      // Resolved when the Director grants the checkpoint, or after a while on their own.
      if (me.checkpoints.includes(nextCp) || now - b.stuckSince > 75000 / speed) {
        if (!me.checkpoints.includes(nextCp)) dispatch({ type: "reach", playerId: b.profile.id, checkpoint: nextCp });
        dispatch({ type: "help", playerId: b.profile.id, needsHelp: false });
        b.phase = "walk";
        b.goalKey = "";
      }
    }
  }
}

export const sim = new ClassSim();
