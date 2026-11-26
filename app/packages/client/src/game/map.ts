/**
 * Helix Station layout (docs/lore/world-bible.md §4), pure data + helpers
 * (no DOM, no Phaser) so it can be unit-tested.
 *
 * - Act I happens in ONE open-plan laboratory (the Bench Deck lab). Its areas
 *   (docking, briefing, library, pcr, sequencing) keep the old room ids, so
 *   progress, the HUD and the Director console work unchanged. Stations in
 *   the lab are gated by checkpoints (sequence `requires`), not doors.
 * - The pipeline chambers (Flow Deck) and the Observatory keep blast doors:
 *   each door carries the checkpoint id that opens it. The Command Deck
 *   has its own floor grid, with a hatch at FASTQ Intake.
 *
 * Coordinates are tiles (TILE world units). A room is its interior floor
 * rectangle; its top wall is a cap row plus a 2-row wall face above the
 * floor (3/4 top-down view); side and bottom walls are 1-tile caps.
 */
export const TILE = 32;
export const MAP_W = 40;
const STATION_FLOOR = { top: 0, height: 61 };
const LAUNCH_FLOOR = { top: 78, height: 18 };
export const MAP_FLOORS = [STATION_FLOOR, LAUNCH_FLOOR];
export const MAP_H = LAUNCH_FLOOR.top + LAUNCH_FLOOR.height;
const LAUNCH_Y = LAUNCH_FLOOR.top + 4;

export const mapFloorAt = (ty: number) => ty >= LAUNCH_FLOOR.top ? LAUNCH_FLOOR : STATION_FLOOR;

export const Cell = { VOID: 0, FLOOR: 1, WALL: 2, DOOR: 3, PROP: 4, WATER: 5 } as const;
export type CellType = (typeof Cell)[keyof typeof Cell];

export type Theme = "lab" | "flow" | "obs";
export type FloorKind = "lab" | "flow" | "obs" | "stars" | "garden" | "control" | "command";
export type Dir = "down" | "up" | "left" | "right";

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Tile {
  tx: number;
  ty: number;
}

export interface RoomDef {
  id: string;
  theme: Theme;
  floor: FloorKind;
  rect: Rect;
}

/** Physical rooms. The lab is one room with several named areas (ZONES). */
export const ROOMS: RoomDef[] = [
  { id: "lab", theme: "lab", floor: "lab", rect: { x0: 1, y0: 3, x1: 38, y1: 18 } },
  { id: "trim", theme: "flow", floor: "flow", rect: { x0: 1, y0: 22, x1: 12, y1: 28 } },
  { id: "qc", theme: "flow", floor: "flow", rect: { x0: 14, y0: 22, x1: 25, y1: 28 } },
  { id: "launch", theme: "flow", floor: "flow", rect: { x0: 27, y0: 22, x1: 38, y1: 28 } },
  { id: "align", theme: "flow", floor: "stars", rect: { x0: 1, y0: 32, x1: 12, y1: 38 } },
  { id: "salmon", theme: "flow", floor: "flow", rect: { x0: 14, y0: 32, x1: 25, y1: 38 } },
  { id: "control", theme: "flow", floor: "control", rect: { x0: 27, y0: 32, x1: 38, y1: 38 } },
  // Observatory Deck (ADR-0019): nf-core/differentialabundance's steps, one room each, in its order
  { id: "volcano", theme: "obs", floor: "obs", rect: { x0: 1, y0: 42, x1: 12, y1: 48 } },
  { id: "oracle", theme: "obs", floor: "obs", rect: { x0: 14, y0: 42, x1: 25, y1: 48 } },
  { id: "sieve", theme: "obs", floor: "obs", rect: { x0: 27, y0: 42, x1: 38, y1: 48 } },
  { id: "pathways", theme: "obs", floor: "garden", rect: { x0: 1, y0: 52, x1: 25, y1: 59 } },
  { id: "launch_bay", theme: "flow", floor: "command", rect: { x0: 9, y0: LAUNCH_Y, x1: 30, y1: LAUNCH_Y + 8 } },
];

/** Arrival tiles of the single-area rooms. */
const SPAWNS: Record<string, Tile> = {
  launch: { tx: 33, ty: 24 },
  qc: { tx: 21, ty: 26 },
  trim: { tx: 6, ty: 25 },
  align: { tx: 7, ty: 34 },
  salmon: { tx: 20, ty: 35 },
  control: { tx: 31, ty: 35 },
  sieve: { tx: 32, ty: 46 },
  oracle: { tx: 20, ty: 46 },
  volcano: { tx: 7, ty: 45 },
  pathways: { tx: 7, ty: 54 },
  launch_bay: { tx: 20, ty: LAUNCH_Y + 7 },
};

export interface ZoneDef {
  id: string; // = content room id (rooms.yaml)
  room: string;
  rect: Rect;
  spawn: Tile;
}

/** Named areas used for the HUD, progress and teleports. Lab areas share one room. */
export const ZONES: ZoneDef[] = [
  { id: "docking", room: "lab", rect: { x0: 1, y0: 3, x1: 8, y1: 18 }, spawn: { tx: 4, ty: 9 } },
  { id: "briefing", room: "lab", rect: { x0: 9, y0: 3, x1: 16, y1: 18 }, spawn: { tx: 12, ty: 14 } },
  { id: "library", room: "lab", rect: { x0: 17, y0: 3, x1: 26, y1: 18 }, spawn: { tx: 21, ty: 11 } },
  { id: "pcr", room: "lab", rect: { x0: 27, y0: 3, x1: 31, y1: 18 }, spawn: { tx: 29, ty: 10 } },
  { id: "sequencing", room: "lab", rect: { x0: 32, y0: 3, x1: 38, y1: 18 }, spawn: { tx: 34, ty: 7 } },
  ...ROOMS.filter((r) => r.id !== "lab").map((r) => ({ id: r.id, room: r.id, rect: r.rect, spawn: SPAWNS[r.id]! })),
];



