/**
 * Builds every world texture from the pixel-art painters (ADR-0011) and
 * registers it with Phaser. Painters return `Pix` buffers at art resolution
 * (1 art pixel = PX world units); sprites are shown at scale PX and sampled
 * nearest-neighbour. Name tags are the exception: text is drawn at screen
 * resolution with linear filtering so it stays legible.
 */
import * as Phaser from "phaser";
import type { Station } from "@ttt/shared";
import { avatarLook, CARRY_ROW, COLS_IDLE, COLS_NPC, COLS_WALKER, DIRECTOR_LOOK, WALK_FRAMES, DIRS, NPC_LOOKS, paintSheet, PLAYER_LOOK, specFor, teamLook, TRAINEE_LOOKS, type CharSpec } from "./gfx/characters";
import { CART_H, CART_W, cart, countCartridge, DRIVE_KINDS, drive, KMER_H, KMER_W, kmer, tubeRack, tubeTable } from "./gfx/conduit";
import { arrow, board, bottomDoor, decal, floor, FLOOR_PATTERN, marker, metroPanel, ring, screenWall, sideDoor, starfield, starfieldNear, volcanoScreen, wallCaps, wallDecor, wallFace } from "./gfx/environment";
import { makeCanvas } from "./gfx/paint";
import { PX, Pix, sheet } from "./gfx/pixel";
import { CONSOLE_RISE, consoleDeskFrame, drawPropFrame, PROP_ANIM, PROP_DRAWERS, propSize, SEQ_RISE, sequencer } from "./gfx/props";
import { DECALS, type DecalKind, DOORS, EXTRAS, type FloorKind, MAP_FLOORS, PROPS, ROOMS, STATION_SPOTS, type Theme, WALL_DECOR, type PropKind } from "./map";
import type { MetroLine } from "./panels";

export const PLAYER_KEY = "ch-player";
export const DIRECTOR_KEY = "ch-director";
export const BOT_KEYS = TRAINEE_LOOKS.map((_, i) => `ch-trainee${i}`);

/** Register an art-resolution buffer as a texture (displayed at PX world units per art pixel). */
export function addPix(scene: Phaser.Scene, key: string, pix: Pix | (() => Pix)): void {
  if (scene.textures.exists(key)) return;
  scene.textures.addCanvas(key, (typeof pix === "function" ? pix() : pix).toCanvas());
}

/** Register an art-resolution buffer as a grid of numbered frames (frame size in art pixels). */
function addPixSheet(scene: Phaser.Scene, key: string, pix: Pix, cols: number, rows: number, fw: number, fh: number): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.addCanvas(key, pix.toCanvas())!;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tex.add(r * cols + c, 0, c * fw, r * fh, fw, fh);
}

export interface PropTex {
  key: string;
  /** World units the texture extends left of the footprint. */
  pad: number;
  /** World units the texture extends above the footprint. */
  rise: number;
}

export function propTexture(kind: PropKind): PropTex {
  const d = PROP_DRAWERS[kind];
  return { key: `prop-${kind}`, pad: (d.pad ?? 0) * PX, rise: d.rise * PX };
}

export function stationTexture(id: string): string {
  return `st-${id}`;
}

export const wallCapsKey = (top: number): string => top === 0 ? "wallcaps" : `wallcaps-${top}`;

/** World units the sequencer and console textures rise above their footprint (both extend 1 art pixel left). */
export const SEQ_RISE_W = SEQ_RISE * PX;
export const CONSOLE_RISE_W = CONSOLE_RISE * PX;

/**
 * Animations of a character sheet: `<key>-idle-<dir>` and, for walkers,
 * `<key>-walk-<dir>`, plus the carry variants `<key>-cidle-<dir>` /
 * `<key>-cwalk-<dir>` (arms raised, holding a drive or a tube rack overhead).
 */
