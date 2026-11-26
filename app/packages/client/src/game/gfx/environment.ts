/**
 * Pixel-art environment (ADR-0011): floors, wall faces, blast doors, wall
 * decorations, floor decals, wall-mounted stations, objective markers and the
 * starfield. All sizes are art pixels (16 per tile); textures.ts registers
 * them and the scene shows them at 2 world units per art pixel.
 *
 * Palettes follow the lore (world bible §7): the Bench Deck lab is warm white
 * with cyan accents, the Flow Deck industrial slate with amber, the
 * Observatory night-sky indigo with brass.
 */
import { conduitSegment, DOORS, doorCells, MAP_FLOORS, MAP_W, ROOMS, type DecalKind, type FloorKind, type Theme, type WallDecorKind } from "../map";
import { METRO_NODES, PANEL_PX, panelMap, pipePorts, type MetroLine } from "../panels";
import { alpha, col, mixC, Pix, ramp, rng, shift, type C } from "./pixel";

const K = col;

/** Deterministic hash of integers → [0, 1) (stable per-tile variation without consuming an rng stream). */
function hash(...n: number[]): number {
  let h = 2166136261;
  for (const v of n) {
    h ^= v | 0;
    h = Math.imul(h, 16777619);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Write one opaque or translucent pixel, wrapping around the buffer (seamless repeats). */
function wpx(p: Pix, x: number, y: number, c: C): void {
  p.px(((Math.floor(x) % p.w) + p.w) % p.w, ((Math.floor(y) % p.h) + p.h) % p.h, c);
}

/**
 * Size of one floor repeat, art pixels. Repeats span several tiles so that
 * wear, odd tiles, vents and plank tones do not line up tile after tile; the
 * scene anchors every repeat to the world, so neighbouring rooms show
 * different parts of it.
 */
export const FLOOR_PATTERN: Record<FloorKind, number> = { lab: 256, flow: 160, obs: 96, stars: 96, garden: 96, control: 96, command: 96 };

// ---------------------------------------------------------------- tiny pixel glyphs (3 × 5, descenders to a 6th row)

const GLYPHS: Record<string, string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "5": ["###", "#..", "###", "..#", "###"],
  ".": ["...", "...", "...", "...", ".#."],
  "<": ["..#", ".#.", "#..", ".#.", "..#"],
  p: ["...", "##.", "#.#", "#.#", "##.", "#.."],
  a: ["...", ".##", "#.#", "#.#", ".##"],
  d: ["..#", ".##", "#.#", "#.#", ".##"],
  // p and j drop below the baseline (row 4) into a sixth row, so "padj" reads as letters
  j: ["..#", "...", "..#", "..#", "..#", "##."],
};

function glyphAdvance(ch: string): number {
  return ch === " " || ch === "." ? 2 : 4;
}

function text(p: Pix, s: string, x: number, y: number, c: C): void {
  for (const ch of s) {
    const g = GLYPHS[ch];
    if (g) p.stamp(g, { "#": c }, ch === "." ? x - 1 : x, y);
    x += glyphAdvance(ch);
  }
}

function textWidth(s: string): number {
  let w = 0;
  for (const ch of s) w += glyphAdvance(ch);
  return w - 1;
}

// ---------------------------------------------------------------- floors

export function floor(kind: FloorKind): Pix {
  const S = FLOOR_PATTERN[kind];
  const p = new Pix(S, S);
  const r = rng(kind.length * 97 + S);
  switch (kind) {
    case "lab":
      labFloor(p);
      break;
    case "flow":
      flowFloor(p);
      break;
    case "obs":
      obsFloor(p);
      break;
    case "command": {
      const metal = ramp("#3c506b");
      for (let y = 0; y < S; y += 16) {
        for (let x = 0; x < S; x += 32) {
          p.rect(x, y, 32, 16, (x / 32 + y / 16) % 2 ? metal.b : metal.s);
          p.hl(x, x + 31, y, metal.d);
          p.vl(x, y, y + 15, metal.d);
          p.hl(x + 1, x + 30, y + 1, metal.l);
          p.px(x + 3, y + 4, metal.h).px(x + 28, y + 12, metal.d);
        }
      }
      break;
    }
    case "stars": {
      p.rect(0, 0, S, S, K("#181a36"));
      for (let i = 0; i < 6; i++) {
        const cx = r() * S;
        const cy = r() * S;
        for (let k = 0; k < 40; k++) {
          const a = r() * Math.PI * 2;
          const d = r() * 9;
          p.px(Math.floor(cx + Math.cos(a) * d + S) % S, Math.floor(cy + Math.sin(a) * d * 0.6 + S) % S, K("#202452"));
        }
      }
      for (let i = 0; i < 70; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), r() > 0.5 ? K("#4b5094") : K("#363a72"));
      for (let i = 0; i < 14; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), K("#d9defa"));
      for (let i = 0; i < 4; i++) {
        const x = 4 + Math.floor(r() * (S - 8));
        const y = 4 + Math.floor(r() * (S - 8));
        p.px(x, y, K("#ffffff"));
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.px(x + dx, y + dy, K("#8f97d6"));
      }
      break;
    }
    case "garden":
      gardenFloor(p);
      break;
    case "control":
      controlFloor(p);
      break;
  }
  return p;
}

/**
 * Control Room (Flow Deck): a dim raised floor of anti-static tiles, darker
 * and cleaner than the deck plates so the wall of screens reads as the light
 * in the room. A few tiles are perforated air tiles.
 */
function controlFloor(p: Pix): void {
  const n = p.w / 16;
  const base = K("#3f495b");
  const seam = K("#262c38");
  for (let ty = 0; ty < n; ty++)
    for (let tx = 0; tx < n; tx++) {
      const h = (k: number) => hash(tx, ty, k, 53);
      const x0 = tx * 16;
      const y0 = ty * 16;
      // tiles are laid in 2 × 2 blocks of slightly different tone
      const blk = (Math.floor(tx / 2) + Math.floor(ty / 2)) % 2 ? shift(base, -0.018) : base;
      const tone = h(1);
      const b = tone < 0.1 ? shift(blk, -0.02) : tone < 0.18 ? shift(blk, 0.018) : blk;
      p.rect(x0, y0, 16, 16, b);
      p.hl(x0 + 1, x0 + 14, y0 + 1, shift(b, 0.05));
      p.vl(x0 + 1, y0 + 2, y0 + 14, shift(b, 0.035));
      p.hl(x0 + 1, x0 + 15, y0 + 15, shift(b, -0.045));
      p.vl(x0 + 15, y0 + 1, y0 + 15, shift(b, -0.045));
      p.hl(x0, x0 + 15, y0, seam);
      p.vl(x0, y0, y0 + 15, seam);
      // the pedestal head under each tile corner
      p.px(x0 + 1, y0 + 1, K("#5c6880"));
      if (h(2) < 0.14) {
        // an air tile: rows of small holes with a lit lower edge
        for (let yy = 4; yy <= 12; yy += 4)
          for (let xx = 4; xx <= 12; xx += 4) {
            p.px(x0 + xx, y0 + yy, K("#1f242e"));
            p.px(x0 + xx, y0 + yy + 1, shift(b, 0.07));
          }
      } else if (h(3) < 0.07) {
        // a scuff where a chair rolled
        const sx = x0 + 4 + Math.floor(h(4) * 6);
        const sy = y0 + 5 + Math.floor(h(5) * 6);
        for (let i = 0; i < 3; i++) p.px(sx + i, sy, shift(b, 0.06));
      }
    }
}

/** Bench Deck: glazed lab tiles (cream and mint checker) with a little honest wear. */
function labFloor(p: Pix): void {
  const n = p.w / 16;
  const tiles = [K("#ece6d8"), K("#e2ebe4")];
  const grout = K("#cfc5b2");
  for (let ty = 0; ty < n; ty++)
    for (let tx = 0; tx < n; tx++) {
      const h = (k: number) => hash(tx, ty, k, 11);
      const x0 = tx * 16;
      const y0 = ty * 16;
      let base = tiles[(tx + ty) % 2]!;
      const tone = h(1);
      if (tone < 0.07) base = mixC(base, K("#d6cdbb"), 0.2);
      else if (tone < 0.15) base = mixC(base, K("#f7f4ec"), 0.45);
      else if (tone < 0.165) base = mixC(base, K("#dfe9ee"), 0.45); // a replaced tile, a touch cooler
      p.rect(x0, y0, 16, 16, base);
      p.hl(x0 + 1, x0 + 14, y0 + 1, shift(base, 0.04));
      p.vl(x0 + 1, y0 + 1, y0 + 14, shift(base, 0.03));
      p.hl(x0 + 1, x0 + 15, y0 + 15, shift(base, -0.04));
      p.vl(x0 + 15, y0 + 1, y0 + 15, shift(base, -0.04));
      p.hl(x0, x0 + 15, y0, grout);
      p.vl(x0, y0, y0 + 15, grout);
      for (let i = 0; i < 3; i++) p.px(x0 + 3 + Math.floor(h(10 + i) * 10), y0 + 3 + Math.floor(h(20 + i) * 10), shift(base, -0.05));
      const kind = h(2);
      const dark = mixC(base, K("#8d8373"), 0.3);
      if (kind < 0.1) {
        // a scuff: a short streak of shoe rubber
        const sx = x0 + 3 + Math.floor(h(3) * 7);
        const sy = y0 + 4 + Math.floor(h(4) * 8);
        const len = 3 + Math.floor(h(5) * 3);
        for (let i = 0; i < len; i++) p.px(sx + i, sy + (i > len / 2 && h(6) < 0.5 ? 1 : 0), i === 0 || i === len - 1 ? mixC(base, dark, 0.5) : dark);
      } else if (kind < 0.125) {
        // a hairline crack running in from a corner
        const fx = h(3) < 0.5;
        let cx = fx ? x0 + 14 : x0 + 1;
        let cy = y0 + 1 + Math.floor(h(4) * 3);
        const crack = mixC(base, K("#7d7466"), 0.4);
        for (let i = 0; i < 4 + Math.floor(h(7) * 2); i++) {
          p.px(cx, cy, crack);
          if (i % 2) p.px(cx, cy - 1, shift(base, 0.05));
          cx += fx ? -1 : 1;
          cy += h(30 + i) < 0.6 ? 1 : 0;
        }
      } else if (kind < 0.15) {
        // a chipped corner
        const cx = h(3) < 0.5 ? x0 + 1 : x0 + 14;
        const cy = h(4) < 0.5 ? y0 + 1 : y0 + 14;
        p.px(cx, cy, mixC(grout, base, 0.3));
        p.px(cx + (cx === x0 + 1 ? 1 : -1), cy, mixC(grout, base, 0.6));
        p.px(cx, cy + (cy === y0 + 1 ? 1 : -1), mixC(grout, base, 0.6));
      } else if (kind < 0.16) {
        // a faint dried ring where someone once set down a bottle
        const c = mixC(base, K("#b8b09c"), 0.35);
        p.ring(x0 + 8, y0 + 8.5, 2.5, 2, c);
      }
    }
}