export const SPAWN: Tile = { tx: 3, ty: 6 };

export interface DoorDef {
  /** Checkpoint that opens it; null = always open. */
  cp: string | null;
  /** "side" = gap in a vertical wall (cells stacked vertically); "bottom" = passage through a bottom wall + the face below. */
  kind: "side" | "bottom";
  x: number;
  y: number;
  /** Width (bottom doors) or height (side doors) in tiles. */
  len: number;
}

interface Hatch extends DoorDef {
  id: "launch_hatch" | "launch_exit";
  landing: Tile;
  sign: Tile;
}

/** The Launch Bay hatch opens once every step has been run by hand: after the Pathway Gardens (ADR-0019). */
const LAUNCH_HATCH: Hatch = {
  id: "launch_hatch", cp: "enrich", kind: "side", x: 39, y: 26, len: 2,
  landing: SPAWNS.launch_bay!, sign: { tx: 35, ty: 26 },
};
const LAUNCH_EXIT: Hatch = {
  id: "launch_exit", cp: null, kind: "bottom", x: 19, y: LAUNCH_Y + 9, len: 2,
  landing: { tx: 37, ty: 26 }, sign: { tx: 19.5, ty: LAUNCH_Y + 9 },
};
export const HATCHES = [LAUNCH_HATCH, LAUNCH_EXIT];
/**
 * From the MultiQC Room back to FASTQ Intake: the way back up from the Observatory Deck to the hatch. It opens with
 * Salmon Run, like the way down (ADR-0020).
 */
export const MULTIQC_PASSAGE: DoorDef = { cp: "quant", kind: "bottom", x: 27, y: 29, len: 2 };
/** Down from the MultiQC Room's floor to the Observatory Deck, with Salma's count table (ADR-0020, ADR-0021). */
export const OBSERVATORY_WAY_DOWN: DoorDef = { cp: "quant", kind: "bottom", x: 32, y: 39, len: 2 };

export function hatchToward(fromY: number, toY: number): Hatch | undefined {
  if (mapFloorAt(fromY) === mapFloorAt(toY)) return undefined;
  return mapFloorAt(fromY) === STATION_FLOOR ? LAUNCH_HATCH : LAUNCH_EXIT;
}

export const DOORS: DoorDef[] = [
  { cp: "fastq", kind: "bottom", x: 32, y: 19, len: 2 },
  { cp: "reads", kind: "side", x: 26, y: 24, len: 2 },
  { cp: "qc", kind: "side", x: 13, y: 24, len: 2 },
  { cp: "trim", kind: "bottom", x: 6, y: 29, len: 2 },
  { cp: "align", kind: "side", x: 13, y: 34, len: 2 },
  { cp: "quant", kind: "side", x: 26, y: 34, len: 2 },
  MULTIQC_PASSAGE,
  OBSERVATORY_WAY_DOWN,
  { cp: "filter", kind: "side", x: 26, y: 44, len: 2 },
  { cp: "design", kind: "side", x: 13, y: 44, len: 2 },
  { cp: "volcano", kind: "bottom", x: 6, y: 49, len: 2 },
  ...HATCHES,
];

/** Cells covered by a door (bottom doors span the cap row and the 2-row wall face below it). */
export function doorCells(d: DoorDef): Tile[] {
  const out: Tile[] = [];
  if (d.kind === "side") for (let i = 0; i < d.len; i++) out.push({ tx: d.x, ty: d.y + i });
  else for (let i = 0; i < d.len; i++) for (let j = 0; j < 3; j++) out.push({ tx: d.x + i, ty: d.y + j });
  return out;
}

export function hatchAt({ tx, ty }: Tile): Hatch | undefined {
  return HATCHES.find((d) => tx >= d.x && ty >= d.y
    && tx < d.x + (d.kind === "side" ? 1 : d.len) && ty < d.y + (d.kind === "side" ? d.len : 3));
}

/** Footprints (tiles) and blocking of every prop kind. Visuals live in gfx/props.ts. */
export const PROP_KINDS = {
  coat_rack: { w: 2, d: 1, block: true },
  water_cooler: { w: 1, d: 1, block: true },
  plant: { w: 1, d: 1, block: true },
  plant_tall: { w: 1, d: 1, block: true },
  filing: { w: 2, d: 1, block: true },
  fume_hood: { w: 3, d: 1, block: true },
  fridge: { w: 2, d: 1, block: true },
  freezer: { w: 2, d: 1, block: true },
  sink: { w: 2, d: 1, block: true },
  shelf: { w: 2, d: 1, block: true },
  wall_bench_qc: { w: 3, d: 1, block: true },
  cylinders: { w: 1, d: 1, block: true },
  server_rack: { w: 1, d: 1, block: true },
  bench_prep: { w: 8, d: 2, block: true },
  bench_scope: { w: 8, d: 2, block: true },
  bench_pcr: { w: 4, d: 2, block: true },
  table_round: { w: 3, d: 2, block: true },
  chair_l: { w: 1, d: 1, block: false },
  chair_r: { w: 1, d: 1, block: false },
  chair_up: { w: 1, d: 1, block: false },
  stool: { w: 1, d: 1, block: false },
  sofa: { w: 3, d: 1, block: true },
  coffee_table: { w: 2, d: 1, block: true },
  cryo_shipper: { w: 2, d: 1, block: true },
  desk_monitors: { w: 3, d: 1, block: true },
  bin_bio: { w: 1, d: 1, block: true },
  bin: { w: 1, d: 1, block: true },
  bookshelf: { w: 4, d: 1, block: true },
  cartridge_rack: { w: 4, d: 1, block: true },
  crates: { w: 2, d: 2, block: true },
  telescope: { w: 2, d: 2, block: true },
  shears: { w: 4, d: 2, block: true },
  genome_globe: { w: 2, d: 2, block: true },
  river: { w: 12, d: 2, block: true },
  control_desk: { w: 2, d: 1, block: true },
  telemetry_bank: { w: 3, d: 1, block: true },
  hologram_table: { w: 3, d: 2, block: true },
  compute_core: { w: 2, d: 2, block: true },
  pillar: { w: 1, d: 1, block: true },
  volcano_model: { w: 3, d: 3, block: true },
  key_pedestal: { w: 1, d: 1, block: true },
} as const;
export type PropKind = keyof typeof PROP_KINDS;

