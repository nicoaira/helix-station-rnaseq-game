# app/AGENTS.md — engineering conventions

Applies to everything under `app/`. The root `AGENTS.md` rules still apply.

## Module boundaries

- `packages/shared` is **pure TypeScript**: types, network protocol, the game
  reducer, content schemas, seeded RNG. No DOM, no Phaser, no Node APIs — it
  runs in the browser, in the Durable Object, and in tests.
- `packages/client` imports `shared` and `content`; Phaser owns the world
  (map, avatars, doors, camera); the DOM overlay owns text-heavy UI (modals,
  terminal, Microscope, charts). They talk only through a typed event bus.
- `packages/server` imports `shared`; it validates every client intent with
  the same reducer the client uses (`LocalAuthority` / `RemoteAuthority`).
- `packages/content` is data only (YAML/Markdown/JSON) validated by schemas
  in `shared`. No code.
- `tools/*` generate artefacts (scenario packs, nf-core fixtures). Their
  outputs are never hand-edited.

## Engine notes (ADR-0001)

- Phaser **4.2** (MIT). Agents tend to write Phaser 3 code: check
  `node_modules/phaser/skills/<topic>/SKILL.md` (28 official skills, incl.
  `tilemaps`, `v3-to-v4-migration`) or Context7 `/phaserjs/phaser` first.
  Do not adopt Phaser AE or Phaser Editor workflows.
- World layout: a typed spec in `packages/client/src/game/map.ts`.
  - It defines rooms, Act I lab areas, doors, props, wall decor, decals and
    station spots.
  - It is validated by `packages/client/test/layout.test.ts`:
    reachability, no overlaps, and each blast door seals its chamber.
  - Do not hand-place collision; it is derived from the spec (ADR-0006).
- Art is pixel art painted by code in `packages/client/src/game/gfx/`
  (ADR-0011): `pixel.ts` is the toolkit (`Pix` buffers, hue-shifted `ramp`s,
  `outline()`); 1 art pixel = 2 world units (16 px per tile); Phaser runs with
  `pixelArt: true`. Never draw with canvas paths or gradients in the world.
  Follow the art bible, skill `pixel-art` (sizes, palette, light, outlines);
  `packages/client/test/pixel-rules.test.ts` enforces its measurable rules.
  - New props need a footprint in `PROP_KINDS` and a drawer in
    `PROP_DRAWERS`.
  - Check them in the dev-only gallery: `/gallery.html` on the dev server
    (it is not in the build).
- Canvas = world only (map, avatars, doors, camera, small world labels).
  Everything with text goes in the React overlay.

## Code rules

- TypeScript `strict`; no `any` without a comment explaining why.
- Validate all external data at the boundary (content files, network
  messages, scenario packs) with schemas.
- Determinism: game logic uses the seeded RNG from `shared`, never
  `Math.random()`; time comes from an injectable clock.
- No player-facing strings in code — i18n keys from `packages/content`.
- Every interactive DOM element gets a stable `data-testid`.
- Dev builds expose `window.__TTT__` (see skill `visual-qa`); production
  builds must not.
- Accessibility: keyboard-operable, focus-trapped modals, `prefers-reduced-motion`
  respected, colour never the only signal.
- Classroom performance budget: initial download ≤ 5 MB gzip; lazy-load
  scenario packs, Microscope scenes and charts; 60 fps on a mid-range laptop.
- Dependencies: pin exact versions; bundle fonts/assets (no CDNs); prefer
  small, well-maintained libraries; ask before adding anything that phones home.

## Tests

- Vitest for `shared` (reducer, protocol, validators) and pure client logic
  (terminal parser, params validation, log replay).
- Playwright for end-to-end flows and visual snapshots (seeded, animations
  skipped); multi-context tests for multiplayer.
- A bug fix starts with a failing test when feasible.

## Assets

- Every third-party asset is recorded in `packages/client/assets/LICENSES.md`
  (source URL, author, licence, attribution text). Prefer CC0; CC-BY needs
  attribution; avoid share-alike/GPL art unless the instructor approves.
