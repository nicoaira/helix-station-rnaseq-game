import { readFileSync } from "node:fs";
import { CLASS_SPLIT_MASK } from "@ttt/shared";
import { expect, it } from "vitest";
import { countTableModel } from "../src/countTable";
import type { SieveExamples } from "../src/scenario";

const data = (file: string) => readFileSync(new URL(`../public/data/scenarios/${file}`, import.meta.url), "utf8");
const examples = JSON.parse(data("sieve_examples.json")) as SieveExamples;

it("groups the Sieve's actual file columns without changing their counts", () => {
  const pack = JSON.parse(data(`alloc_${CLASS_SPLIT_MASK}.json`)) as { filter: { table_head: string[] } };
  const [header, ...lines] = pack.filter.table_head;
  const model = countTableModel(examples, CLASS_SPLIT_MASK)!;
  const samples = model.groups.flatMap((group) => group.samples);
  expect(model.groups.map((group) => group.condition)).toEqual(["sensitive", "resistant"]);
  expect(model.groups.map((group) => group.samples.length)).toEqual([3, 4]);
  const columns = header!.split("\t");
  const genes = model.rows.filter((row) => row.kind === "gene").filter((row) => !row.few);
  expect(genes).toHaveLength(4);
  for (const gene of genes) {
    const cells = lines[gene.line - 2]!.split("\t");
    expect(gene.id).toBe(cells[0]);
    expect(gene.counts).toEqual(samples.map((sample) => Number(cells[columns.indexOf(sample)])));
  }
});

it("keeps the quiz's NPY row true in every tube split", () => {
  for (const mask of Object.keys(examples.rows)) {
    const model = countTableModel(examples, Number(mask))!;
    const quizGene = model.rows.find((row) => row.kind === "gene" && row.name === "NPY");
    expect(quizGene, `split ${mask}`).toMatchObject({ counts: [1, 2, 0, 0, 0, 0, 0] });
  }
});
