import type { Page } from "@playwright/test";
import { validSave } from "../packages/accounts/src/core";
import { DRAFT_KEY } from "../packages/client/src/accountDraft";
import { CHECKPOINTS } from "../packages/shared/src/checkpoints";
import { dir, HOME, Vfs } from "../packages/shared/src/terminal/vfs";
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
  const dataNotice = page.getByTestId("account-data-notice");
  const disclosure = dataNotice.locator("summary");
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(dataNotice.getByText(/Your instructor can see/)).toBeVisible();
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

for (const outcome of ["restore", "reconnect", "newer-save", "other-account"] as const) {
  test(`tab draft recovery after failed sync: ${outcome}`, async ({ page }) => {
    const accounts = {
      owner: { draftKey: Buffer.alloc(32, 1).toString("base64url"), saveScope: "owner", save: null as unknown, version: null as string | null },
      other: { draftKey: Buffer.alloc(32, 2).toString("base64url"), saveScope: "other", save: null as unknown, version: null as string | null },
    };
    let active: keyof typeof accounts = "owner";
    let offline = true;
    let signedIn = true;
    let lastAttempt: unknown;
    let accepted = 0;
    page.on("dialog", (dialog) => void dialog.accept());
    await page.route("**/api/account/**", async (route) => {
      if (!signedIn) return route.fulfill({ status: 401, json: {} });
      const account = accounts[active];
      const access = { admin: false, maxAct: 1, rooms: [], saveScope: account.saveScope };
      const endpoint = new URL(route.request().url()).pathname.split("/").at(-1);
      if (endpoint === "session") return route.fulfill({ json: { ...access, ...account } });
      if (endpoint === "access") return route.fulfill({ json: access });
      if (endpoint === "logout") {
        signedIn = false;
        return route.fulfill({ json: {} });
      }
      if (endpoint !== "save") return route.fulfill({ status: 403, json: {} });
      const { save, version, saveScope } = route.request().postDataJSON();
      lastAttempt = save;
      if (offline) return route.fulfill({ status: 503, json: {} });
      if (saveScope !== account.saveScope || version !== account.version) return route.fulfill({ status: 409, json: {} });
      account.save = save;
      account.version = String(++accepted);
      return route.fulfill({ json: { version: account.version } });
    });

    const draft = () => page.evaluate((key) => sessionStorage.getItem(key), DRAFT_KEY);
    await page.goto(accountUrl!);
    await page.getByTestId("btn-solo").click();
    await page.getByTestId("char-outfit-color-1").click();
    await page.getByTestId("char-done").click();
    await expect(page.getByRole("alert")).toContainText("Your progress has not reached the server");
    await expect.poll(draft).toMatch(/^[\w+/=]+\.[\w+/=]+$/);
    expect(await page.evaluate((key) => localStorage.getItem(key), DRAFT_KEY)).toBeNull();
    const original = lastAttempt;
    if (outcome === "reconnect") {
      offline = false;
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
      await expect.poll(draft).toBeNull();
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(accounts.owner.save).toEqual(original);
      expect(accepted).toBe(1);
      return;
    }
    if (outcome === "newer-save") {
      accounts.owner.save = { ...(original as object), terminal: { history: ["from another device"] } };
      accounts.owner.version = "newer";
    }
    if (outcome === "other-account") active = "other";
    offline = false;
    await page.reload();
    const notice = page.getByTestId("account-recovery");
    const resume = page.getByTestId("btn-continue");
    if (outcome === "restore") {
      await expect(notice).toContainText("Your unsynced progress was recovered");
      await expect(resume).toBeVisible();
      await expect.poll(draft).toBeNull();
      expect(accounts.owner.save).toEqual(original);
      expect(accepted).toBeGreaterThan(0);
      await page.screenshot({ path: "e2e/artifacts/tab-draft-recovery.png" });
      await page.getByRole("button", { name: "Dismiss" }).click();
      await expect(notice).toHaveCount(0);
      await page.evaluate((key) => sessionStorage.setItem(key, "unreadable"), DRAFT_KEY);
      await page.getByTestId("sign-out").click();
      await expect(page.getByTestId("sign-in")).toBeVisible();
      expect(await draft()).toBeNull();
    } else {
      if (outcome === "newer-save") {
        await expect(notice).toContainText("This tab’s draft was based on an older save");
        await expect(resume).toBeVisible();
        expect(accounts.owner.save).toMatchObject({ terminal: { history: ["from another device"] } });
      } else {
        await expect(page.getByTestId("btn-solo")).toBeVisible();
        await expect(notice).toHaveCount(0);
        await expect(resume).toHaveCount(0);
        expect(accounts.other.save).toBeNull();
      }
      expect(await draft()).toBeNull();
      expect(accepted).toBe(0);
    }
  });
}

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

