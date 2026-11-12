/**
 * Procedural furniture and lab equipment in 3/4 top-down view.
 *
 * Every drawer paints with the origin at the top-left corner of the prop's
 * floor footprint (W × D world units). Things rise above the floor, so they
 * are painted at negative y. `rise` says how far above the footprint the
 * sprite must extend; `pad` adds room on the sides.
 */
import { PROP_KINDS, type PropKind, TILE } from "../map";
import { digits, ell, fs, G, gloss, INK, line, rr, shade, shadow, vgrad } from "./paint";

export interface Drawer {
  rise: number;
  pad?: number;
  draw: (g: G, W: number, D: number) => void;
}

// ---------------------------------------------------------------- primitives

/** Box standing on the floor: front face (h tall) ending at yBottom, top face (topD deep) above it. */
export function box(g: G, x: number, yBottom: number, w: number, h: number, topD: number, top: string, front: string, r = 3): void {
  rr(g, x, yBottom - h - topD, w, topD + h, r);
  fs(g, front);
  rr(g, x, yBottom - h - topD, w, topD + 1.2, [r, r, 1, 1]);
  fs(g, vgrad(g, yBottom - h - topD, yBottom - h, [[0, shade(top, 0.08)], [1, top]]));
  line(g, [[x + 2, yBottom - h - topD + 1.4], [x + w - 2, yBottom - h - topD + 1.4]], "rgba(255,255,255,0.55)", 0.8);
}

function floorShadow(g: G, W: number, D: number, a = 0.2): void {
  g.save();
  g.fillStyle = `rgba(14,20,36,${a})`;
  rr(g, 1, D - 6, W - 2, 8, 4);
  g.filter = "blur(2px)";
  g.fill();
  g.restore();
}

const BENCH_TOP = "#e7edf3";
const BENCH_FRONT = "#b6c4d4";
const STEEL = "#c3ccd7";

/** Lab bench: worktop + cabinets. Items are painted on the worktop afterwards. */
function bench(g: G, W: number, D: number, h = 26, topD?: number): { top: number; bottom: number } {
  const tD = topD ?? D - 6;
  floorShadow(g, W, D);
  const yB = D;
  box(g, 0, yB, W, h, tD, BENCH_TOP, BENCH_FRONT, 3);
  // worktop rim
  rr(g, 0, yB - h - 2.4, W, 3.2, 1.4);
  fs(g, "#d3dde8");
  // cabinet doors
  const n = Math.max(1, Math.round(W / 32));
  const dw = (W - 4) / n;
  for (let i = 0; i < n; i++) {
    rr(g, 2 + i * dw + 1, yB - h + 2.6, dw - 2, h - 8, 1.6);
    fs(g, "#c6d2df", shade(BENCH_FRONT, -0.25), 0.7);
    rr(g, 2 + i * dw + dw / 2 - 3, yB - h + 6, 6, 1.6, 0.8);
    fs(g, "#73839b", null);
  }
  rr(g, 1, yB - 4, W - 2, 4, [0, 0, 2, 2]);
  fs(g, "#5a6780", null);
  return { top: yB - h - tD, bottom: yB - h };
}

// ---------------------------------------------------------------- bench items (base point = where it touches the worktop)

function tubeRack(g: G, x: number, y: number, caps: string[]): void {
  const w = caps.length * 3.4 + 3;
  for (let i = 0; i < caps.length; i++) {
    const tx = x + 2 + i * 3.4;
    rr(g, tx, y - 9.5, 2.4, 8.2, [0.4, 0.4, 1.2, 1.2]);
    fs(g, "rgba(240,246,252,0.95)", INK, 0.55);
    rr(g, tx - 0.2, y - 10.6, 2.8, 1.8, 0.5);
    fs(g, caps[i]!, INK, 0.5);
  }
  rr(g, x, y - 4.2, w, 4.8, 1.2);
  fs(g, "#8fa0b8", INK, 0.7);
  for (let i = 0; i < caps.length; i++) {
    ell(g, x + 3.2 + i * 3.4, y - 2.4, 0.7, 0.7);
    g.fillStyle = "#6c7d96";
    g.fill();
  }
}

function pipetteStand(g: G, x: number, y: number): void {
  ell(g, x, y - 1, 6, 2.2);
  fs(g, "#4a5570");
  line(g, [[x, y - 1.6], [x, y - 22]], INK, 2.2);
  line(g, [[x, y - 1.6], [x, y - 22]], "#8d9bb2", 1.2);
  const cols = ["#7bd389", "#f2c14e", "#6ec6ff"];
  cols.forEach((c, i) => {
    const px = x - 4.6 + i * 4.6;
    g.save();
    g.translate(px, y - 13);
    g.rotate((i - 1) * 0.12);
    rr(g, -1.3, -8, 2.6, 13, 1.2);
    fs(g, "#eef2f7", INK, 0.6);
    rr(g, -1.2, -10.4, 2.4, 2.8, 0.8);
    fs(g, c, INK, 0.5);
    line(g, [[0, 5], [0, 9.6]], "#c9d6e2", 0.9);
    g.restore();
  });
}

function iceBucket(g: G, x: number, y: number): void {
  ell(g, x, y - 1.4, 9, 3);
  fs(g, "#1e6fb0");
  rr(g, x - 9, y - 9, 18, 8, [2, 2, 6, 6]);
  fs(g, vgrad(g, y - 9, y, [[0, "#3c95d6"], [1, "#1e6fb0"]]));
  ell(g, x, y - 9, 9, 3);
  fs(g, "#f4fbff");
  for (const [dx, c] of [[-4, "#ff8c69"], [-0.5, "#6ec6ff"], [3.4, "#ffd166"]] as const) {
    rr(g, x + dx, y - 14, 2.2, 6, 0.8);
    fs(g, "#eef4fa", INK, 0.5);
    rr(g, x + dx - 0.2, y - 15, 2.6, 1.6, 0.5);
    fs(g, c, INK, 0.45);
  }
}

function vortex(g: G, x: number, y: number): void {
  rr(g, x - 5, y - 7, 10, 7, 2.4);
  fs(g, vgrad(g, y - 7, y, [[0, "#f3f6fa"], [1, "#cfd8e3"]]));
  ell(g, x, y - 8, 3.4, 1.5);
  fs(g, "#2d3446");
  ell(g, x - 2, y - 3, 1, 1);
  fs(g, "#5ad1c8", null);
}

function miniFuge(g: G, x: number, y: number): void {
  ell(g, x, y - 3, 6, 3.2);
  fs(g, "#dfe6ee");
  rr(g, x - 6, y - 5, 12, 4, 2);
  fs(g, "#cdd6e1");
  ell(g, x, y - 6, 5, 2.6);
  fs(g, "rgba(170,210,240,0.75)");
  gloss(g, x - 3, y - 7.2, 3, 0.8, 0.7);
}

function magRack(g: G, x: number, y: number): void {
  rr(g, x - 7, y - 6, 14, 6, 1.2);
  fs(g, "#2e4a7a");
  for (let i = 0; i < 4; i++) {
    const tx = x - 5.6 + i * 3.4;
    rr(g, tx, y - 13, 2.2, 8, [0.4, 0.4, 1.2, 1.2]);
    fs(g, "rgba(235,242,250,0.95)", INK, 0.5);
    ell(g, tx + 1.8, y - 6.6, 0.6, 0.9);
    g.fillStyle = "#7a4a2a";
    g.fill();
  }
}

