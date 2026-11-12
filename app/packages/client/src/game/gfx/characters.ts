/**
 * Procedural characters: chibi humans with 4-direction walk cycles (legs and
 * arms swing, the body bobs), plus Polly the robot, the Oracle, the Twin
 * Wardens and the Haste Lab hologram. Pure canvas — used by the Phaser world
 * (sprite sheets) and by the React dialogue box (portraits).
 *
 * Frame: 32 × 48 world units, feet near y = 45.
 */
import type { Dir } from "../map";
import { ell, fs, G, INK, line, LW, makeCanvas, mix, rgba, rr, shade, shadow, vgrad } from "./paint";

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

export const FW = 32;
export const FH = 48;
const TAU = Math.PI * 2;
const COAT = "#f4f7fb";

/** Trainee looks (the player + simulated classmates). Varied on purpose. */
export const TRAINEE_LOOKS: Look[] = [
  { skin: "#f3d3bd", hair: "#c46f2c", style: "ponytail", top: COAT, kind: "labcoat", shirt: "#f2c14e", trim: "#f2c14e", pants: "#3d4a66", shoes: "#232a3a" },
  { skin: "#8d5a3b", hair: "#1d1513", style: "curly", top: COAT, kind: "labcoat", shirt: "#b28dff", trim: "#b28dff", pants: "#2f3a52", shoes: "#20242f" },
  { skin: "#d9a47e", hair: "#7a3b5c", style: "hijab", top: COAT, kind: "labcoat", shirt: "#8ecae6", trim: "#8ecae6", pants: "#394766", shoes: "#232a3a" },
  { skin: "#c88d64", hair: "#1b1716", style: "spiky", top: COAT, kind: "labcoat", shirt: "#ff8c69", trim: "#ff8c69", pants: "#2e3850", shoes: "#20242f", glasses: true },
  { skin: "#f1c9a5", hair: "#e0c27a", style: "bob", top: COAT, kind: "labcoat", shirt: "#7bd389", trim: "#7bd389", pants: "#3a4560", shoes: "#232a3a" },
  { skin: "#5e3b28", hair: "#141010", style: "buzz", top: COAT, kind: "labcoat", shirt: "#6ec6ff", trim: "#6ec6ff", pants: "#2c3549", shoes: "#1a1e28", glasses: true },
];

export const PLAYER_LOOK: Look = {
  skin: "#e8b896", hair: "#3b2a20", style: "short", top: COAT, kind: "labcoat", shirt: "#5ad1c8", trim: "#5ad1c8",
  pants: "#33415c", shoes: "#1f2533", goggles: true,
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
  { id: "hair", label: "Hair or scarf colour", swatch: true, values: ["#141010", "#3b2a20", "#6b4226", "#c46f2c", "#e0c27a", "#b8bcc4", "#eeeeee", "#7a3b5c", "#3f6fd1", "#2f8f7a"], labels: ["Black", "Dark brown", "Brown", "Auburn", "Blonde", "Grey", "White", "Plum", "Blue", "Teal"] },
  { id: "beard", label: "Beard", swatch: false, values: ["no", "yes"], labels: ["No", "Yes"] },
  { id: "eyes", label: "Eyewear", swatch: false, values: ["none", "glasses", "goggles"], labels: ["None", "Glasses", "Lab goggles"] },
  { id: "kind", label: "Outfit", swatch: false, values: ["labcoat", "jacket", "cardigan", "overalls", "vest", "uniform"], labels: ["Lab coat", "Jacket", "Cardigan", "Overalls", "Vest", "Station uniform"] },
  { id: "bottom", label: "Bottom", swatch: false, values: ["trousers", "skirt"], labels: ["Trousers", "Skirt"] },
  { id: "pants", label: "Bottom colour", swatch: true, values: ["#33415c", "#2b3446", "#4b4038", "#5b6b4a", "#7a3b5c", "#8a8f9c", "#b9a27a"], labels: ["Navy", "Charcoal", "Brown", "Olive", "Plum", "Grey", "Sand"] },
  { id: "shoes", label: "Shoes", swatch: true, values: ["#1f2533", "#5a3b2a", "#f4f1e8", "#c0392b", "#2f8f7a"], labels: ["Black", "Brown", "White", "Red", "Teal"] },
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
    shirt: "#5ad1c8",
    trim: "#5ad1c8",
    pants: v("pants"),
    shoes: v("shoes"),
    ...(face === "lashes" || face === "brows" ? { face } : {}),
    ...(v("beard") === "yes" ? { beard: true } : {}),
    ...(eyes === "glasses" ? { glasses: true } : eyes === "goggles" ? { goggles: true } : {}),
    ...(v("bottom") === "skirt" ? { bottom: "skirt" as const } : {}),
  };
}

/** The same person in their team's lab coat: the coat takes the team colour, softened so the face stays readable. */
export function teamLook(look: Look, color: string): Look {
  return { ...look, top: mix(color, "#ffffff", 0.42), trim: shade(color, -0.2), shirt: shade(color, -0.35) };
}

export const DIRECTOR_LOOK: Look = {
  skin: "#d9a07c", hair: "#5a3b2a", style: "short", top: "#1f3d6b", kind: "jacket", shirt: "#f4f1e8", trim: "#f2c14e",
  pants: "#1f2c45", shoes: "#151a26", glasses: true, headset: true,
};

/** Named characters (docs/lore/world-bible.md §5). */
export const NPC_LOOKS: Record<string, Look> = {
  vega: { skin: "#c58c63", hair: "#dfe3ea", style: "bun", top: "#27355a", kind: "jacket", shirt: "#f4f1e8", trim: "#f2c14e", pants: "#27355a", shoes: "#151a26", glasses: true },
  liga: { skin: "#f0c8a8", hair: "#2b2b33", style: "bob", top: COAT, kind: "labcoat", shirt: "#7bd389", trim: "#7bd389", pants: "#3a4358", shoes: "#20242f", gloves: "#9b87d6", goggles: true, hold: "pipette" },
  archivist: { skin: "#e6b892", hair: "#eeeeee", style: "bald", top: "#c9b8a6", kind: "cardigan", shirt: "#6d5a48", trim: "#8a7560", pants: "#4b4038", shoes: "#2b2420", glasses: true, beard: true, hold: "book" },
  phred: { skin: "#7a4b33", hair: "#121010", style: "buzz", top: "#2f5d8c", kind: "uniform", shirt: "#dfe9f5", trim: "#6ec6ff", pants: "#253247", shoes: "#151a26", glasses: true, hold: "tablet" },
  salma: { skin: "#d7a07a", hair: "#3a2418", style: "ponytail", top: "#ff9fb2", kind: "overalls", shirt: "#f6f8fb", trim: "#ff9fb2", pants: "#ff9fb2", shoes: "#3c4a5c" },
  cutter: { skin: "#b97a56", hair: "#3a2a22", style: "short", top: "#e07a5f", kind: "vest", shirt: "#3e4a5e", trim: "#f2f2a0", pants: "#2b3446", shoes: "#1c1f27", beard: true, helmet: "#f2c14e" },
  nav: { skin: "#efc7a2", hair: "#b5543c", style: "long", top: "#8ecae6", kind: "uniform", shirt: "#f4f7fb", trim: "#f2c14e", pants: "#2c3a55", shoes: "#1a1e28", headset: true },
  warden: { skin: "#a8714f", hair: "#1d1a18", style: "short", top: "#ffd166", kind: "armor", shirt: "#7a5a1c", trim: "#c08a1e", pants: "#5b4a2a", shoes: "#2b2418", helmet: "#e9b949", hold: "staff" },
  haste: { skin: "#e9c4a4", hair: "#2d2420", style: "bob", top: COAT, kind: "labcoat", shirt: "#5ad1c8", trim: "#5ad1c8", pants: "#33415c", shoes: "#1f2533" },
};

// ---------------------------------------------------------------- humans

interface Pose {
  s: number; // leg swing -1..1
  c: number; // cos of the phase (which leg is lifted)
  bob: number;
  walking: boolean;
}

