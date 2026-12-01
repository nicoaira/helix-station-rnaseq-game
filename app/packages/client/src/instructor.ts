/**
 * The instructor panel's logic (ADR-0025): what the accounts server returns,
 * and the summaries the panel shows. Pure functions of the content and the
 * server's answers, so they are tested without a browser.
 */
import { CHECKPOINTS, GRANTABLE_ROOMS, checkpointAllowed, restoreCommandLog, t, type Access, type Checkpoint, type CommandLogEntry, type Sequence, type Step } from "@ttt/shared";
import { CONSOLES, CONTENT, ROOMS } from "./content";

export interface Progress {
  room: string | null;
  checkpoints: string[];
  choices: Record<string, unknown>;
  answers: Record<string, number[]>;
}

export interface StudentSummary {
  id: string;
  email: string;
  maxAct: number;
  /** Rooms unlocked for this student only. */
  rooms: string[];
  /** When the server last accepted a save (Unix seconds); null before the first save or before ADR-0025. */
  savedAt: number | null;
  progress: Progress | null;
  /** Questions to K-mer in the last hour (ADR-0027). */
  asked: number;
}

export interface StudentProfile extends StudentSummary {
  terminal: { log: CommandLogEntry[]; history: string[] };
}

/** K-mer's limits and the class's questions in the last 24 hours (ADR-0027). */
export interface HelperInfo {
  perHour: number;
  perDay: number;
  day: number;
  max: { perHour: number; perDay: number };
}

export interface Roster {
  /** Grants for the whole class. */
  access: Access;
  students: StudentSummary[];
  /** Null when the server has no K-mer tables yet. */
  helper: HelperInfo | null;
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const act = (v: unknown, fallback = 1) => (typeof v === "number" && [1, 2, 3, 4].includes(v) ? v : fallback);
const count = (v: unknown): number | undefined => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : undefined);

function parseAccess(v: unknown): Access {
  return record(v) ? { maxAct: act(v.maxAct), rooms: strings(v.rooms) } : { maxAct: 1, rooms: [] };
}

function parseProgress(v: unknown): Progress | null {
  if (!record(v)) return null;
  const answers: Record<string, number[]> = {};
  if (record(v.answers)) {
    for (const [key, picks] of Object.entries(v.answers)) {
      if (Array.isArray(picks)) answers[key] = picks.filter((n): n is number => Number.isInteger(n));
    }
  }
  return { room: typeof v.room === "string" ? v.room : null, checkpoints: strings(v.checkpoints), choices: record(v.choices) ? v.choices : {}, answers };
}

function parseStudent(v: unknown): StudentSummary | null {
  if (!record(v) || typeof v.id !== "string" || typeof v.email !== "string") return null;
  return {
    id: v.id, email: v.email, maxAct: act(v.maxAct), rooms: strings(v.rooms),
    savedAt: typeof v.savedAt === "number" ? v.savedAt : null, progress: parseProgress(v.progress), asked: count(v.asked) ?? 0,
  };
}

function parseHelper(v: unknown): HelperInfo | null {
  if (!record(v) || !record(v.max)) return null;
  const [perHour, perDay, day, maxHour, maxDay] = [v.perHour, v.perDay, v.day, v.max.perHour, v.max.perDay].map(count);
  if (perHour === undefined || perDay === undefined || day === undefined || maxHour === undefined || maxDay === undefined) return null;
  return { perHour, perDay, day, max: { perHour: maxHour, perDay: maxDay } };
}

/** The `students` answer of the accounts server, checked at the boundary. */
export function parseRoster(v: unknown): Roster {
  const students = record(v) && Array.isArray(v.students) ? v.students.map(parseStudent).filter((s): s is StudentSummary => s !== null) : [];
  return { access: parseAccess(record(v) ? v.access : undefined), students, helper: parseHelper(record(v) ? v.helper : undefined) };
}

