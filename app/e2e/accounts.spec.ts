import type { Page } from "@playwright/test";
import { validSave } from "../packages/accounts/src/core";
import { expect, test } from "./fixtures";

const accountUrl = process.env.ACCOUNT_URL;
test.skip(!accountUrl, "Serve the production build and set ACCOUNT_URL.");

async function mockAccount(page: Page, role: "guest" | "student" | "admin", initialSave: unknown = null) {
  let save = initialSave;
  let version = initialSave ? "previous" : null;
  let studentAct = 1;
  await page.route("**/api/account/**", async (route) => {
    const endpoint = new URL(route.request().url()).pathname.split("/").at(-1);
    if (role === "guest") return route.fulfill({ status: 401, json: {} });
    const access = { admin: role === "admin", maxAct: role === "admin" ? 4 : 1 };
    if (endpoint === "session") return route.fulfill({ json: { ...access, save, version } });
    if (endpoint === "access") return route.fulfill({ json: access });
    if (endpoint === "save" && route.request().method() === "PUT") {
      const { save: next, version: baseVersion } = route.request().postDataJSON();
      if (baseVersion !== version) return route.fulfill({ status: 409, json: {} });
      if (!validSave(next, access.maxAct)) return route.fulfill({ status: 400, json: {} });
      save = next;
      version = "saved";
      return route.fulfill({ json: { version } });
    }
    if (role === "admin" && endpoint === "students") {
      if (route.request().method() === "PUT") {
        studentAct = route.request().postDataJSON().maxAct;
        return route.fulfill({ json: {} });
      }
      return route.fulfill({ json: { students: [{ id: "example", email: "student@example.test", maxAct: studentAct }] } });
    }
    return route.fulfill({ status: 403, json: {} });
  });
  return () => save as { game: { players: { you: { room: string; checkpoints: string[] } } } } | null;
}

test("requires login before showing the expedition", async ({ page }) => {
  await mockAccount(page, "guest");
  await page.goto(accountUrl!);
  await expect(page.getByRole("heading", { name: "Helix Station: The RNA Trail" })).toBeVisible();
  await expect(page.getByTestId("sign-in")).toHaveAttribute("href", "/api/account/login");
  const previews = page.getByTestId("landing").getByRole("img");
  await expect(previews).toHaveCount(4);
  await expect(page.getByRole("link", { name: "See how it plays" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Inside the station" })).toBeVisible();
  for (const preview of await previews.all()) {
    await preview.scrollIntoViewIfNeeded();
    await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(page.getByTestId("game-canvas")).toHaveCount(0);
  await expect(page.getByTestId("btn-solo")).toHaveCount(0);
});

test("a student creates a character and can return to their expedition", async ({ page }) => {
  await mockAccount(page, "student");
  await page.goto(accountUrl!);
  await expect(page.getByTestId("btn-jump")).toHaveCount(0);
  await expect(page.getByTestId("btn-admin")).toHaveCount(0);
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-outfit-color-1").click();
  const save = page.waitForResponse((r) => r.url().endsWith("/api/account/save") && r.ok());
  await page.getByTestId("char-done").click();
  await save;
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByTestId("btn-instructor-stations")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "New Game", exact: true })).toBeVisible();
  await page.getByTestId("btn-continue").click();
  await expect(page.locator("canvas")).toBeVisible();
});

test("New Game replaces an account save only after a new trainee is ready", async ({ page }) => {
  const original = {
    game: {
      mode: "solo",
      seed: 10,
      avatar: "custom-20000000001",
      humanId: "you",
      players: { you: { id: "you", name: "You", room: "qc", checkpoints: ["alloc", "ligation", "pcr", "fastq", "reads"], parts: [], choices: {} } },
    },
    terminal: { history: ["ls -l raw_reads"] },
  };
  const saved = await mockAccount(page, "student", original);
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/account/save")) writes.push(request.method());
  });
  await page.goto(accountUrl!);
  const newGame = page.getByRole("button", { name: "New Game", exact: true });
  const warning = page.getByRole("alertdialog", { name: "Start a new game?" });
  const confirm = warning.getByRole("button", { name: "Create new trainee" });
  await newGame.click();
  await warning.getByRole("button", { name: "Cancel" }).click();
  await newGame.click();
  await confirm.click();
  await expect(page.getByTestId("char-editor")).toBeVisible();
  expect(saved()).toEqual(original);
  expect(writes).toEqual([]);
  await page.keyboard.press("Escape");
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("QC Observatory");
  await page.reload();

  await newGame.click();
  await confirm.click();
  const put = page.waitForResponse((r) => r.url().endsWith("/api/account/save") && r.ok());
  await page.getByTestId("char-done").click();
  await put;
  expect(writes).toEqual(["PUT"]);
  await expect(page.getByTestId("hud-room")).toHaveText("Docking Bay");
  expect(saved()).toMatchObject({
    game: { players: { you: { room: "docking", checkpoints: [], parts: [], choices: {} } } },
    terminal: { history: [], cache: {}, runIndex: 0, lastParams: null },
  });
  await page.reload();
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("Docking Bay");
});