export interface PropPlace {
  kind: PropKind;
  tx: number;
  ty: number;
}

export const PROPS: PropPlace[] = [
  // ---- Bench Deck lab: along the top wall
  { kind: "coat_rack", tx: 1, ty: 3 },
  // the insulated box the Earth team's cells came in, under the window by the airlock
  { kind: "cryo_shipper", tx: 5, ty: 3 },
  { kind: "plant_tall", tx: 7, ty: 3 },
  { kind: "filing", tx: 15, ty: 3 },
  { kind: "fume_hood", tx: 17, ty: 3 },
  { kind: "fridge", tx: 20, ty: 3 },
  { kind: "freezer", tx: 22, ty: 3 },
  { kind: "sink", tx: 24, ty: 3 },
  { kind: "shelf", tx: 26, ty: 3 },
  { kind: "wall_bench_qc", tx: 28, ty: 3 },
  { kind: "cylinders", tx: 32, ty: 3 },
  { kind: "server_rack", tx: 37, ty: 3 },
  { kind: "server_rack", tx: 38, ty: 3 },
  // ---- lab: islands and furniture
  { kind: "water_cooler", tx: 1, ty: 9 },
  // the trainees' corner: a sofa and a low table by the water cooler
  { kind: "sofa", tx: 2, ty: 12 },
  { kind: "coffee_table", tx: 2, ty: 14 },
  { kind: "plant", tx: 1, ty: 17 },
  { kind: "table_round", tx: 11, ty: 7 },
  { kind: "chair_r", tx: 10, ty: 7 },
  { kind: "chair_l", tx: 14, ty: 7 },
  { kind: "chair_up", tx: 12, ty: 9 },
  { kind: "plant", tx: 9, ty: 17 },
  { kind: "plant_tall", tx: 16, ty: 17 },
  { kind: "bench_prep", tx: 18, ty: 7 },
  { kind: "bench_scope", tx: 18, ty: 13 },
  { kind: "stool", tx: 20, ty: 15 },
  { kind: "stool", tx: 23, ty: 15 },
  { kind: "bench_pcr", tx: 28, ty: 12 },
  { kind: "bin_bio", tx: 27, ty: 17 },
  { kind: "bin", tx: 28, ty: 17 },
  { kind: "plant", tx: 38, ty: 17 },
  // ---- Flow Deck
  // FASTQ Intake: the dock where the sixteen FASTQ cartridges land (two per sample)
  { kind: "cartridge_rack", tx: 35, ty: 22 },
  { kind: "crates", tx: 35, ty: 27 },
  { kind: "plant", tx: 30, ty: 28 },
  { kind: "telescope", tx: 23, ty: 22 },
  { kind: "plant", tx: 14, ty: 28 },
  { kind: "shears", tx: 8, ty: 22 },
  { kind: "bin", tx: 1, ty: 28 },
  { kind: "genome_globe", tx: 9, ty: 36 },
  { kind: "river", tx: 14, ty: 37 },
  // the MultiQC Room
  { kind: "control_desk", tx: 36, ty: 36 },
  // ---- Observatory Deck (ADR-0019). The consoles stand on each room's top row, like the Flow Deck's, so that
  // the Observatory line runs below them through the middle of every door.
  // the Sieve: Tally's filing cabinets, the tally of every gene in every tube
  { kind: "filing", tx: 35, ty: 42 },
  { kind: "filing", tx: 37, ty: 42 },
  // the Oracle of Dispersion
  { kind: "pillar", tx: 14, ty: 42 },
  { kind: "pillar", tx: 25, ty: 42 },
  { kind: "volcano_model", tx: 2, ty: 45 },
  // the Pathway Gardens: their own room, planted
  { kind: "plant_tall", tx: 1, ty: 52 },
  { kind: "plant", tx: 5, ty: 52 },
  { kind: "plant", tx: 1, ty: 56 },
  { kind: "plant_tall", tx: 5, ty: 58 },
  { kind: "plant_tall", tx: 16, ty: 52 },
  { kind: "plant", tx: 20, ty: 52 },
  { kind: "plant_tall", tx: 25, ty: 52 },
  { kind: "plant", tx: 13, ty: 59 },
  { kind: "plant", tx: 1, ty: 59 },
  { kind: "plant", tx: 25, ty: 59 },
  // ---- Command Deck: both launches, the full results and the ending (ADR-0019)
  // racks stand in the bottom corners: at the top they hid the panels' ends and the docked cartridge
  { kind: "server_rack", tx: 9, ty: LAUNCH_Y + 7 },
  { kind: "server_rack", tx: 30, ty: LAUNCH_Y + 7 },
  // a telemetry bank over each side console (the Full results console on the left, the second launch on the right)
  { kind: "telemetry_bank", tx: 12, ty: LAUNCH_Y + 1 },
  { kind: "telemetry_bank", tx: 25, ty: LAUNCH_Y + 1 },
  { kind: "hologram_table", tx: 10, ty: LAUNCH_Y + 5 },
  { kind: "compute_core", tx: 28, ty: LAUNCH_Y + 5 },
];

