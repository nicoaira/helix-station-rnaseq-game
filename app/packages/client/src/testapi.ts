/**
 * Dev/test API (skill `visual-qa`): deterministic hooks so agents and
 * Playwright can drive the canvas game. Installed on window.__TTT__.
 */
import type * as Phaser from "phaser";
import { allocationFromMask, CHECKPOINTS, stationForNextPart, type Step } from "@ttt/shared";
import { bus } from "./bus";
import { CONTENT, SEQUENCES, STATIONS } from "./content";
import { me, useStore } from "./store";
import { prepareUpTo, resetTerminal } from "./terminalState";
import type { WorldScene } from "./game/WorldScene";

let game: Phaser.Game | null = null;
export function setGameInstance(g: Phaser.Game | null): void {
  game = g;
}

const scene = (): WorldScene | null => (game?.scene.getScene("world") as WorldScene | undefined) ?? null;

export function installTestApi(): void {
  const api = {
    ready: async () => {
      for (let i = 0; i < 200 && !scene()?.ready; i++) await new Promise((r) => setTimeout(r, 50));
    },
    state: () => useStore.getState().game,
    ui: () => useStore.getState().ui,
    /** Text description of the screen — the canvas is invisible to DOM snapshots. */
    text: () => {
      const s = useStore.getState();
      const p = me(s.game);
      const next = CHECKPOINTS.find((c) => !p?.checkpoints.includes(c.id));
      return [
        `screen=${s.ui.screen} mode=${s.game?.mode ?? "-"}`,
        scene()?.describe() ?? "world=not-ready",
        `checkpoints=${p?.checkpoints.join(",") || "none"} next=${next?.id ?? "done"}`,
        `panel=${s.ui.panel ? JSON.stringify(s.ui.panel) : "none"}`,
      ].join("\n");
    },
    goto: (roomId: string) => bus.emit("teleport", { roomId }),
    open: (stationId: string) => {
      if (!STATIONS.has(stationId)) throw new Error(`unknown station ${stationId}`);
      bus.emit("interact", { stationId });
    },
    grant: (checkpoint: string) => useStore.getState().dispatch({ type: "grantThrough", checkpoint }),
    /** Load an alternate dataset for regression tests of the analysis console. */
    loadTubeSplit: (mask: number) => {
      const store = useStore.getState();
      store.dispatch({ type: "lockAllocation", allocation: allocationFromMask(mask) });
      resetTerminal();
      prepareUpTo(me(useStore.getState().game)?.checkpoints ?? []);
    },
    /**
     * Where a sequence goes on for the player (the computer after its character's explanation, the character again
     * after the work): the id of that station, or null once the sequence is done. Scripts follow a station with it.
     */
    nextStationOf: (sequenceId: string): string | null => {
      const s = useStore.getState();
      const p = me(s.game);
      const seq = SEQUENCES.get(sequenceId);
      if (!p || !seq) return null;
      const level = s.ui.guideLevel;
      return stationForNextPart(CONTENT.stations, seq, p, (st: Step) => level === "advanced" || !("advanced" in st && st.advanced))?.id ?? null;
    },
    /** Where a station (by id) or a tile is on screen, in CSS pixels of the canvas: for click and tap tests. */
    screenOf: (target: string | { tx: number; ty: number }) => scene()?.screenOf(target) ?? null,
    /** Visual QA: screen pixels per art pixel (1 shows a whole deck); null restores the normal zoom. */
    zoom: (perArtPixel: number | null) => scene()?.setQaZoom(perArtPixel),
    /** Frames per second measured by the game loop (performance check). */
    fps: () => Math.round(game?.loop.actualFps ?? 0),
    /**
     * Walking-speed check: the avatar's feet (world units) and the game loop's clock for the last frame —
     * `now` (frame timestamp), `delta` (ms the game advanced) and `raw` (ms that really passed).
     */
    motion: () => {
      const feet = scene()?.feetAt();
      const loop = game?.loop;
      return feet && loop ? { ...feet, frame: loop.frame, now: loop.now, delta: loop.delta, raw: loop.rawDelta } : null;
    },
  };
  (window as unknown as { __TTT__: typeof api }).__TTT__ = api;
}
