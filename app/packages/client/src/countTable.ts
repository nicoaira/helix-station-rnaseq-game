/**
 * The Sieve's excerpt of the count table (instructor's notes on the Sieve, 2026-12-01): a few real rows of the class's
 * de/gene_counts.tsv, the sensitive tubes and the resistant tubes in two groups of columns, so that the comparison the
 * test makes (one set of columns against the other) can be seen. Pure: the component is ui/steps/CountTable.tsx.
 */
import { CONTRAST, SAMPLES, type Condition } from "@ttt/shared";
import type { SieveExamples } from "./scenario";

export interface CountGroup {
  condition: Condition;
  /** The group's tubes, in the file's order. */
  samples: string[];
}

export type CountRow =
  | { kind: "gene"; id: string; name: string; line: number; few: boolean; counts: number[] }
  /** Rows of the file left out of the excerpt. */
  | { kind: "gap"; rows: number };

export interface CountTableModel {
  /** The reference condition (sensitive) first, then the target (resistant). */
  groups: CountGroup[];
  /** Counts in the order of the groups' samples. */
  rows: CountRow[];
}

/** The excerpt for one tube split, or null when the generated file has no rows for it. */
export function countTableModel(ex: SieveExamples, mask: number): CountTableModel | null {
  const rows = ex.rows[String(mask)];
  if (!rows || rows.length !== ex.genes.length) return null;
  const conditionOf = (name: string): Condition => {
    const s = SAMPLES.find((x) => x.name === name);
    if (!s) throw new Error(`sieve_examples.json: unknown sample ${name}`);
    return s.condition;
  };
  const groups: CountGroup[] = [CONTRAST.reference, CONTRAST.target].map((condition) => ({
    condition,
    samples: ex.samples.filter((name) => conditionOf(name) === condition),
  }));
  const order = groups.flatMap((g) => g.samples.map((name) => ex.samples.indexOf(name)));
  const out: CountRow[] = [];
  let last = 1; // the header line
  ex.genes.forEach((g, i) => {
    if (g.line > last + 1) out.push({ kind: "gap", rows: g.line - last - 1 });
    out.push({ kind: "gene", id: g.id, name: g.name, line: g.line, few: g.few, counts: order.map((k) => rows[i]![k]!) });
    last = g.line;
  });
  const end = ex.n_table + 1;
  if (end > last) out.push({ kind: "gap", rows: end - last });
  return { groups, rows: out };
}
