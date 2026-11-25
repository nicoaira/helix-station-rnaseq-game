import { expect, test } from "./fixtures";

/**
 * Sequencing scene, the strip of reads at the right (instructor's notes, 2026-11-24):
 * - each read's title appears with its own step ("Read 1" when the first base is read, "Index read: which sample?"
 *   at the index read, "Read 2 (other end)" at Read 2); all three used to be there from the first step;
 * - the index read shows letters, like the other two reads: the first index (i7) of the practice library,
 *   CCGCGGTT (F-SIM-007), the same letters as in the header of its FASTQ records. It was eight empty pink boxes.
 */
test("Sequencing scene: read titles appear with their steps, and the index read shows the library's index", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scenes.html?scene=sbs&rm=1");
  const scene = page.getByTestId("microscope-sbs");
  const caption = scene.getByTestId("microscope-caption");
  const titles = { read1: scene.locator(".rt-read1"), index: scene.locator(".rt-index"), read2: scene.locator(".rt-read2") };
  await expect(titles.read1).toHaveText("Read 1");
  await expect(titles.index).toHaveText("Index read: which sample?");
  await expect(titles.read2).toHaveText("Read 2 (other end)");

  /** Which titles are shown at the end of each of the nine steps. */
  const shown: Record<number, Array<keyof typeof titles>> = { 1: [], 2: [], 3: [], 4: [], 5: ["read1"], 6: ["read1"], 7: ["read1"], 8: ["read1", "index"], 9: ["read1", "index", "read2"] };
  for (let n = 1; n <= 9; n++) {
    await expect(caption).toHaveText(new RegExp(`^${n}/9\\.`));
    for (const key of Object.keys(titles) as Array<keyof typeof titles>) await expect(titles[key], `step ${n}: ${key}`).toHaveCSS("opacity", shown[n]!.includes(key) ? "1" : "0");
    const index = scene.locator(".ix");
    await expect(index).toHaveCount(8);
    await expect(index.first(), `step ${n}: the index letters`).toHaveCSS("opacity", n >= 8 ? "1" : "0");
    if (n === 8) expect((await index.allTextContents()).join("")).toBe("CCGCGGTT");
    if (n < 9) await scene.getByTestId("microscope-next").click();
  }
  expect(errors).toEqual([]);
});
