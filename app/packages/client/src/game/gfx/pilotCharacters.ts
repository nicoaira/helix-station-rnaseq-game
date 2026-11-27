import type { Dir } from "../map";
import { COLS_IDLE, COLS_NPC, COLS_WALKER, DIRS, WALK_FRAMES, customChoices, customValue, type CustomFieldId } from "./characters";
import { col, fromHsl, mixC, Pix, PX, sheet, toHsl, type C } from "./pixel";
import { PILOT_COAT_MEAN, PILOT_NPC_DATA, PILOT_PLAYER_DATA, PILOT_SKIN_MEAN } from "./pilotCharacters.data";

export const PILOT_CELL = 40;
export const PILOT_FEET = 39;
export const PILOT_ORIGIN = PILOT_FEET / PILOT_CELL;
export const PILOT_CARRY_TOP = (PILOT_FEET - 5) * PX;
export const PILOT_HEAD_TOP = (PILOT_FEET - 5) * PX;

interface Raster {
  palette: readonly (readonly string[])[];
  runs: string;
}

interface PlayerFrame {
  offset: number[];
  raiseHands: boolean;
  arm: boolean;
  coat: Raster;
  scrubs: Raster;
}

interface PlayerDirection {
  frames: PlayerFrame[];
  arm: Raster;
  heads: Record<string, Raster>;
  eyes: Record<string, Raster>;
  beards: Record<string, Raster>;
}

const playerData: Record<Dir, PlayerDirection> = PILOT_PLAYER_DATA;
const npcData: Partial<Record<string, Record<Dir, Raster>>> = PILOT_NPC_DATA;

const contrasts: Record<string, number> = { skin: 0.8, coat: 0.6 };
const means: Record<string, number> = { skin: PILOT_SKIN_MEAN, coat: PILOT_COAT_MEAN };

function recolor(color: C, target: C, mean: number, contrast: number, skin: boolean): C {
  const [h, s, l] = toHsl(target);
  const offset = toHsl(color)[2] - mean;
  // Give darker skin tones a shorter shadow ramp rather than clipping the
  // brows, mouth and jaw to the same near-black as the fixed contour.
  const delta = offset * contrast * (skin && offset < 0 ? Math.min(1, l / 0.45) : 1);
  const amount = Math.min(1, Math.abs(delta) / 0.25);
  const light = Math.min(0.96, Math.max(0.06, l + delta));
  return fromHsl(h + (delta < 0 ? -16.2 : 7.2) * amount, s * (1 + (delta < 0 ? 0.15 : -0.25) * amount), light);
}

function hairOutline(target: C): C {
  const [h, s, l] = toHsl(target);
  return fromHsl(h - 14.4, s * 0.6, Math.max(0.05, Math.min(0.15, l * 0.22)));
}

function raster(art: Raster, targets: Record<string, C> = {}): Pix {
  const colors = art.palette.map(([color, material]) => ({ color: col(color!), material: material! }));
  const layerMeans = { ...means };
  for (const material of Object.keys(targets)) {
    if (layerMeans[material] !== undefined) continue;
    const shades = colors.filter((entry) => entry.material === material);
    if (shades.length) layerMeans[material] = shades.reduce((sum, entry) => sum + toHsl(entry.color)[2], 0) / shades.length;
  }
  const palette = [0, ...colors.map(({ color, material }) => {
    const detail = material === "skin-detail";
    const baseMaterial = detail ? "skin" : material;
    const target = targets[baseMaterial];
    if (material === "outline" && targets.hair) return hairOutline(targets.hair);
    if (target === undefined) return color;
    const shade = recolor(color, target, layerMeans[baseMaterial]!, contrasts[baseMaterial] ?? 1, baseMaterial === "skin");
    if (!detail) return shade;
    // The original accent inks already suit the source's light complexion.
    // Fade them into the selected shadow ramp as the swatch gets darker.
    const lightness = toHsl(target)[2];
    return mixC(color, shade, Math.max(0, Math.min(1, (0.74 - lightness) / 0.32)));
  })];
  const pixels = new Pix(PILOT_CELL, PILOT_CELL);
  const runs = atob(art.runs);
  let offset = 0;
  for (let n = 0; n < runs.length; n += 2) {
    const end = offset + runs.charCodeAt(n);
    pixels.d.fill(palette[runs.charCodeAt(n + 1)]!, offset, end);
    offset = end;
  }
  return pixels;
}

function layerPixmap(art: Raster | undefined, targets?: Record<string, C>): Pix {
  return art ? raster(art, targets) : new Pix(PILOT_CELL, PILOT_CELL);
}

const eyesAt: Record<Dir, readonly number[]> = { down: [17, 22], right: [23], left: [16], up: [] };

function bodyTargets(value: (field: CustomFieldId) => string): Record<string, C> {
  return {
    skin: col(value("skin")),
    coat: col(value("outfit-color")),
    pants: col(value("pants")),
    shoes: col(value("shoes")),
  };
}

