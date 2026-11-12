/** Dev-only art gallery (not part of the game build): http://127.0.0.1:5173/gallery.html */
import { DIRS, NPC_LOOKS, paintSheet, PLAYER_LOOK, portrait, specFor, TRAINEE_LOOKS } from "../game/gfx/characters";
import { makeCanvas, setRes } from "../game/gfx/paint";
import { PROP_DRAWERS, propSize, drawSequencer, drawConsole } from "../game/gfx/props";
import { drawBoard, drawBottomDoor, drawDecal, drawFloor, drawScreenWall, drawSideDoor, drawVolcanoScreen, drawWallDecor, drawWallFace, FLOOR_PATTERN } from "../game/gfx/environment";
import type { PropKind } from "../game/map";

setRes(3);
const root = document.getElementById("root")!;
const params = new URLSearchParams(location.search);
const zoom = Number(params.get("zoom") ?? 1);

const sections = params.get("sections")?.split(",");
function section(title: string, dark = false): HTMLDivElement {
  const key = title.split(" ")[0]!.toLowerCase();
  if (sections && !sections.includes(key)) return document.createElement("div");
  const h = document.createElement("h2");
  h.textContent = title;
  const row = document.createElement("div");
  row.className = "row" + (dark ? " dark" : "");
  root.append(h, row);
  return row;
}

const only = params.get("only")?.split(",");
function show(row: HTMLElement, canvas: HTMLCanvasElement, label: string, scale = zoom): void {
  if (only && !only.includes(label)) return;
  const d = document.createElement("div");
  d.className = "item";
  canvas.style.width = `${(canvas.width / 3) * scale}px`;
  canvas.style.height = `${(canvas.height / 3) * scale}px`;
  const l = document.createElement("span");
  l.textContent = label;
  d.append(canvas, l);
  row.append(d);
}

const sheets = section("Walk sheets (rows: " + DIRS.join(", ") + "; cols: idle, blink, 8 walk frames)");
show(sheets, paintSheet({ kind: "human", look: PLAYER_LOOK, walker: true }).canvas, "player", zoom > 1 ? zoom : 2);
for (const [i, look] of TRAINEE_LOOKS.entries()) show(sheets, paintSheet({ kind: "human", look, walker: true }).canvas, `trainee ${i}`, 2);

const npcs = section("NPCs (idle + blink per direction)");
for (const id of Object.keys(NPC_LOOKS)) show(npcs, paintSheet({ kind: "human", look: NPC_LOOKS[id]!, walker: false }).canvas, id, 2);
const specials = section("Specials", true);
for (const id of ["polly", "oracle", "wardens", "haste"]) show(specials, paintSheet(specFor(id)!).canvas, id, 2);

const ports = section("Portraits");
const colors: Record<string, string> = { vega: "#f2c14e", liga: "#7bd389", polly: "#ff8c69", lumen: "#9b8cff", archivist: "#c9b8a6", phred: "#6ec6ff", cutter: "#e07a5f", nav: "#8ecae6", salma: "#ff9fb2", oracle: "#b28dff", wardens: "#ffd166", haste: "#5ad1c8" };
for (const [id, c] of Object.entries(colors)) {
  const img = document.createElement("img");
  img.src = portrait(id, c);
  img.width = 96;
  img.height = 96;
  const d = document.createElement("div");
  d.className = "item";
  const l = document.createElement("span");
  l.textContent = id;
  d.append(img, l);
  ports.append(d);
}

function paint(w: number, h: number, fn: (g: CanvasRenderingContext2D) => void, bg = "#dde5ee"): HTMLCanvasElement {
  const [c, g] = makeCanvas(w, h);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  fn(g);
  return c;
}
const props = section("Props (footprint outlined)");
for (const kind of Object.keys(PROP_DRAWERS) as PropKind[]) {
  const d = PROP_DRAWERS[kind];
  const { W, D } = propSize(kind);
  const pad = d.pad ?? 0;
  show(props, paint(W + pad * 2, D + d.rise + 2, (g) => {
    g.translate(pad, d.rise);
    g.strokeStyle = "rgba(255,0,0,0.35)";
    g.strokeRect(0, 0, W, D);
    d.draw(g, W, D);
  }), kind, 1.6);
}
show(props, paint(128 + 4, 64 + 90, (g) => { g.translate(2, 90); drawSequencer(g, 128, 64, 0); }), "sequencer", 1.6);
show(props, paint(96 + 4, 32 + 80, (g) => { g.translate(2, 80); drawConsole(g, 96, 32); }), "console", 1.6);
const env = section("Walls, doors, decor");
for (const th of ["lab", "flow", "obs"] as const) show(env, paint(96, 64, (g) => { for (let i = 0; i < 3; i++) { g.save(); g.translate(i * 32, 0); drawWallFace(g, th); g.restore(); } }), `wall ${th}`, 1.6);
for (const f of Object.keys(FLOOR_PATTERN) as Array<keyof typeof FLOOR_PATTERN>) show(env, paint(FLOOR_PATTERN[f], FLOOR_PATTERN[f], (g) => drawFloor(g, f)), `floor ${f}`, 1.2);
show(env, paint(32, 64, (g) => drawSideDoor(g, 2, false, "flow")), "side closed", 1.6);
show(env, paint(32, 64, (g) => drawSideDoor(g, 2, true, "flow")), "side open", 1.6);
show(env, paint(64, 96, (g) => drawBottomDoor(g, 2, false, "lab")), "bottom closed", 1.6);
show(env, paint(64, 96, (g) => drawBottomDoor(g, 2, true, "flow")), "bottom open", 1.6);
const decor = section("Wall decor + wall stations");
for (const [k, w] of [["airlock", 3], ["window", 2], ["window_earth", 6], ["poster_dogma", 1], ["poster_pcr", 1], ["poster_safety", 1], ["clock", 1], ["eyewash", 1], ["pipes", 5], ["vault", 2], ["dome_window", 3], ["star_chart", 3], ["fish_ladder", 4], ["gate_arch", 4]] as const)
  show(decor, paint(w * 32, 64, (g) => { for (let i = 0; i < w; i++) { g.save(); g.translate(i * 32, 0); drawWallFace(g, "lab"); g.restore(); } drawWallDecor(g, k, w * 32); }), k, 1.6);
show(decor, paint(128, 64, (g) => drawBoard(g, 128)), "board", 1.6);
show(decor, paint(256, 64, (g) => drawScreenWall(g, 256, 0)), "multiqc wall", 1.6);
show(decor, paint(128, 64, (g) => drawVolcanoScreen(g, 128)), "volcano screen", 1.6);
const decals = section("Decals");
for (const [k, w, d] of [["pad", 3, 3], ["hazard_box", 2, 3], ["rug_round", 5, 4], ["dais", 3, 3], ["holo_pad", 3, 2]] as const) show(decals, paint(w * 32, d * 32, (g) => drawDecal(g, k, w * 32, d * 32)), k, 1.4);
(window as unknown as { __GALLERY_READY__: boolean }).__GALLERY_READY__ = true;
