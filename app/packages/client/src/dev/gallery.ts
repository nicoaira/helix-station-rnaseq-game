/**
 * Dev-only art gallery (not part of the game build): http://127.0.0.1:5173/gallery.html
 * Every texture is shown at art resolution, scaled by `?zoom=` (default 3) with
 * nearest-neighbour sampling. `?sections=walk,npcs,props,…` and `?only=<label>` narrow it.
 * Modules are imported as namespaces so one unfinished painter does not blank the page.
 */
import * as chars from "../game/gfx/characters";
import * as conduit from "../game/gfx/conduit";
import * as env from "../game/gfx/environment";
import * as props from "../game/gfx/props";
import * as portraits from "../game/gfx/portraits";
import { Pix } from "../game/gfx/pixel";
import { PROP_KINDS, type PropKind } from "../game/map";

const root = document.getElementById("root")!;
const params = new URLSearchParams(location.search);
const zoom = Number(params.get("zoom") ?? 3);
const sections = params.get("sections")?.split(",");
const only = params.get("only")?.split(",");

function section(key: string, title: string, dark = false): HTMLDivElement | null {
  if (sections && !sections.includes(key)) return null;
  const h = document.createElement("h2");
  h.textContent = `${title}  [${key}]`;
  const row = document.createElement("div");
  row.className = "row" + (dark ? " dark" : "");
  root.append(h, row);
  return row;
}

function show(row: HTMLElement | null, label: string, make: () => Pix, scale = zoom): void {
  if (!row || (only && !only.includes(label))) return;
  const d = document.createElement("div");
  d.className = "item";
  const l = document.createElement("span");
  l.textContent = label;
  try {
    const pix = make();
    const canvas = pix.toCanvas();
    canvas.style.width = `${pix.w * scale}px`;
    canvas.style.height = `${pix.h * scale}px`;
    d.append(canvas, l);
  } catch (e) {
    l.textContent = `${label}: ${(e as Error).message}`;
    l.style.color = "#b3261e";
    d.append(l);
  }
  row.append(d);
}

/** Paint `fn`'s result over a backdrop (floor colour) with the footprint outlined. */
function onFloor(pix: Pix, bg = "#d8cfbd", foot?: { x: number; y: number; w: number; h: number }): Pix {
  const out = new Pix(pix.w, pix.h);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
  out.rect(0, 0, pix.w, pix.h, ((255 << 24) | (b! << 16) | (g! << 8) | r!) >>> 0);
  if (foot) out.frame(foot.x, foot.y, foot.w, foot.h, 0xff5050ff);
  out.blit(pix, 0, 0);
  return out;
}

// ---- characters
const walk = section("walk", "Walk sheets (rows: down, left, right, up, then the same carrying; cols: idle, blink, 4 walk frames)");
show(walk, "player", () => chars.paintSheet({ kind: "human", look: chars.PLAYER_LOOK, walker: true }).pix);
chars.TRAINEE_LOOKS.forEach((look, i) => show(walk, `trainee ${i}`, () => chars.paintSheet({ kind: "human", look, walker: true }).pix));
const npcs = section("npcs", "NPCs (idle + blink per direction)");
for (const id of Object.keys(chars.NPC_LOOKS)) show(npcs, id, () => chars.paintSheet({ kind: "human", look: chars.NPC_LOOKS[id]!, walker: false }).pix);
const specials = section("specials", "Specials", true);
for (const id of ["polly", "oracle", "wardens", "haste"]) show(specials, id, () => chars.paintSheet(chars.specFor(id)!).pix);

// ---- portraits (frames: closed, half, open, blink)
const ports = section("portraits", "Portraits (closed, half, open, blink)");
if (ports && (!only || only.some((o) => o.startsWith("portrait")))) {
  for (const id of ["vega", "liga", "polly", "lumen", "archivist", "phred", "cutter", "nav", "salma", "oracle", "wardens", "haste", "player", "trainee2"]) {
    const d = document.createElement("div");
    d.className = "item";
    try {
      const f = portraits.portraitFrames(id);
      for (const src of [f.closed, f.half, f.open, f.blink]) {
        const img = document.createElement("img");
        img.src = src;
        img.style.width = `${portraits.PORTRAIT_W * Math.max(2, zoom - 1)}px`;
        d.append(img);
      }
    } catch (e) {
      d.append(String((e as Error).message));
    }
    const l = document.createElement("span");
    l.textContent = id;
    d.append(l);
    ports.append(d);
  }
}

