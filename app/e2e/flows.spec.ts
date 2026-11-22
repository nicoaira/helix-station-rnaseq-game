import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test, watch } from "./fixtures";

/** The blocked tube split the tests run with (HM27 and HM41 with kit A): its real DESeq2 summaries. */
const BLOCKED = JSON.parse(readFileSync(new URL("../packages/client/public/data/scenarios/alloc_240.json", import.meta.url), "utf8"));
const N_SIG = (design: string): number => BLOCKED.designs[design].summary.n_sig;
/** "out of N with nonzero total read count", as the real DESeq2 run of that design printed it (a gene kept for its
 * counts with the other kit can have none in this split, so N can be below the table's number of genes). */
const NONZERO = (design: string): string =>
  (BLOCKED.designs[design].console.deseq.lines as string[]).find((l) => /with nonzero total read count/.test(l))!.trim();
const term = (page: Page, cmd: string) => page.evaluate((c) => (window as any).__TTT_TERM__(c), cmd);
/** A student R script with its ____ blanks filled in, in order (comment lines keep theirs). */
function fillScript(name: string, values: string[]): string {
  let k = 0;
  return readFileSync(new URL(`../packages/content/data/de/${name}`, import.meta.url), "utf8")
    .split("\n")
    .map((line) => (line.trim().startsWith("#") ? line : line.replace(/____/g, () => values[k++] ?? "____")))
    .join("\n");
}
async function editFile(page: Page, file: string, content: string) {
  await term(page, `edit ${file}`);
  await page.getByTestId("editor-text").fill(content);
  await page.getByTestId("editor-save").click();
}
async function readGuide(page: Page) {
  for (let i = 0; i < 20; i++) {
    const nx = page.getByTestId("guide-next");
    if (await nx.isDisabled()) break;
    await nx.click();
  }
}
const screenText = (page: Page) => page.locator(".xterm-rows");

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });
const api = (page: Page, expr: string) => page.evaluate(expr);

async function trackErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

async function jumpTo(page: Page, checkpoint: string) {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption(checkpoint);
  await page.getByTestId("btn-jump").click();
  await api(page, "window.__TTT__.ready()");
  await page.waitForTimeout(400);
}

async function next(page: Page, times = 1) {
  for (let i = 0; i < times; i++) await page.getByTestId("seq-next").click();
}