function charAnims(scene: Phaser.Scene, key: string, walker: boolean, busy = false): void {
  const cols = walker ? COLS_WALKER : COLS_NPC;
  for (const carry of walker ? [false, true] : [false])
    DIRS.forEach((dir, d) => {
      const base = (d + (carry ? CARRY_ROW : 0)) * cols;
      const idle = `${key}-${carry ? "cidle" : "idle"}-${dir}`;
      // idle: slow breathing (the head dips a pixel), and a blink now and then
      if (!scene.anims.exists(idle))
        scene.anims.create({
          key: idle,
          frames: [
            { key, frame: base, duration: 1100 + d * 90 },
            { key, frame: base + 2, duration: 650 },
            // NPCs holding something use it now and then (a drop from the pipette, a tablet tap…)
            ...(busy
              ? [
                  { key, frame: base + 3, duration: 380 },
                  { key, frame: base, duration: 260 },
                  { key, frame: base + 3, duration: 380 },
                ]
              : []),
            { key, frame: base, duration: 1100 },
            { key, frame: base + 2, duration: 650 },
            { key, frame: base, duration: 700 + d * 140 },
            { key, frame: base + 1, duration: 130 },
          ],
          repeat: -1,
        });
      const walk = `${key}-${carry ? "cwalk" : "walk"}-${dir}`;
      if (walker && !scene.anims.exists(walk))
        scene.anims.create({
          key: walk,
          frames: Array.from({ length: WALK_FRAMES }, (_, i) => ({ key, frame: base + COLS_IDLE + i })),
          frameRate: 8,
          repeat: -1,
        });
    });
}

function specialAnims(scene: Phaser.Scene, key: string, rate: number): void {
  if (!scene.anims.exists(`${key}-idle`))
    scene.anims.create({ key: `${key}-idle`, frames: [0, 1, 2, 3].map((f) => ({ key, frame: f })), frameRate: rate, repeat: -1 });
}

function addCharacter(scene: Phaser.Scene, key: string, spec: CharSpec): void {
  const s = paintSheet(spec);
  addPixSheet(scene, key, s.pix, s.cols, s.rows, s.fw, s.fh);
  if (spec.kind === "human") charAnims(scene, key, spec.walker, !spec.walker && !!spec.look.hold);
  else specialAnims(scene, key, spec.kind === "polly" ? 3 : 4);
}

/** Walk sheet of an avatar ("player", "trainee0"…) wearing a team-coloured lab coat; built on first use. */
export function teamCharacter(scene: Phaser.Scene, avatarId: string, color: string): string {
  const look = avatarLook(avatarId) ?? PLAYER_LOOK;
  const key = `ch-${avatarId}-team-${color.replace("#", "")}`;
  if (!scene.textures.exists(key)) addCharacter(scene, key, { kind: "human", look: teamLook(look, color), walker: true });
  return key;
}

/** Walk sheet of an avatar in its own clothes (no team coat); built on first use. */
export function plainCharacter(scene: Phaser.Scene, avatarId: string): string {
  const look = avatarLook(avatarId);
  if (!look || avatarId === "player") return PLAYER_KEY;
  const key = `ch-${avatarId}`;
  if (!scene.textures.exists(key)) addCharacter(scene, key, { kind: "human", look, walker: true });
  return key;
}

export const COUNT_CARTRIDGE_KEY = "count-cartridge";

/** One stage of a Command Deck metro-map panel (`W` art pixels wide); built on first use. */
export function metroTexture(scene: Phaser.Scene, line: MetroLine, lit: number, docked: boolean, W: number): string {
  const key = `metro-${line}-${W}-${lit}${docked ? "-docked" : ""}`;
  addPix(scene, key, () => metroPanel(line, lit, docked, W));
  return key;
}

/** Rack of four sample tubes; bit i of `mask` set = tube i holds a treated sample. */
export function rackTexture(scene: Phaser.Scene, mask: number): string {
  const key = `rack-${mask & 15}`;
  addPix(scene, key, () => tubeRack(mask & 15));
  return key;
}

/** A team's sample table: with its eight tubes (`full`) or after the team took them. */
export function tableTexture(scene: Phaser.Scene, color: string | null, full: boolean): string {
  const key = `tubetable-${color ? color.replace("#", "") : "none"}-${full ? "full" : "empty"}`;
  addPix(scene, key, () => tubeTable(color, full ? 8 : 0));
  return key;
}

/** A floor decal of any size (tiles); built on first use. */
export function decalTexture(scene: Phaser.Scene, kind: DecalKind, w: number, d: number): string {
  const key = `decal-${kind}-${w}x${d}`;
  addPix(scene, key, () => decal(kind, w * 16, d * 16));
  return key;
}

/** K-mer in a team's colour (two frames; plays `<key>-idle`). */
export function kmerTexture(scene: Phaser.Scene, color: string): string {
  const key = `kmer-${color.replace("#", "")}`;
  if (!scene.textures.exists(key)) {
    addPixSheet(scene, key, sheet([[kmer(color, 0), kmer(color, 1)]], KMER_W, KMER_H), 2, 1, KMER_W, KMER_H);
    scene.anims.create({ key: `${key}-idle`, frames: [{ key, frame: 0, duration: 2200 }, { key, frame: 1, duration: 160 }], repeat: -1 });
  }
  return key;
}

