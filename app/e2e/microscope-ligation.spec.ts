import { expect, test } from "./fixtures";

/**
 * Adapter ligation, the step that names the regions of the Y-adapter (instructor's screenshot, 2026-11-24): the names
 * were shifted one region outwards ("Read 1 site" beside the orange P5 arm, "index" under the blue P7 end, "P5" and
 * "P7" floating past the ends of the arms). Each name now sits beside its own region, with a short leader to it.
 * All distances are in units of the 960 × 360 stage.
 */
type Box = { x0: number; y0: number; x1: number; y1: number };

test("Ligation scene: each adapter label sits beside its own region", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/scenes.html?scene=ligation&rm=1");
  const scene = page.getByTestId("microscope-ligation");
  const caption = scene.getByTestId("microscope-caption");
  await expect(caption).toHaveText(/^1\/5\./);
  await scene.getByTestId("microscope-next").click();
  await scene.getByTestId("microscope-next").click();
  await expect(caption).toHaveText(/^3\/5\./);
  await expect(scene.locator(".tags")).toHaveCSS("opacity", "1");

  const m = await scene.evaluate((root) => {
    const svg = root.querySelector("svg")!;
    const inv = svg.getScreenCTM()!.inverse();
    const box = (el: Element) => {
      const b = el.getBoundingClientRect();
      const a = new DOMPoint(b.left, b.top).matrixTransform(inv);
      const z = new DOMPoint(b.right, b.bottom).matrixTransform(inv);
      return { x0: a.x, y0: a.y, x1: z.x, y1: z.y };
    };
    return {
      width: svg.viewBox.baseVal.width,
      height: svg.viewBox.baseVal.height,
      tags: Array.from(root.querySelectorAll<SVGGElement>(".tags [data-region]")).map((g) => ({ side: g.dataset.side!, region: g.dataset.region!, text: g.textContent ?? "", box: box(g.querySelector("rect")!) })),
      segs: Array.from(root.querySelectorAll<SVGGElement>(".arm-seg")).map((g) => {
        const b = box(g.querySelector("line:last-of-type")!);
        return { side: g.dataset.side!, region: g.dataset.region!, x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
      }),
    };
  });

  // the left adapter names all five regions; the right one its two ends
  expect(m.tags.map((t) => `${t.side}:${t.region}`).sort()).toEqual(["left:index", "left:p5", "left:p7", "left:rd1", "left:rd2", "right:p5", "right:p7"]);
  expect(m.segs.length).toBe(10); // two arms per adapter: P5 + Read 1 site, and Read 2 site + index + P7

  /** Distance from a point to the nearest point of a box. */
  const gap = (b: Box, p: { x: number; y: number }) => Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1));
  for (const t of m.tags) {
    const near = m.segs.filter((s) => s.side === t.side).map((s) => ({ region: s.region, d: gap(t.box, s) })).sort((a, b) => a.d - b.d);
    expect(near[0]!.region, `"${t.text}" (${t.side}) is nearest to its own region`).toBe(t.region);
    expect(near[0]!.d, `"${t.text}" (${t.side}) is close to its region`).toBeLessThan(22);
    expect(near[1]!.d - near[0]!.d, `"${t.text}" (${t.side}) is clearly nearer to its region than to the next one`).toBeGreaterThan(8);
    expect(t.box.x0).toBeGreaterThan(8);
    expect(t.box.x1).toBeLessThan(m.width - 8);
    expect(t.box.y0).toBeGreaterThan(8);
    expect(t.box.y1).toBeLessThan(m.height - 8);
  }
  // no two names overlap
  for (let i = 0; i < m.tags.length; i++)
    for (let j = i + 1; j < m.tags.length; j++) {
      const [a, b] = [m.tags[i]!.box, m.tags[j]!.box];
      expect(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0, `"${m.tags[i]!.text}" and "${m.tags[j]!.text}" do not overlap`).toBe(true);
    }
  expect(errors).toEqual([]);
});
