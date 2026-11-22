/**
 * Content-as-data schemas (skill `game-content-authoring`). Player-facing text
 * is a plain English string. The game is English only (instructor's decision,
 * 2026-11-12); the {en, es?, ca?} form is still accepted but not used.
 */
import { z } from "zod";

export const Text = z.union([z.string(), z.object({ en: z.string(), es: z.string().optional(), ca: z.string().optional() })]);

/** Magic Microscope scenes (client: ui/steps/microscope/). */
export const SCENE_IDS = [
  "bypass", "overview", "polya", "cdna", "ligation", "pcr", "sbs", "fastq", "readthrough", "trimming", "align", "length", "depth", "fdr", "volcano",
  // index and aligner guides (round 3: manual-first pipeline)
  "why_index", "star_sa", "star_lookup", "star_mmp", "star_sjdb", "star_translate", "salmon_words", "salmon_strand", "salmon_em",
  // the question (cells → RNA → samples) and demultiplexing (round 4)
  "samples", "demux",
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
export const CONSOLE_IDS = ["launch", "fastqc", "trimgalore", "star", "salmon", "auto", "deseq", "volcano", "enrich", "autode", "launchkey"] as const;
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

/**
 * `advanced: true` marks a step of the detailed route: it is skipped in the
 * class route (three 90-minute sessions) and shown when the player switches to
 * "Detailed", for example at home after class.
 */
const adv = { advanced: z.boolean().default(false) };

export const Step = z.discriminatedUnion("type", [
  z.object({ type: z.literal("info"), speaker: z.string().optional(), title: Text.optional(), body: Text, ...adv }),
  z.object({ type: z.literal("mcq"), speaker: z.string().optional(), prompt: Text, options: z.array(Option).min(2), facts: Ids, ...adv }),
  z.object({
    type: z.literal("decision"),
    speaker: z.string().optional(),
    key: z.string(),
    prompt: Text,
    options: z.array(z.object({ value: z.union([z.string(), z.number()]), text: Text, feedback: Text })).min(2),
    ...adv,
  }),
  z.object({ type: z.literal("microscope"), scene: SceneId, ...adv }),
  // labels: short UI texts of the step (content as data), keyed by the component's own label ids
  z.object({ type: z.literal("report"), report: z.enum(["fastqc_raw"]), labels: z.record(z.string(), Text).optional() }),
  z.object({ type: z.literal("allocation") }),
  z.object({ type: z.literal("terminal"), console: ConsoleId }),
  z.object({ type: z.literal("guide"), guide: z.string(), ...adv }),
  // Hands-on bench work: pick the right item for each action; the Microscope scene beside it reacts.
  z.object({
    type: z.literal("bench"),
    scene: SceneId,
    title: Text,
    /** Items laid out on the bench (bench.yaml ids): the ones needed plus others from the kit. */
    items: z.array(z.string()).min(2),
    actions: z
      .array(
        z.object({
          /** What must happen next, in plain language (the player chooses the item). */
          say: Text,
          /** The item that does it. */
          use: z.string(),
          /** Shown once the right item was used. */
          done: Text,
          /** false: the action prepares the tube but the Microscope view does not move on yet. */
          advance: z.boolean().default(true),
          /** The action only works while a switch on the rack is on (e.g. the magnet); `text` says why, when it is off. */
          needs: z.object({ item: z.string(), text: Text }).optional(),
        }),
      )
      .min(1),
  }),
  z.object({ type: z.literal("chart"), chart: z.enum(["fastqc", "pca", "volcano", "multiqc", "enrichment"]), labels: z.record(z.string(), Text).optional(), ...adv }),
  z.object({ type: z.literal("council") }),
  z.object({ type: z.literal("controls") }),
  z.object({ type: z.literal("card"), card: z.string(), ...adv }),
]);
export type Step = z.infer<typeof Step>;

export const Room = z.object({
  id: z.string(),
  name: Text,
  deck: z.enum(["bench", "flow", "observatory"]),
  blurb: Text,
  /** What the trainee leaves this place with (a file, a table, a decision): shown on the station map of the Lab Notebook. */
  makes: Text.optional(),
});
export type Room = z.infer<typeof Room>;

export const Station = z.object({
  id: z.string(),
  room: z.string(),
  name: Text,
  kind: z.enum(["npc", "bench", "console", "machine", "screen", "board", "hologram"]),
  sequence: z.string(),
  color: z.string().optional(),
});
export type Station = z.infer<typeof Station>;

export const Sequence = z.object({
  id: z.string(),
  title: Text,
  completes: z.string().optional(),
  requires: z.string().optional(),
  lo: Ids,
  facts: Ids,
  review: z.enum(["draft", "science-reviewed", "pedagogy-reviewed", "classroom-tested"]).default("draft"),
  steps: z.array(Step).min(1),
});
export type Sequence = z.infer<typeof Sequence>;

export const Card = z.object({
  id: z.string(),
  title: Text,
  real_tool: z.string(),
  real_command: z.string().optional(),
  real_output: z.string().optional(),
  look_for: Text,
  body: Text,
  provenance: z.enum(["real", "simulated", "schematic"]),
  facts: Ids,
  lo: Ids,
});
export type Card = z.infer<typeof Card>;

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
        /** Extra explanation shown in the Advanced view. */
        detail: Text.optional(),
        /** Options of the real tool that control what this step shows. */
        params: z.array(ParamLink).default([]),
      }),
    )
    .min(2),
  simplifies: Text,
  /** Short labels drawn inside the scene (translatable), keyed by the scene's own label ids. */
  labels: z.record(z.string(), Text).optional(),
});
export type MicroscopeScene = z.infer<typeof MicroscopeScene>;