test("Act I: Dr. Vega, then the allocation board unlocks the Library Bench", async ({ page }) => {
  const errors = await trackErrors(page);
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await api(page, "window.__TTT__.ready()");
  await api(page, "window.__TTT__.open('vega')");
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  await shot(page, "10-vega");
  await next(page, 2); // welcome, "Not in the DNA"
  // the opening question, before the Microscope shows the samples: what else must be sequenced?
  await page.getByTestId("option-1").click(); // healthy melanocytes: differ in too many ways
  await expect(page.locator(".feedback")).toContainText("as few ways as possible");
  await page.getByTestId("option-2").click();
  await expect(page.locator(".feedback")).toContainText("differ mainly in one thing");
  await shot(page, "10b-vega-question");
  await next(page); // "Two dishes per line"
  await next(page);
  await expect(page.getByTestId("microscope-samples")).toBeVisible();
  // gene names stay hidden in Act I: no answer before the Observatory
  await expect(page.getByTestId("microscope-samples")).not.toContainText(/EGFR|PMEL/);
  // a scene is followed to its end: Next waits for the last step
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await expect(page.getByTestId("microscope-caption")).toContainText("Two dishes");
  await watch(page);
  await expect(page.getByTestId("microscope-caption")).toContainText("7/7.");
  await next(page); // the Haste Lab hint
  await expect(page.getByTestId("sequence-panel")).toContainText("Haste Lab");
  await next(page, 2);
  await expect(page.getByTestId("card-the-study")).toBeVisible();
  await page.getByTestId("seq-finish").click();

  // the lab partner is there from the start; no tubes yet
  expect(await api(page, "window.__TTT__.text()")).toMatch(/tubes=none partner=yes/);
  await api(page, "window.__TTT__.goto('briefing')");
  await api(page, "window.__TTT__.open('board')");
  await next(page, 2);
  await page.getByTestId("option-0").click();
  await next(page);
  // tube 1 is the practice tube: always Kit A, not clickable (ADR-0010)
  await expect(page.getByTestId("tube-1")).toBeDisabled();
  // one colour per person is refused: each partner must take sensitive and resistant tubes
  for (const tube of [2, 5, 6]) await page.getByTestId(`tube-${tube}`).click(); // sensitive -> you
  for (const tube of [3, 4, 7, 8]) {
    await page.getByTestId(`tube-${tube}`).click();
    await page.getByTestId(`tube-${tube}`).click(); // resistant -> partner
  }
  await expect(page.getByTestId("alloc-mixed-warning")).toContainText("only one condition");
  await expect(page.getByTestId("tube-1")).toContainText("cell line HM27");
  await expect(page.getByTestId("tube-1")).toContainText("sensitive");
  await expect(page.getByTestId("tube-8")).toContainText("cell line HM41");
  await expect(page.getByTestId("tube-8")).toContainText("resistant");
  await expect(page.getByTestId("allocation")).not.toContainText(/dexamethasone|untreated|donor|N61311/);
  await expect(page.getByTestId("lock-allocation")).toBeDisabled();
  // swap: you take tubes 1, 3, 5, 7 (sensitive, resistant, sensitive, resistant), the partner 2, 4, 6, 8
  for (const tube of [2, 6]) await page.getByTestId(`tube-${tube}`).click(); // A -> partner
  for (const tube of [3, 7]) {
    await page.getByTestId(`tube-${tube}`).click(); // B -> clear
    await page.getByTestId(`tube-${tube}`).click(); // -> you
  }
  await shot(page, "11-allocation");
  await expect(page.getByTestId("lock-allocation")).toBeEnabled();
  await page.getByTestId("lock-allocation").click();
  await next(page);
  await page.getByTestId("decision-donor_pairs").click();
  await page.getByTestId("seq-finish").click();
  const text = (await api(page, "window.__TTT__.text()")) as string;
  expect(text).toContain("checkpoints=alloc");
  expect(text).toContain("objective=liga"); // the open-plan lab points to the next station
  expect(text).toMatch(/tubes=10 partner=yes/); // you carry tubes 1, 3, 5, 7: sensitive, resistant, sensitive, resistant
  expect(errors).toEqual([]);
});

