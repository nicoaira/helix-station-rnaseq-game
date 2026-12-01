import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

// Production-build checks (static files, as students will load them). Build and serve both, then run:
//   pnpm -C app build       && pnpm -C app/packages/client preview --port 5299 --strictPort
//   pnpm -C app build:e2e   && pnpm -C app/packages/client preview:e2e --port 5298 --strictPort
//   BUILD_URL=http://127.0.0.1:5299 BUILD_E2E_URL=http://127.0.0.1:5298 npx playwright test e2e/build.spec.ts
// BUILD_URL is the exact classroom build (no test API). BUILD_E2E_URL is the same production build made
// with `--mode e2e`, which keeps window.__TTT__ so the Oracle flow can be scripted.
const BUILD = process.env.BUILD_URL;
/** The tube split every game starts with (crossed, mask 170: ADR-0014): genes at padj < 0.05 for ~ line + batch + condition, the one design students run (ADR-0024; real DESeq2). */
const N_SIG_LINE = JSON.parse(readFileSync(new URL("../packages/client/public/data/scenarios/alloc_170.json", import.meta.url), "utf8")).designs.line_batch_condition.summary.n_sig;
const BUILD_E2E = process.env.BUILD_E2E_URL;

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    // Signed-out clients get a 401 from the session endpoint before showing the landing page.
    if (m.location().url.endsWith("/api/account/session") && m.text().includes("401 (Unauthorized)")) return;
    errors.push(m.text());
  });
  return errors;
}

test("classroom build: loads from static files and exposes no test API", async ({ page }) => {
  test.skip(!BUILD, "set BUILD_URL to test the classroom build");
  const errors = trackErrors(page);
  await page.route("**/api/account/session", (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto(BUILD!);
  await expect(page.getByTestId("btn-solo")).toHaveCount(0);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByTestId("sign-in")).toBeVisible();
  expect(await page.evaluate(() => typeof (window as unknown as { __TTT__?: unknown }).__TTT__)).toBe("undefined");
  const pack = await page.request.get(new URL("data/scenarios/alloc_170.json", BUILD).toString());
  expect(pack.ok()).toBe(true);
  expect((await pack.json()).mask).toBe(170);
  await page.screenshot({ path: "e2e/artifacts/41-build-classroom.png" });
  expect(errors).toEqual([]);
});

test("production build (e2e mode): the DESeq2 station loads its recordings from static files", async ({ page }) => {
  test.skip(!BUILD_E2E, "set BUILD_E2E_URL to test the e2e-mode production build");
  const errors = trackErrors(page);
  const term = (cmd: string) => page.evaluate((c) => (window as any).__TTT_TERM__(c), cmd);
  await page.goto(BUILD_E2E!);
  await page.getByTestId("jump-select").selectOption("design");
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  // the Oracle explains; after its last page the console opens its terminal (ADR-0013)
  await page.evaluate(() => (window as any).__TTT__.open("npc_oracle"));
  const step = page.getByTestId("microscope-next");
  const readGuide = async () => {
    for (let i = 0; i < 20; i++) {
      const nx = page.getByTestId("guide-next");
      if (await nx.isDisabled()) break;
      await nx.click();
    }
  };
  await page.getByTestId("seq-next").click(); // the depth scene
  for (let i = 0; i < 12 && (await step.isEnabled()); i++) await step.click();
  await page.getByTestId("seq-next").click(); // guide_deseq: the median of ratios
  await readGuide();
  await page.getByTestId("seq-next").click();
  await page.getByTestId("option-0").click(); // about equal after normalisation
  await page.getByTestId("seq-next").click(); // what TPM is for (scene length)
  for (let i = 0; i < 12 && (await step.isEnabled()); i++) await step.click();
  await page.getByTestId("seq-next").click();
  await page.getByTestId("option-0").click(); // counts, not TPM
  await page.getByTestId("seq-next").click(); // guide_deseq_model: the design formula
  await readGuide();
  await page.getByTestId("seq-next").click(); // "Ask the right question"
  await page.getByTestId("seq-finish").click();
  await page.evaluate(() => (window as any).__TTT__.open("oracle"));
  const rows = page.locator(".xterm-rows");
  await expect.poll(async () => { await term("ls scripts"); return rows.innerText(); }).toContain("01_deseq2.R");
  let k = 0;
  const values = ["~ line + batch + condition", "resistant", "sensitive"];
  const script = readFileSync(new URL("../packages/content/data/de/01_deseq2.R", import.meta.url), "utf8")
    .split("\n")
    .map((line) => (line.trim().startsWith("#") ? line : line.replace(/____/g, () => values[k++] ?? "____")))
    .join("\n");
  await term("edit scripts/01_deseq2.R");
  await page.getByTestId("editor-text").fill(script);
  await page.getByTestId("editor-save").click();
  await term("Rscript scripts/01_deseq2.R");
  await expect(rows).toContainText(new RegExp(`${N_SIG_LINE.toLocaleString("en")}\\s+genes\\s+at\\s+padj`));
  await page.screenshot({ path: "e2e/artifacts/40-build-oracle.png" });
  expect(errors).toEqual([]);
});
