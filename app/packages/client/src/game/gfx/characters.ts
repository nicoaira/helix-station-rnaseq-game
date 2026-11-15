/**
 * Pixel-art characters (ADR-0011): small chibi humans with 4-direction walk
 * cycles and an arms-up carry pose, plus Polly the robot, the Oracle, the
 * Twin Wardens and the Haste Lab hologram.
 *
 * Frame: 16 × 26 art pixels (32 × 52 world units); the feet stand on art
 * row 22. Heads are hand-drawn character grids (one per hair style and view);
 * bodies are painted per outfit; `Pix.outline` adds the contour.
 * The large dialogue portraits live in `portraits.ts`.
 */
import type { Dir } from "../map";
import { col, groundShadow, INK, mixC, PX, Pix, ramp, sheet, shift, type C, type Ramp } from "./pixel";

export type HairStyle = "short" | "bob" | "long" | "bun" | "ponytail" | "curly" | "buzz" | "hijab" | "spiky" | "bald";
export type TopKind = "labcoat" | "jacket" | "cardigan" | "overalls" | "vest" | "armor" | "uniform";

export interface Look {
  skin: string;
  hair: string;
  style: HairStyle;
  top: string;
  kind: TopKind;
  shirt: string;
  trim: string;
  pants: string;
  shoes: string;
  gloves?: string;
  glasses?: boolean;
  goggles?: boolean;
  beard?: boolean;
  helmet?: string;
  headset?: boolean;
  hold?: "pipette" | "book" | "tablet" | "staff";
  /** Face details of the character editor: eyelashes, or heavier eyebrows. */
  face?: "lashes" | "brows";
  /** A knee-length skirt (in the `pants` colour) instead of trousers. */
  bottom?: "skirt";
}

/** Frame size in art pixels. */
export const AW = 16;
export const AH = 26;
/** Frame size in world units. */
export const FW = AW * PX;
export const FH = AH * PX;
/** World units from the top of a frame to the soles of the feet (art row 22 is the last shoe row). */
export const FEET = 23 * PX;
/** World units from the soles up to the top of the raised hands (a carried item rests there). */
export const CARRY_TOP = (23 - 3) * PX;
/** World units from the soles to just above the head (name tags). */
export const HEAD_TOP = (23 - 1) * PX;

const COAT = "#f4f1ea";

/** Trainee looks (the player + simulated classmates). Varied on purpose. */
export const TRAINEE_LOOKS: Look[] = [
  { skin: "#f3d3bd", hair: "#c46f2c", style: "ponytail", top: COAT, kind: "labcoat", shirt: "#f2c14e", trim: "#f2c14e", pants: "#3d4a66", shoes: "#3a2b2f" },
  { skin: "#8d5a3b", hair: "#2a1d1b", style: "curly", top: COAT, kind: "labcoat", shirt: "#b28dff", trim: "#b28dff", pants: "#2f3a52", shoes: "#3a2b2f" },
  { skin: "#d9a47e", hair: "#7a3b5c", style: "hijab", top: COAT, kind: "labcoat", shirt: "#8ecae6", trim: "#8ecae6", pants: "#394766", shoes: "#3a2b2f" },
  { skin: "#c88d64", hair: "#2a1d1b", style: "spiky", top: COAT, kind: "labcoat", shirt: "#ff8c69", trim: "#ff8c69", pants: "#2e3850", shoes: "#3a2b2f", glasses: true },
  { skin: "#f1c9a5", hair: "#e0c27a", style: "bob", top: COAT, kind: "labcoat", shirt: "#7bd389", trim: "#7bd389", pants: "#3a4560", shoes: "#3a2b2f" },
  { skin: "#5e3b28", hair: "#1f1715", style: "buzz", top: COAT, kind: "labcoat", shirt: "#6ec6ff", trim: "#6ec6ff", pants: "#2c3549", shoes: "#3a2b2f", glasses: true },
];

export const PLAYER_LOOK: Look = {
  skin: "#e8b896", hair: "#4a3226", style: "short", top: COAT, kind: "labcoat", shirt: "#5ab8b0", trim: "#5ab8b0",
  pants: "#33415c", shoes: "#3a2b2f", goggles: true,
};

/** Looks a trainee can pick on the title screen (ids match ui/prefs.ts AVATAR_IDS). */
export function avatarLook(id: string): Look | null {
  if (id === "player") return PLAYER_LOOK;
  if (isCustomAvatar(id)) return customLook(id);
  const m = /^trainee(\d)$/.exec(id);
  return m ? TRAINEE_LOOKS[Number(m[1])] ?? null : null;
}

// ---- the character editor: a look written as a short code ("custom-" + one base-36 digit per choice)

/** What the editor offers, in the order of the code's digits. `values` are what the painter uses; `labels` are shown to the player. */
export const CUSTOM_FIELDS = [
  { id: "skin", label: "Skin tone", swatch: true, values: ["#f8e0cf", "#f1c9a5", "#e8b896", "#d9a47e", "#c88d64", "#a8714f", "#8d5a3b", "#5e3b28"], labels: ["Very light", "Light", "Light medium", "Medium", "Tan", "Brown", "Dark brown", "Deep"] },
  { id: "face", label: "Gender", swatch: false, values: ["neutral", "lashes", "brows"], labels: ["Neutral", "Feminine", "Masculine"] },
  { id: "style", label: "Hair", swatch: false, values: ["short", "bob", "long", "bun", "ponytail", "curly", "buzz", "spiky", "bald", "hijab"], labels: ["Short", "Bob", "Long", "Bun", "Ponytail", "Curly", "Buzz cut", "Spiky", "Bald", "Headscarf"] },
  { id: "hair", label: "Hair or scarf colour", swatch: true, values: ["#1f1715", "#4a3226", "#7a4a2a", "#c46f2c", "#e0c27a", "#b8bcc4", "#eeeeee", "#7a3b5c", "#3f6fd1", "#2f8f7a"], labels: ["Black", "Dark brown", "Brown", "Auburn", "Blonde", "Grey", "White", "Plum", "Blue", "Teal"] },
  { id: "beard", label: "Beard", swatch: false, values: ["no", "yes"], labels: ["No", "Yes"] },
  { id: "eyes", label: "Eyewear", swatch: false, values: ["none", "glasses", "goggles"], labels: ["None", "Glasses", "Lab goggles"] },
  { id: "kind", label: "Outfit", swatch: false, values: ["labcoat", "jacket", "cardigan", "overalls", "vest", "uniform"], labels: ["Lab coat", "Jacket", "Cardigan", "Overalls", "Vest", "Station uniform"] },
  { id: "bottom", label: "Bottom", swatch: false, values: ["trousers", "skirt"], labels: ["Trousers", "Skirt"] },
  { id: "pants", label: "Bottom colour", swatch: true, values: ["#33415c", "#2b3446", "#4b4038", "#5b6b4a", "#7a3b5c", "#8a8f9c", "#b9a27a"], labels: ["Navy", "Charcoal", "Brown", "Olive", "Plum", "Grey", "Sand"] },
  { id: "shoes", label: "Shoes", swatch: true, values: ["#3a2b2f", "#6a4430", "#f4f1e8", "#c0392b", "#2f8f7a"], labels: ["Black", "Brown", "White", "Red", "Teal"] },
] as const;
export type CustomFieldId = (typeof CUSTOM_FIELDS)[number]["id"];
const CUSTOM_RE = new RegExp(`^custom-[0-9a-z]{${CUSTOM_FIELDS.length}}$`);
export const DEFAULT_CUSTOM = "custom-" + "2".padEnd(CUSTOM_FIELDS.length, "0");

