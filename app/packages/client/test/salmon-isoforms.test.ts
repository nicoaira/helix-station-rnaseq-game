/**
 * Scene salmon_isoforms (instructor's notes part 4, 2026-12-01): the 40 drawn fragments stand for the class's 400.
 * Which transcripts each one fits is computed from the toy gene's exons, so the marks must fall into the class's four
 * buckets (39, 22, 113, 226 fragments) at one mark for every 10, and the four examples must fit what the captions say.
 */
import { describe, expect, it } from "vitest";
import { ISO_FRAGS } from "../src/ui/steps/microscope/scenes-index";

describe("salmon_isoforms: the drawn fragments", () => {
  it("fall into the class's four buckets, one mark for every 10 fragments", () => {
    expect(ISO_FRAGS).toHaveLength(40);
    expect(ISO_FRAGS.filter((f) => f.bucket < 0)).toEqual([]);
    expect([0, 1, 2, 3].map((b) => ISO_FRAGS.filter((f) => f.bucket === b).length)).toEqual([4, 2, 11, 23]);
  });

  it("has the examples of the captions: a fits T1 only, b T2 only, c T1 and T2, d all three", () => {
    expect(Object.fromEntries(ISO_FRAGS.filter((f) => f.ex).map((f) => [f.ex, f.fit]))).toEqual({ a: [0], b: [1], c: [0, 1], d: [0, 1, 2] });
  });

  it("draws no two fragments over each other in a lane", () => {
    for (const f of ISO_FRAGS)
      for (const g of ISO_FRAGS)
        if (f.i < g.i && f.lane === g.lane) expect(f.right <= g.left || g.right <= f.left, `fragments ${f.i} and ${g.i}`).toBe(true);
  });
});