test("the instructor panel shows a student's profile and unlocks rooms (ADR-0025)", async ({ page }) => {
  const sent: { route: string; body: unknown }[] = [];
  const urls: string[] = [];
  const cls = { maxAct: 1, rooms: [] as string[] };
  const rooms: string[] = [];
  const progress = { room: "qc", checkpoints: ["alloc", "ligation", "pcr", "fastq", "reads"], choices: {}, answers: { "pcr_polly#0": [1, 0] } };
  const student = () => ({ id: "example", email: "student@example.test", maxAct: 2, rooms, savedAt: Math.floor(Date.now() / 1000) - 120, progress });
  await page.route("**/api/account/**", async (route) => {
    const request = route.request();
    urls.push(request.url());
    const endpoint = new URL(request.url()).pathname.split("/").at(-1)!;
    if (request.method() !== "GET") sent.push({ route: endpoint, body: request.postDataJSON() });
    if (endpoint === "session") return route.fulfill({ json: { admin: true, maxAct: 4, rooms: [], save: null, version: null } });
    if (endpoint === "access") return route.fulfill({ json: { admin: true, maxAct: 4, rooms: [] } });
    if (endpoint === "students") return route.fulfill({ json: { access: cls, students: [student()] } });
    if (endpoint === "profile") {
      return route.fulfill({ json: { access: cls, student: { ...student(), terminal: { log: [{ s: "launch", c: "ls -l raw_reads" }], history: ["ls -l raw_reads"] } } } });
    }
    if (endpoint === "rooms") { rooms.push(request.postDataJSON().room); return route.fulfill({ json: {} }); }
    if (endpoint === "class") { cls.rooms.push(request.postDataJSON().room); return route.fulfill({ json: { access: cls } }); }
    return route.fulfill({ status: 403, json: {} });
  });
  await page.goto(accountUrl!);
  await page.getByTestId("btn-admin").click();
  const panel = page.getByTestId("admin-panel");
  await expect(panel.getByTestId("student-row")).toContainText("5 of 18");
  await panel.getByTestId("open-profile").click();
  await expect(panel.getByTestId("profile-room")).toHaveText("QC Observatory");
  await expect(panel.getByTestId("profile-answers").getByTestId("answer-result")).toHaveCount(1);
  await expect(panel.getByTestId("profile-terminal")).toContainText("ls -l raw_reads");
  await panel.getByTestId("room-unlock-align").click();
  await expect(panel.getByTestId("room-state-align")).toBeVisible();
  await page.screenshot({ path: "e2e/artifacts/instructor-profile.png" });
  await panel.getByTestId("instructor-hide-emails").check();
  await expect(panel).not.toContainText("@example.test");
  await panel.getByTestId("instructor-tab-class").click();
  await panel.getByTestId("class-room").selectOption("salmon");
  await panel.getByTestId("class-room-apply").click();
  await expect(panel.getByTestId("class-confirm")).toBeVisible();
  expect(sent.filter((r) => r.route === "class")).toHaveLength(0);
  await panel.getByTestId("class-confirm-apply").click();
  await expect(panel.getByTestId("class-rooms")).toContainText("Salmon Run");
  await panel.getByTestId("instructor-tab-answers").click();
  await expect(panel.getByTestId("answer-summary")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page.getByTestId("btn-admin")).toBeFocused();
  expect(sent).toEqual([
    { route: "profile", body: { id: "example" } }, { route: "rooms", body: { id: "example", room: "align" } },
    { route: "profile", body: { id: "example" } }, { route: "class", body: { room: "salmon" } },
    { route: "profile", body: { id: "example" } },
  ]);
  expect(urls.every((u) => !u.includes("example"))).toBe(true);
});

