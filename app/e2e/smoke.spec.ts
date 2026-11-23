import type { Page } from "@playwright/test";
import { expect, test, useStation } from "./fixtures";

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

test("a v3 solo save resumes its checkpoints and terminal history", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("qc");
  await page.getByTestId("btn-jump").click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("ttt.solo.v4"))).not.toBeNull();
  await page.evaluate(() => {
    // v3 used the same checkpoints and filesystem, but tracked cards instead of station parts.
    const game = JSON.parse(localStorage.getItem("ttt.solo.v4")!);
    const player = game.players[game.humanId];
    delete player.parts;
    player.cards = [];
    const terminal = JSON.parse(localStorage.getItem("ttt.solo.terminal.v4")!);
    terminal.history = ["ls -l raw_reads"];
    localStorage.setItem("ttt.solo.v3", JSON.stringify(game));
    localStorage.setItem("ttt.solo.terminal.v3", JSON.stringify(terminal));
    localStorage.removeItem("ttt.solo.v4");
    localStorage.removeItem("ttt.solo.terminal.v4");
  });

  await page.reload();
  await page.getByTestId("btn-continue").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  const state = await page.evaluate(() => (window as any).__TTT__.state());
  expect(state.players[state.humanId].checkpoints).toContain("reads");
  await useStation(page, "launch_console");
  const terminal = page.getByTestId("terminal");
  await expect(terminal).toBeVisible();
  await terminal.locator(".xterm-helper-textarea").press("ArrowUp");
  await expect(terminal.locator(".xterm-rows")).toContainText("ls -l raw_reads");
});

test("Character editor: skin tone, gender, hair and clothes; the look is kept and walks in the station", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.getByTestId("btn-char-editor").click();
  await expect(page.getByTestId("char-editor")).toBeVisible();
  const before = await page.getByTestId("char-preview").getAttribute("data-code");
  await page.getByTestId("char-skin-6").click();
  await page.getByTestId("char-face-1").click(); // "Feminine"
  await page.getByTestId("char-style-5").click(); // curly
  await page.getByTestId("char-eyes-1").click(); // glasses
  await page.getByTestId("char-kind-1").click(); // jacket
  await page.getByTestId("char-bottom-1").click(); // skirt
  await page.getByTestId("char-shoes-3").click();
  const code = await page.getByTestId("char-preview").getAttribute("data-code");
  expect(code).not.toBe(before);
  expect(code).toMatch(/^custom-[0-9a-z]{10}$/);
  // arrow keys move inside a row, as in any radio group
  await page.getByTestId("char-style-5").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("char-style-6")).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowLeft");
  await shot(page, "01b-character-editor");
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("char-editor")).toHaveCount(0);
  await expect(page.getByTestId("avatar-custom")).toHaveAttribute("aria-checked", "true");
  // a ready-made look can be picked again without losing the one that was made
  await page.getByTestId("avatar-trainee1").click();
  await page.reload();
  await expect(page.getByTestId("avatar-trainee1")).toHaveAttribute("aria-checked", "true");
  await page.getByTestId("avatar-custom").click();
  expect(await page.evaluate(() => localStorage.getItem("ttt.avatar"))).toBe(code);
  await shot(page, "01c-title-custom");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.waitForTimeout(800);
  await shot(page, "02b-docking-custom");
  expect(errors).toEqual([]);
});
