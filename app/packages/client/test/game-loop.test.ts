import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type * as Phaser from "phaser";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LOOP_FPS } from "../src/game/loop";

/**
 * The game clock (fix/walk-speed): the trainee walked slowly for 2–4 s after New Game, after loading a save and after
 * a tab or window switch, because Phaser's TimeStep capped every frame at 1/60 s for 120 frames. These tests drive
 * Phaser's own TimeStep with the game's settings, on a fake clock, at steady frame rates.
 */
interface TimeStep {
  delta: number;
  start(callback: (time: number, delta: number) => void): void;
  step(time: number): void;
  blur(): void;
  focus(): void;
  pause(): void;
  resume(): void;
}

// Phaser's package exports only its bundles (which need a browser); its TimeStep source sits beside package.json.
const require = createRequire(import.meta.url);
const TimeStepClass = require(join(dirname(require.resolve("phaser/package.json")), "src/core/TimeStep.js")) as new (
  game: unknown,
  config: Phaser.Types.Core.FPSConfig,
) => TimeStep;

let clock = 0;

beforeEach(() => {
  clock = 1000;
  // TimeStep reads window.performance.now() and starts requestAnimationFrame; the test steps it by hand instead
  vi.stubGlobal("window", { performance: { now: () => clock }, requestAnimationFrame: () => 0, cancelAnimationFrame: () => undefined });
});
afterEach(() => vi.unstubAllGlobals());

function startLoop(config: Phaser.Types.Core.FPSConfig = LOOP_FPS): TimeStep {
  const loop = new TimeStepClass(null, config);
  loop.start(() => undefined);
  return loop;
}

/** Frames at a steady rate for `ms` of real time: the game time they add up to, as a share of the real time. */
function run(loop: TimeStep, fps: number, ms: number): { share: number; deltas: number[] } {
  const deltas: number[] = [];
  const end = clock + ms;
  while (clock < end - 1e-6) {
    clock += 1000 / fps;
    loop.step(clock);
    deltas.push(loop.delta);
  }
  return { share: deltas.reduce((s, d) => s + d, 0) / ms, deltas };
}

describe("game clock", () => {
  it.each([30, 45, 60, 144])("keeps real time from the first frames after the game starts, at %i fps", (fps) => {
    const loop = startLoop();
    // the first second: only Phaser's 10-frame smoothing warms up (at 30 fps that costs 75 ms once, not seconds)
    expect(run(loop, fps, 1000).share).toBeGreaterThan(0.9);
    // afterwards every frame advances the game by exactly the frame's real time
    for (const d of run(loop, fps, 3000).deltas) expect(d).toBeCloseTo(1000 / fps, 6);
  });

  it.each([30, 45])("keeps real time after the window gets focus again and after the tab is shown again, at %i fps", (fps) => {
    const loop = startLoop();
    run(loop, fps, 3000);
    loop.blur();
    clock += 5000;
    loop.focus();
    expect(run(loop, fps, 1000).share).toBeGreaterThan(0.9);
    expect(run(loop, fps, 1000).share).toBeCloseTo(1, 6);

    loop.pause();
    clock += 60_000;
    loop.resume();
    expect(run(loop, fps, 1000).share).toBeGreaterThan(0.9);
    expect(run(loop, fps, 1000).share).toBeCloseTo(1, 6);
  });

  it("does not jump after a minute in a hidden tab", () => {
    const loop = startLoop();
    run(loop, 60, 2000);
    loop.pause();
    clock += 60_000;
    loop.resume();
    // the clock restarts when the tab is shown: the first frame back is an ordinary frame, not the minute away
    const { deltas } = run(loop, 60, 100);
    expect(Math.max(...deltas)).toBeLessThanOrEqual(1000 / 60 + 1e-6);
  });

  it("counts a long stall without any visibility event as one ordinary frame", () => {
    const loop = startLoop();
    run(loop, 30, 5000);
    clock += 30_000; // e.g. a throttled background window that still draws
    loop.step(clock);
    expect(loop.delta).toBeCloseTo(1000 / 30, 6);
  });

  it("with Phaser's default cool-down the clock ran at half speed for 4 s at 30 fps (the bug these settings fix)", () => {
    const loop = startLoop({});
    expect(run(loop, 30, 3500).share).toBeCloseTo(0.5, 1);
  });
});