function tipBox(g: G, x: number, y: number, lid: string): void {
  rr(g, x - 7, y - 6, 14, 6, 1);
  fs(g, lid);
  rr(g, x - 7, y - 9, 14, 3.2, 1);
  fs(g, shade(lid, 0.25));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
    ell(g, x - 5.4 + i * 2.2, y - 8.2 + j * 1.4, 0.55, 0.45);
    g.fillStyle = "#ffe08a";
    g.fill();
  }
}

function gloveBox(g: G, x: number, y: number): void {
  rr(g, x - 7, y - 6.5, 14, 6.5, 1);
  fs(g, "#8e7cc3");
  ell(g, x, y - 6.5, 3.4, 1.2);
  fs(g, "#e6e0f7", null);
  g.beginPath();
  g.moveTo(x - 1.6, y - 7);
  g.quadraticCurveTo(x - 2.4, y - 12, x + 0.4, y - 12.4);
  g.quadraticCurveTo(x + 2.8, y - 11.6, x + 1.6, y - 7);
  fs(g, "#b8a8ec", INK, 0.55);
}

function flask(g: G, x: number, y: number, liquid: string): void {
  g.beginPath();
  g.moveTo(x - 1.6, y - 14);
  g.lineTo(x - 1.6, y - 9);
  g.lineTo(x - 6, y - 1);
  g.quadraticCurveTo(x - 6.2, y, x - 5, y);
  g.lineTo(x + 5, y);
  g.quadraticCurveTo(x + 6.2, y, x + 6, y - 1);
  g.lineTo(x + 1.6, y - 9);
  g.lineTo(x + 1.6, y - 14);
  g.closePath();
  fs(g, "rgba(225,240,250,0.55)", INK, 0.7);
  g.beginPath();
  g.moveTo(x - 4.0, y - 4.6);
  g.lineTo(x + 4.0, y - 4.6);
  g.lineTo(x + 5.4, y - 1.0);
  g.lineTo(x - 5.4, y - 1.0);
  g.closePath();
  g.fillStyle = liquid;
  g.fill();
  line(g, [[x - 3.4, y - 3], [x - 1.4, y - 8]], "rgba(255,255,255,0.7)", 0.7);
}

function beaker(g: G, x: number, y: number, liquid: string): void {
  rr(g, x - 4, y - 10, 8, 10, [0.5, 0.5, 1.8, 1.8]);
  fs(g, "rgba(225,240,250,0.55)", INK, 0.7);
  rr(g, x - 3.4, y - 5, 6.8, 4.6, [0, 0, 1.4, 1.4]);
  g.fillStyle = liquid;
  g.fill();
  for (let i = 0; i < 3; i++) line(g, [[x + 1.4, y - 8 + i * 2], [x + 3, y - 8 + i * 2]], "#8aa0b8", 0.4);
}

function bottle(g: G, x: number, y: number, cap: string, amber = false): void {
  rr(g, x - 3.4, y - 11, 6.8, 11, 2);
  fs(g, amber ? "rgba(170,100,40,0.85)" : "rgba(225,240,250,0.7)", INK, 0.7);
  rr(g, x - 1.8, y - 14.4, 3.6, 3.6, 0.8);
  fs(g, cap, INK, 0.6);
  rr(g, x - 3.0, y - 7.6, 6, 3.4, 0.4);
  g.fillStyle = "#ffffff";
  g.fill();
  line(g, [[x - 2, y - 6.2], [x + 1.6, y - 6.2]], "#9aa6b6", 0.5);
}

function microscope(g: G, x: number, y: number): void {
  ell(g, x, y - 1.5, 8, 2.4);
  fs(g, "#3b4660");
  rr(g, x - 7, y - 4, 14, 3, 1.2);
  fs(g, "#eef2f7");
  g.beginPath();
  g.moveTo(x + 3, y - 3);
  g.quadraticCurveTo(x + 8, y - 12, x + 3, y - 20);
  g.lineTo(x - 0.5, y - 18);
  g.quadraticCurveTo(x + 3.6, y - 12, x - 0.6, y - 3);
  g.closePath();
  fs(g, "#eef2f7");
  rr(g, x - 6, y - 10.5, 9, 2, 0.8);
  fs(g, "#4a5570");
  rr(g, x - 4, y - 20, 5, 7, 1.2);
  fs(g, "#dfe6ee");
  line(g, [[x - 1.6, y - 13], [x - 1.6, y - 10.4]], INK, 1.6);
  for (const dx of [-3.6, -0.4]) {
    g.save();
    g.translate(x + dx, y - 21);
    g.rotate(-0.3);
    rr(g, -1.2, -5, 2.4, 5.4, 0.8);
    fs(g, "#2e3446", INK, 0.5);
    g.restore();
  }
}

function laptop(g: G, x: number, y: number): void {
  rr(g, x - 9, y - 3.6, 18, 3.6, 1);
  fs(g, "#c7cfda");
  g.beginPath();
  g.moveTo(x - 8.4, y - 3.4);
  g.lineTo(x - 7.4, y - 15);
  g.lineTo(x + 7.4, y - 15);
  g.lineTo(x + 8.4, y - 3.4);
  g.closePath();
  fs(g, "#39445c");
  g.beginPath();
  g.moveTo(x - 7.2, y - 4.6);
  g.lineTo(x - 6.4, y - 13.8);
  g.lineTo(x + 6.4, y - 13.8);
  g.lineTo(x + 7.2, y - 4.6);
  g.closePath();
  g.fillStyle = "#0f1a2e";
  g.fill();
  const bars = [3, 5.5, 4, 7, 6];
  bars.forEach((b, i) => {
    g.fillStyle = i % 2 ? "#6ec6ff" : "#5ad1c8";
    g.fillRect(x - 5 + i * 2.2, y - 5.6 - b, 1.4, b);
  });
}

function notebook(g: G, x: number, y: number): void {
  g.save();
  g.translate(x, y - 2);
  g.rotate(-0.08);
  rr(g, -6, -4, 12, 5.2, 0.8);
  fs(g, "#2f6f6a");
  rr(g, -5.4, -3.6, 1.2, 4.4, 0.4);
  g.fillStyle = "#1d4744";
  g.fill();
  line(g, [[-3, -1], [5, -3]], "#f2c14e", 0.9);
  g.restore();
}

function thermocycler(g: G, x: number, y: number, accent: string): void {
  box(g, x - 9, y, 18, 7, 7, "#e9eef4", "#cfd8e3", 2);
  rr(g, x - 8, y - 15.4, 16, 5.2, 1.6);
  fs(g, accent);
  rr(g, x - 6.6, y - 5.6, 6.4, 3, 0.6);
  fs(g, "#16233a", null);
  digits(g, "95", x - 3.4, y - 4.1, 2.4, "#7bd389");
  ell(g, x + 4.4, y - 4.1, 1.1, 1.1);
  fs(g, "#7bd389", null);
}

function qcInstrument(g: G, x: number, y: number): void {
  box(g, x - 11, y, 22, 12, 6, "#f3f6f9", "#dbe2ea", 2.4);
  rr(g, x - 9, y - 10.4, 9, 7, 1);
  fs(g, "#16233a");
  // a size trace on the screen
  g.beginPath();
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const z = (t - 0.55) / 0.12;
    const yy = y - 4.6 - Math.exp(-z * z) * 4.4 - (i === 2 ? 2 : 0) - (i === 14 ? 1.6 : 0);
    if (i === 0) g.moveTo(x - 8.4 + t * 7.8, yy);
    else g.lineTo(x - 8.4 + t * 7.8, yy);
  }
  g.strokeStyle = "#5ad1c8";
  g.lineWidth = 0.6;
  g.stroke();
  rr(g, x + 1.6, y - 7, 7.6, 3, 1.4);
  fs(g, "#9aa8bb");
}

