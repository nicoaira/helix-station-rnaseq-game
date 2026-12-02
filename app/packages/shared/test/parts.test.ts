import { describe, expect, it } from "vitest";
import { CHECKPOINT_IDS, isLastPart, nextPart, partKey, partsBefore, progressBefore, Sequence, sequenceDone, sequenceParts, stationForNextPart, stationUse, stepsOfParts, waitingFor } from "../src";

/** A station with work at a computer: two pages of talk, the terminal, two questions. */
const seq = Sequence.parse({
  id: "qc",
  title: "FastQC, by hand",
  completes: "qc",
  steps: [
    { type: "info", body: "The task." },
    { type: "guide", guide: "guide_fastqc" },
    { type: "terminal", console: "fastqc" },
    { type: "mcq", prompt: "Which tube?", options: [{ text: "a", feedback: "", correct: true }, { text: "b", feedback: "" }] },
    { type: "mcq", prompt: "Why?", options: [{ text: "a", feedback: "", correct: true }, { text: "b", feedback: "" }] },
  ],
});
/** A station without a computer: one part. */
const talkOnly = Sequence.parse({ id: "intro", title: "Welcome", steps: [{ type: "info", body: "Hello." }, { type: "info", body: "Go on." }] });
const talk = { id: "phred", sequence: "qc", part: "talk" as const };
const work = { id: "qc_console", sequence: "qc", part: "work" as const };
const whole: { id: string; sequence: string; part?: "talk" | "work" } = { id: "vega", sequence: "intro" };

describe("parts of a sequence (ADR-0013: a character explains, the computer opens its work)", () => {
  it("splits a sequence around its step of work at a computer", () => {
    expect(sequenceParts(seq)).toEqual({ brief: [0, 1], work: [2], debrief: [3, 4] });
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
    expect(stepsOfParts(seq, ["brief", "debrief"])).toEqual([0, 1, 3, 4]);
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

describe("a station that waits for another talk: the tubes wait for Dr. Vega (instructor's request, 2026-11-27)", () => {
  /** Dr. Vega's welcome: pages, a question, then the last page; no checkpoint. */
  const welcome = Sequence.parse({
    id: "welcome",
    title: "Welcome",
    steps: [
      { type: "info", body: "Hello." },
      { type: "mcq", prompt: "What else?", options: [{ text: "a", feedback: "", correct: true }, { text: "b", feedback: "" }] },
      { type: "info", body: "How to move." },
    ],
  });
  const tubes = Sequence.parse({ id: "tubes", title: "The tubes", completes: "alloc", after: "welcome", steps: [{ type: "info", body: "Here." }] });
  const all = new Map([welcome, tubes].map((s) => [s.id, s]));
  const talked = partKey("welcome", "brief");

  it("holds the tubes back until the talk, question included, is finished", () => {
    expect(waitingFor(tubes, { checkpoints: [], parts: [] }, all)?.id).toBe("welcome");
    // the talk is recorded only when its last page is finished, after the question page let the player go on
    expect(waitingFor(tubes, { checkpoints: [], parts: [talked] }, all)).toBeNull();
    // another station's parts do not count
    expect(waitingFor(tubes, { checkpoints: [], parts: [partKey("qc", "brief")] }, all)?.id).toBe("welcome");
  });

  it("keeps old saves: tubes already collected stay open, with or without the talk", () => {
    expect(waitingFor(tubes, { checkpoints: ["alloc"], parts: [] }, all)).toBeNull();
    expect(waitingFor(tubes, { checkpoints: ["alloc", "ligation"] }, all)).toBeNull();
  });

  it("does not hold back a station without `after`, or one whose `after` is unknown", () => {
    expect(waitingFor(welcome, { checkpoints: [], parts: [] }, all)).toBeNull();
    expect(waitingFor(seq, { checkpoints: [], parts: [] }, all)).toBeNull();
    expect(waitingFor(tubes, { checkpoints: [], parts: [] }, new Map())).toBeNull();
  });

  it("a jump to the tubes records the talk, so the tubes open", () => {
    expect(partsBefore(tubes, all)).toEqual([talked]);
    expect(partsBefore(welcome, all)).toEqual([]);
    const jumped = { checkpoints: [], parts: partsBefore(tubes, all) };
    expect(waitingFor(tubes, jumped, all)).toBeNull();
  });
});

describe("starting a station over (ADR-0029)", () => {
  const welcome = Sequence.parse({ id: "welcome", title: "Welcome", steps: [{ type: "info", body: "Hello." }] });
  const tubes = Sequence.parse({ id: "tubes", title: "The tubes", completes: "alloc", after: "welcome", steps: [{ type: "info", body: "Here." }] });
  const align = Sequence.parse({
    id: "align", title: "STAR", completes: "align", requires: "trim",
    steps: [{ type: "info", body: "Build the index." }, { type: "terminal", console: "star" }, { type: "info", body: "Done." }],
  });
  const quant = Sequence.parse({ id: "quant", title: "Salmon", completes: "quant", requires: "align", steps: [{ type: "info", body: "Count." }] });
  const side = Sequence.parse({ id: "side", title: "Aside", requires: "quant", steps: [{ type: "info", body: "By the way." }] });
  const early = Sequence.parse({ id: "early", title: "Aside", requires: "qc", steps: [{ type: "info", body: "Meanwhile." }] });
  const all = new Map([welcome, tubes, seq, align, quant, side, early].map((s) => [s.id, s]));
  const before = (id: string) => CHECKPOINT_IDS.slice(0, CHECKPOINT_IDS.indexOf(id));
  const done = {
    checkpoints: before("auto"),
    parts: ["welcome:brief", "tubes:brief", "qc:brief", "qc:work", "qc:debrief", "early:brief", "align:brief", "align:work", "align:debrief", "quant:brief", "side:brief", "retired:brief"],
  };

  it("keeps the checkpoints and parts before the station and drops the station's own and every later one", () => {
    expect(progressBefore("align", done, all)).toEqual({
      checkpoints: before("align"),
      parts: ["welcome:brief", "tubes:brief", "qc:brief", "qc:work", "qc:debrief", "early:brief", "retired:brief"],
    });
  });

  it("adds what a send to the station adds: the checkpoints before it and the talk that must come first", () => {
    expect(progressBefore("alloc", { checkpoints: [], parts: [] }, all)).toEqual({ checkpoints: [], parts: ["welcome:brief"] });
    expect(progressBefore("align", { checkpoints: [], parts: [] }, all)?.checkpoints).toEqual(before("align"));
    expect(progressBefore("unknown", done, all)).toBeNull();
  });
});
