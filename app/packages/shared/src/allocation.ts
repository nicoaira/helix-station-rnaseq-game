/**
 * Allocation of the 8 tubes to the two library-prep kits (= squads = batches).
 * The class's allocation is the experimental design; it selects the
 * precomputed scenario pack (ADR-0003). Kit B carries the simulated artefact.
 */
import { CELL_LINES, CONTRAST, SAMPLES, type Condition } from "./samples";

export type Kit = "A" | "B";
/** tube number (1..8) -> kit */
export type Allocation = Record<number, Kit>;

export type DesignClass = "confounded" | "blocked" | "crossed" | "partial";

/** Bit i (tube i+1) set = kit B. Only 4:4 splits are valid (70 masks). */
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

/** All 70 valid masks (4 tubes per kit), ascending. */
export function allValidMasks(): number[] {
  const out: number[] = [];
  for (let m = 0; m < 256; m++) if (popcount(m) === 4) out.push(m);
  return out;
}

export function isComplete(a: Partial<Allocation>): a is Allocation {
  return SAMPLES.every((s) => a[s.tube] === "A" || a[s.tube] === "B");
}

export function isBalancedSize(a: Allocation): boolean {
  return popcount(allocationMask(a)) === 4;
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

/** The allocation the Haste Lab used: every tube of the condition of interest with kit B. */
export const HASTE_LAB_MASK = allocationMask(
  Object.fromEntries(SAMPLES.map((s) => [s.tube, s.condition === CONTRAST.target ? "B" : "A"])) as Allocation,
);

/** A blocked allocation: the first two cell lines with kit A. */
export const BLOCKED_REFERENCE_MASK = allocationMask(
  Object.fromEntries(
    SAMPLES.map((s) => [s.tube, s.line === CELL_LINES[0] || s.line === CELL_LINES[1] ? "A" : "B"]),
  ) as Allocation,
);

/** The comparison shown at the Council: the opposite lesson. */
export function counterfactualMask(mask: number): number {
  return classifyAllocation(allocationFromMask(mask)) === "confounded" ? BLOCKED_REFERENCE_MASK : HASTE_LAB_MASK;
}
