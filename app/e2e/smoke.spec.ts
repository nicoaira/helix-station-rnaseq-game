import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });

test("title screen → solo expedition renders the station", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByTestId("title")).toBeVisible();
  await shot(page, "01-title");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.waitForTimeout(800);
  const text = await page.evaluate(() => (window as any).__TTT__.text());
  expect(text).toContain("room=docking");
  await shot(page, "02-docking");
  expect(errors).toEqual([]);
});
