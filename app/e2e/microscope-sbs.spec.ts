import { expect, test } from "./fixtures";

/**
 * Sequencing by synthesis, bridge amplification (steps 2 to 4), watched frame by frame (instructor's notes, 2026-11-23):
 * - a new strand appears region by region under the polymerase (it was a whole strand stretched from the surface);
 * - the first copy is as tall as the strand it copies;
 * - the copy takes time to bend over to the P5 oligo, and keeps its length while it bends;
 * - on the bridge, the end of the new strand stays at the polymerase (it ran ahead);
 * - the bridge does not vanish: the two strands come apart, bend over again to other oligos and are copied (four
 *   strands), the cluster fills with both kinds, and then one kind is cut away.
 * All distances are in units of the 960 × 360 stage.
 */
type Frame = { clipY: number; clipH: number; template: number; polX: number; polY: number; tipX: number; tipY: number; templateTop: number; length: number; drawn: number; endX: number; endY: number; copy2: number; scaled: number; t: number };

test("Sequencing scene: strands are built region by region, bridges fold and are copied at the polymerase's pace, and one kind of strand is cut away", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/scenes.html?scene=sbs&rm=0");
  const scene = page.getByTestId("microscope-sbs");
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^1\/9\./);
  await expect(scene.locator(".inset")).toHaveCSS("opacity", "1"); // the strand has landed

  const sampler = await scene.evaluateHandle((root) => {
    const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
    const frames: Frame[] = [];
    let running = true;
    const t0 = performance.now();
    function sample(): void {
      if (!running) return;
      const strand = $<SVGPathElement>(".copy1 path");
      const inv = strand.ownerSVGElement!.getScreenCTM()!.inverse();
      const clip = $<SVGRectElement>(".copy1-clip");
      const box = $(".pol").getBoundingClientRect();
      const pol = new DOMPoint(box.left + box.width / 2, box.top + box.height / 2).matrixTransform(inv);
      const tip = strand.getPointAtLength(strand.getTotalLength());
      const landed = $<SVGLineElement>(".free line");
      const draw = $<SVGPathElement>(".copy2-draw");
      const drawn = 1 - Number(draw.getAttribute("stroke-dashoffset"));
      const end = draw.getPointAtLength(drawn * draw.getTotalLength());
      frames.push({
        t: performance.now() - t0,
        clipY: clip.y.baseVal.value,
        clipH: clip.height.baseVal.value,
        template: Number(getComputedStyle($(".free")).opacity),
        polX: pol.x,
        polY: pol.y,
        tipX: tip.x,
        tipY: tip.y,
        templateTop: new DOMPoint(0, landed.y1.baseVal.value).matrixTransform(landed.getScreenCTM()!).matrixTransform(inv).y,
        length: strand.getTotalLength(),
        drawn,
        endX: end.x,
        endY: end.y,
        copy2: Number(getComputedStyle($(".copy2")).opacity),
        scaled: Array.from(root.querySelectorAll(".copy1, .copy2, .copy3, .copy4, .cl, .clb, .partner")).filter((el) => {
          const m = new DOMMatrix(getComputedStyle(el).transform);
          return Math.abs(m.a - 1) > 1e-3 || Math.abs(m.d - 1) > 1e-3;
        }).length,
      });
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return { finish: () => ((running = false), frames) };
  });

  await scene.getByTestId("microscope-next").click();
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^2\/9\./);
  await expect(scene.locator(".pol-name")).toHaveCSS("opacity", "1", { timeout: 20_000 });
  const frames = await sampler.evaluate((s) => s.finish());

  // no strand is ever stretched: its regions keep their size
  expect(Math.max(...frames.map((f) => f.scaled))).toBe(0);

  // the first copy is uncovered just under the polymerase, and ends level with the strand that landed
  const growing = frames.filter((f) => f.template > 0.99 && f.clipY > 0 && f.clipY < frames[0]!.clipY - 1);
  expect(growing.length).toBeGreaterThan(15);
  for (const f of growing) expect(Math.abs(f.clipY - f.polY)).toBeLessThan(6);
  const grown = growing[growing.length - 1]!;
  expect(Math.abs(grown.tipY - grown.templateTop)).toBeLessThan(0.5);

  // the copy bends over in a time one can follow, and keeps its length
  const bending = frames.filter((f, i) => i > 0 && Math.abs(f.tipX - frames[i - 1]!.tipX) > 0.01);
  expect(bending[bending.length - 1]!.t - bending[0]!.t).toBeGreaterThan(1800);
  for (const f of bending) expect(Math.abs(f.length - frames[0]!.length)).toBeLessThan(1);

  // on the bridge, the end of the new strand is where the polymerase is
  const copying = frames.filter((f) => f.copy2 > 0.99 && f.drawn > 0.03 && f.drawn < 0.97);
  expect(copying.length).toBeGreaterThan(30);
  for (const f of copying) expect(Math.hypot(f.polX - f.endX, f.polY - f.endY)).toBeLessThan(4);

  // the end of the step is the bridge itself: two paired strands, nothing has vanished
  for (const strand of [".copy1", ".copy2"]) await expect(scene.locator(strand)).toHaveCSS("opacity", "1");

  // step 3: the strands come apart, bend over again to other oligos and are copied by two polymerases
  const round2 = await scene.evaluateHandle((root) => {
    const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
    const frames: Array<{ name: string; drawn: number; gap: number }> = [];
    let running = true;
    function sample(): void {
      if (!running) return;
      const inv = $<SVGPathElement>(".copy1 path").ownerSVGElement!.getScreenCTM()!.inverse();
      for (const [pol, name] of [[".pol", "copy3"], [".pol2", "copy4"]] as const) {
        if (Number(getComputedStyle($(`.${name}`)).opacity) < 0.99) continue;
        const box = $(pol).getBoundingClientRect();
        const at = new DOMPoint(box.left + box.width / 2, box.top + box.height / 2).matrixTransform(inv);
        const draw = $<SVGPathElement>(`.${name}-draw`);
        const drawn = 1 - Number(draw.getAttribute("stroke-dashoffset"));
        const end = draw.getPointAtLength(drawn * draw.getTotalLength());
        frames.push({ name, drawn, gap: Math.hypot(at.x - end.x, at.y - end.y) });
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    return { finish: () => ((running = false), frames) };
  });
  await scene.getByTestId("microscope-next").click();
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^3\/9\./);
  await expect(scene.locator(".w2").last()).toHaveCSS("opacity", "1", { timeout: 20_000 });
  await page.waitForTimeout(1200); // the last strands finish growing
  const second = (await round2.evaluate((s) => s.finish())).filter((f) => f.drawn > 0.1 && f.drawn < 0.97);
  for (const name of ["copy3", "copy4"]) {
    const mine = second.filter((f) => f.name === name);
    expect(mine.length).toBeGreaterThan(30);
    for (const f of mine) expect(f.gap).toBeLessThan(4);
  }
  // the four strands whose making was shown stand upright again, each on its own oligo, as long as before
  const shown = await scene.locator(".copy1, .copy2, .copy3, .copy4").evaluateAll((strands) =>
    strands.map((strand) => {
      const path = strand.querySelector("path") as SVGPathElement;
      const foot = path.getPointAtLength(0);
      const tip = path.getPointAtLength(path.getTotalLength());
      return { foot: foot.x, lean: tip.x - foot.x, height: foot.y - tip.y };
    }));
  expect(new Set(shown.map((st) => Math.round(st.foot))).size).toBe(4);
  for (const st of shown) {
    expect(Math.abs(st.lean)).toBeLessThan(0.5);
    expect(Math.abs(st.height - frames[0]!.length)).toBeLessThan(1);
  }
  // a cluster of both kinds: seven strands on P7 oligos, seven on P5 oligos
  await expect(scene.locator(".cl")).toHaveCount(7);
  await expect(scene.locator(".clb")).toHaveCount(7);
  for (const strand of await scene.locator(".cl, .clb").all()) await expect(strand).toHaveCSS("opacity", "1");

  // step 4: the strands on P5 oligos are cut away; the seven on P7 oligos stay
  await scene.getByTestId("microscope-next").click();
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^4\/9\./);
  await expect(scene.locator(".clb-wrap")).toHaveCount(7);
  await expect(scene.locator(".clb-wrap").last()).toHaveCSS("opacity", "0", { timeout: 10_000 });
  for (const strand of await scene.locator(".clb-wrap").all()) await expect(strand).toHaveCSS("opacity", "0");
  for (const strand of await scene.locator(".cl").all()) await expect(strand).toHaveCSS("opacity", "1");
  expect(errors).toEqual([]);
});

/** Playtest, 2026-11-23: taking the scrubber while a step was still playing did not stop it, so the picture jumped between two places. */
test("Microscope: the scrubber stops a step that is still playing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/scenes.html?scene=sbs&rm=0");
  const scene = page.getByTestId("microscope-sbs");
  const slider = scene.getByRole("slider", { name: "Scrub the animation" });
  await expect(scene.locator(".inset")).toHaveCSS("opacity", "1");
  await scene.getByTestId("microscope-next").click();
  await expect(scene.locator(".copy1")).toHaveCSS("opacity", "1"); // step 2 is playing
  await slider.fill("110");
  await page.waitForTimeout(700);
  await expect(slider).toHaveValue("110");
  await expect(scene.getByTestId("microscope-caption")).toHaveText(/^2\/9\./);
});
