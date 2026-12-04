import { readFileSync } from "node:fs";
import type { Locator, Page } from "@playwright/test";
import type { AllocationPack } from "../packages/client/src/scenario";
import { expect, next, termText, test, watch } from "./fixtures";

// the practice run's own numbers: they change whenever tube 1 is recorded again (tools/manual-capture, ADR-0020)
const RUNS = JSON.parse(readFileSync(new URL("../packages/content/data/manual/manual_runs.json", import.meta.url), "utf8"));
const recorded = (step: string, path: string): string => RUNS.runs[step].files.find((f: { path: string }) => f.path === path).text;
const WITH_ADAPTERS = /Reads with adapters:\s+(\S+ \(\S+\))/.exec(recorded("trimgalore.run", "trimmed/HM27_sensitive_rep1_1.fastq.gz_trimming_report.txt"))![1];
const UNIQUE = /Uniquely mapped reads % \|\s+(\S+)/.exec(recorded("star.align", "aligned/HM27_sensitive_rep1.Log.final.out"))![1];
// the MultiQC general statistics of the full runs (run_v4b): they change whenever the runs are read in again
const QC = JSON.parse(readFileSync(new URL("../packages/content/data/fastq/qc_metrics.json", import.meta.url), "utf8")).libraries;

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });
const api = (page: Page, expr: string) => page.evaluate(expr);
const term = (page: Page, cmd: string) => page.evaluate((c) => (window as any).__TTT_TERM__(c), cmd);

// all eight tubes go through the pipeline, the flagged tube 6 (HM41_sensitive_rep2) too: it is left out at the Control Room (ADR-0015)
const SAMPLES = ["HM27", "HM41"].flatMap((line) => ["sensitive", "resistant"].flatMap((c) => [1, 2].map((r) => `${line}_${c}_rep${r}`)));
const SHEET = ["sample,fastq_1,fastq_2,strandedness", ...SAMPLES.map((n) => `${n},fastq/${n}_1.fastq.gz,fastq/${n}_2.fastq.gz,auto`)].join("\n");
const PARAMS = ["input: samplesheet.csv", "outdir: results", "fasta: genome/GRCh38.primary_assembly.genome.fa", "gtf: genome/gencode.v50.annotation.gtf", "trimmer: trimgalore", "aligner: star_salmon"];
const R1 = "raw_reads/HM27_sensitive_rep1_1.fastq.gz";
const R2 = "raw_reads/HM27_sensitive_rep1_2.fastq.gz";
const T1 = "trimmed/HM27_sensitive_rep1_1_val_1.fq.gz";
const T2 = "trimmed/HM27_sensitive_rep1_2_val_2.fq.gz";
const LAUNCH = "nextflow run nf-core/rnaseq -r 3.27.0 -profile docker -params-file params.yaml";

async function trackErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

async function jumpTo(page: Page, checkpoint: string) {
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption(checkpoint);
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  await page.waitForTimeout(300);
}

/** Turn every page of an illustrated guide (the sequence's Next stays locked until the last page). */
async function readGuide(page: Page) {
  for (let i = 0; i < 20; i++) {
    const nx = page.getByTestId("guide-next");
    if (await nx.isDisabled()) break;
    await nx.click();
  }
}

async function editFile(page: Page, file: string, content: string) {
  await term(page, `edit ${file}`);
  await page.getByTestId("editor-text").fill(content);
  await page.getByTestId("editor-save").click();
}

test("FASTQ Intake: Dr. Vega explains, then the inspection computer opens the terminal and read questions", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "reads");
  // the drive was filled at the sequencer's workstation (checkpoint fastq): it is already in the trainee's hands
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=0000000000 .*drive=raw/);
  await expect(page.getByTestId("hud-drive")).toContainText("raw reads");
  // Dr. Vega stands beside the workstation: she is where the gold marker points
  expect(await api(page, "window.__TTT__.text()")).toContain("objective=npc_vega_launch");
  await api(page, "window.__TTT__.open('npc_vega_launch')");
  await next(page, 2);
  await watch(page); // inside a FASTQ file
  // its last step: line 4 holds one quality character per base; decoding them is Phred's lesson (2026-11-27)
  await expect(page.getByTestId("microscope-caption")).toContainText("Line 4 holds one quality character per base");
  await page.waitForTimeout(600);
  await shot(page, "30a-fastq-quality-line");
  await next(page); // the explanation is over: on to the workstation, which opens its terminal at once
  await expect(page.getByTestId("seq-count")).toHaveText("1 / 3"); // terminal, reads question, practice slice: no Phred question here (2026-11-27)
  // the three tasks: list the fastq folder (not raw_reads: instructor's note, 2026-11-24), look at one read, count the lines
  const task = page.getByTestId("terminal-task");
  await expect(task).toContainText("List the files in the folder fastq");
  await expect(task).not.toContainText("raw_reads");
  // goals, not commands: the manuals beside the terminal say how (instructor's request, 2026-11-27)
  for (const cmd of ["ls -l fastq", "| head -n", "| wc -l"]) await expect(task).not.toContainText(cmd);
  for (const m of ["ls", "zcat", "head", "wc"]) await expect(page.getByTestId(`manual-${m}`)).toHaveText(`${m} manual`);
  await expect(page.getByTestId("manual-pipe")).toHaveText("Pipe (|) manual");
  // the hints point to a manual and an option, then give the shapes with blanks, never the whole command
  for (let i = 0; i < 3; i++) await page.getByTestId("terminal-hint").click();
  await expect(page.getByTestId("terminal-hints")).toContainText("zcat __ | head __ __");
  await expect(page.getByTestId("terminal-hints")).toContainText("Pipe (|) manual");
  const dock = page.getByTestId("manual-viewer");
  await page.getByTestId("manual-head").click();
  await expect(dock.getByTestId("manual-page-head")).toContainText("--lines=N");
  await expect(page.locator(".toast")).toHaveCount(0, { timeout: 10_000 }); // the toast "Now use …" fades: a clear screenshot
  await shot(page, "30a-launch-manual-head");
  await term(page, "man pipe");
  await expect(dock.getByTestId("manual-page-pipe")).toContainText("command1 | command2");
  await shot(page, "30b-launch-manual-pipe");
  await page.getByTestId("terminal-show-task").click();
  await term(page, "ls -l fastq");
  await expect(page.locator(".xterm-rows")).toContainText("HM41_resistant_rep2_2.fastq.gz");
  await term(page, "zcat fastq/HM27_sensitive_rep1_1.fastq.gz|head -n4"); // no spaces around | and -n4: also ticks
  await expect(page.getByTestId("terminal-task")).not.toContainText("Done");
  await term(page, "zcat fastq/HM27_sensitive_rep1_1.fastq.gz | wc -l");
  await expect(page.locator(".xterm-rows")).toContainText("111041048");
  await expect(page.getByTestId("terminal-task")).toContainText("Done");
  // tools are installed at their own station only
  await term(page, "fastqc --help");
  await expect(page.locator(".xterm-rows")).toContainText("not installed at this console");
  await shot(page, "30-launch-bay");
  // how many reads? The line count was on screen; nobody said "divide by four"
  await next(page);
  await expect(page.locator(".bubble")).toContainText("How many reads does the file");
  await page.getByTestId("option-1").click(); // the number of lines
  await expect(page.locator(".feedback")).toContainText("number of lines");
  await page.getByTestId("option-0").click();
  await expect(page.locator(".feedback")).toContainText("four");
  await next(page); // "A practice slice": the quality characters wait for Phred
  await expect(page.locator(".bubble")).not.toContainText("ASCII");
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(400);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=1000000000 .*drive=raw/);
  // a long file on the screen is cut after 50 lines, with a note that says so (instructor's notes, 2026-11-23)
  await api(page, "window.__TTT__.open('launch_console')");
  await term(page, "clear");
  await term(page, "zcat fastq/HM27_sensitive_rep1_1.fastq.gz");
  await expect(page.locator(".xterm-rows")).toContainText("Output cut after 50 of 111,041,048 lines");
  await expect(page.locator(".xterm-rows")).toContainText("head -n 20 <file>");
  expect(errors).toEqual([]);
});

