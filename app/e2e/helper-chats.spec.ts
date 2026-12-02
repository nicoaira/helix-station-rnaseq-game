import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

// K-mer's conversations (ADR-0008): several conversations in the panel's memory, only the open one sent.
// The helper's server is mocked: no AI service is called by the tests.

const shot = (page: Page, name: string) => page.screenshot({ path: `e2e/artifacts/${name}.png` });
const api = (page: Page, expr: string) => page.evaluate(expr);

async function trackErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

type Sent = { question: string; history: Array<{ role: string; text: string }> };

test("K-mer: start new conversations, switch between them, delete one; only the open one is sent", async ({ page }) => {
  const errors = await trackErrors(page);
  const sent: Sent[] = [];
  let hold: Promise<void> | null = null;
  await page.route("**/api/helper/status", (r) => r.fulfill({ json: { enabled: true, name: "K-mer", model: "claude-haiku-5-5" } }));
  await page.route("**/api/helper/ask", async (r) => {
    const body = r.request().postDataJSON() as Sent;
    sent.push(body);
    if (hold) await hold;
    await r.fulfill({ json: { answer: `Answer to: ${body.question}` } });
  });
  await page.goto("/");
  await page.getByTestId("jump-select").selectOption("align");
  await page.getByTestId("btn-jump").click();
  await page.getByTestId("char-done").click();
  await api(page, "window.__TTT__.ready()");

  const panel = page.getByTestId("helper-panel");
  const input = page.getByTestId("helper-input");
  const toggleList = page.getByTestId("helper-chats-toggle");
  const askQ = async (q: string) => {
    await input.fill(q);
    await input.press("Enter");
  };
  await page.getByTestId("helper-toggle").click();
  await expect(panel).toContainText("Do not write names or personal information.");
  await expect(panel).not.toContainText("The AI can be wrong");
  await expect(toggleList).toHaveText("Conversations (0)");
  await expect(page.getByTestId("helper-new")).toBeDisabled(); // already a new, empty conversation

  // conversation 1: a question and a follow-up; the follow-up carries the conversation so far
  await askQ("What does --stringency do in Trim Galore, and why would I change it from the default value?");
  await expect(page.getByTestId("helper-msg-assistant")).toHaveCount(1);
  await askQ("And for my reads?");
  await expect(page.getByTestId("helper-msg-assistant")).toHaveCount(2);
  expect(sent[0]!.history).toEqual([]);
  expect(sent[1]!.history.map((h) => h.role)).toEqual(["user", "assistant"]);
  await expect(toggleList).toHaveText("Conversations (1)");

  // conversation 2 starts empty and sends no history from conversation 1
  await page.getByTestId("helper-new").click();
  await expect(panel.getByTestId("helper-msg-user")).toHaveCount(0);
  await expect(panel).toContainText("I give hints first");
  await expect(input).toBeFocused();
  await shot(page, "kmer-chats-new");
  await askQ("Why is my STAR command not accepted?");
  await expect(page.getByTestId("helper-msg-assistant")).toHaveCount(1);
  expect(sent[2]!.history).toEqual([]);

  // the list: newest first, the open one marked, long titles shortened
  await toggleList.click();
  const items = page.getByTestId("helper-chat");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("Why is my STAR command not accepted?");
  await expect(items.nth(0)).toHaveAttribute("aria-current", "true");
  await expect(items.nth(0)).toContainText("open");
  await expect(items.nth(1)).toHaveText("What does --stringency do in Trim…");
  await expect(page.getByTestId("helper-chat-list")).toContainText("This tab keeps your last 20 conversations");
  await shot(page, "kmer-chats-list");

  // switch back to conversation 1: its messages return, and only they go with the next question
  await items.nth(1).click();
  await expect(page.getByTestId("helper-msg-user")).toHaveCount(2);
  await expect(page.getByTestId("helper-msg-user").first()).toContainText("--stringency");
  await askQ("Thanks, one more thing");
  await expect(page.getByTestId("helper-msg-assistant")).toHaveCount(3);
  const last = sent.at(-1)!;
  expect(last.history).toHaveLength(4);
  expect(last.history.some((h) => h.text.includes("STAR"))).toBe(false);
  await shot(page, "kmer-chats-conversation");

  // an answer that arrives after "New conversation" goes to the conversation that asked
  let release!: () => void;
  hold = new Promise<void>((done) => (release = done));
  await askQ("A slow question");
  await expect(panel).toContainText("thinking…");
  await page.getByTestId("helper-new").click();
  await expect(panel).not.toContainText("thinking…");
  release();
  hold = null;
  await toggleList.click();
  await items.nth(1).click(); // conversation 1 is second in the list (newest first)
  await expect(page.getByTestId("helper-msg-assistant").last()).toContainText("Answer to: A slow question");
  await expect(page.getByTestId("helper-msg-assistant")).toHaveCount(4);

  // delete conversation 2 from the list
  await toggleList.click();
  await page.getByRole("button", { name: "Delete the conversation: Why is my STAR command not accepted?" }).click();
  await expect(items).toHaveCount(1);
  await expect(toggleList).toHaveText("Conversations (1)");

  // the panel fits a 1280×720 screen
  const box = (await panel.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(720);
  expect(box.x + box.width).toBeLessThanOrEqual(1280);
  expect(errors).toEqual([]);
});
