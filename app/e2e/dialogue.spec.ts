import { expect, test } from "@playwright/test";

// Uses the default text speed (no instant-text fixture): dialogue appears letter by letter.
test("dialogue text crawls letter by letter; Next first completes it, then advances", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByTestId("text-speed")).toHaveValue("normal");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("vega"));
  const crawl = page.getByTestId("crawl");
  await expect(crawl).toHaveAttribute("data-done", "false");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "e2e/artifacts/07-dialogue-crawl.png" });
  await expect(page.locator(".portrait img")).toBeVisible();
  await page.getByTestId("seq-next").click();
  await expect(crawl).toHaveAttribute("data-done", "true");
  await expect(page.locator(".panel header .badge")).toHaveText("1 / 8");
  await page.getByTestId("seq-next").click();
  await expect(page.locator(".panel header .badge")).toHaveText("2 / 8");
  await page.getByTestId("seq-next").click(); // completes the text of page 2
  await expect(page.locator(".panel header .badge")).toHaveText("2 / 8");
  await page.getByTestId("seq-next").click();
  await expect(page.locator(".panel header .badge")).toHaveText("3 / 8"); // the opening question
  // Space also completes the text
  await expect(crawl).toHaveAttribute("data-done", "false");
  await page.keyboard.press("Space");
  await expect(crawl).toHaveAttribute("data-done", "true");
  await expect(page.locator(".panel header .badge")).toHaveText("3 / 8");
  expect(errors).toEqual([]);
});

test("the text speed setting persists and 'instant' shows text at once", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("text-speed").selectOption("instant");
  await page.reload();
  await expect(page.getByTestId("text-speed")).toHaveValue("instant");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("vega"));
  await expect(page.getByTestId("crawl")).toHaveAttribute("data-done", "true");
});
