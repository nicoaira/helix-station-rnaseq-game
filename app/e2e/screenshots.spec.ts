import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Page } from "@playwright/test";
import { expect, next, test, watch } from "./fixtures";

/**
 * The landing page's pictures (also shown in the README), made from the running game. Opt-in, because it
 * overwrites committed images:
 *
 *   pnpm -C app screenshots
 *
 * Writes packages/client/src/assets/landing/*.webp at the sizes LandingPage.tsx declares, and the full frames under
 * e2e/artifacts/shots/ for review. Rerun it when the art or these scenes change. The browser itself encodes the
 * WebP files, so no image library is needed.
 */
test.skip(!process.env.TTT_SHOTS, "Set TTT_SHOTS=1 (pnpm -C app screenshots) to rewrite the landing pictures.");
test.use({ viewport: { width: 1280, height: 800 } });

const W = 1280;
const H = 800;
const LANDING = "packages/client/src/assets/landing";
const FRAMES = "e2e/artifacts/shots";
const R1 = "raw_reads/HM27_sensitive_rep1_1.fastq.gz";
const R2 = "raw_reads/HM27_sensitive_rep1_2.fastq.gz";
const SAMPLES = ["HM27", "HM41"].flatMap((line) => ["sensitive", "resistant"].flatMap((c) => [1, 2].map((r) => `${line}_${c}_rep${r}`)));
const SHEET = ["sample,fastq_1,fastq_2,strandedness", ...SAMPLES.map((n) => `${n},fastq/${n}_1.fastq.gz,fastq/${n}_2.fastq.gz,auto`)].join("\n");
const PARAMS = ["input: samplesheet.csv", "outdir: results", "fasta: genome/GRCh38.primary_assembly.genome.fa", "gtf: genome/gencode.v50.annotation.gtf", "trimmer: trimgalore", "aligner: star_salmon"].join("\n");

type Box = { x: number; y: number; width: number; height: number };

const api = <T>(page: Page, expr: string) => page.evaluate((e) => (0, eval)(e), expr) as Promise<T>;
const term = (page: Page, cmd: string) => page.evaluate((c) => (window as any).__TTT_TERM__(c), cmd);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The world without the DOM overlay on top of it: room card, progress bar, banner, "E" prompt and toasts. */
async function hideOverlay(page: Page) {
  await page.addStyleTag({
    content: "[data-testid=hud], [data-testid=room-banner], [data-testid=interact-prompt], .toast-stack { display: none !important; }",
  });
}

async function start(page: Page, checkpoint?: string) {
  await page.goto("/");
  if (checkpoint) {
    await page.getByTestId("jump-select").selectOption(checkpoint);
    await page.getByTestId("btn-jump").click();
  } else {
    await page.getByTestId("btn-solo").click();
  }
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  await page.waitForTimeout(400);
}

/** A station's R script with its blanks filled in order (comment lines keep theirs). */
function fillScript(name: string, values: string[]): string {
  let k = 0;
  return readFileSync(new URL(`../packages/content/data/de/${name}`, import.meta.url), "utf8")
    .split("\n")
    .map((line) => (line.trim().startsWith("#") ? line : line.replace(/____/g, () => values[k++] ?? "____")))
    .join("\n");
}

async function readGuide(page: Page) {
  for (let i = 0; i < 20; i++) {
    const nx = page.getByTestId("guide-next");
    if (await nx.isDisabled()) break;
    await nx.click();
  }
}

const union = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
};

/** `box` grown to the aspect ratio `w`:`h` around its centre (at least `w` × `h`), kept inside the frame. */
function fit(box: Box, w: number, h: number): Box {
  let width = Math.max(box.width, w);
  let height = Math.max(box.height, h);
  if (width / height > w / h) height = (width * h) / w;
  else width = (height * w) / h;
  width = Math.min(width, W);
  height = Math.min(height, H);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return {
    x: Math.round(clamp(cx - width / 2, 0, W - width)),
    y: Math.round(clamp(cy - height / 2, 0, H - height)),
    width: Math.round(width),
    height: Math.round(height),
  };
}

/** A `w` × `h` crop centred on the trainee (a little above the feet, where the sprite and what it carries are). */
async function aroundTrainee(page: Page, w: number, h: number): Promise<Box> {
  const text = await api<string>(page, "window.__TTT__.text()");
  const [, tx, ty] = text.match(/tile=(\d+),(\d+)/)!.map(Number);
  const at = await api<{ x: number; y: number }>(page, `window.__TTT__.screenOf({ tx: ${tx}, ty: ${ty} })`);
  return fit({ x: at.x - w / 2, y: at.y - 40 - h / 2, width: w, height: h }, w, h);
}

/**
 * Save `crop` (CSS pixels) of the current frame as a `width` × `height` WebP, and the whole frame as PNG for review.
 * Panels with text are captured at device scale 2 and scaled down, so their small text stays sharp.
 */