export function isCustomAvatar(id: string): boolean {
  return CUSTOM_RE.test(id);
}

/** The choices behind a code, one index per field (an index past the end wraps, so an old code still gives a look). */
export function customChoices(id: string): number[] {
  const digits = isCustomAvatar(id) ? id.slice(7) : DEFAULT_CUSTOM.slice(7);
  return CUSTOM_FIELDS.map((f, k) => parseInt(digits[k]!, 36) % f.values.length);
}

export function customCode(choices: readonly number[]): string {
  return "custom-" + CUSTOM_FIELDS.map((f, k) => (((choices[k] ?? 0) % f.values.length) + f.values.length) % f.values.length).map((n) => n.toString(36)).join("");
}

/** The look a code describes. Coat, trim and shirt colours are the defaults here: in the game they take the team colour. */
export function customLook(id: string): Look {
  const c = customChoices(id);
  const v = (field: CustomFieldId): string => {
    const k = CUSTOM_FIELDS.findIndex((f) => f.id === field);
    return CUSTOM_FIELDS[k]!.values[c[k]!]!;
  };
  const face = v("face");
  const eyes = v("eyes");
  return {
    skin: v("skin"),
    hair: v("hair"),
    style: v("style") as HairStyle,
    top: COAT,
    kind: v("kind") as TopKind,
    shirt: "#5ab8b0",
    trim: "#5ab8b0",
    pants: v("pants"),
    shoes: v("shoes"),
    ...(face === "lashes" || face === "brows" ? { face } : {}),
    ...(v("beard") === "yes" ? { beard: true } : {}),
    ...(eyes === "glasses" ? { glasses: true } : eyes === "goggles" ? { goggles: true } : {}),
    ...(v("bottom") === "skirt" ? { bottom: "skirt" as const } : {}),
  };
}

const hexOfC = (x: C) => "#" + [x & 255, (x >>> 8) & 255, (x >>> 16) & 255].map((n) => n.toString(16).padStart(2, "0")).join("");

/** The same person in their team's lab coat: the coat takes the team colour, softened so the face stays readable. */
export function teamLook(look: Look, color: string): Look {
  const c = col(color);
  return { ...look, top: hexOfC(mixC(c, col("#ffffff"), 0.45)), trim: hexOfC(shift(c, -0.12)), shirt: hexOfC(shift(c, -0.2)) };
}

export const DIRECTOR_LOOK: Look = {
  skin: "#d9a07c", hair: "#5a3b2a", style: "short", top: "#2f4a78", kind: "jacket", shirt: "#f4f1e8", trim: "#f2c14e",
  pants: "#26324d", shoes: "#3a2b2f", glasses: true, headset: true,
};

/** Named characters (docs/lore/world-bible.md §5). */
export const NPC_LOOKS: Record<string, Look> = {
  vega: { skin: "#c58c63", hair: "#dfe3ea", style: "bun", top: "#34466e", kind: "jacket", shirt: "#f4f1e8", trim: "#f2c14e", pants: "#2b3656", shoes: "#3a2b2f", glasses: true },
  liga: { skin: "#f0c8a8", hair: "#2f2b36", style: "bob", top: COAT, kind: "labcoat", shirt: "#7bd389", trim: "#7bd389", pants: "#3a4358", shoes: "#3a2b2f", gloves: "#9b87d6", goggles: true, hold: "pipette" },
  archivist: { skin: "#e6b892", hair: "#eeeeee", style: "bald", top: "#c9b8a6", kind: "cardigan", shirt: "#6d5a48", trim: "#8a7560", pants: "#4b4038", shoes: "#3a2b2f", glasses: true, beard: true, hold: "book" },
  phred: { skin: "#7a4b33", hair: "#1f1715", style: "buzz", top: "#2f5d8c", kind: "uniform", shirt: "#dfe9f5", trim: "#6ec6ff", pants: "#253247", shoes: "#3a2b2f", glasses: true, hold: "tablet" },
  salma: { skin: "#d7a07a", hair: "#4a2c1e", style: "ponytail", top: "#ff9fb2", kind: "overalls", shirt: "#f6f8fb", trim: "#ff9fb2", pants: "#ff9fb2", shoes: "#3c4a5c" },
  cutter: { skin: "#b97a56", hair: "#3a2a22", style: "short", top: "#e07a5f", kind: "vest", shirt: "#3e4a5e", trim: "#f2f2a0", pants: "#2b3446", shoes: "#3a2b2f", beard: true, helmet: "#f2c14e" },
  nav: { skin: "#efc7a2", hair: "#b5543c", style: "long", top: "#8ecae6", kind: "uniform", shirt: "#f4f7fb", trim: "#f2c14e", pants: "#2c3a55", shoes: "#3a2b2f", headset: true },
  warden: { skin: "#a8714f", hair: "#2a1d1b", style: "short", top: "#ffd166", kind: "armor", shirt: "#7a5a1c", trim: "#c08a1e", pants: "#5b4a2a", shoes: "#3a2b2f", helmet: "#e9b949", hold: "staff" },
  haste: { skin: "#e9c4a4", hair: "#3d2f28", style: "bob", top: COAT, kind: "labcoat", shirt: "#5ad1c8", trim: "#5ad1c8", pants: "#33415c", shoes: "#3a2b2f" },
};

// ---------------------------------------------------------------- head grids
// 12 columns = frame x 2..13; row r = frame y (HEAD_Y0 + r).
// Skin: s base, S shadow. Hair: h base, H shadow, j highlight (drawn over
// the face); k / K = hair behind the body (long hair, ponytail).

const HEAD_Y0 = 1;
type View = "down" | "left" | "up";

