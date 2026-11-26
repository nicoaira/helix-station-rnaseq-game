/**
 * Dialogue portraits (ADR-0011): large head-and-shoulders busts in the style
 * of Fields of Mistria — big shaded eyes, hair with a shine band, outfits
 * matching the walking sprite — painted at 64 × 64 art pixels from the same
 * `Look` as the sprite, so custom avatars get a portrait too.
 *
 * `portraitFrames(id)` gives one data URL per state: mouth closed / half /
 * open, and blink. `ui/Portrait.tsx` cycles the mouth while the dialogue text
 * is crawling. Show them with `image-rendering: pixelated`.
 */
import { customLook, DEFAULT_CUSTOM, isCustomAvatar, NPC_LOOKS, type HairStyle, type Look } from "./characters";
import { col, INK, mixC, Pix, ramp, shift, type Ramp } from "./pixel";

/** Portrait size in art pixels. */
export const PORTRAIT_W = 64;
export const PORTRAIT_H = 64;

export interface PortraitFrames {
  /** Mouth closed, eyes open. */
  closed: string;
  /** Mouth half open. */
  half: string;
  /** Mouth open. */
  open: string;
  /** Mouth closed, eyes shut. */
  blink: string;
  /** Happy: ^‿^ eyes and a smile (shown after a right answer). */
  happy: string;
  /** Happy and talking. */
  happyOpen: string;
}

type Mouth = "closed" | "half" | "open";
export type Mood = "neutral" | "happy";

/** Mood of the portrait being painted (set only by `paintMood`): happy = ^‿^ eyes and a smile. */
let MOOD: Mood = "neutral";

const K = col;
const W = PORTRAIT_W;
const H = PORTRAIT_H;
const CX = 32;

/** Eye colours of the named characters (everyone else: warm brown). */
const EYES: Record<string, string> = {
  vega: "#4f7aa8",
  liga: "#5b4a8a",
  phred: "#5a3a26",
  salma: "#7a5a2a",
  nav: "#3f8a6a",
  cutter: "#6b4630",
  haste: "#4a5f7a",
  archivist: "#5f7a8a",
  player: "#3f6f9f",
  warden: "#6b4630",
};

// ---------------------------------------------------------------- masks

class Mask {
  readonly m = new Uint8Array(W * H);
  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < W && y < H && this.m[y * W + x] === 1;
  }
  set(x: number, y: number, v = 1): void {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < W && y < H) this.m[y * W + x] = v;
  }
  ell(cx: number, cy: number, rx: number, ry: number, v = 1): this {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, v);
      }
    return this;
  }
  rect(x: number, y: number, w: number, h: number, v = 1): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, v);
    return this;
  }
  /** Even-odd polygon fill (pixel centres). */
  poly(pts: Array<[number, number]>, v = 1): this {
    const ys = pts.map((p) => p[1]);
    const xs = pts.map((p) => p[0]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        const px = x + 0.5;
        const py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i]!;
          const [xj, yj] = pts[j]!;
          if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, v);
      }
    return this;
  }
  /** Remove every pixel of `o`. */
  minus(o: Mask): this {
    for (let i = 0; i < this.m.length; i++) if (o.m[i]) this.m[i] = 0;
    return this;
  }
  keep(fn: (x: number, y: number) => boolean): this {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.m[y * W + x] && !fn(x, y)) this.m[y * W + x] = 0;
    return this;
  }
}

// ---------------------------------------------------------------- face geometry

const FACE_TOP = 13;
const CHIN = 47;
/** Half width of the face at row y (0 outside the face). */
function hw(y: number): number {
  if (y < FACE_TOP || y > CHIN) return 0;
  if (y <= 31) return 13.6 * Math.sqrt(Math.max(0, 1 - ((31 - y) / 18.5) ** 2));
  const t = (y - 31) / (CHIN - 31);
  return 13.6 - 9.4 * Math.pow(t, 1.7);
}

function faceMask(): Mask {
  const m = new Mask();
  for (let y = FACE_TOP; y <= CHIN; y++) {
    const h = hw(y);
    for (let x = Math.round(CX - h); x < Math.round(CX + h); x++) m.set(x, y);
  }
  return m;
}

// ---------------------------------------------------------------- hair shapes

interface HairShape {
  /** Hair behind the head and shoulders. */
  back: Mask;
  /** Hair over the forehead and the sides of the face. */
  front: Mask;
  /** Ears visible? */
  ears: boolean;
}

/** Jagged fringe edge: y of the fringe's lower edge at column x. */
function fringe(x: number, base: number, tips: number, period = 4, phase = 0): number {
  const k = ((x + phase) % period + period) % period;
  return base + (k < period / 2 ? tips : 0) + (k === 0 ? 1 : 0);
}

