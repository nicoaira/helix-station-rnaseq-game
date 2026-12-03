import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, next, termText, test, watch } from "./fixtures";

/** The scenario pack of the game's tube split (crossed, mask 170: ADR-0014). */
const PACK = JSON.parse(readFileSync(new URL("../packages/client/public/data/scenarios/alloc_170.json", import.meta.url), "utf8"));
const N_SIG = (design: string): number => PACK.designs[design].summary.n_sig;
/** "out of N with nonzero total read count", as the real DESeq2 run of that design printed it (a gene kept for its
 * counts with the other kit can have none in this split, so N can be below the table's number of genes). */
const NONZERO = (design: string): string =>
  (PACK.designs[design].console.deseq.lines as string[]).find((l) => /with nonzero total read count/.test(l))!.trim();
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
/** The Oracle's explanation, one route for everyone (ADR-0018): 8 pages, then the DESeq2 terminal. */
async function oracleBrief(page: Page) {
  // order of the instructor's notes part 5 (2026-12-01): depth and size factors first, then TPM and the table
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 8");
  await next(page); // the depth scene: a random fraction of each library is read; PGK1's raw counts mislead
  await watch(page);
  await next(page); // guide_deseq: the median of ratios
  await readGuide(page);
  await next(page);
  await page.getByTestId("option-0").click(); // 100 vs 200 reads at twice the depth: about equal after normalisation
  await next(page); // what TPM is for (scene length)
  await watch(page);
  await next(page);
  await page.getByTestId("option-0").click(); // counts, not TPM, go into DESeq2
  await next(page); // guide_deseq_model: the design formula and the comparison
  await readGuide(page);
  await next(page, 2); // "Ask the right question", then on to the terminal
}

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });
const api = (page: Page, expr: string) => page.evaluate(expr);

async function trackErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

/**
 * While a panel is open, only the newest toast shows; it covers none of the panel's controls, its page count, its title
 * or its terminal, and takes no click: at 1280×720 a wide panel fills the window, and the toast used to sit over its ✕
 * for 4.5 s (playtest 2026-11-27).
 */
async function expectToastClearOfPanel(page: Page, name: string) {
  const toast = page.locator(".toast").last();
  await expect(toast).toBeVisible();
  await expect(page.locator(".toast-stack.over-panel .toast")).toHaveCount(1); // over a panel, only the newest
  const t = (await page.locator(".toast-stack.over-panel").boundingBox())!;
  await shot(page, name); // first, while the toast is still up (it lasts 4.5 s)
  const panel = page.getByTestId("sequence-panel");
  for (const el of await panel.locator("button, a[href], input, select, [data-testid=seq-count], #seq-title, [data-testid=terminal]").all()) {
    const r = await el.boundingBox();
    if (!r || !(await el.isVisible())) continue;
    const overlap = t.x < r.x + r.width && r.x < t.x + t.width && t.y < r.y + r.height && r.y < t.y + t.height;
    expect(overlap, `the toast covers ${(await el.getAttribute("data-testid")) ?? (await el.innerText())}`).toBe(false);
  }
  await page.getByTestId("seq-close").click({ trial: true }); // nothing on top of it takes the click
}

/** Start a station preview with the fixed tube split. */
async function jumpTo(page: Page, checkpoint: string) {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption(checkpoint);
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  await page.waitForTimeout(400);
}