const FACE: Record<View, string[]> = {
  down: [
    "............",
    "............",
    "............",
    "....ssss....",
    "..ssssssss..",
    ".ssssssssss.",
    ".ssssssssss.",
    ".ssssssssss.",
    ".ssssssssss.",
    ".ssssssssss.",
    "..ssssssss..",
    "...SssssS...",
  ],
  left: [
    "............",
    "............",
    "............",
    "...sssss....",
    "..sssssss...",
    ".sssssssss..",
    ".sssssssss..",
    ".sssssssss..",
    ".sssssssss..",
    ".sssssssss..",
    "..ssssssss..",
    "...SsssSS...",
  ],
  up: [
    "............",
    "............",
    "............",
    "....ssss....",
    "..ssssssss..",
    ".ssssssssss.",
    ".ssssssssss.",
    ".ssssssssss.",
    ".ssssssssss.",
    ".ssssssssss.",
    "..SsssssSS..",
    "...SSSSSS...",
  ],
};

const HAIR: Record<HairStyle, Record<View, string[]>> = {
  short: {
    down: [
      "............",
      "............",
      "...hhhhhh...",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhHhhHhhHh.",
      ".hh......hh.",
      ".h........h.",
      ".H........H.",
    ],
    left: [
      "............",
      "............",
      "...hhhhh....",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hHh..hhhhh.",
      "......hhhhH.",
      "........hhH.",
      "........HH..",
    ],
    up: [
      "............",
      "............",
      "...hhhhhh...",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hHhhhhhhHh.",
      "..HHhhhhHH..",
      "....HHHH....",
    ],
  },
  bob: {
    down: [
      "............",
      "............",
      "...hhhhhh...",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhh......hhh",
      "hh........hh",
      "hh........hh",
      "hH........Hh",
      "HH........HH",
    ],
    left: [
      "............",
      "............",
      "...hhhhh....",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhh..hhhhhh",
      "......hhhhhh",
      "......hhhhhh",
      ".......hhhhh",
      ".......hhHHh",
      ".......HHHH.",
    ],
    up: [
      "............",
      "............",
      "...hhhhhh...",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hHhhhhhhhhHh",
      "HHHHHHHHHHHH",
    ],
  },
  long: {
    down: [
      "............",
      "............",
      "...hhhhhh...",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhhhHhhhhhh",
      "hhh......hhh",
      "hh........hh",
      "hh........hh",
      "hh........hh",
      "kh........hk",
      "kk........kk",
      "kk........kk",
      "Kk........kK",
      ".K........K.",
    ],
    left: [
      "............",
      "............",
      "...hhhhh....",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhh..hhhhhh",
      "......hhhhhh",
      "......hhhhhh",
      ".......hhhhh",
      ".......hhhhh",
      "........kkkk",
      "........kkkk",
      "........kkkK",
      "........KKK.",
    ],
    up: [
      "............",
      "............",
      "...hhhhhh...",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhjhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhjhhhhhhhhh",
      "hhhhhhhhhhhh",
      ".hHhhhhhhHh.",
      "..HHHHHHHH..",
    ],
  },
  bun: {
    down: [
      "............",
      "....hjhh....",
      "....hhhH....",
      "..hhhHHhhh..",
      ".hjjhhhhhhh.",
      ".hjhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hh......hh.",
      ".h........h.",
    ],
    left: [
      "............",
      ".........hh.",
      "...hhhh.hjhh",
      "..hjjhhhhhHh",
      ".hjhhhhhhhH.",
      ".hhhhhhhhhh.",
      ".hhh..hhhhh.",
      "......hhhhH.",
      "........hhH.",
      "........HH..",
    ],
    up: [
      "............",
      "....hjhh....",
      "....hhhH....",
      "..hhhHHhhh..",
      ".hhjhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hHhhhhhhHh.",
      "..HHhhhhHH..",
    ],
  },
  ponytail: {
    down: [
      "............",
      "............",
      "...hhhhhh...",
      "..hjjhhhhh..",
      ".hjhhhhhhhh.",
      ".hhhhhhhhhhk",
      ".hhHhhHhhHhk",
      ".hh......hhk",
      ".h........hk",
      ".H.........K",
      "...........K",
    ],
    left: [
      "............",
      "............",
      "...hhhhh....",
      "..hjjhhhhh..",
      ".hjhhhhhhhhh",
      ".hhhhhhhhhhk",
      ".hHh..hhhhkk",
      "......hhhhkk",
      "........hhKk",
      "..........kk",
      "..........kK",
      "..........K.",
    ],
    up: [
      "............",
      "............",
      "...hhhhhh...",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhjjhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hHhhhhhhHh.",
      "..HHhhhhHH..",
      ".....hh.....",
      ".....hH.....",
      ".....HH.....",
      "......H.....",
    ],
  },
  curly: {
    down: [
      "............",
      "....hhhh....",
      "..hhjhhjhh..",
      ".hjhhhhhhjh.",
      "hhhhjhhhhhhh",
      "hjhhhhhhhhjh",
      "hhhhHhhHhhhh",
      "hhH......Hhh",
      "hh........hh",
      "Hh........hH",
      ".H........H.",
    ],
    left: [
      "............",
      "....hhhh....",
      "..hhjhhjhh..",
      ".hjhhhhhhjh.",
      "hhhhjhhhhhhh",
      "hjhhhhhhhhjh",
      "hhH...hhhhhh",
      "......hhhhhh",
      ".......hhhjh",
      ".......hhhhH",
      "........HHH.",
    ],
    up: [
      "............",
      "....hhhh....",
      "..hhjhhjhh..",
      ".hjhhhhhhjh.",
      "hhhhjhhhhhhh",
      "hjhhhhhhhhjh",
      "hhhhhhjhhhhh",
      "hhjhhhhhhjhh",
      "hhhhhhhhhhhh",
      "Hhhhjhhhhhhh",
      ".HHhhhhhhHH.",
      "...HHHHHH...",
    ],
  },
  buzz: {
    down: [
      "............",
      "............",
      "............",
      "....HHHH....",
      "..HhHHhHHH..",
      ".HHHHHHHHHH.",
      ".H........H.",
    ],
    left: [
      "............",
      "............",
      "............",
      "....HHHH....",
      "..HhHHHHHH..",
      ".HH...HHHHH.",
      "......HHHH..",
      "........HH..",
    ],
    up: [
      "............",
      "............",
      "............",
      "....HHHH....",
      "..HhHHhHHH..",
      ".HHHHHHHHHH.",
      ".HHHHHHHHHH.",
      ".HHHHHHHHHH.",
      ".HHHHHHHHHH.",
      "..HHHHHHHH..",
    ],
  },
  spiky: {
    down: [
      "..h...h...h.",
      "..hh.hhh.hh.",
      ".hhjhhhjhhh.",
      ".hjhhhhhhhhh",
      "hhhhhhhhhhhh",
      ".hhhhhhhhhh.",
      ".hHhHhhHhHh.",
      ".h........h.",
    ],
    left: [
      ".....h...h..",
      "....hh.hhh..",
      "...hjhhhhhhh",
      "..hjhhhhhhhh",
      ".hhhhhhhhhh.",
      "hhhhhhhhhhh.",
      ".hh...hhhhH.",
      "......hhhHH.",
      "........HH..",
    ],
    up: [
      "..h...h...h.",
      "..hh.hhh.hh.",
      ".hhjhhhjhhh.",
      ".hjhhhhhhhhh",
      "hhhhhhhhhhhh",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hhhhhhhhhh.",
      ".hHhhhhhhHh.",
      "..HHHHHHHH..",
    ],
  },
  bald: {
    down: [
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      ".h........h.",
      ".H........H.",
    ],
    left: [
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "........hhH.",
      "........HH..",
    ],
    up: [
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      "............",
      ".h........h.",
      ".hhhhhhhhhh.",
      "..HhhhhhhH..",
    ],
  },
  hijab: {
    down: [
      "............",
      "....hhhh....",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      ".hjhhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhh......hhh",
      "hh........hh",
      "hh........hh",
      "hh........hh",
      "hhh......hhh",
      "Hhhh....hhhH",
      ".HhhhhhhhhH.",
      "..HhhhhhhH..",
    ],
    left: [
      "............",
      "....hhhh....",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      ".hjhhhhhhhhh",
      ".hhhhhhhhhhh",
      ".hh...hhhhhh",
      ".h....hhhhhh",
      "......hhhhhh",
      "......hhhhhh",
      "......hhhhhh",
      "..h..hhhhhhH",
      "..HhhhhhhhH.",
      "...HhhhhhH..",
    ],
    up: [
      "............",
      "....hhhh....",
      "..hhjjhhhh..",
      ".hhjhhhhhhh.",
      ".hjhhhhhhhh.",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      "hhhhhhhhhhhh",
      ".hhhhhhhhhh.",
      "..HHhhhhHH..",
      "....HHHH....",
    ],
  },
};

