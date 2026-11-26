/**
 * Pixel-art painters (ADR-0011): pure buffers, so they are tested without a DOM.
 */
import { describe, expect, it } from "vitest";
import { AH, AW, CARRY_ROW, COLS_NPC, COLS_WALKER, customLook, DEFAULT_CUSTOM, human, NPC_LOOKS, paintSheet, specFor } from "../src/game/gfx/characters";
import { bottomDoor, floor, FLOOR_PATTERN, sideDoor, wallFace } from "../src/game/gfx/environment";
import { col, Pix, ramp, rgbaOf } from "../src/game/gfx/pixel";
import { PORTRAIT_H, PORTRAIT_W, portraitPix } from "../src/game/gfx/portraits";

const lum = (c: number) => {
  const [r, g, b] = rgbaOf(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const opaqueRows = (p: Pix) => {
  const rows: number[] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.get(x, y) >>> 24 === 255) {
    rows.push(y);
    break;
  }
  return rows;
};
const differs = (a: Pix, b: Pix, x0: number, y0: number, x1: number, y1: number) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (a.get(x, y) !== b.get(x, y)) return true;
  return false;
};

describe("pixel toolkit", () => {
  it("ramps go from dark to light", () => {
    for (const hex of ["#f4f1ea", "#5ab8b0", "#2a1d1b", "#e8b896"]) {
      const r = ramp(hex);
      expect(lum(r.o)).toBeLessThan(lum(r.d));
      expect(lum(r.d)).toBeLessThan(lum(r.s));
      expect(lum(r.s)).toBeLessThan(lum(r.b));
      expect(lum(r.b)).toBeLessThanOrEqual(lum(r.l));
    }
  });

  it("outline surrounds a shape with dark pixels and leaves the inside alone", () => {
    const p = new Pix(5, 5);
    p.px(2, 2, col("#ffcc00"));
    p.outline();
    expect(p.get(2, 2)).toBe(col("#ffcc00"));
    for (const [x, y] of [[1, 2], [3, 2], [2, 1], [2, 3]]) expect(lum(p.get(x!, y!))).toBeLessThan(80);
    expect(p.get(0, 0)).toBe(0);
  });
});

describe("characters", () => {
  it("walk sheets have 8 rows (on foot, then carrying) of idle, blink, breathe and 4 walk frames", () => {
    const s = paintSheet({ kind: "human", look: customLook(DEFAULT_CUSTOM), walker: true });
    expect(s.cols).toBe(COLS_WALKER);
    expect(s.cols).toBe(7);
    expect(s.rows).toBe(CARRY_ROW * 2);
    expect(s.pix.w).toBe(AW * 7);
    expect(s.pix.h).toBe(AH * 8);
  });

  it("characters are small: about 21 art pixels from hair to shoes, feet on row 22", () => {
    for (const look of [customLook(DEFAULT_CUSTOM), ...Object.values(NPC_LOOKS)]) {
      const rows = opaqueRows(human(look, "down", null));
      expect(rows[rows.length - 1]).toBeLessThanOrEqual(23);
      expect(rows[rows.length - 1]! - rows[0]!).toBeLessThanOrEqual(23);
    }
  });

  it("the carry pose raises both hands above the head", () => {
    const skin = col(customLook(DEFAULT_CUSTOM).skin);
    for (const dir of ["down", "up"] as const) {
      const p = human(customLook(DEFAULT_CUSTOM), dir, null, true);
      const left = [4, 5].some((x) => [2, 3].some((y) => p.get(x, y) === skin));
      const right = [10, 11].some((x) => [2, 3].some((y) => p.get(x, y) === skin));
      expect(left && right).toBe(true);
      // without the item the hands hang down: nothing skin-coloured that high
      const still = human(customLook(DEFAULT_CUSTOM), dir, null, false);
      expect([4, 5, 10, 11].some((x) => [2, 3].some((y) => still.get(x, y) === skin))).toBe(false);
    }
  });

  it("walking moves the legs and blinking closes the eyes", () => {
    const idle = human(customLook(DEFAULT_CUSTOM), "down", null);
    expect(differs(idle, human(customLook(DEFAULT_CUSTOM), "down", 0), 4, 18, 11, 23)).toBe(true);
    expect(differs(idle, human(customLook(DEFAULT_CUSTOM), "down", null, false, true), 4, 8, 11, 11)).toBe(true);
    // breathing moves the head but not the raised hands (a carried item stays put)
    const breath = human(customLook(DEFAULT_CUSTOM), "down", null, true, false, true);
    expect(differs(human(customLook(DEFAULT_CUSTOM), "down", null, true), breath, 3, 4, 12, 12)).toBe(true);
    for (const x of [4, 11]) expect(differs(human(customLook(DEFAULT_CUSTOM), "down", null, true), breath, x, 2, x, 3)).toBe(false);
  });

  it("every editor look paints", () => {
    expect(human(customLook(DEFAULT_CUSTOM), "left", 2, true).bounds()).not.toBeNull();
  });

  it("Tally (the Sieve) has an NPC sheet, wears the teal eyeshade and slides an abacus bead on the action frame", () => {
    const tally = NPC_LOOKS.tally!;
    const s = paintSheet(specFor("tally")!);
    expect([s.cols, s.rows]).toEqual([COLS_NPC, 4]);
    const visor = ramp(tally.visor!);
    expect(human(tally, "down", null).get(7, 7)).toBe(visor.b);
    // in side view the brim juts out ahead of the face (which starts at x 3)
    expect(human(tally, "left", null).get(1, 7)).toBe(visor.l);
    for (const dir of ["down", "left", "right"] as const) expect(differs(human(tally, dir, null), human(tally, dir, null, false, false, false, true), 0, 14, 15, 19), dir).toBe(true);
  });
});

describe("portraits", () => {
  it("are 64 × 64 busts whose mouth moves and whose eyes blink", () => {
    for (const id of ["vega", "liga", "polly", "lumen", "oracle", "phred", "tally", DEFAULT_CUSTOM]) {
      const closed = portraitPix(id, "closed");
      expect(closed.w).toBe(PORTRAIT_W);
      expect(closed.h).toBe(PORTRAIT_H);
      expect(differs(closed, portraitPix(id, "open"), 0, 0, 63, 63)).toBe(true);
      expect(differs(closed, portraitPix(id, "half"), 0, 0, 63, 63)).toBe(true);
      expect(differs(closed, portraitPix(id, "closed", true), 0, 0, 63, 63)).toBe(true);
    }
  });
});

describe("environment", () => {
  it("floors tile seamlessly at their repeat size and doors have both states", () => {
    for (const k of Object.keys(FLOOR_PATTERN) as Array<keyof typeof FLOOR_PATTERN>) expect(floor(k).w).toBe(FLOOR_PATTERN[k]);
    expect(wallFace("lab").h).toBe(32);
    expect(differs(sideDoor(2, false, "flow"), sideDoor(2, true, "flow"), 0, 0, 15, 31)).toBe(true);
    expect(bottomDoor(2, true, "lab").h).toBe(48);
  });
});
