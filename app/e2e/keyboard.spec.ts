import type { Page } from "@playwright/test";
import { expect, next, test } from "./fixtures";

/** Keyboard escapes (playtest of the pixel restyle, 2026-11-15): nothing traps the keyboard, Esc closes one layer at a time. */
const api = (page: Page, js: string) => page.evaluate(js);

test("Esc leaves the terminal for the panel's buttons; a second Esc closes the panel", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("trim");
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  // Cutter explains; after his last page the console opens its terminal (ADR-0013)
  await api(page, "window.__TTT__.open('npc_cutter')");
  for (let i = 0; i < 12 && !(await page.getByTestId("terminal").count()); i++) {
    const guideNext = page.getByTestId("guide-next");
    if ((await guideNext.count()) && (await guideNext.isEnabled())) await guideNext.click();
    else await next(page);
  }
  await page.getByTestId("terminal").click();
  await page.keyboard.press("Tab"); // Tab completes names: it stays in the terminal
  expect(await api(page, "document.activeElement?.className")).toContain("xterm");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  // the command has not run yet, so Finish is disabled: Close (flows.spec checks Finish once the step is done)
  expect(await api(page, "document.activeElement?.getAttribute('data-testid')")).toBe("seq-close");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
});

test("Esc in a Notebook guide closes one layer at a time", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  await page.keyboard.press("n");
  await page.locator("[data-testid^=library-]").nth(1).click();
  await expect(page.getByTestId("notebook-doc")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("notebook-doc")).toHaveCount(0);
  await expect(page.getByTestId("notebook")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("notebook")).toHaveCount(0);
});
