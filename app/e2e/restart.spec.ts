import { expect, test } from "@playwright/test";

test("New Game warns before replacing a local expedition and keeps preferences", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("ttt.textSpeed", "fast"));
  await page.reload();
  await page.getByTestId("jump-select").selectOption("qc");
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  const readSave = () => page.evaluate(() => ({
    game: JSON.parse(localStorage.getItem("ttt.solo.v4") ?? "null"),
    terminal: JSON.parse(localStorage.getItem("ttt.solo.terminal.v4") ?? "null"),
  }));
  await expect.poll(async () => (await readSave()).game?.players.you.room).toBe("qc");
  await page.evaluate(() => {
    const key = "ttt.solo.terminal.v4";
    const terminal = JSON.parse(localStorage.getItem(key)!);
    terminal.history = ["ls -l raw_reads"];
    localStorage.setItem(key, JSON.stringify(terminal));
  });
  const original = await readSave();
  const menu = page.getByRole("button", { name: "Menu", exact: true });

  await menu.click();
  const newGame = page.getByRole("button", { name: "New Game", exact: true });
  const warning = page.getByRole("alertdialog", { name: "Start a new game?" });
  await newGame.press("Enter");
  await expect(warning).toHaveAccessibleDescription(/saved progress will be lost/i);
  const cancel = warning.getByRole("button", { name: "Cancel" });
  const confirm = warning.getByRole("button", { name: "Create new trainee" });
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(warning).toBeHidden();
  await expect(newGame).toBeFocused();
  await newGame.press("Enter");
  await cancel.press("Enter");
  await expect(newGame).toBeFocused();
  await newGame.press("Enter");
  await confirm.press("Enter");
  await expect(page.getByTestId("char-editor")).toBeVisible();
  expect(await readSave()).toEqual(original);
  await page.keyboard.press("Escape");
  await expect(newGame).toBeFocused();
  expect(await readSave()).toEqual(original);

  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("QC Observatory");
  await menu.click();
  await newGame.click();
  await confirm.click();
  await page.getByTestId("char-done").click();
  await expect(page.getByTestId("hud-room")).toHaveText("Docking Bay");
  expect(await readSave()).toMatchObject({
    game: { players: { you: { room: "docking", checkpoints: [], parts: [], choices: {} } } },
    terminal: { history: [], cache: {}, runIndex: 0, lastParams: null },
  });
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem("ttt.textSpeed"))).toBe("fast");
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("Docking Bay");
});
