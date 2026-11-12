#!/usr/bin/env node
/**
 * Dev helper (skill `visual-qa`): screenshots of every step of a Magic
 * Microscope scene, from the dev-only viewer /scenes.html.
 *
 *   node tools/dev/shoot-scene.mjs <port> <scene-id> <out-dir> [--advanced] [--motion]
 *
 * Needs a dev server: (cd packages/client && npx vite --host 127.0.0.1 --port <port> --strictPort)
 * Default: reduced motion, so each screenshot shows the END state of a step.
 * --motion: animations on; also saves a mid-animation frame per step.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const [port, scene, out, ...flags] = process.argv.slice(2);
if (!port || !scene || !out) {
  console.error("usage: shoot-scene.mjs <port> <scene-id> <out-dir> [--advanced] [--motion]");
  process.exit(2);
}
const motion = flags.includes("--motion");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
if (flags.includes("--advanced")) await page.addInitScript(() => localStorage.setItem("ttt.guideLevel", "advanced"));
await page.goto(`http://127.0.0.1:${port}/scenes.html?scene=${scene}&rm=${motion ? 0 : 1}`);
await page.waitForSelector(`[data-testid="microscope-${scene}"]`, { timeout: 15000 });
const next = page.locator('[data-testid="microscope-next"]');
for (let i = 0; i < 12; i++) {
  if (motion) {
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${out}/${scene}-s${i}-mid.png` });
    await page.waitForTimeout(4500);
  } else await page.waitForTimeout(250);
  await page.screenshot({ path: `${out}/${scene}-s${i}.png` });
  console.log(`step ${i + 1}: ${await page.locator('[data-testid="microscope-caption"]').innerText()}`);
  if (await next.isDisabled()) break;
  await next.click();
}
console.log(errors.length ? `CONSOLE ERRORS:\n${errors.join("\n")}` : "no console errors");
await browser.close();
