import { expect, test as base } from "@playwright/test";

/**
 * Default fixtures for the flow tests: dialogue text appears instantly
 * (no letter-by-letter crawl), so scripted clicks are deterministic.
 * `e2e/dialogue.spec.ts` tests the crawl itself with the default speed.
 */
export const test = base.extend<{ instantText: void }>({
  instantText: [
    async ({ page }, use) => {
      await page.addInitScript(() => {
        try {
          localStorage.setItem("ttt.textSpeed", "instant");
        } catch {
          /* ignore */
        }
      });
      await use();
    },
    { auto: true },
  ],
});

/** Step a Magic Microscope scene to its last step: a station's Next waits for it (ADR-0012). */
export async function watch(page: import("@playwright/test").Page): Promise<void> {
  const step = page.getByTestId("microscope-next");
  for (let i = 0; i < 12 && (await step.isEnabled()); i++) await step.click();
  await expect(step).toHaveText(/All \d+ steps seen/);
}

/** Use a station, as pressing E beside it does: a character talks, a computer opens its terminal (or says it is locked). */
export async function useStation(page: import("@playwright/test").Page, id: string): Promise<void> {
  await page.evaluate((s) => (window as any).__TTT__.open(s), id);
}

/**
 * The last page of a visit: Finish, then on to where the same station goes on (ADR-0013): its computer after the
 * character's explanation, the character again after the work. Returns false when the station is done.
 */
export async function follow(page: import("@playwright/test").Page): Promise<boolean> {
  const sequence = await page.evaluate(() => {
    const p = (window as any).__TTT__.ui().panel;
    return p?.kind === "sequence" ? (p.sequenceId as string) : null;
  });
  await page.getByTestId("seq-finish").click();
  await expect(page.getByTestId("sequence-panel")).toHaveCount(0);
  const target = sequence ? await page.evaluate((s) => (window as any).__TTT__.nextStationOf(s) as string | null, sequence) : null;
  if (!target) return false;
  await useStation(page, target);
  await expect(page.getByTestId("sequence-panel")).toBeVisible();
  return true;
}

/** Next page, `times` times. On the last page of a visit it finishes the visit and follows the station (see `follow`). */
export async function next(page: import("@playwright/test").Page, times = 1): Promise<void> {
  for (let i = 0; i < times; i++) {
    const nx = page.getByTestId("seq-next");
    if (await nx.count()) await nx.click();
    else await follow(page);
  }
}

/**
 * The open terminal's whole scrollback, one line per written line (test hook). The keepers repeat each per-sample
 * command on all eight tubes (ADR-0020, ADR-0021), so the trainee's own output scrolls off the visible rows.
 */
export async function termText(page: import("@playwright/test").Page): Promise<string> {
  return page.evaluate(() => (window as any).__TTT_TERM_TEXT__() as string);
}

export { expect };
