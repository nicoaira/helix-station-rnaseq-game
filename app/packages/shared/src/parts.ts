/**
 * Parts of a sequence (instructor's decision, 2026-11-23, ADR-0013): a computer
 * opens its work directly, with no dialogue; a character explains.
 *
 * A sequence with one step of work at a computer (a terminal, the sequencer's
 * download) is played in three parts:
 *   brief    the steps before the work     at the character (`talk` station)
 *   work     the work step alone            at the computer  (`work` station)
 *   debrief  the steps after the work       at the character again
 * The computer stays locked until the brief is done. The sequence's checkpoint
 * is reached with its last part. A sequence without work is one part (`brief`),
 * played whole by its station.
 *
 * Pure: no DOM, no store.
 */
import { isWorkStep, type Sequence, type Station, type Step } from "./content-schema";

export type PartId = "brief" | "work" | "debrief";
export const PART_IDS: readonly PartId[] = ["brief", "work", "debrief"];

export interface SequenceParts {
  /** Step indexes (into `seq.steps`) of each part; a part can be empty. */
  brief: number[];
  work: number[];
  debrief: number[];
}

/** Which steps a player sees: the class route hides the steps marked `advanced`. */
export type StepFilter = (step: Step) => boolean;
const ALL: StepFilter = () => true;

export function sequenceParts(seq: Sequence, shown: StepFilter = ALL): SequenceParts {
  const w = seq.steps.findIndex(isWorkStep);
  const keep = (from: number, to: number) => seq.steps.map((st, i) => (i >= from && i < to && shown(st) ? i : -1)).filter((i) => i >= 0);
  if (w < 0) return { brief: keep(0, seq.steps.length), work: [], debrief: [] };
  if (seq.debriefAtComputer) return { brief: keep(0, w), work: [w, ...keep(w + 1, seq.steps.length)], debrief: [] };
  return { brief: keep(0, w), work: [w], debrief: keep(w + 1, seq.steps.length) };
}

export const partKey = (sequenceId: string, part: PartId): string => `${sequenceId}:${part}`;

interface Progress {
  checkpoints: readonly string[];
  parts?: readonly string[];
}

/** True once the whole sequence is done: its checkpoint is reached, or (no checkpoint) its last part is finished. */
export function sequenceDone(seq: Sequence, p: Progress, shown: StepFilter = ALL): boolean {
  if (seq.completes) return p.checkpoints.includes(seq.completes);
  const parts = sequenceParts(seq, shown);
  const last = [...PART_IDS].reverse().find((id) => parts[id].length > 0);
  return !last || (p.parts ?? []).includes(partKey(seq.id, last));
}

/** The part a player does next in a sequence; null when the sequence is done. */
export function nextPart(seq: Sequence, p: Progress, shown: StepFilter = ALL): PartId | null {
  if (sequenceDone(seq, p, shown)) return null;
  const parts = sequenceParts(seq, shown);
  const done = p.parts ?? [];
  return PART_IDS.find((id) => parts[id].length > 0 && !done.includes(partKey(seq.id, id))) ?? null;
}

/**
 * The sequence a player must finish before `seq` opens (its `after`), or null when nothing holds it back. The tubes
 * wait for Dr. Vega's talk (instructor's request, 2026-11-27): it is finished once its last page is, and its question
 * page lets the player go on only after an answer. A sequence already done stays open, so a save from before the
 * gate keeps its tubes.
 */
export function waitingFor(seq: Sequence, p: Progress, sequences: ReadonlyMap<string, Sequence>, shown: StepFilter = ALL): Sequence | null {
  if (!seq.after || sequenceDone(seq, p, shown)) return null;
  const first = sequences.get(seq.after);
  return first && !sequenceDone(first, p, shown) ? first : null;
}

/**
 * The parts to record so that `seq`'s `after` counts as done: a jump to a station (instructor, station preview)
 * starts with everything before it done, as `grantThrough` does for the checkpoints. Every non-empty part, so the
 * sequence is done whichever steps the player's route shows.
 */
export function partsBefore(seq: Sequence, sequences: ReadonlyMap<string, Sequence>): string[] {
  const first = seq.after ? sequences.get(seq.after) : undefined;
  if (!first) return [];
  const parts = sequenceParts(first);
  return PART_IDS.filter((id) => parts[id].length > 0).map((id) => partKey(first.id, id));
}

/** True when finishing `part` finishes the sequence (so its checkpoint is reached). */
export function isLastPart(seq: Sequence, part: PartId, shown: StepFilter = ALL): boolean {
  const parts = sequenceParts(seq, shown);
  return PART_IDS.slice(PART_IDS.indexOf(part) + 1).every((id) => parts[id].length === 0);
}

export type StationUse =
  /** Play these parts, one after the other; finishing them finishes `part` (null: a revisit, nothing to record). */
  | { kind: "open"; play: PartId[]; part: PartId | null }
  /** The computer is locked: the character has not explained the work yet. */
  | { kind: "locked"; reason: "brief" }
  /** The character has nothing new to say: the work at the computer comes first. */
  | { kind: "wait"; reason: "work" };

/**
 * What happens when a player uses a station.
 * - A computer (`part: work`) opens the work step alone, once the brief is done.
 * - A character (`part: talk`) plays the brief, then (after the work) the
 *   debrief; while the work is pending it repeats the brief, and once the
 *   sequence is done it replays everything it says.
 * - Any other station plays the whole sequence.
 */
export function stationUse(station: Pick<Station, "part">, seq: Sequence, p: Progress, shown: StepFilter = ALL): StationUse {
  const parts = sequenceParts(seq, shown);
  const next = nextPart(seq, p, shown);
  if (!station.part) return { kind: "open", play: ["brief"], part: next ? "brief" : null };
  if (station.part === "work") {
    if (next === "brief") return { kind: "locked", reason: "brief" };
    return { kind: "open", play: ["work"], part: next === "work" ? "work" : null };
  }
  if (next === "brief") return { kind: "open", play: ["brief"], part: "brief" };
  if (next === "work") return parts.brief.length ? { kind: "open", play: ["brief"], part: null } : { kind: "wait", reason: "work" };
  if (next === "debrief") return { kind: "open", play: ["debrief"], part: "debrief" };
  return { kind: "open", play: ["brief", "debrief"], part: null };
}

/** The steps (indexes into `seq.steps`) of the parts a station plays, in order. */
export function stepsOfParts(seq: Sequence, play: readonly PartId[], shown: StepFilter = ALL): number[] {
  const parts = sequenceParts(seq, shown);
  return play.flatMap((id) => parts[id]);
}

/** The station a player goes to for the next part of a sequence (the gold marker): the computer for the work, the character otherwise. */
export function stationForNextPart<S extends Pick<Station, "id" | "sequence" | "part">>(stations: readonly S[], seq: Sequence, p: Progress, shown: StepFilter = ALL): S | null {
  const mine = stations.filter((st) => st.sequence === seq.id);
  const next = nextPart(seq, p, shown);
  if (!next) return null;
  const want = next === "work" ? "work" : "talk";
  return mine.find((st) => st.part === want) ?? mine.find((st) => !st.part) ?? mine[0] ?? null;
}
