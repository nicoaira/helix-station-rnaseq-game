import { describe, expect, it } from "vitest";
import {
  AIRWAY_SAMPLES,
  allValidMasks,
  allocationFromMask,
  BLOCKED_REFERENCE_MASK,
  CELL_LINES,
  classifyAllocation,
  counterfactualMask,
  createGame,
  doorOpen,
  HASTE_LAB_MASK,
  GENES_TO_FIND,
  majorityAllocation,
  reduce,
  SAMPLES,
  type Allocation,
} from "../src";

describe("samples (app/tools/dataset-sim/README.md, \"Names the game uses\")", () => {
  it("lists the eight tubes in order: four cell lines, the sensitive cells first", () => {
    expect(SAMPLES.map((s) => s.name)).toEqual([
      "HM27_sensitive",
      "HM27_resistant",
      "HM41_sensitive",
      "HM41_resistant",
      "HM58_sensitive",
      "HM58_resistant",
      "HM73_sensitive",
      "HM73_resistant",
    ]);
    expect(SAMPLES.map((s) => s.tube)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(CELL_LINES).toEqual(["HM27", "HM41", "HM58", "HM73"]);
    for (const s of SAMPLES) expect(s.name).toBe(`${s.line}_${s.condition}`);
  });
  it("keeps nothing of the airway study in the sample table", () => {
    const text = JSON.stringify(SAMPLES) + JSON.stringify(GENES_TO_FIND);
    expect(text).not.toMatch(/SRR\d|N\d{5,6}|untrt|dex|trt/);
    expect(SAMPLES.every((s) => !("run" in s))).toBe(true);
    // the stations that are not re-recorded yet read the old names from their own list
    expect(AIRWAY_SAMPLES).toHaveLength(8);
  });
  it("asks for the genes of the dataset contract, with their direction", () => {
    expect(GENES_TO_FIND.filter((g) => g.direction === "up").map((g) => `${g.symbol} ${g.gene}`)).toEqual(["EGFR ENSG00000146648", "EREG ENSG00000124882", "HBEGF ENSG00000113070", "AXL ENSG00000167601"]);
    expect(GENES_TO_FIND.filter((g) => g.direction === "down").map((g) => `${g.symbol} ${g.gene}`)).toEqual(["SOX10 ENSG00000100146", "MITF ENSG00000187098", "PMEL ENSG00000185664"]);
  });
});

describe("allocation", () => {
  it("has exactly 70 valid 4:4 splits", () => {
    expect(allValidMasks()).toHaveLength(70);
  });
  it("classifies the canonical designs", () => {
    expect(classifyAllocation(allocationFromMask(HASTE_LAB_MASK))).toBe("confounded");
    expect(classifyAllocation(allocationFromMask(BLOCKED_REFERENCE_MASK))).toBe("blocked");
    expect(HASTE_LAB_MASK).toBe(0b10101010); // every resistant tube (2, 4, 6, 8) with kit B
    expect(BLOCKED_REFERENCE_MASK).toBe(0b11110000); // HM27 and HM41 with kit A
    // kit B = HM27 resistant, HM41 resistant, HM58 sensitive, HM73 sensitive -> balanced, not blocked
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
