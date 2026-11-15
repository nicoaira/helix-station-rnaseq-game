# ADR-0011 — Pixel art: small sprites, talking portraits, a cosy pixel UI

- Status: **PROPOSED** (2026-11-15). The instructor asked on 2026-11-15: "modify the
  aesthetic of the game … smaller characters, with less detail … regenerate the aesthetics
  of the game completely … something more like the typical pixel art of a game like Fields of
  Mistria or Stardew Valley. Make them hold the flash drive above their head — like how, in
  Fields of Mistria, you carry the cat above your head with both hands. In the dialogue
  sequences, we can see the character speaking to us — rendered larger and with more detailed
  artwork … and their mouths even move! Remove emojis and the typical vibecoding aesthetics."
  The choices below are the author's.
- Replaces ADR-0006 decisions 1 (illustrated vector art) and 2 (chibi characters with 8 walk
  frames). ADR-0006 decisions 3–6 (one open-plan lab, blast doors for the chambers, the
  typed layout spec, the dialogue crawl) are unchanged, and so is ADR-0001's engine choice.

## Context

ADR-0006 drew the world as smooth canvas illustrations at 2–3 pixels per world unit. The
characters were large chibis with detailed faces, and the overlay used a dark navy, glassy
dashboard look with emoji icons. The instructor wanted the warm, readable pixel art of
farming RPGs instead, smaller characters, carried items held overhead, and big talking
portraits in dialogue.

## Decision

1. **Everything in the world is pixel art, still drawn by code** (no image files, no
   third-party art).
   - `game/gfx/pixel.ts` paints one art pixel at a time into an RGBA buffer (`Pix`): no
     antialiasing, no gradients.
   - Colours come from hue-shifted ramps (shadows lean blue-violet, highlights warm).
     `outline()` adds the dark contour, tinted by the colour it borders.
   - 1 art pixel = 2 world units, so a 32-unit tile is 16 × 16 art pixels. The layout spec,
     collision and depth sorting are unchanged.
   - Phaser runs with `pixelArt: true` (nearest-neighbour sampling). The camera zoom is
     chosen so that one art pixel is a whole number of screen pixels (3 at 720p, 4 at
     1080p): about 15 tiles of height on screen instead of 11, so characters look smaller.
   - Painters: `characters.ts` (sprites), `portraits.ts` (dialogue busts),
     `environment.ts` (floors, walls, doors, decor, decals, markers), `props.ts`,
     `conduit.ts` (drives, cart, tube racks and tables, K-mer).
   - Name tags are the one exception: their text is drawn at screen resolution in the
     bundled pixel font, on a pixel plate.
2. **Characters are 16 × 26 art-pixel sprites** (about 21 pixels tall, 1.3 tiles).
   - Heads are hand-made character grids, one per hair style and view; bodies are painted
     per outfit.
   - Walkers have 4 walk frames per direction, plus idle and blink frames.
   - A second set of rows has **both arms raised**. The avatar (and the lab partner) holds
     the data drive or the tube rack overhead in that pose, like a carried item in Fields of
     Mistria. The item bobs with the walk.
   - The character editor, team coats and every look keep working: sprites and portraits
     are painted from the same `Look`.
3. **Dialogue portraits are 64 × 64 art-pixel busts**, shown large (about 240 screen pixels)
   at the left of the dialogue box.
   - Each portrait has four frames: mouth closed, half open, open, and a blink.
   - `ui/Portrait.tsx` cycles the mouth while the text is crawling and blinks now and then.
   - With reduced motion, the mouth stays closed and the eyes do not blink.
   - Robots, the Lumen, the Oracle, the Twin Wardens and the hologram have their own busts.
     Their "mouth" is an LED bar, channel lights, or a glow.
4. **The overlay becomes a cosy pixel UI.**
   - Cream parchment panels with dark warm-brown pixel borders, and chunky buttons.
   - The pixel font is Pixelify Sans (SIL OFL 1.1), bundled through `@fontsource`, with no
     CDN; it is recorded in `packages/client/assets/LICENSES.md`.
   - Dense data stays in a plain readable font (one CSS token, `--font-read`, with
     even-width digits): tables, values and tool names in chips and headings, terminal
     requirement lists, bench text, guide/manual/notebook bodies, the projector view and
     anything under 16 px. The playtest showed that the pixel font's digits and letters are
     misread at small sizes ("46.5" → "46.S", "DESeq2" → "DESeq8"), and accuracy comes first.
     The pixel font stays on titles, buttons, the HUD, name plates and dialogue text.
   - Its "fi"/"fl" ligatures render a wrong glyph, so ligatures are switched off everywhere.
   - A title-screen setting switches all text to the plain font, for readers who find pixel
     type tiring.
   - No emoji or pictograph icons. Real tool output (for example Nextflow's ticks in replayed
     logs) is left as it is.
   - The terminal and the Microscope keep their dark screens inside the new frames.

## Consequences

- An art pass edits painter code; the dev gallery (`/gallery.html`) shows every sprite,
  portrait, prop and decor at art resolution (`?zoom=`).
- Pixel art at 16 px per tile has less room for small labels. Numbers on props are tiny 3 × 5
  glyphs, and anything students must read stays in the React overlay (as ADR-0001 requires).
- The world bible §7 (visual language) is updated to match.
- The initial download grows by the font files (a few tens of kB); texture build time at
  start-up stays small (buffers are a quarter of the old pixel count).

## Alternatives considered

- **CC0 pixel packs (e.g. Kenney, LimeZu-style interiors):** still no RNA-seq equipment
  (thermocycler, sequencer, magnetic rack, −80 °C freezer). Mixing packs would also give an
  inconsistent style (the ADR-0006 argument still holds).
- **Downscaling the old vector art:** blurry, and the shapes and outlines would not follow
  pixel-art rules (no clean contours, mixed pixel sizes).
- **Hand-placed pixel grids for everything:** used only where it pays off (heads, hair,
  markers). Furniture is painted from primitives on the same pixel grid, so about 60 props
  stay consistent and quick to change.