export function buildWorldTextures(scene: Phaser.Scene, stations: Station[]): void {
  // characters
  addCharacter(scene, PLAYER_KEY, { kind: "human", look: PLAYER_LOOK, walker: true });
  addCharacter(scene, DIRECTOR_KEY, { kind: "human", look: DIRECTOR_LOOK, walker: true });
  TRAINEE_LOOKS.forEach((look, i) => addCharacter(scene, BOT_KEYS[i]!, { kind: "human", look, walker: true }));
  // the keepers (Phred, Cutter, Nav, Salma, Tally…): `ch-<id>`, as their stations' `sprite` names them
  for (const id of Object.keys(NPC_LOOKS)) {
    const spec = specFor(id);
    if (spec) addCharacter(scene, `ch-${id}`, spec);
  }
  for (const id of ["polly", "oracle"]) addCharacter(scene, `ch-${id}`, specFor(id)!);

  // floors, walls, doors
  for (const f of Object.keys(FLOOR_PATTERN) as FloorKind[]) addPix(scene, `floor-${f}`, () => floor(f));
  for (const th of ["lab", "flow", "obs"] as Theme[]) addPix(scene, `wall-${th}`, () => wallFace(th));
  addPix(scene, "starfield", () => starfield(128));
  addPix(scene, "starfield-near", () => starfieldNear(192));
  for (const floor of MAP_FLOORS) addPix(scene, wallCapsKey(floor.top), () => wallCaps(floor));
  for (const d of DOORS) {
    const theme = themeAt(d.kind === "side" ? d.x - 1 : d.x, d.kind === "side" ? d.y : d.y + 3);
    for (const open of [false, true])
      addPix(scene, doorKey(d.kind, d.len, open, theme), () => (d.kind === "side" ? sideDoor(d.len, open, theme) : bottomDoor(d.len, open, theme)));
  }

  // props
  for (const kind of new Set(PROPS.map((p) => p.kind))) {
    const key = propTexture(kind).key;
    const anim = PROP_ANIM[kind];
    if (anim && !scene.textures.exists(key)) {
      // a looping idle animation: one row of frames, played as `<key>-idle`
      const frames = Array.from({ length: anim.frames }, (_, f) => drawPropFrame(kind, f));
      addPixSheet(scene, key, sheet([frames], frames[0]!.w, frames[0]!.h), anim.frames, 1, frames[0]!.w, frames[0]!.h);
      scene.anims.create({ key: `${key}-idle`, frames: frames.map((_, f) => ({ key, frame: f })), frameRate: anim.fps, repeat: -1 });
    } else addPix(scene, key, () => drawPropFrame(kind, 0));
  }

  // wall decorations (painted over the wall face of their room) and floor decals
  for (const w of WALL_DECOR) addPix(scene, decorKey(w), () => wallDecor(w.kind, w.w * 16, w.sight));
  for (const d of DECALS) addPix(scene, `decal-${d.kind}-${d.w}x${d.d}`, () => decal(d.kind, d.w * 16, d.d * 16));

  // stations that are not characters
  for (const st of stations) {
    const spot = STATION_SPOTS[st.id];
    if (!spot) continue;
    const key = stationTexture(st.id);
    if (scene.textures.exists(key)) continue;
    if (spot.look === "board") addPix(scene, key, () => board(spot.wall!.w * 16));
    else if (spot.look === "screen") addPix(scene, key, () => volcanoScreen(spot.wall!.w * 16));
    else if (spot.look === "screen_wall") {
      const W = spot.wall!.w * 16;
      addPixSheet(scene, key, sheet([[0, 1, 2, 3].map((f) => screenWall(W, f * 2))], W, 32), 4, 1, W, 32);
      specialAnims(scene, key, 1.5);
      addPix(scene, `${key}-off`, () => screenWall(W, 0, true)); // dark until the first launch (ADR-0020)
    } else if (spot.look === "sequencer") {
      const frames = [0, 1, 2, 3].map((f) => sequencer(spot.w * 16, spot.d * 16, f));
      addPixSheet(scene, key, sheet([frames], frames[0]!.w, frames[0]!.h), 4, 1, frames[0]!.w, frames[0]!.h);
      specialAnims(scene, key, 2);
    } else if (spot.look === "console") {
      const frames = [0, 1].map((f) => consoleDeskFrame(spot.w * 16, 16, f));
      addPixSheet(scene, key, sheet([frames], frames[0]!.w, frames[0]!.h), 2, 1, frames[0]!.w, frames[0]!.h);
      if (!scene.anims.exists(`${key}-idle`)) scene.anims.create({ key: `${key}-idle`, frames: [{ key, frame: 0, duration: 900 }, { key, frame: 1, duration: 600 }], repeat: -1 });
    }
  }
  void EXTRAS;

  // the Conduit: data drives and the courier cart
  for (const kind of DRIVE_KINDS) addPix(scene, `drive-${kind}`, () => drive(kind));
  addPix(scene, COUNT_CARTRIDGE_KEY, () => countCartridge());
  if (!scene.textures.exists("cart")) {
    addPixSheet(scene, "cart", sheet([[cart(0), cart(1)]], CART_W, CART_H), 2, 1, CART_W, CART_H);
    scene.anims.create({ key: "cart-roll", frames: [0, 1].map((f) => ({ key: "cart", frame: f })), frameRate: 5, repeat: -1 });
  }

  // objective markers
  addPix(scene, "marker", marker);
  addPix(scene, "arrow", arrow);
  addPix(scene, "ring", ring);
}