/** Things painted on a wall face (no collision). x/y are tiles; y is the first face row. */
export type WallDecorKind =
  // Command Deck (ADR-0019): the two metro-map panels and the pipe under the window that links them
  | "metro_rnaseq" | "metro_de" | "count_pipe"
  | "airlock" | "window" | "window_earth" | "poster_dogma" | "poster_pcr" | "poster_safety" | "clock" | "eyewash"
  | "pipes" | "dome_window" | "fish_ladder" | "gate_arch" | "star_chart" | "board"
  // small fittings that bring the walls to life
  | "sconce" | "lamp_brass" | "beacon" | "vent" | "outlet" | "extinguisher" | "intercom" | "frame_pic";
export interface WallDecor {
  kind: WallDecorKind;
  tx: number;
  ty: number;
  w: number;
  /** Windows only: what this window looks out on. Every window of the station has its own view. */
  sight?: "mars" | "moon" | "ringed" | "giant" | "nebula" | "comet";
}
export const WALL_DECOR: WallDecor[] = [
  { kind: "airlock", tx: 2, ty: 1, w: 3 },
  { kind: "window", tx: 5, ty: 1, w: 2, sight: "moon" },
  { kind: "poster_dogma", tx: 9, ty: 1, w: 1 },
  { kind: "board", tx: 10, ty: 1, w: 4 },
  { kind: "poster_safety", tx: 14, ty: 1, w: 1 },
  { kind: "clock", tx: 16, ty: 1, w: 1 },
  { kind: "eyewash", tx: 25, ty: 1, w: 1 },
  { kind: "poster_pcr", tx: 30, ty: 1, w: 1 },
  { kind: "window", tx: 31, ty: 1, w: 2, sight: "mars" },
  { kind: "pipes", tx: 1, ty: 20, w: 7 },
  { kind: "pipes", tx: 27, ty: 20, w: 5 },
  { kind: "dome_window", tx: 14, ty: 20, w: 3 },
  { kind: "star_chart", tx: 9, ty: 30, w: 3 },
  { kind: "fish_ladder", tx: 15, ty: 30, w: 4 },
  { kind: "window", tx: 22, ty: 30, w: 2, sight: "ringed" },
  { kind: "window", tx: 1, ty: 40, w: 1, sight: "comet" },
  // over the Oracle's dais
  { kind: "star_chart", tx: 15, ty: 40, w: 3 },
  { kind: "window", tx: 27, ty: 40, w: 2, sight: "nebula" },
  { kind: "window", tx: 34, ty: 40, w: 2, sight: "giant" },
  { kind: "window_earth", tx: 9, ty: 50, w: 6 },
  // ---- small fittings (wall lights, vents, safety kit, pictures); kept clear of props that rise over the wall
  { kind: "sconce", tx: 8, ty: 1, w: 1 },
  { kind: "intercom", tx: 31, ty: 1, w: 1 },
  { kind: "outlet", tx: 31, ty: 1, w: 1 },
  { kind: "extinguisher", tx: 12, ty: 20, w: 1 },
  { kind: "frame_pic", tx: 21, ty: 20, w: 2 },
  { kind: "intercom", tx: 25, ty: 20, w: 1 },
  { kind: "beacon", tx: 34, ty: 20, w: 1 },
  { kind: "beacon", tx: 5, ty: 30, w: 1 },
  { kind: "beacon", tx: 8, ty: 30, w: 1 },
  { kind: "vent", tx: 12, ty: 30, w: 1 },
  { kind: "intercom", tx: 21, ty: 30, w: 1 },
  { kind: "extinguisher", tx: 25, ty: 30, w: 1 },
  { kind: "beacon", tx: 30, ty: 30, w: 1 },
  { kind: "frame_pic", tx: 3, ty: 40, w: 2 },
  { kind: "lamp_brass", tx: 5, ty: 40, w: 1 },
  { kind: "lamp_brass", tx: 10, ty: 40, w: 1 },
  { kind: "lamp_brass", tx: 18, ty: 40, w: 1 },
  { kind: "lamp_brass", tx: 23, ty: 40, w: 1 },
  { kind: "frame_pic", tx: 24, ty: 40, w: 1 },
  { kind: "lamp_brass", tx: 36, ty: 40, w: 1 },
  { kind: "lamp_brass", tx: 5, ty: 50, w: 1 },
  { kind: "lamp_brass", tx: 8, ty: 50, w: 1 },
  { kind: "lamp_brass", tx: 15, ty: 50, w: 1 },
  { kind: "lamp_brass", tx: 20, ty: 50, w: 1 },
  { kind: "frame_pic", tx: 24, ty: 50, w: 2 },
  // the metro-map panels either side of the window: nf-core/rnaseq on the left, nf-core/differentialabundance on the
  // right; the pipe under the window comes last so it is drawn over the panels' lower edge (ADR-0019, decisions 9–10)
  { kind: "metro_rnaseq", tx: 9, ty: LAUNCH_Y - 2, w: 7 },
  { kind: "window", tx: 16, ty: LAUNCH_Y - 2, w: 8, sight: "ringed" },
  { kind: "metro_de", tx: 24, ty: LAUNCH_Y - 2, w: 7 },
  { kind: "count_pipe", tx: 9, ty: LAUNCH_Y - 2, w: 22 },
];

