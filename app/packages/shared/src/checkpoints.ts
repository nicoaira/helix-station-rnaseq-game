/**
 * Ordered progression. Completing a task grants its checkpoint; each
 * checkpoint opens the blast door with the same id. Acts map to sessions.
 */

/** Checkpoints whose stations sit on the Conduit (the pipeline's path through the Flow Deck), in order. */
export const CONDUIT = ["reads", "qc", "trim", "align", "quant", "auto"] as const;
export interface Checkpoint {
  id: string;
  /** Story unit. The game is played in three 90-minute sessions (`session`); acts no longer equal sessions. */
  act: 1 | 2 | 3 | 4;
  /** Class session in which the checkpoint is planned (docs/pedagogy/course-map.md). */
  session: 1 | 2 | 3;
  room: string; // room where it is earned
  label: string;
}

export const CHECKPOINTS: readonly Checkpoint[] = [
  { id: "alloc", act: 1, session: 1, room: "briefing", label: "Tubes collected" },
  { id: "ligation", act: 1, session: 1, room: "library", label: "Library built" },
  { id: "pcr", act: 1, session: 1, room: "pcr", label: "Library amplified" },
  { id: "fastq", act: 1, session: 1, room: "sequencing", label: "FASTQ downloaded" },
  // Flow Deck: every tool is run by hand once (the Conduit lights up segment by segment) …
  { id: "reads", act: 2, session: 1, room: "launch", label: "Reads inspected" },
  { id: "qc", act: 2, session: 2, room: "qc", label: "FastQC run by hand" },
  { id: "trim", act: 2, session: 2, room: "trim", label: "Reads trimmed by hand" },
  { id: "align", act: 3, session: 2, room: "align", label: "Reads aligned by hand" },
  { id: "quant", act: 3, session: 2, room: "salmon", label: "Reads counted by hand" },
  // … then the whole pipeline is automated with Nextflow.
  { id: "auto", act: 3, session: 2, room: "control", label: "Pipeline automated" },
  { id: "pca", act: 3, session: 3, room: "control", label: "Whole experiment inspected" },
  // Observatory Deck: the same pattern again. DESeq2, the volcano plot and the enrichment by hand …
  { id: "design", act: 4, session: 3, room: "oracle", label: "DESeq2 run by hand" },
  { id: "fdr", act: 4, session: 3, room: "fdr", label: "Multiple testing passed" },
  { id: "volcano", act: 4, session: 3, room: "volcano", label: "Volcano drawn by hand" },
  { id: "enrich", act: 4, session: 3, room: "pathways", label: "Enrichment run by hand" },
  // … then nf-core/differentialabundance repeats them from two small files.
  { id: "autode", act: 4, session: 3, room: "council", label: "Differential analysis automated" },
  { id: "launchkey", act: 4, session: 3, room: "council", label: "Master Launch Key" },
];

export const CHECKPOINT_IDS = CHECKPOINTS.map((c) => c.id);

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
 * What the trainee's data drive holds: the output of the last station run by
 * hand. null before the reads are copied to it at the sequencer's workstation
 * (checkpoint `fastq`). The trainee keeps the drive to the end of the game
 * (instructor's decision, 2026-11-23): see `driveInHands`.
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
 * the sequencer's workstation until the pipeline is automated. After that the
 * courier cart moves the data along the Conduit and the drive goes into the
 * trainee's pocket: it stays in the HUD, with the count table on it.
 */
export function driveInHands(reached: readonly string[]): boolean {
  return reached.includes("fastq") && !reached.includes("auto");
}
