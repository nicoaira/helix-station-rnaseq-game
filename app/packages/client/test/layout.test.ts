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
  SPAWN,
  STATION_SPOTS,
  STATION_SPOTS_XY,
  TEAM_TABLES,
  teamRug,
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
    // the passage back to FASTQ Intake and the way down open with Salmon Run (ADR-0020), like the door into the MultiQC Room
    const second = [MULTIQC_PASSAGE, OBSERVATORY_WAY_DOWN];
    const shortcuts = second.flatMap(doorCells);
    for (const d of second) expect(DOORS).toContain(d);
    for (const d of DOORS) {
      const cells = doorCells(d);
      expect(cells.every((c) => grid[c.ty]![c.tx] === Cell.DOOR)).toBe(true);
      // hatches lead to another floor: the next test checks that the Launch Bay is reached only through them
      if (second.includes(d)) expect(d.cp, "the second ways open with Salmon Run").toBe("quant");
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
    // ADR-0019: the hatch opens once every step has been run by hand, after the Pathway Gardens
    expect(hatchToward(intake.ty, bay.ty)?.cp).toBe("enrich");
    for (const hatch of HATCHES) {
      const approach = hatch === HATCHES[0] ? intake : bay;
      expect(walkable(grid[hatch.landing.ty]![hatch.landing.tx])).toBe(true);
      expect(findPath(grid, approach, { tx: hatch.x, ty: hatch.y }, allOpen)).not.toBeNull();
    }
  });

  it("team tables: only the tables of existing teams block the way, and each has a free tile to stand on", () => {
    const solo = buildGrid(1);
    TEAM_TABLES.forEach((tb, i) => {
      expect(walkable(grid[tb.use.ty]![tb.use.tx]), `table ${i} use tile`).toBe(true);
      expect(roomAt(tb.use.tx, tb.use.ty), `table ${i} is in the Briefing Corner`).toBe("briefing");
      expect(grid[tb.ty]![tb.tx], `table ${i} blocks in a class`).toBe(Cell.PROP);
      expect(solo[tb.ty]![tb.tx], `table ${i} in solo play`).toBe(i === 0 ? Cell.PROP : Cell.FLOOR);
      const rug = teamRug(6);
      expect(tb.tx >= rug.tx && tb.tx + 1 < rug.tx + rug.w && tb.ty >= rug.ty && tb.ty < rug.ty + rug.d, `table ${i} on the class rug`).toBe(true);
    });
    const one = teamRug(1);
    const t0 = TEAM_TABLES[0]!;
    expect(t0.tx >= one.tx && t0.tx + 1 < one.tx + one.w && t0.ty >= one.ty && t0.use.ty < one.ty + one.d).toBe(true);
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
