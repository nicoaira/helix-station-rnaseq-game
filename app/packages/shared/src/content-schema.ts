/**
 * Content-as-data schemas (skill `game-content-authoring`). Player-facing text
 * is a plain English string. The game is English only (instructor's decision,
 * 2026-11-12); the {en, es?, ca?} form is still accepted but not used.
 */
import { z } from "zod";

export const Text = z.union([z.string(), z.object({ en: z.string(), es: z.string().optional(), ca: z.string().optional() })]);

/** Magic Microscope scenes (client: ui/steps/microscope/). */
export const SCENE_IDS = [
  "bypass", "overview", "polya", "cdna", "ligation", "pcr", "sbs", "fastq", "readthrough", "align", "length", "depth", "fdr", "volcano",
  // index and aligner guides (round 3: manual-first pipeline)
  "why_index", "star_sa", "star_lookup", "star_mmp", "star_sjdb", "star_translate", "salmon_words", "salmon_build", "salmon_lookup", "salmon_score", "salmon_strand", "salmon_em", "salmon_isoforms",
  // the question (cells → RNA → samples) and demultiplexing (round 4)
  "samples", "demux",
  // BRAF, BRAF V600E and the drug (the first scene of the game) and how to read a FastQC report (instructor's notes, 2026-11-23)
  "braf", "qc_report",
  // fold change and log2 with Genes A, B and C, before the Volcano's cut-offs (instructor's notes, 2026-12-01)
  "foldchange",
] as const;
export const SceneId = z.enum(SCENE_IDS);
export type SceneId = z.infer<typeof SceneId>;

export type Text = z.infer<typeof Text>;
export type Lang = "en" | "es" | "ca";

export function t(text: Text | undefined, lang: Lang = "en"): string {
  if (text === undefined) return "";
  if (typeof text === "string") return text;
  return text[lang] ?? text.en;
}

const Ids = z.array(z.string()).default([]);

/**
 * Workstation consoles. Hand-run consoles: fastqc … salmon (one
 * real tool each), deseq/volcano/enrich (an R script each). `auto` launches
 * nf-core/rnaseq and `autode` nf-core/differentialabundance.
 */
export const CONSOLE_IDS = ["launch", "fastqc", "trimgalore", "star", "salmon", "auto", "filter", "deseq", "volcano", "enrich", "autode", "launchkey"] as const;
export const ConsoleId = z.enum(CONSOLE_IDS);
export type ConsoleId = z.infer<typeof ConsoleId>;

/** A command-line option tied to the idea being explained ("this is where you set it"). */
export const ParamLink = z.object({ flag: z.string(), note: Text });
export type ParamLink = z.infer<typeof ParamLink>;

export const Option = z.object({
  text: Text,
  correct: z.boolean().default(false),
  feedback: Text,
  misconception: z.string().optional(),
});
export type Option = z.infer<typeof Option>;

// One route for everyone (ADR-0018): every step of a sequence is played; there is no Simple / Advanced view.
export const Step = z.discriminatedUnion("type", [
  z.object({ type: z.literal("info"), speaker: z.string().optional(), title: Text.optional(), body: Text }),
  z.object({ type: z.literal("mcq"), speaker: z.string().optional(), prompt: Text, options: z.array(Option).min(2), facts: Ids }),
  z.object({
    type: z.literal("decision"),
    speaker: z.string().optional(),
    key: z.string(),
    prompt: Text,
    options: z.array(z.object({ value: z.union([z.string(), z.number()]), text: Text, feedback: Text })).min(2),
  }),
  z.object({ type: z.literal("microscope"), scene: SceneId }),
  // labels: short UI texts of the step (content as data), keyed by the component's own label ids
  // (ADR-0020: the practice MultiQC report, "multiqc_practice", is gone; the full run's report is the `multiqc` chart.)
  z.object({ type: z.literal("report"), report: z.enum(["fastqc_raw"]), labels: z.record(z.string(), Text).optional() }),
  z.object({ type: z.literal("terminal"), console: ConsoleId }),
  z.object({ type: z.literal("guide"), guide: z.string() }),
  // `counts`: a few real rows of the class's count table, sensitive and resistant columns grouped (the Sieve)
  z.object({ type: z.literal("chart"), chart: z.enum(["pca", "pca8", "volcano", "multiqc", "enrichment", "counts"]), labels: z.record(z.string(), Text).optional() }),
  z.object({ type: z.literal("controls") }),
  // The sequencer's workstation: pick the libraries that carry your samples’ indexes and copy their reads to the data drive.
  z.object({ type: z.literal("download"), labels: z.record(z.string(), Text) }),
]);
export type Step = z.infer<typeof Step>;