function preparePlayer(code: string, dir: Dir) {
  const choices = customChoices(code);
  const value = (field: CustomFieldId) => customValue(choices, field);
  const data = playerData[dir];
  const colors = bodyTargets(value);
  const hat = value("hat");
  const headStyle = hat === "none" ? value("style") : hat;
  const hair = col(value("hair"));
  const head = layerPixmap(data.heads[headStyle], { skin: colors.skin!, hair });
  const eyewear = value("eyes");
  const glasses = data.eyes[eyewear === "glasses" ? "round-wire" : eyewear === "goggles" ? "aviator" : ""];
  const beard = value("beard");
  const facialHair = data.beards[beard === "no" ? "" : `${beard === "long" ? "long" : "short"}-beard-${value("beard-color")}`];
  return {
    data,
    colors,
    head,
    headOutline: hairOutline(hair),
    eyewear: layerPixmap(glasses),
    beard: layerPixmap(facialHair),
    arm: raster(data.arm, colors),
    scrubs: value("kind") === "scrubs",
  };
}

// The idle rig's face and skull end just above the neck at row 23.
const NECK_ROW = 23;
// Join the lifted torso back to the unshifted legs above the shoes.
const STRIDE_JOIN_ROW = 34;

function renderPlayer(look: ReturnType<typeof preparePlayer>, dir: Dir, pose: number, blink: boolean, breathe = false): Pix {
  const frame = look.data.frames[pose]!;
  const body = raster(look.scrubs ? frame.scrubs : frame.coat, look.colors);
  const [dx, offsetY] = frame.offset as [number, number];
  const dy = offsetY + (breathe ? 1 : 0);
  const sprite = new Pix(PILOT_CELL, PILOT_CELL).blit(body, 0, 0);
  if (breathe) {
    const headEnd = NECK_ROW + offsetY;
    // Clear the old head and drop it over the collar. Blit leaves the collar
    // visible on either side of the chin; the arms and legs do not move.
    sprite.d.fill(0, 0, headEnd * PILOT_CELL);
    sprite.blit(body.crop(0, 0, PILOT_CELL, headEnd), 0, 1);
  }
  if (blink) {
    for (const x of eyesAt[dir]) sprite.px(x + dx, 17 + dy, body.get(x + dx, 16 + dy));
  }
  sprite.blit(look.head, dx, dy);
  const unoutlined = sprite.d.slice();
  for (let y = 0; y < PILOT_CELL; y++) for (let x = 0; x < PILOT_CELL; x++) {
    if (!look.head.get(x - dx, y - dy)) continue;
    const outer = !sprite.inside(x - 1, y) || !sprite.inside(x + 1, y) || !sprite.inside(x, y - 1) || !sprite.inside(x, y + 1)
      || !unoutlined[y * PILOT_CELL + x - 1] || !unoutlined[y * PILOT_CELL + x + 1]
      || !unoutlined[(y - 1) * PILOT_CELL + x] || !unoutlined[(y + 1) * PILOT_CELL + x];
    if (outer) sprite.px(x, y, look.headOutline);
  }
  sprite.blit(look.beard, dx, dy).blit(look.eyewear, dx, dy);
  if (frame.raiseHands) {
    for (let y = 0; y < 9; y++) for (let x = 0; x < PILOT_CELL; x++) sprite.px(x, y, body.get(x, y));
  }
  if (frame.arm) sprite.blit(look.arm, 0, dy);
  return sprite;
}

export function pilotStandingFigure(code: string): string {
  return renderPlayer(preparePlayer(code, "down"), "down", 0, false).toDataURL(4);
}

/** Lift in art pixels for a numbered player sheet frame, shared with the held item. */
export function pilotStrideLift(frame: number, reducedMotion: boolean): number {
  const step = frame % COLS_WALKER - COLS_IDLE;
  return !reducedMotion && step >= 0 && step % 2 === 1 ? 1 : 0;
}

export function paintPilotPlayer(code: string, reducedMotion = false) {
  const rows: Pix[][] = [];
  const looks = DIRS.map((dir) => preparePlayer(code, dir));
  for (const pose of [0, 5]) DIRS.forEach((dir, d) => {
    const look = looks[d]!;
    const idle = renderPlayer(look, dir, pose, false);
    const blink = renderPlayer(look, dir, pose, true);
    const breath = pose === 0 && !reducedMotion ? renderPlayer(look, dir, pose, false, true) : idle;
    const walk = Array.from({ length: WALK_FRAMES }, (_, step) => {
      const sprite = renderPlayer(look, dir, pose + 1 + step, false);
      const lift = pilotStrideLift(COLS_IDLE + step, reducedMotion);
      if (lift) {
        // Keep the row at the join to bridge the lifted torso into the original legs.
        sprite.d.copyWithin(0, lift * PILOT_CELL, STRIDE_JOIN_ROW * PILOT_CELL);
      }
      return sprite;
    });
    rows.push([idle, blink, breath, ...walk]);
  });
  return { pix: sheet(rows, PILOT_CELL, PILOT_CELL), cols: COLS_WALKER, rows: rows.length, fw: PILOT_CELL, fh: PILOT_CELL };
}

export function hasPilotNpc(id: string): boolean {
  return Object.hasOwn(npcData, id);
}

export function paintPilotNpc(id: string) {
  const data = npcData[id];
  if (!data) return null;
  const rows = DIRS.map((dir) => {
    const frame = raster(data[dir]);
    return Array<Pix>(COLS_NPC).fill(frame);
  });
  return { pix: sheet(rows, PILOT_CELL, PILOT_CELL), cols: COLS_NPC, rows: rows.length, fw: PILOT_CELL, fh: PILOT_CELL };
}