/** Flow Deck: steel deck plates with tread, vents, a drain and the odd large plate. */
function flowFloor(p: Pix): void {
  const n = p.w / 16;
  const base = K("#5b6777");
  const seamD = K("#3a424f");
  const lo = K("#4b5564");
  // large plates (top-left tile of a 2 × 2 plate), a vent grate and a drain, placed by hand within the repeat
  // (the scene anchors the repeat to the world: pattern rows 4 and 5 carry the Conduit, rows 0, 1 and 9 sit under walls)
  const big = [[4, 7], [1, 2]];
  const vents = [[8, 7], [5, 3]];
  const drains = [[1, 6]];
  const inBig = (tx: number, ty: number) => big.find(([bx, by]) => tx >= bx! && tx <= bx! + 1 && ty >= by! && ty <= by! + 1);
  const rivet = (x: number, y: number) => {
    p.px(x, y, K("#8e9aa7"));
    p.px(x + 1, y + 1, K("#454f5d"));
  };
  for (let ty = 0; ty < n; ty++)
    for (let tx = 0; tx < n; tx++) {
      const h = (k: number) => hash(tx, ty, k, 23);
      const x0 = tx * 16;
      const y0 = ty * 16;
      const b0 = (tx + ty) % 2 ? shift(base, -0.02) : base;
      const tone = h(1);
      const b = tone < 0.12 ? shift(b0, -0.025) : tone < 0.22 ? shift(b0, 0.02) : b0;
      if (inBig(tx, ty)) continue;
      p.rect(x0, y0, 16, 16, b);
      p.hl(x0 + 1, x0 + 14, y0 + 1, K("#6e7a89"));
      p.vl(x0 + 1, y0 + 1, y0 + 14, K("#687483"));
      p.hl(x0 + 1, x0 + 15, y0 + 15, lo);
      p.vl(x0 + 15, y0 + 1, y0 + 15, lo);
      p.hl(x0, x0 + 15, y0, seamD);
      p.vl(x0, y0, y0 + 15, seamD);
      for (const [rx, ry] of [[3, 3], [12, 3], [3, 12], [12, 12]] as const) rivet(x0 + rx, y0 + ry);
      if (vents.some(([vx, vy]) => vx === tx && vy === ty)) {
        // a vent grate: dark slots with lit lower lips
        p.rect(x0 + 4, y0 + 5, 8, 7, K("#2f3641"));
        for (let yy = y0 + 6; yy <= y0 + 10; yy += 2) {
          p.hl(x0 + 5, x0 + 10, yy, K("#1c2129"));
          p.hl(x0 + 5, x0 + 10, yy + 1, K("#56616f"));
        }
        p.hl(x0 + 4, x0 + 11, y0 + 4, K("#3c4451"));
        p.hl(x0 + 4, x0 + 11, y0 + 12, K("#7c889a"));
        continue;
      }
      if (drains.some(([dx, dy]) => dx === tx && dy === ty)) {
        // a round drain with a cross grate
        p.ell(x0 + 8, y0 + 8, 4, 4, K("#3a424f"));
        p.ell(x0 + 8, y0 + 8, 3, 3, K("#1f242c"));
        p.hl(x0 + 5, x0 + 10, y0 + 7, K("#56616f"));
        p.vl(x0 + 7, y0 + 5, y0 + 10, K("#56616f"));
        p.ring(x0 + 8, y0 + 8, 4, 4, K("#748093"));
        p.px(x0 + 9, y0 + 11, K("#748093"));
        continue;
      }
      const tread = h(2) < 0.3;
      if (tread)
        for (let yy = 5; yy <= 10; yy += 2) for (let xx = 5 + (yy % 4 === 1 ? 0 : 2); xx <= 10; xx += 4) {
          p.px(x0 + xx, y0 + yy, K("#6c7888"));
          p.px(x0 + xx + 1, y0 + yy - 1, K("#77839a"));
        }
      else for (let yy = 5; yy <= 10; yy += 2) for (let xx = 5 + (yy % 4 === 1 ? 1 : 0); xx <= 10; xx += 2) p.px(x0 + xx, y0 + yy, K("#667282"));
      const wear = h(3);
      if (wear < 0.08) {
        // bright scratches where crates were dragged
        const sx = x0 + 3 + Math.floor(h(4) * 6);
        const sy = y0 + 4 + Math.floor(h(5) * 6);
        const sc = mixC(b, K("#9aa6b4"), 0.3);
        for (let i = 0; i < 4; i++) p.px(sx + i, sy + Math.floor(i / 2), sc);
        if (h(6) < 0.5) for (let i = 0; i < 3; i++) p.px(sx + 2 + i, sy + 3 + Math.floor(i / 2), sc);
      } else if (wear < 0.14) {
        // an old oil stain with a speck of rust
        const sx = x0 + 5 + Math.floor(h(4) * 5);
        const sy = y0 + 6 + Math.floor(h(5) * 4);
        p.ell(sx, sy, 2.5, 1.6, mixC(b, K("#3c4250"), 0.45));
        p.ell(sx - 0.5, sy, 1.2, 0.9, mixC(b, K("#353a47"), 0.6));
        p.px(sx + 2, sy - 1, K("#86684a"));
      }
    }
  // the large plates: one 32 × 32 plate with corner and edge rivets and a diamond tread
  for (const [bx, by] of big) {
    const x0 = bx! * 16;
    const y0 = by! * 16;
    p.rect(x0, y0, 32, 32, shift(base, -0.01));
    p.hl(x0 + 1, x0 + 30, y0 + 1, K("#6e7a89"));
    p.vl(x0 + 1, y0 + 1, y0 + 30, K("#687483"));
    p.hl(x0 + 1, x0 + 31, y0 + 31, lo);
    p.vl(x0 + 31, y0 + 1, y0 + 31, lo);
    p.hl(x0, x0 + 31, y0, seamD);
    p.vl(x0, y0, y0 + 31, seamD);
    for (let yy = 5; yy < 28; yy += 3)
      for (let xx = 5 + (Math.floor(yy / 3) % 2) * 2; xx < 28; xx += 4) {
        p.px(x0 + xx, y0 + yy, K("#6c7888"));
        p.px(x0 + xx + 1, y0 + yy - 1, K("#77839a"));
      }
    for (const [rx, ry] of [[3, 3], [28, 3], [3, 28], [28, 28], [15, 3], [15, 28], [3, 15], [28, 15]] as const) rivet(x0 + rx, y0 + ry);
  }
}

/** Observatory: indigo carpet tiles with star motifs that change from tile to tile. */
function obsFloor(p: Pix): void {
  const S = p.w;
  const n = S / 32;
  for (let by = 0; by < n; by++)
    for (let bx = 0; bx < n; bx++) {
      const h = (k: number) => hash(bx, by, k, 37);
      const x0 = bx * 32;
      const y0 = by * 32;
      // carpet tiles laid with the nap turned: a slightly different tone and dither phase each
      const tone = (bx + by) % 2 ? K("#2d305f") : K("#2f3263");
      p.rect(x0, y0, 32, 32, tone);
      p.dither(x0, y0, 32, 32, (bx + by) % 2 ? K("#2a2d59") : K("#2b2e5b"), (bx + by) % 2);
      const arm = K("#3e4282");
      const motif = h(1);
      for (const [cx, cy, gold] of [[x0 + 8, y0 + 8, false], [x0 + 24, y0 + 24, true]] as const) {
        if (gold && motif < 0.25) {
          // a small brass compass star
          p.hl(cx - 3, cx + 3, cy, arm);
          p.vl(cx, cy - 3, cy + 3, arm);
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) p.px(cx + dx, cy + dy, K("#4a4f96"));
          p.px(cx, cy, K("#d8b25a"));
          p.px(cx, cy - 3, K("#8a7038"));
        } else if (!gold && motif > 0.78) {
          // a twinkle instead of the cross: a bright centre and four diagonal sparks
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) p.px(cx + dx, cy + dy, arm);
          p.px(cx, cy, K("#7f86d0"));
        } else {
          p.hl(cx - 2, cx + 2, cy, arm);
          p.vl(cx, cy - 2, cy + 2, arm);
          p.px(cx, cy, gold ? K("#c9a14a") : K("#5a5fa6"));
        }
      }
      for (const [cx, cy] of [[x0 + 24, y0 + 8], [x0 + 8, y0 + 24]] as const) p.px(cx, cy, h(2) < 0.3 ? K("#5a5fa6") : K("#45498c"));
      // worn nap: a faint lighter patch on a few tiles
      if (h(3) < 0.25) p.dither(x0 + 10 + Math.floor(h(4) * 8), y0 + 12 + Math.floor(h(5) * 6), 6, 3, K("#34386c"), 1);
    }
}

/**
 * Pathway Gardens (Observatory Deck): a conservatory floor of 16-px terracotta
 * quarry tiles in three close tones, lit on their top-left edges, with a small
 * cream key-stone at every other tile corner and, here and there, a fallen leaf
 * or a crumb of soil from the beds. Warm and calm, so the green beds, the cream
 * pots, the characters and the gold ring all read on it.
 */
function gardenFloor(p: Pix): void {
  const S = p.w;
  const n = S / 16;
  const tones = ["#b86a42", "#b06440", "#bf7249"].map((h) => ramp(h));
  const mortar = K("#7a4a34");
  const stone = ramp("#e6d6b4");
  const leaf = ramp("#6a9a58");
  const soil = K("#5e3d2c");
  for (let ty = 0; ty < n; ty++)
    for (let tx = 0; tx < n; tx++) {
      const h = (k: number) => hash(tx, ty, k, 53);
      const t = tones[Math.floor(h(1) * tones.length)]!;
      const x0 = tx * 16;
      const y0 = ty * 16;
      p.rect(x0, y0, 16, 16, t.b);
      p.hl(x0 + 1, x0 + 14, y0 + 1, t.l);
      p.vl(x0 + 1, y0 + 2, y0 + 14, t.l);
      p.hl(x0 + 2, x0 + 15, y0 + 15, t.s);
      p.vl(x0 + 15, y0 + 1, y0 + 14, t.s);
      p.hl(x0, x0 + 15, y0, mortar);
      p.vl(x0, y0, y0 + 15, mortar);
      // worn pits in a few tiles
      if (h(2) < 0.4) {
        const sx = x0 + 4 + Math.floor(h(3) * 8);
        const sy = y0 + 4 + Math.floor(h(4) * 8);
        p.px(sx, sy, t.s);
        p.px(sx + 1, sy + 1, t.l);
        if (h(5) < 0.5) p.px(sx + 3, sy + 1, t.s);
      }
    }
  // cream key-stones where four tiles meet (every other corner), lit on the top left
  for (let ty = 0; ty < n; ty++)
    for (let tx = 0; tx < n; tx++) {
      if ((tx + ty) % 2) continue;
      const x0 = tx * 16;
      const y0 = ty * 16;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const d = Math.abs(dx) + Math.abs(dy);
          if (d > 2) continue;
          const edge = d === 2;
          const c = !edge ? stone.b : dx + dy < 0 ? stone.l : dx + dy > 0 ? stone.s : stone.b;
          wpx(p, x0 + dx, y0 + dy, c);
        }
    }
  // a few fallen leaves and crumbs of soil (kept off the tile edges)
  for (let i = 0; i < 4; i++) {
    const h = (k: number) => hash(i, k, 59);
    const x = Math.floor(h(1) * (n - 1)) * 16 + 5 + Math.floor(h(2) * 6);
    const y = Math.floor(h(3) * n) * 16 + 5 + Math.floor(h(4) * 6);
    if (i < 2) {
      wpx(p, x, y, leaf.l);
      wpx(p, x + 1, y, leaf.b);
      wpx(p, x + 1, y + 1, leaf.b);
      wpx(p, x + 2, y + 1, leaf.s);
    } else {
      wpx(p, x, y, soil);
      wpx(p, x + 2, y + 1, soil);
    }
  }
}

// ---------------------------------------------------------------- walls

interface WallPal {
  upper: string;
  seam: string;
  rail: string;
  lower: string;
  base: string;
  cap: string;
  capEdge: string;
  floor: string;
}

const WALL: Record<Theme, WallPal> = {
  lab: { upper: "#d4e9e2", seam: "#bcd8cf", rail: "#5ea69d", lower: "#ece3cf", base: "#8b7866", cap: "#56606b", capEdge: "#7d8a95", floor: "#e8e2d4" },
  flow: { upper: "#525e6e", seam: "#434e5c", rail: "#e3ae46", lower: "#454f5e", base: "#2c323d", cap: "#2b303a", capEdge: "#4a5361", floor: "#5b6777" },
  obs: { upper: "#36356a", seam: "#2c2b59", rail: "#c9a14a", lower: "#2b2a55", base: "#1c1b3a", cap: "#1c1b39", capEdge: "#3d3b74", floor: "#2e3161" },
};

// ---------------------------------------------------------------- wall caps (the tops of walls, seen from above)

interface CapPal {
  base: C;
  /** Second tone of the base (panel alternation). */
  alt: C;
  /** Lip where the top meets the room: brightest on the edge facing the viewer (south). */
  lipS: C;
  lip: C;
  lip2: C;
  /** Thin inlaid trim line a few pixels in from the room side. */
  trim: C;
  /** Pixel just inside the trim (a groove reads as dark + lit). */
  trimLo: C;
  trimAt: number;
  seam: C;
  seamHi: C;
  stud: C;
  studLo: C;
  dark: C;
  out: C;
}

function capPal(theme: Theme): CapPal {
  switch (theme) {
    case "lab":
      return {
        base: K("#58636e"), alt: K("#5d6873"), lipS: K("#c3d3d6"), lip: K("#a1b2b9"), lip2: K("#7d8a95"),
        trim: K("#4a535e"), trimLo: K("#6fb3ab"), trimAt: 4, seam: K("#46505b"), seamHi: K("#6b7782"), stud: K("#8fa0a9"), studLo: K("#3c4550"),
        dark: K("#434c57"), out: K("#262b35"),
      };
    case "flow":
      return {
        base: K("#2d333d"), alt: K("#30363f"), lipS: K("#7b8696"), lip: K("#5f6a79"), lip2: K("#454e5b"),
        trim: K("#1c2027"), trimLo: K("#3f4754"), trimAt: 4, seam: K("#1f242c"), seamHi: K("#3d4552"), stud: K("#7c889a"), studLo: K("#191d24"),
        dark: K("#22272f"), out: K("#14171d"),
      };
    case "obs":
      return {
        base: K("#1e1d3c"), alt: K("#211f41"), lipS: K("#5a57a3"), lip: K("#46438a"), lip2: K("#33316a"),
        trim: K("#13122a"), trimLo: K("#9b7c3c"), trimAt: 4, seam: K("#151430"), seamHi: K("#2e2c5a"), stud: K("#c9a14a"), studLo: K("#120f26"),
        dark: K("#17162f"), out: K("#0d0c1f"),
      };
  }
}

const CAP_VOID = 0;
const CAP_CAP = 1;
const CAP_IN = 2;

/**
 * The tops of the walls on one floor, painted as a map-sized buffer. Cells
 * are the same cap bands the scene
 * used to fill with flat rectangles (top row, side columns and bottom row of
 * each room), so collision and layout are unchanged. Each cap gets a lit lip
 * where it meets the room, an inlaid trim line, panel seams with studs, a dark
 * outline where it meets the void, and a soft shadow on the void beyond.
 */
