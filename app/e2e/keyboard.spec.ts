import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** Keyboard escapes (playtest of the pixel restyle, 2026-11-15): nothing traps the keyboard, Esc closes one layer at a time. */
const api = (page: Page, js: string) => page.evaluate(js);

test("Esc leaves the terminal for the panel's buttons; a second Esc closes the panel", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("trim");
  await page.getByTestId("btn-jump").click();
  await api(page, "window.__TTT__.ready()");
  await api(page, "window.__TTT__.open('trim_console')");
  for (let i = 0; i < 12 && !(await page.getByTestId("terminal").count()); i++) {
    const guideNext = page.getByTestId("guide-next");
    if ((await guideNext.count()) && (await guideNext.isEnabled())) await guideNext.click();
    else if (await page.getByTestId("option-0").count()) await page.getByTestId("option-0").click();
    else await page.getByTestId("seq-next").click();
  }
  await page.getByTestId("terminal").click();
  await page.keyboard.press("Tab"); // Tab completes names: it stays in the terminal
  expect(await api(page, "document.activeElement?.className")).toContain("xterm");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  expect(await api(page, "document.activeElement?.getAttribute('data-testid')")).toMatch(/^seq-(next|finish|close)$/);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
});

test("Esc in a Notebook guide closes only the guide; the Director console closes on Esc", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await api(page, "window.__TTT__.ready()");
  await page.keyboard.press("n");
  await page.locator("[data-testid^=library-]").nth(1).click();
  await expect(page.getByTestId("notebook-doc")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("notebook-doc")).toHaveCount(0);
  await expect(page.getByTestId("notebook")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("notebook")).toHaveCount(0);

  await page.goto("/");
  await page.getByTestId("btn-rehearse").click();
  await api(page, "window.__TTT__.ready()");
  if (!(await page.getByTestId("gm-console").count())) await page.getByTestId("btn-gm").click();
  await expect(page.getByTestId("gm-console")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("gm-console")).toHaveCount(0);
});