function hairShape(style: HairStyle): HairShape {
  const back = new Mask();
  const front = new Mask();
  let ears = true;
  const crown = (rx: number, ry: number, cy = 25) => front.ell(CX, cy, rx, ry);
  switch (style) {
    case "short":
      crown(16.5, 14.5, 24);
      front.keep((x, y) => y < fringe(x, 22, 3, 5, 1) || ((x < 19 || x > 44) && y < 33));
      break;
    case "bob":
      back.ell(CX, 27, 19, 17).rect(13, 27, 38, 18);
      crown(17.5, 15, 24);
      front.rect(13, 24, 7, 21).rect(44, 24, 7, 21);
      front.keep((x, y) => y < 25 + (x % 3 === 0 ? 1 : 0) || x < 20 || x > 43);
      front.keep((x, y) => !(y > 42 && (x === 13 || x === 50)));
      ears = false;
      break;
    case "long":
      back.ell(CX, 27, 19, 17).rect(13, 27, 38, 37);
      crown(17.5, 15, 24);
      // swept bangs parted at the centre, long side locks over the shoulders
      front.keep((x, y) => y < 18 + Math.abs(x - CX) * 0.45 || x < 20 || x > 43);
      front.poly([[13, 24], [20, 24], [21, 40], [19, 60], [12, 60]]).poly([[43, 24], [51, 24], [52, 60], [45, 60], [43, 40]]);
      ears = false;
      break;
    case "bun":
      front.ell(CX, 25, 15.5, 13.5);
      front.keep((x, y) => y < 18 - (x > CX ? (x - CX) * 0.15 : 0) + (x < 26 ? 3 : 0) || ((x < 19 || x > 44) && y < 30));
      front.ell(CX, 9, 7.5, 6);
      front.rect(CX - 3, 13, 6, 3);
      break;
    case "ponytail":
      back.poly([[42, 20], [50, 22], [53, 36], [51, 52], [46, 60], [44, 48], [46, 34]]);
      crown(16.5, 14.5, 24);
      front.keep((x, y) => y < 20 + Math.max(0, (CX + 6 - x) * 0.35) + (x % 4 === 0 ? 1 : 0) || ((x < 19 || x > 44) && y < 31));
      front.ell(45, 17, 3.5, 3);
      break;
    case "curly":
      back.ell(CX, 27, 22, 19);
      for (let a = 0; a < 16; a++) {
        const t = (a / 16) * Math.PI * 2;
        back.ell(CX + Math.cos(t) * 20, 26 + Math.sin(t) * 17, 5, 5);
      }
      back.keep((_x, y) => y < 46);
      crown(17.5, 14, 23);
      for (let i = 0; i < 7; i++) front.ell(20 + i * 4, 22 + (i % 2), 3.2, 3.2);
      front.keep((x, y) => y < 26 || x < 19 || x > 44);
      ears = false;
      break;
    case "buzz":
      crown(15, 13, 25);
      front.keep((x, y) => y < 18 + (x < 21 || x > 42 ? 8 : 0));
      break;
    case "spiky":
      crown(16.5, 14.5, 24);
      for (const [x, h] of [[18, 10], [24, 14], [30, 15], [36, 13], [42, 12], [47, 8]] as const) front.poly([[x - 4, 16], [x + 1, 16 - h], [x + 4, 16]]);
      front.keep((x, y) => y < fringe(x, 22, 4, 6, 2) || ((x < 19 || x > 44) && y < 31));
      for (const x of [21, 27, 33, 39]) front.poly([[x - 2, 22], [x + 3, 22], [x - 1, 28]]);
      break;
    case "bald":
      front.ell(18, 31, 3, 4).ell(46, 31, 3, 4);
      break;
    case "hijab":
      front.ell(CX, 28, 20, 20);
      front.poly([[16, 38], [48, 38], [56, 64], [8, 64]]);
      ears = false;
      break;
  }
  return { back, front, ears };
}

// ---------------------------------------------------------------- painting helpers

