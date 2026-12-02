import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

// Class slides of the Lab Notebook (ADR-0030): the explanations as 16:9 slides, saved with the browser's print window.

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });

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
  await page.evaluate("window.__TTT__.ready()");
  await page.waitForTimeout(300);
}

async function openSlides(page: Page) {
  await page.getByTestId("btn-notebook").click();
  await page.getByTestId("notebook-slides").click();
  await expect(page.getByTestId("class-slides")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** A slide's own picture, scrolled into view. */
async function slideShot(page: Page, testid: string, name: string) {
  const slide = page.getByTestId("hslide").filter({ has: page.getByTestId(testid) }).first();
  await slide.scrollIntoViewIfNeeded();
  await slide.screenshot({ path: `e2e/artifacts/${name}.png` });
}

test("Class slides: the stations finished so far, every text fits its slide, Esc goes back to the Notebook", async ({ page }) => {
  const errors = await trackErrors(page);
  await jumpTo(page, "trim");
  await openSlides(page);
  await expect(page.getByTestId("slides-scope")).toContainText(/These slides cover \d+ of the \d+ stations/);
  const slides = page.getByTestId("hslide");
  const n = await slides.count();
  expect(n).toBeGreaterThan(10);
  await expect(page.getByTestId("slides-count")).toHaveText(`${n} pages`);
  // stored pictures only (handout in microscope.yaml), not every step: polya keeps steps 3 and 5
  await expect(page.locator("[data-testid^=still-polya-]")).toHaveCount(2);
  await expect(page.getByTestId("still-polya-3")).toHaveCount(1);
  // stations not finished yet are not in the slides
  await expect(page.locator("[data-testid^=still-star_]")).toHaveCount(0);
  await expect(page.locator('.hs-fit-box[data-overflow="1"]')).toHaveCount(0);
  // the overview names the genes the Volcano reveals: it waits for that station
  await expect(page.locator("[data-testid^=still-overview-]")).toHaveCount(0);
  await shot(page, "class-slides-cover");
  await slideShot(page, "still-polya-3", "class-slides-still");
  // "Save as PDF" opens the browser's print window, and the slides stay open behind it
  await page.evaluate(() => {
    (window as any).__printed = 0;
    window.print = () => void (window as any).__printed++;
  });
  await page.getByTestId("slides-print").click();
  expect(await page.evaluate(() => (window as any).__printed)).toBe(1);
  await expect(page.getByTestId("class-slides")).toBeVisible();
  // the keyboard stays in the slides: Shift+Tab from Back goes round to the last link, not to the game's hidden HUD
  await page.getByTestId("slides-close").focus();
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("[data-testid=class-slides]"))).toBe(true);
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("slides-close")).toBeFocused();
  // the game behind is out of reach while the slides are open
  expect(await page.getByTestId("btn-notebook").evaluate((el) => !!el.closest("[inert]"))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("class-slides")).toHaveCount(0);
  await expect(page.getByTestId("notebook")).toBeVisible();
  // back in the Notebook, focus is on the button that opened the slides
  await expect(page.getByTestId("notebook-slides")).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.classList.contains("printing-handout"))).toBe(false);
  expect(errors).toEqual([]);
});

