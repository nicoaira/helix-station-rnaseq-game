import { expect, test, watch } from "./fixtures";

const text = (page: import("@playwright/test").Page) => page.evaluate(() => (window as any).__TTT__.text() as string);

test("open-plan lab: the trainee walks with animated legs and Dr. Vega turns to face them", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  expect(await text(page)).toContain("objective=vega");
  await page.keyboard.down("d");
  await page.waitForTimeout(450);
  const walking = await text(page);
  await page.screenshot({ path: "e2e/artifacts/03-walking.png" });
  // walk until Dr. Vega is in reach (not a fixed time: a busy machine walks fewer frames per second)
  await expect.poll(() => text(page), { timeout: 8000 }).toContain("near=vega");
  await page.keyboard.up("d");
  await page.waitForTimeout(300);
  const stopped = await text(page);
  expect(walking).toContain("facing=right");
  expect(walking).toContain("anim=walk");
  expect(stopped).toContain("anim=idle");
  expect(stopped).toContain("near=vega");
  expect(walking).toContain("bubble=off"); // not in reach yet
  expect(stopped).toContain("bubble=on"); // a speech bubble beside Dr. Vega: she can be talked to
  await expect(page.getByTestId("interact-prompt")).toContainText("Dr. Vega");
  await page.screenshot({ path: "e2e/artifacts/04-near-vega.png" });
  expect(errors).toEqual([]);
});

test("open-plan lab: stations wait for earlier checkpoints instead of doors", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.goto("library"));
  await page.evaluate(() => (window as any).__TTT__.open("liga"));
  await expect(page.locator(".toast")).toContainText("Not yet");
  expect(await text(page)).toContain("panel=none");
  await page.evaluate(() => (window as any).__TTT__.grant("alloc"));
  await page.evaluate(() => (window as any).__TTT__.open("liga"));
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  await page.screenshot({ path: "e2e/artifacts/05-liga-dialogue.png" });
});

test("every area renders (tour)", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  for (const room of ["briefing", "library", "pcr", "sequencing", "launch", "qc", "trim", "align", "salmon", "control", "sieve", "oracle", "volcano", "pathways", "launch_bay"]) {
    await page.evaluate((r) => (window as any).__TTT__.goto(r), room);
    await page.waitForTimeout(500);
    expect(await text(page)).toContain(`room=${room}`);
    await page.screenshot({ path: `e2e/artifacts/06-tour-${room}.png` });
  }
  expect(errors).toEqual([]);
});

test("keys do not stick after a dialogue: no ghost walking, the next E works first time", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.keyboard.down("d");
  // walk until Dr. Vega is in reach (not a fixed time: a busy machine walks fewer frames per second)
  await expect.poll(() => text(page), { timeout: 8000 }).toContain("near=vega");
  await page.keyboard.press("e");
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  await page.keyboard.up("d"); // released while the dialogue is open
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sequence-panel")).toBeHidden();
  await page.waitForTimeout(500);
  expect(await text(page)).toContain("anim=idle");
  await page.keyboard.press("e");
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
});

test("the gold marker never hides under the HUD (wall-mounted Allocation Board)", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("vega"));
  await page.getByTestId("seq-next").click();
  await watch(page); // the first scene: BRAF, BRAF V600E and the drug
  for (let i = 0; i < 3; i++) await page.getByTestId("seq-next").click(); // "The puzzle", "Not in the DNA", the question
  await page.getByTestId("option-2").click(); // the opening question must be answered before going on
  for (let i = 0; i < 2; i++) await page.getByTestId("seq-next").click();
  await watch(page); // the samples scene
  await page.getByTestId("seq-next").click(); // "How to move"
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(600);
  const t = await text(page);
  expect(t).toContain("objective=board");
  const y = Number(/markerY=(\d+)/.exec(t)?.[1] ?? -1);
  expect(y).toBeGreaterThanOrEqual(60);
  await page.screenshot({ path: "e2e/artifacts/08-marker-board.png" });
});

test("keyboard only: Enter reads on, answers the question and continues", async ({ page }) => {
  // the Oracle's explanation: a page, then a question (the sample table, used here before, is one page since ADR-0014)
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("design");
  await page.getByTestId("btn-jump").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.open("npc_oracle"));
  const badge = page.getByTestId("seq-count");
  await expect(badge).toHaveText(/^1 \//);
  await page.keyboard.press("Enter"); // next page
  await expect(badge).toHaveText(/^2 \//);
  await expect(page.getByTestId("option-0")).toBeFocused(); // options take focus when they appear
  await page.keyboard.press("Enter"); // pick the (correct) first option
  await expect(page.getByTestId("seq-next")).toBeFocused(); // focus moves on once it can
  await page.keyboard.press("Enter");
  await expect(badge).toHaveText(/^3 \//);
});

test("teams: a name and a colour chosen on the title screen; the partner follows the trainee", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("team-name").fill("  Los <b>Ribosomas</b>  ");
  await page.getByTestId("team-color-1").click();
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await expect(page.getByTestId("hud-team")).toHaveText("Los bRibosomas"); // trimmed, no angle brackets, at most 18 characters typed
  const state = (await page.evaluate(() => (window as any).__TTT__.state())) as { teams: Array<{ name: string; color: string }>; players: Record<string, { team: string }> };
  expect(state.teams).toHaveLength(1);
  expect(state.teams[0]!.color).toBe("#b28dff");
  expect(state.players.you!.team).toBe("team-1");
  expect(await page.evaluate(() => (window as any).__TTT__.text())).toMatch(/lanes=1 .*partner=yes/); // solo: one (green) lane
  // the choice is remembered for the next game
  await page.goto("/");
  await expect(page.getByTestId("team-name")).toHaveValue("Los bRibosomas");
});

test("pixel art: the trainee holds the data drive overhead with both arms, walking and standing (ADR-0011)", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  expect(await text(page)).toContain("pose=free");
  await page.evaluate(() => {
    for (const c of ["alloc", "ligation", "pcr", "fastq", "reads"]) (window as any).__TTT__.grant(c);
    (window as any).__TTT__.goto("launch");
  });
  await page.waitForTimeout(400);
  expect(await text(page)).toMatch(/pose=carry .*drive=raw/);
  await page.keyboard.down("a");
  await page.waitForTimeout(400);
  const walking = await text(page);
  await page.keyboard.up("a");
  expect(walking).toContain("anim=walk pose=carry");
  await page.screenshot({ path: "e2e/artifacts/19-carry-drive.png" });
  // a dialogue hides the drive: the arms come down too
  await page.evaluate(() => (window as any).__TTT__.open("launch_console"));
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  await page.waitForTimeout(300);
  expect(await text(page)).toMatch(/pose=free .*drive=none/);
});