/** Paint a mask with a ramp: shadow at the bottom and right, a shine band at the top-left. */
function paintHair(p: Pix, m: Mask, R: Ramp, opts: { shine?: boolean; strands?: boolean; cy?: number } = {}): void {
  const cy = opts.cy ?? 24;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!m.has(x, y)) continue;
      let c = R.b;
      const below = !m.has(x, y + 1);
      const below2 = !m.has(x, y + 2);
      if (x > CX + 9 || below) c = R.s;
      if (below && x > CX + 4) c = R.d;
      else if (below2 && !below) c = x > CX ? R.s : c;
      if (!m.has(x - 1, y) || !m.has(x, y - 1)) c = x < CX ? R.l : c;
      if (opts.shine) {
        const d = Math.hypot((x - CX + 4) / 1.15, y - cy);
        const a = Math.atan2(y - cy, x - CX);
        if (d > 9 && d < 12 && a < -0.6 && a > -2.6) c = (x + y) % 3 === 0 ? R.h : R.l;
      }
      p.px(x, y, c);
    }
  if (opts.strands) {
    for (let x = 18; x < 47; x += 5)
      for (let y = 0; y < H; y++) if (m.has(x, y) && !m.has(x, y + 1)) for (let k = 1; k <= 4; k++) if (m.has(x, y - k)) p.px(x + (k > 2 ? -1 : 0), y - k, R.s);
    // strands sweeping from the crown over the head, fanning out (skipping the shine band)
    for (const o of [-11, -5, 3, 9]) {
      for (let t = 0; t <= 1; t += 0.08) {
        const x = Math.round(CX + o * (0.35 + 0.65 * t) + (o < 0 ? -1 : 1) * t * 2);
        const y = Math.round(cy - 10 + t * 12);
        if (!m.has(x, y) || !m.has(x, y + 2)) continue;
        const d = Math.hypot((x - CX + 4) / 1.15, y - cy);
        if (d > 8.5 && d < 12.5 && x < CX) continue;
        p.px(x, y, x > CX + 6 ? R.d : R.s);
      }
    }
  }
}

function eye(p: Pix, x0: number, y0: number, flip: boolean, iris: Ramp, lashes: boolean, blink: boolean, skin: Ramp): void {
  const X = (i: number) => (flip ? x0 + 6 - i : x0 + i);
  const lash = K("#2a1c26");
  if (MOOD === "happy") {
    // a smiling eye: a closed arc bowed upwards, with a soft cheek below
    for (const [i, dy] of [[0, 5], [1, 4], [2, 3], [3, 3], [4, 3], [5, 4], [6, 5]] as const) p.px(X(i), y0 + dy, lash);
    p.px(X(-1), y0 + 5, lash);
    if (lashes) p.px(X(-1), y0 + 4, lash).px(X(-2), y0 + 3, lash);
    for (let i = 1; i <= 5; i++) p.px(X(i), y0 + 6, skin.l);
    return;
  }
  if (blink) {
    for (let i = 0; i < 7; i++) p.px(X(i), y0 + 5 + (i === 0 || i === 6 ? -1 : 0), lash);
    p.px(X(-1), y0 + 3, lash);
    if (lashes) p.px(X(-1), y0 + 2, lash);
    p.px(X(2), y0 + 6, skin.s).px(X(3), y0 + 6, skin.s);
    return;
  }
  // sclera: an almond, its corners rounded off and shaded under the lid
  const white = K("#fbfaf6");
  const whiteS = K("#dfe0ea");
  for (let j = 1; j <= 6; j++)
    for (let i = 0; i <= 6; i++) if (!((j === 1 || j === 6) && (i === 0 || i === 6))) p.px(X(i), y0 + j, j === 1 ? whiteS : white);
  // iris: 4 wide and 6 tall, dark under the lash, lighter towards the bottom, with a dark rim
  const rim = mixC(iris.d, K("#1a1018"), 0.45);
  for (let j = 1; j <= 6; j++)
    for (let i = 2; i <= 5; i++) {
      if (j === 6 && (i === 2 || i === 5)) continue;
      const edge = i === 2 || i === 5;
      p.px(X(i), y0 + j, j <= 2 ? iris.d : edge ? iris.s : j >= 5 ? iris.l : iris.b);
    }
  p.px(X(3), y0 + 6, iris.h).px(X(4), y0 + 6, iris.l);
  p.rect(Math.min(X(3), X(4)), y0 + 3, 2, 2, mixC(iris.d, K("#1a1018"), 0.65));
  p.px(X(2), y0 + 5, rim).px(X(5), y0 + 5, rim);
  // catch-lights: a big one top-left, a small one bottom-right
  p.px(X(2), y0 + 2, K("#ffffff")).px(X(3), y0 + 2, K("#ffffff")).px(X(2), y0 + 3, K("#ffffff"));
  p.px(X(5), y0 + 5, K("#ffffff"));
  // upper lash line: thick, curving down at the outer corner
  for (let i = 0; i <= 6; i++) p.px(X(i), y0, lash);
  p.px(X(-1), y0 + 1, lash);
  p.px(X(0), y0 + 1, lash);
  p.px(X(6), y0 + 1, mixC(lash, white, 0.45));
  if (lashes) {
    p.px(X(-1), y0, lash).px(X(-2), y0 - 1, lash).px(X(0), y0 - 1, lash);
    p.px(X(-2), y0 + 1, lash);
  }
  // lower lid: a soft line, darker at the outer corner
  p.px(X(0), y0 + 6, mixC(skin.s, lash, 0.25));
  for (let i = 1; i <= 5; i++) p.px(X(i), y0 + 7, skin.s);
}

