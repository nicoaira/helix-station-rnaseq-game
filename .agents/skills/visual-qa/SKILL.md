---
name: visual-qa
description: Verify the browser game visually and behaviourally — start the dev server, jump deterministically to any room/modal/terminal/Microscope scene through the dev-only test API, drive it with Playwright (MCP or scripts) or Claude in Chrome, capture screenshots and console errors, and compare against expectations. Use after any client change and before claiming a UI, scene, animation, chart, terminal, or multiplayer feature works; also use to write or update Playwright e2e tests.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Visual QA for a canvas game

Agents cannot "see" a canvas by reading code. Every client feature is
verified by **running it**. The game is built to make that cheap and
deterministic.

## Contract the client must provide (dev server and e2e builds only)

`window.__TTT__` exists on the dev server and in `pnpm -C app build:e2e`; the
classroom build (`pnpm -C app build`) never exposes it (gate: `src/testflag.ts`).
Column *v0* = implemented in prototype v0; the rest is the target contract.

| Method | Purpose | v0 |
|---|---|---|
| `ready(): Promise<void>` | Resolves when assets are loaded and the first scene is interactive | yes |
| `text(): string` | Plain-text description of what is on screen — the canvas is invisible to DOM snapshots, so agents read this. In v0 it includes the area, player tile, `facing`, `anim` (`walk`/`idle`), the nearby station, the `objective` (the station under the gold marker), `markerY` (its screen y in pixels; it must stay below the 60 px HUD), `arrow` (on when the edge arrow shows), door states, checkpoints, the open panel and the simulated trainees' phases. | yes |
| `state()`, `ui()` | Serialisable snapshots of the game state and of the UI state | yes |
| `goto(roomId)` | Teleport to a room (for a synthetic save state use the title screen's jump-to-checkpoint) | yes |
| `open(stationId)` | Use a station, as pressing E beside it does: a character plays its dialogue, a computer opens its terminal (or says it is locked until its character has explained the task, ADR-0013) | yes |
| `grant(checkpoint)` | Give the local player a checkpoint (as the GM would) | yes |
| `window.__TTT_TERM__(text)` | Type a line into the open terminal and run it (target name: `terminal.type`); the replay, and the keepers' repeats after it, run instantly unless `{ realtime: true }` is passed | yes |
| `window.__TTT_TERM_TEXT__(): string` | The open terminal's whole scrollback, one line per written line (wrapped rows joined; tabs show as spaces). `.xterm-rows` holds only the visible rows: after a keeper step the trainee's own output has scrolled off them (e2e helper `termText`) | yes |
| `fps(): number` | Frames per second measured by the game loop (headless software rendering is far slower than a real GPU) | yes |
| `zoom(n \| null)` | Screen pixels per art pixel: `zoom(1)` shows a whole deck on a 1280 × 720 screen (overview screenshots of the layout); `null` restores the normal zoom | yes |
| `screenOf(stationId \| {tx, ty})` | Where a station or a tile is on screen, in CSS pixels of the canvas: for click and tap tests (`page.mouse.click`) | yes |
| `seed(n: number)` | Seeds all randomness (NPC wander, particles, scenario sampling) | planned |
| `animations(mode)` | `'normal' | 'skip' | 'step'` — make animations instantaneous or steppable | planned |
| `idle(): Promise<void>` | Resolves when tweens, typing effects and log streaming have settled | planned |
| `advance(ms)` | Step the game loop deterministically (use with Playwright's `page.clock.install()`) | planned |

URL equivalents for quick checks (planned): `?seed=42&room=trimming-mill&act=2&anim=skip`.

DOM overlay elements expose stable `data-testid` attributes; prefer them over
canvas pixel positions. Canvas-only interactions use `goto` + keyboard input.
Playwright MCP snapshots see the DOM but not the canvas: combine `text()` with
screenshots (vision mode) — never conclude from one alone.

## Procedure

1. `pnpm -C app dev` (note the port), then open it via Playwright MCP
   (`browser_navigate`) or Claude in Chrome.
2. `await __TTT__.ready()`. It resolves once the world scene has built its
   textures. v0 has no `seed`/`animations` yet, so wait for animations
   explicitly and assert on DOM state, as `app/e2e/*.spec.ts` do.
   - Dialogue text crawls letter by letter. Import `test` from
     `app/e2e/fixtures.ts`: it sets `localStorage["ttt.textSpeed"] = "instant"`.
     Alternatively, click `seq-next` once to complete the text before
     clicking it again to advance.
   - `[data-testid=crawl][data-done]` tells you whether the text has finished.
   - `e2e/dialogue.spec.ts` tests the crawl itself.
   - Microscope scenes without playing: `/scenes.html?scene=<id>` shows one
     scene with its captions; add `&rm=0` for full animation instead of
     reduced-motion stills. Click `microscope-next` to step through.
   - Art review without playing: open `/gallery.html` on the dev server. It
     shows every pixel-art texture at art resolution (ADR-0011): walk sheets
     (on foot and carrying), NPCs, talking portraits (closed / half / open /
     blink), props, Conduit items, floors, walls, doors, decor, decals and
     markers. Narrow it with `?sections=walk,portraits,props,conduit,floors,walls,decor,decals,markers`
     or `?only=player&zoom=6`.
3. Jump straight to the feature (title-screen jump, then `goto`/`open`) and interact.
4. Screenshot at 1280×720 and 1920×1080; repeat once with
   `prefers-reduced-motion` emulated and once keyboard-only.
5. Read the console (errors and warnings) and failed network requests.
6. Compare with the room spec / storyboard / acceptance criteria. Check text
   overflow at the longest English strings (the game is English only).
7. Encode the check as a Playwright test in `app/e2e/` when it is likely to
   regress (visual snapshot with a masked/seeded canvas, or DOM assertions).
8. Before a class, also test the static production build: `e2e/build.spec.ts`
   (its header has the commands) checks the classroom build loads with no test
   API and the e2e-mode build serves the scenario data.

## Lessons from the 2026-11-22 pass

- `text()` also reports `walk=` (a click-started walk in progress) and
  `bubble=` (the speech bubble beside a keeper in reach).
- **Do not edit source files while `pnpm e2e` runs.** The suite uses the dev
  server (port 5199): a saved file reloads the pages under test. Write docs,
  or prepare edits as scripts, until the run ends.
- **Walking tests wait for a state, not for a time** (`expect.poll(() =>
  text(page)).toContain("near=vega")`): a busy machine walks fewer frames per
  second.
- **A Microscope scene must be stepped to its end** before a station's Next
  works: use `watch(page)` from `e2e/fixtures.ts`.
- **Contact sheets of the scenes.** To judge every step of a scene at once,
  open `/scenes.html?scene=<id>&rm=1`, screenshot the `.scope` element at each
  step and tile the images (two columns). Review the sheet, not the code:
  empty stages, colliding labels and steps that look alike show at once.
- **A frozen copy for an independent playtest.** `pnpm -C app build:e2e`, copy
  `packages/client/dist-e2e` elsewhere and serve it with a static server on
  another port: a playtester can then play while the source changes.

## What to look for

- Layout: no clipped or overlapping text, modals fit 1280×720, terminal readable.
- Behaviour: doors open only after the right checkpoint; terminal rejects wrong params
  with the real schema's message; logs show cached stages after `-resume`.
- Accessibility: focus visible and trapped in modals, Esc closes, contrast OK,
  information not conveyed by colour alone, reduced-motion variant works.
- Performance: no long frames on a mid-range laptop profile (record a
  performance trace with Chrome DevTools MCP when animations stutter).
- Multiplayer: open 2–3 browser contexts; check join, presence, GM broadcast,
  and reconnect after `context.setOffline(true/false)`.

Store screenshots/traces under `app/e2e/artifacts/` (git-ignored) and cite
their paths in your report.