// ---------------------------------------------------------------- humans

interface Pal {
  skin: Ramp;
  hair: Ramp;
  top: Ramp;
  shirt: Ramp;
  trim: Ramp;
  pants: Ramp;
  shoes: Ramp;
  eye: C;
  blush: C;
}

function palette(look: Look): Pal {
  const skin = ramp(look.skin);
  return {
    skin,
    hair: ramp(look.hair),
    top: ramp(look.top),
    shirt: ramp(look.shirt),
    trim: ramp(look.trim),
    pants: ramp(look.pants),
    shoes: ramp(look.shoes),
    eye: col("#2b1e2c"),
    blush: mixC(skin.b, col("#ff7a86"), 0.2),
  };
}

/** Walk frame → which leg is lifted, body bob, arm swing. Frame null = standing. */
function gait(f: number | null): { lift: [number, number]; bob: number; swing: number } {
  if (f === null) return { lift: [0, 0], bob: 0, swing: 0 };
  return [
    { lift: [1, 0] as [number, number], bob: 0, swing: 1 },
    { lift: [0, 0] as [number, number], bob: -1, swing: 0 },
    { lift: [0, 1] as [number, number], bob: 0, swing: -1 },
    { lift: [0, 0] as [number, number], bob: -1, swing: 0 },
  ][f % 4]!;
}

function headLayer(p: Pix, rows: string[], pal: Record<string, C | undefined>, oy: number): void {
  p.stamp(rows, pal, 2, HEAD_Y0 + oy);
}

/** The part of a hair grid behind the body (k/K) or over the face (h/H/j). */
function hairPal(r: Ramp, layer: "back" | "front"): Record<string, C | undefined> {
  return layer === "back" ? { k: r.b, K: r.s } : { h: r.b, H: r.s, j: r.l };
}

const longTop = (k: TopKind) => k === "labcoat" || k === "cardigan";

/** Legs and shoes. Side views step forwards and backwards instead of lifting a foot. */
function legs(p: Pix, look: Look, P: Pal, view: View, f: number | null, oy: number): void {
  const g = gait(f);
  const pant = look.bottom === "skirt" ? P.skin : P.pants;
  if (view === "left") {
    const stride = f !== null && f % 2 === 0;
    if (stride) {
      const swap = f === 2;
      const far = { x: 9, c: swap ? pant.b : pant.s, shoe: swap ? P.shoes.b : P.shoes.s, toe: 8 };
      const near = { x: 5, c: swap ? pant.s : pant.b, shoe: swap ? P.shoes.s : P.shoes.b, toe: 4 };
      for (const L of [far, near]) {
        p.rect(L.x, 19 + oy, 2, 3 - oy, L.c);
        p.rect(L.toe, 22, 3, 1, L.shoe);
      }
      p.px(4, 22, P.shoes.l);
    } else {
      p.rect(6, 19 + oy, 4, 3 - oy, pant.b);
      p.vl(9, 19 + oy, 21, pant.s);
      p.rect(5, 22, 5, 1, P.shoes.b);
      p.px(5, 22, P.shoes.l);
    }
    return;
  }
  for (const [i, x] of [5, 9].entries()) {
    const lift = g.lift[i]!;
    p.rect(x, 19 + oy, 2, 3 - oy - lift, pant.b);
    p.px(i === 0 ? x : x + 1, 21 - lift, pant.s);
    p.rect(x, 22 - lift, 2, 1, P.shoes.b);
    if (view === "down") p.px(x + (i === 0 ? 0 : 1), 22 - lift, P.shoes.l);
  }
  if (look.bottom !== "skirt") p.rect(7, 19 + oy, 2, 1, P.pants.s);
}

