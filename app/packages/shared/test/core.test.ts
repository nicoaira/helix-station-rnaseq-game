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

describe("solo expedition", () => {
  const base = () => createGame({ seed: 1, humanId: "me", humanName: "Trainee" });

  it("starts one trainee and records each checkpoint once", () => {
    const state = base();
    expect(Object.keys(state.players)).toEqual(["me"]);
    expect(doorOpen(state, "me", "fastq")).toBe(false);
    const reached = reduce(state, { type: "reach", playerId: "me", checkpoint: "fastq" });
    expect(doorOpen(reached, "me", "fastq")).toBe(true);
    expect(reduce(reached, { type: "reach", playerId: "me", checkpoint: "fastq" })).toBe(reached);
    expect(reached.players.me!.checkpoints).toEqual(["fastq"]);
  });

  it("prepares the earlier checkpoints when jumping to a station", () => {
    const state = base();
    const preview = reduce(state, { type: "grantThrough", checkpoint: "fastq" });
    expect(preview.players.me!.checkpoints).toEqual(["alloc", "ligation", "pcr", "fastq"]);
    expect(doorOpen(preview, "me", "fastq")).toBe(true);
    expect(doorOpen(preview, "me", "reads")).toBe(false);
    expect(reduce(preview, { type: "grantThrough", checkpoint: "unknown" })).toBe(preview);
  });

  it("uses the fixed split by default and accepts a playable split for station preview", () => {
    const state = base();
    expect(state.allocation.lockedMask).toBe(CLASS_SPLIT_MASK);
    expect(state.allocation.locked).toEqual(allocationFromMask(CLASS_SPLIT_MASK));
    const unbalanced: Allocation = { 1: "B", 2: "B", 3: "B", 4: "B", 5: "B", 6: "A", 7: "A", 8: "A" };
    expect(reduce(state, { type: "lockAllocation", allocation: unbalanced })).toBe(state);
    const preview = reduce(state, { type: "lockAllocation", allocation: allocationFromMask(BLOCKED_REFERENCE_MASK) });
    expect(preview.allocation.lockedMask).toBe(BLOCKED_REFERENCE_MASK);
  });

  it("the game's tube split is playable and crossed: each kit holds one culture of every cell line and condition", () => {
    const split = allocationFromMask(CLASS_SPLIT_MASK);
    expect(allValidMasks()).toContain(CLASS_SPLIT_MASK);
    expect(classifyAllocation(split)).toBe("crossed");
    for (const kit of ["A", "B"] as const) {
      const samples = SAMPLES.filter((sample) => split[sample.tube] === kit);
      expect(new Set(samples.map((sample) => [sample.line, sample.condition].join(" "))).size).toBe(4);
    }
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