test("Trimming Mill: use the docked manual and open a separate reference tab without losing a draft", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "trim");
  await api(page, "window.__TTT__.open('npc_cutter')");
  await next(page);
  await readGuide(page);
  await next(page, 2);
  const terminal = page.getByTestId("terminal");
  const input = terminal.locator(".xterm-helper-textarea");
  const rows = terminal.locator(".xterm-rows");
  const dock = page.getByTestId("manual-viewer");
  const screenWidth = () => terminal.locator(".xterm-screen").evaluate((el) => el.clientWidth);
  const normalWidth = await screenWidth();

  await term(page, "ls raw_reads");
  await input.focus();
  await page.keyboard.type("trim_ga");
  await page.keyboard.press("Tab"); // xterm still owns Tab completion
  await page.keyboard.type("--paired");
  const args = ` --cores 4 --output_dir trimmed ${R1} ${R2}`;
  const draft = `trim_galore --paired --adapter AGATCGGAAGAGC${args}`;
  // xterm shows wrapped rows in separate elements; join them to spot truncation or duplication.
  const rendered = async () => ((await rows.textContent()) ?? "").replaceAll(" ", " ");
  await page.keyboard.type(` --adapter AGATCGGAAGAGC${args}`);
  await expect.poll(rendered).toContain(draft);
  await page.keyboard.press("Escape"); // let keyboard users leave xterm without losing their draft
  await expect(page.getByTestId("seq-close")).toBeFocused();
  const manualButton = page.getByTestId("manual-trimgalore");
  for (let i = 0; i < 8 && !(await manualButton.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(manualButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(input).toBeFocused();
  await expect(dock.getByText("--adapter", { exact: true })).toBeVisible();
  await expect.poll(screenWidth).toBeLessThan(normalWidth);
  const termBox = (await terminal.boundingBox())!;
  const dockBox = (await dock.boundingBox())!;
  expect(termBox.x + termBox.width).toBeLessThan(dockBox.x);
  expect(dockBox.width).toBeGreaterThan(400);
  expect(dockBox.x + dockBox.width).toBeLessThan(page.viewportSize()!.width);
  const body = dock.locator(".doc-body");
  expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);

  await expect.poll(rendered).toContain(draft);
  await page.keyboard.press("Home");
  await page.keyboard.type("#");
  await expect.poll(rendered).toContain(`#${draft}`);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("End");
  await shot(page, "terminal-manual-laptop");
  const [reference] = await Promise.all([page.waitForEvent("popup"), page.getByTestId("manual-new-tab").click()]);
  reference.on("pageerror", (e) => errors.push(String(e)));
  await expect(reference).toHaveURL(/\?manual=trimgalore$/);
  await expect(reference).toHaveTitle("Trim Galore manual");
  await expect(reference.getByRole("main").getByText("--adapter", { exact: true })).toBeVisible();
  await expect(reference.locator("canvas")).toHaveCount(0);
  await shot(reference, "terminal-manual-new-tab");
  await reference.keyboard.press("PageDown");
  await expect.poll(() => reference.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await reference.close();

  // Read with the keyboard, then switch the sidebar without clearing the command or history.
  await body.focus();
  await page.keyboard.press("Space");
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.getByTestId("terminal-show-task").click();
  await expect(page.getByTestId("terminal-task")).toBeVisible();
  await expect.poll(screenWidth).toBe(normalWidth);
  await expect.poll(rendered).toContain(draft);
  await page.getByTestId("terminal-show-manual").click();
  await expect.poll(screenWidth).toBeLessThan(normalWidth);
  await expect.poll(rendered).toContain(draft);
  await expect.poll(() => body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await input.focus();
  await page.keyboard.press("Home");
  await page.keyboard.type("#");
  await expect.poll(rendered).toContain(`#${draft}`);
  expect((await rendered()).split(draft)).toHaveLength(2);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await page.getByTestId("terminal-show-task").click();
  await expect(page.getByTestId("req-trim.fastqc")).toHaveClass(/bad/);
  await expect(page.getByTestId("req-trim.adapter")).toHaveClass(/ok/);
  await input.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Home");
  await page.keyboard.type("#");
  await expect(rows).toContainText("#trim_galore --paired --adapter AGATCGGAAGAGC");
  expect(errors).toEqual([]);
});

test("Trimming Mill: Trim Galore by hand, then read the real report", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "trim");
  await api(page, "window.__TTT__.open('npc_cutter')");
  await next(page);
  await readGuide(page);
  await next(page, 2);
  await term(page, `trim_galore --adapter AGATCGGAAGAGC --cores 4 --output_dir trimmed ${R1} ${R2}`);
  await expect(page.getByTestId("req-trim.paired")).toHaveClass(/bad/);
  await expect(page.getByTestId("req-trim.cores")).toHaveClass(/ok/);
  await term(page, `trim_galore --paired --adapter AGATCGGAAGAGC --cores 4 --output_dir trimmed ${R1} ${R2}`);
  await expect(page.getByTestId("req-trim.fastqc")).toHaveClass(/bad/); // the quality check of the trimmed reads was not asked for
  // the adapter must be named (instructor's decision, 2026-11-24): without --adapter the command is not run
  await term(page, `trim_galore --paired --cores 4 --fastqc --output_dir trimmed ${R1} ${R2}`);
  await expect(page.getByTestId("req-trim.adapter")).toHaveClass(/bad/);
  await term(page, "clear");
  await term(page, `trim_galore --paired --cores 4 --fastqc -a AGATCGGAAGAGC --output_dir trimmed ${R1} ${R2}`);
  // the trainee's own run, before Cutter's repeats (theirs say "on full/trimmed/…")
  await expect.poll(() => termText(page), { timeout: 20000 }).toContain("Running FastQC on trimmed/HM27_sensitive_rep1_1_val_1.fq.gz");
  expect(await termText(page)).toContain("Pairs removed:");
  // ADR-0020, ADR-0021: Cutter then repeats the command on the full files of all eight tubes
  await expect(page.locator(".xterm-rows")).toContainText("Cutter ran your command on the full files of all 8 tubes", { timeout: 60000 });
  await expect(page.locator(".xterm-rows")).toContainText("ls full/trimmed");
  // the station is not done until the trainee has looked at the report of the trimmed reads
  await expect(page.getByTestId("terminal-task")).not.toContainText("requirements met");
  // the texts beside the terminal stay inside their boxes: file paths have no spaces and must wrap
  // (instructor's screenshot, 2026-11-24)
  const spill = await page.locator(".term-side").evaluate((side) =>
    [side, ...Array.from(side.querySelectorAll<HTMLElement>(".task, .task *"))].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "inline").map((el) => `${el.className}: ${(el.textContent ?? "").slice(0, 40)}`),
  );
  expect(spill).toEqual([]);
  await expect(page.locator(".term-side")).toContainText("HM27_sensitive_rep1_1_val_1_fastqc.html");
  await term(page, "open trimmed/HM27_sensitive_rep1_1_val_1_fastqc.html");
  await expect(page.getByTestId("report-viewer")).toBeVisible();
  await expect(page.getByTestId("report-frame")).toHaveAttribute("src", "data/fastqc/manual/HM27_sensitive_rep1_1_val_1_fastqc.html");
  await shot(page, "31b-trimmed-report");
  await page.getByTestId("report-close").click();
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
  await term(page, "clear");
  await term(page, "head -n 24 trimmed/HM27_sensitive_rep1_1.fastq.gz_trimming_report.txt");
  await expect(page.locator(".xterm-rows")).toContainText(WITH_ADAPTERS);
  await shot(page, "31-trim-by-hand");
  // ADR-0020: Cutter explains the read lengths of the trimmed report (the page was on the practice MultiQC report)
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("Trimming changes read length");
  await next(page); // a HM27_sensitive_rep1_1 read with the adapter at base 51 (adapter_reads.json, examples[1])
  await page.getByTestId("option-0").click();
  await expect(page.locator(".feedback")).toContainText("50");
  // that question is Cutter's last. Removed: the question comparing the two reports of read 1, the one on why the
  // report counts so many "reads with adapters" (instructor, 2026-11-25: the guide slide before it gives the answer)
  // and the choice of a quality cutoff of 20 or 30 (instructor's notes part 4, 2026-12-01)
  await expect(page.getByTestId("seq-finish")).toBeEnabled();
  await expect(page.getByTestId("sequence-panel")).not.toContainText("Which cutoff would you choose");
  expect(errors).toEqual([]);
});