function qubit(g: G, x: number, y: number): void {
  rr(g, x - 4.4, y - 8, 8.8, 8, 2);
  fs(g, vgrad(g, y - 8, y, [[0, "#f6f8fb"], [1, "#d5dde7"]]));
  rr(g, x - 3, y - 6.8, 6, 3.2, 0.6);
  fs(g, "#16233a", null);
  digits(g, "52", x, y - 5.2, 2.2, "#ffd166");
  ell(g, x + 2.6, y - 9, 1.2, 0.8);
  fs(g, "#2e3446");
}

function benchFuge(g: G, x: number, y: number): void {
  ell(g, x, y - 2, 10, 3.6);
  fs(g, "#cfd8e3");
  rr(g, x - 10, y - 8, 20, 6.4, [3, 3, 4, 4]);
  fs(g, vgrad(g, y - 8, y, [[0, "#f3f6f9"], [1, "#cfd8e3"]]));
  ell(g, x, y - 8.4, 8.6, 3.2);
  fs(g, "#dfe7ef");
  ell(g, x, y - 8.6, 5.6, 2);
  fs(g, "rgba(150,200,235,0.8)");
  rr(g, x - 6, y - 4.6, 5, 2, 0.6);
  fs(g, "#16233a", null);
}

// ---------------------------------------------------------------- furniture

function labBenchPrep(g: G, W: number, D: number): void {
  const { top, bottom } = bench(g, W, D);
  const mid = (top + bottom) / 2 + 6;
  pipetteStand(g, 22, mid + 4);
  tubeRack(g, 38, mid + 6, ["#ff8c69", "#ff8c69", "#6ec6ff", "#6ec6ff", "#ffd166", "#ffd166", "#7bd389", "#7bd389"]);
  iceBucket(g, 82, mid + 4);
  vortex(g, 104, mid + 2);
  miniFuge(g, 124, mid + 5);
  magRack(g, 146, mid + 2);
  tipBox(g, 170, mid + 6, "#4f8fe0");
  gloveBox(g, 230, mid + 5);
  tipBox(g, 210, mid - 6, "#f2c14e");
  bottle(g, 54, mid - 6, "#2b6cb0");
  bottle(g, 62, mid - 7, "#2b6cb0", true);
  notebook(g, 186, mid - 6);
  beaker(g, 248, mid - 5, "rgba(110,198,255,0.6)");
}

function labBenchScope(g: G, W: number, D: number): void {
  const { top, bottom } = bench(g, W, D);
  const mid = (top + bottom) / 2 + 6;
  microscope(g, 30, mid + 4);
  flask(g, 58, mid + 4, "rgba(123,211,137,0.75)");
  flask(g, 72, mid - 4, "rgba(178,141,255,0.7)");
  beaker(g, 88, mid + 6, "rgba(255,140,105,0.55)");
  benchFuge(g, 120, mid + 4);
  laptop(g, 160, mid + 6);
  bottle(g, 190, mid - 2, "#e05a5a");
  bottle(g, 199, mid - 3, "#2b6cb0");
  bottle(g, 208, mid - 2, "#2b6cb0", true);
  tubeRack(g, 222, mid + 7, ["#b28dff", "#b28dff", "#5ad1c8", "#5ad1c8", "#ff8c69"]);
}

function labBenchPcr(g: G, W: number, D: number): void {
  const { top, bottom } = bench(g, W, D);
  const mid = (top + bottom) / 2 + 6;
  thermocycler(g, 22, mid + 4, "#ff8c69");
  thermocycler(g, 50, mid + 4, "#ff8c69");
  tubeRack(g, 76, mid + 6, ["#ffd166", "#ffd166", "#ffd166", "#ffd166"]);
  miniFuge(g, 104, mid - 2);
  tipBox(g, 112, mid + 8, "#4f8fe0");
}

function wallBenchQc(g: G, W: number, D: number): void {
  // upper shelf on the wall
  rr(g, 2, -64, W - 4, 4, 1);
  fs(g, "#c9d3de");
  for (const [x, c] of [[10, "#2b6cb0"], [18, "#2b6cb0"], [60, "#e05a5a"]] as const) bottle(g, x, -64, c);
  rr(g, 28, -72, 22, 8, 1);
  fs(g, "#f2c14e");
  rr(g, 70, -71, 18, 7, 1);
  fs(g, "#8ecae6");
  const { top, bottom } = bench(g, W, D, 26, 18);
  const mid = (top + bottom) / 2 + 4;
  qcInstrument(g, 22, mid + 4);
  qubit(g, 46, mid + 3);
  laptop(g, 70, mid + 4);
}

function fumeHood(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  const yB = D;
  // base cabinet (yellow safety cabinet on one side)
  box(g, 0, yB, W, 24, 4, "#d9e1ea", "#c4cfdb", 2);
  rr(g, 3, yB - 21, W / 2 - 5, 16, 1.4);
  fs(g, "#f2c14e", shade("#f2c14e", -0.4), 0.8);
  g.beginPath();
  g.moveTo(W / 4 - 1, yB - 17);
  g.lineTo(W / 4 + 3.4, yB - 10);
  g.lineTo(W / 4 - 5.4, yB - 10);
  g.closePath();
  fs(g, "#1c2436", null);
  rr(g, W / 2 + 2, yB - 21, W / 2 - 5, 16, 1.4);
  fs(g, "#cfd9e4", shade("#c4cfdb", -0.3), 0.7);
  // hood body
  rr(g, -1, yB - 92, W + 2, 66, 4);
  fs(g, vgrad(g, yB - 92, yB - 26, [[0, "#eef2f7"], [1, "#d5dde7"]]));
  // glass sash with a lit interior
  rr(g, 5, yB - 80, W - 10, 46, 2);
  fs(g, vgrad(g, yB - 80, yB - 34, [[0, "#bfe3f0"], [1, "#9cc7dc"]]));
  for (const [x, c] of [[16, "rgba(123,211,137,0.8)"], [30, "rgba(255,140,105,0.75)"]] as const) flask(g, x, yB - 37, c);
  bottle(g, 58, yB - 37, "#2b6cb0", true);
  beaker(g, 72, yB - 37, "rgba(178,141,255,0.6)");
  g.save();
  g.globalAlpha = 0.45;
  line(g, [[12, yB - 76], [30, yB - 40]], "#ffffff", 3);
  line(g, [[40, yB - 76], [52, yB - 52]], "#ffffff", 2);
  g.restore();
  rr(g, 5, yB - 58, W - 10, 3, 1.2);
  fs(g, "#f2c14e");
  // airflow monitor and duct
  rr(g, W - 20, yB - 90, 14, 7, 1.2);
  fs(g, "#16233a");
  digits(g, "0.5", W - 13, yB - 86.4, 4, "#7bd389");
  rr(g, W / 2 - 10, yB - 104, 20, 13, [3, 3, 0, 0]);
  fs(g, "#c9d3de");
}

