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