/** A limit typed in the panel: a whole number from 1 to `max`, else undefined. */
export function limitInput(text: string, max: number): number | undefined {
  if (!/^\d{1,6}$/.test(text.trim())) return undefined;
  const n = Number(text.trim());
  return n >= 1 && n <= max ? n : undefined;
}

/** The `profile` answer of the accounts server, checked at the boundary. */
export function parseProfile(v: unknown): { access: Access; student: StudentProfile } | null {
  if (!record(v)) return null;
  const student = parseStudent(v.student);
  if (!student || !record(v.student)) return null;
  const terminal = record(v.student.terminal) ? v.student.terminal : {};
  return { access: parseAccess(v.access), student: { ...student, terminal: { log: restoreCommandLog(terminal.log), history: strings(terminal.history) } } };
}

/** A student's grants plus the class's. */
export function effectiveAccess(student: Pick<StudentSummary, "maxAct" | "rooms">, cls: Access): Access {
  return { maxAct: Math.max(student.maxAct, cls.maxAct), rooms: GRANTABLE_ROOMS.filter((r) => student.rooms.includes(r) || cls.rooms.includes(r)) };
}

export const roomName = (id: string | null): string => (id ? (ROOMS.get(id) ? t(ROOMS.get(id)!.name) : id) : "");

/** The first act whose checkpoints are earned in the room. */
export const roomAct = (room: string): number => CHECKPOINTS.find((c) => c.room === room)?.act ?? 1;

export type RoomState = "act" | "class" | "student" | "locked";

/** Each room that can be unlocked, and why it is open for this student (or that it is still locked). */
export function roomStates(student: Pick<StudentSummary, "maxAct" | "rooms">, cls: Access): { room: string; act: number; state: RoomState }[] {
  const maxAct = Math.max(student.maxAct, cls.maxAct);
  return GRANTABLE_ROOMS.map((room) => {
    const act = roomAct(room);
    const state: RoomState = act <= maxAct ? "act" : cls.rooms.includes(room) ? "class" : student.rooms.includes(room) ? "student" : "locked";
    return { room, act, state };
  });
}

/** The next checkpoint a student is working towards; null when every checkpoint is done. */
export function nextCheckpoint(progress: Progress): Checkpoint | null {
  return CHECKPOINTS.find((c) => !progress.checkpoints.includes(c.id)) ?? null;
}

/** Whether a student can earn their next checkpoint now, or waits for a grant. */
export function waitsForGrant(student: StudentSummary, cls: Access): boolean {
  const next = student.progress ? nextCheckpoint(student.progress) : null;
  return !!next && !checkpointAllowed(next, effectiveAccess(student, cls));
}