test("Alignment Starfield and Salmon Run: fetch the reference at the console, build STAR's index with the given command, align, count from STAR's BAM alone, then the optional transcripts, Salmon's index and strand check", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = await trackErrors(page);
  const BASE = "https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human";
  await jumpTo(page, "align");
  await api(page, "window.__TTT__.open('npc_nav')");
  await next(page);
  await expect(page.getByTestId("guide-guide_star")).toBeVisible();
  // one route for everyone (ADR-0018), with no level switch; since the instructor's notes part 4 the reference and the
  // index are explained in this guide (13 pages), not in "going deeper" guides
  await expect(page.getByTestId("guide-count")).toHaveText("1 / 13");
  await expect(page.getByTestId("level-advanced")).toHaveCount(0);
  await expect(page.getByTestId("guide-slide")).toContainText("You build it once");
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-align")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-why_index")).toBeVisible();
  await shot(page, "32-star-guide");
  await readGuide(page);
  await next(page, 2);
  // ---- the reference is fetched here, where it is first needed
  const link = page.getByTestId("console-link");
  await expect(link).toHaveAttribute("href", "https://www.gencodegenes.org/human/release_50.html");
  await expect(link).toHaveAttribute("target", "_blank");
  await term(page, "ls");
  await expect(page.locator(".xterm-rows")).not.toContainText("genome");
  await term(page, `wget -P genome ${BASE}/release_47/gencode.v47.annotation.gtf.gz`); // another release
  await expect(page.getByTestId("req-gtf.release")).toHaveClass(/bad/);
  await term(page, `wget -P genome ${BASE}/release_50/gencode.v50.annotation.gtf.gz`);
  await expect(page.getByTestId("req-step-refs.gtf")).toHaveClass(/done/);
  await expect(page.locator(".xterm-rows")).toContainText("saved [124527720/124527720]");
  await shot(page, "50-refs-wget");
  await term(page, `wget -P genome ${BASE}/release_50/GRCh38.p14.genome.fa.gz`); // the genome with alternative copies
  await expect(page.getByTestId("req-fasta.file")).toHaveClass(/bad/);
  await term(page, `wget -P genome ${BASE}/release_50/GRCh38.primary_assembly.genome.fa.gz`);
  await expect(page.locator(".xterm-rows")).not.toContainText("the long one");
  await term(page, "clear");
  await term(page, "gunzip genome/*.gz");
  await expect(page.getByTestId("req-step-star.unzip")).toHaveClass(/done/);
  await term(page, "ls -l genome");
  await expect(page.locator(".xterm-rows")).toContainText("gencode.v50.annotation.gtf");
  await expect(page.locator(".xterm-rows")).not.toContainText("gtf.gz"); // each .gz was replaced by its unpacked file
  await shot(page, "51-refs-done");
  // ---- the route goes on in order (instructor's notes part 4): 4. the annotation's first lines, 5. the index, built
  // with the command the console gives, 6. the alignment, 7. its summary, 8. its first alignments; nothing is optional
  await expect(page.getByTestId("extra-steps")).toHaveCount(0);
  await expect(page.getByTestId("route-task-0")).toHaveClass(/current/);
  await term(page, "clear");
  await term(page, "head -n 7 genome/gencode.v50.annotation.gtf");
  await expect(page.locator(".xterm-rows")).toContainText("##provider: GENCODE");
  await expect(page.getByTestId("route-task-0")).toHaveClass(/done/);
  const given = page.getByTestId("given-command-star.index");
  await expect(given).toContainText("STAR --runMode genomeGenerate --genomeDir star_index");
  await expect(given.locator("code")).toHaveCSS("font-family", /mono/i);
  await shot(page, "33a-star-given-command");
  await term(page, "clear");
  // option names are case-sensitive: STAR's own error
  await term(page, "STAR --runmode genomeGenerate");
  await expect(page.locator(".xterm-rows")).toContainText("unrecognized parameter name");
  const align = (dir: string) => `STAR --genomeDir ${dir} --readFilesIn ${T1} ${T2} --readFilesCommand zcat --runThreadN 12 --outFileNamePrefix aligned/HM27_sensitive_rep1. --outSAMtype BAM Unsorted --quantMode TranscriptomeSAM`;
  await term(page, align("star_index")); // the index is not built yet
  await expect(page.getByTestId("req-align.index")).toHaveClass(/bad/);
  await term(page, (await given.locator("code").textContent())!);
  await expect(page.getByTestId("req-step-star.index")).toHaveClass(/done/);
  await expect(page.locator(".xterm-rows")).toContainText("finished successfully");
  await shot(page, "33b-star-index-built");
  // the index's text files read as text (notes part 4: cat showed binary)
  await term(page, "clear");
  await term(page, "cat star_index/genomeParameters.txt");
  await expect(page.locator(".xterm-rows")).toContainText("versionGenome");
  await term(page, "clear");
  await term(page, align("star_index")); // STAR creates the folder aligned itself
  // two looks are left: STAR's summary and, since ADR-0021, the first alignments
  await expect(page.locator(".xterm-rows")).toContainText("2 things are left in the list");
  await expect(page.getByTestId("terminal-task")).not.toContainText("requirements met");
  await term(page, "clear");
  await term(page, "cat aligned/HM27_sensitive_rep1.Log.final.out");
  await expect(page.locator(".xterm-rows")).toContainText(UNIQUE);
  await shot(page, "33-star-by-hand");
  // the guide on Log.final.out opens from the route, under its task
  await page.getByTestId("route-guide-guide_star_log").click();
  await expect(page.getByTestId("deeper-viewer")).toContainText("82.55%");
  await page.getByTestId("guide-close").click();
  // ADR-0021: the first alignments of the BAM (real samtools 1.24 output): a pair that fits two places, then line 7's
  // spliced read, which Nav asks about
  await term(page, "clear");
  await term(page, "samtools view aligned/HM27_sensitive_rep1.Aligned.out.bam | head");
  const sam = (await termText(page)).split("\n").filter((l) => l.startsWith("A00001:"));
  expect(sam).toHaveLength(10);
  expect(sam[0]).toContain("NH:i:2");
  expect(sam[6]).toContain(" 76M137N23M "); // the terminal shows the tabs as spaces
  await shot(page, "33c-samtools-head");
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met");
  await expect(page.getByTestId("route-guide-guide_star_bam")).toBeVisible();
  await next(page);
  await page.getByTestId("option-0").click();
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("Line 7 of your BAM");
  await page.getByTestId("option-0").click();
  await expect(page.locator(".feedback")).toContainText("splice-aware");
  // the question on a GTF of another build is gone (notes part 4): line 7 is the last one
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(400);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=1111000000 .*drive=bam/);

  // ---- Salmon: Salma explains; the console beside her is the computer
  await api(page, "window.__TTT__.goto('salmon')");
  await api(page, "window.__TTT__.open('npc_salma')");
  await expect(page.getByTestId("sequence-panel")).toContainText("Your reads are mapped. Now let's quantify");
  await next(page);
  await expect(page.getByTestId("guide-guide_salmon")).toBeVisible();
  // the main guide's fourth page, after the isoforms scene and the gene counts, just before the command: two routes to
  // Salmon's counts (ADR-0026 G), in params-file form; the course's own lane is marked. It fits 1280×720 unscrolled.
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-salmon_isoforms")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await page.getByTestId("guide-next").click();
  const flow = page.getByTestId("guide-flow");
  await expect(flow).toContainText("aligner: star_salmon");
  await expect(flow).toContainText("pseudo_aligner: salmon");
  await expect(flow).toContainText("skip_alignment: true");
  await expect(flow.locator(".flow-lane.ours")).toContainText("This course");
  await expect(flow).toContainText("quant.sf");
  await expect(page.getByTestId("guide-next")).toBeInViewport({ ratio: 1 });
  await shot(page, "34-salmon-two-routes");
  await readGuide(page);
  await expect(page.getByTestId("guide-count")).toHaveText("5 / 5");
  await expect(page.getByTestId("guide-slide")).toContainText("From idea to command");
  await next(page, 2);
  // class route: one counting command, from STAR's BAM alone (ADR-0026 H, 2026-12-02): no index, no transcript file;
  // Salmon finds the library type itself (A). The transcript download and the index are optional steps.
  await expect(page.getByTestId("req-step-salmon.quant")).toHaveClass(/current/);
  await expect(page.getByTestId("given-command-salmon.index")).toHaveCount(0);
  const quant = "salmon quant --alignments aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam --threads 8 --output quant/HM27_sensitive_rep1";
  await term(page, `${quant} --libType ISR`);
  await expect(page.getByTestId("req-quant.libtype")).toHaveClass(/bad/);
  // the pipeline's -t is not part of the course's command: the requirement says to count from the BAM alone
  await term(page, `${quant} --libType A --targets genome/gencode.v50.transcripts.fa`);
  await expect(page.getByTestId("req-quant.bam")).toHaveClass(/bad/);
  await term(page, `${quant} --libType A`);
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
  await shot(page, "34a-salmon-counted-no-index");
  // the Salmon manual opens on Basic, the count's four options only; Advanced adds the optional tasks' (ADR-0018 A)
  await page.getByTestId("manual-salmon").click();
  const salmonManual = page.getByTestId("manual-viewer").getByTestId("manual-page-salmon");
  await expect(salmonManual).toHaveAttribute("data-level", "basic");
  await expect(salmonManual.locator(".manual-opts th code")).toHaveText(["--alignments", "--libType", "--threads", "--output"]);
  await expect(salmonManual).not.toContainText("salmon index");
  await shot(page, "34c-salmon-manual-basic");
  await salmonManual.getByTestId("manual-level-advanced").click();
  await expect(salmonManual.locator(".manual-opts th code")).toContainText(["--alignments", "--output", "--index", "--skipQuant"]);
  await expect(salmonManual).toContainText("salmon index --transcripts");
  expect(await page.evaluate(() => localStorage.getItem("ttt.manualLevel"))).toBe("advanced");
  await shot(page, "34d-salmon-manual-advanced");
  await salmonManual.getByRole("heading", { name: "More options" }).scrollIntoViewIfNeeded();
  await shot(page, "34e-salmon-manual-more-options");
  await salmonManual.getByTestId("manual-level-basic").click();
  await page.getByTestId("terminal-show-task").click();
  // going deeper, in order: the transcript sequences (download, unpack, a first look), Salmon's index built with the
  // command the box gives, then the check that uses it
  await page.getByTestId("extra-toggle-refs.transcripts").click();
  await term(page, `wget -P genome ${BASE}/release_50/gencode.v50.pc_transcripts.fa.gz`); // protein-coding only
  await expect(page.getByTestId("req-transcripts.file")).toHaveClass(/bad/);
  await term(page, `wget -P genome ${BASE}/release_50/gencode.v50.transcripts.fa.gz`);
  await expect(page.getByTestId("req-step-refs.transcripts")).toHaveClass(/done/);
  await page.getByTestId("extra-toggle-salmon.unzip").click();
  await term(page, "gunzip genome/gencode.v50.transcripts.fa.gz");
  await expect(page.getByTestId("req-step-salmon.unzip")).toHaveClass(/done/);
  await term(page, "clear");
  await term(page, "head -n 3 genome/gencode.v50.transcripts.fa");
  await expect(page.locator(".xterm-rows")).toContainText(">ENST");
  await page.getByTestId("extra-toggle-salmon.index").click();
  const salmonGiven = page.getByTestId("given-command-salmon.index");
  await expect(salmonGiven).toContainText("salmon index --transcripts genome/gencode.v50.transcripts.fa --index salmon_index --kmerLen 31 --threads 8");
  await shot(page, "34b-salmon-index-optional");
  await term(page, "clear");
  await term(page, (await salmonGiven.locator("code").textContent())!);
  await expect(page.getByTestId("req-step-salmon.index")).toHaveClass(/done/, { timeout: 20000 });
  await expect(page.locator(".xterm-rows")).toContainText("654828 references");
  // the done text's comparison of the two indexes
  await term(page, "clear");
  await term(page, "ls -l salmon_index star_index");
  for (const f of ["refseq.bin", "info.json", "SAindex"]) await expect(page.locator(".xterm-rows")).toContainText(f);
  // the strand check is an optional extra: with the index the trainee built, it reports a reverse-stranded library
  await page.getByTestId("extra-toggle-salmon.strand").click();
  await term(page, `salmon quant --index salmon_index --libType A --mates1 ${T1} --mates2 ${T2} --skipQuant --output strandcheck`);
  await expect(page.getByTestId("req-step-salmon.strand")).toHaveClass(/done/, { timeout: 20000 });
  await term(page, "clear");
  await term(page, "cat strandcheck/lib_format_counts.json");
  await expect(page.locator(".xterm-rows")).toContainText('"expected_format": "ISR"');
  await shot(page, "34-salmon-by-hand");
  expect(errors).toEqual([]);
});