test("Class slides: the whole course prints as one PDF page per slide, every text fitting", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = await trackErrors(page);
  await jumpTo(page, "launchkey");
  await page.evaluate("window.__TTT__.grant('launchkey')"); // the last station finished too: the whole course
  await openSlides(page);
  await expect(page.getByTestId("slides-scope")).toContainText("Every station of the course.");
  const n = await page.getByTestId("hslide").count();
  // every scene of the course, each with its stored pictures only
  await expect(page.locator("[data-testid^=still-overview-]")).toHaveCount(1);
  await expect(page.locator("[data-testid^=still-bypass-]")).toHaveCount(2);
  await expect(page.locator("[data-testid^=still-readthrough-]")).toHaveCount(6);
  await expect(page.locator("[data-testid^=still-sbs-]")).toHaveCount(5);
  // a picture prints only the labels it shows: before the drug binds, nothing reads "Blocked"
  await expect(page.getByTestId("still-braf-3").locator("text", { hasText: "Blocked" })).toBeHidden();
  // the contents link to the sections
  await page.getByTestId("slides-toc-manuals").click();
  await expect(page.locator("#hs-manuals")).toBeInViewport();
  expect(new URL(page.url()).hash).toBe("");
  // a long manual is on two slides
  await expect(page.getByTestId("manual-page-star")).toHaveCount(2);
  const salmon = page.getByTestId("manual-page-salmon");
  await expect(salmon.and(page.locator('[data-level="basic"]'))).not.toContainText("--targets");
  await expect(salmon.and(page.locator('[data-level="advanced"]')).filter({ hasText: "--targets" })).toHaveCount(1);
  await expect(salmon.getByTestId("manual-level-advanced")).toHaveCount(0);
  const overlappingLabels = await page.getByTestId("still-star_lookup-6").evaluate((svg) => {
    const divider = svg.querySelector(".tbl line")!.getBoundingClientRect().left;
    const notes = [...svg.querySelectorAll(".n1 text, .n2 text, .n3 text, .n4 text")];
    const table = [...svg.querySelectorAll(".tbl text, .trow text, .tfoot text")];
    return [...notes.filter((label) => label.getBoundingClientRect().right >= divider),
      ...table.filter((label) => label.getBoundingClientRect().left <= divider)].map((label) => label.textContent);
  });
  expect(overlappingLabels).toEqual([]);
  // every text fits its slide without shrinking below 80 % (12 px, about 9 pt on the printed page)
  const small = await page.$$eval(".hs-fit-box", (els) =>
    els
      .filter((e) => e.dataset.overflow === "1" || Number((e.firstElementChild as HTMLElement).style.zoom) < 0.8)
      .map((e) => e.closest(".hslide")?.textContent?.slice(0, 80) ?? "?"),
  );
  expect(small).toEqual([]);
  // no label a picture shows runs past the 960 × 360 drawing (it would be cut off on the slide)
  const cut = await page.$$eval("svg[data-testid^=still-]", (svgs) =>
    svgs.flatMap((svg) => {
      const r = svg.getBoundingClientRect();
      return [...svg.querySelectorAll("text")]
        .filter((t) => {
          for (let e: Element | null = t; e && e !== svg; e = e.parentElement) {
            const cs = getComputedStyle(e);
            if (cs.display === "none" || Number(cs.opacity) < 0.01) return false;
          }
          const q = t.getBoundingClientRect();
          return q.width > 0 && (q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1);
        })
        .map((t) => `${(svg as SVGElement).dataset.testid}: ${t.textContent}`);
    }),
  );
  expect(cut).toEqual([]);
  await slideShot(page, "still-salmon_score-6", "class-slides-still-salmon");
  const guide = page.getByTestId("hslide").filter({ has: page.locator(".slide") }).first();
  await guide.scrollIntoViewIfNeeded();
  await guide.screenshot({ path: "e2e/artifacts/class-slides-guide.png" });
  const manual = page.getByTestId("hslide").filter({ has: page.locator(".manual") }).first();
  await manual.scrollIntoViewIfNeeded();
  await manual.screenshot({ path: "e2e/artifacts/class-slides-manual.png" });
  // what "Save as PDF" in the print window gives: the slides only, one 16:9 page each
  await page.emulateMedia({ media: "print" });
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, path: "e2e/artifacts/class-slides.pdf" });
  const raw = pdf.toString("latin1");
  const pages = raw.match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;
  expect(pages).toBe(n);
  // the contents stay clickable in the PDF: a link to each section's page
  const sections = await page.locator(".hs-contents li").count();
  expect(raw.match(/\/Dest\b|\/GoTo\b/g)?.length ?? 0).toBeGreaterThanOrEqual(sections);
  await page.emulateMedia({ media: "screen" });
  await page.getByTestId("slides-close").click();
  await expect(page.getByTestId("notebook")).toBeVisible();
  expect(errors).toEqual([]);
});
