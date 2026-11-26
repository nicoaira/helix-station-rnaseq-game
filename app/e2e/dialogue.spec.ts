import { expect, test } from "@playwright/test";
import { watch } from "./fixtures";

// Uses the default text speed (no instant-text fixture): dialogue appears letter by letter.
test("dialogue text crawls letter by letter; Next first completes it, then advances", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByTestId("text-speed")).toHaveValue("normal");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("vega"));
  const crawl = page.getByTestId("crawl");
  await expect(crawl).toHaveAttribute("data-done", "false");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "e2e/artifacts/07-dialogue-crawl.png" });
  // the speaker stands beside the box as a large portrait whose mouth moves while the text crawls
  const portrait = page.getByTestId("stage-portrait").getByTestId("portrait");
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute("data-talking", "yes");
  // the pixel font's "fi"/"fl" ligatures are wrong glyphs: they must be off everywhere
  for (const el of [crawl, page.getByTestId("seq-next")]) {
    expect(await el.evaluate((n) => getComputedStyle(n).fontVariantLigatures)).toBe("none");
  }
  await page.getByTestId("seq-next").click();
  await expect(crawl).toHaveAttribute("data-done", "true");
  await expect(portrait).toHaveAttribute("data-talking", "no");
  await expect(page.locator(".panel header .badge")).toHaveText("1 / 8");
  await page.getByTestId("seq-next").click();
  await expect(page.locator(".panel header .badge")).toHaveText("2 / 8"); // the first scene: BRAF, BRAF V600E and the drug
  await watch(page);
  await page.getByTestId("seq-next").click();
  await expect(page.locator(".panel header .badge")).toHaveText("3 / 8"); // "The puzzle"
  await page.getByTestId("seq-next").click(); // completes the text of page 3
  await expect(crawl).toHaveAttribute("data-done", "true");
  await expect(page.locator(".panel header .badge")).toHaveText("3 / 8");
  await page.getByTestId("seq-next").click();
  await expect(page.locator(".panel header .badge")).toHaveText("4 / 8"); // "Not in the DNA"
  // Space also completes the text
  await expect(crawl).toHaveAttribute("data-done", "false");
  await page.keyboard.press("Space");
  await expect(crawl).toHaveAttribute("data-done", "true");
  await expect(page.locator(".panel header .badge")).toHaveText("4 / 8");
  expect(errors).toEqual([]);
});

test("the text speed setting persists and 'instant' shows text at once", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("text-speed").selectOption("instant");
  await page.reload();
  await expect(page.getByTestId("text-speed")).toHaveValue("instant");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("vega"));
  await expect(page.getByTestId("crawl")).toHaveAttribute("data-done", "true");
});

test("the speaker smiles after a right answer, keeps a neutral face after a wrong one, and is neutral again on the next page", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("ttt.textSpeed", "instant"));
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("vega"));
  const portrait = page.getByTestId("stage-portrait").getByTestId("portrait");
  await page.getByTestId("seq-next").click();
  await watch(page); // the first scene
  for (let i = 0; i < 3; i++) await page.getByTestId("seq-next").click(); // "The puzzle", "Not in the DNA", the question
  await expect(page.locator(".panel header .badge")).toHaveText("5 / 8");
  await expect(portrait).toHaveAttribute("data-mood", "neutral");
  await page.getByTestId("option-0").click(); // a wrong answer
  await expect(portrait).toHaveAttribute("data-mood", "neutral");
  await page.getByTestId("option-2").click(); // the right one
  await expect(portrait).toHaveAttribute("data-mood", "happy");
  await page.screenshot({ path: "e2e/artifacts/07b-happy-portrait.png" });
  await page.getByTestId("seq-next").click();
  await expect(page.locator(".panel header .badge")).toHaveText("6 / 8");
  await expect(portrait).toHaveAttribute("data-mood", "neutral");
});