function fridge(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  const yB = D;
  rr(g, 0, yB - 84, W, 84, 4);
  fs(g, vgrad(g, yB - 84, yB, [[0, "#f6f8fb"], [1, "#d8e0e9"]]));
  // two glass doors with shelves
  for (let i = 0; i < 2; i++) {
    const x = 3 + i * (W / 2 - 1);
    rr(g, x, yB - 74, W / 2 - 5, 68, 2);
    fs(g, "#cfe6f1", INK, 0.8);
    for (let s = 0; s < 4; s++) {
      const sy = yB - 60 + s * 15;
      line(g, [[x + 2, sy], [x + W / 2 - 7, sy]], "#9fbcd0", 1);
      for (let k = 0; k < 4; k++) {
        const c = ["#2b6cb0", "#e05a5a", "#ffd166", "#7bd389", "#b28dff"][(s * 3 + k + i) % 5]!;
        rr(g, x + 3 + k * 6.4, sy - 7 - (k % 2) * 2, 4.4, 7 + (k % 2) * 2, 1);
        fs(g, c, INK, 0.45);
      }
    }
    rr(g, x + (i === 0 ? W / 2 - 9 : 1), yB - 52, 2, 18, 1);
    fs(g, "#7d8da3");
    g.save();
    g.globalAlpha = 0.35;
    line(g, [[x + 4, yB - 70], [x + 14, yB - 50]], "#ffffff", 3);
    g.restore();
  }
  rr(g, W / 2 - 8, yB - 82, 16, 6, 1.4);
  fs(g, "#16233a");
  digits(g, "4°C", W / 2, yB - 79, 4, "#6ec6ff");
}

function freezer(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  const yB = D;
  rr(g, 0, yB - 84, W, 84, 4);
  fs(g, vgrad(g, yB - 84, yB, [[0, "#f6f8fb"], [1, "#d8e0e9"]]));
  rr(g, 4, yB - 70, W - 8, 62, 2);
  fs(g, "#e9eef4", shade("#d8e0e9", -0.3), 0.8);
  rr(g, W - 12, yB - 56, 4, 26, 2);
  fs(g, "#7d8da3");
  rr(g, 8, yB - 82, W - 16, 10, 2);
  fs(g, "#16233a");
  digits(g, "-80°C", W / 2 - 2, yB - 77, 5, "#6ec6ff");
  // frost on the edges
  g.save();
  g.globalAlpha = 0.7;
  for (const [x, y] of [[8, -66], [14, -64], [W - 20, -14], [10, -16]]) {
    ell(g, x!, yB + y!, 2.6, 1.2);
    g.fillStyle = "#ffffff";
    g.fill();
  }
  g.restore();
  // snowflake badge
  ell(g, 16, yB - 60, 5, 5);
  fs(g, "#6ec6ff", INK, 0.7);
  for (let a = 0; a < 3; a++) {
    const t = (a * Math.PI) / 3;
    line(g, [[16 - Math.cos(t) * 3.4, yB - 60 - Math.sin(t) * 3.4], [16 + Math.cos(t) * 3.4, yB - 60 + Math.sin(t) * 3.4]], "#ffffff", 0.8);
  }
}

function sink(g: G, W: number, D: number): void {
  const { top, bottom } = bench(g, W, D, 26, 18);
  rr(g, 12, top + 3, W - 24, bottom - top - 5, 4);
  fs(g, vgrad(g, top, bottom, [[0, "#9fb0c2"], [1, "#c9d4df"]]));
  // gooseneck faucet
  g.beginPath();
  g.moveTo(W / 2, top + 2);
  g.lineTo(W / 2, top - 14);
  g.quadraticCurveTo(W / 2, top - 20, W / 2 + 6, top - 20);
  g.quadraticCurveTo(W / 2 + 10, top - 20, W / 2 + 10, top - 14);
  g.strokeStyle = INK;
  g.lineWidth = 3.4;
  g.stroke();
  g.strokeStyle = "#c3ccd7";
  g.lineWidth = 1.8;
  g.stroke();
  // soap + paper towels on the wall
  rr(g, 6, top - 22, 8, 12, 2);
  fs(g, "#f3f6f9");
  rr(g, 8, top - 12, 4, 3, 1);
  fs(g, "#5ad1c8");
  rr(g, W - 18, top - 30, 14, 16, 2);
  fs(g, "#eef2f7");
}

function shelf(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  const yB = D;
  for (const x of [2, W - 4]) {
    rr(g, x, yB - 86, 2.4, 86, 1);
    fs(g, "#8d9bb2");
  }
  const levels = [yB - 4, yB - 26, yB - 48, yB - 70];
  levels.forEach((ly, li) => {
    rr(g, 1, ly - 3, W - 2, 4, 1);
    fs(g, "#c3ccd7");
    let x = 6;
    let k = 0;
    while (x < W - 10) {
      const t = (li * 7 + k) % 5;
      if (t === 0) bottle(g, x + 3, ly - 3, "#2b6cb0", true);
      else if (t === 1) bottle(g, x + 3, ly - 3, "#e05a5a");
      else if (t === 2) {
        rr(g, x, ly - 13, 12, 10, 1);
        fs(g, ["#f2c14e", "#8ecae6", "#7bd389"][li % 3]!);
        x += 6;
      } else if (t === 3) beaker(g, x + 3, ly - 3, "rgba(110,198,255,0.5)");
      else bottle(g, x + 3, ly - 3, "#2b6cb0");
      x += 9;
      k++;
    }
  });
}

function filing(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  box(g, 0, D, W, 40, 10, "#d4dce6", "#bcc8d6", 3);
  for (let i = 0; i < 3; i++) {
    rr(g, 4, D - 38 + i * 12.4, W - 8, 10.6, 1.4);
    fs(g, "#c8d3df", shade("#bcc8d6", -0.3), 0.7);
    rr(g, W / 2 - 5, D - 34 + i * 12.4, 10, 2, 1);
    fs(g, "#73839b", null);
  }
  // binders on top
  ["#e05a5a", "#2b6cb0", "#7bd389", "#f2c14e"].forEach((c, i) => {
    rr(g, 8 + i * 6, D - 62, 5, 14, 0.8);
    fs(g, c, INK, 0.6);
  });
  ell(g, 50, D - 52, 5, 2);
  fs(g, "#eef2f7");
}

function coatRack(g: G, W: number, D: number): void {
  floorShadow(g, W, D, 0.15);
  // locker cabinet
  box(g, 0, D, W, 70, 6, "#9fb3c8", "#8aa1b9", 3);
  line(g, [[W / 2, D - 70], [W / 2, D - 2]], shade("#8aa1b9", -0.3), 0.8);
  for (const x of [W / 2 - 6, W / 2 + 4]) {
    rr(g, x, D - 40, 2, 10, 1);
    fs(g, "#5a6780", null);
  }
  for (let i = 0; i < 4; i++) line(g, [[8, D - 64 + i * 3], [22, D - 64 + i * 3]], shade("#8aa1b9", -0.2), 0.8);
  // two lab coats hanging on the front
  for (const x of [18, 46]) {
    g.beginPath();
    g.moveTo(x - 7, D - 58);
    g.quadraticCurveTo(x, D - 62, x + 7, D - 58);
    g.lineTo(x + 8.6, D - 22);
    g.lineTo(x - 8.6, D - 22);
    g.closePath();
    fs(g, vgrad(g, D - 60, D - 22, [[0, "#ffffff"], [1, "#dfe6ee"]]));
    line(g, [[x, D - 56], [x, D - 23]], "#c3ccd7", 0.7);
    line(g, [[x - 3, D - 59], [x, D - 52], [x + 3, D - 59]], "#c3ccd7", 0.8);
  }
  // goggles box on top
  rr(g, 20, D - 84, 22, 8, 1);
  fs(g, "#5ad1c8");
}