/** How many students work towards each checkpoint ("none": no save yet; "done": finished), in route order, empty rows left out. */
export function classPositions(students: readonly StudentSummary[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const s of students) {
    const id = s.progress ? nextCheckpoint(s.progress)?.id ?? "done" : "none";
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return ["none", ...CHECKPOINTS.map((c) => c.id), "done"].filter((id) => counts.has(id)).map((id) => ({ id, count: counts.get(id)! }));
}

export interface Question {
  key: string;
  kind: "mcq" | "decision";
  sequence: Sequence;
  prompt: string;
  /** `correct` is null for decisions, which have no right answer. */
  options: { text: string; correct: boolean | null; value?: string | number }[];
}

/** Key of a multiple-choice question in saves: its sequence and its place among the sequence's questions (ADR-0025). */
export function questionKey(seq: Sequence, step: Step): string | null {
  const n = seq.steps.filter((s) => s.type === "mcq").indexOf(step as Extract<Step, { type: "mcq" }>);
  return n < 0 ? null : `${seq.id}#${n}`;
}

/** Every multiple-choice question and decision, in content order. */
export const QUESTIONS: readonly Question[] = CONTENT.sequences.flatMap((seq) => seq.steps.flatMap((step): Question[] => {
  if (step.type === "mcq") {
    return [{ key: questionKey(seq, step)!, kind: "mcq", sequence: seq, prompt: t(step.prompt), options: step.options.map((o) => ({ text: t(o.text), correct: o.correct })) }];
  }
  if (step.type === "decision") {
    return [{ key: step.key, kind: "decision", sequence: seq, prompt: t(step.prompt), options: step.options.map((o) => ({ text: t(o.text), correct: null, value: o.value })) }];
  }
  return [];
}));

/** The options a student picked for a question: for a decision, the one chosen. */
function picksOf(question: Question, progress: Progress): number[] {
  if (question.kind === "mcq") return (progress.answers[question.key] ?? []).filter((n) => n >= 0 && n < question.options.length);
  const value = progress.choices[question.key];
  const i = question.options.findIndex((o) => o.value === value);
  return i < 0 ? [] : [i];
}

export interface StudentAnswer {
  question: Question;
  picks: number[];
  /** null for decisions */
  rightFirst: boolean | null;
  solved: boolean | null;
}

/** One student's answers, in content order. */
export function studentAnswers(progress: Progress): StudentAnswer[] {
  return QUESTIONS.flatMap((question) => {
    const picks = picksOf(question, progress);
    if (!picks.length) return [];
    const right = (i: number) => question.options[i]?.correct === true;
    return [{
      question, picks,
      rightFirst: question.kind === "mcq" ? right(picks[0]!) : null,
      solved: question.kind === "mcq" ? picks.some(right) : null,
    }];
  });
}

/** Choices saved by other parts of the game (for example the DESeq2 design typed at the Oracle), shown as they are. */
export function otherChoices(progress: Progress): { key: string; value: string }[] {
  const decisions = new Set(QUESTIONS.filter((q) => q.kind === "decision").map((q) => q.key));
  return Object.entries(progress.choices).filter(([key]) => !decisions.has(key)).map(([key, value]) => ({ key, value: String(value) }));
}

export interface AnswerSummary {
  question: Question;
  answered: number;
  /** null for decisions */
  rightFirst: number | null;
  /** first picks per option (decisions: choices per option) */
  counts: number[];
}

/** For each question at least one student answered: how many picked each option first (no names: it can be projected). */
export function answerSummary(students: readonly StudentSummary[]): AnswerSummary[] {
  return QUESTIONS.flatMap((question) => {
    const counts = question.options.map(() => 0);
    let answered = 0;
    let rightFirst = 0;
    for (const s of students) {
      const first = s.progress ? picksOf(question, s.progress)[0] : undefined;
      if (first === undefined) continue;
      answered += 1;
      counts[first]! += 1;
      if (question.options[first]?.correct) rightFirst += 1;
    }
    return answered ? [{ question, answered, rightFirst: question.kind === "mcq" ? rightFirst : null, counts }] : [];
  });
}

/** The commands typed at each console, consoles in the order first used. */
export function commandsByConsole(log: readonly CommandLogEntry[]): { console: string; title: string; commands: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const { s, c } of log) groups.set(s, [...(groups.get(s) ?? []), c]);
  return [...groups].map(([id, commands]) => ({ console: id, title: CONSOLES.get(id) ? t(CONSOLES.get(id)!.title) : id, commands }));
}

/** The ui.yaml text (and its number) that says how long ago a student last saved. */
export function savedAgo(savedAt: number | null, now: number): { key: string; n: number } {
  if (savedAt === null) return { key: "instructor_saved_never", n: 0 };
  const s = Math.max(0, now - savedAt);
  if (s < 60) return { key: "instructor_saved_now", n: 0 };
  if (s < 3600) return { key: "instructor_saved_minutes", n: Math.floor(s / 60) };
  if (s < 86400) return { key: "instructor_saved_hours", n: Math.floor(s / 3600) };
  return { key: "instructor_saved_days", n: Math.floor(s / 86400) };
}
