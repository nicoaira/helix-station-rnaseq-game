/**
 * The two metro-map panels of the Command Deck (ADR-0019, decisions 9–10): dummy screens without letters on either
 * side of the window. Each is a small map of the deck where its pipeline's steps were run by hand; a room lights
 * when that pipeline's run reaches it, in the order the trainee lit the floor line. A count cartridge then carries
 * nf-core/rnaseq's counts along a pipe under the window and docks at the right panel, which waits for the second
 * launch. Pure data and logic (no Phaser): the painter and the scene read it, the tests check it.
 */
import { CONDUIT_NODES, OBSERVATORY_NODES, ROOMS, roomAt, WALL_DECOR, type ConduitNode } from "./map";

export type MetroLine = "rnaseq" | "de";

/** The floor line each panel follows: the Conduit (Flow Deck) and the Observatory line. */
export const METRO_NODES: Record<MetroLine, readonly ConduitNode[]> = { rnaseq: CONDUIT_NODES, de: OBSERVATORY_NODES };

/** The rooms each panel draws, in the order its pipeline reaches them: the rooms of the floor line's nodes. */
export const PANEL_ROOMS: Record<MetroLine, readonly string[]> = {
  rnaseq: CONDUIT_NODES.map((n) => roomAt(Math.floor(n.x), Math.floor(n.y))!),
  de: OBSERVATORY_NODES.map((n) => roomAt(Math.floor(n.x), Math.floor(n.y))!),
};

/** The checkpoint of each launch: its panel is fully lit once it is reached. */
export const PANEL_LAUNCH: Record<MetroLine, string> = { rnaseq: "auto", de: "autode" };

export interface PanelState {
  /** Rooms lit on the left panel (nf-core/rnaseq), from the first. */
  rnaseq: number;
  /** Rooms lit on the right panel (nf-core/differentialabundance), from the first. */
  de: number;
  /** The count cartridge has docked at the right panel (its entry is lit). */
  docked: boolean;
}

/** What the panels show once every animation has played: lit after each launch, the cartridge docked after the first. */
export function panelState(reached: readonly string[]): PanelState {
  const first = reached.includes(PANEL_LAUNCH.rnaseq);
  return {
    rnaseq: first ? PANEL_ROOMS.rnaseq.length : 0,
    de: reached.includes(PANEL_LAUNCH.de) ? PANEL_ROOMS.de.length : 0,
    docked: first,
  };
}

/**
 * One step from what is shown towards what should be shown, in replay order: the left panel's rooms one by one, then
 * the cartridge, then the right panel's rooms. `null` when nothing is left to animate. Going back (the Director
 * resets a team, a jump to an earlier station) is not animated: the caller shows the target at once.
 */
export function nextPanelStep(shown: PanelState, want: PanelState): "rnaseq" | "cartridge" | "de" | null {
  if (shown.rnaseq < want.rnaseq) return "rnaseq";
  if (!shown.docked && want.docked) return "cartridge";
  if (shown.de < want.de) return "de";
  return null;
}

/** True when the target is behind what is shown, so it is shown at once instead of animated. */
export function panelGoesBack(shown: PanelState, want: PanelState): boolean {
  return shown.rnaseq > want.rnaseq || shown.de > want.de || (shown.docked && !want.docked);
}

/** Milliseconds between two rooms lighting, and the cartridge's trip under the window. */
export const PANEL_STEP_MS = 320;
export const CARTRIDGE_TRIP_MS = 1600;

/**
 * Rows of the 32-px-high wall decor, in art pixels: the panel's frame, the screen inside it (border rows included),
 * the map drawn on the screen, and the glass tube along the wall under the panels and the window.
 */
export const PANEL_PX = { frameBottom: 23, screenTop: 3, screenBottom: 21, mapTop: 5, mapBottom: 19, mapInset: 6, pipeTop: 25, pipeBottom: 31 } as const;

/** A panel's map: tile coordinates → art pixels of a `W`-wide panel, and each room's rectangle (inclusive). */
export interface PanelMap {
  X(tx: number): number;
  Y(ty: number): number;
  rooms: Array<{ id: string; x0: number; y0: number; x1: number; y1: number }>;
}

/** The rooms of a line, scaled to fill the panel's screen: same layout as on the deck, squeezed to the screen's shape. */
export function panelMap(line: MetroLine, W: number): PanelMap {
  const rects = PANEL_ROOMS[line].map((id) => {
    const room = ROOMS.find((r) => r.id === id);
    if (!room) throw new Error(`panel room ${id} is not a room`);
    return room.rect;
  });
  const x0 = Math.min(...rects.map((r) => r.x0));
  const x1 = Math.max(...rects.map((r) => r.x1)) + 1;
  const y0 = Math.min(...rects.map((r) => r.y0));
  const y1 = Math.max(...rects.map((r) => r.y1)) + 1;
  const ax = PANEL_PX.mapInset;
  const aw = W - 2 * ax;
  const ay = PANEL_PX.mapTop;
  const ah = PANEL_PX.mapBottom + 1 - ay;
  const X = (tx: number) => ax + Math.round(((tx - x0) * aw) / (x1 - x0));
  const Y = (ty: number) => ay + Math.round(((ty - y0) * ah) / (y1 - y0));
  const rooms = PANEL_ROOMS[line].map((id, i) => {
    const r = rects[i]!;
    return { id, x0: X(r.x0), y0: Y(r.y0), x1: X(r.x1 + 1) - 1, y1: Y(r.y1 + 1) - 1 };
  });
  return { X, Y, rooms };
}

/**
 * Where the tube meets a panel (art x in a `W`-wide panel): under Salmon's node on the left, where the gene counts
 * are made, and under the right panel's entry, the first input of nf-core/differentialabundance.
 */
export function metroPort(line: MetroLine, W: number): number {
  const { X } = panelMap(line, W);
  if (line === "rnaseq") return X(CONDUIT_NODES.find((n) => n.cp === "quant")!.x);
  return X(OBSERVATORY_NODES[0]!.via[0]![0]);
}

/** The two ports in the tube's own art pixels (the `count_pipe` decor starts at its left end). */
export function pipePorts(): { left: number; right: number } {
  const pipe = WALL_DECOR.find((w) => w.kind === "count_pipe");
  if (!pipe) throw new Error("no count_pipe on the Command Deck");
  const at = (kind: "metro_rnaseq" | "metro_de", line: MetroLine) => {
    const d = WALL_DECOR.find((w) => w.kind === kind)!;
    return (d.tx - pipe.tx) * 16 + metroPort(line, d.w * 16);
  };
  return { left: at("metro_rnaseq", "rnaseq"), right: at("metro_de", "de") };
}