test("Act I: Dr. Vega, then the sample table hands out the tubes and unlocks the Library Bench", async ({ page }) => {
  const errors = await trackErrors(page);
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  // the tubes wait until Dr. Vega's talk and question are finished (instructor's request, 2026-11-27): a click on the
  // sample table walks there and says where to go instead of opening it
  expect(await api(page, "window.__TTT__.text()")).toContain("objective=vega");
  const board = (await api(page, "window.__TTT__.screenOf('board')")) as { x: number; y: number };
  await page.mouse.click(board.x, board.y);
  await expect(page.locator(".toast").first()).toHaveText(
    "Not yet. Finish your talk with Dr. Vega (Station Director) and answer the question: the gold marker shows where.",
    { timeout: 10000 },
  );
  await expect.poll(() => api(page, "window.__TTT__.text()")).toMatch(/near=board objective=vega /);
  await expect(page.getByTestId("interact-prompt")).toHaveText("Sample table — not yet. First talk to Dr. Vega (Station Director).");
  await expect(page.getByTestId("interact-prompt")).toHaveClass(/locked/);
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
  await shot(page, "10a-tubes-wait-for-vega");
  // starting her talk is not enough: it must be finished
  await api(page, "window.__TTT__.open('vega')");
  await expect(page.getByTestId("sequence-panel")).toContainText("Welcome aboard");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
  await api(page, "window.__TTT__.open('board')");
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
  const waiting = (await api(page, "window.__TTT__.text()")) as string;
  for (const s of ["tubes=none", "checkpoints=none next=alloc", "panel=none"]) expect(waiting).toContain(s);
  expect(await api(page, "window.__TTT__.state().players.you.parts")).toEqual([]);
  await api(page, "window.__TTT__.open('vega')");
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  await shot(page, "10-vega");
  // the first thing Dr. Vega shows: BRAF, BRAF V600E, the drug binding, the pathway going down, the cells growing again
  await next(page);
  const brafScene = page.getByTestId("microscope-braf");
  await expect(brafScene).toBeVisible();
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await expect(page.getByTestId("microscope-caption")).toContainText("A growth signal");
  await expect(brafScene.locator("svg")).toContainText("Cell-division genes");
  await expect(brafScene.getByTestId("microscope-next")).toBeInViewport({ ratio: 1 });
  const outline = brafScene.locator(".bf-braf-shape");
  const normalOutline = (await outline.getAttribute("d"))!;
  await page.getByTestId("microscope-next").click();
  await expect(brafScene.locator(".bf-mutant-name")).toHaveCSS("opacity", "1");
  const mutantOutline = (await outline.getAttribute("d"))!;
  expect(mutantOutline).not.toBe(normalOutline);
  await watch(page);
  await expect(page.getByTestId("microscope-caption")).toContainText("6/6.");
  await expect(brafScene.locator(".bf-blocked")).toHaveCSS("opacity", "1");
  await expect(outline).toHaveAttribute("d", mutantOutline);
  await expect(brafScene.locator(".bf-ring-resistant").last()).toHaveCSS("opacity", "1");
  const brafDishOutlines = brafScene.locator(".dish-cell > path:first-child");
  await expect(brafDishOutlines).toHaveCount(12);
  const cellOutline = (await brafDishOutlines.first().getAttribute("d"))!;
  await shot(page, "10a-vega-braf");
  await next(page, 3); // "The puzzle", "Not in the DNA", then the question
  // the opening question, before the Microscope shows the samples: what else must be sequenced?
  await page.getByTestId("option-1").click(); // healthy melanocytes: differ in too many ways
  await expect(page.locator(".feedback")).toContainText("as few ways as possible");
  await page.getByTestId("option-2").click();
  await expect(page.locator(".feedback")).toContainText("differ mainly in one thing");
  await shot(page, "10b-vega-question");
  await next(page); // "Two dishes per line"
  await next(page);
  const samplesScene = page.getByTestId("microscope-samples");
  await expect(samplesScene).toBeVisible();
  await expect(samplesScene.locator(".dish-cell > path:first-child").first()).toHaveAttribute("d", cellOutline);
  // gene names stay hidden in Act I: no answer before the Observatory
  await expect(samplesScene).not.toContainText(/EGFR|SDHB|PMEL/);
  // a scene is followed to its end: Next waits for the last step
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await expect(page.getByTestId("microscope-caption")).toContainText("Two dishes");
  const nextSampleStep = samplesScene.getByTestId("microscope-next");
  await nextSampleStep.click();
  await nextSampleStep.click();
  await expect(samplesScene.locator(".sm-tally")).toHaveCSS("opacity", "1");
  // each number says what it counts (instructor's note, 2026-11-24: "Gene A: 2 copies")
  await expect(samplesScene.locator(".sm-copy-count")).toHaveText([
    "Gene A: 2 copies", "Gene B: 4 copies", "Gene C: 4 copies", "Gene A: 8 copies", "Gene B: 4 copies", "Gene C: 2 copies",
  ]);
  // the six entries (icon and text) lie inside the 960-unit stage and do not touch each other
  const tally = await samplesScene.evaluate((root) => {
    const inv = root.querySelector("svg")!.getScreenCTM()!.inverse();
    return Array.from(root.querySelectorAll(".sm-copy-count")).map((t) => {
      const b = t.parentElement!.getBoundingClientRect();
      return { x0: new DOMPoint(b.left, b.top).matrixTransform(inv).x, x1: new DOMPoint(b.right, b.bottom).matrixTransform(inv).x };
    });
  });
  expect(tally[0]!.x0).toBeGreaterThanOrEqual(8);
  expect(tally[5]!.x1).toBeLessThanOrEqual(952);
  for (let k = 1; k < tally.length; k++) expect(tally[k]!.x0 - tally[k - 1]!.x1, `gap before entry ${k + 1}`).toBeGreaterThanOrEqual(8);
  for (const [side, counts] of Object.entries({ l: [2, 4, 4], r: [8, 4, 2] })) {
    for (const [index, gene] of ["Gene A", "Gene B", "Gene C"].entries()) {
      await expect(samplesScene.locator(`.sm-m-${side}[data-gene="${gene}"]`)).toHaveCount(counts[index]!);
    }
  }
  await expect(samplesScene.locator(".sm-m circle, .sm-tally circle")).toHaveCount(0);
  await watch(page);
  await expect(page.getByTestId("microscope-caption")).toContainText("7/7.");
  await next(page); // "How to move": the last page (no Haste Lab hint and no Reality Card any more: instructor's notes, 2026-11-23)
  await expect(page.getByTestId("sequence-panel")).toContainText("computers open straight away");
  await expect(page.getByTestId("sequence-panel")).not.toContainText(/Haste Lab|Reality Card/);
  await page.getByTestId("seq-finish").click();

  expect(await api(page, "window.__TTT__.text()")).toContain("tubes=none");
  expect(await api(page, "window.__TTT__.state().players.you.parts")).toEqual(["docking_vega:brief"]);
  await expect.poll(() => api(page, "window.__TTT__.text()")).toContain("objective=board"); // now the tubes
  await api(page, "window.__TTT__.goto('briefing')");
  await api(page, "window.__TTT__.open('board')");
  // the tube split is fixed (instructor's decision, 2026-11-24, ADR-0014): one page, with no question about the
  // batch effect, no board to click and no decision
  const table = page.getByTestId("sequence-panel");
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 1");
  await expect(table).toContainText("Kit A for tubes 1, 3, 5 and 7");
  await expect(table).toContainText("Kit B for tubes 2, 4, 6 and 8");
  await expect(table).not.toContainText(/batch|differs|Lock the design|pipette/i);
  await expect(page.locator("[data-testid=allocation], [data-testid^='option-'], [data-testid^='decision-'], [data-testid^='tube-']")).toHaveCount(0);
  await shot(page, "11-sample-table");
  await page.getByTestId("seq-finish").click();
  const text = (await api(page, "window.__TTT__.text()")) as string;
  expect(text).toContain("checkpoints=alloc");
  expect(text).toContain("objective=liga"); // the open-plan lab points to the next station
  await expect.poll(() => api(page, "window.__TTT__.text()")).toContain("tubes=8");
  await shot(page, "11b-eight-tube-rack");
  expect(errors).toEqual([]);
});