/** Torso, sleeves and (unless the arms are raised) the hanging arms. */
function torso(p: Pix, look: Look, P: Pal, view: View, f: number | null, oy: number, carry: boolean): void {
  const g = gait(f);
  const T = P.top;
  const I = P.shirt;
  const R = P.trim;
  const y = 13 + oy;
  const k = look.kind;
  const sleeve = k === "vest" || k === "overalls" ? I : T;
  const long = longTop(k);
  const hem = long ? 20 : 18;

  // a skirt sits under the coat
  if (look.bottom === "skirt") {
    p.rect(5, 18 + oy, 6, 1, P.pants.b);
    p.rect(4, 19 + oy, 8, 2, P.pants.b);
    p.hl(4, 11, 20 + oy, P.pants.s);
  }

  if (view === "left") {
    p.rect(5, y, 6, 6, T.b);
    p.vl(10, y, y + 5, T.s);
    if (long) {
      p.rect(5, y + 6, 6, hem - (y + 6) + 1, T.b);
      p.vl(10, y + 6, hem, T.s);
    }
    if (k === "labcoat" || k === "jacket" || k === "cardigan") {
      p.vl(5, y, y + 2, I.b);
      p.px(5, y, R.b);
    }
    if (k === "overalls") {
      p.rect(5, y, 6, 2, I.b);
      p.rect(5, y + 2, 5, 4, T.b);
      p.px(6, y + 1, T.b);
    }
    if (k === "vest") p.hl(5, 10, y + 3, R.b);
    if (k === "uniform") {
      p.hl(5, 10, y + 5, T.s);
      p.hl(5, 6, y, R.b);
    }
    if (k === "armor") {
      p.hl(5, 10, y, R.b);
      p.hl(5, 10, y + 5, R.s);
    }
    // shading: a lit front edge, the back in shadow, a darker hem
    p.vl(5, y + 3, long ? hem : y + 5, T.l);
    p.hl(5, 10, long ? hem : y + 5, T.s);
    if (!carry) {
      // the near arm: a sleeve with its own contour, swinging with the stride, the hand below
      const sx = 7 - g.swing;
      const hand = look.gloves ? col(look.gloves) : P.skin.b;
      p.px(sx - 1, y + 3, sleeve.s);
      p.vl(sx, y + 1, y + 3, sleeve.l);
      p.vl(sx + 1, y + 1, y + 3, sleeve.b);
      p.vl(sx + 2, y + 1, y + 3, sleeve.d);
      p.px(sx, y, sleeve.b);
      p.px(sx + 1, y, sleeve.s);
      p.rect(sx, y + 4, 2, 1, hand);
      p.px(sx + 1, y + 4, shift(hand, -0.1));
    }
    return;
  }

  // down / up: a 6-wide torso, sleeves at x 4 and 11; light from the top left
  p.rect(5, y, 6, 6, T.b);
  p.hl(5, 6, y, T.l);
  p.vl(10, y + 1, y + 5, T.s);
  p.px(10, y, T.b);
  if (long) {
    p.rect(5, y + 6, 2, hem - (y + 6) + 1, T.b);
    p.rect(9, y + 6, 2, hem - (y + 6) + 1, T.b);
    p.hl(5, 6, hem, T.s);
    p.hl(9, 10, hem, T.s);
    p.vl(10, y + 6, hem, T.s);
  }
  if (!carry) {
    // arm creases under the shoulders keep the arms apart from the body
    p.vl(5, y + 1, y + 3, T.s);
    p.vl(10, y + 1, y + 3, T.d);
    for (const [i, x] of [4, 11].entries()) {
      const up = g.swing === 0 ? 0 : (i === 0) === g.swing > 0 ? -1 : 0;
      const hand = look.gloves ? col(look.gloves) : P.skin.b;
      if (i === 0) {
        p.vl(x, y + 1, y + 2 + up, sleeve.l);
        p.px(x, y + 3 + up, sleeve.b);
      } else {
        p.vl(x, y + 1, y + 2 + up, sleeve.s);
        p.px(x, y + 3 + up, sleeve.d);
      }
      p.px(x, y + 4 + up, i === 0 ? hand : shift(hand, -0.1));
    }
  } else {
    p.px(4, y + 1, sleeve.s);
    p.px(11, y + 1, sleeve.s);
  }
  if (view === "up") {
    p.hl(6, 9, y, R.s);
    if (long) {
      p.vl(7, y + 4, hem, T.s);
      p.vl(8, y + 4, hem, T.s);
    }
    if (k === "overalls") {
      p.rect(5, y, 6, 2, I.b);
      p.vl(6, y, y + 1, T.b);
      p.vl(9, y, y + 1, T.b);
    }
    if (k === "vest") p.hl(5, 10, y + 3, R.b);
    if (k === "armor") p.hl(5, 10, y, R.b);
    return;
  }
  // front details per outfit
  switch (k) {
    case "labcoat":
      p.rect(7, y, 2, 3, I.b);
      p.px(7, y + 2, I.s);
      p.px(6, y, R.b);
      p.px(9, y, R.b);
      p.vl(7, y + 3, y + 5, T.s);
      p.px(9, y + 3, T.l);
      p.rect(7, y + 6, 2, hem - (y + 6) + 1, P.pants.s);
      break;
    case "jacket":
      p.rect(7, y, 2, 4, I.b);
      p.px(6, y, R.b);
      p.px(9, y, R.b);
      p.px(6, y + 1, R.s);
      p.px(9, y + 1, R.s);
      p.vl(7, y + 4, y + 5, T.s);
      break;
    case "cardigan":
      p.rect(7, y, 2, 3, I.b);
      p.vl(7, y + 3, y + 5, T.s);
      p.px(8, y + 3, R.b);
      p.px(8, y + 5, R.b);
      p.rect(7, y + 6, 2, hem - (y + 6) + 1, P.pants.s);
      break;
    case "overalls":
      p.rect(5, y, 6, 2, I.b);
      p.rect(6, y + 2, 4, 4, T.b);
      p.vl(6, y, y + 1, T.s);
      p.vl(9, y, y + 1, T.s);
      p.px(6, y + 2, R.l);
      p.px(9, y + 2, R.l);
      break;
    case "vest":
      p.rect(7, y, 2, 6, I.b);
      p.hl(5, 6, y + 3, R.b);
      p.hl(9, 10, y + 3, R.b);
      break;
    case "uniform":
      p.hl(6, 9, y, R.b);
      p.px(7, y + 2, R.l);
      p.px(7, y + 4, R.l);
      p.hl(5, 10, y + 5, T.s);
      break;
    case "armor":
      p.hl(5, 10, y, R.b);
      p.rect(6, y + 2, 4, 2, T.l);
      p.hl(5, 10, y + 5, R.s);
      break;
  }
}

