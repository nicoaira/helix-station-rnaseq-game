import { describe, expect, it } from "vitest";
import {
  formatPadj,
  allValidMasks,
  allocationFromMask,
  BLOCKED_REFERENCE_MASK,
  CELL_LINES,
  classifyAllocation,
  CLASS_SPLIT_MASK,
  counterfactualMask,
  createGame,
  broadcastView,
  doorOpen,
  HASTE_LAB_MASK,
  GENES_TO_FIND,
  reduce,
  SAMPLES,
  ANALYSED_SAMPLES,
  FAILED_QC_SAMPLE,
  PRACTICE_LIBRARY,
  type Allocation,
} from "../src";

describe("samples (app/tools/dataset-sim/README.md, \"Names the game uses\")", () => {
  it("lists the eight tubes in order: two cell lines, sensitive first, two cultures each (ADR-0010)", () => {
    expect(SAMPLES.map((s) => s.name)).toEqual([
      "HM27_sensitive_rep1",
      "HM27_sensitive_rep2",
      "HM27_resistant_rep1",
      "HM27_resistant_rep2",
      "HM41_sensitive_rep1",
      "HM41_sensitive_rep2",
      "HM41_resistant_rep1",
      "HM41_resistant_rep2",
    ]);
    expect(SAMPLES.map((s) => s.tube)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(CELL_LINES).toEqual(["HM27", "HM41"]);
    for (const s of SAMPLES) expect(s.name).toBe(`${s.line}_${s.condition}_rep${s.replicate}`);
    // tube 6 failed QC: seven samples are analysed; tube 1 is the practice tube, made with Kit A
    expect(FAILED_QC_SAMPLE).toBe("HM41_sensitive_rep2");
    expect(ANALYSED_SAMPLES.map((s) => s.tube)).toEqual([1, 2, 3, 4, 5, 7, 8]);
    expect(PRACTICE_LIBRARY).toBe("HM27_sensitive_rep1.kitA");
  });
  it("keeps nothing of the airway study in the sample table", () => {
    const text = JSON.stringify(SAMPLES) + JSON.stringify(GENES_TO_FIND);
    expect(text).not.toMatch(/SRR\d|N\d{5,6}|untrt|dex|trt/);
    expect(SAMPLES.every((s) => !("run" in s))).toBe(true);
  });
  it("asks for the genes of the dataset contract, with their direction", () => {
    expect(GENES_TO_FIND.filter((g) => g.direction === "up").map((g) => `${g.symbol} ${g.gene}`)).toEqual(["EGFR ENSG00000146648", "EREG ENSG00000124882", "HBEGF ENSG00000113070", "AXL ENSG00000167601"]);
    expect(GENES_TO_FIND.filter((g) => g.direction === "down").map((g) => `${g.symbol} ${g.gene}`)).toEqual(["SOX10 ENSG00000100146", "MITF ENSG00000187098", "PMEL ENSG00000185664"]);
  });
});

describe("allocation", () => {
  it("has exactly 35 valid splits: 4 + 4, the practice tube with Kit A", () => {
    expect(allValidMasks()).toHaveLength(35);
    expect(allValidMasks().every((m) => (m & 1) === 0)).toBe(true);
  });
  it("classifies the canonical designs", () => {
    expect(classifyAllocation(allocationFromMask(HASTE_LAB_MASK))).toBe("confounded");
    expect(classifyAllocation(allocationFromMask(BLOCKED_REFERENCE_MASK))).toBe("blocked");
    expect(HASTE_LAB_MASK).toBe(0b11001100); // every resistant tube (3, 4, 7, 8) with kit B
    expect(BLOCKED_REFERENCE_MASK).toBe(0b11110000); // HM27 with kit A, HM41 with kit B
    // kit B = culture 2 of every line and condition -> balanced, not blocked
    expect(classifyAllocation(allocationFromMask(0b10101010))).toBe("crossed");
    const partial: Allocation = { 1: "A", 2: "B", 3: "B", 4: "B", 5: "A", 6: "A", 7: "A", 8: "B" }; // 1 sensitive + 3 resistant with kit B
    expect(classifyAllocation(partial)).toBe("partial");
  });
  it("covers every class across the 35 splits", () => {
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

  it("with gates on, teams go only as far as the Director sets live (ADR-0017: no session plan)", () => {
    let s = reduce(base(), { type: "join", id: "b1", name: "Trainee Nova", kind: "bot" });
    s = reduce(s, { type: "gmGrant", checkpoint: "reads" });
    expect(s.openUpTo).toBe("alloc"); // a new class game waits after the first station
    expect(doorOpen(s, "b1", "alloc")).toBe(false);
    s = reduce(s, { type: "gmOpenUpTo", checkpoint: "reads" });
    expect(doorOpen(s, "b1", "pcr")).toBe(true);
    expect(doorOpen(s, "b1", "fastq")).toBe(true); // leads to the Launch Bay (reads): within the limit
    expect(doorOpen(s, "b1", "reads")).toBe(false); // leads to the QC Observatory: beyond it
    s = reduce(s, { type: "gmOpenUpTo", checkpoint: "nope" }); // unknown ids are ignored
    expect(s.openUpTo).toBe("reads");
    s = reduce(s, { type: "gmOpenUpTo", checkpoint: null });
    expect(doorOpen(s, "b1", "reads")).toBe(true);
  });

  it("solo mode never gates doors", () => {
    let s = createGame({ mode: "solo", seed: 1, humanId: "me", humanName: "Trainee" });
    s = reduce(s, { type: "reach", playerId: "me", checkpoint: "fastq" });
    expect(doorOpen(s, "me", "fastq")).toBe(true);
  });

  it("starts every game with the game's tube split and deals tubes to squads as players join (ADR-0014)", () => {
    let s = base();
    expect(s.allocation.lockedMask).toBe(CLASS_SPLIT_MASK);
    expect(s.allocation.locked).toEqual(allocationFromMask(CLASS_SPLIT_MASK));
    for (let i = 1; i <= 8; i++) s = reduce(s, { type: "join", id: `b${i}`, name: `B${i}`, kind: "bot" });
    const tubes = Object.values(s.players).map((p) => p.tube).filter((t) => t !== null);
    expect(new Set(tubes).size).toBe(8);
    // the instructor's preview can load another split, but never an unbalanced one
    const unbalanced: Allocation = { 1: "B", 2: "B", 3: "B", 4: "B", 5: "B", 6: "A", 7: "A", 8: "A" };
    expect(reduce(s, { type: "lockAllocation", allocation: unbalanced }).allocation.lockedMask).toBe(CLASS_SPLIT_MASK);
    s = reduce(s, { type: "lockAllocation", allocation: allocationFromMask(BLOCKED_REFERENCE_MASK) });
    expect(s.allocation.lockedMask).toBe(BLOCKED_REFERENCE_MASK);
    expect(new Set(Object.values(s.players).map((p) => p.tube).filter((t) => t !== null)).size).toBe(8);
  });

  it("the game's tube split is playable and crossed: each kit holds one culture of every cell line and condition", () => {
    const split = allocationFromMask(CLASS_SPLIT_MASK);
    expect(allValidMasks()).toContain(CLASS_SPLIT_MASK);
    expect(classifyAllocation(split)).toBe("crossed");
    for (const kit of ["A", "B"] as const) {
      const mine = SAMPLES.filter((x) => split[x.tube] === kit);
      expect(new Set(mine.map((x) => `${x.line} ${x.condition}`)).size).toBe(4);
    }
    const solo = createGame({ mode: "solo", seed: 1, humanId: "me", humanName: "Trainee" });
    expect(solo.allocation.lockedMask).toBe(CLASS_SPLIT_MASK);
  });

  it("collects one broadcast answer per player", () => {
    let s = reduce(base(), { type: "join", id: "b1", name: "B1", kind: "bot" });
    s = reduce(s, { type: "gmBroadcast", quizId: "q1" });
    s = reduce(s, { type: "answerBroadcast", playerId: "b1", option: 2 });
    s = reduce(s, { type: "answerBroadcast", playerId: "b1", option: 0 });
    expect(s.broadcast!.answers).toEqual({ b1: 2 });
  });
  it("shows of an open vote only how many have voted; the counts per option come when it is closed, without names", () => {
    let s = createGame({ mode: "rehearsal", seed: 1, humanId: "director", humanName: "Director" });
    for (const id of ["b1", "b2", "b3"]) s = reduce(s, { type: "join", id, name: id, kind: "bot" });
    s = reduce(s, { type: "gmBroadcast", quizId: "q1" });
    s = reduce(s, { type: "answerBroadcast", playerId: "b1", option: 2 });
    s = reduce(s, { type: "answerBroadcast", playerId: "b3", option: 0 });
    const voters = ["b1", "b2", "b3"];
    expect(broadcastView(s.broadcast!, 3, voters)).toEqual({ open: true, voted: 2, voters: 3, tally: null });
    s = reduce(s, { type: "gmCloseBroadcast" });
    const closed = broadcastView(s.broadcast!, 3, voters);
    expect(closed).toEqual({ open: false, voted: 2, voters: 3, tally: [1, 0, 1] });
    expect(JSON.stringify(closed)).not.toMatch(/b1|b3/);
  });
});

describe("formatPadj", () => {
  it("never prints a DESeq2 underflow (padj = 0) as zero", () => {
    expect(formatPadj(0)).toBe("<1e-300");
    expect(formatPadj(1.75e-161)).toBe("1.8e-161");
    expect(formatPadj(0.874)).toBe("0.87");
    expect(formatPadj(0.0123, 3)).toBe("0.012");
  });
});
