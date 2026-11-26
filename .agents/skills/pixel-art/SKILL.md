---
name: pixel-art
description: The art bible of Tube to Truth (ADR-0011) — cosy Stardew Valley / Fields of Mistria pixel art painted by code with the Pix toolkit. Fixed sizes (16-px tiles, 16×26 characters, 64×64 portraits), master palette per deck, top-left light, hue-shifted ramps, tinted outlines, shadow and dithering rules, readability rules, where every painter lives, and how to check art (rules test, gallery, in-game screenshots). Use before drawing or changing any sprite, portrait, prop, floor, wall, decor, decal, marker or Conduit item, and when reviewing art.
metadata:
  project: rnaseq-game
  version: "0.2"
---

# Pixel art (art bible)

Decision record: ADR-0011 (pixel art painted by code; replaces ADR-0006's vector art).
Style reference: Fields of Mistria and Stardew Valley — warm, readable, chunky,
few tones per material. **Do not change the style; add detail within it.**

## Non-negotiables

1. **Painted by code, never files.** Every world texture is a `Pix` buffer from
   `app/packages/client/src/game/gfx/pixel.ts`. No PNGs, no sprite sheets, no
   third-party or generated art in the repo (that would need a new ADR and an
   entry in `packages/client/assets/LICENSES.md`).
2. **One pixel size.** 1 art pixel = `PX` = 2 world units; Phaser runs with
   `pixelArt: true` and the camera shows a whole number of screen pixels per art
   pixel (3 at 720p, 4 at 1080p). Never scale a texture by a non-integer, never
   mix resolutions ("mixels").
3. **No smoothing.** No canvas paths, gradients, `globalAlpha` ramps or
   antialiased shapes in the world. Translucency only for ground/contact
   shadows, glass, glow and the hologram — **at most 4 alpha levels per
   texture**, in steps (or a checker `dither`), never a smooth ramp.
4. **No words in textures.** Only tiny hand-drawn glyphs for numbers/units
   (`0.5`, `4°C`, `-80`, `padj < 0.05`). Anything a student must read lives in the
   React overlay (pixel font for titles/dialogue, `--font-read` for numbers and
   data — the pixel font's digits are misread at small sizes).
5. **Deterministic.** Use `rng(seed)` from `pixel.ts`, never `Math.random()`.

## Sizes (art pixels)

| Thing | Size | Where |
|---|---|---|
| Tile | 16 × 16 | `map.ts` `TILE` = 32 world units |
| Character frame | 16 × 26; soles on row 22; ~21 px tall; head ≈ 10 px | `gfx/characters.ts` (`AW`, `AH`, `FEET`) |
| Walker sheet | 7 columns (idle, blink, breathe, 4 walk) × 8 rows (down, left, right, up, then the same carrying overhead) | `paintSheet` |
| NPC sheet | 3 columns (idle, blink, breathe) × 4 rows | `paintSheet` |
| Portrait | 64 × 64, frames closed / half / open mouth + blink | `gfx/portraits.ts` |
| Prop | footprint `w·16 × d·16`; canvas `(W + 2·pad) × (rise + D + 2)`; footprint top-left at `(pad, rise)` | `gfx/props.ts` `PROP_DRAWERS` |
| Wall face | 32 tall, repeat width a multiple of 16 | `gfx/environment.ts` `wallFace` |
| Wall decor / decal | `w·16 × 32` / `w·16 × d·16` | `wallDecor`, `decal` |
| Floor | repeat = `FLOOR_PATTERN[kind]`, a multiple of 16, fully opaque | `floor` |
| Drive / rack / table / K-mer / cart | `DRIVE_W×H`, `RACK_*`, `TABLE_*`, `KMER_*`, `CART_*` | `gfx/conduit.ts` |

## Light, colour, outline

- **Light comes from the top left.** Top and left edges get `l`/`h`, bottom and
  right `s`/`d`; vertical faces of furniture are a step darker than their tops.
- **Ramps, not hand-picked shades.** `ramp(hex)` gives `o d s b l h` (outline,
  dark, shadow, base, light, highlight) with hue shifting (shadows lean
  blue-violet, highlights warm). Use 3–4 tones per material.
- **Outlines** come from `Pix.outline()` after painting: dark, tinted by the
  colour they touch (selective outline). Characters must have a dark contour
  all round (the rules test checks it), so keep 1 free pixel between the art and
  the frame edge, also on walk-bob frames (heads rise 1 px).
- **Light on floors** (decals `screen_glow`, `lamp_glow`, `window_light`): a
  tint in two or three alpha steps, dithered where the steps meet; cool in front
  of screens, warm under lamps. Only on the dark decks; never on the lab floor.
- **Shadows:** characters and props stand on a translucent ink shadow
  (`groundShadow`, ink `#2a1c26`, alpha ≈ 58–80); walls cast 2–3 px of shadow on
  the floor. Dithering sparingly: glass, light spill, nebulae, carpets.

### Master palette (bases; derive every tone with `ramp`)

| Area | Bases |
|---|---|
| Ink / outlines | `#2a1c26` (world), `#3b2620` (UI `--ink`) |
| Bench Deck lab (warm white + cyan) | floor tiles `#ece6d8` / `#e2ebe4`, grout `#cfc5b2`; wall `#d4e9e2`, rail `#5ea69d`, wainscot `#ece3cf`, skirting `#8b7866`; wall top `#56606b` |
| Flow Deck (industrial + amber) | floor plates `#5b6777`; wall `#525e6e`; hazard `#e3ae46` / `#2e3440`; wall top `#2b303a` |
| Control Room (Flow Deck; ADR-0012) | raised floor tiles `#3f495b`, seams `#262c38`; Flow Deck walls; screen glow `#7fd6e6` in three alpha steps |
| Lab rug and sofa corner (ADR-0012) | rug sand `#dcc8a2` with teal `#5ea69d` and cream borders; sofa `#6fa7a0`; low table `#c8935f` |
| Observatory (night sky + brass) | carpet `#2e3161`; wall `#36356a`; brass `#c9a14a`; wall top `#1c1b39` |
| Pathway Gardens (Observatory Deck conservatory) | terracotta quarry tiles `#b86a42` / `#b06440` / `#bf7249`, mortar `#7a4a34`, cream key-stones `#e6d6b4`; moss beds `#6a9a58` with stepping stones `#b9b2a2` |
| Space (windows, void) | `#0c0e24`, `#121638`, stars `#e8ecff` / `#7f88c8` |
| **Canon, never change** | sensitive tubes teal `#4fd1a5`, resistant tubes orange `#ff9f5a`; Conduit `#5df2a4`; objective gold `#f2c14e`; team colours come from content |
| UI (overlay, `styles.css`) | paper `#fff4dc`, text `#3d2a24`, wood `#c88a5a`, accent `#23807a` |

`environment.ts` (`WALL`, `floor`) is the source of truth for deck colours;
update this table when you change them.

## Characters and portraits

- People are composed from a `Look` (skin, hair + style, outfit kind and colours,
  accessories): hand-made head grids per hair style and view in
  `characters.ts` (`HAIR`, `FACE`), bodies painted per outfit, team coats via
  `teamLook`. A new hair style needs grids for `down`, `left`, `up` (right is
  mirrored) and a portrait shape in `portraits.ts` (`hairShape`). The character
  editor relies on every combination painting cleanly — never special-case one
  look.
- The station keepers (`NPC_LOOKS`, texture `ch-<id>`, portrait by speaker id)
  must each read apart at 16 × 26 through one silhouette cue: Phred (glasses,
  `hold: "tablet"`), Cutter (hard hat, beard), Nav (headset, long red hair),
  Salma (pink overalls), Tally (the Sieve's bookkeeper: teal `#4cc9b0` eyeshade
  via `visor`, brass waistcoat, `hold: "abacus"`). Held items are `pipette`,
  `book`, `tablet` and `abacus`; the `busy` frame moves one small part (a bead
  slides on the abacus). The Oracle and Polly are specials, not `Look`s.
- Carrying: arms raised, hands on rows 2–3, the item drawn by the scene above
  the hands (`CARRY_TOP`). Breathing moves the head only, so the item stays put.
- Portraits: eyes 7 × 8 with a 4-wide iris and two catch-lights, brows soft and
  high, face shaded on the right with a lit left edge, hair with a shine band;
  the mouth frames must differ visibly (the talking animation depends on it).

## Animation and moods

- Props animate through `PROP_ANIM` in `props.ts` (frames, fps) and
  `drawPropFrame(kind, f)`: the drawers read the module's `FRAME`. **Frame 0 must
  be the still picture** (reduced motion shows it), every frame keeps the same
  size and the same rules (tested). Animate small things — LEDs, cursors, water,
  lava, leaves, glints — never the whole silhouette.
- Characters: walk 4 frames at 8 fps; idle = idle / breathe (head dips 1 px) /
  blink; NPCs who hold something get an action frame (`busy`).
- Anything that bobs or drifts in the scene (marker, K-mer, packets, motes,
  dust) moves in whole art pixels (`Math.round(v / PX) * PX`): sub-pixel motion
  shimmers. Reduced motion: no ambient motion at all.
- Portraits: frames closed / half / open / blink, plus `happy` / `happyOpen`
  (^‿^ eyes, a smile) shown after a right answer. Never a sad or angry face for
  a wrong answer (novice-first, no shaming).

## Readability (gameplay first)

- Characters, the gold marker/ring, doors and the Conduit line must stand out
  from every floor; decor never covers them.
- Keep big floors calm: variation is subtle (a few tile variants, scuffs), and
  detail clusters along walls and around stations.
- Machines that matter (sequencer, consoles, the Lumen) read at 1× at 720p.

## Checks (do all before saying art is done)

1. `pnpm -C app verify` — includes `packages/client/test/pixel-rules.test.ts`
   (alpha levels, colour budgets, contours, size contracts, canon colours,
   determinism, paint time) and `pixel-art.test.ts` (carry pose, breathing,
   talking frames).
2. Gallery: `/gallery.html?zoom=4` on the dev server
   (`?sections=walk,npcs,specials,portraits,props,conduit,floors,walls,decor,decals,markers`,
   `?only=<label>`). Look at it at 4–8× for stray pixels and broken outlines.
3. In game at 1280×720 and 1920×1080 (skill `visual-qa`): the rooms you touched,
   a character walking in four directions, the carry pose, a dialogue portrait.
4. Texture build time stays small (dev console: `[world] textures built in N ms`).
