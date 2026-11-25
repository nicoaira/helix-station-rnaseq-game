import { expect, test } from "./fixtures";

/**
 * Adapter read-through (the Trim Galore guide), instructor's notes of 2026-11-24:
 * - before the close-up, the usual drawing is repeated right below with a short insert, and the 100 bases read are
 *   marked: they reach into the adapter;
 * - the scissors come down onto the letters where the adapter starts (they flew upwards);
 * - a last step shows the same read as a FASTQ record before and after trimming: in the trimmed file the adapter
 *   bases and their quality characters are gone.
 * Distances are in units of the 960 × 360 stage.
 */
test("Read-through scene: a short insert at the same scale, scissors that come down on the cut, and the read in both files", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/scenes.html?scene=readthrough&rm=0");
  const scene = page.getByTestId("microscope-readthrough");
  const caption = scene.getByTestId("microscope-caption");
  const nextStep = scene.getByTestId("microscope-next");
  await expect(caption).toHaveText(/^1\/5\./);
  await expect(scene.locator(".ruler")).toHaveCSS("opacity", "1");

  // step 2: the second drawing, with the part of the read that lies in the adapter marked
  await nextStep.click();
  await expect(caption).toHaveText(/^2\/5\. A shorter insert\./);
  await expect(scene.locator(".over")).toHaveCSS("opacity", "1");
  const mid = await scene.evaluate((root) => {
    const svg = root.querySelector("svg")!;
    const inv = svg.getScreenCTM()!.inverse();
    const box = (sel: string) => {
      const b = root.querySelector(sel)!.getBoundingClientRect();
      return { x0: new DOMPoint(b.left, b.top).matrixTransform(inv).x, x1: new DOMPoint(b.right, b.bottom).matrixTransform(inv).x, y0: new DOMPoint(b.left, b.top).matrixTransform(inv).y };
    };
    return { read: box(".midline"), longRead: box(".longline"), over: box(".over") };
  });
  expect(Math.abs(mid.read.x1 - mid.read.x0 - (mid.longRead.x1 - mid.longRead.x0))).toBeLessThan(1); // the same 100 bases
  expect(Math.abs(mid.read.x0 - mid.longRead.x0)).toBeLessThan(1); // starting at the same place
  expect(mid.read.y0).toBeGreaterThan(mid.longRead.y0 + 100); // right below the first drawing
  expect(mid.over.x0).toBeGreaterThan(mid.read.x0 + 80); // the marked part starts where the short insert ends …
  expect(Math.abs(mid.over.x1 - mid.read.x1)).toBeLessThan(3); // … and ends where the read ends

  // step 3: the close-up, base by base
  await nextStep.click();
  await expect(caption).toHaveText(/^3\/5\. Seen up close\./);
  await expect(scene.locator("rect.hl")).toHaveCSS("opacity", "1", { timeout: 10_000 });
  await expect(scene.locator(".long")).toHaveCSS("opacity", "0");

  // step 4: the scissors come down, at the first letter of the adapter
  const sampler = await scene.evaluateHandle((root) => {
    const svg = root.querySelector("svg")!;
    const frames: Array<{ y: number; x: number; shown: number }> = [];
    let running = true;
    const tick = () => {
      if (!running) return;
      const inv = svg.getScreenCTM()!.inverse();
      const el = root.querySelector(".scissors")!;
      const b = el.getBoundingClientRect();
      const p = new DOMPoint(b.left + b.width / 2, b.top + b.height / 2).matrixTransform(inv);
      frames.push({ x: p.x, y: p.y, shown: Number(getComputedStyle(el).opacity) });
      requestAnimationFrame(tick);
    };
    tick();
    const firstAdapter = root.querySelector(".ab")!.getBoundingClientRect();
    const letters = { x: new DOMPoint(firstAdapter.left, firstAdapter.top).matrixTransform(svg.getScreenCTM()!.inverse()).x, y: new DOMPoint(firstAdapter.left, (firstAdapter.top + firstAdapter.bottom) / 2).matrixTransform(svg.getScreenCTM()!.inverse()).y };
    return { stop: () => ((running = false), frames), letters };
  });
  await nextStep.click();
  await expect(caption).toHaveText(/^4\/5\. The cut\./);
  await expect(scene.locator(".tr")).toHaveCSS("opacity", "1", { timeout: 10_000 });
  const { frames, letters } = await sampler.evaluate((s) => ({ frames: s.stop(), letters: s.letters }));
  const seen = frames.filter((f) => f.shown > 0.5);
  expect(seen.length).toBeGreaterThan(8);
  const ys = seen.map((f) => f.y);
  expect(Math.max(...ys) - ys[0]!).toBeGreaterThan(35); // they travel down …
  expect(Math.min(...ys)).toBeGreaterThan(ys[0]! - 1); // … and never up
  expect(Math.abs(Math.max(...ys) - letters.y)).toBeLessThan(14); // onto the row of letters
  for (const f of seen) expect(Math.abs(f.x - letters.x)).toBeLessThan(8); // at the first letter of the adapter

  // step 5: the same read in the raw and in the trimmed file
  await nextStep.click();
  await expect(caption).toHaveText(/^5\/5\. In the two files\./);
  await expect(scene.locator(".fq-trimmed")).toHaveCSS("opacity", "1", { timeout: 10_000 });
  await expect(scene.locator(".detail")).toHaveCSS("opacity", "0");
  const raw = (await scene.locator(".fq-raw .fq-seq").textContent())!;
  const trimmed = (await scene.locator(".fq-trimmed .fq-seq").textContent())!;
  expect(trimmed).toMatch(/^[ACGT]{40}$/);
  expect(raw.startsWith(`${trimmed}AGATCGGAAGAGC`)).toBe(true);
  expect(raw.endsWith("…")).toBe(true); // the raw read goes on to base 100
  await expect(scene.locator(".fq-raw .fq-adapter")).toHaveCount(raw.length - 1 - trimmed.length);
  await expect(scene.locator(".fq-trimmed .fq-adapter")).toHaveCount(0);
  expect((await scene.locator(".fq-trimmed .fq-qual").textContent())!.length).toBe(40);
  await expect(scene.locator(".fq-raw")).toContainText("100 bases");
  await expect(scene.locator(".fq-trimmed")).toContainText("40 bases");
  await expect(scene.locator(".fq-trimmed")).toContainText("HM27_sensitive_rep1_1_val_1.fq.gz");
  expect(errors).toEqual([]);
});
