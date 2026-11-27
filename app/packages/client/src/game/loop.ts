import type * as Phaser from "phaser";

/**
 * Game-loop clock settings (Phaser's `fps` config).
 *
 * Phaser's TimeStep runs a 120-frame "cool-down" when the game starts and each time the tab is shown or the window
 * gets focus again: during it every frame counts as at most 1/60 s. Below 60 fps the game clock, and with it the
 * trainee's walk, then ran slow until the 120 frames were over: half speed for 4 s at 30 fps, three-quarters speed
 * for almost 3 s at 45 fps. `panicMax: 0` turns the cool-down off, so the clock follows real time from the first
 * frames at any frame rate.
 *
 * A long gap still never makes the trainee jump: Phaser restarts its clock when the tab is shown again, and a single
 * frame longer than 1/min fps (200 ms by default) counts as the previous frame's length.
 * `test/game-loop.test.ts` drives Phaser's own TimeStep with these settings.
 */
export const LOOP_FPS: Phaser.Types.Core.FPSConfig = { panicMax: 0 };
