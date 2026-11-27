import { AVATAR_FIELDS, isCustomAvatar } from "@ttt/shared";
import { describe, expect, it } from "vitest";
import { CUSTOM_FIELDS, customChoices, customCode, DEFAULT_CUSTOM, type CustomFieldId } from "../src/game/gfx/characters";
import { paintPilotNpc, paintPilotPlayer, PILOT_CELL, PILOT_FEET } from "../src/game/gfx/pilotCharacters";
import { Pix, toHsl } from "../src/game/gfx/pixel";

function choicesWith(picks: Partial<Record<CustomFieldId, number>>): string {
  const defaults = customChoices(DEFAULT_CUSTOM);
  return customCode(CUSTOM_FIELDS.map(({ id }, i) => picks[id] ?? defaults[i]!));
}

function frame(pix: Pix, pose: number, dir: number): Pix {
  return new Pix(PILOT_CELL, PILOT_CELL).blit(pix, -pose * PILOT_CELL, -dir * PILOT_CELL);
}

function inkOnRow(pix: Pix, row: number): boolean {
  return pix.d.subarray(row * PILOT_CELL, (row + 1) * PILOT_CELL).some(Boolean);
}

function topRows(pix: Pix, count: number) {
  return pix.d.subarray(0, count * PILOT_CELL);
}

describe("dev character art", () => {
  it("accepts existing save codes and appends the new options without shifting digits", () => {
    const code = choicesWith({ hat: 2, "beard-color": 1 });
    expect(isCustomAvatar(DEFAULT_CUSTOM)).toBe(true);
    expect(isCustomAvatar(code)).toBe(true);
    expect(code.slice(7)).toHaveLength(AVATAR_FIELDS);
    expect(code).toBe(DEFAULT_CUSTOM + "21");
    expect(customChoices(DEFAULT_CUSTOM).slice(-2)).toEqual([0, 0]);
    expect(isCustomAvatar(code.slice(0, -1))).toBe(false);
    expect(isCustomAvatar(code + "\n")).toBe(false);
  });

  it("lifts the raised hands on alternate carry steps and holds them steady at idle", () => {
    const { pix, cols, rows, fw, fh } = paintPilotPlayer(choicesWith({ style: 10, eyes: 1, beard: 2, "beard-color": 2 }));
    expect([cols, rows, fw, fh]).toEqual([7, 8, 40, 40]);
    for (let dir = 0; dir < 4; dir++) {
      const rest = frame(pix, 0, dir);
      expect(inkOnRow(rest, PILOT_FEET - 1)).toBe(true);
      const row = dir + 4;
      const carry = frame(pix, 0, row);
      expect(carry.bounds()!.y0).toBeLessThan(rest.bounds()!.y0);
      expect(topRows(frame(pix, 1, row), 9)).toEqual(topRows(carry, 9));
      expect(frame(pix, 2, row).d).toEqual(carry.d);
      const walk = [3, 4, 5, 6].map((pose) => frame(pix, pose, row));
      for (const [i, step] of walk.entries()) {
        const lift = i % 2;
        expect(topRows(step, 9 - lift)).toEqual(carry.d.subarray(lift * PILOT_CELL, 9 * PILOT_CELL));
      }
      expect(new Set(walk.map((step) => step.d.join(","))).size).toBeGreaterThan(1);
    }
    expect([...new Set(pix.d.map((color) => color >>> 24))].sort()).toEqual([0, 255]);
  });

  it("bobs the upper body every other step and dips the head at idle, without lifting the feet", () => {
    for (const choices of [{ style: 2, eyes: 1, beard: 2 }, { hat: 2, kind: 6 }] as const) {
      const code = choicesWith(choices);
      const normal = paintPilotPlayer(code).pix;
      const reduced = paintPilotPlayer(code, true).pix;
      for (let dir = 0; dir < 4; dir++) {
        const still = frame(normal, 0, dir);
        const breath = frame(normal, 2, dir);
        expect(breath.bounds()!.y0).toBe(still.bounds()!.y0 + 1);
        // Long hair moves past the collar with the head; the lower body stays put.
        expect(breath.d.subarray(32 * PILOT_CELL)).toEqual(still.d.subarray(32 * PILOT_CELL));
        expect(frame(reduced, 2, dir).d).toEqual(still.d);
        for (const row of [dir, dir + 4]) {
          for (let col = 3; col <= 6; col++) {
            const step = frame(normal, col, row);
            const noBob = frame(reduced, col, row);
            if (col % 2 === 0) {
              expect(step.bounds()!.y0).toBe(noBob.bounds()!.y0 - 1);
              expect(topRows(step, 33)).toEqual(noBob.d.subarray(PILOT_CELL, 34 * PILOT_CELL));
              expect(step.d.subarray(34 * PILOT_CELL)).toEqual(noBob.d.subarray(34 * PILOT_CELL));
            } else expect(step.d).toEqual(noBob.d);
          }
        }
        for (let col = 0; col < 3; col++) expect(frame(normal, col, dir + 4).d).toEqual(frame(reduced, col, dir + 4).d);
      }
    }
  });

  it("recolours facial detail with the skin swatch without losing the silhouette", () => {
    for (const kind of [0, 6]) {
      const light = frame(paintPilotPlayer(choicesWith({ skin: 2, kind })).pix, 0, 0);
      const dark = frame(paintPilotPlayer(choicesWith({ skin: 7, kind })).pix, 0, 0);
      const cheekLightness = toHsl(dark.get(19, 18))[2];
      for (const [x, y] of [[16, 16], [19, 20], [16, 21]] as const) { // brow, mouth, jaw
        expect(dark.get(x, y)).not.toBe(light.get(x, y));
        const detail = toHsl(dark.get(x, y))[2];
        expect(detail).toBeLessThan(cheekLightness);
        expect(detail).toBeGreaterThan(toHsl(dark.get(17, 22))[2]);
      }
      expect(dark.get(17, 22)).toBe(light.get(17, 22)); // silhouette ink stays fixed
    }
  });

  it("changes the same in-world cells for headwear, eyewear, facial hair and the outfit", () => {
    const picture = (picks: Partial<Record<CustomFieldId, number>>) => frame(paintPilotPlayer(choicesWith(picks)).pix, 0, 0).d;
    const base = picture({});
    for (const picks of [{ hat: 1 }, { eyes: 2 }, { beard: 2 }, { kind: 6 }, { "outfit-color": 7 }]) {
      expect(picture(picks)).not.toEqual(base);
    }
  });

  it("fits the seven approved keepers to the new footline, with fallback for the rest", () => {
    for (const id of ["vega", "liga", "phred", "archivist", "salma", "cutter", "nav"]) {
      const s = paintPilotNpc(id)!;
      expect([s.rows, s.fh]).toEqual([4, PILOT_CELL]);
      for (let dir = 0; dir < 4; dir++) expect(inkOnRow(frame(s.pix, 0, dir), PILOT_FEET - 1)).toBe(true);
    }
    expect(paintPilotNpc("tally")).toBeNull();
  });
});
