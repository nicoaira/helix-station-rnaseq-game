/**
 * Simulated trainees for class rehearsal (instructor testing without
 * students). Pure decision logic; the client runs the clock and movement.
 */
import type { Allocation } from "./allocation";
import { CHECKPOINTS } from "./checkpoints";
import { createRng, hashString, type Rng } from "./rng";
import { CELL_LINES, CONTRAST, SAMPLES } from "./samples";

export interface BotProfile {
  id: string;
  name: string;
  /** < 1 = faster than average, > 1 = slower. */
  pace: number;
  /** Probability of answering a quiz correctly. */
  accuracy: number;
  /** Probability of getting stuck at a station (needs the Director's help). */
  stuckChance: number;
  /** Design instinct when voting on the allocation board. */
  instinct: "naive" | "careful" | "random";
}

const CALL_SIGNS = ["Nova", "Orbit", "Quasar", "Pulsar", "Comet", "Lyra", "Atlas", "Juno", "Rigel", "Altair", "Sirius", "Tycho"];

export type ClassProfile = "naive" | "careful" | "mixed";

export function makeBots(n: number, seed: number, profile: ClassProfile = "mixed"): BotProfile[] {
  const rng = createRng(seed);
  return Array.from({ length: n }, (_, i) => {
    const instinct: BotProfile["instinct"] =
      profile === "naive" ? (rng.chance(0.8) ? "naive" : "random") :
      profile === "careful" ? (rng.chance(0.8) ? "careful" : "random") :
      rng.pick(["naive", "careful", "random"] as const);
    return {
      id: `bot-${i + 1}`,
      name: `Trainee ${CALL_SIGNS[i % CALL_SIGNS.length]}`,
      pace: 0.6 + rng.next() * 0.9,
      accuracy: 0.45 + rng.next() * 0.45,
      stuckChance: rng.next() * 0.25,
      instinct,
    };
  });
}

/** Seconds a station takes a bot (demo-scaled: a whole act in a few minutes). */
const BASE_SECONDS: Record<string, number> = {
  alloc: 25, ligation: 30, pcr: 25, fastq: 25, reads: 20, qc: 30, trim: 30,
  align: 45, quant: 40, auto: 40, pca: 25, design: 35, fdr: 25, volcano: 30, launchkey: 45,
};

export function botStationSeconds(bot: BotProfile, checkpoint: string, rng: Rng): number {
  const base = BASE_SECONDS[checkpoint] ?? 30;
  return Math.round(base * bot.pace * (0.75 + rng.next() * 0.5));
}

export function botGetsStuck(bot: BotProfile, rng: Rng): boolean {
  return rng.chance(bot.stuckChance);
}

/** Index of the option a bot picks: correct with probability `accuracy`,
 * otherwise a distractor — misconception-based distractors are favoured. */
export function botAnswer(bot: BotProfile, options: ReadonlyArray<{ correct?: boolean; misconception?: string }>, rng: Rng): number {
  const correct = options.findIndex((o) => o.correct);
  if (correct >= 0 && rng.chance(bot.accuracy)) return correct;
  const wrong = options.map((o, i) => ({ o, i })).filter(({ o }) => !o.correct);
  if (wrong.length === 0) return Math.max(0, correct);
  const weighted = wrong.flatMap(({ o, i }) => (o.misconception ? [i, i, i] : [i]));
  return rng.pick(weighted);
}

/** A bot's vote on the allocation board (always a valid 4:4 split). */
export function botVote(bot: BotProfile, seed: number): Allocation {
  const rng = createRng(seed ^ hashString(bot.id));
  const a: Allocation = {};
  if (bot.instinct === "naive") {
    // "It's tidier if each squad does one condition" — the classic mistake.
    const kitForTreated = rng.chance(0.5) ? "B" : "A";
    for (const s of SAMPLES) a[s.tube] = s.condition === CONTRAST.target ? kitForTreated : kitForTreated === "B" ? "A" : "B";
    return a;
  }
  if (bot.instinct === "careful") {
    // Keep each cell line's pair together (blocking).
    const lines: string[] = [...CELL_LINES];
    const order = lines.sort(() => rng.next() - 0.5);
    const kitB = new Set(order.slice(0, 2));
    for (const s of SAMPLES) a[s.tube] = kitB.has(s.line) ? "B" : "A";
    return a;
  }
  const tubes = SAMPLES.map((s) => s.tube).sort(() => rng.next() - 0.5);
  tubes.forEach((t, i) => (a[t] = i < 4 ? "B" : "A"));
  return a;
}

export const BOT_ROUTE = CHECKPOINTS.map((c) => ({ checkpoint: c.id, room: c.room }));
