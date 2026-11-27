import { expect, test } from "./fixtures";

/**
 * Regression (fix/walk-speed): below 60 fps the trainee walked at half to three-quarters speed for the first 2–4 s
 * after New Game, after Continue and after a tab or window switch (Phaser's start-up "cool-down" capped every frame at
 * 1/60 s). The page runs at 30 fps at most here, where that bug halves the speed whatever the machine.
 */
const SPEED = 150; // PLAYER_SPEED in WorldScene.ts, world units per second

type Frame = { x: number; y: number; now: number; delta: number; raw: number };

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // 30 fps: every requestAnimationFrame callback runs on every second frame of the display
    const raf = window.requestAnimationFrame.bind(window);
    const every = 1000 / 30;
    let nextAt = 0;
    let lastTs = -1;
    let lastOn = false;
    const on = (ts: number) => {
      if (ts !== lastTs) {
        lastTs = ts;
        lastOn = ts >= nextAt - 1.5;
        if (lastOn) nextAt = ts - nextAt > every ? ts + every : nextAt + every;
      }
      return lastOn;
    };
    window.requestAnimationFrame = (cb) => raf(function gate(ts) {
      if (on(ts)) cb(ts);
      else raf(gate);
    });
    // one sample per game frame (feet, frame timestamp, game and real ms) and the moments the page saw each key
    const w = window as unknown as { __TTT__?: { motion(): { frame: number } | null }; __frames: unknown[]; __keys: unknown[] };
    w.__frames = [];
    w.__keys = [];
    for (const type of ["keydown", "keyup"]) window.addEventListener(type, (e) => !(e as KeyboardEvent).repeat && w.__keys.push({ type, t: performance.now() }), true);
    let last = -1;
    const tick = () => {
      const m = w.__TTT__?.motion();
      if (m && m.frame !== last) {
        last = m.frame;
        w.__frames.push(m);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
});

/**
 * Walk down for 1 s, then up for 1 s (the docking bay is open there). The walking speed in world units per second is
 * the whole way walked, up to standing still again, over the time the page saw the keys held: the run-up and the
 * stop roughly cancel out, and Phaser's delta smoothing pays back any slow frame within the walk. A busy page sees
 * keys late, so Playwright's own timing is not used. Phaser deliberately drops what a frame takes beyond 200 ms (no
 * jump after a stall, see loop.ts): that is taken off the time. Also returns what the number rests on.
 */
async function walkSpeed(page: import("@playwright/test").Page): Promise<{ speed: number; detail: string }> {
  // Phaser's 10-frame delta smoothing restarts with the clock (a short ramp, a lasting one only on a very slow
  // machine); the cool-down this test guards against lasted 120 frames, so walking starts 12 frames in
  const frame = () => page.evaluate(() => (window as any).__TTT__.motion()?.frame ?? 0) as Promise<number>;
  const from = await frame();
  await expect.poll(frame).toBeGreaterThanOrEqual(from + 12);
  await page.evaluate(() => {
    (window as any).__frames = [];
    (window as any).__keys = [];
  });
  for (const key of ["s", "w"]) {
    await page.keyboard.down(key);
    await page.waitForTimeout(1000);
    await page.keyboard.up(key);
  }
  await expect.poll(() => page.evaluate(() => (window as any).__keys.length)).toBe(4);
  await page.waitForTimeout(700); // standing still again
  const { frames, keys } = (await page.evaluate(() => ({ frames: (window as any).__frames, keys: (window as any).__keys }))) as {
    frames: Frame[];
    keys: Array<{ type: string; t: number }>;
  };
  const held = keys[1]!.t - keys[0]!.t + keys[3]!.t - keys[2]!.t;
  let dist = 0;
  let dropped = 0;
  let slow = 0;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1]!;
    const b = frames[i]!;
    if (b.now < keys[0]!.t) continue;
    dist += Math.hypot(b.x - a.x, b.y - a.y);
    if (b.raw > 200 && b.now <= keys[3]!.t) {
      dropped += b.raw - b.delta;
      slow++;
    }
  }
  const ys = frames.map((f) => f.y);
  const detail = `walked ${Math.round(dist)} in ${Math.round(held)} ms held (${slow} frames over 200 ms, ${Math.round(dropped)} ms dropped), feet y ${Math.round(Math.min(...ys))}–${Math.round(Math.max(...ys))}`;
  expect(held - dropped, `time walked: ${detail}`).toBeGreaterThan(1200);
  return { speed: (dist / (held - dropped)) * 1000, detail };
}

test("the trainee walks at full speed from the first frames: New Game, a window or tab switch, Continue", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.getByTestId("btn-solo").click();
  await page.getByTestId("char-done").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  const afterNewGame = await walkSpeed(page);
  await page.screenshot({ path: "e2e/artifacts/walk-speed-30fps.png" });

  // Phaser restarts its clock when the window gets focus and when the tab is shown again. A synthetic event cannot
  // hide the tab, but it runs the same Phaser handlers as a real switch.
  await page.evaluate(() => {
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const afterSwitch = await walkSpeed(page);

  await page.reload();
  await page.getByTestId("btn-continue").click();
  await page.evaluate(() => (window as any).__TTT__.ready());
  const afterContinue = await walkSpeed(page);

  // with the bug, ≤ 0.5 × at 30 fps; Phaser's 10-frame delta smoothing still lags a little when the frame rate changes,
  // and a loaded machine measured 0.79 × once (load average ≈ 16), so the floor sits between the two: 0.65 ×
  for (const [when, { speed, detail }] of Object.entries({ afterNewGame, afterSwitch, afterContinue })) {
    expect(speed, `${when}: ${detail}`).toBeGreaterThan(SPEED * 0.65);
    expect(speed, `${when}: ${detail}`).toBeLessThan(SPEED * 1.2);
  }
  expect(errors).toEqual([]);
});
