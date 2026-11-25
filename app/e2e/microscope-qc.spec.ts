import { expect, test } from "./fixtures";

/**
 * "How to read a FastQC report", step 3 (instructor's note, 2026-11-24: "the boxes are too tiny and I don't understand
 * where the white line is supposed to be"). An example box beside the plot names each part, and the plot says in words
 * what this file's own boxes look like. Since commit fed2aeb (realistic qualities) the practice file's boxes are high at
 * the start and wider towards the 3′ end; before, they were flat at Q37 with no white line.
 * All distances are in units of the 960 × 360 stage.
 */
test("FastQC report scene: an example box names the box, the white line, the median and the mean; the plot describes this file's boxes", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scenes.html?scene=qc_report&rm=1");
  const scene = page.getByTestId("microscope-qc_report");
  const caption = scene.getByTestId("microscope-caption");
  await expect(caption).toHaveText(/^1\/5\./);
  await scene.getByTestId("microscope-next").click();
  await scene.getByTestId("microscope-next").click();
  await expect(caption).toHaveText(/^3\/5\./);
  await expect(scene.locator(".qc-boxes")).toHaveCSS("opacity", "1");

  const key = scene.locator(".qc-box-key");
  for (const name of ["an example box (not this file)", "white line:", "red line:", "blue line:", "yellow box:"]) await expect(key).toContainText(name);
  // this file is named on its own boxes, with what they show (realistic qualities since fed2aeb)
  await expect(scene.locator(".qc-flat")).toHaveCSS("opacity", "1");
  await expect(scene.locator(".qc-flat")).toContainText("wider towards the 3′ end");
  // the quality zones keep their names while the boxes are shown: colour is not the only cue
  await expect(scene.locator(".qc-bands")).toHaveCSS("opacity", "1");

  const m = await scene.evaluate((root) => {
    const svg = root.querySelector("svg")!;
    const inv = svg.getScreenCTM()!.inverse();
    const box = (sel: string) => {
      const b = root.querySelector(sel)!.getBoundingClientRect();
      const a = new DOMPoint(b.left, b.top).matrixTransform(inv);
      const z = new DOMPoint(b.right, b.bottom).matrixTransform(inv);
      return { x0: a.x, y0: a.y, x1: z.x, y1: z.y, h: z.y - a.y, w: z.x - a.x };
    };
    const texts = Array.from(root.querySelectorAll(".qc-box-key text")).map((t) => {
      const b = t.getBoundingClientRect();
      return { text: t.textContent ?? "", x0: new DOMPoint(b.left, b.top).matrixTransform(inv).x, x1: new DOMPoint(b.right, b.bottom).matrixTransform(inv).x, size: parseFloat(getComputedStyle(t).fontSize) };
    });
    return { panel: box(".qc-box-key > rect"), plot: box(".qc-plot > rect:last-of-type"), line: box(".qc-an-line"), yellow: box(".qc-an-box"), median: box(".qc-an-median"), texts };
  });
  // the example is large enough to read: a tall box, and a white line that sticks out above and below it
  expect(m.yellow.h).toBeGreaterThan(60);
  expect(m.yellow.w).toBeGreaterThan(24);
  expect(m.line.y0).toBeLessThan(m.yellow.y0 - 12);
  expect(m.line.y1).toBeGreaterThan(m.yellow.y1 + 12);
  expect(m.median.y0).toBeGreaterThan(m.yellow.y0);
  expect(m.median.y1).toBeLessThan(m.yellow.y1);
  // the example is outside the plot: its heights cannot be read on the quality axis
  expect(m.panel.x1).toBeLessThan(m.plot.x0);
  // every name is inside the example's panel (a title, and two lines for each of the four parts)
  expect(m.texts.length).toBe(9);
  for (const t of m.texts) {
    expect(t.x0, `"${t.text}" starts inside the panel`).toBeGreaterThan(m.panel.x0);
    expect(t.x1, `"${t.text}" ends inside the panel`).toBeLessThan(m.panel.x1);
  }

  // step 4: the example leaves, this file keeps a short name, the poor run comes
  await scene.getByTestId("microscope-next").click();
  await expect(caption).toHaveText(/^4\/5\./);
  await expect(key).toHaveCSS("opacity", "0");
  await expect(scene.locator(".qc-flat")).toHaveCSS("opacity", "0");
  await expect(scene.locator(".qc-yours")).toHaveCSS("opacity", "1");
  await expect(scene.locator(".qc-poor")).toHaveCSS("opacity", "1");
  expect(errors).toEqual([]);
});
