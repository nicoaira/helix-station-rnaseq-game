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
  await expect(page.getByTestId("microscope-simplifies")).toBeVisible();
}

export { expect };