test("Terminal: a link copied from a web page is pasted with Ctrl+V; a long command is edited without the line multiplying", async ({ page, context }) => {
  const errors = await trackErrors(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await jumpTo(page, "align");
  await api(page, "window.__TTT__.open('npc_nav')");
  await next(page);
  await readGuide(page);
  await next(page, 2);
  const rows = page.locator(".xterm-rows");
  const prompts = async () => ((await rows.innerText()).match(/trainee@helix/g) ?? []).length;
  await page.locator(".xterm-helper-textarea").focus();
  await page.keyboard.type("wget -P genome ");
  // a copied link often carries a line break at its end: it must not run or break the command
  await page.evaluate(() => navigator.clipboard.writeText("https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/gencode.v50.annotation.gtf.gz\n"));
  await page.keyboard.press("Control+V");
  await expect(rows).toContainText("gencode.v50.annotation.gtf.gz");
  // the command is longer than the screen is wide: deleting must redraw it in place, not print it again
  const before = await prompts();
  for (let i = 0; i < 12; i++) await page.keyboard.press("Backspace");
  expect(await prompts()).toBe(before);
  await expect(rows).not.toContainText("annotation.gtf.gz");
  await page.keyboard.type("tion.gtf.gz"); // the 12 deleted characters were the space left by the pasted line break and "tion.gtf.gz"
  await expect(rows).toContainText("gencode.v50.annotation.gtf.gz");
  // Alt+Backspace deletes back to the previous dot, dash or slash; Ctrl+A / Ctrl+E jump to the ends
  await page.keyboard.press("Alt+Backspace");
  await page.keyboard.press("Alt+Backspace");
  await expect(rows).toContainText("gencode.v50.annotation.");
  await expect(rows).not.toContainText("annotation.gtf");
  await page.keyboard.type("gtf.gz");
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Delete");
  await page.keyboard.type("w");
  await page.keyboard.press("Control+E");
  expect(await prompts()).toBe(before);
  await shot(page, "56-terminal-long-line");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("req-step-refs.gtf")).toHaveClass(/done/, { timeout: 20000 });
  // the instructor's cheatsheet breaks a long command with bash's " \": pasted, the two lines join into one command
  await page.evaluate(() => navigator.clipboard.writeText("wget -P genome \\\n  https://ftp.ebi.ac.uk/pub/databases/gencode/Gencode_human/release_50/GRCh38.primary_assembly.genome.fa.gz\n"));
  await page.keyboard.press("Control+V");
  await expect(rows).toContainText("primary_assembly.genome.fa.gz");
  await expect(rows).not.toContainText("genome \\");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("req-step-refs.fasta")).toHaveClass(/done/, { timeout: 30000 });
  // Ctrl+U clears what was typed; Tab completes as far as the names agree, then lists the choices, one per line
  await page.keyboard.type("nonsense");
  await page.keyboard.press("Control+U");
  await page.keyboard.type("ls raw_reads/H");
  await page.keyboard.press("Tab");
  await expect(rows).toContainText("ls raw_reads/HM27_sensitive_rep1_");
  await page.keyboard.press("Tab");
  for (const name of ["HM27_sensitive_rep1_1.fastq.gz", "HM27_sensitive_rep1_2.fastq.gz"])
    await expect(rows.locator("> div").filter({ hasText: new RegExp(`^\\s*${name.replace(/\./g, "\\.")}\\s*$`) })).toHaveCount(1);
  await page.keyboard.type("1");
  await page.keyboard.press("Tab");
  await expect(rows).toContainText("ls raw_reads/HM27_sensitive_rep1_1.fastq.gz");
  expect(errors).toEqual([]);
});

test("Lab Notebook library: every guide and manual can be reopened after class, with the detailed pages", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "qc");
  await page.getByTestId("btn-notebook").click();
  await expect(page.getByTestId("library")).toBeVisible();
  await page.getByTestId("library-guide_star_log").click(); // a guide opened from a console's route
  await expect(page.getByTestId("notebook-doc")).toContainText("82.55%");
  await page.getByTestId("guide-close").click();
  await page.getByTestId("library-guide_star").click();
  await page.getByTestId("guide-next").click();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-why_index")).toBeVisible();
  await page.getByTestId("guide-close").click();
  await page.getByTestId("library-guide_deseq").click();
  // every page for everyone (ADR-0018): the median of ratios in four pages (the design formula is guide_deseq_model)
  await expect(page.getByTestId("guide-count")).toHaveText("1 / 4");
  await page.getByTestId("guide-close").click();
  await page.getByTestId("library-manual-deseq2").click();
  await expect(page.getByTestId("manual-page-deseq2")).toContainText("contrast =");
  await expect(page.getByTestId("manual-docs-link")).toHaveAttribute("href", /^https:\/\/bioconductor\.org/);
  await shot(page, "55-library");
  await page.getByTestId("manual-close").click();
  await expect(page.getByTestId("library")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Manual pages and guides: man <tool>, the link to the official documentation, every option for everyone", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "align");
  await api(page, "window.__TTT__.open('npc_nav')");
  await next(page);
  await readGuide(page);
  await next(page, 2);
  await term(page, "man STAR");
  await expect(page.getByTestId("manual-page-star")).toBeVisible();
  await expect(page.getByTestId("manual-page-star")).toContainText("--runMode");
  const link = page.getByTestId("manual-docs-link");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(link).toHaveAttribute("href", /^https:\/\/github\.com\/alexdobin\/STAR/);
  // one route (ADR-0018): the aligning options and the index-building ones (the trainees build the index) are shown to everyone
  await expect(page.getByTestId("manual-page-star")).toContainText("--twopassMode");
  await expect(page.getByTestId("manual-page-star")).toContainText("--sjdbOverhang");
  await expect(page.getByTestId("level-advanced")).toHaveCount(0);
  await shot(page, "35-star-manual");
  await page.getByTestId("terminal-show-task").click();
  // the guide can be reopened beside the terminal; scenes link each idea to its option
  await page.getByTestId("guide-open").click();
  await expect(page.getByTestId("guide-viewer")).toBeVisible();
  await page.getByTestId("guide-next").click(); // the job, then the alignment scene
  await expect(page.getByTestId("microscope-align")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-why_index")).toBeVisible();
  // straight from the problem to how the index is built and used, spliced reads and known junctions, then the
  // reference (three slides), then each command with its options (instructor's requests, 2026-12-01)
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-star_sa")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-star_lookup")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-star_mmp")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-star_sjdb")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("guide-slide")).toContainText("The reference: three files");
  for (let i = 0; i < 3; i++) await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("param-chips").first()).toContainText("--runMode genomeGenerate");
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("microscope-star_translate")).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(page.getByTestId("param-chips").first()).toContainText("--genomeDir");
  await shot(page, "36-star-guide-scene");
  await page.getByTestId("guide-close").click();
  expect(errors).toEqual([]);
});