function mouth(p: Pix, state: Mouth, skin: Ramp, cy = 42): void {
  const line = mixC(K("#7a3440"), skin.d, 0.3);
  const inside = K("#5a1f2c");
  const tongue = K("#e07884");
  if (MOOD === "happy") {
    // a wide smile; talking opens it into a laugh
    const open = state !== "closed";
    p.px(CX - 4, cy - 2, line).px(CX + 3, cy - 2, line);
    p.px(CX - 3, cy - 1, line).px(CX + 2, cy - 1, line);
    if (open) {
      p.hl(CX - 2, CX + 1, cy - 1, K("#fbfaf6"));
      p.hl(CX - 2, CX + 1, cy, inside);
      if (state === "open") p.hl(CX - 1, CX, cy + 1, tongue);
      p.hl(CX - 1, CX, cy + (state === "open" ? 2 : 1), line);
      p.px(CX - 2, cy + 1, line).px(CX + 1, cy + 1, line);
    } else p.hl(CX - 2, CX + 1, cy, line);
    return;
  }
  if (state === "closed") {
    p.hl(CX - 2, CX + 1, cy, line);
    p.px(CX - 3, cy - 1, line).px(CX + 2, cy - 1, line);
    p.hl(CX - 1, CX, cy + 1, skin.s);
  } else if (state === "half") {
    p.hl(CX - 2, CX + 1, cy - 1, line);
    p.hl(CX - 2, CX + 1, cy, inside);
    p.hl(CX - 1, CX, cy + 1, line);
    p.px(CX - 3, cy - 1, line).px(CX + 2, cy - 1, line);
  } else {
    p.hl(CX - 3, CX + 2, cy - 2, line);
    p.hl(CX - 3, CX + 2, cy - 1, K("#fbfaf6"));
    p.px(CX - 4, cy - 1, line).px(CX + 3, cy - 1, line);
    p.hl(CX - 3, CX + 2, cy, inside);
    p.hl(CX - 3, CX + 2, cy + 1, inside);
    p.hl(CX - 1, CX + 1, cy + 1, tongue);
    p.px(CX - 4, cy, line).px(CX + 3, cy, line);
    p.hl(CX - 2, CX + 1, cy + 2, line);
  }
}

// ---------------------------------------------------------------- outfits

function body(p: Pix, look: Look, skin: Ramp): void {
  const T = ramp(look.top);
  const I = ramp(look.shirt);
  const Rr = ramp(look.trim);
  const k = look.kind;
  // neck
  p.rect(CX - 5, 42, 10, 12, skin.b);
  p.rect(CX - 5, 42, 10, 4, skin.s);
  p.vl(CX + 4, 42, 53, skin.s);
  // shoulders and chest
  const sh = new Mask();
  sh.poly([[CX - 9, 49], [CX + 9, 49], [CX + 20, 52], [CX + 25, 55], [CX + 28, 59], [CX + 29, 64], [CX - 29, 64], [CX - 28, 59], [CX - 25, 55], [CX - 20, 52]]);
  const base = k === "overalls" || k === "vest" ? I : T;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!sh.has(x, y)) continue;
      let c = base.b;
      if (x > CX + 16) c = base.s;
      if (!sh.has(x, y - 1) && x < CX) c = base.l;
      if (x > CX + 23) c = base.d;
      p.px(x, y, c);
    }
  // arm creases and a couple of folds pulling from the shoulders
  p.line(CX - 19, 56, CX - 21, 63, base.s);
  p.line(CX + 19, 56, CX + 21, 63, base.d);
  // the head casts a soft shadow on the collar
  for (let x = CX - 8; x <= CX + 8; x++) if (sh.has(x, 50)) p.px(x, 50, base.s);
  switch (k) {
    case "labcoat":
    case "jacket":
    case "cardigan": {
      // open V showing the shirt, lapels in the trim colour
      const v = new Mask().poly([[CX - 7, 49], [CX + 7, 49], [CX, 64]]);
      for (let y = 49; y < H; y++) for (let x = CX - 8; x <= CX + 8; x++) if (v.has(x, y)) p.px(x, y, x > CX + 2 ? I.s : I.b);
      if (k !== "cardigan") {
        p.line(CX - 8, 49, CX - 1, 63, Rr.b);
        p.line(CX - 9, 50, CX - 2, 63, Rr.s);
        p.line(CX + 8, 49, CX + 1, 63, Rr.s);
        p.line(CX + 9, 50, CX + 2, 63, Rr.d);
      } else {
        p.line(CX - 7, 49, CX - 1, 63, T.d);
        p.line(CX + 7, 49, CX + 1, 63, T.d);
        for (const y of [56, 60]) p.px(CX - 2, y, Rr.l).px(CX + 1, y, Rr.l);
      }
      if (k === "labcoat") {
        // breast pocket with a pen
        p.frame(CX + 10, 57, 6, 5, T.s);
        p.vl(CX + 12, 54, 57, K("#3f7fd1"));
        p.px(CX + 12, 54, K("#cfe3ff"));
      }
      if (k === "jacket") {
        p.hl(CX - 5, CX - 2, 49, K("#fbfaf6"));
        p.hl(CX + 1, CX + 4, 49, K("#fbfaf6"));
      }
      break;
    }
    case "overalls": {
      const bib = ramp(look.top);
      p.rect(CX - 9, 56, 18, 8, bib.b);
      p.vl(CX + 8, 56, 63, bib.s);
      p.hl(CX - 9, CX + 8, 56, bib.l);
      for (const x of [CX - 9, CX + 6]) {
        p.line(x, 56, x - (x < CX ? 4 : -4), 49, bib.b);
        p.line(x + 1, 56, x + 1 - (x < CX ? 4 : -4), 49, bib.s);
      }
      p.px(CX - 7, 58, Rr.h).px(CX + 6, 58, Rr.h);
      p.frame(CX - 3, 59, 6, 4, bib.s);
      break;
    }
    case "vest": {
      const v = ramp(look.top);
      const m = new Mask().poly([[CX - 22, 52], [CX - 6, 50], [CX - 4, 64], [CX - 26, 64]]).poly([[CX + 22, 52], [CX + 6, 50], [CX + 4, 64], [CX + 26, 64]]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m.has(x, y)) p.px(x, y, x > CX + 14 ? v.s : v.b);
      p.hl(CX - 24, CX - 5, 59, Rr.b);
      p.hl(CX + 5, CX + 24, 59, Rr.b);
      p.hl(CX - 24, CX - 5, 60, Rr.s);
      p.hl(CX + 5, CX + 24, 60, Rr.s);
      break;
    }
    case "uniform":
      p.rect(CX - 7, 48, 14, 3, Rr.b);
      p.hl(CX - 7, CX + 6, 48, Rr.l);
      p.vl(CX - 1, 51, 63, T.d);
      for (const y of [54, 58, 62]) p.px(CX + 1, y, Rr.l);
      p.rect(CX - 26, 53, 9, 2, Rr.b);
      p.rect(CX + 17, 53, 9, 2, Rr.s);
      break;
    case "armor":
      p.ell(CX - 21, 55, 8, 5, T.l);
      p.ell(CX + 21, 55, 8, 5, T.b);
      p.hl(CX - 28, CX - 14, 59, Rr.s);
      p.hl(CX + 14, CX + 28, 59, Rr.d);
      p.rect(CX - 10, 52, 20, 12, T.b);
      p.frame(CX - 10, 52, 20, 12, Rr.s);
      p.ell(CX, 58, 3, 3, Rr.l);
      break;
  }
}