function waterCooler(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  rr(g, 6, D - 40, W - 12, 40, 3);
  fs(g, vgrad(g, D - 40, D, [[0, "#f3f6f9"], [1, "#d3dce6"]]));
  rr(g, 10, D - 30, W - 20, 8, 1.4);
  fs(g, "#2e3446");
  ell(g, W / 2 - 3, D - 26, 1.2, 1.2);
  fs(g, "#e05a5a", null);
  ell(g, W / 2 + 3, D - 26, 1.2, 1.2);
  fs(g, "#6ec6ff", null);
  rr(g, 8, D - 62, W - 16, 24, [8, 8, 3, 3]);
  fs(g, "rgba(120,190,240,0.65)");
  gloss(g, 11, D - 58, 3, 12, 0.6);
}

function plant(g: G, W: number, D: number, tall: boolean): void {
  shadow(g, W / 2, D - 4, 12, 4, 0.25);
  // pot
  g.beginPath();
  g.moveTo(W / 2 - 9, D - 20);
  g.lineTo(W / 2 + 9, D - 20);
  g.lineTo(W / 2 + 7, D - 3);
  g.quadraticCurveTo(W / 2, D - 1, W / 2 - 7, D - 3);
  g.closePath();
  fs(g, vgrad(g, D - 20, D, [[0, "#f3f6f9"], [1, "#cfd8e3"]]));
  rr(g, W / 2 - 10, D - 22, 20, 4, 2);
  fs(g, "#e2e8ef");
  ell(g, W / 2, D - 21, 8.4, 1.6);
  fs(g, "#5b4636", null);
  const leaves: Array<[number, number, number, number, string]> = tall
    ? [[-6, -46, 3.6, 12, "#3f9a5c"], [5, -50, 3.6, 13, "#4fb36d"], [0, -58, 3.4, 14, "#3a8f55"], [-9, -36, 3.2, 10, "#5cc07a"], [9, -38, 3.2, 10, "#3f9a5c"], [-2, -40, 3, 12, "#68c985"]]
    : [[-7, -30, 6, 4, "#3f9a5c"], [7, -31, 6, 4, "#4fb36d"], [0, -36, 5, 4.4, "#5cc07a"], [-4, -27, 5.4, 3.6, "#68c985"], [5, -26, 5, 3.4, "#3a8f55"]];
  for (const [dx, dy, rx, ry, c] of leaves) {
    const rot = tall ? dx * 0.035 : dx * 0.12;
    ell(g, W / 2 + dx, D + dy, rx, ry, rot);
    fs(g, c, shade(c, -0.45), 0.8);
    line(g, [[W / 2 + dx - Math.sin(rot) * ry * 0.6, D + dy + Math.cos(rot) * ry * 0.6], [W / 2 + dx + Math.sin(rot) * ry * 0.6, D + dy - Math.cos(rot) * ry * 0.6]], shade(c, -0.3), 0.5);
  }
  if (!tall) {
    for (const [dx, dy] of [[-10, -24], [10, -24], [-3, -40], [3, -24]] as const) {
      ell(g, W / 2 + dx, D + dy, 4, 3, dx * 0.1);
      fs(g, "#4fb36d", "#2a6b3f", 0.8);
    }
  }
}

function cylinders(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 4, 14, 4, 0.22);
  for (const [x, c] of [[10, "#6b7f99"], [22, "#3f9a5c"]] as const) {
    rr(g, x - 5.4, D - 70, 10.8, 66, [5, 5, 2, 2]);
    fs(g, vgrad(g, 0, 1, [[0, c], [1, c]]));
    gloss(g, x - 3.6, D - 64, 2, 50, 0.3);
    rr(g, x - 2.6, D - 76, 5.2, 7, 1.2);
    fs(g, "#c3ccd7");
    ell(g, x, D - 78, 2.8, 2.4);
    fs(g, "#8d9bb2");
  }
  line(g, [[2, D - 50], [30, D - 50]], "#4a5570", 1.4);
}

function serverRack(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  box(g, 1, D, W - 2, 78, 8, "#3a4358", "#262d3d", 3);
  for (let i = 0; i < 9; i++) {
    const y = D - 74 + i * 8;
    rr(g, 4, y, W - 8, 6.4, 1);
    fs(g, "#323a4e", "#151a26", 0.6);
    for (let k = 0; k < 3; k++) {
      ell(g, 8 + k * 3.4, y + 3.2, 0.8, 0.8);
      g.fillStyle = ["#7bd389", "#5ad1c8", "#ffd166"][(i + k) % 3]!;
      g.fill();
    }
    line(g, [[20, y + 3.2], [W - 7, y + 3.2]], "#4a5570", 0.8);
  }
}

function tableRound(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 10, W / 2 - 2, 12, 0.22);
  rr(g, W / 2 - 4, D - 30, 8, 24, 2);
  fs(g, "#8d9bb2");
  ell(g, W / 2, D - 6, 14, 4);
  fs(g, "#6b7a92");
  ell(g, W / 2, D - 33, W / 2 - 1, D / 2 - 4);
  fs(g, vgrad(g, D - 60, D - 10, [[0, "#f7f3ea"], [1, "#e4dccb"]]));
  ell(g, W / 2, D - 30, W / 2 - 1, D / 2 - 5);
  g.strokeStyle = "#c9bea8";
  g.lineWidth = 2;
  g.stroke();
  // things on the table: a tube box with 8 tubes (the samples!), a laptop and a mug
  rr(g, W / 2 - 16, D - 44, 24, 10, 1.4);
  fs(g, "#6ec6ff");
  for (let i = 0; i < 8; i++) {
    ell(g, W / 2 - 13.4 + i * 2.7, D - 40.4, 0.9, 0.9);
    g.fillStyle = i < 4 ? "#ffffff" : "#ffd166";
    g.fill();
  }
  laptop(g, W / 2 + 18, D - 28);
  rr(g, W / 2 - 30, D - 36, 6, 6, 1.4);
  fs(g, "#e05a5a");
  ell(g, W / 2 - 27, D - 36, 2.6, 0.9);
  fs(g, "#5b3a2a", null);
  notebook(g, W / 2 - 4, D - 22);
}

function chair(g: G, W: number, D: number, facing: "left" | "right" | "up"): void {
  const cx = W / 2;
  shadow(g, cx, D - 6, 10, 3.4, 0.2);
  line(g, [[cx, D - 8], [cx, D - 16]], "#4a5570", 2.4);
  for (const dx of [-6, 0, 6]) {
    ell(g, cx + dx, D - 5, 1.6, 1.2);
    fs(g, "#2e3446", null);
  }
  rr(g, cx - 9, D - 21, 18, 7, 3);
  fs(g, "#3d6fb3");
  if (facing === "up") {
    rr(g, cx - 9, D - 36, 18, 15, 4);
    fs(g, "#3460a0");
  } else {
    const x = facing === "right" ? cx - 11 : cx + 5;
    rr(g, x, D - 36, 6, 18, 3);
    fs(g, "#3460a0");
  }
}

function stool(g: G, W: number, D: number): void {
  const cx = W / 2;
  shadow(g, cx, D - 8, 9, 3, 0.2);
  for (const dx of [-5, 5]) line(g, [[cx + dx, D - 8], [cx + dx * 0.4, D - 20]], "#6b7a92", 1.6);
  ell(g, cx, D - 12, 6, 1.6);
  g.strokeStyle = "#8d9bb2";
  g.lineWidth = 1;
  g.stroke();
  ell(g, cx, D - 21, 7.6, 3.2);
  fs(g, "#2f3a52");
  ell(g, cx, D - 22, 6.4, 2.3);
  fs(g, "#46536e", null);
}