test("a jump to the sample table starts after Dr. Vega's talk: the tubes open at once", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "alloc");
  expect(await api(page, "window.__TTT__.state().players.you.parts")).toEqual(["docking_vega:brief"]);
  await expect.poll(() => api(page, "window.__TTT__.text()")).toContain("objective=board");
  await api(page, "window.__TTT__.open('board')");
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 1");
  await page.getByTestId("seq-finish").click();
  expect(await api(page, "window.__TTT__.text()")).toContain("checkpoints=alloc");
  expect(errors).toEqual([]);
});

test("Act I: library prep and PCR are shown in dialogue and Microscope scenes; there is no bench exercise (ADR-0013)", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "ligation");
  await api(page, "window.__TTT__.open('liga')");
  // no RIN question any more (instructor's decision, 2026-11-24, ADR-0014)
  await expect(page.getByTestId("sequence-panel")).not.toContainText(/RIN|integrity/);
  await next(page, 2); // "Catching the messenger RNA", then its scene
  await expect(page.locator("[data-testid^='decision-']")).toHaveCount(0);
  const capture = page.getByTestId("microscope-polya");
  await expect(capture).toBeVisible();
  await expect(page.locator("[data-testid^='bench']")).toHaveCount(0);
  await expect(page.getByTestId("seq-next")).toBeDisabled(); // a scene is followed to its end
  const bonds = capture.locator(".pairs");
  await expect(bonds).toHaveCSS("opacity", "0");
  await capture.getByTestId("microscope-next").click();
  await expect(bonds).toHaveCSS("opacity", "1");
  // the tail is written in As and the bead's oligo-dT in Ts (instructor's note, 2026-11-24); each bond joins an A to
  // the T on the same row (distances in units of the 960 × 360 stage)
  const geometry = await capture.locator("svg").evaluate((svg) => {
    const inv = (svg as SVGSVGElement).getScreenCTM()!.inverse();
    const box = (el: Element) => {
      const b = el.getBoundingClientRect();
      const a = new DOMPoint(b.left, b.top).matrixTransform(inv);
      const z = new DOMPoint(b.right, b.bottom).matrixTransform(inv);
      return { x0: a.x, x1: z.x, y: (a.y + z.y) / 2, text: el.textContent ?? "" };
    };
    const as = Array.from(svg.querySelectorAll(".polya-tail text"), box);
    const ts = Array.from(svg.querySelectorAll(".polya-oligo text"), box);
    const links = Array.from(svg.querySelectorAll(".pairs > line"), box);
    const beside = (gap: number) => gap > -2 && gap < 6;
    return {
      tail: as.map((a) => a.text).join(""),
      oligo: ts.map((t) => t.text).join(""),
      links: links.length,
      connected: links.filter((l) => as.some((a) => Math.abs(a.y - l.y) < 2.5 && beside(l.x0 - a.x1)) && ts.some((t) => Math.abs(t.y - l.y) < 2.5 && beside(t.x0 - l.x1))).length,
      // the tail's backbone continues the body's: the join starts where the body ends and runs straight down
      joins: Array.from(svg.querySelectorAll<SVGPathElement>(".polya-join"), (j) => Math.round(j.getBBox().width * 10) / 10),
    };
  });
  expect(geometry.tail).toBe("A".repeat(15)); // three mRNAs, five letters each
  expect(geometry.oligo).toBe("T".repeat(15));
  expect({ links: geometry.links, connected: geometry.connected }).toEqual({ links: 15, connected: 15 });
  expect(geometry.joins).toHaveLength(3);
  for (const w of geometry.joins) expect(w).toBeLessThan(2);
  await watch(page);
  await expect(page.getByTestId("microscope-caption")).toContainText("5/5.");
  await expect(bonds).toHaveCSS("opacity", "0");
  await shot(page, "12-library-polya");
  await next(page, 2); // "Fragment and copy", then its scene
  await expect(page.getByTestId("microscope-cdna")).toBeVisible();
  await watch(page);
  await next(page, 2); // "A meets T" ("Which strand?" was removed, ADR-0018), then the ligation scene
  await expect(page.getByTestId("microscope-ligation")).toBeVisible();
  await watch(page);
  await expect(page.getByTestId("microscope-caption")).toContainText("5/5.");
  await shot(page, "13-library-ligation");
  await next(page);
  await page.getByTestId("option-0").click(); // what the adapters carry
  await page.getByTestId("seq-finish").click();
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=alloc,ligation /);
  // Polly: one scene and one decision
  await api(page, "window.__TTT__.open('polly')");
  await next(page);
  const pcr = page.getByTestId("microscope-pcr");
  const pcrStep = pcr.getByTestId("microscope-next");
  await expect(pcr).toBeVisible();
  for (const primer of [".prim5", ".prim7"]) await expect(pcr.locator(primer)).toHaveCSS("opacity", "0");
  await expect(pcr.locator(".pcr-extension").first()).toHaveCSS("opacity", "0");
  await pcrStep.click();
  for (const primer of [".prim5", ".prim7"]) await expect(pcr.locator(primer)).toHaveCSS("opacity", "1");
  await expect(pcr.locator(".pcr-extension").first()).toHaveCSS("opacity", "0");
  await expect(pcr.locator(".pcr-extension").last()).toHaveCSS("opacity", "0");
  await pcrStep.click();
  await pcrStep.click();
  await expect(pcr.locator(".pcr-total-5")).toHaveCSS("opacity", "1", { timeout: 12_000 });
  await expect(pcr.locator(".pcr-total-5")).toHaveText("32 molecules");
  const totals = await pcr.locator(".pcr-population").evaluateAll((populations) => populations.map((population) =>
    population.querySelectorAll(".pcr-molecule").length));
  expect(totals).toEqual([1, 2, 4, 8, 16, 32]);
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await pcrStep.click();
  await expect(pcr.locator(".pcr-ratio").last()).toHaveCSS("opacity", "1");
  await expect(pcr.locator(".pcr-ratio-value")).toHaveText(["8 ÷ 2 = 4×", "32 ÷ 8 = 4×"]);
  await expect(pcr.locator(".pcr-gene-count")).toHaveText(["2 copies", "8 copies", "8 copies", "32 copies"]);
  await expect(pcr.getByTestId("microscope-caption")).toContainText("Real fragments can amplify at different rates.");
  await next(page);
  // the question after the scene: does the ratio between the two samples change during PCR?
  await page.getByTestId("option-0").click(); // "far more than 3 times": the difference grows, the ratio does not
  await expect(page.locator(".feedback")).toContainText("still 3 times 20");
  await page.getByTestId("option-1").click(); // the ratio stays at 3
  await expect(page.locator(".feedback")).toContainText("the ratio stays the same");
  await shot(page, "13a-pcr-question");
  await next(page); // "How many cycles?": what the removed decision used to say
  await shot(page, "13b-pcr-cycles");
  await page.getByTestId("seq-finish").click();
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=alloc,ligation,pcr /);
  expect(errors).toEqual([]);
});