/** Top-left tile of each console (the same tiles as STATION_SPOTS, which is declared further down; the layout test compares them). */
export const STATION_SPOTS_XY: Record<string, readonly [number, number]> = {
  launch_console: [28, 22],
  qc_console: [17, 22],
  trim_console: [2, 22],
  align_console: [8, 32],
  salma: [18, 32],
  flow_console: [18, LAUNCH_Y + 3],
  de_console: [25, LAUNCH_Y + 3],
  results_screen: [12, LAUNCH_Y + 3],
  sieve_console: [29, 42],
  oracle: [20, 42],
  volcano_screen: [7, 42],
  pathways: [2, 52],
  seq_computer: [36, 9],
};

/** Floor decals (drawn on the floor, no collision). */
export type DecalKind =
  | "pad" | "hazard_box" | "rug_round" | "dais"
  // wear and fittings that make the floors feel used
  | "mat" | "mat_flow" | "runner" | "vent_floor" | "drain" | "cable_run" | "zone_tape" | "window_light" | "puddle" | "emblem" | "garden" | "screen_glow" | "rug_lab" | "lamp_glow" | "command_dais" | "command_bus";
export interface Decal {
  kind: DecalKind;
  tx: number;
  ty: number;
  w: number;
  d: number;
}
export const DECALS: Decal[] = [
  { kind: "pad", tx: 2, ty: 4, w: 3, d: 3 },
  { kind: "hazard_box", tx: 32, ty: 16, w: 2, d: 3 },
  { kind: "hazard_box", tx: 32, ty: 5, w: 6, d: 1 },
  { kind: "rug_round", tx: 10, ty: 6, w: 5, d: 4 },
  { kind: "rug_round", tx: 1, ty: 12, w: 5, d: 4 },
  { kind: "rug_round", tx: 18, ty: 23, w: 5, d: 4 },
  { kind: "dais", tx: 15, ty: 42, w: 3, d: 3 },
  // ---- lived-in floors (never over doors, the Conduit route or the objective ring's tiles' readability)
  // Bench Deck lab
  { kind: "mat", tx: 3, ty: 3, w: 2, d: 1 },
  { kind: "drain", tx: 2, ty: 10, w: 1, d: 1 },
  { kind: "mat", tx: 17, ty: 4, w: 3, d: 1 },
  { kind: "drain", tx: 25, ty: 4, w: 1, d: 1 },
  { kind: "mat", tx: 19, ty: 9, w: 6, d: 1 },
  { kind: "cable_run", tx: 25, ty: 9, w: 1, d: 4 },
  { kind: "zone_tape", tx: 27, ty: 11, w: 6, d: 4 },
  { kind: "vent_floor", tx: 37, ty: 4, w: 2, d: 1 },
  { kind: "cable_run", tx: 38, ty: 5, w: 1, d: 4 },
  { kind: "mat", tx: 36, ty: 10, w: 3, d: 1 },
  { kind: "emblem", tx: 33, ty: 11, w: 4, d: 4 },
  // Flow Deck chambers
  { kind: "mat_flow", tx: 2, ty: 23, w: 3, d: 1 },
  { kind: "mat_flow", tx: 28, ty: 23, w: 3, d: 1 },
  { kind: "mat_flow", tx: 18, ty: 33, w: 3, d: 1 },
  { kind: "puddle", tx: 16, ty: 36, w: 2, d: 1 },
  { kind: "puddle", tx: 23, ty: 36, w: 1, d: 1 },
  // the MultiQC Room: the glow under its screen wall (the full run's report; ADR-0020)
  { kind: "screen_glow", tx: 34, ty: 32, w: 5, d: 2 },
  // ---- Command Deck
  { kind: "command_dais", tx: 16, ty: LAUNCH_Y + 2, w: 8, d: 6 },
  { kind: "window_light", tx: 16, ty: LAUNCH_Y, w: 8, d: 2 },
  { kind: "command_bus", tx: 9, ty: LAUNCH_Y + 1, w: 1, d: 7 },
  { kind: "command_bus", tx: 30, ty: LAUNCH_Y + 1, w: 1, d: 7 },
  { kind: "screen_glow", tx: 25, ty: LAUNCH_Y + 2, w: 3, d: 1 },
  { kind: "screen_glow", tx: 12, ty: LAUNCH_Y + 2, w: 3, d: 1 },
  { kind: "screen_glow", tx: 9, ty: LAUNCH_Y + 6, w: 5, d: 3 },
  { kind: "screen_glow", tx: 27, ty: LAUNCH_Y + 6, w: 4, d: 3 },
  { kind: "runner", tx: 7, ty: 43, w: 3, d: 1 },
  { kind: "window_light", tx: 1, ty: 42, w: 1, d: 2 },
  { kind: "window_light", tx: 27, ty: 42, w: 2, d: 1 },
  { kind: "window_light", tx: 34, ty: 43, w: 2, d: 1 },
  { kind: "window_light", tx: 9, ty: 52, w: 6, d: 1 },
  // the Pathway Gardens: beds across the room, clear of the Observatory line
  { kind: "garden", tx: 1, ty: 56, w: 5, d: 4 },
  { kind: "garden", tx: 9, ty: 55, w: 5, d: 4 },
  { kind: "garden", tx: 17, ty: 55, w: 6, d: 4 },
  // ---- light on the floor: the glow of every console's screens (the dark decks only) …
  ...(["launch_console", "qc_console", "trim_console", "align_console", "salma", "flow_console", "de_console", "results_screen", "sieve_console", "oracle", "volcano_screen", "pathways"] as const).map(
    (id): Decal => ({ kind: "screen_glow", tx: STATION_SPOTS_XY[id]![0], ty: STATION_SPOTS_XY[id]![1] + 1, w: id === "flow_console" ? 4 : 3, d: 2 }),
  ),
  // … and a warm pool under each brass lamp of the Observatory Deck
  ...WALL_DECOR.filter((w) => w.kind === "lamp_brass").map((w): Decal => ({ kind: "lamp_glow", tx: w.tx - 1, ty: w.ty + 2, w: 3, d: 2 })),
];