/** Steps done at a computer: the station's computer opens them directly (see Station.part). */
export const WORK_STEP_TYPES: readonly Step["type"][] = ["terminal", "download"];
export const isWorkStep = (st: Step): boolean => WORK_STEP_TYPES.includes(st.type);

export const Room = z.object({
  id: z.string(),
  name: Text,
  deck: z.enum(["bench", "flow", "command", "observatory"]),
  blurb: Text,
  /** What the trainee leaves this place with (a file, a table, a decision): shown on the station map of the Lab Notebook. */
  makes: Text.optional(),
});
export type Room = z.infer<typeof Room>;

export const Station = z.object({
  id: z.string(),
  room: z.string(),
  name: Text,
  kind: z.enum(["npc", "bench", "console", "machine", "screen", "board"]),
  sequence: z.string(),
  color: z.string().optional(),
  /**
   * Sequences with work at a computer are shared by two stations (instructor's
   * decision, 2026-11-23): a character explains (`talk`: the steps before the
   * work, and afterwards the questions about it) and the computer opens the
   * work itself (`work`), with no dialogue. Unset: the station plays the whole
   * sequence.
   */
  part: z.enum(["talk", "work"]).optional(),
});
export type Station = z.infer<typeof Station>;

export const Sequence = z.object({
  id: z.string(),
  title: Text,
  completes: z.string().optional(),
  requires: z.string().optional(),
  /** A sequence (by id) to finish first: until then this one does not open (the tubes wait for Dr. Vega's talk). */
  after: z.string().optional(),
  /** Keep the questions and feedback after the work at the same computer. */
  debriefAtComputer: z.boolean().optional(),
  lo: Ids,
  facts: Ids,
  review: z.enum(["draft", "science-reviewed", "pedagogy-reviewed", "classroom-tested"]).default("draft"),
  steps: z.array(Step).min(1),
});
export type Sequence = z.infer<typeof Sequence>;

export const Quiz = z.object({
  id: z.string(),
  prompt: Text,
  options: z.array(Option).min(2),
  explain: Text,
  lo: Ids,
});
export type Quiz = z.infer<typeof Quiz>;

export const Speaker = z.object({ id: z.string(), name: z.string(), role: z.string(), color: z.string() });
export type Speaker = z.infer<typeof Speaker>;

export const MicroscopeScene = z.object({
  id: SceneId,
  title: Text,
  facts: Ids,
  /** Learning outcomes the scene serves (docs/pedagogy/course-map.md). */
  lo: Ids,
  steps: z
    .array(
      z.object({
        /** Two to four words naming the step ("Pull the beads"): shown before the caption and on the step dots. */
        title: Text.optional(),
        caption: Text,
        /** Extra explanation shown to everyone, under the caption (one route, ADR-0018). */
        note: Text.optional(),
        /** Options of the real tool that control what this step shows. */
        params: z.array(ParamLink).default([]),
      }),
    )
    .min(2),
  simplifies: Text,
  /** Short labels drawn inside the scene (translatable), keyed by the scene's own label ids. */
  labels: z.record(z.string(), Text).optional(),
  /**
   * Class slides (Lab Notebook, ADR-0030): the steps (1-based) whose end picture becomes a slide, in order, ending with
   * the last step. Each picture carries the captions of the steps since the previous one. Left out: see `sceneStills`.
   */
  handout: z.array(z.number().int().positive()).min(1).optional(),
});
export type MicroscopeScene = z.infer<typeof MicroscopeScene>;

/** One still of a scene on the class slides: the picture at the end of step `at` (1-based) and the steps it explains (0-based). */
export interface SceneStill {
  at: number;
  steps: number[];
}

/**
 * The stills of a scene for the class slides (ADR-0030): its `handout` steps, or by default one picture every three
 * steps (the last group may be shorter), so a 5-step scene gives 2 slides instead of 5.
 */