function deskMonitors(g: G, W: number, D: number, screen = "#0e2a33", text = "#5ad1c8"): void {
  floorShadow(g, W, D);
  const yB = D;
  box(g, 0, yB, W, 24, 16, "#d7c9b0", "#b8a688", 2.4);
  for (const x of [4, W - 8]) {
    rr(g, x, yB - 24, 4, 22, 1);
    fs(g, "#8f7d61", null);
  }
  const n = W > 80 ? 3 : 2;
  const mw = (W - 16) / n;
  for (let i = 0; i < n; i++) {
    const x = 8 + i * mw;
    rr(g, x + mw / 2 - 2, yB - 46, 4, 8, 1);
    fs(g, "#4a5570");
    rr(g, x + 1, yB - 66, mw - 2, 22, 2);
    fs(g, "#2a3245");
    rr(g, x + 3, yB - 64, mw - 6, 18, 1);
    fs(g, screen, null);
    for (let k = 0; k < 5; k++) {
      const len = ((k * 37 + i * 13) % 11) + 6;
      g.fillStyle = k === 4 ? "#f2c14e" : text;
      g.fillRect(x + 5, yB - 61.5 + k * 3.2, Math.min(len, mw - 12), 1.1);
    }
  }
  rr(g, W / 2 - 16, yB - 38, 32, 6, 1.4);
  fs(g, "#eef2f7");
  for (let i = 0; i < 8; i++) {
    g.fillStyle = "#c3ccd7";
    g.fillRect(W / 2 - 14 + i * 3.6, yB - 36.6, 2.6, 1.2);
    g.fillRect(W / 2 - 13 + i * 3.6, yB - 34.4, 2.6, 1.2);
  }
  ell(g, W / 2 + 24, yB - 35, 2.4, 1.6);
  fs(g, "#eef2f7");
  rr(g, 10, yB - 40, 6, 6, 1.4);
  fs(g, "#ff8c69");
}

function binBio(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 4, 11, 3.6, 0.22);
  rr(g, W / 2 - 9, D - 26, 18, 24, [2, 2, 4, 4]);
  fs(g, vgrad(g, D - 26, D, [[0, "#ffd84d"], [1, "#e9b92a"]]));
  rr(g, W / 2 - 10.4, D - 30, 20.8, 5.4, 2);
  fs(g, "#e05a5a");
  ell(g, W / 2, D - 14, 4.4, 4.4);
  fs(g, "#1c2436", null);
  for (let a = 0; a < 3; a++) {
    const t = (a * Math.PI * 2) / 3 - Math.PI / 2;
    ell(g, W / 2 + Math.cos(t) * 2.4, D - 14 + Math.sin(t) * 2.4, 1.6, 1.6);
    g.fillStyle = "#ffd84d";
    g.fill();
  }
  ell(g, W / 2, D - 14, 1.2, 1.2);
  g.fillStyle = "#1c2436";
  g.fill();
}

function bin(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 4, 10, 3.4, 0.2);
  g.beginPath();
  g.moveTo(W / 2 - 8, D - 24);
  g.lineTo(W / 2 + 8, D - 24);
  g.lineTo(W / 2 + 6.4, D - 2);
  g.lineTo(W / 2 - 6.4, D - 2);
  g.closePath();
  fs(g, vgrad(g, D - 24, D, [[0, "#9aa6b6"], [1, "#7d8aa0"]]));
  ell(g, W / 2, D - 24, 8, 2.4);
  fs(g, "#5a6780");
}

function bookshelf(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  box(g, 0, D, W, 82, 8, "#8a6a4a", "#6e5238", 3);
  const r = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3];
  for (let s = 0; s < 4; s++) {
    const y = D - 6 - s * 19.6;
    rr(g, 3, y - 17, W - 6, 17, 1);
    fs(g, "#4b3826", null);
    let x = 5;
    let k = s * 5;
    while (x < W - 8) {
      const bw = 3 + (r[k % r.length]! % 3);
      const bh = 11 + (r[(k + 3) % r.length]! % 5);
      const c = ["#8c3b3b", "#2b6cb0", "#3f9a5c", "#c08a1e", "#6a4c93", "#2f6f6a", "#b5543c"][k % 7]!;
      rr(g, x, y - bh, bw, bh, 0.6);
      fs(g, c, "#2a1e14", 0.5);
      line(g, [[x + 0.8, y - bh + 2], [x + bw - 0.8, y - bh + 2]], "#e8c66a", 0.5);
      x += bw + 0.6;
      k++;
    }
    rr(g, 2, y - 1, W - 4, 2.4, 0.6);
    fs(g, "#9b7a55", null);
  }
}

function crates(g: G, W: number, D: number): void {
  floorShadow(g, W, D);
  const draw = (x: number, yB: number, w: number, h: number) => {
    box(g, x, yB, w, h, 10, "#5a6780", "#46516a", 2);
    for (let i = 0; i < 3; i++) {
      rr(g, x + 4 + i * (w - 8) / 3, yB - h + 4, (w - 8) / 3 - 2, h - 8, 1);
      fs(g, "#1f2a3d", null);
      rr(g, x + 5 + i * (w - 8) / 3, yB - h + 6, (w - 8) / 3 - 4, 2, 1);
      g.fillStyle = "#5ad1c8";
      g.fill();
    }
  };
  draw(2, D - 2, W - 8, 22);
  draw(10, D - 34, W - 22, 18);
}

function telescope(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 10, 26, 7, 0.25);
  for (const [dx, ddy] of [[-18, 0], [18, 0], [0, 10]] as const) line(g, [[W / 2, D - 34], [W / 2 + dx, D - 6 + ddy * 0.2]], "#4a5570", 2.6);
  ell(g, W / 2, D - 34, 5, 3);
  fs(g, "#3b4660");
  g.save();
  g.translate(W / 2, D - 38);
  g.rotate(-0.55);
  rr(g, -30, -7, 52, 14, 6);
  fs(g, vgrad(g, -7, 7, [[0, "#f6f8fb"], [1, "#c9d3df"]]));
  rr(g, 18, -9, 10, 18, 3);
  fs(g, "#c08a1e");
  rr(g, -34, -5, 6, 10, 2);
  fs(g, "#3b4660");
  ell(g, 28, 0, 2.4, 8);
  fs(g, "#16233a");
  line(g, [[-20, -4], [10, -4]], "rgba(255,255,255,0.7)", 1.2);
  g.restore();
}

