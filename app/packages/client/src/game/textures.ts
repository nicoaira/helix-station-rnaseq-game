/**
 * Builds every world texture from the procedural painters and registers it
 * with Phaser (canvases drawn at RES pixels per world unit; sprites are
 * displayed at 1/RES scale).
 */
import type * as Phaser from "phaser";
import type { Station } from "@ttt/shared";
import { avatarLook, COLS_WALKER, DIRECTOR_LOOK, DIRS, NPC_LOOKS, paintSheet, PLAYER_LOOK, specFor, teamLook, TRAINEE_LOOKS, type CharSpec } from "./gfx/characters";
import {
  drawBoard,
  drawBottomDoor,
  drawDecal,
  drawFloor,
  drawArrow,
  drawMarker,
  drawRing,
  drawScreenWall,
  drawSideDoor,
  drawStarfield,
  drawVolcanoScreen,
  drawWallDecor,
  drawWallFace,
  drawTag,
  FLOOR_PATTERN,
  measureTag,
} from "./gfx/environment";
import { CART_H, CART_W, DRIVE_H, DRIVE_KINDS, DRIVE_W, drawCart, drawDrive, drawKmer, drawTubeRack, drawTubeTable, KMER_H, KMER_W, RACK_H, RACK_W, TABLE_H, TABLE_W } from "./gfx/conduit";
import { getRes, makeCanvas, type G } from "./gfx/paint";
import { drawConsole, drawSequencer, PROP_DRAWERS, propSize } from "./gfx/props";
import { DECALS, DOORS, EXTRAS, type FloorKind, PROPS, ROOMS, STATION_SPOTS, type Theme, WALL_DECOR, type PropKind } from "./map";

export const PLAYER_KEY = "ch-player";
export const DIRECTOR_KEY = "ch-director";
export const BOT_KEYS = TRAINEE_LOOKS.map((_, i) => `ch-trainee${i}`);

function addCanvas(scene: Phaser.Scene, key: string, w: number, h: number, paint: (g: G) => void): void {
  if (scene.textures.exists(key)) return;
  const [c, g] = makeCanvas(w, h);
  paint(g);
  scene.textures.addCanvas(key, c);
}

/** Register a canvas as a grid of numbered frames (frame size in world units). */
function addSheet(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement, cols: number, rows: number, fw: number, fh: number): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.addCanvas(key, canvas)!;
  const R = getRes();
  const pw = Math.round(fw * R);
  const ph = Math.round(fh * R);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tex.add(r * cols + c, 0, c * pw, r * ph, pw, ph);
}

export interface PropTex {
  key: string;
  pad: number;
  rise: number;
}

export function propTexture(kind: PropKind): PropTex {
  const d = PROP_DRAWERS[kind];
  return { key: `prop-${kind}`, pad: d.pad ?? 0, rise: d.rise };
}

export function stationTexture(id: string): string {
  return `st-${id}`;
}

function charAnims(scene: Phaser.Scene, key: string, walker: boolean): void {
  const cols = walker ? COLS_WALKER : 2;
  DIRS.forEach((dir, row) => {
    const base = row * cols;
    const idle = `${key}-idle-${dir}`;
    if (!scene.anims.exists(idle))
      scene.anims.create({
        key: idle,
        frames: [
          { key, frame: base, duration: 2600 + row * 330 },
          { key, frame: base + 1, duration: 140 },
        ],
        repeat: -1,
      });
    if (walker && !scene.anims.exists(`${key}-walk-${dir}`))
      scene.anims.create({
        key: `${key}-walk-${dir}`,
        frames: Array.from({ length: COLS_WALKER - 2 }, (_, i) => ({ key, frame: base + 2 + i })),
        frameRate: 14,
        repeat: -1,
      });
  });
}

function specialAnims(scene: Phaser.Scene, key: string, rate: number): void {
  if (!scene.anims.exists(`${key}-idle`))
    scene.anims.create({ key: `${key}-idle`, frames: [0, 1, 2, 3].map((f) => ({ key, frame: f })), frameRate: rate, repeat: -1 });
}

