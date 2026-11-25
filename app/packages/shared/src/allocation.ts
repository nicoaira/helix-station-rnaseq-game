/**
 * Allocation of the 8 tubes to the two library-prep kits (= squads = batches).
 * The allocation is the experimental design; it selects the precomputed
 * scenario pack. Since ADR-0014 every game starts with CLASS_SPLIT_MASK; the
 * instructor's "Jump to a station" preview can still load another split. Every tube was made into a library with each kit
 * (ADR-0010): the allocation picks, tube by tube, which library the players
 * get. Tube 1, the practice tube of the by-hand stations, is always made with
 * Kit A.
 */
import { CELL_LINES, CONTRAST, PRACTICE_TUBE, SAMPLES, type Condition } from "./samples";

export type Kit = "A" | "B";
/** tube number (1..8) -> kit */
export type Allocation = Record<number, Kit>;

export type DesignClass = "confounded" | "blocked" | "crossed" | "partial";

/** Bit i (tube i+1) set = kit B. Valid: 4 tubes per kit, the practice tube with Kit A (35 masks). */
export function allocationMask(a: Allocation): number {
  let mask = 0;
  for (const s of SAMPLES) if (a[s.tube] === "B") mask |= 1 << (s.tube - 1);
  return mask;
}

export function allocationFromMask(mask: number): Allocation {
  const a: Allocation = {};
  for (const s of SAMPLES) a[s.tube] = mask & (1 << (s.tube - 1)) ? "B" : "A";
  return a;
}

export function popcount(n: number): number {
  let c = 0;
  while (n) {
    c += n & 1;
    n >>>= 1;
  }
  return c;
}

/** Whether the practice tube is with Kit A (its recordings are those of the Kit A library). */
export function practiceTubeInKitA(mask: number): boolean {
  return (mask & (1 << (PRACTICE_TUBE - 1))) === 0;
}

/** All 35 valid masks (4 tubes per kit, the practice tube with Kit A), ascending. */
export function allValidMasks(): number[] {
  const out: number[] = [];
  for (let m = 0; m < 256; m++) if (popcount(m) === 4 && practiceTubeInKitA(m)) out.push(m);
  return out;
}

export function isComplete(a: Partial<Allocation>): a is Allocation {
  return SAMPLES.every((s) => a[s.tube] === "A" || a[s.tube] === "B");
}

export function isBalancedSize(a: Allocation): boolean {
  return popcount(allocationMask(a)) === 4;
}

/** A complete allocation the game can play: 4 + 4 and the practice tube with Kit A. */
export function isPlayable(a: Allocation): boolean {
  return isBalancedSize(a) && a[PRACTICE_TUBE] === "A";
}

/** Does each kit (= each partner of a team) hold tubes of both conditions? */
export function eachHasBothConditions(a: Allocation): boolean {
  return (["A", "B"] as const).every((kit) => {
    const conds = new Set(SAMPLES.filter((s) => a[s.tube] === kit).map((s) => s.condition));
    return conds.size === 2;
  });
}

export function classifyAllocation(a: Allocation): DesignClass {
  const inB = (cond: Condition) => SAMPLES.filter((s) => s.condition === cond && a[s.tube] === "B").length;
  const targetB = inB(CONTRAST.target);
  const referenceB = inB(CONTRAST.reference);
  if ((targetB === 4 && referenceB === 0) || (targetB === 0 && referenceB === 4)) return "confounded";
  const blocked = CELL_LINES.every((line) => {
    const kits = new Set(SAMPLES.filter((s) => s.line === line).map((s) => a[s.tube]));
    return kits.size === 1;
  });
  if (blocked) return "blocked";
  if (targetB === 2 && referenceB === 2) return "crossed";
  return "partial";
}

/**
 * The tube split of every game (instructor's decision, 2026-11-24, ADR-0014: the trainees no longer choose it at a
 * board). Crossed: culture 1 of each cell line and condition with Kit A (tubes 1, 3, 5, 7), culture 2 with Kit B
 * (tubes 2, 4, 6, 8). It is the split the instructor's cheatsheet suggested while the board existed.
 */
export const CLASS_SPLIT_MASK = 170;

/** The allocation the Haste Lab used: every tube of the condition of interest with kit B. */
export const HASTE_LAB_MASK = allocationMask(
  Object.fromEntries(SAMPLES.map((s) => [s.tube, s.condition === CONTRAST.target ? "B" : "A"])) as Allocation,
);

/** A blocked allocation: the first cell line with kit A, the second with kit B. */
export const BLOCKED_REFERENCE_MASK = allocationMask(
  Object.fromEntries(SAMPLES.map((s) => [s.tube, s.line === CELL_LINES[0] ? "A" : "B"])) as Allocation,
);

/** The comparison shown at the Council: the opposite lesson. */
export function counterfactualMask(mask: number): number {
  return classifyAllocation(allocationFromMask(mask)) === "confounded" ? BLOCKED_REFERENCE_MASK : HASTE_LAB_MASK;
}