export function wallCaps(floor = MAP_FLOORS[0]!): Pix {
  const W = MAP_W;
  const H = floor.height;
  const kind = new Uint8Array(W * H);
  const theme: Theme[] = new Array<Theme>(W * H).fill("flow");
  const set = (x: number, worldY: number, k: number, th?: Theme) => {
    const y = worldY - floor.top;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    kind[y * W + x] = k;
    if (th) theme[y * W + x] = th;
  };
  for (const r of ROOMS) {
    const { x0, y0, x1, y1 } = r.rect;
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      set(x, y0 - 3, CAP_CAP, r.theme);
      set(x, y1 + 1, CAP_CAP, r.theme);
    }
    for (let y = y0 - 3; y <= y1 + 1; y++) {
      set(x0 - 1, y, CAP_CAP, r.theme);
      set(x1 + 1, y, CAP_CAP, r.theme);
    }
  }
  for (const r of ROOMS) {
    const { x0, y0, x1, y1 } = r.rect;
    for (let y = y0 - 2; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, CAP_IN);
  }
  // doors continue the cap band (their own art covers the cell), so the band runs into them cleanly
  for (const d of DOORS) for (const c of doorCells(d)) if (kind[(c.ty - floor.top) * W + c.tx] === CAP_CAP) set(c.tx, c.ty, CAP_CAP);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? CAP_VOID : kind[y * W + x]!);

  const p = new Pix(W * 16, H * 16);
  const d = p.d;
  const PW = p.w;
  const NB: Array<[number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  const cellCache = new Map<string, Uint32Array>();
  const pals: Record<Theme, CapPal> = { lab: capPal("lab"), flow: capPal("flow"), obs: capPal("obs") };
  const relN: number[] = [];
  const relM: number[] = [];
  for (let cy = 0; cy < H; cy++)
    for (let cx = 0; cx < W; cx++) {
      const k = at(cx, cy);
      if (k === CAP_IN) continue;
      // the neighbours that matter: caps around a void cell, rooms and void around a cap
      relN.length = 0;
      relM.length = 0;
      const nk: number[] = [];
      for (let n = 0; n < 8; n++) {
        const m = at(cx + NB[n]![0], cy + NB[n]![1]);
        nk.push(m);
        if (k === CAP_VOID ? m === CAP_CAP : m !== CAP_CAP) {
          relN.push(n);
          relM.push(m);
        }
      }
      if (k === CAP_VOID && !relN.length) continue;
      const th = theme[cy * W + cx]!;
      const horiz = (nk[0] === CAP_CAP || nk[1] === CAP_CAP) && nk[2] !== CAP_CAP && nk[3] !== CAP_CAP;
      const vert = (nk[2] === CAP_CAP || nk[3] === CAP_CAP) && nk[0] !== CAP_CAP && nk[1] !== CAP_CAP;
      // most cells share a configuration: paint each one once and copy it
      const key = `${k}${th}${nk.join("")}${horiz ? "h" + (cx % 4) : vert ? "v" + (cy % 4) : "c"}`;
      let cell = cellCache.get(key);
      if (!cell) {
        cell = k === CAP_VOID ? voidCell(relN) : capCell(pals[th], th, relN, relM, horiz, vert, cx, cy);
        cellCache.set(key, cell);
      }
      for (let j = 0; j < 16; j++) {
        const row = (cy * 16 + j) * PW + cx * 16;
        for (let i = 0; i < 16; i++) if (cell[j * 16 + i]) d[row + i] = cell[j * 16 + i]!;
      }
    }
  return p;
}

/** Shadow of the wall tops on a void cell: three fading pixels next to each cap. */
function voidCell(relN: readonly number[]): Uint32Array {
  const shade = [alpha(K("#05050f"), 150), alpha(K("#05050f"), 95), alpha(K("#05050f"), 50)];
  const out = new Uint32Array(256);
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      let dc = 99;
      for (const n of relN) dc = Math.min(dc, capDist(n, i, j));
      if (dc < 3) out[j * 16 + i] = shade[dc]!;
    }
  return out;
}

/** Chebyshev distance (pixels) from (i, j) of a cell to its neighbour cell in direction n (W, E, N, S, NW, NE, SW, SE). */
function capDist(n: number, i: number, j: number): number {
  switch (n) {
    case 0: return i;
    case 1: return 15 - i;
    case 2: return j;
    case 3: return 15 - j;
    case 4: return Math.max(i, j);
    case 5: return Math.max(15 - i, j);
    case 6: return Math.max(i, 15 - j);
    default: return Math.max(15 - i, 15 - j);
  }
}

function capCell(pal: CapPal, th: Theme, relN: readonly number[], relM: readonly number[], horiz: boolean, vert: boolean, cx: number, cy: number): Uint32Array {
  const out = new Uint32Array(256);
  const dist = capDist;
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      let dS = 99; // to the room below (the lip facing the viewer)
      let dI = 99; // to the room on any other side
      let dO = 99; // to the void
      for (let r = 0; r < relN.length; r++) {
        const n = relN[r]!;
        const dd = dist(n, i, j);
        if (relM[r] === CAP_IN) {
          if (n === 3 || n === 6 || n === 7) dS = Math.min(dS, dd);
          else dI = Math.min(dI, dd);
        } else dO = Math.min(dO, dd);
      }
      const dIn = Math.min(dS, dI);
      const gx = cx * 16 + i;
      const gy = cy * 16 + j;
      let c: C;
      if (dO === 0) c = pal.out;
      else if (dIn === 0) c = dS <= dI ? pal.lipS : pal.lip;
      else if (dIn === 1) c = pal.lip2;
      else if (dO === 1) c = pal.dark;
      else if (dIn === pal.trimAt && dO > 2) c = pal.trim;
      else if (dIn === pal.trimAt + 1 && dO > 2) c = pal.trimLo;
      else {
        // panels: alternate tones every two tiles, a seam (dark + lit pixel) between them
        const along = horiz ? gx : vert ? gy : -1;
        c = along >= 0 && Math.floor(along / 32) % 2 ? pal.alt : pal.base;
        if (along >= 0) {
          const m = along % 32;
          if (m === 0) c = pal.seam;
          else if (m === 1) c = pal.seamHi;
          // studs either side of each seam (Flow Deck rivets, brass studs in the Observatory, screws in the lab)
          const across = horiz ? gy % 16 : gx % 16;
          const s0 = th === "lab" ? 16 : 4;
          if ((m === s0 || m === 32 - s0) && across === 8) c = pal.stud;
          if ((m === s0 + 1 || m === 33 - s0) && across === 9) c = pal.studLo;
        } else {
          // corner and junction plates: a square boss
          const r = Math.max(Math.abs(i - 7.5), Math.abs(j - 7.5));
          if (r < 2.5) c = pal.alt;
          else if (r < 3.5) c = pal.seam;
          if (r < 1) c = pal.stud;
        }
      }
      out[j * 16 + i] = c;
    }
  return out;
}

/** Width of one wall-face repeat, art pixels (four tiles: panels vary inside it). */
export const WALL_REPEAT = 64;

/** Repeating 64 × 32 wall face: upper panels, a rail, lower panels and a baseboard. */
export function wallFace(theme: Theme): Pix {
  const c = WALL[theme];
  const W = WALL_REPEAT;
  const p = new Pix(W, 32);
  const up = ramp(c.upper);
  const lo = ramp(c.lower);
  const rail = ramp(c.rail);
  const base = ramp(c.base);
  // panel tones vary a little from panel to panel
  for (let k = 0; k < W / 16; k++) {
    const x0 = k * 16;
    const tone = [0, 0.012, -0.01, 0.006][k]!;
    p.rect(x0, 0, 16, 20, tone ? shift(up.b, tone) : up.b);
    p.rect(x0, 20, 16, 9, tone ? shift(lo.b, tone * 0.6) : lo.b);
  }
  p.hl(0, W - 1, 0, up.d);
  p.hl(0, W - 1, 1, up.s);
  p.rect(0, 29, W, 3, base.b);
  p.hl(0, W - 1, 29, base.l);
  p.hl(0, W - 1, 31, base.s);
  for (let k = 0; k < W / 16; k++) {
    const x0 = k * 16;
    // the lab and the Observatory have one wide panel per repeat (no seam between panels 2 and 3)
    const seam = theme === "flow" || k !== 1;
    if (seam) p.vl(x0 + 15, 2, 19, K(c.seam));
    if (seam) p.vl(x0 + 16 < W ? x0 + 16 : 0, 2, 19, up.l);
    if (theme !== "flow") {
      p.vl(x0 + 15, 23, 28, lo.s);
      p.vl(x0 + 16 < W ? x0 + 16 : 0, 23, 28, lo.l);
    }
  }
  if (theme === "flow") {
    for (let x = 0; x < W; x++) for (let y = 20; y < 23; y++) p.px(x, y, (x + y) % 6 < 3 ? rail.b : K("#2e3440"));
    p.hl(0, W - 1, 23, K("#3a424f"));
    for (let k = 0; k < W / 16; k++) {
      const x0 = k * 16;
      for (const [rx, ry] of [[2, 4], [13, 4], [2, 16], [13, 16]] as const) {
        p.px(x0 + rx, ry, K("#7c889a"));
        p.px(x0 + rx + 1, ry + 1, K("#3d4756"));
      }
      p.vl(x0 + 15, 24, 28, lo.s);
    }
    // panel 1: a louvred vent; panel 3: an inset service hatch
    for (let y = 7; y <= 13; y += 2) {
      p.hl(20, 27, y, K("#343c48"));
      p.hl(20, 27, y + 1, K("#66717f"));
    }
    p.frame(51, 6, 10, 9, up.s);
    p.hl(52, 59, 6, up.d);
    p.vl(51, 7, 14, up.d);
    p.hl(52, 60, 15, up.l);
    p.rect(54, 9, 4, 1, K("#3d4756"));
    // a low conduit runs along the lower wall, clamped every two tiles
    const pipe = ramp("#6d7888");
    p.hl(0, W - 1, 25, pipe.l);
    p.hl(0, W - 1, 26, pipe.b);
    p.hl(0, W - 1, 27, pipe.d);
    for (const x of [6, 38]) {
      p.rect(x, 24, 3, 5, K("#2e3440"));
      p.px(x + 1, 24, K("#8e9aa7"));
    }
  } else {
    p.hl(0, W - 1, 20, rail.l);
    p.hl(0, W - 1, 21, rail.b);
    p.hl(0, W - 1, 22, rail.s);
    if (theme === "lab") {
      for (let k = 0; k < W / 16; k++) {
        const x0 = k * 16;
        p.frame(x0 + 3, 24, 10, 4, lo.s);
        p.hl(x0 + 4, x0 + 11, 24, lo.d);
      }
      // scuffs left by trolleys and shoes on the lower panels
      for (const [x, y] of [[9, 27], [10, 27], [41, 28], [43, 27], [44, 27]] as const) p.px(x, y, shift(lo.b, -0.08));
      // a screw head at the top of every seam
      for (let k = 0; k < W / 16; k++) if (k !== 1) p.px(k * 16 + 15, 3, up.d);
    } else {
      const r = rng(31);
      for (let i = 0; i < 14; i++) p.px(1 + Math.floor(r() * (W - 2)), 3 + Math.floor(r() * 15), r() > 0.85 ? K("#7a78c4") : K("#5a59a0"));
      for (let k = 0; k < W / 16; k++) p.vl(k * 16 + 7, 24, 28, lo.s);
      // a brass stud on the wide panel
      p.px(23, 9, K("#c9a14a"));
      p.px(24, 10, K("#7a6236"));
    }
  }
  return p;
}

// ---------------------------------------------------------------- doors

function hazard(p: Pix, x: number, y: number, w: number, h: number, period = 6): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.px(x + i, y + j, (i + j) % period < period / 2 ? K("#e9b54a") : K("#2e3440"));
}

/** A warning lamp: a dark housing, the lit lens with a highlight, and a little glow either side. */
function doorLamp(p: Pix, cx: number, y: number, open: boolean): void {
  const lens = open ? ramp("#5fd17a") : ramp("#ff5a52");
  p.rect(cx - 4, y, 8, 3, K("#1d2129"));
  p.rect(cx - 3, y, 6, 2, lens.b);
  p.hl(cx - 3, cx + 2, y + 1, lens.s);
  p.px(cx - 2, y, lens.h);
  p.px(cx - 1, y, lens.l);
  p.px(cx - 5, y + 1, alpha(lens.l, 120));
  p.px(cx + 4, y + 1, alpha(lens.l, 120));
}

/** The end of a cap band where it meets a door: lit lips on both sides, like the wall tops (16 px wide). */
function capPost(p: Pix, x: number, y: number, w: number, h: number, theme: Theme, vertical: boolean): void {
  const c = capPal(theme);
  p.rect(x, y, w, h, c.base);
  if (vertical) {
    p.vl(x, y, y + h - 1, c.lip);
    p.vl(x + 1, y, y + h - 1, c.lip2);
    p.vl(x + w - 1, y, y + h - 1, c.lip);
    p.vl(x + w - 2, y, y + h - 1, c.lip2);
  } else {
    p.hl(x, x + w - 1, y + h - 1, c.lipS);
    p.hl(x, x + w - 1, y + h - 2, c.lip2);
  }
}