test("A checkpoint granted by the Director brings the files of the skipped stations to the workstation", async ({ page }) => {
  const errors = await trackErrors(page);
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");
  // nothing was run by hand: the Director grants everything up to the alignment
  await api(page, "window.__TTT__.grant('align')");
  await api(page, "window.__TTT__.open('npc_salma')");
  await next(page);
  await readGuide(page);
  await next(page, 2);
  await term(page, "ls");
  for (const dir of ["qc", "trimmed", "genome", "aligned"]) await expect(page.locator(".xterm-rows")).toContainText(dir);
  await term(page, "clear");
  await term(page, "ls genome qc");
  await expect(page.locator(".xterm-rows")).toContainText("GRCh38.primary_assembly.genome.fa");
  await expect(page.locator(".xterm-rows")).toContainText("gencode.v50.annotation.gtf");
  await expect(page.locator(".xterm-rows")).toContainText("HM27_sensitive_rep1_1_fastqc.html");
  // this station's own work is still to do, and Next waits; the transcript sequences (an optional step) are not fetched
  await expect(page.locator(".xterm-rows")).not.toContainText("transcripts.fa");
  await expect(page.getByTestId("seq-finish")).toBeDisabled();
  // the station can be done from there: STAR's alignments are on the workstation, and counting needs nothing else:
  // no index (ADR-0026 G), no transcript file (ADR-0026 H)
  await term(page, "salmon quant --alignments aligned/HM27_sensitive_rep1.Aligned.toTranscriptome.out.bam --libType A --threads 8 --output quant/HM27_sensitive_rep1");
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
  // a later grant: the Flow Engine's run is on the workstation of whoever opens a console after it
  await next(page); // back to Salma for her question: a fragment that fits all three transcripts (notes part 4)
  await page.getByTestId("option-0").click(); // share it out
  // no strand question any more: the scene stays, its question was removed (instructor, 2026-11-25)
  await next(page, 2); // tximport is the pipeline's job, then up to the Launch Bay, tube 6 included (ADR-0028)
  await expect(page.getByTestId("sequence-panel")).toContainText("Up to the Launch Bay");
  await page.getByTestId("seq-finish").click();
  await api(page, "window.__TTT__.grant('pca')");
  await api(page, "window.__TTT__.open('salma')"); // a station already done: the computer opens its terminal directly
  await expect(page.getByTestId("terminal")).toBeVisible();
  await term(page, "ls results/star_salmon");
  await expect(page.locator(".xterm-rows")).toContainText("salmon.merged.gene_counts.tsv");
  expect(errors).toEqual([]);
});

test("Salmon Run opens the passage back to FASTQ Intake and the Launch Bay hatch; the way down waits for the first run's report", async ({ page }) => {
  const errors = await trackErrors(page);
  const world = () => api(page, "window.__TTT__.text()");
  const clickWorld = async (target: string | { tx: number; ty: number }) => {
    const point = await page.evaluate((t) => (window as any).__TTT__.screenOf(t), target);
    await page.mouse.click(point.x, point.y);
  };

  await jumpTo(page, "quant"); // at Salmon Run: the hatch waits for it
  await api(page, "window.__TTT__.goto('launch')");
  await expect.poll(world).toMatch(/room=launch .*launch_hatch:closed/);
  await clickWorld("launch_hatch");
  await expect.poll(world, { timeout: 20000 }).toMatch(/room=launch tile=38,26 .*walk=off/); // a busy machine walks slowly

  // ADR-0028: after Salmon Run the gold marker leads up to the hatch, through the MultiQC Room and the passage to
  // FASTQ Intake; the way down to the Observatory Deck waits for the first run's report, and the screen wall stays dark
  // until the first launch (ADR-0020)
  await api(page, "window.__TTT__.grant('quant')");
  await api(page, "window.__TTT__.goto('control')");
  await expect.poll(world).toMatch(/room=control .*objective=npc_vega_control .*quant:open .*launch_hatch:open/);
  expect(await world()).not.toMatch(/quant:closed/);
  expect(await world()).toMatch(/pca:closed/);
  expect(await world()).toMatch(/screens=dark/);
  await shot(page, "multiqc-room-before-launch");

  // Cross the shortcut between the report room and the first room, then the hatch to the other map.
  await clickWorld({ tx: 28, ty: 28 });
  await expect(page.getByTestId("hud-room")).toHaveText("FASTQ Intake", { timeout: 10000 });
  await clickWorld("launch_hatch");
  await expect(page.getByTestId("hud-room")).toHaveText("Launch Bay", { timeout: 10000 });
  await expect(page.getByTestId("hud")).toContainText("Command Deck");
  // the MultiQC Room's screens (the full run's report) stay on the Flow Deck, off screen
  // (instructor decision, 2026-11-26: the full run's report is read back in the MultiQC Room)
  const otherFloor = await page.evaluate(() => (window as any).__TTT__.screenOf("deck_screens") as { x: number; y: number });
  expect(otherFloor.y).toBeLessThan(0);
  await shot(page, "launch-command-deck");

  // The bottom hatch also works with movement keys.
  await page.keyboard.down("ArrowDown");
  try {
    await expect(page.getByTestId("hud-room")).toHaveText("FASTQ Intake", { timeout: 5000 });
  } finally {
    await page.keyboard.up("ArrowDown");
  }

  // After the launch the marker leads back down to the report; once it is read, on down to the Sieve
  await api(page, "window.__TTT__.grant('auto')");
  await expect.poll(world).toMatch(/objective=deck_screens .*pca:closed/);
  await api(page, "window.__TTT__.grant('pca')");
  await expect.poll(world).toMatch(/objective=npc_tally .*pca:open/);
  expect(errors).toEqual([]);
});