export type StationLook = "npc" | "robot" | "sequencer" | "board" | "console" | "screen_wall" | "screen" | "oracle" | "tube_table";

export interface StationSpot {
  /** Tile the station stands on (feet / footprint top-left). */
  tx: number;
  ty: number;
  /** Footprint in tiles (0 = wall-mounted, no collision). */
  w: number;
  d: number;
  /** Where a player stands to use it. */
  use: Tile;
  look: StationLook;
  /** Wall-mounted stations: x/width on the wall face of the row above. */
  wall?: { tx: number; w: number };
  /** The character who stands here, when its sheet is not named after the station (`ch-<sprite>`): Cutter, Nav, Dr. Vega's spots. */
  sprite?: string;
  /**
   * A spot of a character who is in one place at a time (Dr. Vega): only one of the spots that share a `roams` name
   * is shown, the one where the trainee needs the character (WorldScene.syncRoamers).
   */
  roams?: string;
}

export const STATION_SPOTS: Record<string, StationSpot> = {
  vega: { tx: 6, ty: 6, w: 1, d: 1, use: { tx: 6, ty: 7 }, look: "npc", roams: "vega" },
  // the team's sample table: eight tubes wait here (team 1's table; see TEAM_TABLES)
  board: { tx: 10, ty: 12, w: 2, d: 1, use: { tx: 10, ty: 13 }, look: "tube_table" },
  liga: { tx: 21, ty: 9, w: 1, d: 1, use: { tx: 21, ty: 10 }, look: "npc" },
  polly: { tx: 29, ty: 7, w: 1, d: 1, use: { tx: 29, ty: 8 }, look: "robot" },
  lumen: { tx: 33, ty: 3, w: 4, d: 2, use: { tx: 34, ty: 5 }, look: "sequencer" },
  // the sequencer's workstation: the computer wired to the Lumen (a cable runs down the wall to it), where the reads are collected
  seq_computer: { tx: 36, ty: 9, w: 3, d: 1, use: { tx: 37, ty: 10 }, look: "console" },
  // A computer opens its work directly; the character beside it explains (ADR-0013). Dr. Vega is in one place at a time.
  launch_console: { tx: 28, ty: 22, w: 3, d: 1, use: { tx: 29, ty: 23 }, look: "console" },
  npc_vega_launch: { tx: 31, ty: 23, w: 1, d: 1, use: { tx: 31, ty: 24 }, look: "npc", sprite: "vega", roams: "vega" },
  qc_console: { tx: 17, ty: 22, w: 3, d: 1, use: { tx: 18, ty: 23 }, look: "console" },
  phred: { tx: 22, ty: 23, w: 1, d: 1, use: { tx: 22, ty: 24 }, look: "npc" },
  trim_console: { tx: 2, ty: 22, w: 3, d: 1, use: { tx: 3, ty: 23 }, look: "console" },
  npc_cutter: { tx: 6, ty: 23, w: 1, d: 1, use: { tx: 6, ty: 24 }, look: "npc", sprite: "cutter" },
  // right of the door from the Trimming Mill, so that the Conduit passes in front of it on its way east (no doubling back)
  align_console: { tx: 8, ty: 32, w: 3, d: 1, use: { tx: 9, ty: 33 }, look: "console" },
  npc_nav: { tx: 11, ty: 33, w: 1, d: 1, use: { tx: 11, ty: 34 }, look: "npc", sprite: "nav" },
  salma: { tx: 18, ty: 32, w: 3, d: 1, use: { tx: 19, ty: 33 }, look: "console" },
  npc_salma: { tx: 22, ty: 33, w: 1, d: 1, use: { tx: 22, ty: 34 }, look: "npc", sprite: "salma" },
  // the MultiQC Room: after the first launch on the Command Deck, the full run's MultiQC report and PCA (instructor
  // decision, 2026-11-26). There is no practice report any more (ADR-0020).
  deck_screens: { tx: 36, ty: 32, w: 0, d: 0, use: { tx: 36, ty: 33 }, look: "screen_wall", wall: { tx: 34, w: 5 } },
  // Observatory Deck, in nf-core/differentialabundance's order (ADR-0019)
  // Tally stands left of the console: the way in from the MultiQC Room (and the line) comes down right of it
  sieve_console: { tx: 29, ty: 42, w: 3, d: 1, use: { tx: 30, ty: 43 }, look: "console" },
  npc_tally: { tx: 28, ty: 43, w: 1, d: 1, use: { tx: 28, ty: 44 }, look: "npc", sprite: "tally" },
  oracle: { tx: 20, ty: 42, w: 3, d: 1, use: { tx: 21, ty: 43 }, look: "console" },
  // the Oracle on its dais, under the star chart
  npc_oracle: { tx: 16, ty: 43, w: 1, d: 1, use: { tx: 16, ty: 44 }, look: "oracle", sprite: "oracle" },
  // the Volcano's screen stands where the line turns down to the Pathway Gardens (no doubling back)
  volcano_screen: { tx: 7, ty: 42, w: 3, d: 1, use: { tx: 8, ty: 43 }, look: "console" },
  npc_vega_volcano: { tx: 10, ty: 43, w: 1, d: 1, use: { tx: 10, ty: 44 }, look: "npc", sprite: "vega", roams: "vega" },
  pathways: { tx: 2, ty: 52, w: 3, d: 1, use: { tx: 3, ty: 53 }, look: "console" },
  npc_vega_pathways: { tx: 5, ty: 53, w: 1, d: 1, use: { tx: 5, ty: 54 }, look: "npc", sprite: "vega", roams: "vega" },
  // Command Deck: launch nf-core/rnaseq (its report is read in the MultiQC Room), launch nf-core/differentialabundance,
  // read the full results, the ending
  flow_console: { tx: 18, ty: LAUNCH_Y + 3, w: 4, d: 1, use: { tx: 19, ty: LAUNCH_Y + 4 }, look: "console" },
  npc_vega_control: { tx: 23, ty: LAUNCH_Y + 4, w: 1, d: 1, use: { tx: 23, ty: LAUNCH_Y + 5 }, look: "npc", sprite: "vega", roams: "vega" },
  de_console: { tx: 25, ty: LAUNCH_Y + 3, w: 3, d: 1, use: { tx: 26, ty: LAUNCH_Y + 4 }, look: "console" },
  npc_vega_de: { tx: 28, ty: LAUNCH_Y + 3, w: 1, d: 1, use: { tx: 28, ty: LAUNCH_Y + 4 }, look: "npc", sprite: "vega", roams: "vega" },
  results_screen: { tx: 12, ty: LAUNCH_Y + 3, w: 3, d: 1, use: { tx: 13, ty: LAUNCH_Y + 4 }, look: "console" },
  npc_vega_finale: { tx: 20, ty: LAUNCH_Y + 6, w: 1, d: 1, use: { tx: 20, ty: LAUNCH_Y + 7 }, look: "npc", sprite: "vega", roams: "vega" },
};

