/**
 * The keepers repeat the trainee's command (ADR-0020, ADR-0021). Once a per-sample command works on the practice
 * slice of tube 1, the station's keeper runs the same command on the full files in `fastq/`, for all eight tubes,
 * and writes the results under `full/`. Nothing is executed: each keeper run is assembled by the capture
 * (tools/manual-capture) from the full nf-core/rnaseq run's per-sample outputs and the 2,000,000-pair recordings of
 * the same command, and stored in manual_runs.json under `keepers` by step and then by library
 * ("<sample>.kit<A|B>", the class's tube split).
 *
 * Pure: no DOM, no store.
 */
import { PRACTICE_TUBE, SAMPLES, type Sample } from "../samples";
// types only: tools.ts imports this module
import type { ManualRun, ManualRuns } from "./tools";
import type { Vfs } from "./vfs";

const practiceName = (): string => SAMPLES.find((s) => s.tube === PRACTICE_TUBE)?.name ?? "";

/** The per-sample steps a keeper repeats. Downloads, unpacking, index builds and the strand check are not repeated. */
export const KEEPER_STEPS = ["fastqc.run", "trimgalore.run", "star.align", "salmon.quant"] as const;
export type KeeperStep = (typeof KEEPER_STEPS)[number];
export const isKeeperStep = (id: string | undefined): id is KeeperStep => (KEEPER_STEPS as readonly string[]).includes(id ?? "");

/** Where each repeated step writes, for the station's closing line ("ls full/qc"). */
export const KEEPER_OUT_DIR: Record<KeeperStep, string> = {
  "fastqc.run": "full/qc",
  "trimgalore.run": "full/trimmed",
  "star.align": "full/aligned",
  "salmon.quant": "full/quant",
};

/** Which library a class has for a tube (the client passes its locked tube split). */
export type LibraryOf = (sample: Sample) => string;

export interface KeeperRun {
  sample: Sample;
  library: string;
  /** The recording; null when this build has none (until the capture has assembled it). */
  run: ManualRun | null;
}

/** The tubes a keeper runs: all eight, tube 1 first (the practice slice was a test; its full file is still to do). */
export function keeperSamples(): Sample[] {
  return [...SAMPLES].sort((a, b) => a.tube - b.tube);
}

/** The keeper's runs of one step, tubes 1 to 8 in order, each with the library of the class's tube split. */
export function keeperRuns(fx: ManualRuns | null, step: KeeperStep, libraryOf: LibraryOf): KeeperRun[] {
  return keeperSamples().map((sample) => {
    const library = libraryOf(sample);
    return { sample, library, run: fx?.keepers?.[step]?.[library] ?? null };
  });
}

/** True when this build holds a keeper recording of the step for every tube of the class's split. */
export function keepersRecorded(fx: ManualRuns | null, step: KeeperStep, libraryOf: LibraryOf): boolean {
  return keeperRuns(fx, step, libraryOf).every((k) => k.run !== null);
}

/**
 * The three changes a keeper makes to the trainee's command (ADR-0021, How 3), in the order the capture's
 * PATH_EDITS applies them: the full reads in `fastq/` instead of the practice slice in `raw_reads/`, and every
 * output folder under `full/`. Each pattern is applied once (the second would otherwise match its own output).
 */
const PATH_EDITS: [RegExp, string][] = [
  [/(?<![\w-])(\.\/)?raw_reads\//g, "$1fastq/"],
  [/(?<![\w-])(\.\/)?(qc|trimmed|aligned|quant)\//g, "$1full/$2/"],
  [/(--outdir|--output_dir|-o)(\s+|=)(\.\/)?(qc|trimmed)(?![\w./-])/g, "$1$2$3full/$4"],
];

/** The capture's path edits, applied to the trainee's command (and only there: the recordings already hold them). */
export function keeperPaths(text: string): string {
  return PATH_EDITS.reduce((t, [re, to]) => t.replace(re, to), text);
}

/**
 * The command a keeper types: the trainee's command with the sample name changed, the full reads in `fastq/` and
 * the outputs under `full/`. The recordings hold the station's standard command; a trainee's accepted command
 * differs from it at most in the order of its options (an option outside the recording is refused, tools.ts).
 */
export function keeperCommand(traineeCommand: string, sample: Sample): string {
  return keeperPaths(traineeCommand).split(practiceName()).join(sample.name);
}

/**
 * The parts of a keeper's command that differ from the trainee's, for highlighting in the playback: the sample
 * name, `fastq/` and `full/`.
 */
export const KEEPER_CHANGED = /fastq\/|full\/|HM\d+_(?:sensitive|resistant)_rep\d+/g;

/** Write a keeper run's output files to the workstation. */
export function writeKeeperRun(vfs: Vfs, _fx: ManualRuns | null, _step: KeeperStep, k: KeeperRun): void {
  if (!k.run) return;
  for (const f of k.run.files) vfs.write(f.path, f.text ?? "(binary data)\n", { size: f.size, gz: f.gz, note: f.note });
}