function face(p: Pix, look: Look, P: Pal, view: View, oy: number, blink: boolean): void {
  if (view === "up") return;
  const y = 9 + oy;
  const eyes = view === "down" ? [5, 10] : [4];
  for (const x of eyes) {
    if (blink) p.px(x, y + 1, P.skin.d);
    else {
      p.vl(x, y, y + 1, P.eye);
      if (look.face === "lashes") p.px(view === "left" || x === 5 ? x - 1 : x + 1, y, P.eye);
    }
    if (look.face === "brows") p.px(x, y - 1, shift(look.hair, -0.25));
  }
  if (view === "down") {
    p.px(4, y + 2, P.blush);
    p.px(11, y + 2, P.blush);
    p.hl(7, 8, y + 2, mixC(P.skin.b, P.skin.d, 0.5));
  } else p.px(5, y + 2, P.blush);
  if (look.beard) {
    const H = P.hair;
    if (view === "down") {
      p.hl(4, 11, y + 2, H.s);
      p.hl(5, 10, y + 3, H.b);
      p.hl(6, 9, y + 4, H.s);
      p.hl(7, 8, y + 2, P.skin.b);
    } else {
      p.hl(3, 8, y + 2, H.s);
      p.hl(4, 8, y + 3, H.b);
      p.hl(5, 7, y + 4, H.s);
      p.px(3, y + 2, P.skin.b);
    }
  }
}

/** Ears peek out of short hair styles. */
function ears(p: Pix, look: Look, P: Pal, view: View, oy: number): void {
  if (!["short", "buzz", "spiky", "bald"].includes(look.style) || look.helmet) return;
  const y = 9 + oy;
  const inner = mixC(P.skin.b, P.skin.s, 0.6);
  if (view === "left") {
    p.px(9, y, inner);
    p.px(9, y + 1, inner);
    return;
  }
  p.px(2, y, P.skin.b);
  p.px(2, y + 1, inner);
  p.px(13, y, inner);
  p.px(13, y + 1, inner);
}

function accessories(p: Pix, look: Look, view: View, oy: number): void {
  const y = 9 + oy;
  const rim = col("#3a2e3a");
  const lens = col("#d8f2ff");
  if (look.glasses) {
    if (view === "down") {
      p.hl(4, 11, y - 1, rim);
      p.px(4, y, lens);
      p.px(6, y, lens);
      p.px(9, y, lens);
      p.px(11, y, lens);
    } else if (view === "left") {
      p.hl(3, 9, y - 1, rim);
      p.px(3, y, lens);
      p.px(5, y, lens);
    }
  }
  if (look.goggles) {
    const band = col("#3d4e5c");
    const g1 = col("#9fe3ff");
    const g2 = col("#5fb6dc");
    if (view === "down") {
      p.hl(3, 12, y - 3, band);
      p.rect(4, y - 4, 3, 2, g1);
      p.rect(9, y - 4, 3, 2, g1);
      p.px(6, y - 3, g2);
      p.px(11, y - 3, g2);
    } else if (view === "left") {
      p.hl(4, 12, y - 3, band);
      p.rect(3, y - 4, 3, 2, g1);
      p.px(5, y - 3, g2);
    } else p.hl(3, 12, y - 3, band);
  }
  if (look.helmet) {
    const Hm = ramp(look.helmet);
    const t = HEAD_Y0 + oy;
    if (look.kind === "armor") {
      // a guard's helm: rounded crown, cheek guards and a red crest
      const crest = ramp("#c8423a");
      if (view === "left") {
        p.rect(4, t + 2, 8, 4, Hm.b);
        p.hl(5, 10, t + 2, Hm.l);
        p.vl(11, t + 3, t + 7, Hm.s);
        p.px(10, t + 7, Hm.s);
        p.hl(3, 11, t + 6, Hm.d);
        p.hl(6, 10, t + 1, crest.b);
        p.hl(6, 8, t + 1, crest.l);
        p.px(11, t + 2, crest.s);
      } else {
        p.rect(4, t + 2, 8, 4, Hm.b);
        p.hl(5, 10, t + 2, Hm.l);
        p.vl(view === "up" ? 7 : 6, t + 2, t + 5, Hm.h);
        p.hl(3, 12, t + 6, Hm.d);
        p.vl(3, t + 6, t + 9, Hm.s);
        p.vl(12, t + 6, t + 9, Hm.s);
        p.rect(7, t + 1, 2, 2, crest.b);
        p.px(7, t + 1, crest.l);
      }
      return;
    }
    if (view === "left") {
      p.rect(4, t + 2, 8, 1, Hm.b);
      p.rect(3, t + 3, 10, 3, Hm.b);
      p.hl(1, 12, t + 6, Hm.s);
      p.px(5, t + 3, Hm.h);
      p.px(6, t + 3, Hm.l);
    } else {
      p.rect(5, t + 2, 6, 1, Hm.b);
      p.rect(3, t + 3, 10, 3, Hm.b);
      p.hl(2, 13, t + 6, Hm.s);
      p.vl(7, t + 2, t + 5, Hm.l);
      p.px(5, t + 3, Hm.h);
    }
  }
  if (look.headset) {
    const band = col("#3a3a46");
    const t = HEAD_Y0 + oy;
    if (view === "down") {
      p.hl(4, 11, t + 3, band);
      p.rect(2, y - 1, 2, 3, band);
      p.px(3, y + 2, band);
      p.px(4, y + 3, col("#f2c14e"));
    } else if (view === "left") {
      p.vl(9, t + 3, y, band);
      p.rect(8, y - 1, 2, 3, band);
      p.hl(5, 7, y + 2, band);
      p.px(4, y + 2, col("#f2c14e"));
    } else {
      p.hl(4, 11, t + 3, band);
      p.rect(2, y - 1, 2, 3, band);
      p.rect(12, y - 1, 2, 3, band);
    }
  }
}

/** Arms raised above the head, both hands holding whatever is carried. */
function raisedArms(p: Pix, look: Look, P: Pal, view: View, oy: number): void {
  const k = look.kind;
  const S = k === "vest" || k === "overalls" ? P.shirt : P.top;
  const hand = look.gloves ? col(look.gloves) : P.skin.b;
  const edge = S.o;
  if (view === "left") {
    // the near arm rises in front of the face, hands above the forehead
    p.rect(4, 9 + oy, 2, 4, S.b);
    p.rect(3, 4 + oy, 2, 5, S.b);
    p.vl(4, 4 + oy, 8 + oy, S.s);
    p.vl(5, 4 + oy, 8 + oy, edge);
    p.vl(6, 9 + oy, 12 + oy, edge);
    p.rect(3, 2 + oy, 2, 2, hand);
    return;
  }
  for (const side of [-1, 1] as const) {
    const ax = side < 0 ? 3 : 12; // upper arm column
    const fx = side < 0 ? 4 : 11; // forearm column, leaning in
    const hx = side < 0 ? 4 : 10; // hand (2 px)
    p.vl(ax, 7 + oy, 12 + oy, side < 0 ? S.b : S.s);
    p.vl(fx, 4 + oy, 6 + oy, side < 0 ? S.b : S.s);
    p.vl(fx + side * -1, 5 + oy, 7 + oy, edge);
    p.rect(hx, 2 + oy, 2, 2, hand);
  }
}