export function sceneStills(scene: Pick<MicroscopeScene, "steps" | "handout">): SceneStill[] {
  const n = scene.steps.length;
  const ats = scene.handout ?? Array.from({ length: Math.ceil(n / 3) }, (_, k) => Math.min(n, (k + 1) * 3));
  return ats.map((at, k) => {
    const from = k === 0 ? 0 : ats[k - 1]!;
    return { at, steps: Array.from({ length: at - from }, (_, j) => from + j) };
  });
}

/** One command the player must get right at a tool console, with its plain-language requirements. */
export const ToolStepText = z.object({
  /** Matches a step id in shared/terminal/tools.ts (e.g. "star.index"). */
  id: z.string(),
  goal: Text,
  /**
   * A command given whole, to type as it is (instructor's notes part 4, 2026-12-01: the STAR index build). Shown in its
   * own box, in monospace, while the step is current; the requirements then say what each part of it does.
   */
  command: z.string().optional(),
  /** Requirement id (checked in code) -> what the run must achieve, in plain language. */
  requirements: z.array(z.object({ id: z.string(), text: Text })).min(1),
  /** Shown (◆) when the step succeeds. Left out where the tool's own output is the last thing on screen (FastQC). */
  done: Text.optional(),
  /** Hint ladder for this command: where to look, then its shape with blanks, then the full command. */
  hints: z.array(Text).default([]),
  /** Extra step offered beside the route, "for after class" (must match `optional` of the step in code): never needed to finish the station. */
  optional: z.boolean().default(false),
  /**
   * ADR-0020: per-sample steps (KEEPER_STEPS) only. Once the trainee's command works on tube 1, this keeper (a
   * speakers.yaml id) says this line and repeats the command on the other tubes (played back from real recordings).
   */
  keeper: z.object({ speaker: z.string(), line: Text }).optional(),
});
export type ToolStepText = z.infer<typeof ToolStepText>;

export const TerminalConsole = z.object({
  id: ConsoleId,
  title: Text,
  /**
   * Things to do at the console besides its steps. A plain text is a
   * suggestion. With `match` (a regular expression) it is a task the station
   * ticks off when a command that matches it runs without error (looking into
   * a file, counting lines); the station is complete only when all are ticked.
   * `answer`: for a task whose text gives no command (the FASTQ inspection computer: manuals instead, instructor
   * 2026-11-27), the command the instructor's cheatsheet shows. It is never shown to students.
   * `after` (a step id of this console): the task is part of the route, listed right after that step instead of
   * under "Also do" (instructor's notes part 4: look at the annotation before aligning). `goal` is then its line in
   * the list and `text` what it needs, shown while it is the current item; `guide` (guides.yaml id) is offered there
   * as a button, the explanation that goes with what the trainee reads.
   */
  tasks: z
    .array(
      z.union([
        Text,
        z.object({
          text: Text,
          match: z.string(),
          answer: z.string().optional(),
          after: z.string().optional(),
          goal: Text.optional(),
          guide: z.string().optional(),
        }),
      ]),
    )
    .default([]),
  hints: z.array(Text).default([]),
  /** Tool consoles: the commands to run, in order. */
  steps: z.array(ToolStepText).default([]),
  /** Manual pages offered beside the terminal (manuals.yaml ids). */
  manuals: Ids,
  /** Illustrated guide offered beside the terminal (guides.yaml id). */
  guide: z.string().optional(),
  /** Files the player edits on their own computer at this console. */
  files: Ids,
  /** Real web pages the task needs (open in a new browser tab), e.g. the GENCODE download page. */
  links: z.array(z.object({ label: Text, url: z.string().url() })).default([]),
  /** Guides for those who want more detail, offered as "after class" (guides.yaml ids). */
  deeper: Ids,
});
export type TerminalConsole = z.infer<typeof TerminalConsole>;

const ManualOption = z.object({ flag: z.string(), arg: z.string().optional(), what: Text });