test("Act I: hands-on bench work drives the Magic Microscope (mRNA capture, cDNA, ligation)", async ({ page }) => {
  const errors = await trackErrors(page);
  // pick an item up (click), use it on the tubes (click); the microscope panel that opens is closed again
  const use = async (...ids: string[]) => {
    for (const id of ids) {
      await page.getByTestId(`bench-item-${id}`).click();
      await page.getByTestId("bench-tube").click();
      await page.waitForTimeout(900);
      const close = page.getByTestId("bench-micro-close");
      if (await close.count()) await close.click();
    }
  };
  const inside = async () => {
    if (!(await page.getByTestId("bench-micro").count())) await page.getByTestId("bench-micro-open").click();
  };
  await jumpTo(page, "ligation");
  await api(page, "window.__TTT__.open('liga')");
  await next(page);
  await page.getByTestId("decision-reextract").click();
  await next(page, 2);
  await expect(page.getByTestId("bench")).toBeVisible();
  // nothing moves until the player acts; a wrong item explains what that item is for
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await expect(page.getByTestId("bench-micro-open")).toBeDisabled();
  await use("ligase");
  await expect(page.getByTestId("bench-wrong")).toContainText("seals two DNA ends");
  // drag the lysis buffer onto the tubes: the microscope opens as a panel showing what happened
  await page.getByTestId("bench-item-lysis_buffer").dragTo(page.getByTestId("bench-tube"));
  await expect(page.getByTestId("bench-micro")).toBeVisible();
  await expect(page.getByTestId("microscope-polya")).toBeVisible();
  await expect(page.getByTestId("microscope-caption")).toContainText("1/5.");
  await expect(page.getByTestId("microscope-caption")).toContainText("breaks the cells open");
  await page.waitForTimeout(350);
  await shot(page, "12a-bench-lysis-start"); // the cells, just before they burst
  await page.waitForTimeout(2600);
  await shot(page, "12a-bench-micro-panel"); // their RNA is afloat; no bead yet
  await page.getByTestId("bench-micro-close").click();
  // the beads are added: only now do they appear, in the tube and under the microscope
  await page.getByTestId("bench-item-oligo_dt_beads").click();
  await page.getByTestId("bench-tube").click();
  await expect(page.getByTestId("microscope-caption")).toContainText("2/5.");
  await page.waitForTimeout(3300);
  await shot(page, "12b-bench-beads");
  await page.getByTestId("bench-micro-close").click();
  // the magnet is a switch on the rack, not an item on the shelf
  await expect(page.getByTestId("bench-item-magnet")).toHaveCount(0);
  const magnet = page.getByTestId("bench-switch-magnet");
  await expect(magnet).toHaveAttribute("aria-checked", "false");
  // taking the liquid off while the beads float would throw the mRNA away
  await page.getByTestId("bench-item-pipette").click();
  await page.getByTestId("bench-tube").click();
  await expect(page.getByTestId("bench-wrong")).toContainText("Removes or adds liquid"); // not the pipette's turn yet
  await magnet.click();
  await expect(magnet).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("microscope-caption")).toContainText("3/5.");
  await expect(page.getByTestId("microscope-caption")).toContainText("wall of the tube");
  await page.waitForTimeout(1900);
  await shot(page, "12c-bench-magnet-micro"); // the bead next to the magnet
  await page.getByTestId("bench-micro-close").click();
  await expect(page.getByTestId("bench-done")).toContainText("next to the magnet");
  await shot(page, "12-bench-polya"); // the beads against the wall of each tube
  // magnet switched off again: the pipette is refused, with the reason
  await magnet.click();
  await page.getByTestId("bench-item-pipette").click();
  await page.getByTestId("bench-tube").click();
  await expect(page.getByTestId("bench-note")).toContainText("The magnet is off");
  await shot(page, "12d-bench-magnet-off");
  await magnet.click();
  await use("pipette", "heat_block");
  await expect(page.getByTestId("bench-task")).toContainText("Bench work done");
  await inside();
  await expect(page.getByTestId("microscope-caption")).toContainText("5/5.");
  await page.getByTestId("bench-micro-close").click();
  await next(page, 2);
  await expect(page.getByTestId("bench")).toBeVisible();
  await use("frag_mix", "hexamers", "rt_enzyme", "second_strand", "end_repair");
  await inside();
  await expect(page.getByTestId("microscope-cdna")).toBeVisible();
  await page.getByTestId("bench-micro-close").click();
  await next(page, 2); // "A meets T" ("Which strand?" is on the detailed route: strandedness is not taught in class)
  await use("adapters", "ligase");
  // after the bench work, the rest of the view (what each adapter part does) is stepped through freely
  await inside();
  await expect(page.getByTestId("microscope-ligation")).toBeVisible();
  for (let i = 0; i < 3; i++) {
    await page.getByTestId("microscope-next").click();
    await page.waitForTimeout(700);
  }
  await expect(page.getByTestId("microscope-caption")).toContainText("5/5.");
  await shot(page, "13-bench-ligation");
  expect(errors).toEqual([]);
});

test("Act II: FastQC run by hand lights the Conduit and opens the Trimming Mill door", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "qc");
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=100000 .*drive=raw .*cart=off/);
  await api(page, "window.__TTT__.open('qc_console')");
  await next(page, 1); // the illustrated guide: its pages must be turned before going on
  await expect(page.getByTestId("guide-guide_fastqc")).toBeVisible();
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.getByTestId("guide-next").click();
  await next(page, 1);
  await expect(page.getByTestId("terminal")).toBeVisible();
  await page.waitForTimeout(300);
  const term = (cmd: string) => page.evaluate((c) => (window as any).__TTT_TERM__(c), cmd);
  // a command that does not meet the requirements is not run; each unmet requirement is named
  await term("fastqc raw_reads/HM27_sensitive_rep1_1.fastq.gz");
  await expect(page.getByTestId("req-fastqc.reads")).toHaveClass(/bad/);
  await expect(page.getByTestId("req-fastqc.outdir")).toHaveClass(/bad/);
  await expect(page.locator(".xterm-rows")).toContainText("Check both read files of the practice sample");
  await shot(page, "14-fastqc-requirements");
  // the right command fails like the real FastQC until the folder exists
  const good = "fastqc --outdir qc raw_reads/*"; // no --threads needed; the shell expands raw_reads/* to the two files
  await term(good);
  await expect(page.locator(".xterm-rows")).toContainText("Specified output directory 'qc' does not exist");
  await term("mkdir qc");
  await term(good);
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
  await expect(page.locator(".xterm-rows")).toContainText("Analysis complete for HM27_sensitive_rep1_2.fastq.gz");
  await shot(page, "15-fastqc-by-hand");
  await next(page);
  await page.waitForTimeout(600);
  await shot(page, "16-fastqc");
  await page.getByTestId("seq-close").click();
  expect(errors).toEqual([]);
});