// ---------------------------------------------------------------- humans

function humanPortrait(look: Look, id: string, state: Mouth, blink: boolean): Pix {
  const p = new Pix(W, H);
  const skin = ramp(look.skin);
  const hairR = ramp(look.hair);
  const iris = ramp(EYES[id] ?? "#7a4a30");
  const shape = hairShape(look.style);
  const face = faceMask();

  // hair behind everything
  paintHair(p, shape.back, hairR, { shine: false });
  body(p, look, skin);
  if (look.style === "hijab") {
    // the scarf wraps the neck and drapes over the shoulders
    paintHair(p, shape.front, hairR, { shine: true, cy: 22 });
  }
  // ears
  if (shape.ears) {
    p.ell(CX - 14, 32, 2.5, 3.5, skin.b);
    p.ell(CX + 14, 32, 2.5, 3.5, skin.s);
    p.px(CX - 14, 32, skin.s).px(CX + 14, 32, skin.d);
  }
  // face with shading: right side and under the fringe
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!face.has(x, y)) continue;
      let c = skin.b;
      const fromRight = CX + hw(y) - x;
      const fromLeft = x - (CX - hw(y));
      if (fromRight <= 2) c = skin.s;
      else if (fromRight <= 4 && (x + y) % 2 === 0 && y > 26) c = skin.s;
      if (fromLeft <= 1.5 && y > 24 && y < 42) c = skin.l;
      if (y >= CHIN - 2 && Math.abs(x - CX) < hw(y) - 1) c = x > CX ? skin.s : skin.b;
      p.px(x, y, c);
    }
  // chin shadow on the neck
  for (let x = CX - 4; x <= CX + 4; x++) p.px(x, CHIN + 1, skin.d);
  if (look.style !== "hijab") {
    // hair shadow on the forehead
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (shape.front.has(x, y) && face.has(x, y + 1) && !shape.front.has(x, y + 1)) p.px(x, y + 1, skin.s);
  }

  // features
  const eyeY = 29;
  eye(p, CX - 11, eyeY, false, iris, look.face === "lashes", blink, skin);
  eye(p, CX + 4, eyeY, true, iris, look.face === "lashes", blink, skin);
  const brow = mixC(shift(look.hair, -0.2), skin.d, look.face === "brows" ? 0.1 : 0.35);
  const browW = look.face === "brows" ? 2 : 1;
  for (let i = 0; i < 6; i++) {
    const yy = eyeY - 4 - (i >= 1 && i <= 3 ? 1 : 0);
    for (let t = 0; t < browW; t++) {
      p.px(CX - 11 + i, yy + t, brow);
      p.px(CX + 10 - i, yy + t, brow);
    }
  }
  // nose and blush
  p.px(CX - 1, 38, skin.s).px(CX, 39, skin.s);
  const blush = mixC(skin.b, K("#ff7a8a"), 0.35);
  for (const bx of [CX - 12, CX + 7]) {
    p.px(bx, 39, blush).px(bx + 2, 39, blush).px(bx + 4, 39, blush);
    p.px(bx + 1, 40, blush).px(bx + 3, 40, blush);
  }
  if (look.beard) {
    const b = new Mask();
    for (let y = 36; y <= CHIN + 1; y++) {
      const h = hw(y) + (y > 42 ? 0.5 : 0);
      for (let x = Math.round(CX - h); x < Math.round(CX + h); x++) b.set(x, y);
    }
    b.ell(CX, CHIN + 1, 6, 3);
    b.keep((x, y) => !(y >= 40 && y <= 44 && Math.abs(x - CX + 0.5) < 4));
    paintHair(p, b, hairR, {});
    p.hl(CX - 4, CX + 3, 39, hairR.b);
    p.hl(CX - 5, CX + 4, 40, hairR.s);
  }
  mouth(p, state, skin, look.beard ? 42 : 43);

  // hair over the face
  if (look.style !== "hijab") paintHair(p, shape.front, hairR, { shine: look.style !== "buzz" && look.style !== "bald", strands: ["short", "bob", "long", "ponytail", "spiky"].includes(look.style) });
  else {
    // the face opening of the scarf, with a soft fold
    const fold = shift(look.hair, 0.1);
    for (let y = 16; y < CHIN + 2; y++) {
      const h = hw(y) + 1;
      p.px(Math.round(CX - h) - 1, y, fold);
      p.px(Math.round(CX + h), y, hairR.s);
    }
  }

  // accessories
  if (look.glasses) {
    const rim = K("#3a2e3a");
    for (const x0 of [CX - 13, CX + 2]) {
      p.frame(x0, eyeY - 1, 11, 10, rim);
      p.px(x0 + 2, eyeY + 1, K("#ffffff"));
      p.px(x0 + 3, eyeY + 1, K("#e6f4ff"));
    }
    p.hl(CX - 2, CX + 1, eyeY + 2, rim);
  }
  if (look.goggles) {
    const band = K("#3d4e5c");
    p.hl(CX - 17, CX + 16, 17, band);
    p.hl(CX - 17, CX + 16, 18, shift("#3d4e5c", -0.1));
    for (const gx of [CX - 10, CX + 5]) {
      p.ell(gx + 2.5, 17.5, 5, 4, K("#3d4e5c"));
      p.ell(gx + 2.5, 17.5, 4, 3, K("#9fe3ff"));
      p.px(gx + 1, 16, K("#ffffff")).px(gx + 2, 16, K("#ffffff"));
      p.hl(gx, gx + 5, 19, K("#5fb6dc"));
    }
  }
  if (look.helmet && look.kind === "armor") {
    // the Wardens' crested guard helm (as on their sprite): dome, ridge, cheek guards, red crest
    const hm = ramp(look.helmet);
    const crest = ramp("#c8423a");
    const dome = new Mask().ell(CX, 22, 17.5, 13).keep((_x, y) => y < 24);
    paintHair(p, dome, hm, { shine: true, cy: 22 });
    const cheeks = new Mask().poly([[CX - 18, 22], [CX - 12, 22], [CX - 12, 32], [CX - 16, 36], [CX - 18, 34]]).poly([[CX + 11, 22], [CX + 17, 22], [CX + 17, 34], [CX + 15, 36], [CX + 11, 32]]);
    paintHair(p, cheeks, hm, {});
    p.hl(CX - 18, CX + 17, 23, hm.d);
    p.hl(CX - 18, CX + 17, 22, hm.s);
    p.vl(CX - 1, 10, 21, hm.l);
    p.vl(CX, 10, 21, hm.s);
    const plume = new Mask().ell(CX, 9, 4, 7).ell(CX + 3, 5, 3, 4);
    paintHair(p, plume, crest, { shine: false });
    for (const y of [5, 8, 11]) p.px(CX - 1, y, crest.h);
  } else if (look.helmet) {
    const hm = ramp(look.helmet);
    const m = new Mask().ell(CX, 20, 18, 12).keep((_x, y) => y < 21);
    paintHair(p, m, hm, { shine: true, cy: 20 });
    p.hl(CX - 21, CX + 20, 21, hm.b);
    p.hl(CX - 21, CX + 20, 22, hm.s);
    p.vl(CX - 1, 9, 20, hm.l);
  }
  if (look.headset) {
    const band = K("#3a3a46");
    for (let x = CX - 15; x <= CX + 15; x++) {
      const y = Math.round(9 + ((x - CX) / 15) ** 2 * 18);
      p.px(x, y, band);
    }
    p.rect(CX - 18, 28, 5, 8, band);
    p.rect(CX + 13, 28, 5, 8, band);
    p.px(CX - 17, 29, K("#6a6a7a"));
    p.line(CX - 15, 36, CX - 7, 43, band);
    p.rect(CX - 8, 42, 3, 2, K("#f2c14e"));
  }
  p.outline();
  return p;
}