function addCharacter(scene: Phaser.Scene, key: string, spec: CharSpec): void {
  const sheet = paintSheet(spec);
  addSheet(scene, key, sheet.canvas, sheet.cols, sheet.rows, sheet.fw, sheet.fh);
  if (spec.kind === "human") charAnims(scene, key, spec.walker);
  else specialAnims(scene, key, spec.kind === "polly" ? 3 : spec.kind === "hologram" ? 6 : 4);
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

/** Rack of four sample tubes; bit i of `mask` set = tube i holds a treated sample. */
export function rackTexture(scene: Phaser.Scene, mask: number): string {
  const key = `rack-${mask & 15}`;
  addCanvas(scene, key, RACK_W, RACK_H, (g) => drawTubeRack(g, mask & 15));
  return key;
}

/** A team's sample table: with its eight tubes (`full`) or after the team took them. */
export function tableTexture(scene: Phaser.Scene, color: string | null, full: boolean): string {
  const key = `tubetable-${color ? color.replace("#", "") : "none"}-${full ? "full" : "empty"}`;
  addCanvas(scene, key, TABLE_W, TABLE_H, (g) => drawTubeTable(g, color, full ? 8 : 0));
  return key;
}

/** K-mer in a team's colour (two frames; plays `<key>-idle`). */
export function kmerTexture(scene: Phaser.Scene, color: string): string {
  const key = `kmer-${color.replace("#", "")}`;
  if (!scene.textures.exists(key)) {
    const [c, g] = makeCanvas(KMER_W * 2, KMER_H);
    for (let f = 0; f < 2; f++) {
      g.save();
      g.translate(f * KMER_W, 0);
      drawKmer(g, color, f);
      g.restore();
    }
    addSheet(scene, key, c, 2, 1, KMER_W, KMER_H);
    scene.anims.create({ key: `${key}-idle`, frames: [{ key, frame: 0, duration: 2200 }, { key, frame: 1, duration: 160 }], repeat: -1 });
  }
  return key;
}

export function buildWorldTextures(scene: Phaser.Scene, stations: Station[]): void {
  // characters
  addCharacter(scene, PLAYER_KEY, { kind: "human", look: PLAYER_LOOK, walker: true });
  addCharacter(scene, DIRECTOR_KEY, { kind: "human", look: DIRECTOR_LOOK, walker: true });
  TRAINEE_LOOKS.forEach((look, i) => addCharacter(scene, BOT_KEYS[i]!, { kind: "human", look, walker: true }));
  for (const id of Object.keys(NPC_LOOKS)) {
    const spec = specFor(id);
    if (spec) addCharacter(scene, `ch-${id}`, spec);
  }
  for (const id of ["polly", "oracle", "wardens", "haste"]) addCharacter(scene, `ch-${id}`, specFor(id)!);

  // floors, walls, doors
  for (const f of Object.keys(FLOOR_PATTERN) as FloorKind[]) addCanvas(scene, `floor-${f}`, FLOOR_PATTERN[f], FLOOR_PATTERN[f], (g) => drawFloor(g, f));
  for (const th of ["lab", "flow", "obs"] as Theme[]) addCanvas(scene, `wall-${th}`, 32, 64, (g) => drawWallFace(g, th));
  addCanvas(scene, "starfield", 256, 256, (g) => drawStarfield(g, 256));
  for (const d of DOORS) {
    const theme = themeAt(d.kind === "side" ? d.x - 1 : d.x, d.kind === "side" ? d.y : d.y + 3);
    for (const open of [false, true]) {
      const key = doorKey(d.kind, d.len, open, theme);
      if (d.kind === "side") addCanvas(scene, key, 32, d.len * 32, (g) => drawSideDoor(g, d.len, open, theme));
      else addCanvas(scene, key, d.len * 32, 96, (g) => drawBottomDoor(g, d.len, open, theme));
    }
  }

  // props
  for (const kind of new Set(PROPS.map((p) => p.kind))) {
    const d = PROP_DRAWERS[kind];
    const { W, D } = propSize(kind);
    const pad = d.pad ?? 0;
    addCanvas(scene, propTexture(kind).key, W + pad * 2, d.rise + D + 4, (g) => {
      g.translate(pad, d.rise);
      d.draw(g, W, D);
    });
  }

  // wall decorations (painted over the wall face of their room)
  for (const w of WALL_DECOR) {
    const key = `decor-${w.kind}-${w.w}`;
    addCanvas(scene, key, w.w * 32, 64, (g) => drawWallDecor(g, w.kind, w.w * 32));
  }
  for (const d of DECALS) addCanvas(scene, `decal-${d.kind}-${d.w}x${d.d}`, d.w * 32, d.d * 32, (g) => drawDecal(g, d.kind, d.w * 32, d.d * 32));

  // stations that are not characters
  for (const st of stations) {
    const spot = STATION_SPOTS[st.id];
    if (!spot) continue;
    const key = stationTexture(st.id);
    if (spot.look === "board") addCanvas(scene, key, spot.wall!.w * 32, 64, (g) => drawBoard(g, spot.wall!.w * 32));
    else if (spot.look === "screen") addCanvas(scene, key, spot.wall!.w * 32, 64, (g) => drawVolcanoScreen(g, spot.wall!.w * 32));
    else if (spot.look === "screen_wall") {
      if (!scene.textures.exists(key)) {
        const W = spot.wall!.w * 32;
        const [c, g] = makeCanvas(W * 4, 64);
        for (let f = 0; f < 4; f++) {
          g.save();
          g.translate(f * W, 0);
          drawScreenWall(g, W, f * 2);
          g.restore();
        }
        addSheet(scene, key, c, 4, 1, W, 64);
        specialAnims(scene, key, 1.5);
      }
    } else if (spot.look === "sequencer") {
      if (!scene.textures.exists(key)) {
        const W = spot.w * 32 + 4;
        const H = 90 + spot.d * 32 + 4;
        const [c, g] = makeCanvas(W * 4, H);
        for (let f = 0; f < 4; f++) {
          g.save();
          g.translate(f * W + 2, 90);
          drawSequencer(g, spot.w * 32, spot.d * 32, f);
          g.restore();
        }
        addSheet(scene, key, c, 4, 1, W, H);
        specialAnims(scene, key, 2);
      }
    } else if (spot.look === "console") addCanvas(scene, key, spot.w * 32 + 4, 80 + 32 + 4, (g) => {
      g.translate(2, 80);
      drawConsole(g, spot.w * 32, 32);
    });
  }
  void EXTRAS;

  // the Conduit: data drives and the courier cart
  for (const kind of DRIVE_KINDS) addCanvas(scene, `drive-${kind}`, DRIVE_W, DRIVE_H, (g) => drawDrive(g, kind));
  if (!scene.textures.exists("cart")) {
    const [c, g] = makeCanvas(CART_W * 2, CART_H);
    for (let f = 0; f < 2; f++) {
      g.save();
      g.translate(f * CART_W, 0);
      drawCart(g, f);
      g.restore();
    }
    addSheet(scene, "cart", c, 2, 1, CART_W, CART_H);
    scene.anims.create({ key: "cart-roll", frames: [0, 1].map((f) => ({ key: "cart", frame: f })), frameRate: 5, repeat: -1 });
  }

  // UI markers
  addCanvas(scene, "marker", 20, 20, drawMarker);
  addCanvas(scene, "arrow", 24, 24, drawArrow);
  addCanvas(scene, "ring", 40, 20, (g) => drawRing(g, 40, 20));
}

export function doorKey(kind: "side" | "bottom", len: number, open: boolean, theme: Theme): string {
  return `door-${kind}-${len}-${open ? "open" : "closed"}-${theme}`;
}

export function themeAt(tx: number, ty: number): Theme {
  const r = ROOMS.find((rr) => tx >= rr.rect.x0 && tx <= rr.rect.x1 && ty >= rr.rect.y0 && ty <= rr.rect.y1);
  return r?.theme ?? "flow";
}

/** Name tag texture for a station (text from content). Returns the key and size in world units. */
export function tagTexture(scene: Phaser.Scene, id: string, text: string, accent: string): { key: string; w: number; h: number } {
  const key = `tag-${id}`;
  const h = 9;
  const [, mg] = makeCanvas(1, 1);
  const w = measureTag(mg, text, h);
  addCanvas(scene, key, w, h, (g) => drawTag(g, text, w, h, accent));
  return { key, w, h };
}