test("a confirmed jump moves one student after they close their activity, and saves the result", async ({ page, browser }) => {
  const cls = { maxAct: 1, rooms: [] };
  let pending: { id: string; checkpoint: string } | undefined;
  let rooms: string[] = [];
  let acknowledged = 0;
  let version = "initial";
  const trainee = {
    id: "you", name: "You", room: "docking", choices: {}, parts: [] as string[], checkpoints: [] as string[],
    answers: { "pcr_polly#0": [1, 0] },
  };
  const fs = new Vfs(dir());
  fs.mkdirp(HOME);
  let save = {
    game: { mode: "solo", seed: 10, humanId: "you", avatar: "custom-20000000001", players: { you: trainee } },
    terminal: { fs: fs.snapshot(), history: ["ls -l raw_reads"], log: [{ s: "launch", c: "ls -l raw_reads" }] },
  };
  const initialHistory = [...save.terminal.history];
  const student = () => ({ id: "example", email: "student@example.test", maxAct: 1, rooms, progress: save.game.players.you });
  const pupilContext = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  try {
    const pupil = await pupilContext.newPage();
    const errors: string[] = [];
    for (const p of [page, pupil]) p.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/api/account/**", async (route) => {
      const request = route.request();
      const endpoint = new URL(request.url()).pathname.split("/").at(-1);
      if (endpoint === "session" || endpoint === "access") return route.fulfill({ json: { admin: true, maxAct: 4, rooms: [], save: null, version: null } });
      if (endpoint === "students") return route.fulfill({ json: { access: cls, students: [student()] } });
      if (endpoint === "profile") return route.fulfill({ json: { access: cls, student: { ...student(), terminal: save.terminal } } });
      if (endpoint === "jump") {
        expect(request.postDataJSON()).toEqual({ id: "example", checkpoint: "qc", reset: false });
        rooms = ["launch", "qc"];
        pending = { id: "order-1", checkpoint: "qc" };
        return route.fulfill({ json: {} });
      }
      return route.fulfill({ status: 404 });
    });
    await pupil.route("**/api/account/**", async (route) => {
      const endpoint = new URL(route.request().url()).pathname.split("/").at(-1);
      const access = { admin: false, maxAct: 1, rooms, jump: pending };
      if (endpoint === "session") return route.fulfill({ json: { ...access, save, version } });
      if (endpoint === "access") return route.fulfill({ json: access });
      if (endpoint === "save") {
        const body = route.request().postDataJSON();
        expect(body.version).toBe(version);
        expect(validSave(body.save, 1, rooms)).toBe(true);
        save = body.save;
        version += "-next";
        if (body.jumpId && body.jumpId === pending?.id) { pending = undefined; acknowledged++; }
        return route.fulfill({ json: { version } });
      }
      return route.fulfill({ status: 404 });
    });

    await pupil.goto(accountUrl!);
    await pupil.getByTestId("btn-continue").click();
    await expect(pupil.locator("canvas")).toBeVisible();
    await pupil.keyboard.press("n");
    await expect(pupil.getByTestId("notebook")).toBeVisible();
    await page.goto(accountUrl!);
    await page.getByTestId("btn-admin").click();
    await page.getByTestId("open-profile").click();
    await page.getByTestId("profile-jump-select").selectOption("qc");
    await page.getByTestId("profile-jump-review").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("profile-jump-cancel")).toBeFocused();
    expect(pending).toBeUndefined();
    await page.screenshot({ path: "e2e/artifacts/instructor-jump-confirm.png" });
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("profile-jump-confirm")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("profile-jump-sent")).toContainText("Waiting for the student to move to QC Observatory");

    const accessRefresh = pupil.waitForResponse((response) => response.url().endsWith("/api/account/access") && response.ok());
    await pupil.evaluate(() => window.dispatchEvent(new Event("focus")));
    await accessRefresh;
    await expect(pupil.getByTestId("notebook")).toBeVisible();
    expect(acknowledged).toBe(0);
    await pupil.keyboard.press("Escape");
    await expect(pupil.getByTestId("room-banner")).toContainText("QC Observatory");
    await expect(pupil.getByText("Your instructor moved you here.")).toBeVisible();
    await pupil.screenshot({ path: "e2e/artifacts/student-jump-arrival.png" });
    await expect.poll(() => acknowledged).toBe(1);
    expect(save.game.players.you).toMatchObject({ room: "qc", checkpoints: ["alloc", "ligation", "pcr", "fastq", "reads"], answers: trainee.answers });
    expect(save.terminal.history).toEqual(initialHistory);

    await pupil.reload();
    await pupil.getByTestId("btn-continue").click();
    await expect(pupil.getByTestId("room-banner")).toContainText("QC Observatory");
    expect(errors).toEqual([]);
    expect(acknowledged).toBe(1);
  } finally {
    await pupilContext.close();
  }
});

test("starting a station over rebuilds the student's progress and workstation as a new arrival has them (ADR-0029)", async ({ page, browser }) => {
  const cls = { maxAct: 1, rooms: [] };
  const through = (id: string) => CHECKPOINTS.slice(0, CHECKPOINTS.findIndex((c) => c.id === id) + 1);
  // a save from an older version: STAR done with a ready-made index, and the station's files and ticks kept
  const rooms = [...new Set(through("align").map((c) => c.room))];
  let pending: { id: string; checkpoint: string; reset?: boolean } | undefined;
  let acknowledged = 0;
  let version = "initial";
  const trainee = {
    id: "you", name: "You", room: "salmon", choices: { pca_guess: "kit" }, checkpoints: through("align").map((c) => c.id),
    parts: ["docking_vega:brief", "trim_console:brief", "trim_console:work", "align_console:brief", "align_console:work", "align_console:debrief", "salmon_salma:brief"],
    answers: { "pcr_polly#0": [1, 0] },
  };
  const fs = new Vfs(dir());
  fs.mkdirp(HOME);
  for (const stale of ["index/star/SA", "index/salmon/info.json", "aligned/HM27_sensitive_rep1.Aligned.out.bam"]) fs.write(`${HOME}/${stale}`, "old");
  let save = {
    game: { mode: "solo", seed: 10, humanId: "you", avatar: "custom-20000000001", players: { you: trainee } },
    terminal: { fs: fs.snapshot(), history: ["STAR --genomeDir index/star"], log: [{ s: "star", c: "STAR --genomeDir index/star" }], tasks: { star: ["STAR"] } },
  };
  const student = () => ({ id: "example", email: "student@example.test", maxAct: 1, rooms, progress: save.game.players.you });
  const pupilContext = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
  try {
    const pupil = await pupilContext.newPage();
    const errors: string[] = [];
    for (const p of [page, pupil]) p.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/api/account/**", async (route) => {
      const request = route.request();
      const endpoint = new URL(request.url()).pathname.split("/").at(-1);
      if (endpoint === "session" || endpoint === "access") return route.fulfill({ json: { admin: true, maxAct: 4, rooms: [], save: null, version: null } });
      if (endpoint === "students") return route.fulfill({ json: { access: cls, students: [student()] } });
      if (endpoint === "profile") return route.fulfill({ json: { access: cls, student: { ...student(), terminal: save.terminal } } });
      if (endpoint === "jump") {
        expect(request.postDataJSON()).toEqual({ id: "example", checkpoint: "align", reset: true });
        pending = { id: "reset-1", checkpoint: "align", reset: true };
        return route.fulfill({ json: {} });
      }
      return route.fulfill({ status: 404 });
    });
    await pupil.route("**/api/account/**", async (route) => {
      const endpoint = new URL(route.request().url()).pathname.split("/").at(-1);
      const access = { admin: false, maxAct: 1, rooms, jump: pending };
      if (endpoint === "session") return route.fulfill({ json: { ...access, save, version } });
      if (endpoint === "access") return route.fulfill({ json: access });
      if (endpoint === "save") {
        const body = route.request().postDataJSON();
        expect(body.version).toBe(version);
        expect(validSave(body.save, 1, rooms)).toBe(true);
        save = body.save;
        version += "-next";
        if (body.jumpId && body.jumpId === pending?.id) { pending = undefined; acknowledged++; }
        return route.fulfill({ json: { version } });
      }
      return route.fulfill({ status: 404 });
    });

    await pupil.goto(accountUrl!);
    await pupil.getByTestId("btn-continue").click();
    await expect(pupil.locator("canvas")).toBeVisible();
    await page.goto(accountUrl!);
    await page.getByTestId("btn-admin").click();
    await page.getByTestId("open-profile").click();
    await page.getByTestId("profile-jump-select").selectOption("align");
    await expect(page.getByTestId("profile-jump-reset")).not.toBeChecked();
    await page.getByTestId("profile-jump-reset").check();
    await page.getByTestId("profile-jump-review").click();
    await expect(page.locator("#student-jump-confirmation")).toContainText("and start it over?");
    await page.screenshot({ path: "e2e/artifacts/instructor-reset-confirm.png" });
    await page.getByTestId("profile-jump-confirm").click();
    await expect(page.getByTestId("profile-jump-sent")).toContainText("Waiting for the student to start");

    await pupil.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(pupil.getByTestId("room-banner")).toContainText("Alignment Starfield");
    await expect(pupil.getByText("Your instructor restarted this station for you. Do its tasks again from the start.")).toBeVisible();
    await pupil.screenshot({ path: "e2e/artifacts/student-reset-arrival.png" });
    await expect.poll(() => acknowledged).toBe(1);

    const you = save.game.players.you;
    expect(you).toMatchObject({ room: "align", checkpoints: through("trim").map((c) => c.id), answers: trainee.answers, choices: trainee.choices });
    expect(you.parts).toEqual(["docking_vega:brief", "trim_console:brief", "trim_console:work"]);
    const files = new Vfs(save.terminal.fs.root, save.terminal.fs.cwd);
    for (const stale of ["index/star", "index/salmon", "aligned"]) expect(files.exists(`${HOME}/${stale}`), stale).toBe(false);
    for (const made of ["qc/HM27_sensitive_rep1_1_fastqc.html", "trimmed/HM27_sensitive_rep1_1_val_1.fq.gz"]) expect(files.exists(`${HOME}/${made}`), made).toBe(true);
    expect(save.terminal).toMatchObject({ history: ["STAR --genomeDir index/star"], log: [{ s: "star", c: "STAR --genomeDir index/star" }], tasks: {} });

    await pupil.reload();
    await pupil.getByTestId("btn-continue").click();
    await expect(pupil.getByTestId("room-banner")).toContainText("Alignment Starfield");
    expect(errors).toEqual([]);
    expect(acknowledged).toBe(1);
  } finally {
    await pupilContext.close();
  }
});

test("the instructor panel raises K-mer's limits and resets question counts (notes part 4, ADR-0027)", async ({ page }) => {
  const sent: { route: string; body: unknown }[] = [];
  const helper = { perHour: 30, perDay: 600, day: 41, max: { perHour: 500, perDay: 10000 } };
  let asked = 30;
  const student = () => ({ id: "example", email: "student@example.test", maxAct: 2, rooms: [], savedAt: null, progress: null, asked });
  await page.route("**/api/account/**", async (route) => {
    const request = route.request();
    const endpoint = new URL(request.url()).pathname.split("/").at(-1)!;
    const body = request.method() === "GET" ? undefined : request.postDataJSON();
    if (body !== undefined) sent.push({ route: endpoint, body });
    if (endpoint === "session") return route.fulfill({ json: { admin: true, maxAct: 4, rooms: [], save: null, version: null } });
    if (endpoint === "access") return route.fulfill({ json: { admin: true, maxAct: 4, rooms: [] } });
    if (endpoint === "students") return route.fulfill({ json: { access: { maxAct: 1, rooms: [] }, students: [student()], helper } });
    if (endpoint === "profile") return route.fulfill({ json: { access: { maxAct: 1, rooms: [] }, student: { ...student(), terminal: { log: [], history: [] } } } });
    if (endpoint === "helper") { Object.assign(helper, body); return route.fulfill({ json: {} }); }
    if (endpoint === "helper-reset") { helper.day -= asked; asked = 0; if (body.all) helper.day = 0; return route.fulfill({ json: {} }); }
    return route.fulfill({ status: 403, json: {} });
  });
  await page.goto(accountUrl!);
  await page.getByTestId("btn-admin").click();
  const panel = page.getByTestId("admin-panel");
  // a student at the hourly limit: the profile shows it and resets it to 0
  await panel.getByTestId("open-profile").click();
  await expect(panel.getByTestId("profile-kmer")).toHaveText("30 of 30 in the last hour");
  await panel.getByTestId("profile-kmer-reset").click();
  await expect(panel.getByTestId("profile-kmer")).toHaveText("0 of 30 in the last hour");
  await expect(panel.getByTestId("profile-kmer-reset")).toBeDisabled();
  await panel.getByTestId("profile-back").click();
  // the class's limits: an out-of-range value cannot be saved; a raised one can
  await panel.getByTestId("instructor-tab-class").click();
  const kmer = panel.getByTestId("class-kmer");
  await expect(kmer.getByTestId("kmer-day")).toHaveText("The class has asked 11 of its 600 questions in the last 24 hours.");
  await expect(kmer.getByTestId("kmer-save")).toBeDisabled();
  await kmer.getByTestId("kmer-per-hour").fill("501");
  await expect(kmer.getByTestId("kmer-per-hour")).toHaveAttribute("aria-invalid", "true");
  await expect(kmer.getByTestId("kmer-save")).toBeDisabled();
  await kmer.getByTestId("kmer-per-hour").fill("60");
  await kmer.getByTestId("kmer-per-day").fill("1200");
  await kmer.getByTestId("kmer-save").click();
  await expect(kmer.getByTestId("kmer-day")).toHaveText("The class has asked 11 of its 1200 questions in the last 24 hours.");
  await expect(kmer.getByTestId("kmer-save")).toBeDisabled();
  // everyone back to 0, after a confirmation
  await kmer.getByTestId("kmer-reset-all").click();
  await expect(kmer.getByTestId("kmer-confirm")).toBeVisible();
  await expect(kmer.getByTestId("kmer-cancel")).toBeFocused();
  await kmer.getByTestId("kmer-confirm-apply").click();
  await expect(kmer.getByTestId("kmer-day")).toHaveText("The class has asked 0 of its 1200 questions in the last 24 hours.");
  await kmer.scrollIntoViewIfNeeded();
  await page.screenshot({ path: "e2e/artifacts/instructor-kmer.png" });
  expect(sent.filter((r) => r.route !== "profile")).toEqual([
    { route: "helper-reset", body: { id: "example" } },
    { route: "helper", body: { perHour: 60, perDay: 1200 } },
    { route: "helper-reset", body: { all: true } },
  ]);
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
    // ADR-0028: the first launch and its report come before the Sieve
    checkpoints: [...manual, "auto", "pca", "filter"],
    parts: ["align_console:work"],
  });
  await page.reload();
  await page.getByTestId("btn-continue").click();
  await expect(page.getByTestId("hud-room")).toHaveText("Oracle of Dispersion");
});