test("Flow Engine: samplesheet and params edited on the computer, then one launch runs everything", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "auto");
  // ADR-0028: straight after Salmon Run, the Observatory line still dark; the drive in hand holds what the run needs
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=1111100000 .*drive=counts .*cart=off .*panels=0\/0 cartridge=none/);
  await expect(page.getByTestId("hud-drive")).toContainText("raw reads, reference, your counts");
  await api(page, "window.__TTT__.open('npc_vega_control')");
  await expect(page.getByTestId("sequence-panel")).toContainText("starts from the raw reads and reference");
  await expect(page.getByTestId("sequence-panel")).not.toContainText(/tube 6|left panel|MultiQC Room/i);
  await next(page);
  await readGuide(page);
  await next(page);
  await expect(page.getByTestId("file-box")).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("file-download").click()]);
  expect(download.suggestedFilename()).toBe("samplesheet.csv");
  const original = await (await download.createReadStream()).toArray().then((c) => Buffer.concat(c).toString("utf8"));
  expect(original.split("\n")[0]).toBe("sample,fastq_1,fastq_2,strandedness");
  // the trainee writes the last row's two FASTQ files and adds the missing tube's row
  expect(original.trimEnd().split("\n").at(-1)).toBe("HM41_resistant_rep1,,,");
  expect(original).not.toContain("HM41_resistant_rep2");
  // a spreadsheet saved with semicolons (Spanish/Catalan locale) is rejected with an explanation
  await page.getByTestId("file-upload").setInputFiles({ name: "samplesheet.csv", mimeType: "text/csv", buffer: Buffer.from("\ufeff" + SHEET.replaceAll(",", ";").replaceAll("\n", "\r\n")) });
  await expect(page.locator(".xterm-rows")).toContainText("semicolons");
  await expect(page.locator(".xterm-rows")).not.toContainText("Entry 2");
  await expect(page.getByTestId("file-tip")).toHaveText("Keep commas between columns.");
  // the corrected file (Windows line endings + BOM are fine)
  await page.getByTestId("file-upload").setInputFiles({ name: "samplesheet (1).csv", mimeType: "text/csv", buffer: Buffer.from("\ufeff" + SHEET.replaceAll("\n", "\r\n") + "\r\n") });
  await expect(page.getByTestId("file-msg")).toContainText("as samplesheet.csv");
  await expect(page.locator(".xterm-rows")).toContainText("Samplesheet valid: 8 samples");
  // all eight tubes go through the pipeline (ADR-0015): a sheet without the flagged tube is sent back
  await term(page, "clear");
  await page.getByTestId("file-upload").setInputFiles({ name: "samplesheet.csv", mimeType: "text/csv", buffer: Buffer.from(SHEET.split("\n").filter((l) => !l.startsWith("HM41_sensitive_rep2")).join("\n")) });
  await expect(page.locator(".xterm-rows")).toContainText("no row yet for: HM41_sensitive_rep2");
  await expect(page.locator(".xterm-rows")).toContainText("The suspect tube goes through too");
  await page.getByTestId("file-upload").setInputFiles({ name: "samplesheet.csv", mimeType: "text/csv", buffer: Buffer.from(SHEET) });
  await expect(page.locator(".xterm-rows")).toContainText("Samplesheet valid: 8 samples");
  // ---- params.yaml: the template has blanks
  await page.getByTestId("file-tab-params.yaml").click();
  await term(page, LAUNCH);
  await expect(page.locator(".xterm-rows")).toContainText("still has blanks");
  // a wrong value is caught by the schema check; a samplesheet loaded here by mistake is refused
  await page.getByTestId("file-upload").setInputFiles({ name: "params.yaml", mimeType: "text/yaml", buffer: Buffer.from([...PARAMS.slice(0, 4), "trimmer: trimmomatic", "aligner: star_salmon"].join("\n")) });
  await expect(page.locator(".xterm-rows")).toContainText("Expected any of");
  await page.getByTestId("file-upload").setInputFiles({ name: "samplesheet.csv", mimeType: "text/csv", buffer: Buffer.from(SHEET) });
  await expect(page.getByTestId("file-msg")).toContainText("looks like a samplesheet");
  await page.getByTestId("file-restore").click();
  await expect(page.getByTestId("file-msg")).toContainText("back to how it was");
  await term(page, "clear");
  await term(page, "cat params.yaml");
  await expect(page.locator(".xterm-rows")).toContainText("trimmer: ____");
  // the record must name the tools even though they are the defaults
  await page.getByTestId("file-upload").setInputFiles({ name: "params.yaml", mimeType: "text/yaml", buffer: Buffer.from(PARAMS.slice(0, 4).join("\n")) });
  await expect(page.getByTestId("file-msg")).toContainText("Loaded params.yaml");
  await expect(page.locator(".xterm-rows")).toContainText("passes the schema check");
  await term(page, LAUNCH);
  await expect(page.locator(".xterm-rows")).toContainText("Write trimmer and aligner");
  await term(page, "clear");
  await page.getByTestId("file-upload").setInputFiles({ name: "params.yaml", mimeType: "text/yaml", buffer: Buffer.from(PARAMS.join("\r\n")) });
  await expect(page.locator(".xterm-rows")).toContainText("passes the schema check");
  await term(page, LAUNCH);
  await expect(page.getByTestId("terminal-task")).toContainText("Done", { timeout: 20000 });
  await expect(page.locator(".xterm-rows")).toContainText("Pipeline completed successfully");
  await shot(page, "39-flow-engine");
  await next(page);
  await page.getByTestId("option-0").click();
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(600);
  // the courier cart takes over; the drive leaves the trainee's hands but is never lost: it stays in the top bar
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=1111110000 .*drive=none .*cart=on/);
  await expect(page.getByTestId("hud-drive")).toContainText("raw reads, reference, your counts");
  await expect(page.getByTestId("hud-drive")).toHaveAttribute("title", /In your pocket/);
  // ADR-0019: the left panel lights room by room once the dialogue has closed, then the count cartridge docks at the right one
  await expect.poll(() => api(page, "window.__TTT__.text()"), { timeout: 10000 }).toMatch(/panels=6\/0 cartridge=docked/);
  // the run's report waits back down in the MultiQC Room (instructor decision, 2026-11-26)
  expect(await api(page, "window.__TTT__.text()")).toMatch(/room=launch_bay .*objective=deck_screens/);
  await shot(page, "39b-command-deck-panels");
  await api(page, "window.__TTT__.goto('qc')");
  await page.waitForTimeout(2500);
  await shot(page, "40-courier-cart");
  expect(errors).toEqual([]);
});