test("the admin can preview a station and grant students access", async ({ page }) => {
  await mockAccount(page, "admin");
  await page.goto(accountUrl!);
  await expect(page.getByTestId("btn-jump")).toBeVisible();
  await expect(page.getByTestId("jump-select")).toBeVisible();
  await expect(page.getByTestId("jump-design")).toHaveCount(0);
  await page.getByTestId("btn-admin").click();
  await expect(page.getByTestId("admin-panel")).toBeVisible();
  const picker = page.getByTestId("student-act");
  await expect(picker).toHaveValue("1");
  await picker.selectOption("3");
  await expect(picker).toHaveValue("3");
  await page.screenshot({ path: "e2e/artifacts/instructor-access.png" });
});

test("instructor can unlock and jump stations in their saved expedition", async ({ page }) => {
  const saved = await mockAccount(page, "admin");
  await page.goto(accountUrl!);
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  const stations = page.getByTestId("btn-instructor-stations");
  await expect(page.getByTestId("hud-room")).toHaveText("Docking Bay");
  await stations.click();
  const dialog = page.getByTestId("instructor-stations");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(stations).toBeFocused();
  await stations.click();
  await dialog.getByTestId("instructor-station-select").selectOption("pcr");
  await dialog.getByTestId("instructor-stations-unlock").click();
  await expect(page.getByTestId("hud-room")).toHaveText("Docking Bay");
  await expect.poll(() => saved()?.game.players.you.checkpoints).toEqual(["alloc", "ligation"]);

  await stations.click();
  await dialog.getByTestId("instructor-station-select").selectOption("qc");
  await dialog.getByTestId("instructor-stations-jump").click();
  await expect(page.getByTestId("hud-room")).toHaveText("QC Observatory");
  await expect.poll(() => saved()?.game.players.you).toMatchObject({
    room: "qc", checkpoints: ["alloc", "ligation", "pcr", "fastq", "reads"],
  });
  await page.reload();
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("QC Observatory");
});

test("a save from the previous route resumes and saves on the revised route", async ({ page }) => {
  const manual = ["alloc", "ligation", "pcr", "fastq", "reads", "qc", "trim", "align", "quant"];
  const saved = await mockAccount(page, "admin", {
    game: {
      mode: "solo",
      seed: 10,
      avatar: "custom-20000000001",
      humanId: "you",
      players: {
        you: {
          id: "you",
          name: "You",
          room: "council",
          checkpoints: [...manual, "manual_qc", "auto", "pca", "design", "fdr", "volcano", "enrich", "autode"],
          parts: ["align_console:work", "flow_engine:work", "oracle:work"],
          choices: {},
        },
      },
    },
    terminal: { history: [] },
  });
  await page.goto(accountUrl!);
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("The Sieve");
  await page.getByTestId("btn-instructor-stations").click();
  await page.getByTestId("instructor-station-select").selectOption("design");
  await page.getByTestId("instructor-stations-jump").click();
  await expect.poll(() => saved()?.game.players.you).toMatchObject({
    room: "oracle",
    checkpoints: [...manual, "filter"],
    parts: ["align_console:work"],
  });
  await page.reload();
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("Oracle of Dispersion");
});