/** One command the player must get right at a tool console, with its plain-language requirements. */
export const ToolStepText = z.object({
  /** Matches a step id in shared/terminal/tools.ts (e.g. "star.index"). */
  id: z.string(),
  goal: Text,
  /** Requirement id (checked in code) -> what the run must achieve, in plain language. */
  requirements: z.array(z.object({ id: z.string(), text: Text })).min(1),
  /** Shown (◆) when the step succeeds. */
  done: Text,
  /** Hint ladder for this command: where to look, then its shape with blanks, then the full command. */
  hints: z.array(Text).default([]),
  /** Extra step for the detailed route (must match `optional` of the step in code): never needed to finish the station. */
  optional: z.boolean().default(false),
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
   */
  tasks: z.array(z.union([Text, z.object({ text: Text, match: z.string() })])).default([]),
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

/** Something on the lab bench: a reagent of the kit, a tool or a machine. */
export const BenchItem = z.object({
  id: z.string(),
  name: Text,
  /** "switch": not an item to drag, but an on/off control on the tube rack (the magnet). */
  kind: z.enum(["bottle", "tube", "beads", "tool", "machine", "switch"]),
  color: z.string(),
  /** What it is for, in one short sentence (shown when it is the wrong pick). */
  what: Text,
});
export type BenchItem = z.infer<typeof BenchItem>;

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
  options: z.array(z.object({ flag: z.string(), arg: z.string().optional(), what: Text, advanced: z.boolean().default(false) })).min(1),
  examples: z.array(z.string()).default([]),
  notes: z.array(Text).default([]),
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
    params: z.array(ParamLink).default([]),
    /** Shown only in the Advanced view. */
    advanced: z.boolean().default(false),
  }),
  z.object({ type: z.literal("scene"), scene: SceneId, advanced: z.boolean().default(false) }),
]);
export type GuidePage = z.infer<typeof GuidePage>;

export const Guide = z.object({
  id: z.string(),
  title: Text,
  /** A "going deeper" guide: detail beyond the class route (e.g. how an index is built). */
  deeper: z.boolean().default(false),
  lo: Ids,
  facts: Ids,
  pages: z.array(GuidePage).min(1),
});
export type Guide = z.infer<typeof Guide>;

export const ContentBundle = z.object({
  bench: z.array(BenchItem),
  manuals: z.array(Manual),
  guides: z.array(Guide),
  terminal: z.array(TerminalConsole),
  microscope: z.array(MicroscopeScene),
  speakers: z.array(Speaker),
  rooms: z.array(Room),
  stations: z.array(Station),
  sequences: z.array(Sequence),
  cards: z.array(Card),
  quizzes: z.array(Quiz),
});
export type ContentBundle = z.infer<typeof ContentBundle>;