function shears(g: G, W: number, D: number): void {
  floorShadow(g, W, D, 0.28);
  // machine base with a conveyor
  box(g, 0, D, W, 22, 30, "#5a6478", "#454e62", 3);
  rr(g, 6, D - 46, W - 12, 12, 2);
  fs(g, "#2b3142");
  for (let i = 0; i < 6; i++) {
    const x = 12 + i * 18;
    rr(g, x, D - 43, 12, 4, 1);
    fs(g, "#6ec6ff");
    rr(g, x, D - 43, 3, 4, 1);
    fs(g, "#ff8c69");
  }
  // hazard stripe on the front
  for (let x = 4; x < W - 6; x += 8) {
    g.beginPath();
    g.moveTo(x, D - 6);
    g.lineTo(x + 4, D - 6);
    g.lineTo(x + 8, D - 14);
    g.lineTo(x + 4, D - 14);
    g.closePath();
    g.fillStyle = "#f2c14e";
    g.fill();
  }
  // giant shears
  g.save();
  g.translate(W / 2, D - 74);
  for (const s of [-1, 1]) {
    g.save();
    g.rotate(s * 0.32);
    g.beginPath();
    g.moveTo(-3, -4);
    g.lineTo(3, -4);
    g.lineTo(2, 40);
    g.lineTo(0, 46);
    g.lineTo(-2, 40);
    g.closePath();
    fs(g, vgrad(g, -4, 46, [[0, "#eef3f8"], [1, "#a9b6c6"]]));
    ell(g, 0, -12, 7, 8);
    fs(g, "#e05a5a");
    ell(g, 0, -12, 3.6, 4.4);
    fs(g, "#454e62");
    g.restore();
  }
  ell(g, 0, 0, 3, 3);
  fs(g, "#f2c14e");
  g.restore();
}

function genomeGlobe(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 6, 22, 6, 0.3);
  rr(g, W / 2 - 12, D - 16, 24, 12, 3);
  fs(g, "#2b3142");
  const cy = D - 44;
  const glow = g.createRadialGradient(W / 2, cy, 2, W / 2, cy, 30);
  glow.addColorStop(0, "rgba(142,202,230,0.55)");
  glow.addColorStop(1, "rgba(142,202,230,0)");
  g.fillStyle = glow;
  g.fillRect(0, cy - 34, W, 60);
  ell(g, W / 2, cy, 22, 22);
  fs(g, "rgba(30,60,110,0.65)", "#8ecae6", 1);
  for (let i = -2; i <= 2; i++) {
    ell(g, W / 2, cy, 22, Math.abs(i) * 5 + 1);
    g.strokeStyle = "rgba(142,202,230,0.6)";
    g.lineWidth = 0.6;
    g.stroke();
  }
  // chromosome bands circling the globe
  const cols = ["#ffd166", "#ff8c69", "#7bd389", "#b28dff"];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ell(g, W / 2 + Math.cos(a) * 16, cy + Math.sin(a) * 8, 2.4, 1.2, a);
    g.fillStyle = cols[i % 4]!;
    g.fill();
  }
}

function river(g: G, W: number, D: number): void {
  rr(g, 0, 2, W, D - 2, 2);
  fs(g, vgrad(g, 0, D, [[0, "#2f7fb5"], [1, "#1d5a88"]]), "#173a5a", 1.2);
  rr(g, 0, 0, W, 5, 2);
  fs(g, "#6b7a92", INK, 0.8);
  g.save();
  g.globalAlpha = 0.5;
  for (let i = 0; i < 26; i++) {
    const x = (i * 53) % W;
    const y = 10 + ((i * 29) % (D - 16));
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 5, y - 2.4, x + 10, y);
    g.strokeStyle = "#bfe6ff";
    g.lineWidth = 1;
    g.stroke();
  }
  g.restore();
  // salmon swimming upstream
  for (const [x, y, s] of [[40, 22, 1], [120, 40, 1.1], [200, 26, 0.9], [300, 44, 1], [250, 52, 0.8]] as const) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.beginPath();
    g.moveTo(-9, 0);
    g.quadraticCurveTo(-2, -5, 7, 0);
    g.quadraticCurveTo(-2, 5, -9, 0);
    g.closePath();
    fs(g, "#ff9f8a", "#a8433a", 0.8);
    g.beginPath();
    g.moveTo(-9, 0);
    g.lineTo(-13, -3.4);
    g.lineTo(-13, 3.4);
    g.closePath();
    fs(g, "#ff8c69", "#a8433a", 0.7);
    ell(g, 4, -0.8, 0.7, 0.7);
    g.fillStyle = INK;
    g.fill();
    g.restore();
  }
}

function controlDesk(g: G, W: number, D: number): void {
  deskMonitors(g, W, D, "#151a3a", "#b28dff");
}

function pillar(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 4, 14, 4, 0.28);
  rr(g, 4, D - 10, W - 8, 8, 2);
  fs(g, "#3a4372");
  rr(g, 7, D - 84, W - 14, 76, 3);
  fs(g, vgrad(g, 0, 1, [[0, "#4a5490"], [1, "#4a5490"]]));
  g.save();
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fillRect(10, D - 82, 4, 72);
  g.restore();
  rr(g, 3, D - 90, W - 6, 8, 2);
  fs(g, "#5b66a8");
  const glow = g.createRadialGradient(W / 2, D - 94, 0, W / 2, D - 94, 9);
  glow.addColorStop(0, "rgba(178,141,255,0.9)");
  glow.addColorStop(1, "rgba(178,141,255,0)");
  g.fillStyle = glow;
  g.fillRect(W / 2 - 10, D - 104, 20, 20);
  ell(g, W / 2, D - 94, 3, 3);
  fs(g, "#e4d7ff", null);
}

function volcanoModel(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 10, W / 2, 12, 0.3);
  g.beginPath();
  g.moveTo(4, D - 6);
  g.quadraticCurveTo(W * 0.3, D - 40, W / 2 - 12, D - 76);
  g.lineTo(W / 2 + 12, D - 76);
  g.quadraticCurveTo(W * 0.7, D - 40, W - 4, D - 6);
  g.closePath();
  fs(g, vgrad(g, D - 76, D, [[0, "#6b4a3a"], [1, "#3e2c24"]]));
  ell(g, W / 2, D - 76, 12, 4);
  fs(g, "#ff7a3d", "#7a2a10", 1);
  // lava streams
  for (const [x0, x1] of [[-6, -18], [5, 14], [-1, -4]] as const) {
    g.beginPath();
    g.moveTo(W / 2 + x0, D - 74);
    g.quadraticCurveTo(W / 2 + (x0 + x1) / 2 + 3, D - 50, W / 2 + x1, D - 28);
    g.strokeStyle = "#ffb347";
    g.lineWidth = 2.6;
    g.stroke();
  }
  const glow = g.createRadialGradient(W / 2, D - 80, 0, W / 2, D - 80, 26);
  glow.addColorStop(0, "rgba(255,160,60,0.55)");
  glow.addColorStop(1, "rgba(255,160,60,0)");
  g.fillStyle = glow;
  g.fillRect(W / 2 - 28, D - 108, 56, 50);
  for (const [dx, dy, r] of [[-4, -88, 5], [4, -96, 6], [-2, -104, 7]] as const) {
    ell(g, W / 2 + dx, D + dy, r, r * 0.8);
    g.fillStyle = "rgba(200,200,215,0.45)";
    g.fill();
  }
}

function councilTable(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 12, W / 2, 16, 0.25);
  ell(g, W / 2, D - 26, W / 2 - 2, D / 2 - 10);
  fs(g, "#2a2f55");
  ell(g, W / 2, D - 34, W / 2 - 2, D / 2 - 12);
  fs(g, vgrad(g, D - 80, D - 10, [[0, "#3d4680"], [1, "#2c3366"]]));
  ell(g, W / 2, D - 34, W / 2 - 14, D / 2 - 22);
  g.strokeStyle = "#f2c14e";
  g.lineWidth = 1.4;
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = W / 2 + Math.cos(a) * (W / 2 - 22);
    const y = D - 34 + Math.sin(a) * (D / 2 - 26);
    rr(g, x - 4, y - 3, 8, 5, 1);
    fs(g, "#151a3a", "#8ecae6", 0.6);
  }
}