async function checkPcaTable(page: Page, view: Locator, pack: AllocationPack, eight: boolean) {
  const toggle = view.getByTestId("pca-table-toggle");
  const table = view.getByRole("table", { name: "Principal component coordinates for each tube" });
  await expect(toggle).toHaveAccessibleName("View PCA values as a table");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(table).toBeHidden();
  await view.getByTestId("pca-colour-by").press("Tab");
  await expect(toggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(table).toBeVisible();
  const data = eight ? pack.pca8! : pack.pca;
  const kits = eight ? pack.pca8!.batch : pack.batch;
  expect(await table.getByRole("columnheader").allTextContents()).toEqual(["Tube", "Kit", "Cell line", "Condition", `PC1 (${data.pct[0]}%)`, `PC2 (${data.pct[1]}%)`]);
  const samples = SAMPLES.map((sample, index) => ({ sample, tube: index + 1 })).filter(({ tube }) => eight || tube !== 6);
  await expect(table.locator("tbody tr")).toHaveCount(samples.length);
  for (const [index, { sample, tube }] of samples.entries()) {
    const [line, condition] = sample.split("_");
    const row = table.locator("tbody tr").nth(index);
    await expect(row.getByRole("rowheader")).toHaveText(String(tube));
    expect(await row.getByRole("cell").allTextContents()).toEqual([kits[index], line, condition, String(data.pc1[index]), String(data.pc2[index])]);
  }
  const body = page.getByTestId("sequence-panel").locator(".body");
  expect(await body.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await table.scrollIntoViewIfNeeded();
  await shot(page, eight ? "44-control-room-pca8-data" : "44-control-room-pca7-data");
  await page.keyboard.press("Space");
  await expect(table).toBeHidden();
}

test("MultiQC Room: the table and the map of the eight samples confirm tube 6, and the trainee leaves it out", async ({ page }) => {
  const errors = await trackErrors(page);
  const scenario = /\/data\/scenarios\/alloc_\d+\.json$/;
  let attempts = 0;
  await page.route(scenario, async (route) => {
    if (++attempts <= 3) await route.abort("aborted");
    else await route.continue();
  });
  await jumpTo(page, "pca");
  // read back in the MultiQC Room right after the first launch, before the Observatory Deck (ADR-0028)
  expect(await api(page, "window.__TTT__.text()")).toMatch(/conduit=1111110000 .*pca:closed/);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/room=control .*objective=deck_screens .*screens=lit/);
  await api(page, "window.__TTT__.open('deck_screens')");
  await expect(page.getByTestId("sequence-panel")).toContainText("The automated run processed all eight samples");
  await next(page);
  // MultiQC: eight rows; tube 6 stands apart in duplicates and in the 5'-3' bias (real numbers of the run, Kit B library)
  const table = page.getByTestId("chart-multiqc");
  await expect(table.locator("tbody tr")).toHaveCount(8);
  await expect(table.locator("thead")).toContainText("5'-3' bias");
  const cells = (sample: string) => table.locator(`tr[data-sample="${sample}"] td`).allTextContents();
  const [six, five] = [await cells("HM41_sensitive_rep2"), await cells("HM41_sensitive_rep1")];
  const metrics = (lib: string) => {
    const r = QC[lib];
    return [r["picard_mark_duplicates-PERCENT_DUPLICATION"].toFixed(1), r["star-uniquely_mapped_percent"].toFixed(1), r["qualimap_rnaseq-5_3_bias"].toFixed(2)];
  };
  expect(six.slice(1)).toEqual(["B", "13,855,153", "43.0", ...metrics("HM41_sensitive_rep2.kitB")]);
  expect(five.slice(1, 2).concat(five.slice(4))).toEqual(["A", ...metrics("HM41_sensitive_rep1.kitA")]);
  // tube 6 stands apart: far more duplicates and a 5'-3' bias near 0.5 (the healthy libraries are near 1)
  expect(Number(six[4])).toBeGreaterThan(50);
  expect(Number(six[6])).toBeLessThan(0.6);
  const file = "multiqc-class.html";
  const [report] = await Promise.all([
    page.waitForEvent("popup"),
    table.getByTestId("multiqc-open").press("Enter"),
  ]);
  await expect(report).toHaveURL(new RegExp(`/data/multiqc/${file}$`));
  await expect(report).toHaveTitle("MultiQC Report");
  const stats = report.locator("#general_stats_table_table");
  await expect(stats).toBeVisible();
  await expect(stats.getByRole("columnheader", { name: "Kit", exact: true })).toBeVisible();
  for (const sample of await table.locator("tbody tr[data-sample]").evaluateAll((rows) =>
    rows.map((row) => row.getAttribute("data-sample")!),
  )) {
    await expect(stats).toContainText(sample);
  }
  await expect(stats.locator("tbody tr.expandable-row-primary")).toHaveCount(8);
  await report.close();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    table.getByTestId("multiqc-download").click(),
  ]);
  expect(download.suggestedFilename()).toBe(file);
  const html = Buffer.concat(await (await download.createReadStream()).toArray()).toString("utf8");
  expect(html).toContain("<title>MultiQC Report</title>");
  expect(html).not.toContain("<dt>userName</dt>");
  await shot(page, "43-control-room-multiqc");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("5'-3' bias near 0.5");
  await page.getByTestId("option-1").click(); // "not trimmed well": trimming does not change where reads fall
  await expect(page.locator(".feedback")).toContainText("trimming does not change that");
  await page.getByTestId("option-0").click();
  await expect(page.locator(".feedback")).toContainText("3' ends");
  // what a PCA map is and how to read it, one page each, before the first one
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("What a PCA map is");
  await expect(page.getByTestId("sequence-panel")).toContainText("too many to draw");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("How to read a PCA map");
  await expect(page.getByTestId("sequence-panel")).toContainText("left or right means nothing by itself");
  await next(page, 2); // "A map of the eight samples", then the map
  const retry = page.getByRole("button", { name: "Try again" });
  await expect(retry).toBeVisible();
  expect(attempts).toBe(1);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await next(page); // reopen the chart, without a page reload or loss of class progress
  await expect(retry).toBeVisible();
  expect(attempts).toBe(2);
  const [failedRetry] = await Promise.all([
    page.waitForEvent("requestfailed", (request) => scenario.test(request.url())),
    retry.press("Enter"),
  ]);
  expect(failedRetry.failure()?.errorText).toBe("net::ERR_ABORTED");
  await expect(retry).toBeVisible(); // a failed retry does not lock the player out
  expect(attempts).toBe(3);
  const [response] = await Promise.all([
    page.waitForResponse((response) => scenario.test(response.url()) && response.ok()),
    page.evaluate(() => window.dispatchEvent(new Event("online"))),
  ]);
  const pack: AllocationPack = await response.json();
  const map8 = page.getByTestId("chart-pca8");
  await expect(retry).toBeHidden();
  await expect(map8).toBeVisible();
  expect(attempts).toBe(4);
  await expect(map8).toContainText("PCA of the eight samples");
  await expect(map8.locator("canvas")).toBeVisible();
  await page.waitForTimeout(600);
  await shot(page, "44-control-room-pca8");
  await checkPcaTable(page, map8, pack, true);
  await next(page);
  // the decision the trainee takes after seeing both: tube 6 stays out of the analysis
  await expect(page.getByTestId("sequence-panel")).toContainText("What do you do with it in the analysis?");
  await page.getByTestId("option-2").click(); // "trim its reads harder"
  await expect(page.locator(".feedback")).toContainText("cannot bring back");
  await page.getByTestId("option-0").click();
  await expect(page.locator(".feedback")).toContainText("Leaving a sample out is a decision");
  // Kit B's duplicates (for everyone since the single-route decisions, item 9), with the real Picard numbers, once
  // tube 6 is out (pedagogy review, 2026-11-25)
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("Kit B libraries have about 13–14%");
  await page.getByTestId("option-1").click(); // "the number of PCR cycles"
  await expect(page.locator(".feedback")).toContainText("small effect");
  await page.getByTestId("option-2").click(); // "artefacts: remove them all"
  await expect(page.locator(".feedback")).toContainText("Removing them would");
  await page.getByTestId("option-0").click();
  await expect(page.locator(".feedback")).toContainText("fewer different molecules");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("Tube 6 is out: from here on the analysis uses seven samples");
  await next(page);
  const map7 = page.getByTestId("chart-pca");
  await expect(map7).toContainText("PCA of the seven samples");
  expect(attempts).toBe(4); // the second view shares the successful pack
  await checkPcaTable(page, map7, pack, false);
  await next(page);
  await page.getByTestId("decision-kit").click();
  await expect(page.getByTestId("sequence-panel")).toContainText("so the kit goes in");
  // the run's count table, without tube 6, goes down to the Observatory Deck (ADR-0028, F-SIM-014)
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("I copied the table without its column");
  await shot(page, "45-control-room-down-to-the-sieve");
  await page.getByTestId("seq-finish").click();
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=\S*pca/);
  await expect.poll(() => api(page, "window.__TTT__.text()")).toMatch(/objective=npc_tally .*pca:open/);
  // Chromium reports our intentionally aborted requests on the console, not as JavaScript errors.
  expect(errors.filter((error) => !error.endsWith("net::ERR_ABORTED"))).toEqual([]);
});

test("Sequencing Core: only the animation at the sequencer; the reads are collected by index pair at its workstation", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "fastq");
  await api(page, "window.__TTT__.goto('sequencing')");
  expect(await api(page, "window.__TTT__.text()")).toMatch(/objective=lumen .*drive=none/);
  // the workstation is locked until the Lumen has explained
  await api(page, "window.__TTT__.open('seq_computer')");
  await expect(page.locator(".toast")).toContainText("This computer is locked. The Lumen sequencer explains the task first");
  await api(page, "window.__TTT__.open('lumen')");
  await next(page, 2);
  // no bench: the sequencing scene itself, with the strand pairing, the polymerase and the zoom-out
  await expect(page.getByTestId("microscope-sbs")).toBeVisible();
  await expect(page.locator("[data-testid^='bench']")).toHaveCount(0);
  await expect(page.getByTestId("microscope-caption")).toContainText("The P7 end pairs with a matching oligo");
  await page.getByTestId("microscope-next").click();
  await expect(page.getByTestId("microscope-caption")).toContainText("A DNA polymerase copies the strand");
  for (let i = 0; i < 5; i++) await page.getByTestId("microscope-next").click();
  await expect(page.getByTestId("microscope-caption")).toContainText("7/9.");
  await expect(page.getByTestId("microscope-caption")).toContainText("Many clusters at once");
  await expect(page.getByTestId("microscope-sbs")).toContainText(/about \d+ million read pairs/);
  await page.waitForTimeout(600);
  await shot(page, "35-sbs-zoom-out");
  await watch(page);
  await next(page, 2);
  await expect(page.getByTestId("microscope-demux")).toBeVisible();
  await watch(page);
  await expect(page.getByTestId("microscope-caption")).toContainText("FASTQ");
  await shot(page, "35b-demux");
  await next(page); // "Your FASTQ files": one quality character per base, which Phred explains later (2026-11-27)
  await expect(page.getByTestId("sequence-panel")).toContainText("Phred, the keeper of the QC Observatory, will show you how to read them");
  await expect(page.getByTestId("sequence-panel")).not.toContainText("Q30");
  await next(page); // Read 1 and Read 2: two files, the pairs in the same order
  await expect(page.locator(".bubble")).toContainText("I read 100 bases from each end of every fragment");
  await page.getByTestId("option-0").click(); // one file of joined reads
  await expect(page.locator(".feedback")).toContainText("I read the two ends separately");
  await page.getByTestId("option-1").click();
  await expect(page.locator(".feedback")).toContainText("in the same order");
  await shot(page, "35b1-lumen-read1-read2");
  await next(page); // the indexes, just before the reads are collected: demultiplexing
  await expect(page.locator(".bubble")).toContainText("How does my workstation know which reads are yours?");
  await page.getByTestId("option-0").click(); // the loading order
  await expect(page.locator(".feedback")).toContainText("no order to follow");
  await page.getByTestId("option-2").click();
  await expect(page.locator(".feedback")).toContainText("demultiplexing");
  await shot(page, "35b2-lumen-indexes");
  await next(page); // "Collect your reads": the Lumen's last page
  await expect(page.getByTestId("sequence-panel")).toContainText("Tick those pairs");
  await page.getByTestId("seq-finish").click();
  await expect(page.locator(".toast").last()).toContainText("Now use Sequencer workstation");
  // the libraries are in the sequencer: the tube rack has left the trainee's hands, and no drive yet
  expect(await api(page, "window.__TTT__.text()")).toMatch(/objective=seq_computer .*drive=none tubes=none/);
  // ---- the workstation: the team's tube labels beside the sixteen index pairs of the run
  await api(page, "window.__TTT__.open('seq_computer')");
  await expect(page.getByTestId("download-step")).toBeVisible();
  await expect(page.getByTestId("tube-labels").locator("li")).toHaveCount(8);
  await expect(page.getByTestId("tube-labels")).toContainText("CCGCGGTT+CTAGCGCT"); // tube 1 (F-SIM-007)
  const pairs = page.locator("[data-testid^='run-pair-']");
  await expect(pairs).toHaveCount(16);
  await expect(page.getByTestId("download-copy")).toBeDisabled();
  await expect(page.getByTestId("seq-finish")).toBeDisabled();
  // a pair of another library and not all of ours: the screen says both, and nothing is copied
  await page.locator("[data-testid^='run-pair-'][data-own='no']").first().check();
  await page.locator("[data-testid^='run-pair-'][data-own='yes']").first().check();
  await page.getByTestId("download-copy").click();
  await expect(page.getByTestId("download-feedback")).toContainText("1 ticked index pair(s) match other libraries in the pool");
  await expect(page.getByTestId("download-feedback")).toContainText("7 of your tubes have no reads yet");
  await expect(page.getByTestId("seq-finish")).toBeDisabled();
  for (let k = 0; k < 16; k++) {
    const box = page.getByTestId(`run-pair-${k}`);
    if ((await box.getAttribute("data-own")) === "yes") await box.check();
    else await box.uncheck();
  }
  await page.getByTestId("download-copy").click();
  await expect(page.getByTestId("download-feedback")).toContainText("Copied: 16 FASTQ files");
  await expect(page.getByTestId("download-step")).toContainText("HM27_sensitive_rep1_1.fastq.gz, HM27_sensitive_rep1_2.fastq.gz");
  await shot(page, "35c-sequencer-workstation");
  await page.getByTestId("seq-finish").click();
  await page.waitForTimeout(400);
  // the drive is in the trainee's hands, and in the top bar; the next stop is Dr. Vega in the Launch Bay
  expect(await api(page, "window.__TTT__.text()")).toMatch(/checkpoints=\S*fastq /);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/objective=npc_vega_launch .*drive=raw/);
  await expect(page.getByTestId("hud-drive")).toContainText("raw reads");
  // the Lab Notebook lists each tube's index pair, and has no Reality Cards
  await page.getByTestId("btn-notebook").click();
  await expect(page.getByTestId("notebook")).toContainText("CCGCGGTT+CTAGCGCT");
  await expect(page.getByTestId("notebook")).not.toContainText("Reality Card");
  expect(errors).toEqual([]);
});

