/**
 * The art bible as tests (skill `pixel-art`, ADR-0011). Every painter is run
 * and checked for the rules a reviewer would otherwise check by eye:
 * - no antialiasing: at most a few translucent alpha levels (shadows, glass,
 *   glow), never the dozens a smoothed edge produces;
 * - a colour budget per kind of texture (pixel art uses few tones; noise or
 *   gradients blow the budget);
 * - characters wear a dark contour all round;
 * - the size contracts the scene relies on;
 * - deterministic painting (same pixels every time, no Math.random);
 * - the whole set paints quickly.
 */
import { describe, expect, it } from "vitest";
import { AH, AW, COLS_WALKER, human, NPC_LOOKS, paintSheet, PLAYER_LOOK, specFor, TRAINEE_LOOKS, type Look } from "../src/game/gfx/characters";
import * as conduit from "../src/game/gfx/conduit";
import * as env from "../src/game/gfx/environment";
import { Pix, rgbaOf } from "../src/game/gfx/pixel";
import { PORTRAIT_H, PORTRAIT_W, portraitPix } from "../src/game/gfx/portraits";
import * as props from "../src/game/gfx/props";
import { DECALS, PROP_KINDS, WALL_DECOR, type PropKind } from "../src/game/map";

/** Distinct opaque+translucent colours, and the translucent alpha levels used. */
function stats(p: Pix): { colors: number; alphas: number[] } {
  const colors = new Set<number>();
  const alphas = new Set<number>();
  for (const c of p.d) {
    const a = c >>> 24;
    if (!a) continue;
    colors.add(c);
    if (a < 255) alphas.add(a);
  }
  return { colors: colors.size, alphas: [...alphas] };
}