test("click or tap to move: a click on the floor walks there; a click on a station walks to it and uses it", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  const at = (target: unknown) => page.evaluate((tg) => (window as any).__TTT__.screenOf(tg), target) as Promise<{ x: number; y: number }>;
  // a free tile of the Docking Bay: the trainee plans a way there and walks it
  const floor = await at({ tx: 7, ty: 9 });
  await page.mouse.click(floor.x, floor.y);
  await expect.poll(() => text(page)).toMatch(/walk=to:floor/);
  await expect.poll(() => text(page), { timeout: 10000 }).toMatch(/tile=7,9 .*walk=off/);
  // a key press takes over at once
  const far = await at({ tx: 12, ty: 11 });
  await page.mouse.click(far.x, far.y);
  await expect.poll(() => text(page)).toMatch(/walk=to:floor/);
  await page.keyboard.down("a");
  await expect.poll(() => text(page)).toMatch(/walk=off/);
  await page.keyboard.up("a");
  // a click on Dr. Vega: walk to her, then her dialogue opens (no E needed)
  const vega = await at("vega");
  await page.mouse.click(vega.x, vega.y);
  await expect(page.getByTestId("sequence-panel")).toBeVisible({ timeout: 10000 });
  await expect(page.getByTestId("sequence-panel")).toContainText("Welcome aboard");
  expect(await text(page)).toMatch(/near=vega/);
});

test("Lab Notebook: the station map says where you are; finished stations' Microscope scenes can be watched again", async ({ page }) => {
  await page.goto("/");
  // in the MultiQC Room after Salmon Run: the Observatory (and its Microscope scenes) still ahead (ADR-0019, ADR-0020);
  // a jump to the Sieve is a jump to just after Salmon Run
  await page.getByTestId("jump-select").selectOption("filter");
  await page.getByTestId("btn-jump").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  await page.evaluate(() => (window as any).__TTT__.goto("control"));
  // entering an area shows its title card for a few seconds
  await expect(page.getByTestId("room-banner")).toContainText("MultiQC Room");
  await expect(page.getByTestId("hud")).toContainText("Flow Deck");
  await page.keyboard.press("n");
  const map = page.getByTestId("station-map");
  await expect(map).toBeVisible();
  await expect(page.getByTestId("map-control")).toContainText("you are here");
  await expect(page.getByTestId("map-salmon")).toHaveClass(/is-done/);
  await expect(page.getByTestId("map-salmon")).toContainText("quant.sf");
  await expect(page.getByTestId("map-oracle")).not.toHaveClass(/is-done/);
  // the Microscope shelf: scenes of finished stations open, the others wait
  await expect(page.getByTestId("shelf-fdr")).toBeDisabled();
  await page.getByTestId("shelf-cdna").click();
  await expect(page.getByTestId("microscope-cdna")).toBeVisible();
  await expect(page.getByTestId("microscope-caption")).toContainText("Cut the mRNA");
  await expect(page.getByTestId("microscope-schematic")).toHaveCount(0);
  await page.getByTestId("scene-close").click();
  await expect(map).toBeVisible();
});

test("Magic Microscope: Enter steps a scene and scrubbing to the end unlocks Next", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("volcano");
  await page.getByTestId("btn-jump").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  // N opens the Lab Notebook and closes it again
  await page.keyboard.press("n");
  await expect(page.getByTestId("station-map")).toBeVisible();
  await page.keyboard.press("n");
  await expect(page.getByTestId("station-map")).toHaveCount(0);
  // the FDR is taught at the Volcano's cut-offs (ADR-0019)
  await page.evaluate(() => (window as any).__TTT__.open("npc_vega_volcano"));
  await page.getByTestId("option-1").click(); // about 1,000 of 20,000 tests pass p < 0.05 by chance
  await page.getByTestId("seq-next").click();
  await page.getByTestId("seq-next").click();
  await expect(page.getByTestId("microscope-fdr")).toBeVisible();
  await expect(page.getByTestId("seq-next")).toBeDisabled();
  await expect(page.getByTestId("microscope-next")).toBeFocused(); // the scene's own button is the main action
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("microscope-caption")).toContainText("2/5");
  // the scrubber, dragged to the end, counts as having seen the scene
  await page.locator(".scope-controls input[type=range]").fill("1000");
  await expect(page.getByTestId("microscope-caption")).toContainText("5/5");
  await expect(page.getByTestId("seq-next")).toBeEnabled();
  await expect(page.getByTestId("microscope-simplifies")).toHaveCount(0);
  await expect(page.getByTestId("seq-next")).toBeInViewport({ ratio: 1 });
});
