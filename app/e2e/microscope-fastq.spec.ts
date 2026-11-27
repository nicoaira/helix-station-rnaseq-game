import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures";

/**
 * FASTQ anatomy ("Inside a FASTQ file"): the four row labels (① name … ④ quality) sit left of the record and are
 * right-aligned to it. They were cut by the left edge of the stage (instructor's screenshot, 2026-11-24).
 * All distances are in units of the 960 × 360 stage.
 */
test("FASTQ scene: the row labels and the record lie inside the stage", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scenes.html?scene=fastq&rm=1");
  const scene = page.getByTestId("microscope-fastq");
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^1\//);
  await expect(scene.locator(".num3")).toHaveCSS("opacity", "1");

  const fit = await scene.evaluate((root) => {
    const svg = root.querySelector("svg")!;
    const inv = svg.getScreenCTM()!.inverse();
    const span = (el: Element) => {
      const b = el.getBoundingClientRect();
      return { text: (el.textContent ?? "").slice(0, 24), x0: new DOMPoint(b.left, b.top).matrixTransform(inv).x, x1: new DOMPoint(b.right, b.bottom).matrixTransform(inv).x };
    };
    return { width: svg.viewBox.baseVal.width, labels: Array.from(svg.querySelectorAll(".num")).map(span), lines: Array.from(svg.querySelectorAll(".ln")).map(span) };
  });

  expect(fit.labels.map((l) => l.text)).toEqual(["① name", "② sequence", "③ +", "④ quality"]);
  const margin = 8;
  for (const t of [...fit.labels, ...fit.lines]) {
    expect(t.x0, `"${t.text}" starts inside the stage`).toBeGreaterThanOrEqual(margin);
    expect(t.x1, `"${t.text}" ends inside the stage`).toBeLessThanOrEqual(fit.width - margin);
  }
  // each label ends before the record starts
  const recordLeft = Math.min(...fit.lines.map((l) => l.x0));
  for (const l of fit.labels) expect(l.x1, `"${l.text}" ends left of the record`).toBeLessThan(recordLeft);
  expect(errors).toEqual([]);
});

/**
 * The last step (instructor, 2026-11-27): line 4 holds one quality character per base. The surest and the least sure
 * base of the read are boxed with their quality characters, read from the recorded file; the scene decodes nothing
 * (ASCII − 33 is Phred's lesson in the QC Observatory).
 */
test("FASTQ scene, last step: the quality line, with the surest and the least sure base boxed", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const [, seq, , qual] = readFileSync("packages/content/data/fastq/HM27_sensitive_rep1.kitA_1.head.fastq", "utf8").split("\n");
  const qs = qual!.split("").map((c) => c.charCodeAt(0));
  const best = qs.indexOf(Math.max(...qs));
  const worst = qs.indexOf(Math.min(...qs));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scenes.html?scene=fastq&rm=1");
  const scene = page.getByTestId("microscope-fastq");
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^1\//);
  for (let i = 0; i < 2; i++) await page.getByTestId("microscope-next").click();
  await expect(scene.getByTestId("microscope-caption")).toContainText("3/3.");
  await expect(scene.getByTestId("microscope-caption")).toContainText("one quality character per base");
  await expect(scene.getByTestId("microscope-caption")).not.toContainText(/ASCII|Q\d/);
  await expect(scene.locator(".q4")).toHaveCSS("opacity", "1");
  await expect(scene.locator(".pair-sure")).toHaveCSS("opacity", "1");
  await expect(scene.locator(".pair-sure")).toContainText(`base ${best + 1}, ${seq![best]}: sure`);
  await expect(scene.locator(".pair-unsure")).toContainText(`base ${worst + 1}, ${seq![worst]}: unsure`);
  // the two labels lie on the stage, apart, and are at least 13 units high
  const boxes = await scene.evaluate((root) => {
    const svg = root.querySelector("svg")!;
    const inv = svg.getScreenCTM()!.inverse();
    return Array.from(svg.querySelectorAll(".pair text")).map((el) => {
      const b = el.getBoundingClientRect();
      const a = new DOMPoint(b.left, b.top).matrixTransform(inv);
      const z = new DOMPoint(b.right, b.bottom).matrixTransform(inv);
      return { x0: a.x, x1: z.x, y0: a.y, y1: z.y, size: parseFloat(el.getAttribute("font-size") ?? "0"), width: svg.viewBox.baseVal.width };
    });
  });
  expect(boxes).toHaveLength(2);
  for (const b of boxes) {
    expect(b.x0).toBeGreaterThanOrEqual(8);
    expect(b.x1).toBeLessThanOrEqual(b.width - 8);
    expect(b.size).toBeGreaterThanOrEqual(13);
  }
  const [a, b] = boxes as [(typeof boxes)[0], (typeof boxes)[0]];
  expect(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0, "the two labels do not overlap").toBe(true);
  await page.screenshot({ path: "e2e/artifacts/30b-fastq-quality-line-scene.png" });
  expect(errors).toEqual([]);
});