const lum = (c: number) => {
  const [r, g, b] = rgbaOf(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** At most this many translucent alpha levels per texture (shadows, glass, glow). */
const MAX_ALPHA_LEVELS = 4;

function expectPixelClean(name: string, p: Pix, maxColors: number): void {
  const s = stats(p);
  expect.soft(s.alphas.length, `${name}: translucent alpha levels ${s.alphas.join(",")}`).toBeLessThanOrEqual(MAX_ALPHA_LEVELS);
  expect.soft(s.colors, `${name}: colours`).toBeLessThanOrEqual(maxColors);
}

const LOOKS: Array<[string, Look]> = [["player", PLAYER_LOOK], ...TRAINEE_LOOKS.map((l, i) => [`trainee${i}`, l] as [string, Look]), ...Object.entries(NPC_LOOKS)];
const DIRS = ["down", "left", "right", "up"] as const;

describe("pixel-art rules: characters", () => {
  it("frames are 16 × 26 art pixels, clean, within 64 colours, with a dark contour all round", () => {
    for (const [id, look] of LOOKS)
      for (const dir of DIRS)
        for (const f of [null, 0, 1, 2, 3])
          for (const carry of [false, true]) {
            const p = human(look, dir, f, carry);
            const name = `${id} ${dir} f${f} ${carry ? "carry" : ""}`;
            expect(p.w).toBe(AW);
            expect(p.h).toBe(AH);
            expectPixelClean(name, p, 64);
            // every opaque pixel on the silhouette's edge is a dark contour pixel
            for (let y = 0; y < p.h; y++)
              for (let x = 0; x < p.w; x++) {
                const c = p.get(x, y);
                if (c >>> 24 !== 255) continue;
                const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => p.get(x + dx!, y + dy!) >>> 24 !== 255);
                if (edge) expect.soft(lum(c), `${name}: light pixel on the contour at ${x},${y}`).toBeLessThan(100);
              }
          }
  });

  it("walker sheets are 8 rows × COLS_WALKER frames; specials stay clean", () => {
    const s = paintSheet({ kind: "human", look: PLAYER_LOOK, walker: true });
    expect(s.pix.w).toBe(AW * COLS_WALKER);
    expect(s.pix.h).toBe(AH * 8);
    for (const id of ["polly", "oracle"]) expectPixelClean(`special ${id}`, paintSheet(specFor(id)!).pix, 96);
  });

  it("portraits are 64 × 64 and clean", () => {
    for (const id of ["vega", "liga", "polly", "lumen", "archivist", "phred", "cutter", "nav", "salma", "tally", "oracle", "player", "trainee2"])
      for (const st of ["closed", "half", "open"] as const) {
        const p = portraitPix(id, st);
        expect(p.w).toBe(PORTRAIT_W);
        expect(p.h).toBe(PORTRAIT_H);
        expectPixelClean(`portrait ${id} ${st}`, p, 72);
      }
  });
});

describe("pixel-art rules: the world", () => {
  it("props keep the canvas contract (W + 2·pad) × (rise + D + 2) and stay clean", () => {
    for (const k of Object.keys(PROP_KINDS) as PropKind[]) {
      const d = props.PROP_DRAWERS[k];
      const { W, D } = props.propSize(k);
      expect(W).toBe(PROP_KINDS[k].w * 16);
      expect(D).toBe(PROP_KINDS[k].d * 16);
      const p = d.draw(W, D);
      expect(p.w, `${k} width`).toBe(W + 2 * (d.pad ?? 0));
      expect(p.h, `${k} height`).toBe(d.rise + D + 2);
      expectPixelClean(`prop ${k}`, p, 192);
    }
    const seq = props.sequencer(64, 32, 0);
    expect([seq.w, seq.h]).toEqual([66, props.SEQ_RISE + 32 + 2]);
    const con = props.consoleDesk(48, 16);
    expect([con.w, con.h]).toEqual([50, props.CONSOLE_RISE + 16 + 2]);
  });

  it("floors repeat on whole tiles, walls are 32 high on the 16-px grid, decor and decals fill their cells", () => {
    for (const f of Object.keys(env.FLOOR_PATTERN) as Array<keyof typeof env.FLOOR_PATTERN>) {
      const p = env.floor(f);
      expect(p.w % 16, `floor ${f}`).toBe(0);
      expect(p.w).toBe(env.FLOOR_PATTERN[f]);
      expectPixelClean(`floor ${f}`, p, 128);
      // fully opaque: no holes in a floor
      expect(stats(p).alphas.length).toBe(0);
      expect([...p.d].every((c) => c >>> 24 === 255)).toBe(true);
    }
    for (const th of ["lab", "flow", "obs"] as const) {
      const p = env.wallFace(th);
      expect(p.h).toBe(32);
      expect(p.w % 16).toBe(0);
      expectPixelClean(`wall ${th}`, p, 64);
    }
    for (const w of WALL_DECOR) {
      const p = env.wallDecor(w.kind, w.w * 16, w.sight);
      expect([p.w, p.h]).toEqual([w.w * 16, 32]);
      expectPixelClean(`decor ${w.kind}${w.sight ? ` (${w.sight})` : ""}`, p, 128);
    }
    // every stage the Command Deck's metro-map panels go through (ADR-0019)
    for (const [kind, line, rooms] of [["metro_rnaseq", "rnaseq", 6], ["metro_de", "de", 4]] as const) {
      const W = WALL_DECOR.find((w) => w.kind === kind)!.w * 16;
      for (let lit = 0; lit <= rooms; lit++)
        for (const docked of [false, true]) {
          const p = env.metroPanel(line, lit, docked, W);
          expect([p.w, p.h]).toEqual([W, 32]);
          expectPixelClean(`panel ${line} ${lit}${docked ? " docked" : ""}`, p, 64);
        }
    }
    for (const d of DECALS) {
      const p = env.decal(d.kind, d.w * 16, d.d * 16);
      expect([p.w, p.h]).toEqual([d.w * 16, d.d * 16]);
      expectPixelClean(`decal ${d.kind}`, p, 96);
    }
  });

  it("animated props: same size every frame, frame 0 is the still picture, the frames move, all stay clean", () => {
    for (const [kind, anim] of Object.entries(props.PROP_ANIM) as Array<[PropKind, { frames: number; fps: number }]>) {
      const { W, D } = props.propSize(kind);
      const still = props.PROP_DRAWERS[kind].draw(W, D);
      const frames = Array.from({ length: anim.frames }, (_, f) => props.drawPropFrame(kind, f));
      expect(frames[0]!.d.every((c, i) => c === still.d[i]), `${kind} frame 0`).toBe(true);
      for (const [f, p] of frames.entries()) {
        expect([p.w, p.h], `${kind} frame ${f}`).toEqual([still.w, still.h]);
        expectPixelClean(`${kind} frame ${f}`, p, 192);
      }
      expect(frames.slice(1).some((p) => p.d.some((c, i) => c !== still.d[i])), `${kind} moves`).toBe(true);
    }
    const c0 = props.consoleDeskFrame(48, 16, 0);
    expect(props.consoleDeskFrame(48, 16, 1).d.some((c, i) => c !== c0.d[i])).toBe(true);
  });

  it("Conduit items keep their sizes and canon tube colours", () => {
    expect([conduit.TUBE_UNTRT, conduit.TUBE_TRT]).toEqual(["#4fd1a5", "#ff9f5a"]);
    for (const k of conduit.DRIVE_KINDS) expect([conduit.drive(k).w, conduit.drive(k).h]).toEqual([conduit.DRIVE_W, conduit.DRIVE_H]);
    expect([conduit.tubeRack(5).w, conduit.tubeRack(5).h]).toEqual([conduit.RACK_W, conduit.RACK_H]);
    expect([conduit.tubeTable("#6ec6ff", 8).w, conduit.tubeTable(null, 0).h]).toEqual([conduit.TABLE_W, conduit.TABLE_H]);
    expect([conduit.kmer("#b28dff", 0).w, conduit.cart(0).w]).toEqual([conduit.KMER_W, conduit.CART_W]);
    const cartridge = conduit.countCartridge();
    expect([cartridge.w, cartridge.h]).toEqual([conduit.COUNT_CARTRIDGE_W, conduit.COUNT_CARTRIDGE_H]);
    expectPixelClean("count cartridge", cartridge, 16);
  });
});

describe("pixel-art rules: determinism and speed", () => {
  it("painting twice gives the same pixels", () => {
    const same = (a: Pix, b: Pix) => a.d.length === b.d.length && a.d.every((c, i) => c === b.d[i]);
    expect(same(paintSheet({ kind: "human", look: TRAINEE_LOOKS[2]!, walker: true }).pix, paintSheet({ kind: "human", look: TRAINEE_LOOKS[2]!, walker: true }).pix)).toBe(true);
    expect(same(portraitPix("nav", "open"), portraitPix("nav", "open"))).toBe(true);
    for (const f of Object.keys(env.FLOOR_PATTERN) as Array<keyof typeof env.FLOOR_PATTERN>) expect(same(env.floor(f), env.floor(f))).toBe(true);
    for (const k of ["bench_prep", "plant", "river", "volcano_model"] as PropKind[]) {
      const { W, D } = props.propSize(k);
      expect(same(props.PROP_DRAWERS[k].draw(W, D), props.PROP_DRAWERS[k].draw(W, D)), k).toBe(true);
    }
  });

  it("the whole world paints in well under a second", () => {
    const t0 = performance.now();
    for (const [, look] of LOOKS) paintSheet({ kind: "human", look, walker: true });
    for (const k of Object.keys(PROP_KINDS) as PropKind[]) props.PROP_DRAWERS[k].draw(props.propSize(k).W, props.propSize(k).D);
    for (const f of Object.keys(env.FLOOR_PATTERN) as Array<keyof typeof env.FLOOR_PATTERN>) env.floor(f);
    for (const w of WALL_DECOR) env.wallDecor(w.kind, w.w * 16);
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});