/** Side door (a gap in a vertical wall), 16 × len·16. */
export function sideDoor(len: number, open: boolean, theme: Theme): Pix {
  const H = len * 16;
  const c = WALL[theme];
  const p = new Pix(16, H);
  const fl = ramp(c.floor);
  p.rect(0, 0, 16, H, fl.b);
  p.vl(0, 0, H - 1, fl.s);
  p.vl(15, 0, H - 1, fl.s);
  // the posts continue the wall-top band; the door runs between them in a steel frame
  capPost(p, 0, 0, 16, 3, theme, true);
  capPost(p, 0, H - 3, 16, 3, theme, true);
  const fr = ramp("#4a5160");
  p.hl(1, 14, 2, fr.d);
  p.hl(1, 14, H - 3, fr.l);
  if (open) {
    // the leaves are drawn back into the posts: only their edges show
    p.rect(2, 3, 12, 1, K("#3a404d"));
    p.rect(2, H - 4, 12, 1, K("#3a404d"));
    p.hl(3, 12, 4, alpha(K("#1d2129"), 70));
    const ch = mixC(fl.b, K("#5ad1c8"), 0.45);
    for (let y = 7; y < H - 7; y += 6) {
      p.px(6, y, ch).px(7, y + 1, ch).px(6, y + 2, ch);
      p.px(9, y, ch).px(10, y + 1, ch).px(9, y + 2, ch);
    }
    doorLamp(p, 8, 0, true);
    return p;
  }
  // frame with a bevel: lit top-left, dark bottom-right, rivets down both sides
  p.rect(2, 3, 12, H - 6, fr.s);
  p.vl(2, 3, H - 4, fr.l);
  p.hl(2, 13, 3, fr.l);
  p.vl(13, 3, H - 4, fr.d);
  p.hl(2, 13, H - 4, fr.d);
  hazard(p, 3, 4, 10, H - 8);
  p.hl(3, 12, 4, K("#f7d27a"));
  p.hl(3, 12, H - 5, K("#a8822f"));
  p.vl(7, 4, H - 5, K("#1d2129"));
  p.vl(8, 4, H - 5, K("#5d6575"));
  for (let y = 6; y < H - 5; y += 8) {
    p.px(2, y, K("#aab4c0"));
    p.px(13, y + 1, K("#7c889a"));
  }
  doorLamp(p, 8, 0, false);
  return p;
}

/** Door through a bottom wall: the cap row plus the 2-row face of the room below; len·16 × 48. */
export function bottomDoor(len: number, open: boolean, theme: Theme): Pix {
  const W = len * 16;
  const c = WALL[theme];
  const p = new Pix(W, 48);
  const fl = ramp(c.floor);
  const post = ramp(c.cap);
  const lintel = ramp(c.capEdge);
  const cp = capPal(theme);
  p.rect(0, 0, W, 48, fl.b);
  for (let y = 3; y < 48; y += 4) p.hl(1, W - 2, y, fl.s);
  // side posts in the wall face below, bevelled
  p.rect(0, 16, 3, 32, post.b);
  p.rect(W - 3, 16, 3, 32, post.b);
  p.vl(0, 16, 47, post.l);
  p.vl(1, 16, 47, post.b);
  p.vl(2, 16, 47, post.d);
  p.vl(W - 3, 16, 47, post.l);
  p.vl(W - 1, 16, 47, post.d);
  for (const x of [1, W - 2]) for (const y of [22, 32, 42]) p.px(x, y, post.h);
  // the lintel: the wall top's lip runs across the door head
  p.rect(0, 14, W, 4, lintel.b);
  p.hl(0, W - 1, 14, cp.lipS);
  p.hl(0, W - 1, 15, lintel.l);
  p.hl(0, W - 1, 17, post.d);
  if (open) {
    // the shutter is rolled up into its housing: a dark slot under the wall top
    p.rect(2, 9, W - 4, 4, K("#2b313c"));
    p.hl(2, W - 3, 9, K("#4a5363"));
    p.hl(3, W - 4, 12, alpha(K("#1d2129"), 90));
    doorLamp(p, W / 2, 14, true);
    const ch = mixC(fl.b, K("#5ad1c8"), 0.5);
    for (const y of [26, 34])
      for (let i = 0; i < 4; i++) {
        p.px(W / 2 - 4 + i, y + i, ch);
        p.px(W / 2 + 3 - i, y + i, ch);
      }
    return p;
  }
  // the shutter housing seen from above: slats in a bevelled steel box with corner rivets
  const hs = ramp("#3a414e");
  p.rect(2, 2, W - 4, 11, hs.d);
  p.hl(2, W - 3, 2, hs.l);
  p.vl(2, 2, 12, hs.l);
  p.hl(2, W - 3, 12, K("#1d2129"));
  p.vl(W - 3, 2, 12, K("#1d2129"));
  for (let x = 5; x < W - 4; x += 4) {
    p.vl(x, 4, 10, hs.b);
    p.vl(x + 1, 4, 10, K("#232831"));
  }
  for (const [x, y] of [[3, 3], [W - 5, 3], [3, 10], [W - 5, 10]] as const) p.px(x, y, K("#aab4c0"));
  // the leaves: a bevelled frame around the hazard stripes, a seam down the middle
  const fr = ramp("#4a5160");
  p.rect(3, 18, W - 6, 30, fr.s);
  p.vl(3, 18, 47, fr.l);
  p.vl(W - 4, 18, 47, fr.d);
  hazard(p, 4, 19, W - 8, 28, 8);
  p.hl(4, W - 5, 19, K("#f7d27a"));
  p.hl(4, W - 5, 46, K("#a8822f"));
  p.vl(W / 2 - 1, 18, 47, K("#1d2129"));
  p.vl(W / 2, 18, 47, K("#5d6575"));
  for (const y of [24, 34, 44]) {
    p.px(3, y, K("#aab4c0"));
    p.px(W - 4, y + 1, K("#7c889a"));
  }
  doorLamp(p, W / 2, 14, false);
  return p;
}

// ---------------------------------------------------------------- wall decorations (W × 32)

const GLARE = (K("#ffffff") & 0x00ffffff) | (40 << 24);

/** What a window of the station looks out on: every window has its own view (instructor's note, 2026-11-23). */
export type SpaceSight = "mars" | "earth" | "moon" | "ringed" | "giant" | "nebula" | "comet" | null;

function spaceView(p: Pix, x: number, y: number, w: number, h: number, seed: number, planet: SpaceSight): void {
  p.rect(x, y, w, h, K("#121638"));
  p.dither(x, y + Math.floor(h * 0.55), w, h - Math.floor(h * 0.55), K("#1a1f4a"));
  if (planet === "nebula") {
    // a cloud of gas, dithered (the art bible allows dithering for nebulae), drawn under the stars
    p.dither(x + 3, y + 2, Math.min(13, w - 5), 7, K("#4a3a8f"));
    p.dither(x + 7, y + 5, Math.min(14, w - 9), 8, K("#7a4a9c"), 1);
    p.dither(x + 5, y + 10, Math.min(9, w - 7), 5, K("#2f5a9a"));
  }
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 22; i++) p.px(x + Math.floor(r() * w), y + Math.floor(r() * h), r() > 0.8 ? K("#ffffff") : K("#7f88c8"));
  if (planet === "nebula") {
    p.px(x + 9, y + 6, K("#ffd6f2"));
    p.px(x + Math.min(15, w - 3), y + 9, K("#ffd6f2"));
  } else if (planet === "moon") {
    // a pale moon, lit from the top left, with two craters
    const px = x + w - 8;
    const py = y + 6;
    p.ell(px, py, 4, 4, K("#c9cdd8"));
    p.px(px - 2, py - 2, K("#eef0f6")).px(px - 1, py - 3, K("#eef0f6"));
    p.px(px + 1, py - 1, K("#8f95a6")).px(px - 1, py + 1, K("#8f95a6")).px(px + 2, py + 2, K("#8f95a6"));
  } else if (planet === "ringed") {
    // a small planet with a ring seen almost edge-on
    const px = x + Math.floor(w * 0.62);
    const py = y + 7;
    p.hl(px - 6, px + 6, py + 1, K("#a8874a"));
    p.ell(px, py, 3, 3, K("#e3c27a"));
    p.px(px - 1, py - 2, K("#f6e7b8"));
    p.hl(px - 6, px - 4, py, K("#f2e2b0")).hl(px + 4, px + 6, py, K("#f2e2b0"));
    p.hl(px - 3, px + 3, py + 1, K("#f2e2b0"));
  } else if (planet === "giant") {
    // a banded giant, half out of view at the lower right
    const cx = x + w - 5;
    const cy = y + h - 4;
    const bands = ["#e8c49a", "#c98f5a", "#e8c49a", "#a8643c", "#c98f5a", "#e8c49a", "#a8643c"];
    for (let dy = -7; dy <= 7; dy++) {
      const half = Math.round(Math.sqrt(49 - dy * dy));
      const yy = cy + dy;
      if (yy < y || yy >= y + h) continue;
      const x0 = Math.max(x, cx - half);
      const x1 = Math.min(x + w - 1, cx + half);
      if (x1 >= x0) p.hl(x0, x1, yy, K(bands[Math.floor((dy + 7) / 2) % bands.length]!));
    }
    p.px(cx - 4, cy - 5, K("#f6e2c4"));
  } else if (planet === "comet") {
    // a comet: a bright head and a tail that fades away from it
    const hx = x + Math.floor(w * 0.35);
    const hy = y + Math.floor(h * 0.6);
    p.px(hx, hy, K("#ffffff")).px(hx + 1, hy, K("#cfe9ff")).px(hx, hy - 1, K("#cfe9ff"));
    for (let i = 1; i <= 6; i++) p.px(hx + 1 + i, hy - i, i < 3 ? K("#cfe9ff") : K("#7f88c8"));
    for (let i = 2; i <= 5; i++) p.px(hx + 2 + i, hy - i + 1, K("#5c66a8"));
  } else if (planet === "mars") {
    const px = x + w - 7;
    const py = y + 5;
    p.ell(px, py, 3, 3, K("#d0784a"));
    p.px(px - 1, py - 2, K("#f2b48a"));
    p.px(px + 1, py + 1, K("#9c4f33"));
  } else if (planet === "earth") {
    const sub = new Pix(w, h);
    const cx = w * 0.6;
    const cy = h + 14;
    sub.ell(cx, cy, 34, 20, K("#3a78cf"));
    sub.ell(cx - 10, cy - 15, 9, 3, K("#5fae6a"));
    sub.ell(cx + 9, cy - 17, 6, 2, K("#5fae6a"));
    sub.ell(cx + 20, cy - 12, 4, 2, K("#79c07a"));
    sub.ell(cx - 2, cy - 18, 5, 1, K("#eef6ff"));
    sub.ring(cx, cy, 34, 20, K("#a6dcff"));
    p.blit(sub, x, y);
  }
  for (let i = 0; i < Math.min(w, h) - 4; i++) if (i % 3 !== 2) p.px(x + 3 + i, y + h - 3 - i, GLARE);
}

function framedWindow(p: Pix, W: number, seed: number, planet: SpaceSight): void {
  const fr = ramp("#7c889a");
  p.rrect(1, 3, W - 2, 22, fr.b, 2);
  p.hl(3, W - 4, 3, fr.l);
  p.hl(2, W - 3, 24, fr.s);
  spaceView(p, 3, 5, W - 6, 18, seed, planet);
  p.rect(2, 25, W - 4, 2, K("#a4afbd"));
  p.hl(2, W - 3, 26, K("#7c889a"));
}

function paper(p: Pix, x: number, y: number, w: number, h: number, bg = "#fbf6ea"): void {
  const pr = ramp(bg);
  p.rect(x, y, w, h, pr.b);
  p.vl(x + w - 1, y + 1, y + h - 1, pr.s);
  p.hl(x + 1, x + w - 1, y + h - 1, pr.s);
  p.px(x + Math.floor(w / 2), y, K("#d9534f"));
}

