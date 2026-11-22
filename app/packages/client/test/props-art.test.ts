/**
 * Props and Conduit items (ADR-0011): contact shadows inside the canvas, and
 * sample tables that read as a rack with empty holes or with the team's tubes.
 */
import { describe, expect, it } from "vitest";
import { TABLE_W, TUBE_TRT, TUBE_UNTRT, tubeTable } from "../src/game/gfx/conduit";
import { col, type Pix } from "../src/game/gfx/pixel";
import { CONSOLE_RISE, consoleDesk, PROP_DRAWERS, propSize, SEQ_RISE, sequencer } from "../src/game/gfx/props";
import { PROP_KINDS, type PropKind } from "../src/game/map";

const translucent = (p: Pix, x: number, y: number) => {
  const a = p.get(x, y) >>> 24;
  return a > 0 && a < 255;
};

/** Translucent (shadow) pixels in rows y0…y1. */
function shadowIn(p: Pix, y0: number, y1: number, x0 = 0, x1 = p.w - 1): number {
  let n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (translucent(p, x, y)) n++;
  return n;
}

/** Furniture that stands square on the floor: its shadow also falls to the right of the footprint. */
const BOXES: PropKind[] = ["cartridge_rack", "sofa", "cryo_shipper", "fume_hood", "fridge", "freezer", "sink", "shelf", "filing", "coat_rack", "bookshelf", "server_rack", "bench_prep", "bench_scope", "bench_pcr", "wall_bench_qc", "desk_monitors", "control_desk", "crates", "shears"];

describe("props stand on the floor", () => {
  it("every prop but the river casts a translucent contact shadow in the two rows under its base", () => {
    for (const k of Object.keys(PROP_KINDS) as PropKind[]) {
      if (k === "river") continue;
      const d = PROP_DRAWERS[k];
      const { W, D } = propSize(k);
      const p = d.draw(W, D);
      expect(shadowIn(p, d.rise + D, d.rise + D + 1), k).toBeGreaterThan(Math.min(6, W / 4));
    }
  });

  it("box-shaped furniture also casts a strip to the right of its footprint (light from the top-left)", () => {
    for (const k of BOXES) {
      const d = PROP_DRAWERS[k];
      const { W, D } = propSize(k);
      const p = d.draw(W, D);
      const right = (d.pad ?? 0) + W;
      expect(shadowIn(p, d.rise + D - 4, d.rise + D, right, right), k).toBeGreaterThanOrEqual(3);
    }
  });

  it("the Lumen and the consoles have their shadow inside their fixed canvases", () => {
    const seq = sequencer(64, 32, 0);
    expect(shadowIn(seq, SEQ_RISE + 32, SEQ_RISE + 33)).toBeGreaterThan(20);
    const con = consoleDesk(48, 16);
    expect(shadowIn(con, CONSOLE_RISE + 16, CONSOLE_RISE + 17)).toBeGreaterThan(20);
  });
});

describe("sample tables", () => {
  it("show eight empty rack holes once the tubes are taken, and the eight tubes in the canon colours before", () => {
    const empty = tubeTable(null, 0);
    const full = tubeTable("#6ec6ff", 8);
    const lum = (c: number) => (c & 255) * 0.2126 + ((c >>> 8) & 255) * 0.7152 + ((c >>> 16) & 255) * 0.0722;
    for (let i = 0; i < 8; i++) {
      const x = 5 + i * 3;
      expect(lum(empty.get(x, 12)), `hole ${i}`).toBeLessThan(70);
      expect(full.get(x, 12), `tube ${i}`).toBe(col(i < 4 ? TUBE_UNTRT : TUBE_TRT));
    }
    // the empty table is still a lit lab table, not a dark block
    let light = 0;
    for (let x = 0; x < TABLE_W; x++) if (lum(empty.get(x, 17)) > 200) light++;
    expect(light).toBeGreaterThan(TABLE_W / 2);
  });
});
