/**
 * Which library of each tube this class works with (ADR-0010): every tube was made into a library with Kit A and
 * with Kit B; the locked tube split picks one per tube. The read previews, FastQC reports, file sizes and QC
 * metrics are keyed by library ("<sample>.kit<A|B>").
 */
import { allocationFromMask, BLOCKED_REFERENCE_MASK, SAMPLES, type Allocation, type Kit, type Sample } from "@ttt/shared";
import { useStore } from "./store";

/** The class's locked split, or the reference blocked split before one is locked (previews, jumps). */
export function currentAllocation(): Allocation {
  return useStore.getState().game?.allocation.locked ?? allocationFromMask(BLOCKED_REFERENCE_MASK);
}

export function kitOf(sample: Sample, alloc: Allocation = currentAllocation()): Kit {
  return alloc[sample.tube] ?? "A";
}

/** "<sample>.kit<A|B>": the key of the library this class has for a sample. */
export function libraryKey(sample: Sample, alloc: Allocation = currentAllocation()): string {
  return `${sample.name}.kit${kitOf(sample, alloc)}`;
}

export function sampleByName(name: string): Sample | undefined {
  return SAMPLES.find((s) => s.name === name);
}
