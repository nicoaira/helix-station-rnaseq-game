/**
 * K-mer locates the student using page IDs from the helper index (ADR-0008).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { stepsOfParts, t } from "@ttt/shared";
import { GUIDES, SEQUENCES } from "../src/content";
import { askBody, guidePageId, quizSuggestion, seqPageId } from "../src/ui/helperWhere";

const indexIds = new Set((JSON.parse(readFileSync(new URL("../../helper/docs/index.json", import.meta.url), "utf8")) as Array<{ id: string }>).map((c) => c.id));

describe("K-mer's request: where the student is", () => {
  const seq = SEQUENCES.get("oracle")!;
  const prompt = "Which pipeline output should go into DESeq2 for differential expression?";
  const q = seq.steps.findIndex((step) => step.type === "mcq" && t(step.prompt) === prompt);
  const shown = stepsOfParts(seq, ["brief"]);
  const before = shown.slice(0, shown.indexOf(q));
  const ui = { helper: null, room: "docking", helperPage: { sequence: seq.id, step: q, passed: before }, helperGuide: null };

  it("offers the Oracle quiz suggestion with no console, using the current and earlier page IDs", () => {
    const suggestion = quizSuggestion(ui);
    expect(suggestion).toBe("Help me with this question");
    const body = askBody(suggestion!, [], ui);
    expect(JSON.parse(JSON.stringify(body))).toEqual({
      question: "Help me with this question", place: expect.any(String), history: [],
      page: `seq:oracle/${q + 1}`, passed: before.map((n) => seqPageId(seq.id, n)),
    });
    expect(before.length).toBeGreaterThan(0);
    for (const id of [body.page!, ...body.passed!]) expect(indexIds.has(id), id).toBe(true);
  });

  it("names the guide page when a guide is open over the page", () => {
    const guide = [...GUIDES.values()][0]!;
    const body = askBody("what is this?", [], { ...ui, helperGuide: { guide: guide.id, page: 0 } });
    expect(body.page).toBe(guidePageId(guide.id, 0));
    expect(indexIds.has(body.page!)).toBe(true);
    expect(body.passed).toContain(seqPageId(seq.id, q));
    expect(quizSuggestion({ ...ui, helperGuide: { guide: guide.id, page: 0 } })).toBeUndefined();
  });

  it("sends nothing about pages away from a station", () => {
    const outside = { ...ui, helperPage: null };
    expect(quizSuggestion(outside)).toBeUndefined();
    expect(askBody("hi", [], outside)).toMatchObject({ page: undefined, passed: undefined });
  });
});