test("Act II: FastQC run by hand lights the Conduit and opens the Trimming Mill door", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "qc");
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=1000000000 .*drive=raw .*cart=off/);
  // the computer is locked until Phred has explained the task (ADR-0013): no dialogue comes from the computer itself
  await api(page, "window.__TTT__.open('qc_console')");
  await expect(page.locator(".toast")).toContainText("This computer is locked. Phred explains the task first");
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
  expect(await api(page, "window.__TTT__.text()")).toContain("objective=phred");
  await api(page, "window.__TTT__.open('phred')");
  // Phred first turns line 4 of a FASTQ record into numbers (instructor, 2026-11-27): a page, the table, two questions
  await expect(page.getByTestId("sequence-panel")).toContainText("A number in every character");
  await expect(page.getByTestId("sequence-panel")).toContainText("Subtract 33 and you have Q");
  await next(page); // the table, computed from the first read of tube 1 (F-FASTQ-005)
  await expect(page.getByTestId("guide-guide_phred")).toBeVisible();
  await expect(page.getByTestId("guide-guide_phred").locator("table tr")).toHaveCount(7);
  await expect(page.getByTestId("guide-guide_phred")).toContainText("about 1 in 2,500");
  // the whole table is above the fold at 1280 × 720: its last row ends above the panel's buttons
  const lastRow = await page.getByTestId("guide-guide_phred").locator("table tr").last().boundingBox();
  const buttons = await page.getByTestId("seq-next").boundingBox();
  expect(lastRow!.y + lastRow!.height).toBeLessThan(buttons!.y);
  await expect(page.locator(".toast")).toHaveCount(0, { timeout: 6000 }); // the "locked" toast from above has gone
  await shot(page, "13c-phred-table");
  await next(page); // the question that was Dr. Vega's: 'F' is Q37
  await expect(page.locator(".bubble")).toContainText("the quality character 'F', ASCII code 70");
  await page.getByTestId("option-0").click(); // Q70: the offset was forgotten
  await expect(page.locator(".feedback")).toContainText("Subtract 33");
  await page.getByTestId("option-1").click();
  await expect(page.locator(".feedback")).toContainText("about 1 wrong base in 5,000");
  await shot(page, "13d-phred-q37");
  await next(page); // the question that was the Lumen's: Q30 is 1 error in 1,000
  await expect(page.locator(".bubble")).toContainText("A base has quality Q30");
  await page.getByTestId("option-1").click(); // 1 in 30: the scale is not linear
  await expect(page.locator(".feedback")).toContainText("not linear");
  await page.getByTestId("option-2").click();
  await expect(page.locator(".feedback")).toContainText("Q30 1 in 1,000");
  await shot(page, "13e-phred-q30");
  await next(page); // "I only ever pressed the button": FastQC sums the characters up
  await expect(page.getByTestId("sequence-panel")).toContainText("position by position");
  await next(page, 1); // the illustrated guide: its pages must be turned before going on
  await expect(page.getByTestId("guide-guide_fastqc")).toBeVisible();
  await expect(page.getByTestId("seq-finish")).toBeDisabled();
  for (let i = 0; i < 3; i++) await page.getByTestId("guide-next").click();
  await page.getByTestId("seq-finish").click();
  await expect(page.locator(".toast").last()).toContainText("Now use QC Observatory console");
  expect(await api(page, "window.__TTT__.text()")).toContain("objective=qc_console");
  // the computer opens its terminal at once: one page, no dialogue before it
  await api(page, "window.__TTT__.open('qc_console')");
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 1");
  await expect(page.getByTestId("terminal")).toBeVisible();
  await expectToastClearOfPanel(page, "14a-toast-over-console"); // "Now use …" is still up over the wide panel
  await expect(page.getByTestId("provenance-note")).toHaveCount(0); // one disclaimer, on the title screen
  await page.waitForTimeout(300);
  const term = (cmd: string) => page.evaluate((c) => (window as any).__TTT_TERM__(c), cmd);
  // a command that does not meet the requirements is not run; each unmet requirement is named
  await term("fastqc raw_reads/HM27_sensitive_rep1_1.fastq.gz");
  await expect(page.getByTestId("req-fastqc.reads")).toHaveClass(/bad/);
  await expect(page.getByTestId("req-fastqc.outdir")).toHaveClass(/bad/);
  await expect(page.locator(".xterm-rows")).toContainText("Check both read files of the practice slice");
  await shot(page, "14-fastqc-requirements");
  // the right command fails like the real FastQC until the folder exists
  const good = "fastqc --outdir qc raw_reads/*"; // no --threads needed; the shell expands raw_reads/* to the two files
  await term(good);
  await expect(page.locator(".xterm-rows")).toContainText("Specified output directory 'qc' does not exist");
  await term("mkdir qc");
  await term(good);
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
  // nothing is added after FastQC's own output (instructor's note, 2026-11-24) but Phred's repeat of the command on
  // the full files of all eight tubes (ADR-0020, ADR-0021): the list on the right shows the station is done, and the
  // Conduit lights up only after Phred's questions
  await expect.poll(() => termText(page)).toMatch(/Phred ran your command on the full files of all 8 tubes[\s\S]*trainee@helix:~\$\s*$/);
  const all = await termText(page);
  for (const never of ["Every requirement of this station is met", "Conduit lights up", "FastQC wrote two reports"]) expect(all).not.toContain(never);
  const lines = all.split("\n").map((l) => l.trim()).filter(Boolean);
  const own = lines.indexOf("Analysis complete for HM27_sensitive_rep1_2.fastq.gz"); // the trainee's run comes first
  expect(own).toBeGreaterThan(0);
  expect(lines[own + 1]).toMatch(/^Phred: /);
  expect(lines.filter((l) => /^── tube \d · /.test(l))).toHaveLength(8);
  expect(lines.at(-2)).toMatch(/^◆ Phred ran your command on the full files of all 8 tubes\. .* stay in qc\. Look: ls full\/qc$/);
  expect(lines.at(-1)).toMatch(/^trainee@helix:~\$/);
  await shot(page, "15-fastqc-by-hand");
  // the step is done: Esc leaves the terminal for Finish, not for Close (playtest 2026-11-26)
  await page.getByTestId("terminal").click();
  await page.keyboard.press("Escape");
  expect(await api(page, "document.activeElement?.getAttribute('data-testid')")).toBe("seq-finish");
  // the work is done: back to Phred, who shows how to read a report before the real ones
  await page.getByTestId("seq-finish").click();
  await expect(page.locator(".toast").last()).toContainText("Tell Phred what you found");
  expect(await api(page, "window.__TTT__.text()")).toMatch(/objective=phred/);
  expect(await api(page, "window.__TTT__.text()")).not.toMatch(/checkpoints=\S*qc/); // the questions still stand before the door
  await api(page, "window.__TTT__.open('phred')");
  // first why the command was repeated on the full files of all tubes (ADR-0020, ADR-0021)
  await expect(page.getByTestId("sequence-panel")).toContainText("Once on a slice, then on all");
  await expectToastClearOfPanel(page, "15a-toast-over-dialogue"); // "Tell Phred …" over the narrower dialogue panel
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("How to read it");
  await next(page);
  await expect(page.getByTestId("microscope-qc_report")).toBeVisible();
  await expect(page.getByTestId("microscope-qc_report")).toContainText("Per base sequence quality");
  await watch(page);
  await page.waitForTimeout(600);
  await shot(page, "16-fastqc");
  await page.getByTestId("seq-close").click();
  // a revisit: the computer opens its terminal again, straight away
  await api(page, "window.__TTT__.open('qc_console')");
  await expect(page.getByTestId("terminal")).toBeVisible();
  await page.getByTestId("seq-close").click();
  expect(errors).toEqual([]);
});