/** Cross-reference checks the schema alone cannot express. */
export function crossCheck(c: ContentBundle, known: { checkpoints: readonly string[]; facts?: ReadonlySet<string> }): string[] {
  const problems: string[] = [];
  const rooms = new Set(c.rooms.map((r) => r.id));
  const seqs = new Set(c.sequences.map((s) => s.id));
  const cards = new Set(c.cards.map((x) => x.id));
  for (const st of c.stations) {
    if (!rooms.has(st.room)) problems.push(`station ${st.id}: unknown room ${st.room}`);
    if (!seqs.has(st.sequence)) problems.push(`station ${st.id}: unknown sequence ${st.sequence}`);
  }
  const speakers = new Set(c.speakers.map((x) => x.id));
  for (const s of c.sequences) {
    for (const st of s.steps) if ("speaker" in st && st.speaker && !speakers.has(st.speaker)) problems.push(`sequence ${s.id}: unknown speaker ${st.speaker}`);
    if (s.completes && !known.checkpoints.includes(s.completes)) problems.push(`sequence ${s.id}: unknown checkpoint ${s.completes}`);
    if (s.requires && !known.checkpoints.includes(s.requires)) problems.push(`sequence ${s.id}: unknown checkpoint ${s.requires}`);
    for (const st of s.steps) if (st.type === "card" && !cards.has(st.card)) problems.push(`sequence ${s.id}: unknown card ${st.card}`);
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
  const items = new Set(c.bench.map((x) => x.id));
  for (const s of c.sequences)
    for (const st of s.steps)
      if (st.type === "bench") {
        if (!scenes.has(st.scene)) problems.push(`sequence ${s.id}: bench scene ${st.scene} has no entry in microscope*.yaml`);
        for (const id of [...st.items, ...st.actions.map((a) => a.use)]) if (!items.has(id)) problems.push(`sequence ${s.id}: unknown bench item ${id}`);
        for (const a of st.actions) if (!st.items.includes(a.use)) problems.push(`sequence ${s.id}: bench action uses ${a.use}, which is not on the bench`);
        for (const a of st.actions) if (a.needs && c.bench.find((x) => x.id === a.needs!.item)?.kind !== "switch") problems.push(`sequence ${s.id}: bench action needs ${a.needs.item}, which is not a switch`);
        if (st.items.filter((id) => c.bench.find((x) => x.id === id)?.kind === "switch").length > 1) problems.push(`sequence ${s.id}: more than one switch on the bench`);
        const n = c.microscope.find((m) => m.id === st.scene)?.steps.length ?? 0;
        if (st.actions.filter((a) => a.advance).length > n) problems.push(`sequence ${s.id}: more advancing bench actions than steps in scene ${st.scene}`);
      }
  for (const t of c.terminal) {
    for (const m of t.manuals) if (!manuals.has(m)) problems.push(`console ${t.id}: unknown manual ${m}`);
    if (t.guide && !guides.has(t.guide)) problems.push(`console ${t.id}: unknown guide ${t.guide}`);
    for (const g of t.deeper) if (!guides.has(g)) problems.push(`console ${t.id}: unknown guide ${g}`);
  }
  for (const g of c.guides) {
    for (const p of g.pages) if (p.type === "scene" && !scenes.has(p.scene)) problems.push(`guide ${g.id}: scene ${p.scene} has no entry in microscope*.yaml`);
    if (known.facts) for (const f of g.facts) if (!known.facts.has(f)) problems.push(`guide ${g.id}: unknown fact ${f}`);
  }
  if (known.facts) for (const m of c.manuals) for (const f of m.facts) if (!known.facts.has(f)) problems.push(`manual ${m.id}: unknown fact ${f}`);
  if (known.facts) for (const m of c.microscope) for (const f of m.facts) if (!known.facts.has(f)) problems.push(`microscope ${m.id}: unknown fact ${f}`);
  if (known.facts) for (const card of c.cards) for (const f of card.facts) if (!known.facts.has(f)) problems.push(`card ${card.id}: unknown fact ${f}`);
  return problems;
}