test("Real FastQC reports: the two made by hand, and the archive of all 16", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "qc");
  await api(page, "window.__TTT__.open('phred')");
  await next(page); // Phred's table (guide_phred)
  await next(page); // 'F' → Q37
  await page.getByTestId("option-1").click();
  await next(page); // Q30 → 1 in 1,000
  await page.getByTestId("option-2").click();
  await next(page, 2); // "I only ever pressed the button", then the FastQC guide
  await readGuide(page);
  await next(page);
  await term(page, "mkdir qc");
  await term(page, `fastqc --outdir qc ${R1} ${R2}`);
  await expect(page.getByTestId("terminal-task")).toContainText("requirements met", { timeout: 20000 });
  await term(page, "open qc/HM27_sensitive_rep1_1_fastqc.html");
  await expect(page.getByTestId("report-viewer")).toBeVisible();
  await expect(page.getByTestId("report-frame")).toHaveAttribute("src", "data/fastqc/manual/HM27_sensitive_rep1_1_fastqc.html");
  const res = await page.request.get("/data/fastqc/manual/HM27_sensitive_rep1_1_fastqc.html");
  expect(res.ok()).toBe(true);
  const html = await res.text();
  expect(html).toContain("FastQC Report");
  expect(html).toContain("HM27_sensitive_rep1_1.fastq.gz");
  await page.getByTestId("report-close").click();
  await next(page); // back to Phred: why the command was repeated on the full files of all tubes (ADR-0020, ADR-0021)
  await expect(page.getByTestId("sequence-panel")).toContainText("Once on a slice, then on all");
  await next(page, 2); // "How to read it", then his picture of a report
  await expect(page.getByTestId("microscope-qc_report")).toBeVisible();
  await watch(page);
  // the Q30 question follows his picture of a quality plot (the practice file's quality chart was removed, ADR-0018)
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("most positions stay above Q30");
  await page.getByTestId("option-0").click();
  await next(page, 2); // "Reading a real report", the reports
  await expect(page.getByTestId("fastqc-reports")).toBeVisible();
  // the status grid: 16 files; only tube 6 fails Adapter Content
  await expect(page.getByTestId("fastqc-grid").locator("tbody tr")).toHaveCount(16);
  await expect(page.getByTestId("grid-6-1")).toContainText("FAIL");
  // scrolled down, the column headers stay on top of the rows: no verdict mark shows through them
  // (instructor's screenshot, 2026-11-24)
  const covered = await page.getByTestId("fastqc-grid").evaluate((grid) => {
    const wrap = grid.parentElement!;
    wrap.scrollTop = 34; // a row and a half: marks sit right under the header
    const scrolled = wrap.scrollTop;
    const hits = Array.from(grid.querySelectorAll("thead th"), (th) => {
      const b = th.getBoundingClientRect();
      // the left end of the header cell, where the marks of that column pass
      return [0.5, 0.8].map((fy) => document.elementFromPoint(b.left + 14, b.top + b.height * fy) === th);
    }).flat();
    wrap.scrollTop = 0;
    return { scrolled, hits };
  });
  expect(covered.scrolled).toBeGreaterThan(0);
  expect(covered.hits.every(Boolean)).toBe(true);
  await page.getByTestId("grid-6-1").click();
  await expect(page.getByTestId("report-frame")).toHaveAttribute("src", /HM41_sensitive_rep2_raw_1_fastqc\.html$/);
  await page.getByTestId("report-select").selectOption("HM41_resistant_rep2_raw_2_fastqc.html");
  await expect(page.getByTestId("report-download")).toHaveAttribute("download", "HM41_resistant_rep2_raw_2_fastqc.html");
  await shot(page, "42-fastqc-report");
  await next(page);
  // flag early, confirm later (ADR-0015): the reports make tube 6 a suspect, they do not convict it
  await expect(page.getByTestId("sequence-panel")).toContainText("which tube's reports stand apart from all the others?");
  await page.getByTestId("option-0").click(); // tube 1: its fails are shared by most files
  await expect(page.locator(".feedback")).toContainText("Look for a fail only one tube has");
  await page.getByTestId("option-2").click();
  await expect(page.locator(".feedback")).toContainText("These reports cannot say what went wrong");
  await next(page);
  await expect(page.getByTestId("sequence-panel")).toContainText("A suspect, not a verdict");
  await expect(page.getByTestId("sequence-panel")).toContainText("goes on with the others, flagged");
  await expect(page.getByTestId("sequence-panel")).not.toContainText(/seven samples|left out/);
  expect(errors).toEqual([]);
});

test("Helper bot: hidden when switched off; when on it knows the station and the last attempt", async ({ page }) => {
  const errors = await trackErrors(page);
  // switched off (the default): no button at all
  await page.route("**/api/helper/status", (r) => r.fulfill({ json: { enabled: false, name: "K-mer", model: "" } }));
  await jumpTo(page, "align");
  await expect(page.getByTestId("helper-toggle")).toHaveCount(0);
  expect(await api(page, "window.__TTT__.text()")).toMatch(/robots=0 robot=none/); // no bot, no robot
  // switched on: the server's answer is mocked here (no AI service is called by the tests)
  await page.unroute("**/api/helper/status");
  await page.route("**/api/helper/status", (r) => r.fulfill({ json: { enabled: true, name: "K-mer", model: "claude-haiku-5-5" } }));
  let sent: Record<string, unknown> = {};
  await page.route("**/api/helper/ask", async (r) => {
    sent = r.request().postDataJSON();
    await r.fulfill({ json: { answer: "Your reads are compressed. Look for `--readFilesCommand` in the manual." } });
  });
  await jumpTo(page, "align");
  await api(page, "window.__TTT__.open('npc_nav')");
  await next(page);
  await readGuide(page);
  await next(page, 2);
  await term(page, `STAR --genomeDir star_index --readFilesIn ${T1} ${T2} --runThreadN 12`);
  await expect.poll(() => api(page, "window.__TTT__.text()")).toContain("robots=1 robot=you");
  await page.getByTestId("helper-toggle").click();
  await expect(page.getByTestId("helper-panel")).toContainText("Do not write names");
  await page.getByTestId("helper-input").fill("why is my command not accepted?");
  await page.getByTestId("helper-input").press("Enter");
  await expect(page.getByTestId("helper-msg-assistant")).toContainText("--readFilesCommand");
  await expect(page.getByTestId("helper-msg-assistant").locator("code")).toHaveText("--readFilesCommand");
  expect(sent.console).toBe("star");
  expect(sent.done).toEqual([]);
  expect((sent.attempt as { unmet: string[] }).unmet).toContain("align.zcat");
  expect((sent.attempt as { command: string }).command).toContain("--readFilesIn");
  await shot(page, "43-helper-bot");
  // typing in the helper does not turn the sequence's pages
  await expect(page.getByTestId("terminal")).toBeVisible();
  expect(errors).toEqual([]);
});
