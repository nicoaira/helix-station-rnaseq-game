/**
 * Props and Conduit items (ADR-0011): contact shadows inside the canvas, and
 * sample tables that read as a rack with empty holes or with the trainee's tubes.
 */
import { describe, expect, it } from "vitest";
import {
  CART_VIEWS, CART_WHEEL_Y, cart, DRIVE_KINDS, drive, KMER_FRAME_MS, KMER_IDLE, KMER_POSES, kmer,
  RACK_W, TABLE_H, TABLE_W, TUBE_TRT, TUBE_UNTRT, tubeRack, tubeTable,
} from "../src/game/gfx/conduit";
import { col, ramp, type Pix } from "../src/game/gfx/pixel";
import { BENCH_ART, SCOPE_BOTTLES_ART } from "../src/game/gfx/pilot-benches";
import { paintPilot } from "../src/game/gfx/pilot-conduit";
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

describe("Bench Deck worktops", () => {
  const paintBench = (kind: "bench_prep" | "bench_scope" | "bench_pcr") => {
    const drawer = PROP_DRAWERS[kind];
    const { W, D } = propSize(kind);
    return { pix: drawer.draw(W, D), left: drawer.pad ?? 0, top: drawer.rise + D - BENCH_ART.rows.length };
  };

  it("keeps the same long cabinet and places the two edited bottles alongside pastel glassware", () => {
    const scope = paintBench("bench_scope");
    const prep = paintBench("bench_prep");
    // The two long islands share the same front, independent of their worktop items.
    expect(scope.pix.d.subarray((scope.top + 14) * scope.pix.w)).toEqual(prep.pix.d.subarray((prep.top + 14) * prep.pix.w));
    const bottles = paintPilot(SCOPE_BOTTLES_ART);
    expect([bottles.w, bottles.h]).toEqual([14, 15]);
    const placed = scope.pix.crop(scope.left + 83, scope.top + 8 - bottles.h, bottles.w, bottles.h);
    bottles.d.forEach((pixel, i) => { if (pixel) expect(placed.d[i]).toBe(pixel); });
    const glass = scope.pix.crop(scope.left + 31, 0, 23, scope.top + 14);
    for (const liquid of ["#7fd29a", "#b9a2f0", "#f5a9a0"]) expect(glass.d.includes(ramp(liquid).b)).toBe(true);
  });

  it("stands the two flasks and the beaker touching, with no counter showing between them", () => {
    const { pix, left, top } = paintBench("bench_scope");
    // Row 4 crosses all three bodies, from the green flask's left outline to the beaker's right one.
    const row = pix.crop(left + 31, top + 4, 23, 1);
    expect(row.d.every((p) => p >>> 24 === 255)).toBe(true);
    expect(row.d.includes(col("#e4e8ec"))).toBe(false);
    expect(row.d.includes(col("#d3d7dc"))).toBe(false);
  });

  it("brings back the code-painted tube rack near the middle of the microscope bench", () => {
    const { pix, left, top } = paintBench("bench_scope");
    const rack = pix.crop(left + 62, 0, 18, top + 8);
    for (const tone of ["#8fb4d6", "#9b87d6", "#f2a0b5", "#4fb8ad"]) expect(rack.d.includes(ramp(tone).b), tone).toBe(true);
  });

  it("leaves a clear strip of counter in front of the glassware and reagent bottles", () => {
    for (const [kind, x, width] of [["bench_scope", 26, 94], ["bench_pcr", 24, 19]] as const) {
      const { pix, left, top } = paintBench(kind);
      const front = pix.crop(left + x, top + 10, width, 1);
      expect([...new Set(front.d)], kind).toEqual([col("#e4e8ec")]);
    }
  });

  it("shows the red open lid and teal display on the small bench", () => {
    const pcr = paintBench("bench_pcr");
    const instrument = pcr.pix.crop(pcr.left + 44, 0, 15, pcr.top + 9);
    expect(instrument.d.includes(ramp("#e0605a").l)).toBe(true);
    expect(instrument.d.includes(col("#5ad1c8"))).toBe(true);
  });
});

describe("pilot Conduit art", () => {
  const caps = [[4, 1], [10, 1], [15, 1], [21, 1], [3, 6], [10, 6], [15, 6], [22, 10]] as const;
  const tubeColor = (resistant: boolean) => col(resistant ? TUBE_TRT : TUBE_UNTRT);

  it("recolours only the selected tube in the eight-tube rack", () => {
    for (let i = 0; i < 8; i++) {
      const rack = tubeRack(1 << i);
      caps.forEach(([x, y], j) => expect(rack.get(x, y), `cap ${j}, mask bit ${i}`).toBe(tubeColor(i === j)));
      expect(rack.get(10, 16)).toBe(tubeRack(0).get(10, 16)); // rack front is not tinted
    }
  });

  it("changes the sample table's rack, not its body or depth, after pickup", () => {
    const mask = 0b10010101;
    const empty = tubeTable(0, mask);
    const full = tubeTable(8, mask);
    expect([empty.w, empty.h]).toEqual([full.w, full.h]);
    expect(full.crop(0, 22, TABLE_W, TABLE_H - 22).d).toEqual(empty.crop(0, 22, TABLE_W, TABLE_H - 22).d);
    const x0 = (TABLE_W - RACK_W) / 2;
    for (const y of [11, 14])
      for (const x of [5, 11, 17, 22]) expect(empty.get(x0 + x, y)).toBe(col("#394455"));
    caps.forEach(([x, y], i) => expect(full.get(x0 + x, y + 1)).toBe(tubeColor(!!(mask & (1 << i)))));
  });

  it("retains four different label glyphs without relying on color", () => {
    const glyphs = DRIVE_KINDS.map((kind) => [...drive(kind).crop(5, 3, 7, 3).d].map((p) => p === col("#e6f5ff")));
    expect(glyphs.every((glyph) => glyph.some(Boolean))).toBe(true);
    expect(new Set(glyphs.map(String)).size).toBe(DRIVE_KINDS.length);
  });

  it("keeps both cart views on the same wheel line and animates their LEDs", () => {
    for (const view of CART_VIEWS) {
      const still = cart(0, view);
      expect(still.crop(0, CART_WHEEL_Y - 1, still.w, 1).d.some((p) => p >>> 24 === 255)).toBe(true);
      expect(still.crop(0, CART_WHEEL_Y, still.w, still.h - CART_WHEEL_Y).d.every((p) => p >>> 24 < 255)).toBe(true);
      expect(still.d).not.toEqual(cart(1, view).d);
    }
    expect(cart(0, "side").d).not.toEqual(cart(0, "front").d);
  });

  it("uses each of the 18 K-mer poses at the pilot's timing and leaves the facial inks untinted", () => {
    expect(new Set(KMER_IDLE)).toEqual(new Set(KMER_POSES));
    expect(KMER_POSES).toHaveLength(18);
    expect(KMER_IDLE).toHaveLength(72);
    expect(KMER_IDLE[0]).toBe(KMER_POSES[0]);
    expect(KMER_FRAME_MS).toBe(120);
    const frames = KMER_POSES.map((_, frame) => [...kmer("#5ab8b0", frame).d].join(","));
    expect(new Set(frames).size).toBe(18);
    const teal = kmer("#5ab8b0", 0);
    const purple = kmer("#b28dff", 0);
    expect(teal.get(4, 6)).not.toBe(purple.get(4, 6)); // shell
    expect(teal.get(6, 9)).toBe(purple.get(6, 9)); // face
  });
});