/**
 * Sample tables: one per team (two tiles wide), each with four untreated and
 * four treated tubes until its team has taken them. Table 0 is the `board`
 * station (the only team in solo play); the others serve teams 2–6 in a class.
 */
export const TEAM_TABLES: Array<{ tx: number; ty: number; use: Tile }> = [
  { tx: 10, ty: 12, use: { tx: 10, ty: 13 } },
  { tx: 13, ty: 12, use: { tx: 13, ty: 13 } },
  { tx: 10, ty: 15, use: { tx: 10, ty: 16 } },
  { tx: 13, ty: 15, use: { tx: 13, ty: 16 } },
  { tx: 7, ty: 12, use: { tx: 7, ty: 13 } },
  { tx: 7, ty: 15, use: { tx: 7, ty: 16 } },
];

/**
 * The rug under the team tables (decal kind `rug_lab`), sized for the tables
 * that stand: one team (solo play) or a class of up to six.
 */
export function teamRug(teams: number): { tx: number; ty: number; w: number; d: number } {
  return teams <= 1 ? { tx: 8, ty: 11, w: 6, d: 3 } : teams <= 4 ? { tx: 9, ty: 11, w: 7, d: 6 } : { tx: 6, ty: 11, w: 10, d: 6 };
}

/**
 * Characters without a station of their own. None since 2026-11-23 (ADR-0013): Cutter, Nav, Salma and the Oracle
 * are stations now (`npc_*`): they explain the work of the computer beside them.
 */
export const EXTRAS: Array<{ id: string; tx: number; ty: number }> = [];

// ----------------------------------------------------------------- Conduit
/**
 * The Conduit (ADR-0007): the pipeline's path through the Flow Deck, drawn on
 * the floor. One node per station, in pipeline order; `cp` is the checkpoint
 * that lights the node and the segment leading to it. Coordinates are tile
 * units (x.5 = the middle of a tile); segments are axis-aligned.
 */
export interface ConduitNode {
  cp: string;
  x: number;
  y: number;
  /** Corner points of the segment that leads from the previous node to this one. */
  via: Array<[number, number]>;
}

export const CONDUIT_NODES: ConduitNode[] = [
  // It enters under the door from the lab and runs through the middle of every door (a two-tile door has its
  // middle on a tile boundary: whole numbers). Each node lies on the way: the line never turns back on itself.
  { cp: "reads", x: 29.5, y: 25, via: [[33, 22], [33, 25]] },
  { cp: "qc", x: 18.5, y: 25, via: [] },
  { cp: "trim", x: 3.5, y: 25, via: [] },
  { cp: "align", x: 9.5, y: 35, via: [[3.5, 27.5], [7, 27.5], [7, 35]] },
  { cp: "quant", x: 19.5, y: 35, via: [] },
  // the run launched from the Command Deck (ADR-0019): the cart carries it along the Conduit, into the MultiQC Room
  { cp: "auto", x: 28.5, y: 35, via: [] },
];

/**
 * The Observatory line (ADR-0019): nf-core/differentialabundance's steps, run by hand on the count table,
 * one room each in the pipeline's order. It comes down under the door from the MultiQC Room and, like the Conduit,
 * runs through the middle of every door and never turns back on itself. No cart runs on it.
 */
