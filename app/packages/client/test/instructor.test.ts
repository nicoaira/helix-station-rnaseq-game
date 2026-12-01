/**
 * The instructor panel's logic (ADR-0025): what it reads from the accounts server,
 * the summaries it shows, and the capped answers and command log the game saves.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHECKPOINTS, CONSOLE_IDS, GRANTABLE_ROOMS, SAVE_LIMITS, createGame, logCommand, reduce, restoreCommandLog, t, type CommandLogEntry } from "@ttt/shared";
import { CONSOLES, CONTENT } from "../src/content";
import {
  QUESTIONS, answerSummary, classPositions, commandsByConsole, effectiveAccess, nextCheckpoint, otherChoices, parseProfile, parseRoster,
  questionKey, roomStates, savedAgo, studentAnswers, waitsForGrant, type Progress, type StudentSummary,
} from "../src/instructor";

const ids = (n: number) => CHECKPOINTS.slice(0, n).map((c) => c.id);
const progress = (over: Partial<Progress> = {}): Progress => ({ room: "docking", checkpoints: [], choices: {}, answers: {}, ...over });
const student = (over: Partial<StudentSummary> = {}): StudentSummary => ({ id: "s1", email: "a@example.test", maxAct: 1, rooms: [], savedAt: null, progress: progress(), asked: 0, ...over });
const noClass = { maxAct: 1, rooms: [] };
const mcq = QUESTIONS.find((q) => q.kind === "mcq" && q.options.length >= 3)!;
const right = mcq.options.findIndex((o) => o.correct);
const wrong = mcq.options.map((_, i) => i).filter((i) => i !== right);
const decision = QUESTIONS.find((q) => q.kind === "decision")!;

describe("server answers checked at the boundary", () => {
  it("reads the roster, including the shape before ADR-0025", () => {
    const roster = parseRoster({
      access: { maxAct: 2, rooms: ["qc"] },
      students: [
        { id: "s1", email: "a@example.test", maxAct: 3, rooms: ["sieve"], savedAt: 100, progress: { room: "qc", checkpoints: ids(5), choices: { design: "~condition" }, answers: { [mcq.key]: [1, 0.5, "x"] } } },
        { id: "s2", email: "b@example.test", maxAct: 1 },
        { id: 7, email: "broken" },
      ],
    });
    expect(roster.access).toEqual({ maxAct: 2, rooms: ["qc"] });
    expect(roster.students).toHaveLength(2);
    expect(roster.students[0]!.progress!.answers[mcq.key]).toEqual([1]);
    expect(roster.students[1]).toEqual({ id: "s2", email: "b@example.test", maxAct: 1, rooms: [], savedAt: null, progress: null, asked: 0 });
    expect(parseRoster({ students: [{ id: "s", email: "e", maxAct: 9 }] }).students[0]!.maxAct).toBe(1);
    expect(parseRoster(null)).toEqual({ access: { maxAct: 1, rooms: [] }, students: [], helper: null });
  });
  it("reads K-mer's limits and counts (ADR-0027), and checks a limit typed in the panel", async () => {
    const { limitInput } = await import("../src/instructor");
    const helper = { perHour: 30, perDay: 600, day: 12, max: { perHour: 500, perDay: 10000 } };
    const roster = parseRoster({ students: [{ id: "s", email: "e", maxAct: 1, asked: 4 }, { id: "t", email: "f", maxAct: 1, asked: -1 }], helper });
    expect(roster.helper).toEqual(helper);
    expect(roster.students.map((s) => s.asked)).toEqual([4, 0]);
    expect(parseRoster({ students: [], helper: { ...helper, perDay: "600" } }).helper).toBeNull();
    expect(parseRoster({ students: [], helper: null }).helper).toBeNull();
    expect(["40", " 40 ", "500"].map((s) => limitInput(s, 500))).toEqual([40, 40, 500]);
    expect(["0", "501", "4.5", "-3", "", "1e3", "abc"].map((s) => limitInput(s, 500))).toEqual(Array(7).fill(undefined));
  });

  it("reads a profile and keeps only valid commands", () => {
    const parsed = parseProfile({
      access: { maxAct: 1, rooms: [] },
      student: { id: "s1", email: "a@example.test", maxAct: 2, terminal: { log: [{ s: "qc", c: "fastqc x" }, { s: "BAD!", c: "rm" }, { s: "qc" }], history: ["ls", 3] } },
    });
    expect(parsed?.student.terminal).toEqual({ log: [{ s: "qc", c: "fastqc x" }], history: ["ls"] });
    expect(parsed?.student.progress).toBeNull();
    expect(parseProfile({ access: {} })).toBeNull();
    expect(parseProfile({ student: { id: "s1", email: "a@example.test" } })?.student.terminal).toEqual({ log: [], history: [] });
  });
});

describe("access and rooms", () => {
  it("adds the class's grants to a student's", () => {
    expect(effectiveAccess({ maxAct: 1, rooms: ["sieve"] }, { maxAct: 2, rooms: ["align", "sieve"] })).toEqual({ maxAct: 2, rooms: ["align", "sieve"] });
    expect(effectiveAccess({ maxAct: 3, rooms: [] }, noClass).maxAct).toBe(3);
  });

  it("says why each room beyond Act I is open, or that it is locked", () => {
    const states = roomStates({ maxAct: 2, rooms: ["sieve", "align"] }, { maxAct: 1, rooms: ["align"] });
    expect(states.map((s) => s.room)).toEqual([...GRANTABLE_ROOMS]);
    expect(states.find((s) => s.room === "qc")?.state).toBe("act");
    expect(states.find((s) => s.room === "align")?.state).toBe("class");
    expect(states.find((s) => s.room === "sieve")?.state).toBe("student");
    expect(states.find((s) => s.room === "oracle")).toEqual({ room: "oracle", act: 4, state: "locked" });
    expect(GRANTABLE_ROOMS).not.toContain("briefing");
  });

  it("finds the next checkpoint and whether it waits for a grant", () => {
    expect(nextCheckpoint(progress())?.id).toBe(CHECKPOINTS[0]!.id);
    expect(nextCheckpoint(progress({ checkpoints: ids(CHECKPOINTS.length) }))).toBeNull();
    const endOfAct1 = student({ progress: progress({ checkpoints: CHECKPOINTS.filter((c) => c.act === 1).map((c) => c.id) }) });
    expect(waitsForGrant(endOfAct1, noClass)).toBe(true);
    expect(waitsForGrant({ ...endOfAct1, rooms: ["launch"] }, noClass)).toBe(false);
    expect(waitsForGrant(endOfAct1, { maxAct: 2, rooms: [] })).toBe(false);
    expect(waitsForGrant(student({ progress: null }), noClass)).toBe(false);
  });

  it("counts where the class is, in route order", () => {
    const students = [
      student({ id: "a", progress: null }),
      student({ id: "b", progress: progress({ checkpoints: ids(CHECKPOINTS.length) }) }),
      student({ id: "c", progress: progress({ checkpoints: ids(2) }) }),
      student({ id: "d", progress: progress({ checkpoints: ids(2) }) }),
    ];
    expect(classPositions(students)).toEqual([{ id: "none", count: 1 }, { id: CHECKPOINTS[2]!.id, count: 2 }, { id: "done", count: 1 }]);
  });
});

describe("questions and answers", () => {
  it("gives every question a unique key the server accepts", () => {
    const keys = QUESTIONS.map((q) => q.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const q of QUESTIONS.filter((x) => x.kind === "mcq")) {
      expect(q.key).toMatch(/^[a-z0-9_]{1,60}#\d{1,3}$/);
      expect(q.options.length).toBeLessThanOrEqual(SAVE_LIMITS.option + 1);
      expect(q.options.some((o) => o.correct)).toBe(true);
    }
    expect(QUESTIONS.filter((q) => q.kind === "mcq").length).toBeLessThanOrEqual(SAVE_LIMITS.questions);
    const step = mcq.sequence.steps.filter((s) => s.type === "mcq")[Number(mcq.key.split("#")[1])]!;
    expect(questionKey(mcq.sequence, step)).toBe(mcq.key);
    const other = mcq.sequence.steps.find((s) => s.type !== "mcq");
    if (other) expect(questionKey(mcq.sequence, other)).toBeNull();
  });

  it("reads a student's answers: right first time, right after tries, not yet, decisions", () => {
    const choice = decision.options[0]!.value!;
    const answered = studentAnswers(progress({ answers: { [mcq.key]: [wrong[0]!, right, 99] }, choices: { [decision.key]: choice } }));
    const m = answered.find((a) => a.question.key === mcq.key)!;
    expect(m.picks).toEqual([wrong[0], right]);
    expect(m).toMatchObject({ rightFirst: false, solved: true });
    expect(answered.find((a) => a.question.key === decision.key)).toMatchObject({ picks: [0], rightFirst: null, solved: null });
    expect(studentAnswers(progress({ answers: { [mcq.key]: [right] } }))[0]).toMatchObject({ rightFirst: true, solved: true });
    expect(studentAnswers(progress({ answers: { [mcq.key]: [wrong[0]!] } }))[0]).toMatchObject({ rightFirst: false, solved: false });
    expect(studentAnswers(progress())).toEqual([]);
  });

  it("keeps choices that are not decisions apart, as they are", () => {
    const others = otherChoices(progress({ choices: { [decision.key]: decision.options[0]!.value!, design: "~ kit + condition" } }));
    expect(others).toEqual([{ key: "design", value: "~ kit + condition" }]);
  });

  it("summarises first picks without names", () => {
    const students = [
      student({ id: "a", progress: progress({ answers: { [mcq.key]: [right] } }) }),
      student({ id: "b", progress: progress({ answers: { [mcq.key]: [wrong[0]!, right] } }) }),
      student({ id: "c", progress: progress({ answers: { [mcq.key]: [wrong[0]!] }, choices: { [decision.key]: decision.options[1]!.value! } }) }),
      student({ id: "d", progress: null }),
    ];
    const summary = answerSummary(students);
    const m = summary.find((s) => s.question.key === mcq.key)!;
    expect(m.answered).toBe(3);
    expect(m.rightFirst).toBe(1);
    expect(m.counts[right]).toBe(1);
    expect(m.counts[wrong[0]!]).toBe(2);
    expect(summary.find((s) => s.question.key === decision.key)).toMatchObject({ answered: 1, rightFirst: null });
    expect(summary).toHaveLength(2);
    expect(JSON.stringify(summary)).not.toContain("example.test");
  });
});

describe("terminal commands and save time", () => {
  it("groups commands by console, in the order first used", () => {
    const [first, second] = [...CONSOLES.keys()];
    const groups = commandsByConsole([{ s: second!, c: "ls" }, { s: first!, c: "pwd" }, { s: second!, c: "cd x" }]);
    expect(groups.map((g) => [g.console, g.commands])).toEqual([[second, ["ls", "cd x"]], [first, ["pwd"]]]);
    expect(groups[0]!.title).toBe(t(CONSOLES.get(second!)!.title));
    expect(commandsByConsole([{ s: "zzz", c: "ls" }])[0]!.title).toBe("zzz");
  });

  it("says how long ago a student saved", () => {
    expect(savedAgo(null, 1000)).toEqual({ key: "instructor_saved_never", n: 0 });
    expect(savedAgo(1000, 1030)).toEqual({ key: "instructor_saved_now", n: 0 });
    expect(savedAgo(1000, 1000 + 125)).toEqual({ key: "instructor_saved_minutes", n: 2 });
    expect(savedAgo(0, 7200)).toEqual({ key: "instructor_saved_hours", n: 2 });
    expect(savedAgo(0, 3 * 86400)).toEqual({ key: "instructor_saved_days", n: 3 });
    expect(savedAgo(2000, 1000).key).toBe("instructor_saved_now");
  });
});

describe("what the game saves for the panel (capped)", () => {
  it("logs commands per console, keeping the last ones, each cut short", () => {
    const log: CommandLogEntry[] = [];
    for (let i = 0; i < SAVE_LIMITS.log + 5; i++) logCommand(log, "qc", `c${i}`);
    logCommand(log, "qc", "x".repeat(SAVE_LIMITS.command + 50));
    expect(log).toHaveLength(SAVE_LIMITS.log);
    expect(log[0]!.c).toBe("c6");
    expect(log.at(-1)!.c).toHaveLength(SAVE_LIMITS.command);
    const restored = restoreCommandLog([...log, { s: "Bad", c: "x" }, null, { s: "qc", c: "y".repeat(400) }]);
    expect(restored).toHaveLength(SAVE_LIMITS.log);
    expect(restored.at(-1)).toEqual({ s: "qc", c: "y".repeat(SAVE_LIMITS.command) });
    expect(restoreCommandLog(undefined)).toEqual([]);
  });

  it("uses console ids the server accepts in the command log (otherwise every save would be refused)", () => {
    for (const id of CONSOLE_IDS) expect(id).toMatch(/^[a-z]{1,16}$/);
    expect(restoreCommandLog(CONSOLE_IDS.map((s) => ({ s, c: "ls" })))).toHaveLength(CONSOLE_IDS.length);
  });

  it("records picks in order, once each, within the caps", () => {
    let g = createGame({ seed: 1, humanId: "me", humanName: "Trainee" });
    const answer = (key: string, option: number) => (g = reduce(g, { type: "answer", playerId: "me", key, option }));
    answer("seq#0", 2);
    answer("seq#0", 0);
    const before = g;
    expect(answer("seq#0", 2)).toBe(before);
    expect(answer("seq#0", -1)).toBe(before);
    expect(answer("seq#0", 1.5)).toBe(before);
    expect(answer("seq#0", SAVE_LIMITS.option + 1)).toBe(before);
    expect(g.players.me!.answers).toEqual({ "seq#0": [2, 0] });
    for (let i = 1; i < SAVE_LIMITS.picks + 3; i++) answer("seq#1", i);
    expect(g.players.me!.answers!["seq#1"]).toHaveLength(SAVE_LIMITS.picks);
    for (let i = 2; i < SAVE_LIMITS.questions + 5; i++) answer(`seq#${i}`, 0);
    expect(Object.keys(g.players.me!.answers!)).toHaveLength(SAVE_LIMITS.questions);
    expect(createGame({ seed: 1, humanId: "me", humanName: "T" }).players.me!.answers).toBeUndefined();
  });
});

describe("panel text is content", () => {
  it("has every text key the panel uses in ui.yaml", () => {
    const files = ["../src/ui/InstructorPanel.tsx", "../src/instructor.ts"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8"));
    const keys = new Set(files.flatMap((src) => [...src.matchAll(/"((?:instructor|account)_[a-z_]+)"/g)].map((m) => m[1]!)));
    expect(keys.size).toBeGreaterThan(40);
    for (const key of keys) expect(CONTENT.ui[key], key).toBeDefined();
  });
});
