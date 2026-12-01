import type { Page } from "@playwright/test";
import { expect, test, useStation } from "./fixtures";

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });

test("title screen → solo expedition renders the station", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByTestId("title")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Helix Station: The RNA Trail" })).toBeVisible();
  await expect(page).toHaveTitle("Helix Station: The RNA Trail");
  await expect(page.getByText("An RNA-seq expedition aboard Helix Station", { exact: true })).toBeVisible();
  await expect(page.getByTestId("ui-font")).toHaveCount(0);
  await expect(page.locator("body")).toHaveCSS("font-family", /^system-ui,/);
  await expect(page.getByTestId("btn-rehearse")).toHaveCount(0);
  await shot(page, "01-title");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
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
  await page.getByTestId("char-done").click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("ttt.solo.v4"))).not.toBeNull();
  await page.evaluate(() => {
    // v3 used the same checkpoints and filesystem, but tracked cards instead of station parts.
    const game = JSON.parse(localStorage.getItem("ttt.solo.v4")!);
    const player = game.players[game.humanId];
    delete player.parts;
    player.cards = [];
    game.seed = 12345;
    game.teams = [{ id: "team-1", name: "Old team", color: "#5aa9ff", robot: "partner" }];
    player.team = "team-1";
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
  expect(state.seed).toBe(12345);
  expect(state).not.toHaveProperty("teams");
  expect(state.players[state.humanId]).not.toHaveProperty("team");
  expect(state.players[state.humanId].checkpoints).toContain("reads");
  await useStation(page, "launch_console");
  const terminal = page.getByTestId("terminal");
  await expect(terminal).toBeVisible();
  await terminal.locator(".xterm-helper-textarea").press("ArrowUp");
  await expect(terminal.locator(".xterm-rows")).toContainText("ls -l raw_reads");
});

test("a save from before ADR-0028 goes back to the launch and plays the Sieve again from its start", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("auto"); // every checkpoint through Salmon Run
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("ttt.solo.v4"))).not.toBeNull();
  await page.evaluate(() => {
    // ADR-0019's order: the Sieve and the Oracle by hand before the launch
    const game = JSON.parse(localStorage.getItem("ttt.solo.v4")!);
    const player = game.players[game.humanId];
    player.checkpoints = [...player.checkpoints, "filter", "design"];
    player.parts = [...player.parts, "sieve:brief", "sieve:work", "sieve:debrief", "oracle:brief"];
    player.room = "oracle";
    localStorage.setItem("ttt.solo.v4", JSON.stringify(game));
  });

  await page.reload();
  await page.getByTestId("btn-continue").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  const player = await page.evaluate(() => {
    const s = (window as any).__TTT__.state();
    return s.players[s.humanId];
  });
  expect(player.checkpoints.at(-1)).toBe("quant");
  expect(player.room).toBe("launch_bay");
  expect(player.parts.filter((p: string) => /^(sieve|oracle):/.test(p))).toEqual([]);
});

test("new expeditions require a created character and keep its outfit colour", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await expect(page.getByTestId("team-name")).toHaveCount(0);
  await expect(page.getByTestId("avatar-player")).toHaveCount(0);
  await page.getByTestId("btn-solo").click();
  await expect(page.getByTestId("char-editor")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("btn-solo")).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem("ttt.solo.v4"))).toBeNull();

  await page.keyboard.press("Enter");
  await page.getByTestId("char-skin-6").click();
  await page.getByTestId("char-kind-6").click();
  await page.getByTestId("char-style-10").click();
  await page.getByTestId("char-eyes-1").click();
  await page.getByTestId("char-beard-2").click();
  await page.getByTestId("char-beard-color-2").click();
  await expect(page.getByRole("radiogroup", { name: "Gender", exact: true })).toHaveCount(0);
  const preview = page.getByTestId("char-preview");
  await expect(preview.locator("img")).toHaveCount(1);
  const standing = preview.getByRole("img", { name: "Standing trainee, front view" });
  await expect(standing).toBeVisible();
  await expect(page.getByRole("group", { name: "Preview pose" })).toHaveCount(0);
  const before = await standing.getAttribute("src");
  await page.getByTestId("char-outfit-color-0").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("char-outfit-color-1")).toHaveAttribute("aria-checked", "true");
  await expect(standing).not.toHaveAttribute("src", before!);
  const code = await preview.getAttribute("data-code");
  expect(code).toMatch(/^custom-[0-9a-z]{10}102$/);
  await shot(page, "01b-character-editor");
  await page.getByTestId("char-done").press("Enter");
  await page.evaluate(() => (window as any).__TTT__.ready());
  await expect(page.getByTestId("hud-team")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("ttt.solo.v4") ?? "null")?.avatar)).toBe(code);
  await shot(page, "02b-docking-custom");
  await page.reload();
  await page.getByTestId("btn-continue").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  expect(await page.evaluate(() => (window as any).__TTT__.ui().avatar)).toBe(code);
  expect(errors).toEqual([]);
});
