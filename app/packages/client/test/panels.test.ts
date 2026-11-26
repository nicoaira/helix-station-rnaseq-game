/**
 * The Command Deck's metro-map panels and count cartridge (ADR-0019, decisions 9–10): which rooms each panel draws,
 * in which order they light, and that the map, the tube and its ports fit the wall decor they are painted on.
 */
import { describe, expect, it } from "vitest";
import { CONDUIT, OBSERVATORY_LINE } from "@ttt/shared";
import { WALL_DECOR } from "../src/game/map";
import { METRO_NODES, metroPort, nextPanelStep, PANEL_PX, PANEL_ROOMS, panelGoesBack, panelMap, panelState, pipePorts, type MetroLine, type PanelState } from "../src/game/panels";

const LINES: MetroLine[] = ["rnaseq", "de"];
const decorOf = (kind: string) => WALL_DECOR.find((w) => w.kind === kind)!;
const panelW = (line: MetroLine) => decorOf(line === "rnaseq" ? "metro_rnaseq" : "metro_de").w * 16;

describe("metro-map panels", () => {
  it("draw the rooms where each pipeline's steps were run by hand, in the pipeline's order", () => {
    expect(PANEL_ROOMS.rnaseq).toEqual(["launch", "qc", "trim", "align", "salmon", "control"]);
    expect(PANEL_ROOMS.de).toEqual(["sieve", "oracle", "volcano", "pathways"]);
    expect(METRO_NODES.rnaseq.map((n) => n.cp)).toEqual([...CONDUIT]);
    expect(METRO_NODES.de.map((n) => n.cp)).toEqual([...OBSERVATORY_LINE]);
  });

  it("light after each launch, with the cartridge docked after the first", () => {
    const byHand = ["reads", "qc", "trim", "align", "quant", ...OBSERVATORY_LINE];
    expect(panelState(byHand)).toEqual({ rnaseq: 0, de: 0, docked: false });
    expect(panelState([...byHand, "auto"])).toEqual({ rnaseq: 6, de: 0, docked: true });
    expect(panelState([...byHand, "auto", "pca", "autode"])).toEqual({ rnaseq: 6, de: 4, docked: true });
  });

  it("animate in replay order: the left rooms, then the cartridge, then the right rooms", () => {
    const want = panelState(["auto", "autode"]);
    let shown: PanelState = { rnaseq: 0, de: 0, docked: false };
    const steps: string[] = [];
    for (let step = nextPanelStep(shown, want); step; step = nextPanelStep(shown, want)) {
      steps.push(step);
      shown = step === "cartridge" ? { ...shown, docked: true } : { ...shown, [step]: shown[step] + 1 };
    }
    expect(steps).toEqual(["rnaseq", "rnaseq", "rnaseq", "rnaseq", "rnaseq", "rnaseq", "cartridge", "de", "de", "de", "de"]);
    expect(shown).toEqual(want);
    // going back (a reset, a jump to an earlier station) is shown at once, not animated
    expect(panelGoesBack(want, panelState([]))).toBe(true);
    expect(panelGoesBack(panelState([]), want)).toBe(false);
  });

  it("fit each room, node and line inside the screen, rooms apart and each node in its own room", () => {
    for (const line of LINES) {
      const W = panelW(line);
      const m = panelMap(line, W);
      const inside = (x: number, y: number) => x > 3 && x < W - 4 && y > PANEL_PX.screenTop && y < PANEL_PX.screenBottom;
      for (const r of m.rooms) {
        expect(inside(r.x0, r.y0) && inside(r.x1, r.y1), `${line} ${r.id}`).toBe(true);
        expect(r.x1 - r.x0, `${line} ${r.id} width`).toBeGreaterThanOrEqual(4);
        expect(r.y1 - r.y0, `${line} ${r.id} height`).toBeGreaterThanOrEqual(4);
      }
      for (const a of m.rooms)
        for (const b of m.rooms) if (a !== b) expect(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0, `${a.id} / ${b.id}`).toBe(true);
      METRO_NODES[line].forEach((n, i) => {
        const r = m.rooms[i]!;
        const [x, y] = [m.X(n.x), m.Y(n.y)];
        expect(x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1, `${line} node ${n.cp} in ${r.id}`).toBe(true);
      });
      const port = metroPort(line, W);
      expect(port > 4 && port < W - 5).toBe(true);
    }
  });

  it("are joined by the tube under the window, which is drawn over their lower edge", () => {
    const pipe = decorOf("count_pipe");
    const left = decorOf("metro_rnaseq");
    const right = decorOf("metro_de");
    const window = WALL_DECOR.find((w) => w.kind === "window" && w.ty === pipe.ty && w.tx > left.tx && w.tx < right.tx);
    expect(window, "a window between the panels").toBeDefined();
    expect([left.ty, right.ty]).toEqual([pipe.ty, pipe.ty]);
    expect(pipe.tx).toBe(left.tx);
    expect(pipe.tx + pipe.w).toBe(right.tx + right.w);
    expect(WALL_DECOR.indexOf(pipe)).toBeGreaterThan(Math.max(WALL_DECOR.indexOf(left), WALL_DECOR.indexOf(right)));
    const { left: a, right: b } = pipePorts();
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(left.w * 16);
    expect(b).toBeGreaterThan((right.tx - pipe.tx) * 16);
    expect(b).toBeLessThan(pipe.w * 16);
    expect(PANEL_PX.pipeTop).toBeGreaterThan(PANEL_PX.frameBottom);
    expect(PANEL_PX.pipeBottom).toBeLessThan(32);
  });
});
