import { describe, expect, it } from "vitest";
import { CHECKPOINTS } from "@ttt/shared";
import {
  buildGrid,
  Cell,
  DECALS,
  doorCells,
  DOORS,
  EXTRAS,
  findPath,
  hatchToward,
  HATCHES,
  MAP_H,
  MAP_W,
  MULTIQC_PASSAGE,
  OBSERVATORY_WAY_DOWN,
  PROP_KINDS,
  PROPS,
  roomAt,
  roomCenter,
  ROOMS,
  SAMPLE_RUG,
  SPAWN,
  STATION_SPOTS,
  STATION_SPOTS_XY,
  WALL_DECOR,
  walkable,
  ZONES,
  type CellType,
} from "../src/game/map";

const grid = buildGrid();
const allOpen = (c: CellType) => c === Cell.FLOOR || c === Cell.DOOR;

describe("station layout", () => {
  it("fits the map and spawns on the floor", () => {
    expect(grid.length).toBe(MAP_H);
    expect(grid.every((row) => row.length === MAP_W)).toBe(true);
    expect(walkable(grid[SPAWN.ty]![SPAWN.tx])).toBe(true);
    for (const z of ZONES) expect(walkable(grid[z.spawn.ty]![z.spawn.tx]), `spawn of ${z.id}`).toBe(true);
  });

  it("every content room has an area, and area spawns are inside their area", () => {
    for (const cp of CHECKPOINTS) expect(ZONES.some((z) => z.id === cp.room), cp.room).toBe(true);
    for (const z of ZONES) expect(roomAt(z.spawn.tx, z.spawn.ty)).toBe(z.id);
  });

  it("props, stations and extras sit inside rooms and never overlap", () => {
    const owner = new Map<string, string>();
    const claim = (x: number, y: number, who: string) => {
      const k = `${x},${y}`;
      expect(owner.get(k), `${who} overlaps ${owner.get(k)} at ${k}`).toBeUndefined();
      owner.set(k, who);
      expect(ROOMS.some((r) => x >= r.rect.x0 && x <= r.rect.x1 && y >= r.rect.y0 && y <= r.rect.y1), `${who} at ${k} outside rooms`).toBe(true);
    };
    for (const p of PROPS) {
      const k = PROP_KINDS[p.kind];
      if (!k.block) continue;
      for (let y = p.ty; y < p.ty + k.d; y++) for (let x = p.tx; x < p.tx + k.w; x++) claim(x, y, `${p.kind}@${p.tx},${p.ty}`);
    }
    for (const [id, s] of Object.entries(STATION_SPOTS)) for (let y = s.ty; y < s.ty + s.d; y++) for (let x = s.tx; x < s.tx + s.w; x++) claim(x, y, id);
    for (const e of EXTRAS) claim(e.tx, e.ty, e.id);
  });

  it("every station can be reached from the spawn when all doors are open", () => {
    for (const [id, s] of Object.entries(STATION_SPOTS)) {
      expect(walkable(grid[s.use.ty]![s.use.tx]), `${id} use tile`).toBe(true);
      const hatch = hatchToward(SPAWN.ty, s.use.ty);
      if (hatch) expect(findPath(grid, SPAWN, { tx: hatch.x, ty: hatch.y }, allOpen), "path to the Launch Bay door").not.toBeNull();
      expect(findPath(grid, hatch?.landing ?? SPAWN, s.use, allOpen), `path to ${id}`).not.toBeNull();
    }
  });

  it("each blast door is the only way into the next chamber", () => {
    // ADR-0028: the passage back to FASTQ Intake opens with Salmon Run, like the door into the MultiQC Room and the
    // Launch Bay hatch; the way down to the Observatory Deck opens once the first run's report is read (pca)
    const second = [MULTIQC_PASSAGE, OBSERVATORY_WAY_DOWN];
    const shortcuts = second.flatMap(doorCells);
    for (const d of second) expect(DOORS).toContain(d);
    expect(MULTIQC_PASSAGE.cp).toBe("quant");
    expect(OBSERVATORY_WAY_DOWN.cp).toBe("pca");
    const down = new Set(doorCells(OBSERVATORY_WAY_DOWN).map((c) => `${c.tx},${c.ty}`));
    const downClosed = (c: CellType, x: number, y: number) => allOpen(c) && !down.has(`${x},${y}`);
    expect(findPath(grid, SPAWN, STATION_SPOTS.sieve_console!.use, downClosed), "the way down is the only way to the Sieve").toBeNull();
    for (const d of DOORS) {
      const cells = doorCells(d);
      expect(cells.every((c) => grid[c.ty]![c.tx] === Cell.DOOR)).toBe(true);
      // hatches lead to another floor: the next test checks that the Launch Bay is reached only through them
      if (!d.cp || second.includes(d) || HATCHES.some((h) => h === d)) continue;
      // With this door closed, the room behind it must be unreachable from the spawn.
      const blocked = new Set([...cells, ...shortcuts].map((c) => `${c.tx},${c.ty}`));
      const pass = (c: CellType, x: number, y: number) => allOpen(c) && !blocked.has(`${x},${y}`);
      const after = d.kind === "side" ? { tx: d.x - 1, ty: d.y } : { tx: d.x, ty: d.y + 3 };
      const before = d.kind === "side" ? { tx: d.x + 1, ty: d.y } : { tx: d.x, ty: d.y - 1 };
      const behind = [after, before].find((t) => findPath(grid, SPAWN, t, pass) === null);
      expect(behind, `door ${d.cp} leaks`).toBeDefined();
      expect(walkable(grid[after.ty]![after.tx]) && walkable(grid[before.ty]![before.tx]), `door ${d.cp} opens onto floor`).toBe(true);
    }
  });

  it("Launch Bay is isolated and its hatch connects walkable landings on the two floors", () => {
    const bay = roomCenter("launch_bay");
    const intake = roomCenter("launch");
    expect(findPath(grid, intake, bay, allOpen)).toBeNull();
    // ADR-0028: the hatch opens once every tool has been run by hand, after Salmon Run
    expect(hatchToward(intake.ty, bay.ty)?.cp).toBe("quant");
    for (const hatch of HATCHES) {
      const approach = hatch === HATCHES[0] ? intake : bay;
      expect(walkable(grid[hatch.landing.ty]![hatch.landing.tx])).toBe(true);
      expect(findPath(grid, approach, { tx: hatch.x, ty: hatch.y }, allOpen)).not.toBeNull();
    }
  });

  it("the sample table and its walkable approach fit on the Briefing Corner rug", () => {
    const table = STATION_SPOTS.board!;
    const rug = SAMPLE_RUG;
    expect(roomAt(table.use.tx, table.use.ty)).toBe("briefing");
    expect(walkable(grid[table.use.ty]![table.use.tx])).toBe(true);
    expect(grid[table.ty]!.slice(table.tx, table.tx + table.w)).toEqual([Cell.PROP, Cell.PROP]);
    expect(table.tx).toBeGreaterThanOrEqual(rug.tx);
    expect(table.tx + table.w).toBeLessThanOrEqual(rug.tx + rug.w);
    expect(table.ty).toBeGreaterThanOrEqual(rug.ty);
    expect(table.use.ty).toBeLessThan(rug.ty + rug.d);
  });

  it("the console positions used for the screen glows are the consoles' own tiles", () => {
    for (const [id, [x, y]] of Object.entries(STATION_SPOTS_XY)) expect([STATION_SPOTS[id]!.tx, STATION_SPOTS[id]!.ty], id).toEqual([x, y]);
  });

  it("act I stations share one room (no doors inside the lab)", () => {
    for (const id of ["vega", "board", "liga", "polly", "lumen"]) {
      const u = STATION_SPOTS[id]!.use;
      expect(["docking", "briefing", "library", "pcr", "sequencing"]).toContain(roomAt(u.tx, u.ty));
      expect(findPath(grid, SPAWN, u, (c) => c === Cell.FLOOR), `${id} reachable without doors`).not.toBeNull();
    }
  });

  it("wall decorations sit on wall faces (not doors) and decals on the floor", () => {
    for (const w of WALL_DECOR)
      for (let x = w.tx; x < w.tx + w.w; x++)
        for (const y of [w.ty, w.ty + 1]) expect(grid[y]![x], `${w.kind}@${x},${y}`).toBe(Cell.WALL);
    for (const d of DECALS) expect(walkable(grid[d.ty]![d.tx]) || grid[d.ty]![d.tx] === Cell.PROP, `${d.kind}`).toBe(true);
  });
});