// ---------------------------------------------------------------- the others

function pollyPortrait(state: Mouth, blink: boolean): Pix {
  const p = new Pix(W, H);
  const body = ramp("#f3ece2");
  const acc = ramp("#ff8c69");
  const led = K("#7bf0c8");
  const ledHi = K("#e8fff6");
  // shoulders
  p.rect(8, 50, 48, 14, body.b);
  p.rect(8, 56, 48, 3, acc.b);
  p.hl(8, 55, 59, acc.s);
  p.rect(48, 50, 8, 14, body.s);
  // neck joint
  p.rect(26, 44, 12, 7, K("#8a8496"));
  p.hl(26, 37, 44, K("#a9a4b4"));
  // head
  p.rrect(12, 14, 40, 32, body.b, 2);
  p.rect(46, 16, 5, 29, body.s);
  p.hl(14, 49, 14, body.l);
  p.rrect(17, 19, 30, 21, K("#2e3446"), 2);
  // eyes
  for (const ex of [22, 36]) {
    if (MOOD === "happy") {
      p.hl(ex + 1, ex + 4, 24, led);
      p.px(ex, 25, led).px(ex + 5, 25, led).px(ex, 26, led).px(ex + 5, 26, led);
    } else if (blink) p.hl(ex, ex + 5, 27, led);
    else {
      p.rrect(ex, 23, 6, 6, led, 1);
      p.rect(ex + 1, 24, 2, 2, ledHi);
    }
  }
  // LED mouth
  if (state === "closed") p.hl(29, 34, 35, led);
  else if (state === "half") {
    p.hl(28, 35, 33, led);
    p.hl(29, 34, 34, mixC(led, K("#2e3446"), 0.5));
    p.hl(28, 35, 35, led);
  } else {
    p.hl(28, 35, 32, led);
    p.rect(27, 33, 10, 3, mixC(led, K("#2e3446"), 0.55));
    p.vl(27, 33, 35, led);
    p.vl(36, 33, 35, led);
    p.hl(28, 35, 36, led);
  }
  p.px(19, 37, K("#ffb39a")).px(44, 37, K("#ffb39a"));
  // heated lid + antenna
  p.rect(16, 7, 32, 8, acc.b);
  p.hl(16, 47, 7, acc.l);
  p.hl(17, 46, 14, acc.s);
  p.vl(32, 1, 6, K("#3a3446"));
  p.rect(31, 0, 3, 2, K("#ffb347"));
  p.outline();
  return p;
}

