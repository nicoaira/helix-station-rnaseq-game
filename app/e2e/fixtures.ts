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

export { expect };