test("Act IV: the Sieve by hand (real R output) writes the table DESeq2 fits and the list the enrichment compares with", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "filter");
  await api(page, "window.__TTT__.open('npc_tally')");
  // ADR-0028: the Sieve comes after the first launch and its report
  await expect(page.getByTestId("sequence-panel")).toContainText("the count table from your nf-core/rnaseq run, without tube 6");
  await next(page);
  const table = page.getByTestId("count-table");
  await expect(table.getByTestId("ct-group-sensitive")).toHaveAttribute("colspan", "3");
  await expect(table.getByTestId("ct-group-resistant")).toHaveAttribute("colspan", "4");
  await expect(table.locator('[data-gene="NPY"] .ct-n')).toHaveText(["1", "2", "0", "0", "0", "0", "0"]);
  await next(page);
  await page.getByTestId("option-0").click(); // a few reads in seven tubes carry almost no information
  await next(page);
  await expect(page.locator('.crawl strong em')).toHaveText(["s", "a", "a", "s"]); // the rule's two numbers, in bold italic
  await next(page); // the Sieve's console
  const script = "scripts/00_filter.R";
  await expect.poll(async () => { await term(page, "ls scripts"); return screenText(page).innerText(); }).toContain("00_filter.R");
  // the pipeline's defaults (1 and 1) are not the Sieve's rule: nothing runs
  await editFile(page, script, fillScript("00_filter.R", ["1", "1"]));
  await term(page, `Rscript ${script}`);
  await expect(page.getByTestId("req-filt.abund")).toHaveClass(/bad/);
  await expect(page.getByTestId("req-filt.samples")).toHaveClass(/bad/);
  // the rule: the real run on the class's whole count table (ADR-0018, "Science review")
  await term(page, "clear");
  await editFile(page, script, fillScript("00_filter.R", ["10", "3"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText(new RegExp(`Genes in the table:\\s+${PACK.filter.n_table}`));
  await expect(screenText(page)).toContainText(new RegExp(`Genes kept:\\s+${PACK.filter.n_kept}`));
  await expect(page.getByTestId("req-step-filter.keep")).toHaveClass(/done/);
  // DESeq2 fits exactly these genes, and they are the enrichment's background
  expect(NONZERO("line_batch_condition")).toContain(`out of ${PACK.filter.n_kept} `);
  expect(PACK.designs.line_batch_condition.console.enrich.up.n_tested).toBe(PACK.filter.n_kept);
  await term(page, "clear");
  await term(page, "wc -l de/kept_genes.txt");
  await expect(screenText(page)).toContainText(`${PACK.filter.n_kept} de/kept_genes.txt`);
  // the files' real first rows, in the table's order: a gene the Sieve dropped is in its input, not in its output
  const ids = (head: string[]) => head.slice(1).map((l) => l.split("\t")[0]!);
  const dropped = ids(PACK.filter.table_head).find((id) => !ids(PACK.filter.filtered_head).includes(id));
  expect(dropped).toBeTruthy();
  await term(page, "head -7 de/gene_counts.tsv");
  await expect(screenText(page)).toContainText(dropped!);
  await term(page, "clear");
  await term(page, "head -7 de/filtered_counts.tsv");
  await expect(screenText(page)).toContainText(ids(PACK.filter.filtered_head)[0]!);
  await expect(screenText(page)).not.toContainText(dropped!);
  await shot(page, "16-sieve-by-hand");
  expect(errors).toEqual([]);
});

test("A blocked tube split fixture reproduces DESeq2's rank deficiency error", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "design");
  await api(page, "window.__TTT__.loadTubeSplit(240)");
  expect(await api(page, "window.__TTT__.state().allocation.lockedMask")).toBe(240);
  await api(page, "window.__TTT__.open('npc_oracle')");
  await oracleBrief(page);
  const script = "scripts/01_deseq2.R";
  await expect.poll(async () => { await term(page, "ls scripts"); return screenText(page).innerText(); }).toContain("01_deseq2.R");
  // cell line and kit: in this tube split one can be worked out from the other: DESeq2's real error
  await term(page, "clear");
  await editFile(page, script, fillScript("01_deseq2.R", ["~ line + batch + condition", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText("the model matrix is not full rank");
  await expect(screenText(page)).toContainText("Execution halted");
  await shot(page, "17-deseq-error");
  expect(errors).toEqual([]);
});

test("Act IV: DESeq2 by hand with the game's tube split (a script with blanks, real R output), then the volcano script", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await trackErrors(page);
  await jumpTo(page, "design");
  expect(await api(page, "window.__TTT__.state().allocation.lockedMask")).toBe(170); // the game's tube split (ADR-0014)
  await api(page, "window.__TTT__.open('npc_oracle')");
  await oracleBrief(page);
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
  // a weaker design is refused (ADR-0024): nothing runs, and the requirement says what is missing
  await term(page, "clear");
  await editFile(page, script, fillScript("01_deseq2.R", ["~ line + condition", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(page.getByTestId("req-fit.design")).toHaveClass(/bad/);
  await expect(screenText(page)).toContainText("Not run");
  await expect(page.getByTestId("req-step-deseq.fit")).not.toHaveClass(/done/);
  // the design that describes the experiment, in any order: the real summary, then the four designs compared
  await term(page, "clear");
  await editFile(page, script, fillScript("01_deseq2.R", ["~ batch + line + condition", "resistant", "sensitive"]));
  await term(page, `Rscript ${script}`);
  await expect(screenText(page)).toContainText(NONZERO("line_batch_condition"));
  await expect(page.getByTestId("req-step-deseq.fit")).toHaveClass(/done/);
  await expect(screenText(page)).toContainText("de/deseq2_results.csv now holds the result of ~ line + batch + condition");
  await expect(screenText(page)).toContainText("with each design the sample table allows");
  for (const key of ["condition", "line_condition", "batch_condition", "line_batch_condition"] as const) {
    const formula = `~ ${key.split("_").join(" \\+ ")}`;
    await expect(screenText(page)).toContainText(new RegExp(`${formula}\\s+${N_SIG(key).toLocaleString("en")} genes`));
  }
  await expect(screenText(page)).toContainText("← yours");
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met");
  await shot(page, "18-deseq-by-hand");
  await term(page, "clear");
  await term(page, "head -n 2 de/deseq2_results.csv");
  await expect(screenText(page)).toContainText("log2FoldChange");
  expect(await api(page, "(() => { const g = window.__TTT__.state(); return g.players[g.humanId].choices.design; })()")).toBe("line_batch_condition");
  await next(page); // back to the Oracle: reading summary(res)
  await next(page, 2); // genes set aside, then the question about the designs
  await page.getByTestId("option-0").click();
  await page.getByTestId("seq-finish").click();
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=\S*design/);

  // ---- the cut-offs and the volcano plot, by hand (ADR-0019: the FDR is taught here, no FDR Gate)
  await api(page, "window.__TTT__.open('npc_vega_volcano')");
  await expect(page.getByTestId("sequence-panel")).toContainText("null hypothesis");
  await next(page, 3); // one gene's test, its p-value, then thousands of tests at once
  await expect(page.getByTestId("microscope-fdr")).toBeVisible();
  await expect(page.getByTestId("microscope-fdr")).toContainText("400 dots = 20,000 genes, one test each");
  await page.locator(".scope-controls input[type=range]").fill("1000");
  await next(page);
  await page.getByTestId("option-1").click(); // about 500 of 10,000 tests pass p < 0.05 by chance (not the scene's 20,000)
  await next(page);
  await page.getByTestId("option-0").click(); // about 10 of 200 may be false; padj does not say which
  await next(page, 2); // "How much did it change?", then fold change and log2
  const fold = page.getByTestId("microscope-foldchange");
  await expect(fold).toBeVisible();
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await watch(page);
  await expect(fold).toContainText("Gene A");
  await expect(fold).not.toContainText("EGFR");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("differential_max_qval");
  await expect(page.getByTestId("sequence-panel")).toContainText("differential_min_fold_change");
  await next(page, 2); // "Effect size meets evidence", then the volcano scene
  // the volcano scene: every player watches it (one route, ADR-0018), before drawing their own plot; the three
  // genes keep their letters until the Command Deck names them
  await expect(page.getByTestId("microscope-volcano")).toBeVisible();
  await watch(page);
  await expect(page.getByTestId("microscope-volcano")).toContainText("Gene A");
  await expect(page.getByTestId("microscope-volcano")).not.toContainText("EGFR");
  await next(page); // the guide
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
  // like the trainee's ggplot: no gene names, Ensembl IDs on hover (the names come on the Command Deck)
  await expect(page.getByTestId("chart-volcano")).toHaveAttribute("data-named", "false");
  await page.waitForTimeout(800);
  await shot(page, "19-volcano");
  await page.getByTestId("plot-close").click();
  await next(page);
  await expect(page.getByTestId("option-0")).toContainText("Example 1");
  await page.getByTestId("option-0").click();
  await next(page);
  // the genes get their names later, from the full run on the Command Deck (ADR-0019)
  await expect(page.getByTestId("sequence-panel")).toContainText("From a plot to a list");
  await expect(page.getByTestId("sequence-panel")).not.toContainText("Gene A is EGFR");
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(300);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=\S*volcano next=enrich/);
  expect(errors).toEqual([]);
});

test("Act IV: enrichment by hand opens the Launch Bay hatch", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await trackErrors(page);
  await jumpTo(page, "enrich");
  await api(page, "window.__TTT__.open('npc_vega_pathways')");
  await next(page);
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("guide-slide")).toContainText(/breaking down fatty acids/i);
  await expect(page.getByTestId("guide-slide")).toContainText("Genes with higher RNA levels");
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("guide-slide")).toContainText("RNA evidence, not pathway activity");
  await expect(page.getByTestId("guide-slide")).toContainText("signaling pathway");
  await shot(page, "52a-enrichment-pathway-example");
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
  await page.getByTestId("option-0").click(); // the genes this experiment could detect as background
  await next(page);
  await page.getByTestId("option-0").click(); // Process A: many genes, a clear excess and strong evidence
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(300);
  // every step has been run by hand: the next stop is the Launch Bay's automated
  // differential analysis (ADR-0019; `auto` now comes right after Salmon Run, ADR-0028)
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=.*enrich next=autode\b/);
  expect(errors).toEqual([]);
});