/** Texture key of a wall decoration: windows differ by what they look out on. */
export function decorKey(w: { kind: string; w: number; sight?: string }): string {
  return `decor-${w.kind}-${w.w}${w.sight ? `-${w.sight}` : ""}`;
}

export function doorKey(kind: "side" | "bottom", len: number, open: boolean, theme: Theme): string {
  return `door-${kind}-${len}-${open ? "open" : "closed"}-${theme}`;
}

export function themeAt(tx: number, ty: number): Theme {
  const r = ROOMS.find((rr) => tx >= rr.rect.x0 && tx <= rr.rect.x1 && ty >= rr.rect.y0 && ty <= rr.rect.y1);
  return r?.theme ?? "flow";
}

// ---------------------------------------------------------------- name tags

/** Screen pixels per world unit used to draw tag text (set by the scene from its zoom). */
let TEXT_RES = 3;
export function setTextRes(r: number): void {
  TEXT_RES = Math.max(1, Math.min(8, Math.ceil(r)));
}

const TAG_FONT = `"Pixelify Sans", "Trebuchet MS", system-ui, sans-serif`;
const TAG_H = 14;
const TAG_FONT_PX = 9;

/**
 * Pixelify Sans maps the "fi"/"fl" ligatures to a wrong glyph ("first" → "Arst"):
 * a zero-width non-joiner after every "f" keeps the letters apart.
 */
export function noLigatures(text: string): string {
  return text.replace(/f(?=[filt])/g, "f\u200c");
}

function paintTag(raw: string, accent: string): { canvas: HTMLCanvasElement; w: number } {
  const text = noLigatures(raw);
  const [, mg] = makeCanvas(1, 1, TEXT_RES);
  mg.font = `600 ${TAG_FONT_PX}px ${TAG_FONT}`;
  const w = Math.ceil((mg.measureText(text).width + 12) / PX) * PX;
  const [c, g] = makeCanvas(w, TAG_H, TEXT_RES);
  // a parchment plate with a dark pixel border and an accent stripe (edges on the art-pixel grid)
  g.fillStyle = "#4a2f2a";
  g.fillRect(PX, 0, w - 2 * PX, TAG_H);
  g.fillRect(0, PX, w, TAG_H - 2 * PX);
  g.fillStyle = "#fbefd5";
  g.fillRect(PX, PX, w - 2 * PX, TAG_H - 2 * PX);
  g.fillStyle = accent;
  g.fillRect(PX, TAG_H - 2 * PX, w - 2 * PX, PX);
  g.font = `600 ${TAG_FONT_PX}px ${TAG_FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#3d2a24";
  g.fillText(text, w / 2, TAG_H / 2 - 0.5);
  return { canvas: c, w };
}

/** Name tag texture for a station (text from content). Returns the key and size in world units; show it at `tagScale()`. */
export function tagTexture(scene: Phaser.Scene, id: string, text: string, accent: string): { key: string; w: number; h: number } {
  const key = `tag-${id}`;
  const { canvas, w } = paintTag(text, accent);
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
  return { key, w, h: TAG_H };
}

/** Scale that shows a tag texture at its world size. */
export const tagScale = (): number => 1 / TEXT_RES;