function lumenPortrait(state: Mouth, blink: boolean): Pix {
  const p = new Pix(W, H);
  const shell = ramp("#eef0f6");
  const acc = ramp("#9b8cff");
  p.rrect(6, 8, 52, 56, shell.b, 2);
  p.rect(50, 10, 8, 54, shell.s);
  p.hl(8, 55, 8, shell.l);
  p.rect(6, 50, 52, 2, acc.b);
  // the flow-cell window: a glowing eye
  p.rrect(12, 14, 40, 26, K("#151a33"), 2);
  const glow = [K("#3b2f7a"), K("#5b4bc0"), K("#9b8cff"), K("#dcd6ff"), K("#ffffff")];
  const r0 = blink ? 3 : 9;
  for (let k = 0; k < glow.length; k++) p.ell(32, 27, Math.max(1, r0 - k * 2) * (blink ? 2 : 1), Math.max(1, r0 - k * 2), glow[k]!);
  // four channel lights: the "voice"
  const lights = ["#7bd389", "#6ec6ff", "#ffd166", "#ff8c69"];
  const h = state === "closed" ? [1, 1, 1, 1] : state === "half" ? [2, 3, 2, 3] : [4, 2, 5, 3];
  lights.forEach((c, i) => {
    const x = 18 + i * 8;
    p.rect(x, 46 - h[i]!, 5, h[i]!, K(c));
    p.hl(x, x + 4, 46 - h[i]!, shift(c, 0.15));
  });
  p.rect(16, 55, 32, 5, shell.s);
  p.hl(17, 46, 57, K("#b9bdcb"));
  p.outline();
  return p;
}

