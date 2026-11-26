import type { Page } from "@playwright/test";
import { expect, next, test, watch } from "./fixtures";

/**
 * The terminal stays inside its panel (instructor's screenshots, 2026-11-24): its box kept widening by itself and pushed
 * the side column out of the panel, and its last row was cut by the frame. The fit addon sizes the terminal to its
 * parent's CSS width and height; with box-sizing: border-box those include the frame's border and padding.
 * Checked at 100% and at a zoomed-out browser (80%: a wider page at a device pixel ratio of 0.8).
 */
async function openLaunchTerminal(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("reads");
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await page.evaluate("window.__TTT__.ready()");
  await page.evaluate("window.__TTT__.open('npc_vega_launch')");
  await next(page, 2);
  await watch(page); // inside a FASTQ file
  await next(page); // on to the workstation, which opens its terminal at once
  await expect(page.getByTestId("terminal")).toBeVisible();
}

const measure = (page: Page) =>
  page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>("[data-testid=sequence-panel]")!;
    const body = panel.querySelector<HTMLElement>(".body")!;
    const term = panel.querySelector<HTMLElement>("[data-testid=terminal]")!;
    const cs = getComputedStyle(term);
    const box = term.getBoundingClientRect();
    const screen = term.querySelector(".xterm-screen")!.getBoundingClientRect();
    return {
      termWidth: box.width,
      // the space inside the frame
      inner: { right: box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight), bottom: box.bottom - parseFloat(cs.borderBottomWidth) - parseFloat(cs.paddingBottom) },
      screen: { right: screen.right, bottom: screen.bottom, width: screen.width },
      sideRight: panel.querySelector(".term-side")!.getBoundingClientRect().right,
      panelRight: panel.getBoundingClientRect().right,
      body: { scrollWidth: body.scrollWidth, clientWidth: body.clientWidth, scrollHeight: body.scrollHeight, clientHeight: body.clientHeight },
    };
  });

for (const zoom of [1, 0.8]) {
  test.describe(`browser zoom ${zoom * 100}%`, () => {
    test.use({ viewport: { width: Math.round(1280 / zoom), height: Math.round(720 / zoom) }, deviceScaleFactor: zoom });

    test("the terminal keeps its size and stays inside its frame and its panel", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await openLaunchTerminal(page);
      await page.waitForTimeout(300);
      const first = await measure(page);
      // long lines (100 bases) and enough output to fill the screen
      await page.evaluate((c) => (window as any).__TTT_TERM__(c), "zcat fastq/HM27_sensitive_rep1_1.fastq.gz | head -n 60");
      await page.waitForTimeout(1500);
      const later = await measure(page);

      expect(later.termWidth, "the terminal's box does not widen by itself").toBe(first.termWidth);
      for (const m of [first, later]) {
        expect(m.screen.width).toBeGreaterThan(300);
        expect(m.screen.right, "the text area ends inside the frame").toBeLessThanOrEqual(m.inner.right + 0.5);
        expect(m.screen.bottom, "the last row is inside the frame").toBeLessThanOrEqual(m.inner.bottom + 0.5);
        expect(m.sideRight, "the side column is inside the panel").toBeLessThanOrEqual(m.panelRight);
        expect(m.body.scrollWidth, "the panel does not scroll sideways").toBe(m.body.clientWidth);
        expect(m.body.scrollHeight, "the panel does not scroll down").toBe(m.body.clientHeight);
      }
      expect(errors).toEqual([]);
    });
  });
}