test("Command Deck: nf-core/differentialabundance from a contrasts file and a params file, then the full results", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await trackErrors(page);
  await jumpTo(page, "autode");
  await api(page, "window.__TTT__.open('npc_vega_de')");
  await next(page);
  await readGuide(page);
  await next(page);
  const LAUNCH = "nextflow run nf-core/differentialabundance -r 2.0.0 -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml";
  // the class's count table loads in the background; until it has, the console asks to try again.
  // termText, not the visible rows: this line is wider than the terminal and wraps
  await expect
    .poll(async () => {
      await term(page, LAUNCH);
      return termText(page);
    }, { timeout: 15000 })
    .toContain("still has blanks (____) for: contrasts, matrix, gtf, filtering_min_abundance, filtering_min_samples");
  const params = (abundance: number, samples: number) =>
    ["study_name: hxs6014_resistance", "input: de/samples.csv", "contrasts: contrasts.csv", "matrix: results/star_salmon/salmon.merged.gene_counts.tsv", "feature_length_matrix: results/star_salmon/salmon.merged.gene_lengths.tsv", "gtf: genome/gencode.v50.annotation.gtf", `filtering_min_abundance: ${abundance}`, `filtering_min_samples: ${samples}`, "outdir: results_de", "gprofiler2_organism: hsapiens"].join("\n");
  // the pipeline filters with the rule of the Sieve (00_filter.R: 10 reads in at least 3 samples; ADR-0018), not its own defaults (1 and 1)
  await editFile(page, "de_params.yaml", params(1, 1));
  await term(page, "clear");
  await editFile(page, "contrasts.csv", "id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,line;batch\n");
  await term(page, "clear");
  await term(page, LAUNCH);
  await expect.poll(() => termText(page)).toContain("Give the pipeline the rule you ran at the Sieve");
  expect(await termText(page)).not.toContain("Pipeline completed");
  await editFile(page, "de_params.yaml", params(10, 3));
  await term(page, "clear");
  await editFile(page, "contrasts.csv", "id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,resistant,sensitive,line;batch\n");
  await expect(screenText(page)).toContainText("reference and target are swapped");
  // one design only (ADR-0024): without the kit, the file is refused when saved and at the launch
  await editFile(page, "contrasts.csv", "id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,line\n");
  await expect(screenText(page)).toContainText("This contrasts file describes ~ line + condition. Write the design you ran at the Oracle");
  await term(page, "clear");
  await term(page, LAUNCH);
  await expect(screenText(page)).toContainText("This contrasts file describes ~ line + condition");
  await expect(screenText(page)).not.toContainText("Pipeline completed");
  await term(page, "clear");
  await editFile(page, "contrasts.csv", "id,variable,reference,target,blocking\ncondition_resistant_vs_sensitive,condition,sensitive,resistant,line;batch\n");
  await expect(screenText(page)).toContainText("describes the model ~ line + batch + condition, resistant against sensitive");
  await term(page, "clear");
  await term(page, "nextflow run nf-core/differentialabundance -profile rnaseq_deseq2_gprofiler2,docker -params-file de_params.yaml");
  await expect(screenText(page)).toContainText("Pin the release");
  await term(page, LAUNCH);
  // the recorded run (ADR-0024, decision 5): its "Outputs:" block pushes the process lines off the visible rows
  await expect.poll(() => termText(page), { timeout: 60000 }).toContain("Succeeded   : 13");
  const run = await termText(page);
  expect(run).toContain("Pipeline completed successfully");
  expect(run).toContain("GPROFILER2_GOST (condition_resistant_vs_sensitive_hxs6014_resistance)");
  expect(run).toContain("DESEQ2_DIFFERENTIAL (condition_resistant_vs_sensitive_hxs6014_resistance)");
  // the "Outputs:" lines are cut at the terminal width (instructor, 2026-11-26): none wraps
  const cols = (await page.evaluate(() => (window as any).__TTT_TERM_COLS__())) as number;
  const outputs = run.slice(run.indexOf("Outputs:"), run.indexOf("Completed at:")).split("\n");
  expect(outputs.some((l) => l.endsWith("…"))).toBe(true);
  for (const l of outputs) expect(l.length, l).toBeLessThan(cols);
  await shot(page, "54-differentialabundance");
  await term(page, "clear");
  await term(page, "ls results_de/tables/gprofiler2/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance");
  expect(await termText(page)).toContain("condition_resistant_vs_sensitive_hxs6014_resistance.gprofiler2.all_enriched_pathways.tsv");
  await shot(page, "54c-differentialabundance-results");
  // the pipeline's DESeq2 table and volcano plot show the trainee's by-hand results (instructor, 2026-11-26; issue #5)
  const outDir = "results_de/tables/differential/rnaseq_deseq2_gprofiler2";
  await term(page, "clear");
  await term(page, `head -3 ${outDir}/condition_resistant_vs_sensitive_hxs6014_resistance.deseq2.results.tsv`);
  const [geneId, baseMean] = (PACK.designs.line_batch_condition.console.csv_head[1] as string).split(",").map((c) => c.replaceAll('"', ""));
  const table = await termText(page);
  expect(table).toMatch(/gene_id\s+baseMean\s+log2FoldChange\s+lfcSE\s+pvalue\s+padj/);
  expect(table).toContain(geneId);
  expect(table).toContain(baseMean);
  expect(table).not.toContain("not loaded in the game");
  await shot(page, "54d-differentialabundance-deseq2-table");
  await term(page, "clear");
  await term(page, `head -2 ${outDir}/condition_resistant_vs_sensitive_hxs6014_resistance.deseq2.results_filtered.tsv`);
  expect(await termText(page)).toContain((PACK.designs.line_batch_condition.pipeline.filtered_head[1] as string).split(",")[0]!.replaceAll('"', ""));
  await term(page, "open results_de/plots/differential/rnaseq_deseq2_gprofiler2/condition_resistant_vs_sensitive_hxs6014_resistance/png/volcano.png");
  await expect(page.getByTestId("plot-viewer")).toBeVisible();
  await page.getByTestId("plot-close").click();
  await next(page);
  await page.getByTestId("option-0").click();
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(300);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=.*autode next=results/);
  // the right panel lights in the run's order (ADR-0019, decisions 9–10)
  await expect.poll(() => api(page, "window.__TTT__.text()"), { timeout: 10000 }).toMatch(/panels=6\/4 cartridge=docked/);
  await shot(page, "54b-command-deck-panels");

  // ---- the full results, read on the Command Deck (ADR-0019)
  await api(page, "window.__TTT__.open('results_screen')");
  await expect(page.getByTestId("sequence-panel")).toContainText("Where these results come from");
  await expect(page.getByTestId("sequence-panel")).toContainText("your by-hand DESeq2 results for the seven tubes");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("Gene A is EGFR, Gene B is SDHB and Gene C is PMEL");
  await next(page, 2);
  await expect(page.getByTestId("controls")).toBeVisible();
  // the genes to find: the EGFR bypass up, the pigment genes down
  for (const gene of ["EGFR", "EREG", "HBEGF", "AXL", "SOX10", "MITF", "PMEL"]) await expect(page.getByTestId("controls").locator("table")).toContainText(gene);
  await expect(page.getByTestId("controls")).not.toContainText(/DUSP1|dexamethasone|airway/);
  expect(errors).toEqual([]);
});

test("Command Deck: the ending and the Master Launch Key", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "launchkey");
  await expect(page.getByTestId("council")).toHaveCount(0);
  await api(page, "window.__TTT__.open('npc_vega_finale')");
  // the story's ending: the bypass, the second drug, then Dr. Vega says what is invented and what is real
  await expect(page.getByTestId("sequence-panel")).toContainText("RNA alone cannot prove it");
  await shot(page, "20-finale");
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
  await expect(page.getByTestId("sequence-panel")).toContainText("What is invented, what is real");
  await shot(page, "20c-what-is-real");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("resistance can still develop");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("Those files are the Master Launch Key");
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(300);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=\S*launchkey/);
  expect(errors).toEqual([]);
});