export const OBSERVATORY_NODES: ConduitNode[] = [
  { cp: "filter", x: 30.5, y: 45, via: [[33, 42], [33, 45]] },
  { cp: "design", x: 21.5, y: 45, via: [] },
  { cp: "volcano", x: 8.5, y: 45, via: [] },
  { cp: "enrich", x: 3.5, y: 55, via: [[7, 45], [7, 55]] },
];

/** Points of segment `i` of a floor line (from node i-1, or the entry point, to node i), in tile units. */
export function conduitSegment(i: number, nodes: readonly ConduitNode[] = CONDUIT_NODES): Array<[number, number]> {
  const n = nodes[i]!;
  const prev = nodes[i - 1];
  const start: Array<[number, number]> = prev ? [[prev.x, prev.y]] : [];
  return [...start, ...n.via, [n.x, n.y]];
}

function inRect(r: Rect, tx: number, ty: number): boolean {
  return tx >= r.x0 && tx <= r.x1 && ty >= r.y0 && ty <= r.y1;
}

/**
 * The collision grid. `tables` = how many team sample tables stand in the
 * Briefing Corner (one per team; the scene shows only those).
 */
export function buildGrid(tables = TEAM_TABLES.length): CellType[][] {
  const g: CellType[][] = Array.from({ length: MAP_H }, () => new Array<CellType>(MAP_W).fill(Cell.VOID));
  const set = (x: number, y: number, c: CellType) => {
    if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) g[y]![x] = c;
  };
  for (const r of ROOMS) {
    const { x0, y0, x1, y1 } = r.rect;
    for (let y = y0 - 3; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (g[y]?.[x] !== Cell.FLOOR) set(x, y, Cell.WALL);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, Cell.FLOOR);
  }
  for (const p of PROPS) {
    const k = PROP_KINDS[p.kind];
    if (!k.block) continue;
    for (let y = p.ty; y < p.ty + k.d; y++) for (let x = p.tx; x < p.tx + k.w; x++) set(x, y, p.kind === "river" ? Cell.WATER : Cell.PROP);
  }
  // a character who is in one place at a time blocks only the spot where it stands (the scene sets that tile)
  for (const s of Object.values(STATION_SPOTS)) if (!s.roams) for (let y = s.ty; y < s.ty + s.d; y++) for (let x = s.tx; x < s.tx + s.w; x++) set(x, y, Cell.PROP);
  for (const e of EXTRAS) set(e.tx, e.ty, Cell.PROP);
  for (const tb of TEAM_TABLES.slice(0, tables)) for (let x = tb.tx; x < tb.tx + 2; x++) set(x, tb.ty, Cell.PROP);
  for (const d of DOORS) for (const c of doorCells(d)) set(c.tx, c.ty, Cell.DOOR);
  return g;
}

export function zone(id: string): ZoneDef {
  const z = ZONES.find((zz) => zz.id === id);
  if (!z) throw new Error(`unknown room ${id}`);
  return z;
}

/**
 * Tiles that belong to another area than their column's: the team tables' block reaches two columns into the
 * Docking Bay's strip, and every sample table stands in the Briefing Corner (world bible §3).
 */
const ZONE_PATCHES: Array<{ id: string; rect: Rect }> = [{ id: "briefing", rect: { x0: 6, y0: 11, x1: 8, y1: 18 } }];

/** Named area (content room id) at a tile, or null in walls/doorways. */
export function roomAt(tx: number, ty: number): string | null {
  for (const z of ZONE_PATCHES) if (inRect(z.rect, tx, ty)) return z.id;
  for (const z of ZONES) if (inRect(z.rect, tx, ty)) return z.id;
  return null;
}

/** Arrival tile of an area (teleports, summons, loading a save). */
export function roomCenter(id: string): Tile {
  return zone(id).spawn;
}

export function stationSpot(id: string): StationSpot {
  const s = STATION_SPOTS[id];
  if (!s) throw new Error(`no position for station ${id}`);
  return s;
}

/** Where to stand to use a station. */
export function stationTile(id: string): Tile {
  return stationSpot(id).use;
}

export const walkable = (c: CellType | undefined): boolean => c === Cell.FLOOR;

/** Nearest walkable tile (BFS in rings), for goals that land on furniture. */
export function nearestFloor(grid: CellType[][], t: Tile): Tile {
  if (walkable(grid[t.ty]?.[t.tx])) return t;
  for (let r = 1; r < 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const c = { tx: t.tx + dx, ty: t.ty + dy };
        if (walkable(grid[c.ty]?.[c.tx])) return c;
      }
  return t;
}

/** Breadth-first path on the tile grid (4-neighbour). */
export function findPath(
  grid: CellType[][],
  from: Tile,
  to: Tile,
  passable: (cell: CellType, tx: number, ty: number) => boolean,
): Tile[] | null {
  const key = (x: number, y: number) => y * MAP_W + x;
  const prev = new Map<number, number>();
  const q: Array<[number, number]> = [[from.tx, from.ty]];
  prev.set(key(from.tx, from.ty), -1);
  let head = 0;
  while (head < q.length) {
    const [x, y] = q[head++]!;
    if (x === to.tx && y === to.ty) {
      const path: Tile[] = [];
      let k = key(x, y);
      while (k !== -1) {
        path.unshift({ tx: k % MAP_W, ty: Math.floor(k / MAP_W) });
        k = prev.get(k)!;
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H || prev.has(key(nx, ny))) continue;
      if (!passable(grid[ny]![nx]!, nx, ny)) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  return null;
}