/**
 * Small held items for NPCs who stand still (Liga's pipette, the Archivist's
 * book, Phred's tablet, the Wardens' staffs). `busy` is their idle action
 * frame: the plunger goes down and a drop falls, the tablet screen changes, a
 * page turns, the staff's tip glints.
 */
function heldItem(p: Pix, look: Look, view: View, oy: number, busy = false): void {
  if (!look.hold || view === "up") return;
  const y = 16 + oy;
  const x = view === "down" ? 11 : 6;
  switch (look.hold) {
    case "pipette": {
      const px = x + 1;
      const top = busy ? y - 4 : y - 5;
      p.vl(px, y - 4, y, col("#eef1f6"));
      p.px(px, y - 2, col("#c9cfdb"));
      p.px(px, top, col("#9b87d6"));
      p.px(px, top - 1, busy ? col("#9b87d6") : 0);
      p.px(px, y + 1, col("#f2c14e"));
      if (busy) p.px(px, y + 3, col("#7fd0ff"));
      break;
    }
    case "book":
      p.rect(x, y - 1, 3, 3, col("#8a3b3b"));
      p.vl(x + 1, y - 1, y + 1, col("#f4e9d0"));
      p.px(x + 2, y - 1, col("#b04a4a"));
      if (busy) {
        p.px(x + 2, y - 2, col("#fbf6e8"));
        p.px(x + 3, y - 2, col("#e6dcc4"));
      }
      break;
    case "tablet": {
      const ty = busy ? y - 3 : y - 2;
      p.rect(x, ty, 3, 4, col("#3a3a46"));
      p.rect(x + 1, ty + 1, 1, 2, busy ? col("#7bd389") : col("#6ec6ff"));
      if (busy) p.px(x + 1, ty + 1, col("#d9ffe4"));
      break;
    }
    case "staff": {
      // held upright beside the body (in front of it in side view, never across the face)
      const sx = view === "down" ? x + 1 : 2;
      p.vl(sx, 5 + oy, 22, col("#8a5a2b"));
      p.vl(sx, 6 + oy, 21, col("#a8743c"));
      p.rect(sx - 1, 3 + oy, 3, 2, col("#f2c14e"));
      p.px(sx, 3 + oy, col("#fff3b0"));
      p.px(sx, 2 + oy, busy ? col("#ffffff") : col("#f2c14e"));
      if (busy) p.px(sx + 1, 2 + oy, col("#fff3b0"));
      break;
    }
  }
}

/**
 * One frame of a human: `f` = walk frame 0–3 (null = standing), `carry` =
 * arms raised holding something overhead, `blink` = eyes closed, `breath` =
 * the idle "breathing" frame (the head dips one pixel; arms and hands stay).
 */
export function human(look: Look, dir: Dir, f: number | null, carry = false, blink = false, breath = false, busy = false): Pix {
  const p = new Pix(AW, AH);
  const view: View = dir === "right" ? "left" : dir;
  const P = palette(look);
  const body = gait(f).bob;
  const oy = body + (breath ? 1 : 0);
  const hair = HAIR[look.style][view];
  const skinPal = { s: P.skin.b, S: P.skin.s };

  if (view === "up") {
    legs(p, look, P, view, f, body);
    torso(p, look, P, view, f, body, carry);
    headLayer(p, FACE.up, skinPal, oy);
    headLayer(p, hair, hairPal(P.hair, "back"), oy);
    headLayer(p, hair, hairPal(P.hair, "front"), oy);
    ears(p, look, P, view, oy);
    accessories(p, look, view, oy);
    if (carry) raisedArms(p, look, P, view, body);
  } else {
    headLayer(p, hair, hairPal(P.hair, "back"), oy);
    legs(p, look, P, view, f, body);
    torso(p, look, P, view, f, body, carry);
    headLayer(p, FACE[view], skinPal, oy);
    face(p, look, P, view, oy, blink);
    headLayer(p, hair, hairPal(P.hair, "front"), oy);
    ears(p, look, P, view, oy);
    accessories(p, look, view, oy);
    if (carry) raisedArms(p, look, P, view, body);
    else if (f === null) heldItem(p, look, view, body, busy);
  }
  p.outline();
  const out = new Pix(AW, AH);
  groundShadow(out, 8, 23, 5, 1.6, 80);
  out.blit(p, 0, 0, dir === "right");
  return out;
}

// ---------------------------------------------------------------- specials

function withShadow(p: Pix, cx: number, cy: number, rx: number, ry: number): Pix {
  const out = new Pix(p.w, p.h);
  groundShadow(out, cx, cy, rx, ry, 80);
  out.blit(p, 0, 0);
  return out;
}

/** Polly the thermocycler robot. frame 0/1: idle bob; 2: blink; 3: antenna light. */
export function polly(frame: number): Pix {
  const p = new Pix(AW, AH);
  const y = frame === 1 ? -1 : 0;
  const body = ramp("#f3ece2");
  const acc = ramp("#ff8c69");
  const dark = col("#3a3446");
  p.rect(4, 20, 8, 2, col("#55505e"));
  p.px(6, 21, col("#8a8496"));
  p.px(9, 21, col("#8a8496"));
  p.rect(3, 9 + y, 10, 11, body.b);
  p.vl(12, 10 + y, 19 + y, body.s);
  p.hl(3, 12, 17 + y, acc.b);
  p.hl(3, 12, 18 + y, acc.s);
  p.hl(3, 12, 19 + y, body.s);
  p.rect(4, 11 + y, 8, 5, col("#2e3446"));
  const led = col("#7bf0c8");
  if (frame === 2) {
    p.hl(5, 6, 13 + y, led);
    p.hl(9, 10, 13 + y, led);
  } else {
    p.rect(5, 12 + y, 2, 2, led);
    p.rect(9, 12 + y, 2, 2, led);
    p.px(5, 12 + y, col("#e8fff6"));
    p.px(9, 12 + y, col("#e8fff6"));
  }
  p.hl(7, 8, 15 + y, col("#ffb39a"));
  p.rect(4, 6 + y, 8, 3, acc.b);
  p.hl(4, 11, 6 + y, acc.l);
  p.hl(5, 10, 8 + y, acc.s);
  p.vl(8, 3 + y, 5 + y, dark);
  p.px(8, 2 + y, frame === 3 ? col("#fff27a") : col("#ffb347"));
  p.rect(1, 13 + y, 2, 2, body.s);
  p.rect(13, 13 + y, 2, 2, body.s);
  p.hl(1, 14, 15 + y, col("#d9dde6"));
  for (let i = 0; i < 4; i++) p.px(3 + i * 3, 16 + y, col("#f6a6c0"));
  p.outline();
  return withShadow(p, 8, 22, 6, 1.5);
}

