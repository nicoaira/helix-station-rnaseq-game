# ADR-0006 — World art: procedural 3/4 illustration, one open-plan Act I lab

- Status: **PROPOSED** (2026-11-09). Decisions 1 and 2 (illustrated vector
  art, chibi characters with 8 walk frames) are **superseded by ADR-0011**
  (pixel art, 2026-11-15); decisions 3–6 stand. The instructor asked for the outcome on
  2026-11-09: less boxy art and characters, a real-looking lab with benches
  and equipment in one space, walking animation with moving legs, and
  letter-by-letter dialogue. This ADR records how it was done.
- Amends ADR-0001's **Maps** and **Assets** rows (both were still
  PROPOSED). ADR-0001's engine decision (Phaser 4 + React overlay) is
  unchanged.

## Context

Prototype v0 drew every tile and sprite as flat rectangles, and split Act I
into five small rooms joined by blast doors, one station per room. The
instructor found it boxy, and walking room to room "only for each thing"
tedious. ADR-0001 planned Tiled `.tmj` maps and CC0 asset packs (Kenney,
MurphysDad). No CC0 pack has the equipment this game needs: thermocycler,
sequencer, fume hood, −80 °C freezer, tube racks, pipettes or a magnetic
rack. Mixing packs would also give an inconsistent style.

## Decision

1. **Procedural, illustrated 3/4 top-down art.**
   - Every texture is drawn at start-up with Canvas 2D paths in a cartoon
     style: rounded shapes, dark outlines, soft gradients and contact shadows.
   - Canvases are drawn at 2–3 pixels per world unit, matched to the camera
     zoom and the screen's device-pixel ratio, so the art stays crisp. Phaser
     runs with antialiasing (`pixelArt: false`).
   - The code lives in `app/packages/client/src/game/gfx/`:
     - `paint.ts`: helpers.
     - `characters.ts`: people, robots, hologram, portraits.
     - `props.ts`: furniture and equipment.
     - `environment.ts`: floors, walls, doors, decor, decals, markers.
   - There are no image files and no third-party art, so no licences to track.
   - The drawing code is about 31 kB gzip (unminified source); textures are
     built in about 0.2 s at start-up (measured in dev, headless Chromium).
2. **Characters** are chibi humans with 4-direction sprite sheets.
   - Walkers have 8 walk frames per direction: legs and arms swing and the
     body bobs. They also have idle and blink frames.
   - NPCs turn to face a nearby player.
   - The player can choose one of 7 trainee looks with varied skin tones and
     hair, including a hijab. The Director has their own look in class mode.
3. **One open-plan Bench Deck lab for Act I.**
   - Its five areas keep the old room ids: `docking`, `briefing`, `library`,
     `pcr`, `sequencing`. Progress, the HUD and the Director console are
     therefore unchanged.
   - Act I stations are gated by checkpoints: each sequence has `requires`,
     instead of a door.
   - A gold marker, a floor ring and an off-screen arrow guide students to
     their next station.
4. **Pipeline chambers and Observatory rooms keep blast doors** (Checkpoint
   Protocol lore, original brief). Each chamber now has its own floor, walls
   and centrepiece.
5. **The layout is a typed TypeScript spec, not Tiled files.**
   - `app/packages/client/src/game/map.ts` defines rooms, areas, doors,
     props, wall decorations, decals and station spots.
   - It is validated in Vitest (`packages/client/test/layout.test.ts`):
     everything is reachable, nothing overlaps, decor sits on walls, and each
     blast door seals its chamber.
   - Collision uses the same grid as the simulated trainees' path-finding.
6. **Dialogue crawl** in the React overlay (`ui/crawl.tsx`).
   - Next, Space, Enter or a click completes the text first, then advances.
   - Text speed is a title-screen setting stored in this browser.
   - Reduced motion gives instant text.
   - Screen readers get the full text at once.
   - The Playwright flows use the `instantText` fixture so their scripts stay
     deterministic.

## Consequences

- An art pass now means editing drawing code. A dev-only gallery
  (`packages/client/gallery.html`, served by `pnpm dev`, not in the build)
  shows every sprite and prop for review.
- New props need a footprint entry in `PROP_KINDS` and a drawer in
  `PROP_DRAWERS`. The layout tests catch overlaps and blocked paths.
- When the art is ever replaced by hand-made sprites, the layout spec,
  collision and depth sorting stay as they are. Only the painters change.
- Open-lab guidance relies on the objective marker. The lore line about
  blast doors (world bible §3) still holds for the pipeline chambers.

## Alternatives considered

- **CC0 packs (Kenney, LPC):** no RNA-seq lab equipment. LPC is
  CC-BY-SA/GPL, and mixed packs give an inconsistent style.
- **Hand-written pixel-art maps (character grids):** slow to author and
  review, and hard to keep consistent across about 60 props.
- **Keep five rooms but enlarge them:** this does not answer "everything in
  the same space".
