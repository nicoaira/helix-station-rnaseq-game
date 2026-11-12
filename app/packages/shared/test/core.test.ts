import { describe, expect, it } from "vitest";
import {
  allValidMasks,
  allocationFromMask,
  BLOCKED_REFERENCE_MASK,
  classifyAllocation,
  counterfactualMask,
  createGame,
  doorOpen,
  HASTE_LAB_MASK,
  majorityAllocation,
  reduce,
  type Allocation,
} from "../src";

describe("allocation", () => {
  it("has exactly 70 valid 4:4 splits", () => {
    expect(allValidMasks()).toHaveLength(70);
  });
  it("classifies the canonical designs", () => {
    expect(classifyAllocation(allocationFromMask(HASTE_LAB_MASK))).toBe("confounded");
    expect(classifyAllocation(allocationFromMask(BLOCKED_REFERENCE_MASK))).toBe("blocked");
    // kit B = N61311 dex, N052611 dex, N080611 untrt, N061011 untrt -> balanced, not blocked
    const crossed: Allocation = { 1: "A", 2: "B", 3: "A", 4: "B", 5: "B", 6: "A", 7: "B", 8: "A" };
    expect(classifyAllocation(crossed)).toBe("crossed");
    const partial: Allocation = { 1: "B", 2: "B", 3: "B", 4: "A", 5: "B", 6: "A", 7: "A", 8: "A" };
    expect(classifyAllocation(partial)).toBe("partial");
  });
  it("covers every class across the 70 splits", () => {
    const classes = new Set(allValidMasks().map((m) => classifyAllocation(allocationFromMask(m))));
    expect([...classes].sort()).toEqual(["blocked", "confounded", "crossed", "partial"]);
  });
  it("shows the opposite lesson at the Council", () => {
    expect(counterfactualMask(HASTE_LAB_MASK)).toBe(BLOCKED_REFERENCE_MASK);
    expect(counterfactualMask(BLOCKED_REFERENCE_MASK)).toBe(HASTE_LAB_MASK);
  });
});

describe("reducer", () => {
  const base = () => createGame({ mode: "rehearsal", seed: 1, humanId: "gm", humanName: "Director" });

  it("joins players and records checkpoints once", () => {
    let s = reduce(base(), { type: "join", id: "b1", name: "Trainee Nova", kind: "bot" });
    s = reduce(s, { type: "reach", playerId: "b1", checkpoint: "alloc" });
    s = reduce(s, { type: "reach", playerId: "b1", checkpoint: "alloc" });
    expect(s.players.b1!.checkpoints).toEqual(["alloc"]);
  });

  it("gates session transitions in class mode until the Director opens them", () => {
    let s = reduce(base(), { type: "join", id: "b1", name: "Trainee Nova", kind: "bot" });
    s = reduce(s, { type: "gmGrant", checkpoint: "reads" });
    expect(doorOpen(s, "b1", "pcr")).toBe(true); // within session 1
    expect(doorOpen(s, "b1", "fastq")).toBe(true); // the Launch Bay still belongs to session 1
    expect(doorOpen(s, "b1", "reads")).toBe(false); // leads to the QC Observatory: session 2
    s = reduce(s, { type: "gmReleaseSession", session: 2 });
    expect(doorOpen(s, "b1", "reads")).toBe(true);
  });

  it("solo mode never gates doors", () => {
    let s = createGame({ mode: "solo", seed: 1, humanId: "me", humanName: "Trainee" });
    s = reduce(s, { type: "reach", playerId: "me", checkpoint: "fastq" });
    expect(doorOpen(s, "me", "fastq")).toBe(true);
  });

  it("locks only balanced allocations and deals tubes to squads", () => {
    let s = base();
    for (let i = 1; i <= 8; i++) s = reduce(s, { type: "join", id: `b${i}`, name: `B${i}`, kind: "bot" });
    const unbalanced: Allocation = { 1: "B", 2: "B", 3: "B", 4: "B", 5: "B", 6: "A", 7: "A", 8: "A" };
    expect(reduce(s, { type: "lockAllocation", allocation: unbalanced }).allocation.locked).toBeNull();
    s = reduce(s, { type: "lockAllocation", allocation: allocationFromMask(BLOCKED_REFERENCE_MASK) });
    const tubes = Object.values(s.players).map((p) => p.tube).filter((t) => t !== null);
    expect(new Set(tubes).size).toBe(8);
  });

  it("collects one broadcast answer per player", () => {
    let s = reduce(base(), { type: "join", id: "b1", name: "B1", kind: "bot" });
    s = reduce(s, { type: "gmBroadcast", quizId: "q1" });
    s = reduce(s, { type: "answerBroadcast", playerId: "b1", option: 2 });
    s = reduce(s, { type: "answerBroadcast", playerId: "b1", option: 0 });
    expect(s.broadcast!.answers).toEqual({ b1: 2 });
  });

  it("majority vote keeps per-tube majorities", () => {
    const a = allocationFromMask(HASTE_LAB_MASK);
    const b = allocationFromMask(BLOCKED_REFERENCE_MASK);
    expect(majorityAllocation({ x: a, y: a, z: b })).toEqual(a);
  });
});