/** The Oracle of Dispersion: a hooded, floating figure holding a glowing orb. */
export function oracle(frame: number): Pix {
  const p = new Pix(AW, AH);
  const y = [0, -1, -1, 0][frame % 4]!;
  const robe = ramp("#7a5ad0");
  const hood = ramp("#9474e0");
  for (let r = 0; r < 12; r++) {
    const half = 3 + Math.floor(r / 3);
    p.hl(8 - half, 7 + half, 9 + r + y, robe.b);
    p.px(7 + half, 9 + r + y, robe.s);
  }
  for (let x = 2; x <= 13; x += 2) p.px(x, 20 + y, robe.s);
  for (const [sx, sy] of [[5, 14], [10, 16], [6, 18], [11, 12]] as const) p.px(sx, sy + y, col("#f3e9ff"));
  p.rrect(3, 2 + y, 10, 9, hood.b, 2);
  p.hl(5, 10, 2 + y, hood.l);
  p.rrect(5, 5 + y, 6, 5, col("#2a1f45"), 1);
  p.px(6, 7 + y, col("#ffe08a"));
  p.px(9, 7 + y, col("#ffe08a"));
  const glow = frame % 2 ? col("#e9fbff") : col("#bdeeff");
  p.ell(8, 15.5 + y, 3, 3, col("#8ad8f0"));
  p.hl(6, 10, 16 + y, glow);
  p.px(7, 15 + y, glow);
  p.px(8, 14 + y, glow);
  p.px(9, 15 + y, glow);
  p.rect(4, 15 + y, 1, 2, hood.s);
  p.rect(11, 15 + y, 1, 2, hood.s);
  p.outline();
  return withShadow(p, 8, 23, 4, 1.3);
}

/** The Twin Wardens: two guards facing each other across the gate (one 32 × 26 frame). */
export function wardens(look: Look, frame: number): Pix {
  const p = new Pix(AW * 2, AH);
  p.blit(human(look, "right", null, false, frame === 3, false, frame === 2), 1, 0);
  p.blit(human(look, "left", null, false, frame === 1, false, frame === 0), AW - 1, 0);
  return p;
}

/** The Haste Lab hologram: a person in cyan light with flickering scanlines. */
export function hologram(look: Look, frame: number): Pix {
  const base = human(look, "down", null, false, frame === 2);
  const tint = col("#5ad1c8");
  const out = new Pix(AW, AH);
  out.ell(8, 23.5, 5, 1.5, col("#3a6e78"));
  out.hl(5, 10, 23, col("#8af5ea"));
  const body = base.clone().map((c, _x, y) => {
    if (c >>> 24 < 255) return 0;
    const m = mixC(c, tint, 0.62);
    const lit = (y + frame) % 3 === 0 ? shift(m, 0.12) : m;
    return ((lit & 0x00ffffff) | ((frame === 3 && y % 2 ? 150 : 210) << 24)) >>> 0;
  });
  out.blit(body, 0, 0);
  return out;
}

// ---------------------------------------------------------------- sheets

export const DIRS: Dir[] = ["down", "left", "right", "up"];
export const WALK_FRAMES = 4;
/** Columns per direction row: 0 idle, 1 blink, 2 breathe, 3.. walk frames (NPC sheets stop after breathe). */
export const COLS_IDLE = 3;
export const COLS_WALKER = COLS_IDLE + WALK_FRAMES;
/** NPC sheets: idle, blink, breathe, and an action frame with whatever they hold. */
export const COLS_NPC = COLS_IDLE + 1;
/** Walkers have 8 rows: DIRS on foot, then DIRS carrying something overhead. */
export const CARRY_ROW = DIRS.length;

export type CharSpec =
  | { kind: "human"; look: Look; walker: boolean }
  | { kind: "polly" }
  | { kind: "oracle" }
  | { kind: "wardens"; look: Look }
  | { kind: "hologram"; look: Look };

/**
 * Paint a sprite sheet (art pixels). Humans: rows DIRS (and, for walkers,
 * DIRS again with raised arms) × cols; specials: 1 row of 4 idle frames.
 */
export function paintSheet(spec: CharSpec): { pix: Pix; cols: number; rows: number; fw: number; fh: number } {
  if (spec.kind === "human") {
    const cols = spec.walker ? COLS_WALKER : COLS_NPC;
    const rows: Pix[][] = [];
    for (const carry of spec.walker ? [false, true] : [false])
      for (const dir of DIRS) {
        const row: Pix[] = [];
        for (let c = 0; c < cols; c++)
          row.push(spec.walker ? human(spec.look, dir, c >= COLS_IDLE ? c - COLS_IDLE : null, carry, c === 1, c === 2) : human(spec.look, dir, null, false, c === 1, c === 2, c === 3));
        rows.push(row);
      }
    return { pix: sheet(rows, AW, AH), cols, rows: rows.length, fw: AW, fh: AH };
  }
  const frames = [0, 1, 2, 3].map((f) =>
    spec.kind === "polly" ? polly(f) : spec.kind === "oracle" ? oracle(f) : spec.kind === "hologram" ? hologram(spec.look, f) : wardens(spec.look, f),
  );
  const fw = spec.kind === "wardens" ? AW * 2 : AW;
  return { pix: sheet([frames], fw, AH), cols: 4, rows: 1, fw, fh: AH };
}

/** Which drawing each speaker / station uses. */
export function specFor(id: string): CharSpec | null {
  if (id === "polly") return { kind: "polly" };
  if (id === "oracle") return { kind: "oracle" };
  if (id === "wardens") return { kind: "wardens", look: NPC_LOOKS.warden! };
  if (id === "haste") return { kind: "hologram", look: NPC_LOOKS.haste! };
  const look = NPC_LOOKS[id];
  return look ? { kind: "human", look, walker: false } : null;
}

const figureCache = new Map<string, string>();

/** Whole figure seen from one side (data URL, scaled up crisply), for the character editor's preview. */
export function figure(look: Look, dir: Dir, scale = 6): string {
  const key = `fig|${dir}|${scale}|${JSON.stringify(look)}`;
  const hit = figureCache.get(key);
  if (hit) return hit;
  const url = human(look, dir, null).toDataURL(scale);
  figureCache.set(key, url);
  return url;
}