/** Brief reference manual of one real tool: only how to run it and its essential options. */
export const Manual = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  /** Official documentation (opens in a new browser tab). */
  docs_url: z.string().url(),
  docs_label: z.string(),
  summary: Text,
  synopsis: z.array(z.string()).min(1),
  options: z.array(ManualOption).min(1),
  examples: z.array(z.string()).default([]),
  notes: z.array(Text).default([]),
  /**
   * Shown only in the manual's Advanced view, after the fields above (the Basic view, the default, shows only
   * those: what the required task needs). For the options of the optional tasks ("Going deeper").
   */
  advanced: z
    .object({
      summary: Text.optional(),
      synopsis: z.array(z.string()).default([]),
      options: z.array(ManualOption).default([]),
      examples: z.array(z.string()).default([]),
      notes: z.array(Text).default([]),
    })
    .optional(),
  facts: Ids,
});
export type Manual = z.infer<typeof Manual>;

/** One page of an illustrated guide: a classroom-style slide or a Microscope scene. */
export const GuidePage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("slide"),
    title: Text,
    bullets: z.array(Text).default([]),
    /** Command or file excerpt shown in monospace. */
    code: z.string().optional(),
    table: z.object({ head: z.array(z.string()), rows: z.array(z.array(z.string())) }).optional(),
    /**
     * A small route diagram: lanes side by side (each a column of boxes, top to bottom) that end in one shared box.
     * `code` is the real option that picks the lane (monospace); `note` is a short line under the lane; `ours` marks
     * the lane this course takes.
     */
    flow: z
      .object({
        lanes: z.array(z.object({ label: Text, code: z.string().optional(), steps: z.array(Text).min(1), note: Text.optional(), ours: z.boolean().default(false) })).min(2),
        join: Text,
        out: z.string().optional(),
      })
      .optional(),
    params: z.array(ParamLink).default([]),
  }),
  z.object({ type: z.literal("scene"), scene: SceneId }),
]);
export type GuidePage = z.infer<typeof GuidePage>;

export const Guide = z.object({
  id: z.string(),
  title: Text,
  /** A "going deeper" guide: detail beyond the route (e.g. how an index is built), for after class. */
  deeper: z.boolean().default(false),
  lo: Ids,
  facts: Ids,
  pages: z.array(GuidePage).min(1),
});
export type Guide = z.infer<typeof Guide>;

export const ContentBundle = z.object({
  manuals: z.array(Manual),
  guides: z.array(Guide),
  terminal: z.array(TerminalConsole),
  microscope: z.array(MicroscopeScene),
  speakers: z.array(Speaker),
  rooms: z.array(Room),
  stations: z.array(Station),
  sequences: z.array(Sequence),
  quizzes: z.array(Quiz),
  /** Short texts of the interface (prompts, toasts, labels), keyed by the id the client asks for (ui.yaml). */
  ui: z.record(z.string(), Text),
});
export type ContentBundle = z.infer<typeof ContentBundle>;