/** `sight`: what a `window` looks out on (default: Mars from a wide window, stars from a narrow one). */
export function wallDecor(kind: WallDecorKind, W: number, sight?: SpaceSight): Pix {
  const p = new Pix(W, 32);
  switch (kind) {
    // the Command Deck's two panels, dark until a launch lights them (the scene swaps in lit stages: metroPanel)
    case "metro_rnaseq":
      return metroPanel("rnaseq", 0, false, W);
    case "metro_de":
      return metroPanel("de", 0, false, W);
    case "count_pipe":
      return countPipe(W);
    case "board":
      return board(W);
    case "airlock": {
      const cx = W / 2;
      hazard(p, 3, 28, W - 6, 3);
      const rim = ramp("#8f99a8");
      p.ell(cx, 15, 13, 13, rim.s);
      p.ell(cx, 14.5, 12, 12, rim.b);
      p.ring(cx, 14.5, 12, 12, rim.l);
      p.ell(cx, 15, 9, 9, rim.s);
      p.ell(cx, 15, 5, 5, K("#1b2148"));
      p.px(cx - 2, 13, K("#ffffff"));
      p.px(cx + 1, 16, K("#8f97d6"));
      p.px(cx - 3, 12, K("#5c66a8"));
      for (let a = 0; a < 8; a++) p.px(Math.round(cx + Math.cos((a * Math.PI) / 4) * 10.5 - 0.5), Math.round(15 + Math.sin((a * Math.PI) / 4) * 10.5 - 0.5), rim.d);
      p.rect(W - 6, 3, 3, 2, K("#7bd389"));
      return p;
    }
    case "window": {
      const view = sight === undefined ? (W >= 32 ? "mars" : null) : sight;
      // each view has its own stars too
      framedWindow(p, W, W * 7 + 1 + (view ? view.length * 13 + view.charCodeAt(0) : 0), view);
      return p;
    }
    case "window_earth":
      framedWindow(p, W, W * 7 + 3, "earth");
      return p;
    case "poster_dogma":
      paper(p, 2, 4, 12, 17);
      for (let x = 4; x <= 11; x++) {
        p.px(x, 6 + (x % 2), K("#3f7fd1"));
        p.px(x, 8 - (x % 2), K("#e07a3c"));
      }
      p.hl(7, 8, 10, K("#8a8f9c"));
      for (let x = 4; x <= 11; x++) p.px(x, 12 + (x % 2), K("#e07a3c"));
      p.hl(7, 8, 15, K("#8a8f9c"));
      for (const [x, y, c] of [[4, 17, "#7bd389"], [6, 18, "#f2c14e"], [8, 17, "#b28dff"], [10, 18, "#7bd389"]] as const) p.hl(x, x + 1, y, K(c));
      return p;
    case "poster_pcr":
      paper(p, 2, 4, 12, 17);
      p.vl(4, 6, 18, K("#5b5f6e"));
      p.hl(4, 12, 18, K("#5b5f6e"));
      for (const [x, y] of [[5, 17], [6, 17], [7, 17], [8, 16], [9, 15], [10, 13], [10, 12], [11, 10], [11, 9], [12, 7]] as const) p.px(x, y, K("#e0622e"));
      return p;
    case "poster_safety":
      paper(p, 2, 4, 12, 17, "#f3f8ff");
      p.rect(4, 7, 8, 5, K("#3f7fd1"));
      p.rect(5, 8, 2, 2, K("#cfe9ff"));
      p.rect(9, 8, 2, 2, K("#cfe9ff"));
      p.hl(7, 8, 9, K("#2b5ea0"));
      p.hl(4, 11, 15, K("#3f7fd1"));
      p.hl(5, 10, 17, K("#9fb4cf"));
      return p;
    case "clock":
      p.ell(8, 11, 6, 6, K("#4a3e48"));
      p.ell(8, 11, 5, 5, K("#fbf8f0"));
      p.vl(8, 7, 11, K("#3a2e3a"));
      p.hl(8, 10, 11, K("#3a2e3a"));
      for (const [x, y] of [[8, 6], [13, 11], [8, 15], [3, 11]] as const) p.px(x, y, K("#8a7d86"));
      p.px(8, 6, K("#d9534f"));
      return p;
    case "eyewash": {
      const g = ramp("#3fa36b");
      p.rect(3, 5, 10, 10, g.b);
      p.hl(3, 12, 5, g.l);
      p.hl(3, 12, 14, g.s);
      p.hl(5, 10, 9, K("#ffffff"));
      p.hl(6, 9, 8, K("#ffffff"));
      p.hl(6, 9, 10, K("#ffffff"));
      p.hl(7, 8, 9, g.d);
      return p;
    }
    case "pipes": {
      const pipes = [
        { y: 5, c: "#8d97a6" },
        { y: 11, c: "#5fb3a8" },
        { y: 17, c: "#b8754a" },
      ];
      for (const pp of pipes) {
        const r = ramp(pp.c);
        p.hl(0, W - 1, pp.y, r.l);
        p.hl(0, W - 1, pp.y + 1, r.b);
        p.hl(0, W - 1, pp.y + 2, r.s);
        p.hl(0, W - 1, pp.y + 3, r.d);
      }
      for (let x = 6; x < W; x += 16)
        for (const pp of pipes) {
          p.rect(x, pp.y - 1, 2, 6, K("#3a404d"));
          p.px(x, pp.y - 1, K("#5d6575"));
        }
      for (const [x, y] of [[Math.floor(W * 0.3), 4], [Math.floor(W * 0.75), 16]] as const) {
        p.ring(x + 0.5, y + 2.5, 2.5, 2.5, K("#d9534f"));
        p.px(x, y + 2, K("#ff9a8f"));
      }
      return p;
    }
    case "dome_window": {
      const fr = ramp("#3a3870");
      const cx = W / 2;
      const glass = new Pix(W, 32);
      glass.ell(cx, 16, W / 2 - 2, 14, 1);
      glass.rect(2, 16, W - 4, 13, 1);
      const view = new Pix(W, 32);
      spaceView(view, 0, 0, W, 32, 77, null);
      for (let x = 0; x < W; x++) {
        const h = 23 + Math.round(Math.sin(x / 5) * 2 + Math.sin(x / 2.3));
        for (let y = h; y < 32; y++) view.px(x, y, y === h ? K("#4fae86") : K("#2f7a64"));
      }
      for (let y = 0; y < 32; y++) for (let x = 0; x < W; x++) if (glass.get(x, y)) p.px(x, y, view.get(x, y));
      p.outline(fr.b);
      p.outline(fr.d);
      p.hl(1, W - 2, 29, fr.l);
      return p;
    }
    case "star_chart": {
      const sx = W / 48;
      p.rect(2, 3, W - 4, 23, K("#7a6236"));
      p.rect(3, 4, W - 6, 21, K("#141838"));
      p.hl(2, W - 3, 3, K("#c9a14a"));
      const stars: Array<[number, number]> = [[8, 8], [15, 13], [22, 9], [30, 15], [38, 7], [12, 20], [26, 21], [40, 20]];
      const links: Array<[number, number]> = [[0, 1], [1, 2], [2, 4], [1, 5], [3, 6], [3, 7], [2, 3]];
      for (const [a, b] of links) p.line(stars[a]![0] * sx, stars[a]![1], stars[b]![0] * sx, stars[b]![1], K("#4f6bb8"));
      for (const [x, y] of stars) {
        p.px(x * sx, y, K("#ffffff"));
        p.px(x * sx + 1, y, K("#9fb2ff"));
      }
      return p;
    }
    case "fish_ladder": {
      const st = ramp("#7e8798");
      const steps = 4;
      const sw = Math.round(W / steps);
      for (let i = 0; i < steps; i++) {
        const top = 6 + i * 5;
        const x0 = i * sw;
        p.rect(x0, top, sw, 32 - top, st.b);
        p.vl(x0, top, 31, st.l);
        p.hl(x0, x0 + sw - 1, top, K("#7fd0ff"));
        p.hl(x0, x0 + sw - 1, top + 1, K("#4aa3d9"));
        if (i < steps - 1) for (let y = top + 2; y < top + 7; y++) p.px(x0 + sw - 1, y, y % 2 ? K("#9fdcff") : K("#4aa3d9"));
      }
      for (const [x, y] of [[Math.round(sw * 0.6), 3], [Math.round(sw * 2.4), 8]] as const) {
        p.hl(x, x + 2, y, K("#f08a7a"));
        p.px(x + 1, y - 1, K("#ffb3a3"));
        p.px(x - 1, y - 1, K("#e06a5a"));
        p.px(x - 1, y + 1, K("#e06a5a"));
      }
      return p;
    }
    case "sconce":
      sconce(p, W / 2);
      return p;
    case "lamp_brass":
      brassLamp(p, W / 2);
      return p;
    case "beacon":
      beacon(p, W / 2);
      return p;
    case "vent":
      wallVent(p, W);
      return p;
    case "outlet": {
      const cx = Math.floor(W / 2);
      p.rrect(cx - 5, 23, 10, 6, K("#bdb6a6"));
      p.rrect(cx - 5, 23, 10, 5, K("#f6f3ea"));
      p.hl(cx - 4, cx + 3, 23, K("#ffffff"));
      for (const sx of [cx - 3, cx + 1]) {
        p.rect(sx, 25, 2, 2, K("#c9c2b2"));
        p.px(sx, 25, K("#6d6558"));
        p.px(sx + 1, 26, K("#6d6558"));
      }
      return p;
    }
    case "extinguisher":
      extinguisher(p, W / 2);
      return p;
    case "intercom": {
      const cx = Math.floor(W / 2);
      const pr = ramp("#8a95a3");
      p.rrect(cx - 4, 5, 8, 12, pr.d);
      p.rrect(cx - 4, 5, 8, 11, pr.b);
      p.hl(cx - 3, cx + 2, 5, pr.l);
      p.vl(cx - 4, 6, 14, pr.l);
      for (let y = 7; y <= 10; y++) for (let x = cx - 3; x <= cx + 2; x++) if ((x + y) % 2 === 0) p.px(x, y, K("#3d4552"));
      p.rect(cx - 3, 12, 3, 2, K("#e9b54a"));
      p.px(cx - 3, 12, K("#ffe08a"));
      p.px(cx + 1, 12, K("#7bd389"));
      p.px(cx + 1, 13, K("#3f7a4c"));
      return p;
    }
    case "frame_pic":
      framedPicture(p, W);
      return p;
    case "gate_arch": {
      const gold = ramp("#d8a940");
      const cx = W / 2;
      p.rect(3, 10, 5, 22, gold.b);
      p.rect(W - 8, 10, 5, 22, gold.b);
      p.vl(3, 10, 31, gold.l);
      p.vl(W - 4, 10, 31, gold.d);
      const arch = new Pix(W, 32);
      arch.ell(cx, 14, cx - 3, 12, 1);
      const hole = new Pix(W, 32);
      hole.ell(cx, 15, cx - 8, 9, 1);
      for (let y = 0; y < 16; y++) for (let x = 0; x < W; x++) if (arch.get(x, y) && !hole.get(x, y)) p.px(x, y, y < 5 ? gold.l : gold.b);
      p.rect(8, 15, W - 16, 17, K("#f3e6c4"));
      p.dither(8, 15, W - 16, 17, K("#efe0b6"));
      p.hl(8, W - 9, 31, K("#d9c99f"));
      const label = "padj < 0.05";
      const tw = textWidth(label);
      p.rect(Math.round(cx - tw / 2 - 2), 1, tw + 4, 8, K("#5b3f1c"));
      text(p, label, Math.round(cx - tw / 2), 2, K("#ffe08a"));
      return p;
    }
  }
  return p;
}

/** A soft halo painted onto the wall around a light (translucent, two steps). */
function halo(p: Pix, cx: number, cy: number, rx: number, ry: number, c: string, a = 44): void {
  p.ell(cx, cy, rx, ry, alpha(K(c), a));
  p.ell(cx, cy, rx * 0.62, ry * 0.62, alpha(K(c), Math.round(a * 0.9)));
}

/** Bench Deck wall light: a white shade on a steel bracket with a warm glow. */
function sconce(p: Pix, cx: number): void {
  cx = Math.floor(cx);
  halo(p, cx, 8, 7.5, 6.5, "#fff3c4");
  const st = ramp("#8a96a5");
  p.rect(cx - 1, 11, 2, 3, st.b);
  p.hl(cx - 3, cx + 2, 14, st.s);
  p.hl(cx - 2, cx + 1, 13, st.l);
  p.rrect(cx - 4, 4, 8, 6, K("#f6f7f2"));
  p.hl(cx - 3, cx + 2, 4, K("#ffffff"));
  p.hl(cx - 4, cx + 3, 9, K("#c8d2d4"));
  p.vl(cx + 3, 5, 8, K("#dfe5e4"));
  p.hl(cx - 2, cx + 1, 10, K("#ffe7a0"));
  p.px(cx - 3, 5, K("#ffffff"));
}

/** Observatory wall lamp: a glowing globe in a brass cup on a brass arm. */
function brassLamp(p: Pix, cx: number): void {
  cx = Math.floor(cx);
  halo(p, cx, 8, 7.5, 7, "#ffcf6e", 40);
  const br = ramp("#c9a14a");
  p.rrect(cx - 2, 12, 4, 7, br.s);
  p.vl(cx - 2, 13, 17, br.l);
  p.px(cx, 15, br.h);
  p.rect(cx - 1, 10, 2, 2, br.b);
  p.ell(cx, 7, 3, 3, K("#ffe08a"));
  p.ell(cx - 0.5, 6.5, 1.5, 1.5, K("#fff6d6"));
  p.px(cx - 1, 5, K("#ffffff"));
  p.hl(cx - 3, cx + 2, 9, br.b);
  p.hl(cx - 2, cx + 1, 10, br.s);
  p.px(cx - 3, 9, br.l);
  p.hl(cx - 1, cx, 3, br.b);
}

/** Flow Deck warning beacon beside a blast door: an amber dome on a dark base. */
function beacon(p: Pix, cx: number): void {
  cx = Math.floor(cx);
  halo(p, cx, 6, 7, 5.5, "#ffb340", 42);
  p.rect(cx - 3, 9, 6, 3, K("#2e3440"));
  p.hl(cx - 3, cx + 2, 9, K("#5d6575"));
  p.px(cx - 3, 11, K("#1d2129"));
  p.ell(cx, 7, 2.5, 3, K("#f2a23a"));
  p.hl(cx - 2, cx + 1, 8, K("#c9741f"));
  p.vl(cx - 1, 5, 6, K("#ffe0a0"));
  p.px(cx, 4, K("#ffc870"));
  p.vl(cx + 1, 5, 8, K("#c9741f"));
  // a steel cage over the dome
  p.px(cx, 6, K("#5d4630"));
  p.px(cx, 8, K("#5d4630"));
}