async function save(page: Page, name: string, box: Box, width = 840, height = 420) {
  const png = await page.screenshot({ path: `${FRAMES}/${name}.png` });
  const dpr = await page.evaluate(() => devicePixelRatio);
  const crop = { x: box.x * dpr, y: box.y * dpr, width: box.width * dpr, height: box.height * dpr };
  // a blank page encodes it: the game's own page is left alone
  const blank = await page.context().newPage();
  const url = await blank.evaluate(
    async ({ src, crop, width, height }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      // pixel art stays sharp at 1:1; a scaled crop (panels with text) is smoothed
      ctx.imageSmoothingEnabled = crop.width !== width;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
      return canvas.toDataURL("image/webp", 0.9);
    },
    { src: `data:image/png;base64,${png.toString("base64")}`, crop, width, height },
  );
  await blank.close();
  expect(url.startsWith("data:image/webp;base64,")).toBe(true);
  const out = `${LANDING}/${name}.webp`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
}

test("the Docking Bay, where Dr. Vega waits", async ({ page }) => {
  await start(page);
  await hideOverlay(page);
  await expect.poll(() => api<string>(page, "window.__TTT__.text()")).toContain("room=docking");
  await page.waitForTimeout(800);
  await save(page, "docking", { x: 0, y: 0, width: W, height: H }, W, H);
});

test("at the Library Bench with the tube rack", async ({ page }) => {
  await start(page, "ligation");
  await hideOverlay(page);
  await page.waitForTimeout(800);
  expect(await api<string>(page, "window.__TTT__.text()")).toMatch(/room=library .*pose=carry/);
  await save(page, "lab", await aroundTrainee(page, 840, 420));
});

test.describe("scaled panels", () => {
  test.use({ deviceScaleFactor: 2 });

  test("Phred, keeper of the QC Observatory, says hello", async ({ page }) => {
    await start(page, "qc");
    await api(page, "window.__TTT__.open('phred')");
    const panel = page.getByTestId("sequence-panel");
    await expect(panel).toContainText("your arrival gets a Q35");
    await expect(page.getByTestId("stage-portrait").getByTestId("portrait")).toBeVisible();
    await page.waitForTimeout(800);
    await save(page, "crew", fit((await panel.boundingBox())!, 840, 420));
  });

  test("the Magic Microscope: adapters on a fragment", async ({ page }) => {
    await start(page, "ligation");
    await api(page, "window.__TTT__.open('liga')");
    await next(page, 2); // "Catching the messenger RNA", then its scene
    await watch(page);
    await next(page, 2); // "Fragment and copy", then its scene
    await watch(page);
    await next(page, 2); // "A meets T", then the ligation scene
    const scene = page.getByTestId("microscope-ligation");
    await expect(scene).toBeVisible();
    await watch(page);
    await expect(page.getByTestId("microscope-caption")).toContainText("5/5.");
    await page.waitForTimeout(600);
    const box = union((await scene.locator(".scope").boundingBox())!, (await scene.locator(".scope-controls").boundingBox())!);
    await save(page, "microscope", fit(box, 840, 420));
  });

  test("a real FastQC report of the trainee's own run", async ({ page }) => {
    await start(page, "qc");
    await api(page, "window.__TTT__.open('phred')");
    await next(page); // Phred's table
    await next(page); // 'F' → Q37
    await page.getByTestId("option-1").click();
    await next(page); // Q30 → 1 in 1,000
    await page.getByTestId("option-2").click();
    await next(page, 2); // "I only ever pressed the button", then the FastQC guide
    await readGuide(page);
    await next(page);
    await expect(page.getByTestId("terminal")).toBeVisible();
    await term(page, "mkdir qc");
    await term(page, `fastqc --outdir qc ${R1} ${R2}`);
    await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
    await term(page, "open qc/HM27_sensitive_rep1_1_fastqc.html");
    const viewer = page.getByTestId("report-viewer");
    await expect(viewer).toBeVisible();
    // FastQC's own summary links to its modules: open the quality plot
    await page.frameLocator("[data-testid=report-frame]").getByRole("link", { name: "Per base sequence quality", exact: true }).click();
    await page.waitForTimeout(800);
    // the report panel's full width, from its top: the terminal behind it stays out of the picture
    const v = (await viewer.boundingBox())!;
    await save(page, "qc", { x: v.x, y: v.y, width: v.width, height: Math.min(v.height, v.width / 2) });
  });

  test("Trim Galore run by hand, beside the station's requirements", async ({ page }) => {
    await start(page, "trim");
    await api(page, "window.__TTT__.open('npc_cutter')");
    await next(page);
    await readGuide(page);
    await next(page, 2);
    await expect(page.getByTestId("terminal")).toBeVisible();
    await page.waitForTimeout(300);
    // the run plays at its real pace (Cutter's repeat on all eight tubes follows): caught when both summaries show
    const cmd = `trim_galore --paired --adapter AGATCGGAAGAGC --output_dir trimmed --cores 4 --fastqc ${R1} ${R2}`;
    const run = page.evaluate((c) => (window as any).__TTT_TERM__(c, { realtime: true }), cmd).catch(() => undefined);
    const terminal = page.getByTestId("terminal");
    await expect
      .poll(() => terminal.locator(".xterm-rows").innerText(), { timeout: 30000, intervals: [50] })
      .toMatch(/Summary \(Read 2\)[\s\S]*Reads with adapters:\s+\d/);
    const box = union((await terminal.boundingBox())!, (await page.locator(".term-side").boundingBox())!);
    await save(page, "terminal", fit(box, 840, 420));
    await page.close();
    await run;
  });

  test("one nextflow run of nf-core/rnaseq at the Flow Engine", async ({ page }) => {
    await start(page, "auto");
    await api(page, "window.__TTT__.open('npc_vega_control')");
    await next(page);
    await readGuide(page);
    await next(page);
    await expect(page.getByTestId("file-box")).toBeVisible();
    await page.getByTestId("file-upload").setInputFiles({ name: "samplesheet.csv", mimeType: "text/csv", buffer: Buffer.from(SHEET) });
    await expect(page.locator(".xterm-rows")).toContainText("Samplesheet valid: 8 samples");
    await page.getByTestId("file-tab-params.yaml").click();
    await page.getByTestId("file-upload").setInputFiles({ name: "params.yaml", mimeType: "text/yaml", buffer: Buffer.from(PARAMS) });
    await expect(page.locator(".xterm-rows")).toContainText("passes the schema check");
    await term(page, "nextflow run nf-core/rnaseq -r 3.27.0 -profile docker -params-file params.yaml");
    await expect(page.getByTestId("terminal-task")).toContainText("Done", { timeout: 30000 });
    await expect(page.locator(".xterm-rows")).toContainText("Pipeline completed successfully");
    await page.waitForTimeout(600);
    const t = (await page.getByTestId("terminal").boundingBox())!;
    await save(page, "pipeline", fit({ x: t.x, y: t.y + t.height - 420, width: t.width, height: 420 }, 840, 420));
  });

  test("the volcano plot drawn from real DESeq2 results", async ({ page }) => {
    await start(page, "enrich");
    await api(page, "window.__TTT__.open('volcano_screen')");
    await expect(page.getByTestId("terminal")).toBeVisible();
    await page.waitForTimeout(300);
    const script = "scripts/02_volcano.R";
    await term(page, `edit ${script}`);
    await page.getByTestId("editor-text").fill(fillScript("02_volcano.R", ["0.05", "1", "log2FoldChange", "padj"]));
    await page.getByTestId("editor-save").click();
    await term(page, `Rscript ${script}`);
    await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
    await term(page, "open de/volcano.png");
    await expect(page.getByTestId("chart-volcano")).toBeVisible();
    await page.waitForTimeout(1000);
    const chart = (await page.getByTestId("chart-volcano").boundingBox())!;
    await save(page, "results", fit({ x: chart.x - 8, y: chart.y - 8, width: chart.width + 16, height: chart.height + 16 }, 840, 420));
  });
});