// ---- props (footprint outlined in red)
const pr = section("props", "Props (footprint outlined)");
for (const kind of Object.keys(PROP_KINDS) as PropKind[]) {
  show(pr, kind, () => {
    const dr = props.PROP_DRAWERS[kind];
    const { W, D } = props.propSize(kind);
    const pad = dr.pad ?? 0;
    return onFloor(dr.draw(W, D), "#d8cfbd", { x: pad, y: dr.rise, w: W, h: D });
  });
}
show(pr, "sequencer", () => onFloor(props.sequencer(64, 32, 0)));
show(pr, "console", () => onFloor(props.consoleDesk(48, 16)));

// ---- the Conduit
const cd = section("conduit", "Conduit: drives, cart, tube racks, tube tables, K-mer");
for (const k of conduit.DRIVE_KINDS) show(cd, `drive ${k}`, () => onFloor(conduit.drive(k)), zoom + 2);
show(cd, "cart", () => onFloor(conduit.cart(0)), zoom + 1);
show(cd, "rack 0b0101", () => onFloor(conduit.tubeRack(0b0101)), zoom + 2);
show(cd, "table full", () => onFloor(conduit.tubeTable("#6ec6ff", 8)), zoom + 1);
show(cd, "table empty", () => onFloor(conduit.tubeTable(null, 0)), zoom + 1);
show(cd, "kmer", () => onFloor(conduit.kmer("#b28dff", 0)), zoom + 2);

// ---- environment
const fl = section("floors", "Floors (one repeat)");
for (const f of ["lab", "flow", "obs", "stars", "council"] as const) show(fl, `floor ${f}`, () => env.floor(f), 2);
const wl = section("walls", "Wall faces (3 tiles), doors");
for (const th of ["lab", "flow", "obs"] as const)
  show(wl, `wall ${th}`, () => {
    const p = new Pix(48, 32);
    for (let i = 0; i < 3; i++) p.blit(env.wallFace(th), i * 16, 0);
    return p;
  });
for (const th of ["lab", "flow", "obs"] as const) {
  show(wl, `side ${th} closed`, () => env.sideDoor(2, false, th));
  show(wl, `side ${th} open`, () => env.sideDoor(2, true, th));
  show(wl, `bottom ${th} closed`, () => env.bottomDoor(2, false, th));
  show(wl, `bottom ${th} open`, () => env.bottomDoor(2, true, th));
}
const dc = section("decor", "Wall decor (on a lab wall) and wall stations");
const decor: Array<[Parameters<typeof env.wallDecor>[0], number]> = [
  ["airlock", 3], ["window", 2], ["window", 1], ["window_earth", 6], ["poster_dogma", 1], ["poster_pcr", 1], ["poster_safety", 1], ["clock", 1], ["eyewash", 1],
  ["pipes", 5], ["vault", 2], ["dome_window", 3], ["star_chart", 3], ["fish_ladder", 4], ["gate_arch", 4], ["board", 4],
];
for (const [k, w] of decor)
  show(dc, `${k} ${w}`, () => {
    const p = new Pix(w * 16, 32);
    for (let i = 0; i < w; i++) p.blit(env.wallFace(k === "pipes" || k === "vault" ? "flow" : k === "gate_arch" || k === "star_chart" ? "obs" : "lab"), i * 16, 0);
    p.blit(env.wallDecor(k, w * 16), 0, 0);
    return p;
  });
show(dc, "station board", () => env.board(64));
show(dc, "multiqc wall", () => env.screenWall(128, 0));
show(dc, "volcano screen", () => env.volcanoScreen(64));
const dl = section("decals", "Decals");
for (const [k, w, d] of [["pad", 3, 3], ["hazard_box", 2, 3], ["rug_round", 5, 4], ["dais", 3, 3], ["holo_pad", 3, 2]] as const)
  show(dl, k, () => onFloor(env.decal(k, w * 16, d * 16), "#e6dfd0"));
const mk = section("markers", "Markers, starfield", true);
show(mk, "marker", () => env.marker(), zoom + 2);
show(mk, "arrow", () => env.arrow(), zoom + 2);
show(mk, "ring", () => env.ring(), zoom + 2);
show(mk, "starfield", () => env.starfield(128), 2);

(window as unknown as { __GALLERY_READY__: boolean }).__GALLERY_READY__ = true;