/** A steel ventilation grille with screws (works on every deck's wall). */
function wallVent(p: Pix, W: number): void {
  const w = W >= 32 ? 22 : 12;
  const x0 = Math.floor((W - w) / 2);
  const y0 = 5;
  const h = 9;
  const st = ramp("#8d97a6");
  p.rect(x0, y0, w, h, st.b);
  p.hl(x0, x0 + w - 1, y0, st.l);
  p.vl(x0, y0, y0 + h - 1, st.l);
  p.hl(x0, x0 + w - 1, y0 + h - 1, st.d);
  p.vl(x0 + w - 1, y0, y0 + h - 1, st.d);
  for (let y = y0 + 2; y < y0 + h - 2; y += 2) {
    p.hl(x0 + 2, x0 + w - 3, y, K("#262b33"));
    p.hl(x0 + 2, x0 + w - 3, y + 1, st.s);
  }
  for (const [x, y] of [[x0 + 1, y0 + 1], [x0 + w - 2, y0 + 1], [x0 + 1, y0 + h - 2], [x0 + w - 2, y0 + h - 2]] as const) p.px(x, y, st.h);
}

/** A fire extinguisher on a wall bracket, under a small pictogram sign (no text). */
function extinguisher(p: Pix, cx: number): void {
  cx = Math.floor(cx);
  // sign: a red square with a white flame
  p.rect(cx - 3, 1, 6, 6, K("#c8372d"));
  p.hl(cx - 3, cx + 2, 1, K("#e65a4c"));
  p.vl(cx - 1, 3, 5, K("#ffffff"));
  p.vl(cx, 2, 5, K("#ffffff"));
  p.px(cx + 1, 4, K("#ffffff"));
  p.px(cx + 1, 5, K("#ffffff"));
  const red = ramp("#d9443a");
  p.rect(cx - 1, 9, 2, 2, K("#2a2e36"));
  p.hl(cx - 2, cx + 2, 10, K("#3a3f49"));
  p.rrect(cx - 3, 11, 6, 16, red.b, 2);
  p.vl(cx - 2, 12, 25, red.l);
  p.px(cx - 2, 13, red.h);
  p.vl(cx + 2, 12, 25, red.s);
  p.hl(cx - 2, cx + 1, 26, red.d);
  p.hl(cx - 3, cx + 2, 17, K("#8a96a5"));
  p.hl(cx - 3, cx + 2, 18, K("#5d6575"));
  // label band and hose
  p.rect(cx - 1, 20, 3, 3, K("#f3efe4"));
  p.px(cx + 3, 11, K("#2a2e36"));
  p.vl(cx + 4, 12, 20, K("#2a2e36"));
  p.px(cx + 3, 21, K("#2a2e36"));
}

/** A small framed picture: a histology slide (16 px) or a landscape of Earth (32 px and wider). */
function framedPicture(p: Pix, W: number): void {
  const wide = W >= 32;
  const fw = wide ? 24 : 12;
  const fh = wide ? 14 : 11;
  const x0 = Math.floor((W - fw) / 2);
  const y0 = 4;
  const fr = ramp("#9a6a43");
  p.rect(x0, y0, fw, fh, fr.b);
  p.hl(x0, x0 + fw - 1, y0, fr.l);
  p.vl(x0, y0, y0 + fh - 1, fr.l);
  p.hl(x0, x0 + fw - 1, y0 + fh - 1, fr.d);
  p.vl(x0 + fw - 1, y0, y0 + fh - 1, fr.s);
  const ix = x0 + 2;
  const iy = y0 + 2;
  const iw = fw - 4;
  const ih = fh - 4;
  if (!wide) {
    // a micrograph seen down a microscope: a round field of H&E-stained cells
    // (pink cytoplasm, purple nuclei) on the black of the eyepiece
    p.rect(ix, iy, iw, ih, K("#1d1a24"));
    const fx = ix + iw / 2;
    const fy = iy + ih / 2;
    p.ell(fx, fy, iw / 2 - 0.2, ih / 2 - 0.2, K("#f3dbe6"));
    for (const [dx, dy] of [[-2, -2], [1, -2], [-3, 1], [0, 0], [2, 1], [-1, 2]] as const) {
      p.px(fx + dx, fy + dy, K("#e2a3c0"));
      p.px(fx + dx + 1, fy + dy, K("#7a4aa0"));
    }
    p.px(fx - 2, fy - 3, K("#ffffff"));  } else {
    // a homesick landscape: sky, a sun, hills and a lake
    p.rect(ix, iy, iw, ih, K("#9fd3f0"));
    p.hl(ix, ix + iw - 1, iy, K("#bfe3f6"));
    p.ell(ix + iw - 5, iy + 3, 1.5, 1.5, K("#ffe08a"));
    for (let x = 0; x < iw; x++) {
      const hgt = Math.round(4 + Math.sin(x / 3) * 1.6 + (x > iw / 2 ? 1 : 0));
      for (let y = ih - hgt; y < ih; y++) p.px(ix + x, iy + y, y === ih - hgt ? K("#7fc06b") : K("#5a9a55"));
    }
    p.ell(ix + 6, iy + ih - 2, 4, 1, K("#4f8fd0"));
    p.px(ix + 4, iy + ih - 2, K("#cfeaff"));
  }
  // a little light glare across the glass
  p.px(ix + 1, iy, alpha(K("#ffffff"), 120));
}

// ---------------------------------------------------------------- floor decals

export function decal(kind: DecalKind, W: number, D: number): Pix {
  const p = new Pix(W, D);
  const cx = W / 2;
  const cy = D / 2;
  switch (kind) {
    case "command_dais": {
      const steel = ramp("#586e88");
      p.rect(1, 2, W - 2, D - 3, steel.o);
      p.rect(4, 4, W - 8, D - 8, steel.s);
      p.rect(8, 8, W - 16, D - 16, steel.b);
      p.hl(4, W - 5, 4, steel.l);
      for (const x of [5, W - 7]) {
        p.vl(x, 9, D - 10, steel.h);
        for (let y = 13; y < D - 12; y += 12) p.rect(x, y, 2, 5, K("#80d4e5"));
      }
      for (const y of [13, D - 14]) {
        p.hl(15, W - 16, y, steel.s);
        p.rect(W / 2 - 13, y, 26, 2, steel.l);
      }
      return p;
    }
    case "command_bus": {
      const steel = ramp("#354357");
      p.rrect(4, 1, 8, D - 2, steel.o);
      p.vl(5, 3, D - 4, steel.l);
      p.vl(10, 3, D - 4, steel.s);
      p.vl(7, 4, D - 5, K("#29546b"));
      for (let y = 8; y < D - 6; y += 16) {
        p.rect(6, y, 4, 6, steel.b);
        p.vl(7, y + 1, y + 4, K("#74c6d7"));
        p.px(8, y + 1, K("#91d9e5"));
      }
      return p;
    }
    case "pad":
      p.ring(cx, cy, W / 2 - 1, D / 2 - 1, K("#7fc9bf"));
      p.ring(cx, cy, W / 2 - 2, D / 2 - 2, K("#a6dcd4"));
      for (let a = 0; a < 16; a += 2) {
        const t = (a / 16) * Math.PI * 2;
        p.px(cx + Math.cos(t) * (W / 2 - 7) - 0.5, cy + Math.sin(t) * (D / 2 - 7) - 0.5, K("#8fd2c8"));
      }
      return p;
    case "hazard_box":
      for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) if (x < 2 || y < 2 || x >= W - 2 || y >= D - 2) p.px(x, y, (x + y) % 6 < 3 ? K("#e9b54a") : K("#4a4038"));
      return p;
    case "rug_round": {
      const r = ramp("#7fb0c4");
      p.ell(cx, cy, W / 2 - 1, D / 2 - 1, r.s);
      p.ell(cx, cy, W / 2 - 3, D / 2 - 3, r.b);
      p.ring(cx, cy, W / 2 - 6, D / 2 - 6, r.l);
      p.ring(cx, cy, W / 2 - 10, D / 2 - 9, r.s);
      p.ell(cx, cy, W / 2 - 16, D / 2 - 14, r.l);
      p.ring(cx, cy, W / 2 - 16, D / 2 - 14, mixC(r.l, K("#f2c14e"), 0.5));
      for (let y = Math.floor(cy) - 3; y <= cy + 3; y += 2) {
        p.px(0, y, K("#e8dfc8"));
        p.px(W - 1, y, K("#e8dfc8"));
      }
      return p;
    }
    case "dais":
      p.ell(cx, cy, W / 2 - 1, D / 2 - 1, K("#3d3b7a"));
      p.ring(cx, cy, W / 2 - 1, D / 2 - 1, K("#7d74c9"));
      p.ring(cx, cy, W / 2 - 6, D / 2 - 6, K("#a99be6"));
      p.ring(cx, cy, W / 2 - 11, D / 2 - 11, K("#7d74c9"));
      p.ell(cx, cy, 3, 3, K("#c9bdf5"));
      return p;
    case "mat":
      rubberMat(p, "#7aa3a0", "#a6cbc5", null);
      return p;
    case "mat_flow":
      // a steel-grey edge, not safety yellow: the gold objective ring often lands on these mats
      rubberMat(p, "#3a414b", "#4f5864", "#8e9aa7");
      return p;
    case "runner":
      runner(p);
      return p;
    case "vent_floor": {
      const st = ramp("#b8c0c6");
      p.rect(1, 2, W - 2, D - 4, st.s);
      p.rect(2, 3, W - 4, D - 6, K("#5d666f"));
      for (let x = 3; x < W - 3; x += 2) p.vl(x, 4, D - 5, K("#3a4048"));
      p.hl(1, W - 2, 2, st.l);
      p.hl(1, W - 2, D - 3, st.d);
      for (const [x, y] of [[2, 3], [W - 3, 3], [2, D - 4], [W - 3, D - 4]] as const) p.px(x, y, st.h);
      return p;
    }
    case "drain": {
      const st = ramp("#a9b2ba");
      p.ell(cx, cy, 5, 4.5, st.s);
      p.ell(cx, cy, 4, 3.5, K("#4a525c"));
      for (let x = Math.floor(cx) - 3; x <= cx + 2; x += 2) p.vl(x, Math.floor(cy) - 2, Math.floor(cy) + 1, K("#2b3038"));
      p.ring(cx, cy, 5, 4.5, st.b);
      p.px(cx - 2, cy - 4, st.h);
      p.px(cx + 2, cy + 4, st.d);
      return p;
    }
    case "cable_run":
      cableRun(p);
      return p;
    case "zone_tape": {
      const t = K("#e9b54a");
      const tl = K("#f7d27a");
      const arm = 7;
      for (const [x, y, sx, sy] of [[1, 1, 1, 1], [W - 2, 1, -1, 1], [1, D - 2, 1, -1], [W - 2, D - 2, -1, -1]] as const)
        for (let i = 0; i < arm; i++) {
          p.px(x + sx * i, y, t).px(x + sx * i, y + sy, i < arm - 1 ? t : 0);
          p.px(x, y + sy * i, t).px(x + sx, y + sy * i, i < arm - 1 ? t : 0);
          if (i % 3 === 0) p.px(x + sx * i, y, tl);
        }
      return p;
    }
    case "window_light":
      windowLight(p);
      return p;
    case "puddle": {
      const w = K("#5ab3d6");
      p.ell(cx, cy + 1, W / 2 - 3, D / 2 - 5, alpha(w, 90));
      p.ell(cx - 3, cy - 1, W / 4, D / 2 - 6, alpha(w, 90));
      p.ell(cx + 1, cy + 1, W / 2 - 6, D / 2 - 7, alpha(K("#8fd4ee"), 70));
      p.px(cx - 4, cy - 2, alpha(K("#ffffff"), 170)).px(cx - 3, cy - 2, alpha(K("#ffffff"), 110));
      p.px(cx + 3, cy + 2, alpha(K("#ffffff"), 120));
      return p;
    }
    case "emblem":
      emblem(p);
      return p;
    case "garden":
      garden(p);
      return p;
    case "screen_glow":
      screenGlow(p);
      return p;
    case "rug_lab":
      rugLab(p);
      return p;
    case "lamp_glow": {
      // a warm pool of light under a wall lamp: two soft steps, dithered at the rim
      const warm = K("#ffcf7a");
      for (let y = 0; y < D; y++)
        for (let x = 0; x < W; x++) {
          const dx = (x + 0.5 - cx) / (W / 2);
          const dy = (y + 0.5) / D;
          const r = dx * dx + dy * dy;
          if (r < 0.34) p.px(x, y, alpha(warm, 46));
          else if (r < 0.72 || (r < 0.95 && (x + y) % 2 === 0)) p.px(x, y, alpha(warm, 22));
        }
      return p;
    }
  }
  return p;
}

/**
 * The sample table area's rug (Bench Deck): a flat-woven rug in warm sand with a teal
 * and cream border, a diamond lattice and a small medallion at each corner;
 * fringed at both short ends. Quiet enough for tubes and markers to read on it.
 */
