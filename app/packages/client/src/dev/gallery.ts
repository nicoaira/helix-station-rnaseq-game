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
const walk = section("walk", "Walk sheets (rows: down, left, right, up, then the same carrying; cols: idle, blink, breathe, 4 walk frames)");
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

// ---- animated props: every frame side by side
const an = section("anim", "Animated props (frames left to right)");
for (const [kind, a] of Object.entries(props.PROP_ANIM) as Array<[PropKind, { frames: number }]>)
  show(an, `${kind} ×${a.frames}`, () => {
    const frames = Array.from({ length: a.frames }, (_, f) => props.drawPropFrame(kind, f));
    const out = new Pix(frames[0]!.w * frames.length + (frames.length - 1) * 2, frames[0]!.h);
    frames.forEach((f, i) => out.blit(f, i * (f.w + 2), 0));
    return onFloor(out);
  });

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
/** A wall face of `w` art pixels (the repeat tiled from x = 0). */
function wallStrip(th: "lab" | "flow" | "obs", w: number): Pix {
  const p = new Pix(w, 32);
  const f = env.wallFace(th);
  for (let x = 0; x < w; x += f.w) p.blit(f, x, 0);
  return p.crop(0, 0, w, 32);
}
const wl = section("walls", "Wall faces (two repeats), wall caps (whole map), doors");
for (const th of ["lab", "flow", "obs"] as const) show(wl, `wall ${th}`, () => wallStrip(th, 2 * env.WALL_REPEAT));
for (const th of ["lab", "flow", "obs"] as const) {
  show(wl, `side ${th} closed`, () => env.sideDoor(2, false, th));
  show(wl, `side ${th} open`, () => env.sideDoor(2, true, th));
  show(wl, `bottom ${th} closed`, () => env.bottomDoor(2, false, th));
  show(wl, `bottom ${th} open`, () => env.bottomDoor(2, true, th));
}
show(wl, "wall caps (whole map, zoom 1)", () => env.wallCaps(), 1);
const dc = section("decor", "Wall decor (on a lab wall) and wall stations");
const decor: Array<[Parameters<typeof env.wallDecor>[0], number, "lab" | "flow" | "obs"]> = [
  ["airlock", 3, "lab"], ["window", 2, "lab"], ["window", 1, "obs"], ["window_earth", 6, "obs"], ["poster_dogma", 1, "lab"], ["poster_pcr", 1, "lab"], ["poster_safety", 1, "lab"], ["clock", 1, "lab"], ["eyewash", 1, "lab"],
  ["pipes", 5, "flow"], ["dome_window", 3, "flow"], ["star_chart", 3, "flow"], ["fish_ladder", 4, "flow"], ["gate_arch", 4, "obs"], ["board", 4, "lab"],
  ["sconce", 1, "lab"], ["intercom", 1, "lab"], ["outlet", 1, "lab"], ["extinguisher", 1, "flow"], ["vent", 1, "flow"], ["frame_pic", 2, "flow"], ["beacon", 1, "flow"],
  ["lamp_brass", 1, "obs"], ["frame_pic", 1, "obs"], ["frame_pic", 2, "obs"],
];
for (const [k, w, th] of decor)
  show(dc, `${k} ${w}`, () => {
    const p = wallStrip(th, w * 16);
    p.blit(env.wallDecor(k, w * 16), 0, 0);
    return p;
  });
show(dc, "station board", () => env.board(64));
show(dc, "multiqc wall", () => env.screenWall(128, 0));
show(dc, "volcano screen", () => env.volcanoScreen(64));
const dl = section("decals", "Decals");
const decalList: Array<[Parameters<typeof env.decal>[0], number, number, "lab" | "flow" | "obs" | "council" | "control"]> = [
  ["pad", 3, 3, "lab"], ["hazard_box", 2, 3, "lab"], ["rug_round", 5, 4, "lab"], ["dais", 3, 3, "obs"], ["holo_pad", 3, 2, "council"],
  ["mat", 3, 1, "lab"], ["mat_flow", 3, 1, "flow"], ["runner", 3, 1, "obs"], ["runner", 2, 5, "obs"], ["rug_rect", 9, 5, "council"], ["vent_floor", 2, 1, "lab"],
  ["drain", 1, 1, "lab"], ["cable_run", 1, 4, "lab"], ["zone_tape", 6, 4, "lab"], ["window_light", 2, 2, "lab"], ["window_light", 2, 2, "obs"], ["puddle", 2, 1, "flow"],
  ["emblem", 4, 4, "lab"], ["garden", 5, 6, "council"], ["screen_glow", 8, 2, "control"], ["rug_lab", 10, 6, "lab"], ["screen_glow", 3, 2, "flow"], ["lamp_glow", 3, 2, "obs"],
];
for (const [k, w, d, fk] of decalList)
  show(dl, `${k} ${w}x${d}`, () => {
    // drawn over its own floor so translucent decals read as they do in the game
    const f = env.floor(fk);
    const p = new Pix(w * 16, d * 16);
    for (let y = 0; y < p.h; y += f.h) for (let x = 0; x < p.w; x += f.w) p.blit(f, x, y);
    p.blit(env.decal(k, w * 16, d * 16), 0, 0);
    return p;
  });
const mk = section("markers", "Markers, starfield", true);
show(mk, "marker", () => env.marker(), zoom + 2);
show(mk, "arrow", () => env.arrow(), zoom + 2);
show(mk, "ring", () => env.ring(), zoom + 2);
show(mk, "starfield", () => env.starfield(128), 2);

(window as unknown as { __GALLERY_READY__: boolean }).__GALLERY_READY__ = true;
