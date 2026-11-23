import { describe, expect, it } from "vitest";
import { isLastPart, nextPart, partKey, Sequence, sequenceDone, sequenceParts, stationForNextPart, stationUse, stepsOfParts, type Step } from "../src";

/** A station with work at a computer: two pages of talk, the terminal, a question, an advanced question. */
const seq = Sequence.parse({
  id: "qc",
  title: "FastQC, by hand",
  completes: "qc",
  steps: [
    { type: "info", body: "The task." },
    { type: "guide", guide: "guide_fastqc" },
    { type: "terminal", console: "fastqc" },
    { type: "mcq", prompt: "Which tube?", options: [{ text: "a", feedback: "", correct: true }, { text: "b", feedback: "" }] },
    { type: "mcq", advanced: true, prompt: "Why?", options: [{ text: "a", feedback: "", correct: true }, { text: "b", feedback: "" }] },
  ],
});
/** A station without a computer: one part. */
const talkOnly = Sequence.parse({ id: "intro", title: "Welcome", steps: [{ type: "info", body: "Hello." }, { type: "info", body: "Go on." }] });
const classRoute = (st: Step) => !("advanced" in st && st.advanced);
const talk = { id: "phred", sequence: "qc", part: "talk" as const };
const work = { id: "qc_console", sequence: "qc", part: "work" as const };
const whole: { id: string; sequence: string; part?: "talk" | "work" } = { id: "vega", sequence: "intro" };

describe("parts of a sequence (ADR-0013: a character explains, the computer opens its work)", () => {
  it("splits a sequence around its step of work at a computer", () => {
    expect(sequenceParts(seq)).toEqual({ brief: [0, 1], work: [2], debrief: [3, 4] });
    expect(sequenceParts(seq, classRoute)).toEqual({ brief: [0, 1], work: [2], debrief: [3] });
    expect(sequenceParts(talkOnly)).toEqual({ brief: [0, 1], work: [], debrief: [] });
  });

  it("goes brief, work, debrief; the checkpoint ends it", () => {
    const p = { checkpoints: [] as string[], parts: [] as string[] };
    expect(nextPart(seq, p)).toBe("brief");
    p.parts.push(partKey("qc", "brief"));
    expect(nextPart(seq, p)).toBe("work");
    p.parts.push(partKey("qc", "work"));
    expect(nextPart(seq, p)).toBe("debrief");
    expect(isLastPart(seq, "work")).toBe(false);
    expect(isLastPart(seq, "debrief")).toBe(true);
    p.checkpoints.push("qc");
    expect(nextPart(seq, p)).toBeNull();
    expect(sequenceDone(seq, p)).toBe(true);
    // a checkpoint granted by the Director finishes the sequence whatever the parts say
    expect(sequenceDone(seq, { checkpoints: ["qc"], parts: [] })).toBe(true);
  });

  it("locks the computer until the character has explained the task, then opens the work alone", () => {
    const fresh = { checkpoints: [], parts: [] };
    expect(stationUse(work, seq, fresh)).toEqual({ kind: "locked", reason: "brief" });
    expect(stationUse(talk, seq, fresh)).toEqual({ kind: "open", play: ["brief"], part: "brief" });
    const briefed = { checkpoints: [], parts: [partKey("qc", "brief")] };
    expect(stationUse(work, seq, briefed)).toEqual({ kind: "open", play: ["work"], part: "work" });
    expect(stepsOfParts(seq, ["work"])).toEqual([2]);
    // meanwhile the character repeats the explanation, and nothing is recorded
    expect(stationUse(talk, seq, briefed)).toEqual({ kind: "open", play: ["brief"], part: null });
    const worked = { checkpoints: [], parts: [partKey("qc", "brief"), partKey("qc", "work")] };
    expect(stationUse(talk, seq, worked)).toEqual({ kind: "open", play: ["debrief"], part: "debrief" });
    expect(stationUse(work, seq, worked)).toEqual({ kind: "open", play: ["work"], part: null });
  });

  it("revisits: the computer opens its work, the character says everything again", () => {
    const done = { checkpoints: ["qc"], parts: [] };
    expect(stationUse(work, seq, done)).toEqual({ kind: "open", play: ["work"], part: null });
    expect(stationUse(talk, seq, done)).toEqual({ kind: "open", play: ["brief", "debrief"], part: null });
    expect(stepsOfParts(seq, ["brief", "debrief"], classRoute)).toEqual([0, 1, 3]);
  });

  it("a station without a computer plays its whole sequence, once recorded", () => {
    expect(stationUse(whole, talkOnly, { checkpoints: [], parts: [] })).toEqual({ kind: "open", play: ["brief"], part: "brief" });
    expect(isLastPart(talkOnly, "brief")).toBe(true);
    expect(sequenceDone(talkOnly, { checkpoints: [], parts: [] })).toBe(false);
    expect(sequenceDone(talkOnly, { checkpoints: [], parts: [partKey("intro", "brief")] })).toBe(true);
    expect(stationUse(whole, talkOnly, { checkpoints: [], parts: [partKey("intro", "brief")] })).toEqual({ kind: "open", play: ["brief"], part: null });
  });

  it("the gold marker points to the character, then the computer, then the character", () => {
    const stations = [talk, work];
    expect(stationForNextPart(stations, seq, { checkpoints: [], parts: [] })?.id).toBe("phred");
    expect(stationForNextPart(stations, seq, { checkpoints: [], parts: [partKey("qc", "brief")] })?.id).toBe("qc_console");
    expect(stationForNextPart(stations, seq, { checkpoints: [], parts: [partKey("qc", "brief"), partKey("qc", "work")] })?.id).toBe("phred");
    expect(stationForNextPart(stations, seq, { checkpoints: ["qc"], parts: [] })).toBeNull();
  });
});