function rugLab(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const sand = ramp("#dcc8a2");
  const teal = ramp("#5ea69d");
  const cream = K("#f3ead6");
  p.rect(2, 1, W - 4, D - 2, sand.b);
  // border: dark edge, teal band, cream line, a thin teal inner line
  p.frame(2, 1, W - 4, D - 2, sand.d);
  p.frame(3, 2, W - 6, D - 4, teal.b);
  p.frame(4, 3, W - 8, D - 6, teal.b);
  p.frame(5, 4, W - 10, D - 8, cream);
  p.frame(7, 6, W - 14, D - 12, teal.s);
  // lattice: small diamonds on a 12-pixel grid, offset every other row
  let row = 0;
  for (let y = 13; y < D - 13; y += 6, row++)
    for (let x = 15 + (row % 2 ? 6 : 0); x < W - 14; x += 12) {
      p.px(x, y, sand.s);
      p.px(x - 1, y + 1, sand.s);
      p.px(x + 1, y + 1, sand.s);
      p.px(x, y + 2, sand.s);
      p.px(x, y + 1, sand.l);
    }
  // a medallion in each corner of the field
  for (const [cx, cy] of [[11, 10], [W - 12, 10], [11, D - 11], [W - 12, D - 11]] as const) {
    p.px(cx, cy - 1, teal.b).px(cx, cy + 1, teal.b).px(cx - 1, cy, teal.b).px(cx + 1, cy, teal.b);
    p.px(cx, cy, cream);
  }
  // a lit top edge and a shaded bottom edge give the rug a little thickness
  p.hl(3, W - 4, 1, sand.l);
  p.hl(3, W - 4, D - 2, sand.d);
  // fringe on the left and right ends
  for (let y = 2; y < D - 2; y += 2) {
    p.px(1, y, cream);
    p.px(0, y, K("#cdbd9b"));
    p.px(W - 2, y, cream);
    p.px(W - 1, y, K("#cdbd9b"));
  }
}

/**
 * Light of a wall of screens on the floor in front of it: a cool pool that
 * fades away from the wall in three steps, dithered where the steps meet.
 */
function screenGlow(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const glow = K("#7fd6e6");
  const levels = [64, 40, 22];
  for (let y = 0; y < D; y++)
    for (let x = 0; x < W; x++) {
      // distance from the wall (rows), wider in the middle than at the ends of the wall
      const edge = Math.min(x, W - 1 - x);
      const reach = D * (edge < 10 ? 0.45 + edge * 0.04 : 0.88);
      const t = (y + 0.5) / reach;
      if (t >= 1) continue;
      const band = t * levels.length;
      let lvl = Math.floor(band);
      // dither the last third of each band into the next one
      if (band - lvl > 0.66 && (x + y) % 2 === 0) lvl++;
      if (lvl >= levels.length) continue;
      p.px(x, y, alpha(glow, levels[lvl]!));
    }
}

/** A rubber floor mat: rounded, ribbed, with an edge line (a safety-yellow one on the Flow Deck). */
function rubberMat(p: Pix, body: string, rib: string, edge: string | null): void {
  const W = p.w;
  const D = p.h;
  const b = ramp(body);
  p.rrect(1, 2, W - 2, D - 3, b.d, 2);
  p.rrect(1, 2, W - 2, D - 4, b.b, 2);
  const e = edge ? K(edge) : K(rib);
  p.hl(3, W - 4, 3, e);
  p.hl(3, W - 4, D - 4, e);
  p.vl(2, 4, D - 5, e);
  p.vl(W - 3, 4, D - 5, e);
  for (let y = 5; y < D - 5; y += 2) for (let x = 4 + (y % 4 === 1 ? 1 : 0); x < W - 4; x += 3) p.px(x, y, K(rib));
  p.hl(3, W - 4, 2, b.l);
}

/** An Observatory carpet runner: plum field, brass borders, a diamond pattern down the middle. */
function runner(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const horiz = W >= D;
  const f = ramp("#5c2c4a");
  const brass = K("#c9a14a");
  p.rect(1, 1, W - 2, D - 2, f.b);
  p.frame(1, 1, W - 2, D - 2, f.d);
  if (horiz) {
    p.hl(2, W - 3, 3, brass);
    p.hl(2, W - 3, D - 4, brass);
    for (let x = 4; x < W - 4; x += 6) {
      p.px(x + 2, D / 2 - 1, f.l).px(x + 1, D / 2, f.l).px(x + 3, D / 2, f.l).px(x + 2, D / 2 + 1 - 1, f.h);
    }
    for (let y = 2; y < D - 2; y += 2) {
      p.px(0, y, K("#e8dcc0"));
      p.px(W - 1, y, K("#e8dcc0"));
    }
  } else {
    p.vl(3, 2, D - 3, brass);
    p.vl(W - 4, 2, D - 3, brass);
    for (let y = 5; y < D - 4; y += 8) {
      const x = Math.floor(W / 2);
      p.px(x, y - 2, f.l).px(x - 1, y - 1, f.l).px(x + 1, y - 1, f.l).px(x - 2, y, f.l).px(x + 2, y, f.l).px(x - 1, y + 1, f.l).px(x + 1, y + 1, f.l).px(x, y + 2, f.l);
      p.px(x, y, f.h);
    }
    for (let x = 2; x < W - 2; x += 2) {
      p.px(x, 0, K("#e8dcc0"));
      p.px(x, D - 1, K("#e8dcc0"));
    }
  }
  p.hl(2, W - 3, 1, f.s);
}

/** A cable cover strip on the floor (runs along the longer side). */
function cableRun(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const horiz = W >= D;
  const len = horiz ? W : D;
  const c = ramp("#6b747d");
  for (let t = 1; t < len - 1; t++)
    for (let k = 0; k < 4; k++) {
      const col = k === 0 ? c.l : k === 3 ? c.d : t % 3 === 0 ? c.s : c.b;
      const ox = horiz ? t : Math.floor(W / 2) - 2 + k;
      const oy = horiz ? Math.floor(D / 2) - 2 + k : t;
      p.px(ox, oy, col);
    }
  // yellow end caps
  for (const t of [1, len - 2])
    for (let k = 0; k < 4; k++) p.px(horiz ? t : Math.floor(W / 2) - 2 + k, horiz ? Math.floor(D / 2) - 2 + k : t, K("#e9b54a"));
}

/**
 * Starlight through a window: a slanted pale patch on the floor (one alpha
 * level, no gradient) that breaks into a checker dither away from the wall,
 * split by the shadow of the window frame.
 */
function windowLight(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const light = alpha(K("#e4ecff"), 44);
  for (let y = 0; y < D; y++) {
    const t = y / D;
    const slant = Math.floor(y / 3);
    for (let x = 1; x < W - 1; x++) {
      const u = x - slant;
      if (u < 1 || u > W - 3) continue;
      if ((u - 1) % 16 >= 14) continue; // the window frame's shadow
      const on = t < 0.6 ? true : t < 0.85 ? (x + y) % 2 === 0 : (x + y) % 4 === 0 && y % 2 === 0;
      if (on) p.px(x, y, light);
    }
  }
}

/** The station emblem inlaid in the floor: a ring with a double helix, in quiet floor tones. */
function emblem(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const cx = W / 2;
  const cy = D / 2;
  const r = Math.min(W, D) / 2 - 2;
  const inlay = K("#bcd5d0");
  const deep = K("#7fb3ab");
  p.ring(cx, cy, r, r, deep);
  p.ring(cx, cy, r - 1, r - 1, inlay);
  p.ring(cx, cy, r - 4, r - 4, alpha(deep, 160));
  for (let y = Math.ceil(cy - r + 6); y <= cy + r - 7; y++) {
    const t = (y - cy) / 3.2;
    const a = Math.round(cx - 0.5 + Math.sin(t) * 5);
    const b = Math.round(cx - 0.5 - Math.sin(t) * 5);
    p.px(a, y, K("#5ea69d"));
    p.px(b, y, K("#e0622e"));
    if (y % 3 === 0) p.hl(Math.min(a, b) + 1, Math.max(a, b) - 1, y, alpha(deep, 170));
  }
  for (let k = 0; k < 4; k++) {
    const t = (k * Math.PI) / 2 + Math.PI / 4;
    p.px(cx + Math.cos(t) * (r - 2) - 0.5, cy + Math.sin(t) * (r - 2) - 0.5, K("#5ea69d"));
  }
}

/** The Pathway Gardens' moss bed with stepping stones (soft edges onto the terracotta floor). */
function garden(p: Pix): void {
  const W = p.w;
  const D = p.h;
  const moss = ramp("#6a9a58");
  const r = rng(W * 31 + D);
  for (let y = 0; y < D; y++)
    for (let x = 0; x < W; x++) {
      const e = Math.min(x, W - 1 - x, y, D - 1 - y);
      // a ragged edge, decided per 2 × 2 block so it stays chunky
      if (e < 2 && hash(x >> 1, y >> 1, 5) < 0.6 - e * 0.25) continue;
      // darker clumps, also per 4 × 4 block
      p.px(x, y, hash(x >> 2, y >> 2, 9) < 0.18 ? mixC(moss.b, moss.s, 0.5) : moss.b);
    }
  // grass tufts: a lit blade over a shadow
  for (let i = 0; i < (W * D) / 30; i++) {
    const x = 3 + Math.floor(r() * (W - 6));
    const y = 3 + Math.floor(r() * (D - 6));
    p.px(x, y, moss.l).px(x - 1, y + 1, moss.l).px(x + 1, y + 1, moss.l);
    p.hl(x - 1, x + 1, y + 2, moss.s);
  }
  // stepping stones down the middle
  const st = ramp("#b9b2a2");
  for (let k = 0; k < Math.floor(D / 14); k++) {
    const sx = Math.floor(W / 2) + (k % 2 ? 5 : -5);
    const sy = 7 + k * 14;
    p.ell(sx, sy + 1, 5, 3, st.d);
    p.ell(sx, sy, 5, 3, st.b);
    p.hl(sx - 3, sx + 1, sy - 2, st.l);
  }
  for (let i = 0; i < 5; i++) {
    const x = 3 + Math.floor(r() * (W - 6));
    const y = 3 + Math.floor(r() * (D - 6));
    p.px(x, y, K("#f2c14e"));
    p.px(x + 1, y + 1, K("#f6f0e0"));
  }
}

// ---------------------------------------------------------------- background & markers

export function starfield(S: number): Pix {
  const p = new Pix(S, S);
  p.rect(0, 0, S, S, K("#0c0e24"));
  const r = rng(42);
  for (let i = 0; i < 3; i++) {
    const cx = r() * S;
    const cy = r() * S;
    for (let k = 0; k < 90; k++) {
      const a = r() * Math.PI * 2;
      const d = r() * 14;
      p.px(Math.floor(cx + Math.cos(a) * d + S) % S, Math.floor(cy + Math.sin(a) * d * 0.7 + S) % S, K("#14173a"));
    }
  }
  for (let i = 0; i < 60; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), r() > 0.6 ? K("#6c74b8") : K("#3a4080"));
  for (let i = 0; i < 12; i++) p.px(Math.floor(r() * S), Math.floor(r() * S), K("#e8ecff"));
  for (let i = 0; i < 3; i++) {
    const x = 3 + Math.floor(r() * (S - 6));
    const y = 3 + Math.floor(r() * (S - 6));
    p.px(x, y, K("#ffffff"));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.px(x + dx, y + dy, K("#7f88c8"));
  }
  return p;
}

/**
 * The near star layer: a few brighter stars and a distant planet on a
 * transparent background, scrolled faster than `starfield` for depth.
 */
export function starfieldNear(S: number): Pix {
  const p = new Pix(S, S);
  const r = rng(7);
  for (let i = 0; i < 9; i++) {
    const x = 2 + Math.floor(r() * (S - 4));
    const y = 2 + Math.floor(r() * (S - 4));
    const big = i % 3 === 0;
    p.px(x, y, K(big ? "#ffffff" : "#c9d0ff"));
    if (big) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) p.px(x + dx, y + dy, K("#7f88c8"));
  }
  // a small ringed planet far away
  const cx = Math.floor(S * 0.7);
  const cy = Math.floor(S * 0.3);
  p.ell(cx + 0.5, cy + 0.5, 4, 4, K("#c98f6a"));
  p.hl(cx - 3, cx + 2, cy - 1, K("#e2b08a"));
  p.px(cx - 2, cy - 2, K("#f2d0b0"));
  p.hl(cx - 1, cx + 3, cy + 2, K("#a86f52"));
  for (let x = -7; x <= 8; x++) p.px(cx + x, cy + Math.round(x * 0.25) + 1, x > -4 && x < 5 ? 0 : K("#e8d6b0"));
  p.px(cx - 5, cy - 1, K("#e8d6b0")).px(cx + 6, cy + 3, K("#e8d6b0"));
  return p;
}

/** Golden "next objective" marker: a floating diamond. */
export function marker(): Pix {
  const p = new Pix(13, 14);
  const g = ramp("#f2c14e");
  const rows = [
    ".....h.....",
    "....hhl....",
    "...hhlll...",
    "..hhllbbb..",
    ".hllbbbbbs.",
    "hlbbbbbbbss",
    ".lbbbbbbss.",
    "..bbbbbss..",
    "...bbsss...",
    "....sss....",
    ".....s.....",
  ];
  p.stamp(rows, { h: g.h, l: g.l, b: g.b, s: g.s }, 1, 1);
  p.outline(K("#5a3a12"));
  return p;
}

/** Screen-edge pointer toward an off-screen objective (points right; rotated at runtime). */
export function arrow(): Pix {
  const p = new Pix(12, 12);
  const g = ramp("#f2c14e");
  const rows = [
    "....l.....",
    "....ll....",
    "lllllbl...",
    "bbbbbbbb..",
    "bbbbbbbbb.",
    "bbbbbbbbs.",
    "sssssbs...",
    "....ss....",
    "....s.....",
  ];
  p.stamp(rows, { l: g.l, b: g.b, s: g.s }, 1, 1);
  p.outline(K("#5a3a12"));
  return p;
}