test("the Command Deck with both pipeline panels lit", async ({ page }) => {
  await start(page, "results");
  await hideOverlay(page);
  expect(await api<string>(page, "window.__TTT__.text()")).toMatch(/room=launch_bay .*panels=6\/4/);
  await api(page, "window.__TTT__.zoom(2)"); // the whole room at 1:1
  await page.waitForTimeout(1000);
  // the camera does not centre the room: crop around it, from the top of the panel wall (three tiles above the
  // floor) to the bottom wall (map.ts, ROOMS launch_bay: floor x 9–30, y 82–90); screenOf gives tile centres
  const at = (tx: number, ty: number) => api<{ x: number; y: number }>(page, `window.__TTT__.screenOf({ tx: ${tx}, ty: ${ty} })`);
  const [a, b] = [await at(8, 79), await at(31, 91)];
  const tile = (await at(9, 79)).x - a.x; // one tile on screen
  await save(page, "deck", fit({ x: a.x - tile / 2, y: a.y - tile / 2, width: b.x - a.x + tile, height: b.y - a.y + tile }, 840, 420));
});

test("carrying the data drive along the Conduit", async ({ page }) => {
  await start(page, "trim");
  await hideOverlay(page);
  await page.waitForTimeout(400);
  expect(await api<string>(page, "window.__TTT__.text()")).toMatch(/room=trim .*pose=carry .*drive=raw/);
  // out of Cutter's way, into the corridor along the Conduit
  const tileX = async () => Number((await api<string>(page, "window.__TTT__.text()")).match(/tile=(\d+),/)![1]);
  await page.keyboard.down("d");
  await expect.poll(tileX, { timeout: 8000, intervals: [50] }).toBeGreaterThanOrEqual(11);
  await page.keyboard.up("d");
  await page.keyboard.press("s"); // turn to face the camera
  await expect.poll(() => api<string>(page, "window.__TTT__.text()")).toMatch(/facing=down anim=idle pose=carry/);
  await page.waitForTimeout(600);
  await save(page, "drive", await aroundTrainee(page, 840, 420));
});