test("Act IV: DESeq2 by hand (a script with blanks, real R output, a design that cannot be fitted), then the volcano script", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await trackErrors(page);
  await jumpTo(page, "design");
  await api(page, "window.__TTT__.open('oracle')");
  // class route: 7 steps; the detailed route adds the size-factor page, scene and question
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 7");
  await page.getByTestId("level-advanced").click();
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 10");
  await page.getByTestId("level-simple").click();
  await next(page);
  await page.getByTestId("option-0").click(); // counts, not TPM, go into DESeq2
  await next(page);
  await readGuide(page);
  await next(page, 2);
  const script = "scripts/01_deseq2.R";
  await expect(page.getByTestId("file-box")).toContainText("01_deseq2.R");
  await expect.poll(async () => { await term(page, "ls scripts"); return screenText(page).innerText(); }).toContain("01_deseq2.R");
  // the sample table and the count table of the simulated experiment: four cell lines, sensitive and resistant cells
  await term(page, "cat de/samples.csv");
  await expect(screenText(page)).toContainText("sample,line,condition,batch");
  await expect(screenText(page)).toContainText("HM27_sensitive_rep1,HM27,sensitive,A");
  await expect(screenText(page)).toContainText("HM41_resistant_rep2,HM41,resistant,B");
  await term(page, "clear");
  await term(page, "head -n 2 de/gene_counts.tsv");
  await expect(screenText(page)).toContainText("HM27_sensitive_rep1");
  await expect(screenText(page)).toContainText(/ENSG\d{11}\.\d+/); // gene ids as in the pipeline's table: with their version
  await term(page, "clear");
  // untouched: the blanks are still there
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText("3 blanks (____) still in 01_deseq2.R");
  // a line outside the blanks was changed
  await editFile(page, script, fillScript("01_deseq2.R", ["~ condition", "resistant", "sensitive"]).replace("dds <- DESeq(dds)", "dds <- DESeq(dds, quiet = TRUE)"));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText("is no longer as it was");
  // the reference group first: a requirement is not met, and the advice is about the script
  await editFile(page, script, fillScript("01_deseq2.R", ["~ condition", "sensitive", "resistant"]));
  await term(page, `Rscript ${script}`);
  await expect(page.getByTestId("req-fit.contrast")).toHaveClass(/bad/);
  await expect(screenText(page)).toContainText("Fix the blank in the script");
  // the column names of the old dataset are not a design any more
  await editFile(page, script, fillScript("01_deseq2.R", ["~ cell + dex", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(page.getByTestId("req-fit.design")).toHaveClass(/bad/);
  // cell line and kit: in this tube split one can be worked out from the other: DESeq2's real error
  await term(page, "clear");
  await editFile(page, script, fillScript("01_deseq2.R", ["~ line + batch + condition", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText("the model matrix is not full rank");
  await expect(screenText(page)).toContainText("Execution halted");
  await shot(page, "17-deseq-error");
  // run 1: the condition only. The station is not finished yet.
  await term(page, "clear");
  await editFile(page, script, fillScript("01_deseq2.R", ["~ condition", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText(NONZERO("condition"));
  await expect(page.getByTestId("req-step-deseq.fit")).toHaveClass(/done/);
  await expect(page.getByTestId("terminal-task")).not.toContainText("requirements met");
  // run 2: with the cell line. Real summaries, and a comparison.
  await term(page, "clear");
  await editFile(page, script, fillScript("01_deseq2.R", ["~ condition + line", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText("Designs you have run so far");
  await expect(screenText(page)).toContainText(new RegExp(`~ condition\\s+${N_SIG("condition").toLocaleString("en")} genes`));
  await expect(screenText(page)).toContainText(new RegExp(`~ line \\+ condition\\s+${N_SIG("line_condition").toLocaleString("en")} genes`));
  await expect(screenText(page)).toContainText("de/deseq2_results.csv now holds the result of");
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met");
  await shot(page, "18-deseq-by-hand");
  await term(page, "clear");
  await term(page, "ls de/runs");
  await expect(screenText(page)).toContainText("condition.txt");
  await expect(screenText(page)).toContainText("line_condition.txt");
  await term(page, "cat de/runs/condition.txt");
  await expect(screenText(page)).toContainText("design = ~ condition");
  await expect(screenText(page)).toContainText("LFC > 0 (up)");
  await term(page, "head -n 2 de/deseq2_results.csv");
  await expect(screenText(page)).toContainText("log2FoldChange");
  expect(await api(page, "(() => { const g = window.__TTT__.state(); return g.players[g.humanId].choices.design; })()")).toBe("line_condition");
  await next(page);
  await page.getByTestId("option-0").click();
  await next(page);
  await page.getByTestId("seq-finish").click();

  // ---- the volcano plot, by hand
  await api(page, "window.__TTT__.grant('fdr')");
  await api(page, "window.__TTT__.open('volcano_screen')");
  await next(page);
  await readGuide(page);
  await next(page);
  const vscript = "scripts/02_volcano.R";
  await expect.poll(async () => { await term(page, "ls scripts"); return screenText(page).innerText(); }).toContain("02_volcano.R");
  await editFile(page, vscript, fillScript("02_volcano.R", ["0.05", "1", "log2FoldChange", "pvalue"]));
  await term(page, `Rscript ${vscript}`);
  await expect(page.getByTestId("req-vol.y")).toHaveClass(/bad/); // the raw p-value on the y axis
  await editFile(page, vscript, fillScript("02_volcano.R", ["0.05", "1", "log2FoldChange", "padj"]));
  await term(page, `Rscript ${vscript}`);
  await expect(screenText(page)).toContainText("no change");
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met");
  await term(page, "open de/volcano.png");
  await expect(page.getByTestId("plot-viewer")).toBeVisible();
  await expect(page.getByTestId("chart-volcano")).toBeVisible();
  await page.waitForTimeout(800);
  await shot(page, "19-volcano");
  await page.getByTestId("plot-close").click();
  await next(page);
  await page.getByTestId("option-0").click();
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("the gene that rose is EGFR"); // the names hidden in Act I
  await next(page, 2);
  await expect(page.getByTestId("controls")).toBeVisible();
  // the genes to find: the EGFR bypass up, the pigment genes down
  for (const gene of ["EGFR", "EREG", "HBEGF", "AXL", "SOX10", "MITF", "PMEL"]) await expect(page.getByTestId("controls").locator("table")).toContainText(gene);
  await expect(page.getByTestId("controls")).not.toContainText(/DUSP1|dexamethasone|airway/);
  expect(errors).toEqual([]);
});

test("Act IV: enrichment by hand, then nf-core/differentialabundance from a contrasts file and a params file", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await trackErrors(page);
  await jumpTo(page, "enrich");
  await api(page, "window.__TTT__.open('pathways')");
  await next(page);
  await readGuide(page);
  await next(page);
  const script = "scripts/03_enrichment.R";
  await expect.poll(async () => { await term(page, "ls scripts"); return screenText(page).innerText(); }).toContain("03_enrichment.R");
  // all human genes as background: the requirement is not met
  await editFile(page, script, fillScript("03_enrichment.R", ["up", "keys(org.Hs.eg.db)", "BH"]));
  await term(page, `Rscript ${script}`);
  await expect(page.getByTestId("req-enr.universe")).toHaveClass(/bad/);
  await editFile(page, script, fillScript("03_enrichment.R", ["up", "tested", "BH"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText("GO terms with adjusted p < 0.05");
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met");
  await shot(page, "52-enrichment-by-hand");
  await next(page);
  await expect(page.getByTestId("chart-enrichment")).toBeVisible();
  await expect(page.getByTestId("enrich-up")).toContainText("Times more than expected");
  await expect(page.getByTestId("enrich-up")).toContainText("Higher in resistant cells");
  await expect(page.getByTestId("enrich-up")).toContainText("ERBB signaling pathway");
  await expect(page.getByTestId("enrich-down")).toContainText("Lower in resistant cells");
  await expect(page.getByTestId("enrich-down")).toContainText("pigmentation");
  await shot(page, "53-enrichment-chart");
  await next(page);
  await page.getByTestId("option-1").click(); // a hypothesis to test, not proof
  await next(page);
  await expect(page.getByTestId("card-enrichment")).toBeVisible();
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(300);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=.*enrich next=autode/);

  // ---- the second pipeline
  await api(page, "window.__TTT__.open('de_console')");
  await next(page);
  await readGuide(page);
  await next(page);
  const LAUNCH = "nextflow run nf-core/differentialabundance -r 2.0.0 -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml";
  await term(page, LAUNCH);
  await expect(screenText(page)).toContainText("still has blanks (____) for: contrasts, matrix, gtf");
  await editFile(page, "de_params.yaml", ["study_name: hxs6014_resistance", "input: de/samples.csv", "contrasts: contrasts.csv", "matrix: results/star_salmon/salmon.merged.gene_counts.tsv", "feature_length_matrix: results/star_salmon/salmon.merged.gene_lengths.tsv", "gtf: genome/gencode.v50.annotation.gtf", "outdir: results_de", "gprofiler2_organism: hsapiens"].join("\n"));
  await term(page, "clear");
  await editFile(page, "contrasts.csv", "id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,resistant,sensitive,line\n");
  await expect(screenText(page)).toContainText("reference and target are swapped");
  await editFile(page, "contrasts.csv", "id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,line\n");
  await expect(screenText(page)).toContainText("describes the model ~ line + condition, resistant against sensitive");
  await term(page, "clear");
  await term(page, "nextflow run nf-core/differentialabundance -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml");
  await expect(screenText(page)).toContainText("Pin the release");
  await term(page, LAUNCH);
  await expect(screenText(page)).toContainText("Pipeline completed successfully");
  await expect(screenText(page)).toContainText("GPROFILER2_GOST");
  await expect(screenText(page)).toContainText("DESEQ2_DIFFERENTIAL (contrast1_hxs6014_resistance)");
  await shot(page, "54-differentialabundance");
  await next(page);
  await page.getByTestId("option-0").click();
  await next(page);
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(300);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=.*autode next=launchkey/);
  expect(errors).toEqual([]);
});

test("Council: side-by-side counterfactual", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "launchkey");
  await api(page, "window.__TTT__.open('haste')");
  await next(page);
  await expect(page.getByTestId("council")).toBeVisible();
  await page.waitForTimeout(900);
  await shot(page, "20-council");
  // the story's ending: the second drug, then the card that says what is invented and what is real
  await next(page, 3); // the confounding card, the Master Launch Key, "Back to the oncology team"
  await expect(page.getByTestId("sequence-panel")).toContainText("RNA alone cannot prove it");
  await next(page);
  await expect(page.getByTestId("microscope-bypass")).toBeVisible();
  for (let i = 0; i < 4; i++) {
    await page.getByTestId("microscope-next").click();
    await page.waitForTimeout(500);
  }
  await shot(page, "20a-bypass");
  await next(page);
  await page.getByTestId("option-1").click(); // MEK: a sound idea, but the data point to EGFR
  await expect(page.locator(".feedback")).toContainText("meet at MEK");
  await page.getByTestId("option-2").click();
  await expect(page.locator(".feedback")).toContainText("side road");
  await shot(page, "20b-second-drug");
  await next(page);
  await expect(page.getByTestId("card-what-is-real")).toBeVisible();
  await shot(page, "20c-what-is-real");
  expect(errors).toEqual([]);
});

test("Class rehearsal: simulated trainees, Director console, broadcast quiz", async ({ page }) => {
  const errors = await trackErrors(page);
  await page.goto("/");
  await page.getByTestId("btn-rehearse").click();
  await api(page, "window.__TTT__.ready()");
  await expect(page.getByTestId("gm-console")).toBeVisible();
  await page.waitForTimeout(4000);
  await shot(page, "21-rehearsal");
  await page.getByTestId("gm-broadcast").click();
  await page.waitForTimeout(9000);
  await shot(page, "22-broadcast-tally");
  const rows = await page.getByTestId("gm-row").count();
  expect(rows).toBe(9);
  await page.getByTestId("gm-projector").click();
  await expect(page.getByTestId("projector")).toBeVisible();
  await shot(page, "23-projector");
  expect(errors).toEqual([]);
});