/** Floor ring under the station to use next (pulsed by the scene). */
export function ring(): Pix {
  const p = new Pix(20, 10);
  p.ring(10, 5, 9.5, 4.5, K("#f2c14e"));
  p.ring(10, 5, 8.5, 3.5, (K("#ffe08a") & 0x00ffffff) | (130 << 24));
  return p;
}

// ---------------------------------------------------------------- wall-mounted stations

/** The sample-design whiteboard: the 8 tubes sketched in two kits (blue box, orange box). */
export function board(W: number): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#c4cad3");
  p.rect(1, 3, W - 2, 22, fr.b);
  p.hl(1, W - 2, 3, fr.l);
  p.hl(1, W - 2, 24, fr.s);
  p.rect(3, 5, W - 6, 18, K("#fbfbf6"));
  const colors = [K("#2b6cb0"), K("#e0622e")];
  const half = (W - 6) / 2;
  for (let k = 0; k < 2; k++) {
    const x0 = Math.round(3 + k * half + 2);
    const bw = Math.round(half - 6);
    for (let x = x0; x < x0 + bw; x++) if (x % 2 === 0) p.px(x, 7, colors[k]!).px(x, 20, colors[k]!);
    for (let y = 7; y <= 20; y++) if (y % 2 === 0) p.px(x0, y, colors[k]!).px(x0 + bw - 1, y, colors[k]!);
    const step = Math.max(4, Math.floor((bw - 6) / 4));
    for (let i = 0; i < 4; i++) {
      const tx = x0 + 3 + i * step;
      p.vl(tx, 10, 16, colors[k]!);
      p.vl(tx + 2, 10, 16, colors[k]!);
      p.px(tx + 1, 17, colors[k]!);
      p.hl(tx - 1, tx + 3, 10, colors[k]!);
    }
  }
  const mx = Math.round(W / 2);
  p.hl(mx - 2, mx + 2, 13, K("#3f9a5c"));
  p.px(mx + 1, 12, K("#3f9a5c")).px(mx + 1, 14, K("#3f9a5c"));
  p.rect(5, 25, W - 10, 2, K("#9aa6b6"));
  for (const [x, c] of [[mx - 6, "#2b6cb0"], [mx - 1, "#e0622e"], [mx + 4, "#3f9a5c"]] as const) p.hl(x, x + 3, 24, K(c));
  return p;
}

function screen(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, K("#2a2f45"));
  p.rect(x + 1, y + 1, w - 2, h - 2, K("#11152e"));
}

// ---------------------------------------------------------------- Command Deck: metro-map panels (ADR-0019)

/** Panel colours: the floor line's own greens and greys (CONDUIT_ON / CONDUIT_OFF), rooms in the deck's night blue. */
const METRO = {
  roomOff: "#1b2242",
  roomOffEdge: "#2f3a5c",
  roomOn: "#1d4a3f",
  roomOnEdge: "#46b58a",
  lineOff: "#3c4458",
  lineOn: "#5df2a4",
  stepOff: "#59627a",
  stepOn: "#e8fff4",
  branch: "#2c3346",
  branchEnd: "#3c4458",
} as const;

/** A right-angled run between two panel points (horizontal first when both differ). */
function metroRun(p: Pix, a: readonly [number, number], b: readonly [number, number], c: C): void {
  if (a[0] !== b[0]) p.hl(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], c);
  if (a[1] !== b[1]) p.vl(b[0], Math.min(a[1], b[1]), Math.max(a[1], b[1]), c);
}

/**
 * One stage of a metro-map panel (ADR-0019, decisions 9–10): a dummy screen without letters showing the deck where
 * the line's steps were run by hand, its rooms in their deck layout. `lit` rooms are lit in pipeline order; `docked`
 * lights the right panel's entry once the count cartridge has arrived. The left line comes in from the top, like
 * the Conduit from the lab; the right one comes up from the tube below, which brings the counts. The right panel's
 * dark side branches stand for the enrichment methods the run does not use.
 */
export function metroPanel(line: MetroLine, lit: number, docked: boolean, W: number): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#526583");
  const B = PANEL_PX.frameBottom;
  p.rect(1, 1, W - 2, B, fr.b);
  p.hl(1, W - 2, 1, fr.l);
  p.vl(1, 2, B, fr.l);
  p.hl(2, W - 2, B, fr.s);
  p.vl(W - 2, 2, B, fr.s);
  p.px(1, B, fr.d).px(W - 2, 1, fr.d);
  screen(p, 3, PANEL_PX.screenTop, W - 6, PANEL_PX.screenBottom - PANEL_PX.screenTop + 1);
  const inTop = PANEL_PX.screenTop + 1;
  const inBottom = PANEL_PX.screenBottom - 1;
  const m = panelMap(line, W);
  const nodes = METRO_NODES[line];
  const P = (pt: readonly [number, number]): [number, number] => [m.X(pt[0]), m.Y(pt[1])];

  // rooms: a lit room glows green
  m.rooms.forEach((r, i) => {
    const on = lit > i;
    p.rect(r.x0, r.y0, r.x1 - r.x0 + 1, r.y1 - r.y0 + 1, K(on ? METRO.roomOnEdge : METRO.roomOffEdge));
    p.rect(r.x0 + 1, r.y0 + 1, r.x1 - r.x0 - 1, r.y1 - r.y0 - 1, K(on ? METRO.roomOn : METRO.roomOff));
  });

  // the line's segments, in order: segment i leads to room i and lights with it
  const segs = nodes.map((_, i) => {
    let pts = conduitSegment(i, nodes).map(P);
    if (i === 0) {
      const entry = P(nodes[0]!.via[0]!);
      // the left line comes in at the top of the screen; the right one up from the tube at the bottom
      pts = line === "rnaseq" ? [[entry[0], inTop], ...pts] : [[entry[0], inBottom], ...pts.slice(1)];
    }
    const on = line === "de" && i === 0 ? docked || lit > 0 : lit > i;
    return { pts, on };
  });
  // the right panel's dark branches leave the Pathway Gardens' corner: enrichment methods this run does not use
  if (line === "de") {
    const enrich = nodes[nodes.length - 1]!;
    const [jx, jy] = P(enrich.via[enrich.via.length - 1]!);
    const br = K(METRO.branch);
    p.hl(jx + 1, jx + 12, jy, br).px(jx + 13, jy, K(METRO.branchEnd));
    p.vl(jx, jy + 1, jy + 2, br).hl(jx + 1, jx + 8, jy + 2, br).px(jx + 9, jy + 2, K(METRO.branchEnd));
  }
  // the left panel's exit: from Salmon's node down to the tube, where the counts leave
  const quant = nodes.findIndex((n) => n.cp === "quant");
  const exit = line === "rnaseq" ? P([nodes[quant]!.x, nodes[quant]!.y]) : null;
  const exitOn = lit > quant;
  for (const pass of [false, true]) {
    for (const s of segs) if (s.on === pass) for (let k = 1; k < s.pts.length; k++) metroRun(p, s.pts[k - 1]!, s.pts[k]!, K(pass ? METRO.lineOn : METRO.lineOff));
    if (exit && exitOn === pass) p.vl(exit[0], exit[1], inBottom, K(pass ? METRO.lineOn : METRO.lineOff));
  }

  // steps of the pipeline that have no room of their own: one small dot on the line each
  const step = (x: number, y: number, on: boolean) => p.px(x, y, K(on ? METRO.stepOn : METRO.stepOff));
  if (line === "rnaseq") {
    step(segs[0]!.pts[0]![0], inTop, segs[0]!.on);
    // between Salmon and the MultiQC Room, in the wall between them
    const [qx, qy] = exit!;
    const [ax] = P([nodes[quant + 1]!.x, nodes[quant + 1]!.y]);
    const gap = m.rooms[quant]!.x1 + 1;
    if (gap > qx && gap < ax) step(gap, qy, segs[quant + 1]!.on);
  } else {
    // the input checks on the way up from the tube
    const [ex] = segs[0]!.pts[0]!;
    step(ex, Math.round((inBottom + m.rooms[0]!.y1) / 2), segs[0]!.on);
  }

  // stations: a square node on each room's line
  nodes.forEach((n, i) => {
    const [x, y] = P([n.x, n.y]);
    const on = lit > i;
    p.rect(x - 1, y - 1, 3, 3, K(on ? METRO.lineOn : METRO.lineOff));
    p.px(x, y, K(on ? METRO.stepOn : "#11152e"));
  });
  return p;
}

/**
 * The glass tube under the panels and the window (ADR-0019, decision 10): it leaves the left panel under Salmon's
 * node and rises into the right panel's entry, so nf-core/rnaseq's counts visibly become differentialabundance's
 * input. The scene sends the count cartridge along it.
 */
function countPipe(W: number): Pix {
  const p = new Pix(W, 32);
  const { left, right } = pipePorts();
  const metal = ramp("#8f99a8");
  const glass = K("#232a3a");
  const top = PANEL_PX.pipeTop;
  const bot = PANEL_PX.pipeBottom;
  const x0 = Math.max(0, left - 4);
  const x1 = Math.min(W - 1, right + 4);
  // the tube: lit upper rim, glass with a bright reflection under it and a darker lower edge, shaded lower rim
  p.hl(x0, x1, top, metal.l);
  p.rect(x0, top + 1, x1 - x0 + 1, bot - top - 1, glass);
  p.hl(x0 + 1, x1 - 1, top + 1, K("#4a5778"));
  p.hl(x0 + 1, x1 - 1, top + 2, K("#2f3850"));
  p.hl(x0 + 1, x1 - 1, bot - 1, K("#1a1f2b"));
  p.hl(x0, x1, bot, metal.s);
  // end caps, and a few clamps holding it to the wall
  for (const x of [x0, x1 - 1]) {
    p.rect(x, top, 2, bot - top + 1, metal.b);
    p.vl(x, top, bot, x === x0 ? metal.l : metal.b);
    p.vl(x + 1, top, bot, x === x0 ? metal.b : metal.s);
  }
  const clamps = Math.max(1, Math.round((right - left) / 56));
  for (let k = 1; k < clamps; k++) {
    const x = left + Math.round(((right - left) * k) / clamps);
    p.vl(x, top - 1, bot, metal.l);
    p.vl(x + 1, top - 1, bot, metal.s);
  }
  // risers: from each panel's screen down into the tube, open where they meet it
  for (const x of [left, right]) {
    p.vl(x - 1, PANEL_PX.screenBottom, top, metal.l);
    p.vl(x, PANEL_PX.screenBottom, top, glass);
    p.vl(x + 1, PANEL_PX.screenBottom, top, metal.s);
  }
  return p;
}

/** The MultiQC wall: a big display of small QC panels; `frame` animates the panels. */
export function screenWall(W: number, frame: number, off = false): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#3a3f5c");
  p.rect(1, 1, W - 2, 28, fr.b);
  p.hl(1, W - 2, 1, fr.l);
  p.hl(1, W - 2, 28, fr.d);
  const cols = 4;
  const pw = Math.floor((W - 6) / cols);
  const r = rng(5 + frame);
  for (let row = 0; row < 2; row++)
    for (let c = 0; c < cols; c++) {
      const x = 3 + c * pw;
      const y = 3 + row * 13;
      screen(p, x, y, pw - 2, 12);
      if (off) {
        // switched off until the first launch (ADR-0020): no picture, only a faint top-left glare on the glass
        p.hl(x + 2, x + 4, y + 2, K("#2a2f45"));
        p.px(x + 2, y + 3, K("#2a2f45"));
        continue;
      }
      const ix = x + 2;
      const iy = y + 2;
      const iw = pw - 6;
      if (c === 0) {
        for (let b = 0; b < iw; b += 2) {
          const hgt = 2 + Math.floor((Math.sin(b * 0.7 + row) * 0.5 + 0.5) * 5) + (r() > 0.7 ? 1 : 0);
          p.vl(ix + b, iy + 8 - hgt, iy + 7, b === 0 && row === 0 ? K("#f2c14e") : K("#5ad1c8"));
        }
      } else if (c === 1) {
        for (let b = 0; b < iw; b++) p.px(ix + b, iy + 2 + Math.round((b / iw) * 3 + Math.sin(b / 2 + frame) * 0.6), K("#7bd389"));
      } else if (c === 2) {
        for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < iw; xx++) p.px(ix + xx, iy + yy, (xx * 3 + yy * 5 + frame) % 7 < 3 ? K("#9b7cf0") : K("#4b3f8f"));
      } else {
        for (let k = 0; k < 6; k++) p.px(ix + Math.floor(r() * iw), iy + Math.floor(r() * 7), k % 2 ? K("#ff9f5a") : K("#6ec6ff"));
      }
    }
  return p;
}

/** The volcano-plot screen: grey cloud of genes, blue down, orange up, a threshold line. */
export function volcanoScreen(W: number): Pix {
  const p = new Pix(W, 32);
  const fr = ramp("#3a3f5c");
  p.rect(1, 2, W - 2, 26, fr.b);
  p.hl(1, W - 2, 2, fr.l);
  screen(p, 3, 4, W - 6, 22);
  const cx = W / 2;
  p.hl(5, W - 6, 18, K("#3a4066"));
  const r = rng(9);
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * (W - 14);
    const y = 24 - Math.abs(x) * 0.42 * (0.6 + r() * 0.6) - r() * 3;
    const c = y < 18 ? (x < 0 ? K("#6ec6ff") : K("#ff9f5a")) : K("#8a8fa8");
    p.px(Math.round(cx + x), Math.round(Math.max(6, y)), c);
  }
  return p;
}