/** Cross-reference checks the schema alone cannot express. */
export function crossCheck(c: ContentBundle, known: { checkpoints: readonly string[]; facts?: ReadonlySet<string> }): string[] {
  const problems: string[] = [];
  const rooms = new Set(c.rooms.map((r) => r.id));
  const seqs = new Set(c.sequences.map((s) => s.id));
  for (const st of c.stations) {
    if (!rooms.has(st.room)) problems.push(`station ${st.id}: unknown room ${st.room}`);
    if (!seqs.has(st.sequence)) problems.push(`station ${st.id}: unknown sequence ${st.sequence}`);
  }
  const speakers = new Set(c.speakers.map((x) => x.id));
  for (const s of c.sequences) {
    for (const st of s.steps) if ("speaker" in st && st.speaker && !speakers.has(st.speaker)) problems.push(`sequence ${s.id}: unknown speaker ${st.speaker}`);
    if (s.completes && !known.checkpoints.includes(s.completes)) problems.push(`sequence ${s.id}: unknown checkpoint ${s.completes}`);
    if (s.requires && !known.checkpoints.includes(s.requires)) problems.push(`sequence ${s.id}: unknown checkpoint ${s.requires}`);
    if (s.after && (!seqs.has(s.after) || s.after === s.id)) problems.push(`sequence ${s.id}: after must name another sequence (${s.after})`);
    if (known.facts) for (const f of s.facts) if (!known.facts.has(f)) problems.push(`sequence ${s.id}: unknown fact ${f}`);
  }
  const consoles = new Set(c.terminal.map((x) => x.id));
  const manuals = new Set(c.manuals.map((x) => x.id));
  const guides = new Set(c.guides.map((x) => x.id));
  const scenes = new Set(c.microscope.map((x) => x.id));
  for (const s of c.sequences)
    for (const st of s.steps) {
      if (st.type === "terminal" && !consoles.has(st.console)) problems.push(`sequence ${s.id}: console ${st.console} has no entry in terminal.yaml`);
      if (st.type === "guide" && !guides.has(st.guide)) problems.push(`sequence ${s.id}: unknown guide ${st.guide}`);
      if (st.type === "microscope" && !scenes.has(st.scene)) problems.push(`sequence ${s.id}: scene ${st.scene} has no entry in microscope*.yaml`);
    }
  // work at a computer: one work step per sequence, opened by a `work` station and explained by a `talk` station
  for (const sq of c.sequences) {
    const nWork = sq.steps.filter((st) => isWorkStep(st)).length;
    const mine = c.stations.filter((st) => st.sequence === sq.id);
    if (nWork > 1) problems.push(`sequence ${sq.id}: more than one step of work at a computer`);
    if (nWork === 1) {
      if (mine.filter((st) => st.part === "work").length !== 1) problems.push(`sequence ${sq.id}: needs exactly one station with part: work (the computer)`);
      if (mine.filter((st) => st.part === "talk").length !== 1) problems.push(`sequence ${sq.id}: needs exactly one station with part: talk (the character who explains)`);
      if (mine.some((st) => !st.part)) problems.push(`sequence ${sq.id}: every station of a sequence with work at a computer needs a part`);
    } else if (mine.some((st) => st.part)) problems.push(`sequence ${sq.id}: has no work at a computer, so its stations take no part`);
  }
  for (const t of c.terminal) {
    for (const m of t.manuals) if (!manuals.has(m)) problems.push(`console ${t.id}: unknown manual ${m}`);
    if (t.guide && !guides.has(t.guide)) problems.push(`console ${t.id}: unknown guide ${t.guide}`);
    for (const g of t.deeper) if (!guides.has(g)) problems.push(`console ${t.id}: unknown guide ${g}`);
    for (const st of t.steps) if (st.keeper && !speakers.has(st.keeper.speaker)) problems.push(`console ${t.id} step ${st.id}: unknown keeper ${st.keeper.speaker}`);
    const stepIds = new Set(t.steps.map((st) => st.id));
    for (const x of t.tasks) {
      if (typeof x !== "object" || !("match" in x)) continue;
      if (x.after !== undefined && !stepIds.has(x.after)) problems.push(`console ${t.id}: task "${x.match}" comes after an unknown step ${x.after}`);
      if (x.after !== undefined && x.goal === undefined) problems.push(`console ${t.id}: route task "${x.match}" needs a goal (its line in the list)`);
      if (x.after === undefined && (x.goal !== undefined || x.guide !== undefined)) problems.push(`console ${t.id}: task "${x.match}" has a goal or guide but no after (only route tasks show them)`);
      if (x.guide !== undefined && !guides.has(x.guide)) problems.push(`console ${t.id}: unknown guide ${x.guide}`);
    }
  }
  for (const g of c.guides) {
    for (const p of g.pages) if (p.type === "scene" && !scenes.has(p.scene)) problems.push(`guide ${g.id}: scene ${p.scene} has no entry in microscope*.yaml`);
    if (known.facts) for (const f of g.facts) if (!known.facts.has(f)) problems.push(`guide ${g.id}: unknown fact ${f}`);
  }
  if (known.facts) for (const m of c.manuals) for (const f of m.facts) if (!known.facts.has(f)) problems.push(`manual ${m.id}: unknown fact ${f}`);
  if (known.facts) for (const m of c.microscope) for (const f of m.facts) if (!known.facts.has(f)) problems.push(`microscope ${m.id}: unknown fact ${f}`);
  for (const m of c.microscope) {
    const h = m.handout;
    if (!h) continue;
    if (h.some((at, k) => at > m.steps.length || (k > 0 && at <= h[k - 1]!))) problems.push(`microscope ${m.id}: handout steps must increase and stay within 1..${m.steps.length}`);
    else if (h[h.length - 1] !== m.steps.length) problems.push(`microscope ${m.id}: handout must end with the last step (${m.steps.length}), or its captions are left out`);
  }
  return problems;
}