function oraclePortrait(state: Mouth, blink: boolean): Pix {
  const p = new Pix(W, H);
  const robe = ramp("#7a5ad0");
  const hood = ramp("#9474e0");
  const sh = new Mask().poly([[16, 46], [48, 46], [60, 64], [4, 64]]);
  paintHair(p, sh, robe, {});
  const hd = new Mask().ell(32, 30, 21, 24).keep((_x, y) => y < 54);
  paintHair(p, hd, hood, { shine: true, cy: 22 });
  const inner = new Mask().ell(32, 33, 13, 15);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inner.has(x, y)) p.px(x, y, y < 24 ? K("#20183a") : K("#2a1f45"));
  // eyes in the shadow; brighter while speaking
  const eyeC = state === "closed" ? K("#ffe08a") : state === "half" ? K("#fff0b8") : K("#ffffff");
  for (const ex of [24, 36]) {
    if (blink) p.hl(ex, ex + 3, 32, K("#c9a14a"));
    else {
      p.rect(ex, 30, 4, 3, eyeC);
      p.px(ex + 1, 30, K("#ffffff"));
    }
  }
  if (state !== "closed") p.hl(30, 33, 40, state === "open" ? K("#c9b2ff") : K("#7a5ad0"));
  // stars on the robe and the orb with a bell curve
  for (const [x, y] of [[12, 58], [50, 56], [20, 62], [44, 61]] as const) p.px(x, y, K("#f3e9ff"));
  p.ell(32, 57, 7, 6, K("#8ad8f0"));
  p.ell(32, 57, 5, 4, K("#bdeeff"));
  for (let x = -5; x <= 5; x++) p.px(32 + x, Math.round(60 - 4 * Math.exp(-(x * x) / 6)), K("#3f6fd1"));
  p.outline();
  return p;
}

function hologramPortrait(state: Mouth, blink: boolean): Pix {
  const base = humanPortrait(NPC_LOOKS.haste!, "haste", state, blink);
  const tint = K("#5ad1c8");
  return base.map((c, _x, y) => {
    const m = mixC(c, tint, 0.6);
    const lit = y % 3 === 0 ? shift(m, 0.12) : m;
    return ((lit & 0x00ffffff) | ((y % 3 === 1 ? 190 : 230) << 24)) >>> 0;
  });
}

function wardensPortrait(state: Mouth, blink: boolean): Pix {
  const look = NPC_LOOKS.warden!;
  const back = humanPortrait({ ...look, hold: undefined }, "warden", state, blink).map((c) => mixC(c, INK, 0.35));
  const front = humanPortrait({ ...look, hold: undefined }, "warden", state, blink);
  const p = new Pix(W, H);
  p.blit(back, 12, -2, true);
  p.blit(front, -10, 2);
  return p;
}

// ---------------------------------------------------------------- API

const cache = new Map<string, PortraitFrames>();

function paint(id: string, state: Mouth, blink: boolean): Pix {
  if (id === "polly") return pollyPortrait(state, blink);
  if (id === "lumen") return lumenPortrait(state, blink);
  if (id === "oracle") return oraclePortrait(state, blink);
  if (id === "haste") return hologramPortrait(state, blink);
  if (id === "wardens") return wardensPortrait(state, blink);
  const look = isCustomAvatar(id) ? customLook(id) : NPC_LOOKS[id] ?? customLook(DEFAULT_CUSTOM);
  return humanPortrait(look, id, state, blink);
}

/** Paint in a mood (the neutral frames are the default). */
function paintMood(id: string, state: Mouth, mood: Mood): Pix {
  MOOD = mood;
  try {
    return paint(id, state, false);
  } finally {
    MOOD = "neutral";
  }
}

export function portraitFrames(id: string): PortraitFrames {
  const hit = cache.get(id);
  if (hit) return hit;
  const frames: PortraitFrames = {
    closed: paint(id, "closed", false).toDataURL(),
    half: paint(id, "half", false).toDataURL(),
    open: paint(id, "open", false).toDataURL(),
    blink: paint(id, "closed", true).toDataURL(),
    happy: paintMood(id, "closed", "happy").toDataURL(),
    happyOpen: paintMood(id, "open", "happy").toDataURL(),
  };
  cache.set(id, frames);
  return frames;
}

/** Still portrait (mouth closed) — avatar pickers, notebook. */
export function portrait(id: string): string {
  return portraitFrames(id).closed;
}

/** The portrait as a pixel buffer (tests, gallery). */
export function portraitPix(id: string, state: Mouth = "closed", blink = false, mood: Mood = "neutral"): Pix {
  return mood === "neutral" ? paint(id, state, blink) : paintMood(id, state, mood);
}
