/**
 * Ordered progression. Completing a task grants its checkpoint; each
 * checkpoint opens the blast door with the same id. Nothing assigns checkpoints
 * to class sessions: the Director sets live when to pause for discussion (ADR-0017).
 */

/** Checkpoints whose stations sit on the Conduit (the pipeline's path through the Flow Deck), in order. */
export const CONDUIT = ["reads", "qc", "trim", "align", "quant", "auto"] as const;
/** Checkpoints whose rooms sit on the Observatory line (nf-core/differentialabundance's steps, run by hand; ADR-0019), in order. */
export const OBSERVATORY_LINE = ["filter", "design", "volcano", "enrich"] as const;
export interface Checkpoint {
  id: string;
  /** Story unit (Act I–IV). */
  act: 1 | 2 | 3 | 4;
  room: string; // room where it is earned
  label: string;
}

export const CHECKPOINTS: readonly Checkpoint[] = [
  { id: "alloc", act: 1, room: "briefing", label: "Tubes collected" },
  { id: "ligation", act: 1, room: "library", label: "Library built" },
  { id: "pcr", act: 1, room: "pcr", label: "Library amplified" },
  { id: "fastq", act: 1, room: "sequencing", label: "FASTQ downloaded" },
  // Flow Deck: every tool is run by hand once (the Conduit lights up segment by segment) …
  { id: "reads", act: 2, room: "launch", label: "Reads inspected" },
  { id: "qc", act: 2, room: "qc", label: "FastQC run by hand" },
  { id: "trim", act: 2, room: "trim", label: "Reads trimmed by hand" },
  { id: "align", act: 3, room: "align", label: "Reads aligned by hand" },
  // Salmon Run ends the tools by hand and opens the way to the Launch Bay hatch (ADR-0020: no practice MultiQC report).
  { id: "quant", act: 3, room: "salmon", label: "Reads counted by hand" },
  // ADR-0028: nf-core/rnaseq is launched on the Command Deck right after Salmon, and its report is read in the MultiQC
  // Room, where tube 6 is left out …
  { id: "auto", act: 4, room: "launch_bay", label: "Pipeline automated" },
  { id: "pca", act: 4, room: "control", label: "Whole experiment inspected" },
  // … then the Observatory Deck (ADR-0019): nf-core/differentialabundance's steps, each run by hand on the run's count
  // table of the seven tubes …
  { id: "filter", act: 4, room: "sieve", label: "Low counts filtered by hand" },
  { id: "design", act: 4, room: "oracle", label: "DESeq2 run by hand" },
  { id: "volcano", act: 4, room: "volcano", label: "Cut-offs and volcano by hand" },
  { id: "enrich", act: 4, room: "pathways", label: "Enrichment run by hand" },
  // … and, back on the Command Deck, the second pipeline, the full results and the ending.
  { id: "autode", act: 4, room: "launch_bay", label: "Differential analysis automated" },
  { id: "results", act: 4, room: "launch_bay", label: "Full results read" },
  { id: "launchkey", act: 4, room: "launch_bay", label: "Master Launch Key" },
];

export const CHECKPOINT_IDS = CHECKPOINTS.map((c) => c.id);

/** Rooms the instructor can unlock for a student or the class (ADR-0025): where checkpoints after Act I are earned, in route order. */
export const GRANTABLE_ROOMS: readonly string[] = [...new Set(CHECKPOINTS.filter((c) => c.act > 1).map((c) => c.room))];

/** What an account may earn: its act grant (ADR-0023) plus the rooms unlocked for it (ADR-0025). */
export interface Access {
  maxAct: number;
  rooms: readonly string[];
}

/** A room grant opens a room's checkpoints beyond the act grant; the earlier checkpoints are still needed. */
export function checkpointAllowed(c: Checkpoint, access: Access): boolean {
  return c.act <= access.maxAct || access.rooms.includes(c.room);
}

export function checkpointIndex(id: string): number {
  return CHECKPOINT_IDS.indexOf(id);
}

/** Highest checkpoint reached (index), -1 if none. */
export function progressIndex(reached: readonly string[]): number {
  let best = -1;
  for (const id of reached) best = Math.max(best, checkpointIndex(id));
  return best;
}

export function actOf(reached: readonly string[]): 1 | 2 | 3 | 4 {
  const next = CHECKPOINTS[progressIndex(reached) + 1];
  return next ? next.act : 4;
}

/**
 * A saved list of checkpoints on today's route: the longest start of CHECKPOINTS that the save has reached, in route
 * order. A save made under an earlier order (ADR-0028 moved the launch of nf-core/rnaseq and its report before the
 * Observatory Deck) keeps what is still on the way; for example, the Sieve done before the launch is done again after it.
 */
export function routePrefix(reached: readonly string[]): string[] {
  const have = new Set(reached);
  const out: string[] = [];
  for (const c of CHECKPOINTS) {
    if (!have.has(c.id)) break;
    out.push(c.id);
  }
  return out;
}

/**
 * What the trainee's data drive holds: nothing is ever removed from it, so the
 * key names the last output added (the trainee's own counts once Salmon has run;
 * the reference is added at the Alignment Starfield). null before the reads are
 * copied to it at the sequencer's workstation (checkpoint `fastq`). The trainee
 * keeps the drive to the end of the game (instructor's decisions, 2026-11-23 and
 * 2026-12-01): see `driveInHands`.
 */
export type DriveContent = "raw" | "trimmed" | "bam" | "counts";
export function carriedDrive(reached: readonly string[]): DriveContent | null {
  if (!reached.includes("fastq")) return null;
  if (reached.includes("quant")) return "counts";
  if (reached.includes("align")) return "bam";
  if (reached.includes("trim")) return "trimmed";
  return "raw";
}

/**
 * True while the drive is carried in both hands, from station to station: from
 * the sequencer's workstation until the pipeline is automated, right after Salmon
 * Run (ADR-0028): the launch reads the raw reads and the reference from it. After
 * that the courier cart moves the data along the Conduit and the drive goes into
 * the trainee's pocket: it stays in the HUD.
 */
export function driveInHands(reached: readonly string[]): boolean {
  return reached.includes("fastq") && !reached.includes("auto");
}