function keyPedestal(g: G, W: number, D: number): void {
  shadow(g, W / 2, D - 4, 12, 4, 0.28);
  rr(g, W / 2 - 8, D - 34, 16, 32, 3);
  fs(g, vgrad(g, D - 34, D, [[0, "#5b66a8"], [1, "#3a4372"]]));
  rr(g, W / 2 - 11, D - 38, 22, 6, 2);
  fs(g, "#6b77c0");
  const glow = g.createRadialGradient(W / 2, D - 50, 0, W / 2, D - 50, 16);
  glow.addColorStop(0, "rgba(242,193,78,0.8)");
  glow.addColorStop(1, "rgba(242,193,78,0)");
  g.fillStyle = glow;
  g.fillRect(W / 2 - 16, D - 66, 32, 32);
  g.save();
  g.translate(W / 2, D - 50);
  g.rotate(-0.5);
  ell(g, -6, 0, 4.4, 4.4);
  fs(g, "#f2c14e");
  ell(g, -6, 0, 1.8, 1.8);
  fs(g, "#3a4372", null);
  rr(g, -2, -1.4, 12, 2.8, 1);
  fs(g, "#f2c14e");
  rr(g, 6, 1, 2, 3, 0.5);
  fs(g, "#f2c14e");
  g.restore();
}

export const PROP_DRAWERS: Record<PropKind, Drawer> = {
  coat_rack: { rise: 92, draw: coatRack },
  water_cooler: { rise: 66, draw: waterCooler },
  plant: { rise: 46, pad: 6, draw: (g, W, D) => plant(g, W, D, false) },
  plant_tall: { rise: 76, pad: 6, draw: (g, W, D) => plant(g, W, D, true) },
  filing: { rise: 70, draw: filing },
  fume_hood: { rise: 110, pad: 2, draw: fumeHood },
  fridge: { rise: 90, draw: fridge },
  freezer: { rise: 90, draw: freezer },
  sink: { rise: 60, draw: sink },
  shelf: { rise: 92, draw: shelf },
  wall_bench_qc: { rise: 80, draw: wallBenchQc },
  cylinders: { rise: 84, pad: 4, draw: cylinders },
  server_rack: { rise: 92, draw: serverRack },
  bench_prep: { rise: 40, pad: 2, draw: labBenchPrep },
  bench_scope: { rise: 44, pad: 2, draw: labBenchScope },
  bench_pcr: { rise: 40, pad: 2, draw: labBenchPcr },
  table_round: { rise: 30, pad: 6, draw: tableRound },
  chair_l: { rise: 40, pad: 4, draw: (g, W, D) => chair(g, W, D, "left") },
  chair_r: { rise: 40, pad: 4, draw: (g, W, D) => chair(g, W, D, "right") },
  chair_up: { rise: 40, pad: 4, draw: (g, W, D) => chair(g, W, D, "up") },
  stool: { rise: 30, pad: 4, draw: stool },
  desk_monitors: { rise: 70, draw: (g, W, D) => deskMonitors(g, W, D) },
  bin_bio: { rise: 34, pad: 4, draw: binBio },
  bin: { rise: 30, pad: 4, draw: bin },
  bookshelf: { rise: 96, draw: bookshelf },
  crates: { rise: 50, draw: crates },
  telescope: { rise: 74, pad: 6, draw: telescope },
  shears: { rise: 128, pad: 4, draw: shears },
  genome_globe: { rise: 72, pad: 4, draw: genomeGlobe },
  river: { rise: 2, draw: river },
  control_desk: { rise: 70, draw: controlDesk },
  pillar: { rise: 110, pad: 4, draw: pillar },
  volcano_model: { rise: 116, pad: 6, draw: volcanoModel },
  council_table: { rise: 10, pad: 4, draw: councilTable },
  key_pedestal: { rise: 72, pad: 6, draw: keyPedestal },
};

export function propSize(kind: PropKind): { W: number; D: number } {
  const k = PROP_KINDS[kind];
  return { W: k.w * TILE, D: k.d * TILE };
}

// ---------------------------------------------------------------- station machines

/** The Lumen sequencer (4 × 2 tiles). `lit` changes the colour of the status bar for a slow pulse. */
export function drawSequencer(g: G, W: number, D: number, lit: number): void {
  floorShadow(g, W, D, 0.28);
  const yB = D;
  // body
  rr(g, 2, yB - 84, W - 4, 84, 8);
  fs(g, vgrad(g, yB - 84, yB, [[0, "#f6f8fb"], [1, "#d3dbe6"]]));
  rr(g, 2, yB - 84, W - 4, 18, [8, 8, 2, 2]);
  fs(g, vgrad(g, yB - 84, yB - 66, [[0, "#ffffff"], [1, "#e6ecf3"]]));
  // big touchscreen with the Lumen's "eye"
  rr(g, 10, yB - 76, 44, 34, 4);
  fs(g, "#101a30");
  const glow = g.createRadialGradient(32, yB - 59, 0, 32, yB - 59, 16);
  glow.addColorStop(0, "rgba(225,215,255,1)");
  glow.addColorStop(0.35, "rgba(155,140,255,0.75)");
  glow.addColorStop(1, "rgba(155,140,255,0)");
  g.fillStyle = glow;
  g.fillRect(12, yB - 74, 40, 30);
  ell(g, 32, yB - 59, 3.6, 3.6);
  g.fillStyle = "#ffffff";
  g.fill();
  // flow-cell bay
  rr(g, 64, yB - 72, 56, 22, 3);
  fs(g, "#1e2a40");
  rr(g, 70, yB - 66, 44, 10, 2);
  fs(g, vgrad(g, yB - 66, yB - 56, [[0, "#9b8cff"], [1, "#5ad1c8"]]), null);
  for (let i = 0; i < 8; i++) line(g, [[72 + i * 5.4, yB - 65], [72 + i * 5.4, yB - 57]], "rgba(255,255,255,0.45)", 0.6);
  // reagent drawer
  rr(g, 10, yB - 36, W - 20, 26, 3);
  fs(g, "#e1e7ef", shade("#d3dbe6", -0.3), 0.8);
  rr(g, W / 2 - 14, yB - 26, 28, 3, 1.4);
  fs(g, "#7d8da3", null);
  // status light bar: the four base colours
  const cols = ["#7bd389", "#6ec6ff", "#ffd166", "#ff8c69"];
  for (let i = 0; i < 4; i++) {
    const on = (i + lit) % 4 === 0;
    rr(g, 10 + i * ((W - 20) / 4), yB - 44, (W - 20) / 4 - 3, 4, 2);
    g.fillStyle = on ? cols[i]! : shade(cols[i]!, -0.35);
    g.fill();
    if (on) {
      rr(g, 8 + i * ((W - 20) / 4), yB - 46, (W - 20) / 4 + 1, 8, 4);
      g.fillStyle = "rgba(255,255,255,0.25)";
      g.fill();
    }
  }
  rr(g, 2, yB - 6, W - 4, 6, [0, 0, 6, 6]);
  fs(g, "#5a6780", null);
}

/** A pipeline workstation (3 × 1). */
export function drawConsole(g: G, W: number, D: number): void {
  deskMonitors(g, W, D, "#0b1a1e", "#5ad1c8");
  // the Flow Engine banner light
  rr(g, W / 2 - 8, D - 72, 16, 4, 2);
  fs(g, "#7bd389");
}