function pose(phase: number | null): Pose {
  if (phase === null) return { s: 0, c: 0, bob: 0, walking: false };
  const a = phase * TAU;
  return { s: Math.sin(a), c: Math.cos(a), bob: -Math.abs(Math.cos(a)) * 1.0, walking: true };
}

function capsule(g: G, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void {
  line(g, [[x0, y0], [x1, y1]], INK, w + LW * 2);
  line(g, [[x0, y0], [x1, y1]], color, w);
}

/** Torso silhouette (coat or jacket), facing down/up. */
function torsoPath(g: G, top: number, hem: number, flare: number): void {
  g.beginPath();
  g.moveTo(10.4, top + 0.5);
  g.quadraticCurveTo(16, top - 1.1, 21.6, top + 0.5);
  g.quadraticCurveTo(23.5, top + 1.4, 23.6, top + 4.2);
  g.lineTo(23.6 + flare, hem - 0.8);
  g.quadraticCurveTo(23.6 + flare, hem, 22.6 + flare, hem);
  g.lineTo(9.4 - flare, hem);
  g.quadraticCurveTo(8.4 - flare, hem, 8.4 - flare, hem - 0.8);
  g.lineTo(8.4, top + 4.2);
  g.quadraticCurveTo(8.5, top + 1.4, 10.4, top + 0.5);
  g.closePath();
}

function torsoSidePath(g: G, top: number, hem: number, flare: number): void {
  g.beginPath();
  g.moveTo(12.6, top + 0.4);
  g.quadraticCurveTo(16.4, top - 0.9, 19.8, top + 0.6);
  g.quadraticCurveTo(21.4, top + 1.6, 21.2, top + 4.5);
  g.lineTo(21.6 + flare, hem - 0.8);
  g.quadraticCurveTo(21.6 + flare, hem, 20.6 + flare, hem);
  g.lineTo(11.6 - flare, hem);
  g.quadraticCurveTo(10.6 - flare, hem, 10.6 - flare, hem - 0.8);
  g.lineTo(11.0, top + 4.5);
  g.quadraticCurveTo(11.0, top + 1.3, 12.6, top + 0.4);
  g.closePath();
}

const longTop = (k: TopKind) => k === "labcoat" || k === "cardigan";

function hemOf(look: Look, top: number): number {
  if (look.kind === "labcoat") return top + 15.8;
  if (look.kind === "cardigan") return top + 14.2;
  if (look.kind === "armor") return top + 13.2;
  return top + 12.4;
}

function legsFront(g: G, look: Look, p: Pose, away: boolean): void {
  const legTop = 33.8 + p.bob;
  for (const side of [-1, 1] as const) {
    const x = side < 0 ? 11.7 : 16.5;
    const fwd = (side < 0 ? p.s : -p.s) * (away ? -1 : 1);
    const footY = 44.4 + Math.max(0, fwd) * 1.0 - Math.max(0, -fwd) * 2.3;
    const cloth = look.bottom === "skirt" ? look.skin : look.pants;
    const pants = fwd < -0.2 ? shade(cloth, -0.12) : cloth;
    rr(g, x, legTop, 3.8, Math.max(2, footY - 1.6 - legTop), 1.3);
    fs(g, pants);
    rr(g, x - 0.65, footY - 2.7, 5.1, 3.0, [1.3, 1.3, 1.5, 1.5]);
    fs(g, fwd < -0.2 ? shade(look.shoes, 0.08) : look.shoes);
    if (!away) {
      g.fillStyle = "rgba(255,255,255,0.25)";
      g.fillRect(x, footY - 2.3, 2.0, 0.6);
    }
  }
  if (look.bottom === "skirt") {
    // knee-length; the coat or jacket, drawn next, covers its top
    g.beginPath();
    g.moveTo(10.6, legTop - 1.0);
    g.lineTo(21.4, legTop - 1.0);
    g.lineTo(22.4, legTop + 5.4);
    g.lineTo(9.6, legTop + 5.4);
    g.closePath();
    fs(g, vgrad(g, legTop - 1, legTop + 5.4, [[0, look.pants], [1, shade(look.pants, -0.1)]]));
  }
}

function legsSide(g: G, look: Look, p: Pose): void {
  const hipY = 34.4 + p.bob;
  const legs = [
    { x: 16.2 - p.s * 4.0, lift: Math.max(0, -p.c) * 1.9, back: true },
    { x: 16.2 + p.s * 4.0, lift: Math.max(0, p.c) * 1.9, back: false },
  ];
  for (const L of legs) {
    const fy = 44.5 - L.lift;
    const kneeX = (16.2 + L.x) / 2 + L.lift * 0.6;
    const kneeY = (hipY + fy) / 2;
    const cloth = look.bottom === "skirt" ? look.skin : look.pants;
    const col = L.back ? shade(cloth, -0.18) : cloth;
    line(g, [[16.2, hipY], [kneeX, kneeY], [L.x, fy - 1.8]], INK, 4.0 + LW * 2);
    line(g, [[16.2, hipY], [kneeX, kneeY], [L.x, fy - 1.8]], col, 4.0);
    rr(g, L.x - 2.2, fy - 2.9, 5.8, 3.0, [1.2, 1.8, 1.4, 1.2]);
    fs(g, L.back ? shade(look.shoes, -0.1) : look.shoes);
  }
  if (look.bottom === "skirt") {
    g.beginPath();
    g.moveTo(12.0, hipY - 1.4);
    g.lineTo(20.6, hipY - 1.4);
    g.lineTo(21.8, hipY + 4.8);
    g.lineTo(10.8, hipY + 4.8);
    g.closePath();
    fs(g, vgrad(g, hipY - 1.4, hipY + 4.8, [[0, look.pants], [1, shade(look.pants, -0.1)]]));
  }
}

function headDown(g: G, look: Look, hy: number, blink: boolean): void {
  const hx = 16;
  const rx = 8.4;
  const ry = 8.0;
  if (look.style === "hijab") {
    hijabFront(g, look, hx, hy);
  } else {
    if (!["bob", "long"].includes(look.style)) {
      for (const sx of [-1, 1]) {
        ell(g, hx + sx * 8.0, hy + 1.2, 1.5, 2.0);
        fs(g, look.skin);
      }
    }
    ell(g, hx, hy, rx, ry);
    fs(g, vgrad(g, hy - ry, hy + ry, [[0, shade(look.skin, 0.12)], [1, shade(look.skin, -0.06)]]));
  }
  faceDown(g, look, hx, hy, blink);
  if (look.style !== "hijab") hairFront(g, look, hx, hy, rx, ry);
  accessoriesDown(g, look, hx, hy);
}

function faceDown(g: G, look: Look, hx: number, hy: number, blink: boolean): void {
  const ey = hy + 1.5;
  for (const sx of [-1, 1]) {
    const ex = hx + sx * 3.3;
    if (blink) {
      line(g, [[ex - 1.1, ey + 0.2], [ex + 1.1, ey + 0.2]], INK, 0.8);
    } else {
      ell(g, ex, ey, 1.0, 1.4);
      g.fillStyle = INK;
      g.fill();
      ell(g, ex + 0.35, ey - 0.55, 0.38, 0.38);
      g.fillStyle = "#ffffff";
      g.fill();
    }
    ell(g, hx + sx * 5.1, hy + 3.9, 1.5, 0.85);
    g.fillStyle = "rgba(255,110,110,0.22)";
    g.fill();
    if (look.face === "brows") line(g, [[ex - 1.4, ey - 2.6], [ex + 1.3, ey - 3.0]], look.style === "hijab" || look.style === "bald" ? INK : shade(look.hair, -0.4), 1.15);
    else if (look.style !== "hijab" && look.style !== "bald") line(g, [[ex - 1.2, ey - 2.7], [ex + 1.1, ey - 3.0]], shade(look.hair, -0.25), 0.7);
    if (look.face === "lashes") {
      // two lashes at the outer corner of each eye (the closed eye keeps them)
      line(g, [[ex + sx * 0.8, ey - 0.8], [ex + sx * 2.0, ey - 1.5]], INK, 0.55);
      line(g, [[ex + sx * 0.95, ey - 0.1], [ex + sx * 2.1, ey - 0.3]], INK, 0.5);
    }
  }
  g.beginPath();
  g.arc(hx, hy + 3.9, 1.35, 0.2 * Math.PI, 0.8 * Math.PI);
  g.strokeStyle = INK;
  g.lineWidth = 0.75;
  g.stroke();
  if (look.beard) {
    g.beginPath();
    g.moveTo(hx - 6.4, hy + 1.6);
    g.quadraticCurveTo(hx - 6.0, hy + 9.6, hx, hy + 10.2);
    g.quadraticCurveTo(hx + 6.0, hy + 9.6, hx + 6.4, hy + 1.6);
    g.quadraticCurveTo(hx + 4.6, hy + 5.6, hx + 2.2, hy + 4.4);
    g.quadraticCurveTo(hx, hy + 3.4, hx - 2.2, hy + 4.4);
    g.quadraticCurveTo(hx - 4.6, hy + 5.6, hx - 6.4, hy + 1.6);
    fs(g, look.hair);
  }
}

function hairBackDown(g: G, look: Look, hx: number, hy: number): void {
  if (look.style === "bob") {
    rr(g, hx - 10.0, hy - 7.6, 20.0, 16.4, [9, 9, 4, 4]);
    fs(g, shade(look.hair, -0.1));
  } else if (look.style === "long") {
    rr(g, hx - 10.2, hy - 7.6, 20.4, 23.6, [9, 9, 5, 5]);
    fs(g, shade(look.hair, -0.12));
  } else if (look.style === "curly") {
    for (const [dx, dy, r] of [[-7, -2, 4.4], [7, -2, 4.4], [-5.5, -6, 4.6], [5.5, -6, 4.6], [0, -8, 5], [-8.6, 2.6, 3.4], [8.6, 2.6, 3.4]] as const) {
      ell(g, hx + dx, hy + dy, r, r);
      fs(g, shade(look.hair, -0.08));
    }
  } else if (look.style === "bun") {
    ell(g, hx, hy - 8.6, 3.8, 3.4);
    fs(g, look.hair);
  } else if (look.style === "hijab") {
    rr(g, hx - 10.6, hy - 9.0, 21.2, 23.0, [10, 10, 6, 6]);
    fs(g, shade(look.hair, -0.1));
  }
}

function hairFront(g: G, look: Look, hx: number, hy: number, rx: number, ry: number): void {
  const H = look.hair;
  if (look.style === "bald") {
    ell(g, hx - 2.6, hy - 4.6, 2.2, 1.2, -0.4);
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fill();
    return;
  }
  // cap over the top of the head with a wavy fringe
  const fr = look.style === "buzz" ? 0.6 : 1;
  g.beginPath();
  g.moveTo(hx - rx - 0.5, hy + 0.6 * fr);
  g.ellipse(hx, hy - 0.2, rx + 0.6, ry + 0.6, 0, Math.PI, Math.PI * 2);
  g.lineTo(hx + rx + 0.5, hy + 0.6 * fr);
  if (look.style === "buzz") {
    g.quadraticCurveTo(hx + 5, hy - 4.2, hx, hy - 4.6);
    g.quadraticCurveTo(hx - 5, hy - 4.2, hx - rx - 0.5, hy + 0.6 * fr);
  } else {
    g.quadraticCurveTo(hx + 6.4, hy - 2.6, hx + 4.4, hy - 2.2);
    g.quadraticCurveTo(hx + 2.4, hy - 4.6, hx + 0.6, hy - 2.7);
    g.quadraticCurveTo(hx - 1.8, hy - 4.4, hx - 3.6, hy - 2.4);
    g.quadraticCurveTo(hx - 6.2, hy - 3.0, hx - rx - 0.5, hy + 0.6 * fr);
  }
  g.closePath();
  fs(g, vgrad(g, hy - ry, hy, [[0, shade(H, 0.12)], [1, H]]));
  // sheen
  g.beginPath();
  g.ellipse(hx - 2.2, hy - 5.6, 3.2, 1.1, -0.35, 0, TAU);
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.fill();
  if (look.style === "bob" || look.style === "long") {
    for (const sx of [-1, 1]) {
      rr(g, sx < 0 ? hx - 10.0 : hx + 6.6, hy - 2.0, 3.4, look.style === "long" ? 14.4 : 10.4, 1.7);
      fs(g, H);
    }
  }
  if (look.style === "spiky") {
    for (const [dx, h] of [[-5, 3.4], [-1.6, 4.4], [2, 4.0], [5.4, 3.0]] as const) {
      g.beginPath();
      g.moveTo(hx + dx - 2.4, hy - 6.4);
      g.lineTo(hx + dx + 0.4, hy - 7.2 - h);
      g.lineTo(hx + dx + 2.4, hy - 6.2);
      g.closePath();
      fs(g, H);
    }
  }
  if (look.style === "curly") {
    for (const [dx, dy] of [[-6, -4], [-2.4, -6.2], [1.6, -6.4], [5.6, -4.2], [-7.6, 0], [7.6, 0]] as const) {
      ell(g, hx + dx, hy + dy, 2.7, 2.5);
      fs(g, H);
    }
  }
  if (look.style === "ponytail") {
    ell(g, hx + 6.8, hy - 4.6, 1.3, 1.3);
    fs(g, "#ff6f91");
  }
}

function hijabFront(g: G, look: Look, hx: number, hy: number): void {
  g.beginPath();
  g.ellipse(hx, hy - 0.4, 9.4, 9.4, 0, Math.PI, Math.PI * 2);
  g.quadraticCurveTo(hx + 9.6, hy + 9.6, hx + 6.4, hy + 11.6);
  g.lineTo(hx - 6.4, hy + 11.6);
  g.quadraticCurveTo(hx - 9.6, hy + 9.6, hx - 9.4, hy - 0.4);
  g.closePath();
  fs(g, vgrad(g, hy - 9, hy + 12, [[0, shade(look.hair, 0.15)], [1, look.hair]]));
  ell(g, hx, hy + 1.6, 6.2, 6.8);
  fs(g, look.skin, shade(look.hair, -0.35), 0.9);
}

function accessoriesDown(g: G, look: Look, hx: number, hy: number): void {
  if (look.glasses) {
    for (const sx of [-1, 1]) {
      ell(g, hx + sx * 3.3, hy + 1.5, 2.3, 2.1);
      g.fillStyle = "rgba(210,235,255,0.22)";
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 0.75;
      g.stroke();
    }
    line(g, [[hx - 1.0, hy + 1.2], [hx + 1.0, hy + 1.2]], INK, 0.7);
  }
  if (look.goggles && !look.helmet) {
    g.beginPath();
    g.ellipse(hx, hy - 0.4, 8.6, 8.2, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.strokeStyle = "#3e4a63";
    g.lineWidth = 1.6;
    g.stroke();
    for (const sx of [-1, 1]) {
      rr(g, hx + sx * 3.2 - 2.6, hy - 7.4, 5.2, 3.2, 1.5);
      fs(g, "#bfe9f2", INK, 0.8);
      line(g, [[hx + sx * 3.2 - 1.4, hy - 6.6], [hx + sx * 3.2, hy - 6.6]], "#ffffff", 0.6);
    }
  }
  if (look.helmet) {
    g.beginPath();
    g.moveTo(hx - 9.6, hy - 1.4);
    g.quadraticCurveTo(hx - 9.4, hy - 10.6, hx, hy - 10.8);
    g.quadraticCurveTo(hx + 9.4, hy - 10.6, hx + 9.6, hy - 1.4);
    g.closePath();
    fs(g, vgrad(g, hy - 11, hy - 1, [[0, shade(look.helmet, 0.25)], [1, look.helmet]]));
    rr(g, hx - 10.8, hy - 2.4, 21.6, 2.2, 1.1);
    fs(g, shade(look.helmet, -0.08));
    line(g, [[hx, hy - 10.4], [hx, hy - 2.6]], shade(look.helmet, -0.2), 1.1);
  }
  if (look.headset) {
    g.beginPath();
    g.ellipse(hx, hy - 0.6, 9.0, 8.6, 0, Math.PI * 1.02, Math.PI * 1.98);
    g.strokeStyle = "#2e3342";
    g.lineWidth = 1.4;
    g.stroke();
    ell(g, hx + 8.6, hy + 1.2, 1.8, 2.4);
    fs(g, "#2e3342");
    line(g, [[hx + 8.4, hy + 2.6], [hx + 4.6, hy + 5.6], [hx + 2.4, hy + 5.4]], "#2e3342", 0.9);
  }
}

function torsoDown(g: G, look: Look, p: Pose, away: boolean): { top: number } {
  const top = 21.6 + p.bob;
  const hem = hemOf(look, top);
  const k = look.kind;
  const body = k === "overalls" || k === "vest" ? look.shirt : look.top;
  torsoPath(g, top, hem, longTop(k) ? 0.9 : 0.2);
  fs(g, vgrad(g, top, hem, [[0, shade(body, 0.1)], [1, shade(body, -0.07)]]));
  if (away) {
    line(g, [[16, top + 1.6], [16, hem - 0.4]], shade(body, -0.16), 0.8);
    if (k === "labcoat") {
      rr(g, 11.6, top + 9.6, 8.8, 1.6, 0.8);
      fs(g, shade(body, -0.04), shade(body, -0.22), 0.6);
    }
    if (k === "armor") {
      rr(g, 10.6, top + 1.6, 10.8, 8.4, 3);
      fs(g, shade(look.top, 0.05), shade(look.top, -0.3), 0.8);
    }
    return { top };
  }
  if (k === "labcoat" || k === "jacket" || k === "uniform" || k === "cardigan") {
    g.beginPath();
    g.moveTo(13.4, top + 0.2);
    g.lineTo(16, top + (k === "labcoat" ? 6.6 : 4.4));
    g.lineTo(18.6, top + 0.2);
    g.closePath();
    fs(g, look.shirt, null);
    line(g, [[13.2, top + 0.2], [15.4, top + 7.2]], shade(body, -0.25), 0.8);
    line(g, [[18.8, top + 0.2], [16.6, top + 7.2]], shade(body, -0.25), 0.8);
    line(g, [[16, top + (k === "labcoat" ? 6.6 : 4.4)], [16, hem - 0.3]], shade(body, -0.2), 0.7);
  }
  if (k === "labcoat") {
    for (const x of [10.2, 18.0]) {
      rr(g, x, top + 9.4, 3.8, 3.0, 0.6);
      g.strokeStyle = shade(body, -0.18);
      g.lineWidth = 0.6;
      g.stroke();
    }
    rr(g, 18.4, top + 3.0, 2.8, 2.0, 0.4);
    fs(g, look.trim, INK, 0.5);
  } else if (k === "jacket" || k === "uniform") {
    for (const sx of [-1, 1]) line(g, [[16 + sx * 5.6, top + 0.8], [16 + sx * 6.6, top + 3.2]], look.trim, 1.3);
    line(g, [[9.6, hem - 2.6], [22.4, hem - 2.6]], shade(look.trim, -0.1), 0.9);
    ell(g, 19.6, top + 4.4, 1.0, 1.0);
    fs(g, look.trim, INK, 0.5);
  } else if (k === "cardigan") {
    for (let i = 0; i < 4; i++) {
      ell(g, 16.9, top + 6.4 + i * 2.2, 0.55, 0.55);
      fs(g, shade(look.top, -0.35), null);
    }
    for (const x of [10.6, 12.2, 19.8, 21.4]) line(g, [[x, top + 2.4], [x, hem - 1.2]], shade(look.top, -0.08), 0.5);
  } else if (k === "overalls") {
    rr(g, 11.0, top + 3.6, 10.0, hem - top - 3.4, [2, 2, 1, 1]);
    fs(g, vgrad(g, top, hem, [[0, shade(look.top, 0.08)], [1, shade(look.top, -0.08)]]));
    for (const sx of [-1, 1]) line(g, [[16 + sx * 3.8, top + 3.8], [16 + sx * 4.6, top + 0.3]], look.top, 1.6);
    rr(g, 13.6, top + 5.6, 4.8, 3.2, 0.6);
    fs(g, shade(look.top, -0.1), shade(look.top, -0.3), 0.5);
  } else if (k === "vest") {
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.moveTo(16 + sx * 1.6, top + 0.4);
      g.lineTo(16 + sx * 7.4, top + 0.9);
      g.lineTo(16 + sx * 7.6, hem - 0.2);
      g.lineTo(16 + sx * 1.8, hem - 0.2);
      g.closePath();
      fs(g, look.top, INK, 0.7);
    }
    for (const y of [top + 5.4, top + 8.6]) line(g, [[9.4, y], [22.6, y]], look.trim, 1.3);
  } else if (k === "armor") {
    rr(g, 10.4, top + 1.2, 11.2, 8.6, [3, 3, 4, 4]);
    fs(g, vgrad(g, top, top + 10, [[0, shade(look.top, 0.35)], [1, shade(look.top, -0.1)]]), INK, 0.8);
    line(g, [[16, top + 2.0], [16, top + 9.0]], shade(look.top, -0.25), 0.7);
    rr(g, 9.4, hem - 3.2, 13.2, 2.0, 1);
    fs(g, look.trim, INK, 0.6);
  }
  return { top };
}

function armsFront(g: G, look: Look, p: Pose, top: number, away: boolean): void {
  const sleeve = look.kind === "overalls" ? look.shirt : look.kind === "vest" ? look.shirt : look.top;
  const hand = look.gloves ?? look.skin;
  for (const side of [-1, 1] as const) {
    const sx = side < 0 ? 9.0 : 23.0;
    const dy = (side < 0 ? -p.s : p.s) * (away ? -1 : 1) * 1.4;
    const hx = side < 0 ? 7.7 : 24.3;
    const hy = top + 10.4 + dy;
    capsule(g, sx, top + 2.6, hx, hy - 1.2, 3.7, sleeve);
    if (look.kind === "armor") {
      ell(g, sx, top + 2.4, 2.8, 2.2);
      fs(g, shade(look.top, 0.15), INK, 0.7);
    }
    ell(g, hx, hy, 1.9, 1.9);
    fs(g, hand);
  }
  if (away) return;
  if (look.hold === "pipette") {
    const hx = 24.3;
    const hy = top + 10.4 + p.s * 1.4;
    rr(g, hx - 0.8, hy - 7.4, 1.8, 7.0, 0.8);
    fs(g, "#e9eef5", INK, 0.6);
    rr(g, hx - 0.7, hy - 9.2, 1.6, 2.0, 0.5);
    fs(g, "#5ad1c8", INK, 0.5);
    line(g, [[hx + 0.1, hy - 0.4], [hx + 0.1, hy + 3.2]], "#c9d6e2", 0.9);
  } else if (look.hold === "book") {
    rr(g, 11.2, top + 8.8, 9.6, 6.4, 1);
    fs(g, "#8c3b3b");
    line(g, [[16, top + 9.0], [16, top + 15.0]], "#5e2626", 0.8);
    rr(g, 12.4, top + 10.2, 2.6, 0.9, 0.4);
    fs(g, "#e8c66a", null);
    for (const sx of [-1, 1]) {
      ell(g, 16 + sx * 4.6, top + 12.6, 1.9, 1.9);
      fs(g, look.skin);
    }
  } else if (look.hold === "tablet") {
    rr(g, 11.6, top + 9.4, 8.8, 5.8, 1);
    fs(g, "#1e2638");
    rr(g, 12.6, top + 10.2, 6.8, 4.2, 0.6);
    fs(g, "#6ec6ff", null);
    line(g, [[13.4, top + 13.4], [14.8, top + 12.2], [16.2, top + 12.8], [18.4, top + 10.8]], "#ffffff", 0.6);
  } else if (look.hold === "staff") {
    const hx = 24.3;
    line(g, [[hx, top - 14], [hx, top + 22]], INK, 2.6);
    line(g, [[hx, top - 14], [hx, top + 22]], "#8a6a3a", 1.4);
    g.beginPath();
    g.moveTo(hx, top - 19.5);
    g.lineTo(hx + 2.4, top - 14.2);
    g.lineTo(hx - 2.4, top - 14.2);
    g.closePath();
    fs(g, "#ffd166", INK, 0.7);
    ell(g, hx, top + 10.4 + p.s * 1.4, 1.9, 1.9);
    fs(g, look.gloves ?? look.skin);
  }
}

function headUp(g: G, look: Look, hy: number): void {
  const hx = 16;
  if (look.style === "hijab") {
    rr(g, hx - 9.8, hy - 9.4, 19.6, 21.6, [10, 10, 5, 5]);
    fs(g, vgrad(g, hy - 9, hy + 12, [[0, shade(look.hair, 0.15)], [1, look.hair]]));
    return;
  }
  for (const sx of [-1, 1]) {
    ell(g, hx + sx * 8.0, hy + 1.2, 1.5, 2.0);
    fs(g, look.skin);
  }
  ell(g, hx, hy, 8.4, 8.0);
  fs(g, look.skin);
  if (look.style === "bald") {
    if (look.beard) {
      ell(g, hx, hy + 5.2, 6.8, 3.4);
      fs(g, look.hair, null);
    }
    return;
  }
  const H = look.hair;
  const bottom = look.style === "buzz" ? hy + 4.6 : hy + 6.4;
  g.beginPath();
  g.moveTo(hx - 9.0, bottom - 3);
  g.ellipse(hx, hy - 0.2, 9.0, 8.6, 0, Math.PI, Math.PI * 2);
  g.lineTo(hx + 9.0, bottom - 3);
  g.quadraticCurveTo(hx + 8.0, bottom + 0.8, hx, bottom + 1.2);
  g.quadraticCurveTo(hx - 8.0, bottom + 0.8, hx - 9.0, bottom - 3);
  g.closePath();
  fs(g, vgrad(g, hy - 9, bottom, [[0, shade(H, 0.12)], [1, shade(H, -0.08)]]));
  if (look.style === "bun") {
    ell(g, hx, hy - 6.8, 3.8, 3.4);
    fs(g, shade(H, 0.05));
  }
  if (look.style === "ponytail") {
    ell(g, hx, hy - 1.4, 1.4, 1.2);
    fs(g, "#ff6f91");
    g.beginPath();
    g.moveTo(hx - 2.2, hy - 0.6);
    g.quadraticCurveTo(hx - 3.0, hy + 8, hx, hy + 12.4);
    g.quadraticCurveTo(hx + 3.0, hy + 8, hx + 2.2, hy - 0.6);
    g.closePath();
    fs(g, H);
  }
  if (look.style === "curly") {
    for (const [dx, dy] of [[-6.4, -3.6], [-2.4, -6.6], [2.0, -6.6], [6.2, -3.6], [-7.6, 1.6], [7.6, 1.6], [0, -1.4], [-4, 2.6], [4, 2.6]] as const) {
      ell(g, hx + dx, hy + dy, 2.9, 2.7);
      fs(g, H);
    }
  }
  if (look.style === "spiky") {
    for (const [dx, h] of [[-5, 3.2], [-1.6, 4.2], [2, 3.8], [5.4, 2.8]] as const) {
      g.beginPath();
      g.moveTo(hx + dx - 2.4, hy - 6.4);
      g.lineTo(hx + dx + 0.4, hy - 7.2 - h);
      g.lineTo(hx + dx + 2.4, hy - 6.2);
      g.closePath();
      fs(g, H);
    }
  }
  if (look.helmet) {
    g.beginPath();
    g.moveTo(hx - 9.6, hy - 1.4);
    g.quadraticCurveTo(hx - 9.4, hy - 10.6, hx, hy - 10.8);
    g.quadraticCurveTo(hx + 9.4, hy - 10.6, hx + 9.6, hy - 1.4);
    g.closePath();
    fs(g, look.helmet);
    rr(g, hx - 10.8, hy - 2.4, 21.6, 2.2, 1.1);
    fs(g, shade(look.helmet, -0.08));
  }
}

function hairBackUp(g: G, look: Look): void {
  if (look.style === "long") {
    rr(g, 6.2, 9.4, 19.6, 21.6, [6, 6, 6, 6]);
    fs(g, vgrad(g, 9, 31, [[0, look.hair], [1, shade(look.hair, -0.15)]]));
  } else if (look.style === "bob") {
    rr(g, 6.4, 8.0, 19.2, 14.4, [6, 6, 5, 5]);
    fs(g, look.hair);
  } else if (look.style === "hijab") {
    rr(g, 5.4, 9.2, 21.2, 18.6, [9, 9, 6, 6]);
    fs(g, shade(look.hair, -0.08));
  }
}

function sideFace(g: G, hx: number, hy: number, blink: boolean, look?: Look): void {
  const ex = hx + 4.0;
  const ey = hy + 1.5;
  if (look?.face === "lashes") {
    line(g, [[ex - 0.7, ey - 0.8], [ex - 1.9, ey - 1.5]], INK, 0.55);
    line(g, [[ex - 0.85, ey - 0.1], [ex - 2.0, ey - 0.3]], INK, 0.5);
  }
  if (look?.face === "brows") line(g, [[ex - 1.2, ey - 2.7], [ex + 1.2, ey - 3.0]], look.style === "hijab" || look.style === "bald" ? INK : shade(look.hair, -0.4), 1.1);
  if (blink) line(g, [[ex - 0.9, ey + 0.2], [ex + 0.9, ey + 0.2]], INK, 0.8);
  else {
    ell(g, ex, ey, 0.95, 1.4);
    g.fillStyle = INK;
    g.fill();
    ell(g, ex + 0.35, ey - 0.55, 0.36, 0.36);
    g.fillStyle = "#ffffff";
    g.fill();
  }
  ell(g, hx + 3.4, hy + 4.0, 1.4, 0.8);
  g.fillStyle = "rgba(255,110,110,0.22)";
  g.fill();
  line(g, [[hx + 5.0, hy + 4.6], [hx + 6.3, hy + 4.4]], INK, 0.75);
}

// -------- side view (facing right; left is mirrored)

function headSide(g: G, look: Look, hy: number, blink: boolean): void {
  const hx = 16.6;
  const H = look.hair;
  if (look.style === "hijab") {
    g.beginPath();
    g.ellipse(hx - 0.6, hy - 0.4, 9.2, 9.2, 0, Math.PI * 0.95, Math.PI * 2.05);
    g.quadraticCurveTo(hx + 7.6, hy + 10.8, hx + 2.4, hy + 12.0);
    g.lineTo(hx - 8.0, hy + 12.0);
    g.quadraticCurveTo(hx - 10.6, hy + 6.0, hx - 9.6, hy - 1.4);
    g.closePath();
    fs(g, vgrad(g, hy - 9, hy + 12, [[0, shade(H, 0.15)], [1, H]]));
    ell(g, hx + 3.0, hy + 1.8, 4.9, 6.6);
    fs(g, look.skin, shade(H, -0.35), 0.9);
    sideFace(g, hx, hy, blink, look);
  } else {
    if (look.style === "long") {
      rr(g, hx - 9.8, hy - 6.0, 10.4, 21.0, [6, 3, 5, 5]);
      fs(g, shade(H, -0.12));
    }
    if (look.style === "ponytail") {
      g.beginPath();
      g.moveTo(hx - 6.4, hy - 3.6);
      g.quadraticCurveTo(hx - 13.4, hy + 0.6, hx - 10.4, hy + 9.6);
      g.quadraticCurveTo(hx - 8.6, hy + 4.0, hx - 5.2, hy + 0.2);
      g.closePath();
      fs(g, H);
      ell(g, hx - 6.6, hy - 2.4, 1.3, 1.3);
      fs(g, "#ff6f91");
    }
    if (look.style === "bun") {
      ell(g, hx - 5.4, hy - 7.4, 3.6, 3.3);
      fs(g, H);
    }
    ell(g, hx, hy, 8.0, 8.0);
    fs(g, vgrad(g, hy - 8, hy + 8, [[0, shade(look.skin, 0.12)], [1, shade(look.skin, -0.06)]]));
    sideFace(g, hx, hy, blink, look);
    if (look.beard) {
      g.beginPath();
      g.moveTo(hx - 2.6, hy + 1.0);
      g.quadraticCurveTo(hx - 1.2, hy + 9.4, hx + 3.6, hy + 9.6);
      g.quadraticCurveTo(hx + 7.6, hy + 7.4, hx + 7.0, hy + 3.8);
      g.quadraticCurveTo(hx + 5.0, hy + 3.4, hx + 2.6, hy + 4.0);
      g.closePath();
      fs(g, H);
    }
    // hair cap: covers the back and top, fringe in front
    if (look.style !== "bald") {
      g.save();
      g.beginPath();
      g.moveTo(0, -4);
      g.lineTo(hx + 9.6, -4);
      g.lineTo(hx + 9.6, hy - 3.0);
      g.lineTo(hx + 6.4, hy - 2.2);
      g.lineTo(hx + 3.4, hy - 3.6);
      g.lineTo(hx + 0.6, hy - 1.8);
      g.lineTo(hx - 1.6, hy + (look.style === "bob" ? 6.6 : 3.8));
      g.lineTo(hx - 3.6, hy + (look.style === "bob" ? 8.8 : 6.6));
      g.lineTo(0, hy + 10);
      g.closePath();
      g.clip();
      const grow = look.style === "curly" ? 1.6 : look.style === "buzz" ? 0.3 : 0.7;
      ell(g, hx - 0.4, hy - 0.4, 8.0 + grow, 8.0 + grow);
      fs(g, vgrad(g, hy - 9, hy + 8, [[0, shade(H, 0.12)], [1, shade(H, -0.05)]]));
      g.restore();
      if (look.style === "curly") {
        for (const [dx, dy] of [[-5.6, -5.2], [-1.4, -7.6], [3.4, -6.8], [-7.8, -0.4], [-6.6, 4.4]] as const) {
          ell(g, hx + dx, hy + dy, 2.8, 2.6);
          fs(g, H);
        }
      }
      if (look.style === "spiky") {
        for (const [dx, h] of [[-5, 3.0], [-1.4, 4.0], [2.4, 3.6]] as const) {
          g.beginPath();
          g.moveTo(hx + dx - 2.6, hy - 6.6);
          g.lineTo(hx + dx - 1.2, hy - 7.4 - h);
          g.lineTo(hx + dx + 2.2, hy - 6.6);
          g.closePath();
          fs(g, H);
        }
      }
    } else {
      ell(g, hx - 2.4, hy - 4.8, 2.2, 1.1, -0.3);
      g.fillStyle = "rgba(255,255,255,0.35)";
      g.fill();
    }
    if (!["bob", "long"].includes(look.style)) {
      ell(g, hx - 2.4, hy + 1.6, 1.6, 2.1);
      fs(g, look.skin);
    }
  }
  if (look.glasses) {
    ell(g, hx + 4.1, hy + 1.5, 2.2, 2.1);
    g.fillStyle = "rgba(210,235,255,0.22)";
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.75;
    g.stroke();
    line(g, [[hx + 1.9, hy + 1.0], [hx - 2.0, hy + 0.6]], INK, 0.7);
  }
  if (look.goggles && !look.helmet) {
    line(g, [[hx - 7.8, hy - 2.0], [hx + 1.6, hy - 6.4]], "#3e4a63", 1.5);
    rr(g, hx + 1.4, hy - 8.4, 5.0, 3.2, 1.5);
    fs(g, "#bfe9f2", INK, 0.8);
  }
  if (look.helmet) {
    g.beginPath();
    g.moveTo(hx - 9.4, hy - 1.6);
    g.quadraticCurveTo(hx - 9.0, hy - 10.6, hx + 0.4, hy - 10.8);
    g.quadraticCurveTo(hx + 9.0, hy - 10.2, hx + 9.2, hy - 1.6);
    g.closePath();
    fs(g, vgrad(g, hy - 11, hy - 1, [[0, shade(look.helmet, 0.25)], [1, look.helmet]]));
    rr(g, hx - 9.6, hy - 2.6, 22.4, 2.2, 1.1);
    fs(g, shade(look.helmet, -0.08));
  }
  if (look.headset) {
    line(g, [[hx - 2.6, hy - 8.4], [hx - 2.4, hy + 0.6]], "#2e3342", 1.4);
    ell(g, hx - 2.4, hy + 1.6, 2.0, 2.6);
    fs(g, "#2e3342");
    line(g, [[hx - 1.6, hy + 3.4], [hx + 3.4, hy + 5.6], [hx + 5.4, hy + 5.4]], "#2e3342", 0.9);
  }
}

function torsoSide(g: G, look: Look, p: Pose): number {
  const top = 21.6 + p.bob;
  const hem = hemOf(look, top);
  const k = look.kind;
  const body = k === "overalls" || k === "vest" ? look.shirt : look.top;
  torsoSidePath(g, top, hem, longTop(k) ? 0.8 : 0.2);
  fs(g, vgrad(g, top, hem, [[0, shade(body, 0.1)], [1, shade(body, -0.07)]]));
  if (k === "labcoat" || k === "jacket" || k === "uniform" || k === "cardigan") {
    g.beginPath();
    g.moveTo(17.8, top + 0.1);
    g.lineTo(20.6, top + 0.9);
    g.lineTo(20.2, top + 4.0);
    g.closePath();
    fs(g, look.shirt, null);
    line(g, [[20.3, top + 4.0], [20.9, hem - 0.4]], shade(body, -0.2), 0.7);
  }
  if (k === "overalls") {
    rr(g, 13.2, top + 3.6, 8.0, hem - top - 3.4, [2, 2, 1, 1]);
    fs(g, look.top);
    line(g, [[17.2, top + 3.8], [17.6, top + 0.3]], look.top, 1.6);
  } else if (k === "vest") {
    rr(g, 11.6, top + 0.8, 10.0, hem - top - 1.0, [2, 2, 1, 1]);
    fs(g, look.top, INK, 0.7);
    for (const y of [top + 5.4, top + 8.6]) line(g, [[11.8, y], [21.4, y]], look.trim, 1.3);
  } else if (k === "armor") {
    rr(g, 12.0, top + 1.2, 9.6, 8.6, [3, 3, 4, 4]);
    fs(g, vgrad(g, top, top + 10, [[0, shade(look.top, 0.35)], [1, shade(look.top, -0.1)]]), INK, 0.8);
    rr(g, 11.0, hem - 3.2, 11.0, 2.0, 1);
    fs(g, look.trim, INK, 0.6);
  } else if (k === "jacket" || k === "uniform") {
    line(g, [[11.4, hem - 2.6], [21.4, hem - 2.6]], shade(look.trim, -0.1), 0.9);
  } else if (k === "labcoat") {
    rr(g, 15.2, top + 9.6, 3.8, 3.0, 0.6);
    g.strokeStyle = shade(body, -0.18);
    g.lineWidth = 0.6;
    g.stroke();
  }
  return top;
}

function armSide(g: G, look: Look, p: Pose, top: number, front: boolean): void {
  const sleeve = look.kind === "overalls" || look.kind === "vest" ? look.shirt : look.top;
  const swing = (front ? -p.s : p.s) * 3.4;
  const sx = 16.2;
  const hx = 16.2 + swing;
  const hy = top + 10.6 - Math.abs(swing) * 0.15;
  capsule(g, sx, top + 2.8, hx, hy - 1.2, 3.7, front ? sleeve : shade(sleeve, -0.14));
  ell(g, hx, hy, 1.9, 1.9);
  fs(g, front ? look.gloves ?? look.skin : shade(look.gloves ?? look.skin, -0.12));
  if (front && look.hold === "staff") {
    line(g, [[hx + 1.4, top - 14], [hx + 1.4, top + 22]], INK, 2.6);
    line(g, [[hx + 1.4, top - 14], [hx + 1.4, top + 22]], "#8a6a3a", 1.4);
    g.beginPath();
    g.moveTo(hx + 1.4, top - 19.5);
    g.lineTo(hx + 3.8, top - 14.2);
    g.lineTo(hx - 1.0, top - 14.2);
    g.closePath();
    fs(g, "#ffd166", INK, 0.7);
  }
}

/**
 * Draw one human frame at (0,0)..(32,48).
 * @param phase walk-cycle phase 0..1, or null when standing.
 */
export function drawHuman(g: G, look: Look, dir: Dir, phase: number | null, blink = false): void {
  const p = pose(phase);
  shadow(g, 16, 45.2, 9.6, 3.2, 0.3);
  if (dir === "left") {
    g.save();
    g.translate(FW, 0);
    g.scale(-1, 1);
    drawHuman(g, look, "right", phase, blink);
    g.restore();
    return;
  }
  const hy = 13.4 + p.bob * 1.1;
  if (dir === "down") {
    hairBackDown(g, look, 16, hy);
    legsFront(g, look, p, false);
    const { top } = torsoDown(g, look, p, false);
    armsFront(g, look, p, top, false);
    headDown(g, look, hy, blink);
  } else if (dir === "up") {
    legsFront(g, look, p, true);
    const { top } = torsoDown(g, look, p, true);
    armsFront(g, look, p, top, true);
    headUp(g, look, hy);
    hairBackUp(g, look);
    if (look.style === "long" || look.style === "bob" || look.style === "hijab") {
      // long hair falls over the back of the coat
    }
  } else {
    const topGuess = 21.6 + p.bob;
    armSide(g, look, p, topGuess, false);
    legsSide(g, look, p);
    const top = torsoSide(g, look, p);
    armSide(g, look, p, top, true);
    headSide(g, look, hy, blink);
  }
}

// ---------------------------------------------------------------- specials

/** Polly the thermocycler robot. frame 0/1: LED on/off; frame 2: blink. */
export function drawPolly(g: G, frame: number): void {
  const bob = frame === 1 ? -0.6 : 0;
  shadow(g, 16, 45, 10, 3, 0.3);
  // wheels + base
  for (const x of [10, 22]) {
    ell(g, x, 42.4, 3.0, 3.0);
    fs(g, "#2b3346");
    ell(g, x, 42.4, 1.1, 1.1);
    fs(g, "#8b97ad", null);
  }
  rr(g, 7.5, 36.4 + bob, 17, 5.2, 2.4);
  fs(g, "#4a5570");
  // body
  rr(g, 5.4, 17.6 + bob, 21.2, 20.2, 4.2);
  fs(g, vgrad(g, 17, 38, [[0, "#f6f8fb"], [1, "#d6dee8"]]));
  rr(g, 5.4, 33.0 + bob, 21.2, 2.4, 0);
  g.fillStyle = "#ff8c69";
  g.fill();
  // face screen
  rr(g, 8.2, 20.6 + bob, 15.6, 9.8, 3);
  fs(g, "#16233a");
  if (frame === 2) {
    for (const x of [12.6, 19.4]) line(g, [[x - 1.6, 25.0 + bob], [x + 1.6, 25.0 + bob]], "#5ad1c8", 1.1);
  } else {
    for (const x of [12.6, 19.4]) {
      g.beginPath();
      g.arc(x, 26.0 + bob, 1.9, Math.PI * 1.1, Math.PI * 1.9);
      g.strokeStyle = "#5ad1c8";
      g.lineWidth = 1.2;
      g.stroke();
    }
  }
  ell(g, 10.6, 28.0 + bob, 1.3, 0.7);
  g.fillStyle = "rgba(255,140,105,0.6)";
  g.fill();
  ell(g, 21.4, 28.0 + bob, 1.3, 0.7);
  g.fill();
  // little cycle display
  rr(g, 12.0, 31.2 + bob, 8.0, 1.6, 0.8);
  g.fillStyle = "#ff8c69";
  g.fill();
  // heated lid
  rr(g, 4.2, 12.6 + bob, 23.6, 6.4, 3.2);
  fs(g, vgrad(g, 12, 19, [[0, "#ffb196"], [1, "#ff8c69"]]));
  rr(g, 12.0, 11.0 + bob, 8.0, 2.4, 1.2);
  fs(g, "#d86a4c");
  // antenna
  line(g, [[16, 11 + bob], [16, 6 + bob]], INK, 1.0);
  ell(g, 16, 5.2 + bob, 1.8, 1.8);
  fs(g, frame === 1 ? "#7d8aa3" : "#7bd389");
  if (frame !== 1) {
    ell(g, 16, 5.2 + bob, 3.6, 3.6);
    g.fillStyle = "rgba(123,211,137,0.25)";
    g.fill();
  }
  // arms holding an 8-tube PCR strip
  capsule(g, 5.8, 24 + bob, 3.0, 30 + bob, 2.6, "#c9d3df");
  capsule(g, 26.2, 24 + bob, 29.0, 29 + bob, 2.6, "#c9d3df");
  rr(g, 25.4, 25.4 + bob, 6.0, 2.2, 0.8);
  fs(g, "#f2f6fa", INK, 0.6);
  for (let i = 0; i < 3; i++) {
    ell(g, 26.6 + i * 1.8, 28.6 + bob, 0.7, 1.2);
    fs(g, "#ffd166", INK, 0.4);
  }
}

/** The Oracle of Dispersion: a hooded, floating figure holding a glowing orb. */
export function drawOracle(g: G, frame: number): void {
  const bob = [0, -0.8, -1.4, -0.8][frame % 4]!;
  shadow(g, 16, 45, 8, 2.6, 0.22);
  // robe
  g.beginPath();
  g.moveTo(10.0, 20 + bob);
  g.quadraticCurveTo(16, 16.6 + bob, 22.0, 20 + bob);
  g.quadraticCurveTo(26.4, 32 + bob, 27.0, 41.6 + bob);
  g.quadraticCurveTo(24.0, 43.4 + bob, 21.4, 41.8 + bob);
  g.quadraticCurveTo(18.8, 43.8 + bob, 16, 41.8 + bob);
  g.quadraticCurveTo(13.2, 43.8 + bob, 10.6, 41.8 + bob);
  g.quadraticCurveTo(8.0, 43.4 + bob, 5.0, 41.6 + bob);
  g.quadraticCurveTo(5.6, 32 + bob, 10.0, 20 + bob);
  g.closePath();
  fs(g, vgrad(g, 17, 43, [[0, "#9a76e8"], [1, "#4b2f8f"]]));
  const r = [[9, 30], [21, 27], [13, 36], [23, 37], [17, 33], [8, 39], [19, 40]];
  for (const [x, y] of r) {
    ell(g, x!, y! + bob, 0.45, 0.45);
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.fill();
  }
  // hood
  g.beginPath();
  g.moveTo(6.6, 22 + bob);
  g.quadraticCurveTo(6.0, 4.6 + bob, 16, 4.0 + bob);
  g.quadraticCurveTo(26.0, 4.6 + bob, 25.4, 22 + bob);
  g.quadraticCurveTo(16, 25.6 + bob, 6.6, 22 + bob);
  g.closePath();
  fs(g, vgrad(g, 4, 24, [[0, "#b394f2"], [1, "#6a49b8"]]));
  ell(g, 16, 15.4 + bob, 6.2, 6.6);
  fs(g, "#1a1233", null);
  for (const x of [13.4, 18.6]) {
    ell(g, x, 15.4 + bob, 1.2, 0.8);
    g.fillStyle = "#e4d7ff";
    g.fill();
    ell(g, x, 15.4 + bob, 2.6, 1.8);
    g.fillStyle = "rgba(200,180,255,0.35)";
    g.fill();
  }
  // orb in the hands
  const glow = g.createRadialGradient(16, 30 + bob, 0, 16, 30 + bob, 7);
  glow.addColorStop(0, "rgba(240,230,255,0.95)");
  glow.addColorStop(0.45, "rgba(178,141,255,0.55)");
  glow.addColorStop(1, "rgba(178,141,255,0)");
  g.fillStyle = glow;
  g.fillRect(8, 22 + bob, 16, 16);
  ell(g, 16, 30 + bob, 3.6, 3.6);
  fs(g, "rgba(236,226,255,0.9)", "#5b3fa3", 0.8);
  // a bell curve on the orb
  g.beginPath();
  for (let i = 0; i <= 12; i++) {
    const x = 13.2 + (i / 12) * 5.6;
    const z = (i - 6) / 2.4;
    const y = 31.6 + bob - Math.exp(-z * z / 2) * 3.0;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.strokeStyle = "#5b3fa3";
  g.lineWidth = 0.6;
  g.stroke();
  for (const sx of [-1, 1]) {
    ell(g, 16 + sx * 4.4, 31 + bob, 2.0, 1.6);
    fs(g, "#7a58c9");
  }
}

/** Draw a human onto an offscreen canvas and turn it into a flickering hologram. */
export function drawHologram(g: G, look: Look, dir: Dir, frame: number): void {
  const res = 3;
  const [c, h] = makeCanvas(FW, FH, res);
  drawHuman(h, look, dir, null, frame === 2);
  h.save();
  h.setTransform(1, 0, 0, 1, 0, 0);
  h.globalCompositeOperation = "source-atop";
  h.fillStyle = "rgba(90,209,200,0.62)";
  h.fillRect(0, 0, c.width, c.height);
  h.fillStyle = "rgba(255,255,255,0.22)";
  for (let y = (frame % 2) * res; y < c.height; y += res * 2) h.fillRect(0, y, c.width, res * 0.6);
  h.restore();
  g.save();
  g.globalAlpha = frame === 1 ? 0.62 : 0.8;
  g.drawImage(c, 0, 0, FW, FH);
  g.restore();
}

// ---------------------------------------------------------------- sheets & portraits

export const DIRS: Dir[] = ["down", "left", "right", "up"];
export const WALK_FRAMES = 8;
/** Columns per direction row: 0 idle, 1 blink, 2.. walk phases. */
export const COLS_WALKER = 2 + WALK_FRAMES;

export type CharSpec =
  | { kind: "human"; look: Look; walker: boolean }
  | { kind: "polly" }
  | { kind: "oracle" }
  | { kind: "wardens"; look: Look }
  | { kind: "hologram"; look: Look };

/** Paint a sprite sheet. Humans: 4 rows (DIRS) × cols; specials: 1 row of 4 idle frames. */
export function paintSheet(spec: CharSpec): { canvas: HTMLCanvasElement; cols: number; rows: number; fw: number; fh: number } {
  if (spec.kind === "human") {
    const cols = spec.walker ? COLS_WALKER : 2;
    const [c, g] = makeCanvas(FW * cols, FH * 4);
    DIRS.forEach((dir, row) => {
      for (let col = 0; col < cols; col++) {
        g.save();
        g.translate(col * FW, row * FH);
        g.beginPath();
        g.rect(0, 0, FW, FH);
        g.clip();
        const phase = col >= 2 ? (col - 2) / WALK_FRAMES : null;
        drawHuman(g, spec.look, dir, phase, col === 1);
        g.restore();
      }
    });
    return { canvas: c, cols, rows: 4, fw: FW, fh: FH };
  }
  const fw = spec.kind === "wardens" ? FW * 2 : FW;
  const [c, g] = makeCanvas(fw * 4, FH);
  for (let f = 0; f < 4; f++) {
    g.save();
    g.translate(f * fw, 0);
    g.beginPath();
    g.rect(0, 0, fw, FH);
    g.clip();
    if (spec.kind === "polly") drawPolly(g, f === 3 ? 2 : f % 2);
    else if (spec.kind === "oracle") drawOracle(g, f);
    else if (spec.kind === "hologram") drawHologram(g, spec.look, "down", f);
    else {
      drawHuman(g, spec.look, "down", null, f === 3);
      g.translate(FW, 0);
      g.save();
      g.translate(FW, 0);
      g.scale(-1, 1);
      drawHuman(g, spec.look, "down", null, f === 1);
      g.restore();
    }
    g.restore();
  }
  return { canvas: c, cols: 4, rows: 1, fw, fh: FH };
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

const portraitCache = new Map<string, string>();

/** Whole figure seen from one side (data URL), for the character editor's preview. */
export function figure(look: Look, dir: Dir): string {
  const key = `fig|${dir}|${JSON.stringify(look)}`;
  const hit = portraitCache.get(key);
  if (hit) return hit;
  const [c, g] = makeCanvas(FW, FH, 4);
  drawHuman(g, look, dir, null);
  const url = c.toDataURL("image/png");
  portraitCache.set(key, url);
  return url;
}

/** Head-and-shoulders portrait (data URL) for the dialogue box. */
export function portrait(id: string, bg: string): string {
  const key = `${id}|${bg}`;
  const hit = portraitCache.get(key);
  if (hit) return hit;
  const S = 4;
  const [c, g] = makeCanvas(28, 28, S);
  const grd = g.createRadialGradient(14, 10, 2, 14, 14, 22);
  grd.addColorStop(0, shade(bg, 0.35));
  grd.addColorStop(1, shade(bg, -0.35));
  g.fillStyle = grd;
  g.fillRect(0, 0, 28, 28);
  g.save();
  if (id === "lumen") {
    paintLumenFace(g);
  } else if (id === "wardens") {
    g.translate(-8, 3);
    g.scale(0.82, 0.82);
    drawHuman(g, NPC_LOOKS.warden!, "down", null);
    g.translate(22, 0);
    drawHuman(g, NPC_LOOKS.warden!, "right", null);
  } else {
    const av = avatarLook(id);
    const spec: CharSpec = av ? { kind: "human", look: av, walker: false } : specFor(id) ?? { kind: "human", look: PLAYER_LOOK, walker: false };
    g.translate(-2, 2);
    if (spec.kind === "polly") {
      g.translate(0, -9);
      drawPolly(g, 0);
    }
    else if (spec.kind === "oracle") {
      g.translate(0, 4);
      drawOracle(g, 0);
    } else if (spec.kind === "hologram") drawHologram(g, spec.look, "down", 0);
    else if (spec.kind === "human") drawHuman(g, spec.look, "down", null);
  }
  g.restore();
  const url = c.toDataURL("image/png");
  portraitCache.set(key, url);
  return url;
}

function paintLumenFace(g: G): void {
  rr(g, 2, 4, 24, 22, 4);
  fs(g, vgrad(g, 4, 26, [[0, "#f6f8fb"], [1, "#d4dce7"]]));
  rr(g, 5, 7, 18, 12, 2.4);
  fs(g, "#101a30");
  const glow = g.createRadialGradient(14, 13, 0, 14, 13, 6);
  glow.addColorStop(0, "rgba(220,210,255,1)");
  glow.addColorStop(0.5, "rgba(155,140,255,0.7)");
  glow.addColorStop(1, "rgba(155,140,255,0)");
  g.fillStyle = glow;
  g.fillRect(6, 7, 16, 12);
  ell(g, 14, 13, 2.2, 2.2);
  g.fillStyle = "#ffffff";
  g.fill();
  const cols = ["#7bd389", "#6ec6ff", "#ffd166", "#ff8c69"];
  cols.forEach((col, i) => {
    rr(g, 6 + i * 4.4, 21.4, 3.6, 1.8, 0.9);
    g.fillStyle = col;
    g.fill();
  });
  void rgba;
}
