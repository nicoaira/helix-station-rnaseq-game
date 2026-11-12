/**
 * Floors, wall faces, doors, wall decorations, floor decals, the starfield
 * and small world markers — all procedural.
 */
import type { DecalKind, FloorKind, Theme, WallDecorKind } from "../map";
import { digits, ell, fs, G, gloss, INK, line, rgba, rng, rr, shade, vgrad } from "./paint";

// ---------------------------------------------------------------- floors (repeating patterns)

export const FLOOR_PATTERN: Record<FloorKind, number> = { lab: 64, flow: 64, obs: 64, stars: 192, council: 64 };

export function drawFloor(g: G, kind: FloorKind): void {
  const S = FLOOR_PATTERN[kind];
  const r = rng(kind.length * 97 + 11);
  if (kind === "lab") {
    for (let ty = 0; ty < 2; ty++)
      for (let tx = 0; tx < 2; tx++) {
        const x = tx * 32;
        const y = ty * 32;
        const base = (tx + ty) % 2 ? "#e4eaf1" : "#dde5ee";
        g.fillStyle = base;
        g.fillRect(x, y, 32, 32);
        g.fillStyle = "rgba(255,255,255,0.55)";
        g.fillRect(x, y, 32, 1);
        g.fillRect(x, y, 1, 32);
        g.fillStyle = "rgba(120,140,165,0.28)";
        g.fillRect(x, y + 31, 32, 1);
        g.fillRect(x + 31, y, 1, 32);
        for (let i = 0; i < 9; i++) {
          g.fillStyle = r() > 0.5 ? "rgba(140,160,185,0.25)" : "rgba(255,255,255,0.5)";
          g.fillRect(x + 2 + r() * 28, y + 2 + r() * 28, 0.9, 0.9);
        }
      }
  } else if (kind === "flow") {
    g.fillStyle = "#3a4358";
    g.fillRect(0, 0, S, S);
    for (let ty = 0; ty < 2; ty++)
      for (let tx = 0; tx < 2; tx++) {
        const x = tx * 32;
        const y = ty * 32;
        rr(g, x + 1, y + 1, 30, 30, 2);
        g.fillStyle = (tx + ty) % 2 ? "#414b62" : "#3d465c";
        g.fill();
        g.strokeStyle = "#2a3142";
        g.lineWidth = 1;
        g.stroke();
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++) {
            g.save();
            g.translate(x + 4 + i * 4.6, y + 4 + j * 4.6);
            g.rotate((i + j) % 2 ? 0.6 : -0.6);
            g.fillStyle = "rgba(255,255,255,0.07)";
            g.fillRect(-1.4, -0.4, 2.8, 0.8);
            g.restore();
          }
        for (const [cx, cy] of [[3.5, 3.5], [28.5, 3.5], [3.5, 28.5], [28.5, 28.5]] as const) {
          ell(g, x + cx, y + cy, 1, 1);
          g.fillStyle = "#59647e";
          g.fill();
        }
      }
  } else if (kind === "obs") {
    g.fillStyle = "#1b2350";
    g.fillRect(0, 0, S, S);
    for (let ty = 0; ty < 2; ty++)
      for (let tx = 0; tx < 2; tx++) {
        rr(g, tx * 32 + 1, ty * 32 + 1, 30, 30, 3);
        g.fillStyle = (tx + ty) % 2 ? "#1f2858" : "#1d2654";
        g.fill();
        g.strokeStyle = "rgba(120,140,255,0.16)";
        g.lineWidth = 0.8;
        g.stroke();
      }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = r() > 0.6 ? "rgba(178,141,255,0.5)" : "rgba(220,230,255,0.35)";
      g.fillRect(r() * S, r() * S, 0.9, 0.9);
    }
  } else if (kind === "stars") {
    g.fillStyle = "#0b1030";
    g.fillRect(0, 0, S, S);
    const stars: Array<[number, number]> = [];
    for (let i = 0; i < 60; i++) {
      const x = r() * S;
      const y = r() * S;
      stars.push([x, y]);
      const big = r() > 0.85;
      ell(g, x, y, big ? 1.1 : 0.5, big ? 1.1 : 0.5);
      g.fillStyle = big ? "#ffffff" : "rgba(200,215,255,0.7)";
      g.fill();
    }
    g.strokeStyle = "rgba(142,202,230,0.28)";
    g.lineWidth = 0.6;
    for (let i = 0; i < 12; i++) {
      const a = stars[i * 3]!;
      const b = stars[i * 3 + 1]!;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
    g.strokeStyle = "rgba(90,209,200,0.12)";
    for (let x = 0; x < S; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, S);
      g.stroke();
      g.beginPath();
      g.moveTo(0, x);
      g.lineTo(S, x);
      g.stroke();
    }
  } else {
    g.fillStyle = "#232a5e";
    g.fillRect(0, 0, S, S);
    g.strokeStyle = "rgba(242,193,78,0.22)";
    g.lineWidth = 1;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const cx = i * 32 + 16;
        const cy = j * 32 + 16;
        g.beginPath();
        g.moveTo(cx, cy - 10);
        g.lineTo(cx + 10, cy);
        g.lineTo(cx, cy + 10);
        g.lineTo(cx - 10, cy);
        g.closePath();
        g.stroke();
      }
  }
}

// ---------------------------------------------------------------- walls

const WALL: Record<Theme, { face: string; low: string; stripe: string; base: string; cap: string; capEdge: string }> = {
  lab: { face: "#eef3f7", low: "#d9e2eb", stripe: "#7fd6cf", base: "#93a5ba", cap: "#3b465e", capEdge: "#56627d" },
  flow: { face: "#4a5468", low: "#3f485b", stripe: "#f2c14e", base: "#2a3142", cap: "#232a39", capEdge: "#3a4357" },
  obs: { face: "#283266", low: "#222b58", stripe: "#b28dff", base: "#171d40", cap: "#141938", capEdge: "#2d3670" },
};

export function wallColors(theme: Theme) {
  return WALL[theme];
}

/** Repeating 32 × 64 wall-face tile. */
export function drawWallFace(g: G, theme: Theme): void {
  const c = WALL[theme];
  g.fillStyle = vgrad(g, 0, 64, [[0, shade(c.face, 0.04)], [0.6, c.face], [1, shade(c.face, -0.03)]]);
  g.fillRect(0, 0, 32, 64);
  g.fillStyle = c.low;
  g.fillRect(0, 40, 32, 18);
  g.fillStyle = c.stripe;
  g.fillRect(0, 36, 32, 3);
  g.fillStyle = shade(c.stripe, -0.25);
  g.fillRect(0, 39, 32, 1);
  g.fillStyle = c.base;
  g.fillRect(0, 58, 32, 6);
  g.fillStyle = "rgba(0,0,0,0.12)";
  g.fillRect(31, 0, 1, 58);
  g.fillStyle = "rgba(255,255,255,0.18)";
  g.fillRect(0, 0, 32, 1.5);
  if (theme === "flow") {
    for (const [x, y] of [[4, 6], [28, 6], [4, 30], [28, 30]]) {
      ell(g, x!, y!, 1, 1);
      g.fillStyle = "#6a7590";
      g.fill();
    }
    for (let x = 0; x < 32; x += 8) {
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x + 4, 64);
      g.lineTo(x + 8, 58);
      g.lineTo(x + 4, 58);
      g.closePath();
      g.fillStyle = "#f2c14e";
      g.fill();
    }
  }
  if (theme === "obs") {
    g.fillStyle = "rgba(178,141,255,0.08)";
    g.fillRect(2, 4, 28, 28);
  }
  // ambient-occlusion shadow where the wall meets the floor
  g.fillStyle = vgrad(g, 58, 64, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.12)"]]);
  g.fillRect(0, 58, 32, 6);
}

// ---------------------------------------------------------------- doors

/** Side door (in a vertical wall), 32 × len*32. */
export function drawSideDoor(g: G, len: number, open: boolean, theme: Theme): void {
  const H = len * 32;
  const c = WALL[theme];
  g.fillStyle = theme === "lab" ? "#cfd9e4" : "#353d50";
  g.fillRect(0, 0, 32, H);
  // frame posts
  for (const y of [0, H - 5]) {
    rr(g, 2, y, 28, 5, 1.2);
    fs(g, c.cap, INK, 0.7);
  }
  if (open) {
    rr(g, 6, 5, 20, H - 10, 1);
    g.fillStyle = theme === "lab" ? "#dfe6ee" : "#414b62";
    g.fill();
    for (let y = 8; y < H - 8; y += 6) line(g, [[8, y], [24, y]], "rgba(90,209,200,0.35)", 0.8);
    rr(g, 12, 1, 8, 3, 1);
    fs(g, "#7bd389", null);
    return;
  }
  rr(g, 4, 4, 24, H - 8, 1.6);
  fs(g, "#262c3c");
  g.save();
  rr(g, 5, 5, 22, H - 10, 1.4);
  g.clip();
  for (let y = -32; y < H + 32; y += 10) {
    g.beginPath();
    g.moveTo(4, y);
    g.lineTo(28, y + 14);
    g.lineTo(28, y + 19);
    g.lineTo(4, y + 5);
    g.closePath();
    g.fillStyle = "#f2c14e";
    g.fill();
  }
  g.restore();
  line(g, [[16, 5], [16, H - 5]], "#11151f", 1.4);
  rr(g, 12, 1, 8, 3, 1);
  fs(g, "#ff7a7a", null);
}

/** Door through a bottom wall: cap row + 2-row face of the room below, len*32 × 96. */
export function drawBottomDoor(g: G, len: number, open: boolean, theme: Theme): void {
  const W = len * 32;
  const c = WALL[theme];
  // passage floor
  g.fillStyle = theme === "lab" ? "#d3dce6" : "#3a4358";
  g.fillRect(0, 0, W, 96);
  for (let y = 4; y < 96; y += 8) line(g, [[4, y], [W - 4, y]], "rgba(0,0,0,0.12)", 0.8);
  // door frame on the face (rows 1-2)
  rr(g, 0, 30, 6, 66, 1.4);
  fs(g, c.cap, INK, 0.7);
  rr(g, W - 6, 30, 6, 66, 1.4);
  fs(g, c.cap, INK, 0.7);
  rr(g, 0, 28, W, 8, 2);
  fs(g, c.capEdge, INK, 0.7);
  if (open) {
    rr(g, W / 2 - 6, 30, 12, 3, 1.2);
    fs(g, "#7bd389", null);
    g.fillStyle = "rgba(90,209,200,0.18)";
    g.fillRect(6, 36, W - 12, 60);
    // arrow on the floor pointing down
    g.beginPath();
    g.moveTo(W / 2, 80);
    g.lineTo(W / 2 - 8, 68);
    g.lineTo(W / 2 + 8, 68);
    g.closePath();
    g.fillStyle = "rgba(90,209,200,0.5)";
    g.fill();
    return;
  }
  rr(g, 6, 36, W - 12, 60, 1);
  fs(g, "#262c3c");
  g.save();
  rr(g, 7, 37, W - 14, 58, 1);
  g.clip();
  for (let x = -64; x < W + 64; x += 12) {
    g.beginPath();
    g.moveTo(x, 96);
    g.lineTo(x + 6, 96);
    g.lineTo(x + 36, 36);
    g.lineTo(x + 30, 36);
    g.closePath();
    g.fillStyle = "#f2c14e";
    g.fill();
  }
  g.restore();
  line(g, [[W / 2, 37], [W / 2, 95]], "#11151f", 1.6);
  rr(g, W / 2 - 6, 30, 12, 3, 1.2);
  fs(g, "#ff7a7a", null);
  // the cap row above shows a closed hatch
  rr(g, 4, 6, W - 8, 18, 3);
  fs(g, "#2a3142", INK, 0.8);
  for (let x = 8; x < W - 8; x += 8) line(g, [[x, 9], [x, 21]], "#3e475c", 1);
}

// ---------------------------------------------------------------- wall decorations (w*32 × 64)

function windowSpace(g: G, W: number, earth: boolean): void {
  rr(g, 3, 6, W - 6, 42, 8);
  fs(g, "#5a6780");
  rr(g, 6, 9, W - 12, 36, 6);
  const sky = g.createLinearGradient(0, 9, 0, 45);
  sky.addColorStop(0, "#050a1f");
  sky.addColorStop(1, "#141f4a");
  g.fillStyle = sky;
  g.fill();
  g.save();
  rr(g, 6, 9, W - 12, 36, 6);
  g.clip();
  const r = rng(W * 7 + (earth ? 3 : 1));
  for (let i = 0; i < W / 3; i++) {
    ell(g, 6 + r() * (W - 12), 9 + r() * 36, r() > 0.9 ? 0.9 : 0.45, r() > 0.9 ? 0.9 : 0.45);
    g.fillStyle = "#ffffff";
    g.fill();
  }
  if (earth) {
    const cx = W * 0.62;
    const pl = g.createRadialGradient(cx - 10, 60, 6, cx, 76, 60);
    pl.addColorStop(0, "#7fd0ff");
    pl.addColorStop(0.5, "#2b6cb0");
    pl.addColorStop(1, "#0d2a55");
    ell(g, cx, 82, 58, 44);
    g.fillStyle = pl;
    g.fill();
    for (const [dx, dy, rx] of [[-20, 46, 12], [6, 50, 9], [24, 44, 7]] as const) {
      ell(g, cx + dx, dy, rx, rx * 0.4);
      g.fillStyle = "rgba(90,180,110,0.85)";
      g.fill();
    }
    ell(g, cx, 82, 59, 45);
    g.strokeStyle = "rgba(160,220,255,0.6)";
    g.lineWidth = 2;
    g.stroke();
  } else {
    const p = g.createRadialGradient(W - 14, 16, 1, W - 14, 18, 8);
    p.addColorStop(0, "#ffd9a8");
    p.addColorStop(1, "#b5543c");
    ell(g, W - 16, 18, 4.4, 4.4);
    g.fillStyle = p;
    g.fill();
  }
  g.restore();
  g.save();
  g.globalAlpha = 0.18;
  line(g, [[12, 40], [26, 12]], "#ffffff", 4);
  g.restore();
  rr(g, 3, 47, W - 6, 4, 2);
  fs(g, "#7d8aa3");
}

function poster(g: G, W: number, draw: (g: G, x: number, y: number, w: number, h: number) => void, bg = "#fbfaf5"): void {
  rr(g, 5, 6, W - 10, 32, 1.6);
  fs(g, bg);
  draw(g, 5, 6, W - 10, 32);
  ell(g, W / 2, 7.4, 1, 1);
  fs(g, "#e05a5a", null);
}

export function drawWallDecor(g: G, kind: WallDecorKind, W: number): void {
  switch (kind) {
    case "board":
      return drawBoard(g, W);
    case "window":
      return windowSpace(g, W, false);
    case "window_earth":
      return windowSpace(g, W, true);
    case "airlock": {
      const cx = W / 2;
      for (let x = 2; x < W - 2; x += 8) {
        g.beginPath();
        g.moveTo(x, 62);
        g.lineTo(x + 4, 62);
        g.lineTo(x + 8, 56);
        g.lineTo(x + 4, 56);
        g.closePath();
        g.fillStyle = "#f2c14e";
        g.fill();
      }
      ell(g, cx, 30, 26, 26);
      fs(g, vgrad(g, 4, 56, [[0, "#9aa8bc"], [1, "#6b7a92"]]));
      ell(g, cx, 30, 20, 20);
      fs(g, vgrad(g, 10, 50, [[0, "#c9d3df"], [1, "#9aa8bc"]]));
      for (let a = 0; a < 8; a++) {
        const t = (a / 8) * Math.PI * 2;
        ell(g, cx + Math.cos(t) * 23, 30 + Math.sin(t) * 23, 1.3, 1.3);
        fs(g, "#4a5570", null);
      }
      ell(g, cx, 26, 8, 8);
      fs(g, "#0b1230", INK, 1.2);
      ell(g, cx + 2, 24, 0.8, 0.8);
      g.fillStyle = "#ffffff";
      g.fill();
      ell(g, cx - 3, 28, 0.5, 0.5);
      g.fill();
      gloss(g, cx - 5, 21, 4, 1.6, 0.4);
      rr(g, cx - 10, 40, 20, 4, 2);
      fs(g, "#4a5570");
      rr(g, W - 12, 8, 8, 5, 1.4);
      fs(g, "#7bd389", INK, 0.6);
      return;
    }
    case "poster_dogma":
      return poster(g, W, (gg, x, y, w) => {
        // DNA → RNA → protein
        for (let i = 0; i < 4; i++) {
          const yy = y + 5 + i * 1.6;
          line(gg, [[x + 3, yy + Math.sin(i) * 0.5], [x + 9, yy + Math.cos(i) * 0.5]], i % 2 ? "#2b6cb0" : "#e05a5a", 0.9);
        }
        gg.beginPath();
        gg.moveTo(x + 3, y + 14);
        for (let i = 0; i <= 8; i++) gg.lineTo(x + 3 + i * 0.9 * 2, y + 14 + Math.sin(i * 1.4) * 1.4);
        gg.strokeStyle = "#7bd389";
        gg.lineWidth = 1;
        gg.stroke();
        for (const [dx, dy, c] of [[w - 8, y + 22, "#b28dff"], [w - 4, y + 25, "#ffd166"], [w - 10, y + 26, "#ff8c69"]] as const) {
          ell(gg, x + dx, dy, 2.4, 2.4);
          fs(gg, c, INK, 0.5);
        }
        line(gg, [[x + 12, y + 7], [x + 14, y + 11]], "#9aa6b6", 0.7);
        line(gg, [[x + 15, y + 16], [x + 16, y + 20]], "#9aa6b6", 0.7);
      });
    case "poster_pcr":
      return poster(g, W, (gg, x, y, w, h) => {
        gg.beginPath();
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          const v = 1 / (1 + Math.exp(-12 * (t - 0.55)));
          const px = x + 3 + t * (w - 6);
          const py = y + h - 4 - v * (h - 10);
          if (i === 0) gg.moveTo(px, py);
          else gg.lineTo(px, py);
        }
        gg.strokeStyle = "#ff8c69";
        gg.lineWidth = 1.2;
        gg.stroke();
        line(gg, [[x + 3, y + 4], [x + 3, y + h - 3], [x + w - 3, y + h - 3]], "#5a6780", 0.7);
      });
    case "poster_safety":
      return poster(g, W, (gg, x, y, w) => {
        ell(gg, x + w / 2, y + 12, 7, 7);
        fs(gg, "#2b6cb0", null);
        for (const sx of [-1, 1]) {
          rr(gg, x + w / 2 + sx * 3 - 2.2, y + 10.2, 4.4, 3.4, 1.4);
          fs(gg, "#bfe9f2", INK, 0.5);
        }
        rr(gg, x + 3, y + 23, w - 6, 3, 1);
        gg.fillStyle = "#2b6cb0";
        gg.fill();
      });
    case "clock":
      ell(g, W / 2, 20, 10, 10);
      fs(g, "#ffffff", INK, 1.4);
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        line(g, [[W / 2 + Math.cos(t) * 7.6, 20 + Math.sin(t) * 7.6], [W / 2 + Math.cos(t) * 8.6, 20 + Math.sin(t) * 8.6]], INK, 0.7);
      }
      line(g, [[W / 2, 20], [W / 2 + 4, 17]], INK, 1.2);
      line(g, [[W / 2, 20], [W / 2 - 1, 13.4]], INK, 0.8);
      return;
    case "eyewash":
      rr(g, 6, 6, W - 12, 22, 2);
      fs(g, "#2f9e5b");
      ell(g, W / 2, 15, 6, 3.4);
      fs(g, "#ffffff", null);
      ell(g, W / 2, 15, 2, 2);
      fs(g, "#2f9e5b", null);
      for (const dx of [-5, 0, 5]) line(g, [[W / 2 + dx, 20], [W / 2 + dx * 1.3, 25]], "#ffffff", 0.9);
      return;
    case "pipes":
      for (const [y, c, r] of [[14, "#7a869f", 3.4], [24, "#5ad1c8", 2.2], [32, "#8d6e4e", 3]] as const) {
        rr(g, 0, y - r, W, r * 2, r);
        fs(g, c === "#5ad1c8" ? rgba(c, 0.9) : c, INK, 0.8);
        if (c === "#5ad1c8") {
          rr(g, 0, y - r - 2, W, r * 2 + 4, r + 2);
          g.fillStyle = "rgba(90,209,200,0.15)";
          g.fill();
        }
        for (let x = 20; x < W; x += 48) {
          rr(g, x, y - r - 1.6, 5, r * 2 + 3.2, 1);
          fs(g, shade(c, -0.25), INK, 0.6);
        }
      }
      for (let x = 34; x < W; x += 96) {
        ell(g, x, 14, 4, 4);
        fs(g, "#e05a5a", INK, 0.8);
      }
      return;
    case "vault": {
      rr(g, 4, 2, W - 8, 56, 4);
      fs(g, vgrad(g, 2, 58, [[0, "#8d9bb2"], [1, "#5a6780"]]));
      ell(g, W / 2, 28, 18, 18);
      fs(g, "#c3ccd7");
      for (let a = 0; a < 6; a++) {
        const t = (a / 6) * Math.PI * 2;
        line(g, [[W / 2, 28], [W / 2 + Math.cos(t) * 12, 28 + Math.sin(t) * 12]], "#4a5570", 2);
      }
      ell(g, W / 2, 28, 4, 4);
      fs(g, "#f2c14e");
      return;
    }
    case "dome_window": {
      rr(g, 2, 2, W - 4, 56, [28, 28, 4, 4]);
      fs(g, "#2a3142");
      rr(g, 6, 6, W - 12, 50, [24, 24, 3, 3]);
      g.fillStyle = vgrad(g, 6, 56, [[0, "#050a1f"], [1, "#1b2a5c"]]);
      g.fill();
      g.save();
      rr(g, 6, 6, W - 12, 50, [24, 24, 3, 3]);
      g.clip();
      const r = rng(5);
      for (let i = 0; i < 40; i++) {
        ell(g, 6 + r() * (W - 12), 6 + r() * 34, 0.5, 0.5);
        g.fillStyle = "#ffffff";
        g.fill();
      }
      // "quality mountains" silhouette: high on the left, a gentle slope at the right
      g.beginPath();
      g.moveTo(6, 56);
      const pts = 14;
      for (let i = 0; i <= pts; i++) {
        const t = i / pts;
        const hgt = 34 - t * t * 16 + Math.sin(i * 2.1) * 2.6;
        g.lineTo(6 + t * (W - 12), 56 - hgt + 10);
      }
      g.lineTo(W - 6, 56);
      g.closePath();
      g.fillStyle = "#2f7f6f";
      g.fill();
      g.restore();
      return;
    }
    case "star_chart": {
      rr(g, 4, 4, W - 8, 46, 3);
      fs(g, "#0b1030", "#8ecae6", 1.2);
      const r = rng(9);
      const pts: Array<[number, number]> = [];
      for (let i = 0; i < 14; i++) pts.push([8 + r() * (W - 16), 8 + r() * 38]);
      g.strokeStyle = "rgba(142,202,230,0.7)";
      g.lineWidth = 0.7;
      g.beginPath();
      pts.slice(0, 7).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      for (const [x, y] of pts) {
        ell(g, x, y, 1, 1);
        g.fillStyle = "#ffffff";
        g.fill();
      }
      return;
    }
    case "fish_ladder": {
      for (let i = 0; i < 4; i++) {
        const x = 6 + i * ((W - 12) / 4);
        const y = 14 + i * 9;
        rr(g, x, y, (W - 12) / 4 + 2, 64 - y, 1);
        fs(g, "#7a869f");
        rr(g, x + 2, y - 3, (W - 12) / 4 - 2, 4, 1);
        g.fillStyle = "#6ec6ff";
        g.fill();
      }
      for (const [x, y] of [[20, 20], [60, 34]] as const) {
        g.save();
        g.translate(x, y);
        g.rotate(-0.6);
        g.beginPath();
        g.moveTo(-6, 0);
        g.quadraticCurveTo(0, -3.4, 5, 0);
        g.quadraticCurveTo(0, 3.4, -6, 0);
        fs(g, "#ff9f8a", "#a8433a", 0.7);
        g.restore();
      }
      return;
    }
    case "gate_arch": {
      g.beginPath();
      g.moveTo(8, 64);
      g.lineTo(8, 22);
      g.quadraticCurveTo(W / 2, -10, W - 8, 22);
      g.lineTo(W - 8, 64);
      g.lineTo(W - 22, 64);
      g.lineTo(W - 22, 26);
      g.quadraticCurveTo(W / 2, 4, 22, 26);
      g.lineTo(22, 64);
      g.closePath();
      fs(g, vgrad(g, 0, 64, [[0, "#ffd166"], [1, "#c08a1e"]]));
      g.save();
      g.globalAlpha = 0.25;
      g.fillStyle = "#ffd166";
      g.fillRect(22, 26, W - 44, 38);
      g.restore();
      digits(g, "padj < 0.05", W / 2, 16, 5.4, "#3a2a08");
      return;
    }
  }
}

// ---------------------------------------------------------------- floor decals

export function drawDecal(g: G, kind: DecalKind, W: number, D: number): void {
  switch (kind) {
    case "pad": {
      ell(g, W / 2, D / 2, W / 2 - 4, D / 2 - 8);
      fs(g, "rgba(90,209,200,0.12)", "rgba(90,209,200,0.6)", 1.4);
      ell(g, W / 2, D / 2, W / 2 - 14, D / 2 - 18);
      g.strokeStyle = "rgba(90,209,200,0.45)";
      g.lineWidth = 1;
      g.setLineDash([4, 3]);
      g.stroke();
      g.setLineDash([]);
      return;
    }
    case "hazard_box": {
      g.save();
      g.beginPath();
      g.rect(1, 1, W - 2, D - 2);
      g.rect(6, 6, W - 12, D - 12);
      g.clip("evenodd");
      for (let x = -D; x < W + D; x += 10) {
        g.beginPath();
        g.moveTo(x, D);
        g.lineTo(x + 5, D);
        g.lineTo(x + 5 + D, 0);
        g.lineTo(x + D, 0);
        g.closePath();
        g.fillStyle = "rgba(242,193,78,0.85)";
        g.fill();
      }
      g.restore();
      return;
    }
    case "rug_round":
      ell(g, W / 2, D / 2, W / 2 - 2, D / 2 - 2);
      fs(g, "rgba(110,198,255,0.22)", "rgba(110,198,255,0.55)", 2);
      ell(g, W / 2, D / 2, W / 2 - 10, D / 2 - 10);
      g.strokeStyle = "rgba(110,198,255,0.4)";
      g.lineWidth = 1.2;
      g.stroke();
      return;
    case "dais":
      for (let i = 0; i < 3; i++) {
        ell(g, W / 2, D / 2, W / 2 - 2 - i * 9, D / 2 - 6 - i * 7);
        g.strokeStyle = `rgba(178,141,255,${0.75 - i * 0.2})`;
        g.lineWidth = 1.6;
        g.stroke();
      }
      ell(g, W / 2, D / 2, W / 2 - 2, D / 2 - 6);
      g.fillStyle = "rgba(178,141,255,0.12)";
      g.fill();
      return;
    case "holo_pad": {
      ell(g, W / 2, D / 2 + 6, W / 2 - 6, D / 2 - 10);
      fs(g, "#2a3142", "#5ad1c8", 1.4);
      ell(g, W / 2, D / 2 + 6, W / 2 - 16, D / 2 - 16);
      g.fillStyle = "rgba(90,209,200,0.45)";
      g.fill();
      return;
    }
  }
}

// ---------------------------------------------------------------- background & markers

export function drawStarfield(g: G, S: number): void {
  g.fillStyle = "#050812";
  g.fillRect(0, 0, S, S);
  const r = rng(42);
  for (let i = 0; i < 90; i++) {
    const big = r() > 0.92;
    ell(g, r() * S, r() * S, big ? 1 : 0.5, big ? 1 : 0.5);
    g.fillStyle = big ? "#ffffff" : r() > 0.5 ? "rgba(170,190,255,0.8)" : "rgba(255,255,255,0.55)";
    g.fill();
  }
}

/** Golden "next objective" marker (diamond with a chevron). */
export function drawMarker(g: G): void {
  const glow = g.createRadialGradient(10, 10, 0, 10, 10, 10);
  glow.addColorStop(0, "rgba(255,214,102,0.7)");
  glow.addColorStop(1, "rgba(255,214,102,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 20, 20);
  g.beginPath();
  g.moveTo(10, 2);
  g.lineTo(16, 9);
  g.lineTo(10, 18);
  g.lineTo(4, 9);
  g.closePath();
  fs(g, vgrad(g, 2, 18, [[0, "#ffe9a8"], [1, "#f2b33d"]]), "#7a5208", 1);
  line(g, [[10, 5], [13, 9]], "rgba(255,255,255,0.8)", 1);
}

/** Screen-edge pointer toward an off-screen objective (points right; rotated at runtime). */
export function drawArrow(g: G): void {
  ell(g, 12, 13, 10, 10);
  g.fillStyle = "rgba(0,0,0,0.3)";
  g.fill();
  ell(g, 12, 12, 10, 10);
  fs(g, vgrad(g, 2, 22, [[0, "#ffe9a8"], [1, "#f2b33d"]]), "#ffffff", 1.4);
  g.beginPath();
  g.moveTo(18, 12);
  g.lineTo(9, 6.2);
  g.lineTo(11, 12);
  g.lineTo(9, 17.8);
  g.closePath();
  fs(g, "#3a2a08", null);
}

/** Pulsing floor ring under the station you can use. */
export function drawRing(g: G, W: number, D: number): void {
  ell(g, W / 2, D / 2, W / 2 - 2, D / 2 - 2);
  g.strokeStyle = "rgba(255,214,102,0.95)";
  g.lineWidth = 1.6;
  g.stroke();
  ell(g, W / 2, D / 2, W / 2 - 5, D / 2 - 4);
  g.fillStyle = "rgba(255,214,102,0.18)";
  g.fill();
}

/** Rounded name tag (text comes from content). */
export function drawTag(g: G, text: string, W: number, H: number, accent: string): void {
  rr(g, 0.5, 0.5, W - 1, H - 1, H / 2);
  fs(g, "rgba(14,20,40,0.82)", rgba(accent, 0.9), 0.8);
  g.font = `600 ${H * 0.58}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#f2f5ff";
  g.fillText(text, W / 2, H / 2 + 0.3);
}

export function measureTag(g: G, text: string, H: number): number {
  g.font = `600 ${H * 0.58}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  return Math.ceil(g.measureText(text).width + H * 0.9);
}

// ---------------------------------------------------------------- wall-mounted stations

/** The Allocation Board: a whiteboard with the 8 tubes sketched in two kits. */
export function drawBoard(g: G, W: number): void {
  rr(g, 2, 4, W - 4, 46, 2);
  fs(g, "#c3ccd7");
  rr(g, 5, 7, W - 10, 40, 1);
  fs(g, "#fbfdff");
  // two kits, four tubes each (marker sketch)
  const colors = ["#2b6cb0", "#e0622e"];
  for (let k = 0; k < 2; k++) {
    const x0 = 12 + k * ((W - 20) / 2);
    rr(g, x0 - 3, 11, (W - 20) / 2 - 8, 30, 3);
    g.strokeStyle = colors[k]!;
    g.lineWidth = 1;
    g.setLineDash([3, 2]);
    g.stroke();
    g.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      const tx = x0 + 4 + i * 11;
      g.beginPath();
      g.moveTo(tx, 18);
      g.lineTo(tx, 30);
      g.quadraticCurveTo(tx + 2.5, 35, tx + 5, 30);
      g.lineTo(tx + 5, 18);
      g.strokeStyle = colors[k]!;
      g.lineWidth = 1.1;
      g.stroke();
      line(g, [[tx - 1, 18], [tx + 6, 18]], colors[k]!, 1.1);
    }
  }
  line(g, [[W / 2 - 6, 26], [W / 2 + 6, 26]], "#3f9a5c", 1);
  line(g, [[W / 2 + 3, 23], [W / 2 + 6, 26], [W / 2 + 3, 29]], "#3f9a5c", 1);
  rr(g, 10, 50, W - 20, 3, 1);
  fs(g, "#9aa6b6");
  for (const [x, c] of [[W / 2 - 10, "#2b6cb0"], [W / 2, "#e0622e"], [W / 2 + 10, "#3f9a5c"]] as const) {
    rr(g, x, 48.6, 7, 2, 1);
    fs(g, c, INK, 0.4);
  }
}

/** The MultiQC wall: a big display of small QC panels. */
export function drawScreenWall(g: G, W: number, frame: number): void {
  rr(g, 2, 2, W - 4, 56, 3);
  fs(g, "#151a33");
  const cols = 4;
  const pw = (W - 12) / cols;
  for (let i = 0; i < cols * 2; i++) {
    const x = 6 + (i % cols) * pw;
    const y = 6 + Math.floor(i / cols) * 25;
    rr(g, x, y, pw - 4, 22, 1.4);
    fs(g, "#0b1028", "#2d3670", 0.7);
    const t = i % 4;
    if (t === 0) {
      for (let b = 0; b < 8; b++) {
        const h = 6 + ((b * 7 + i) % 9);
        g.fillStyle = b === (frame % 8) ? "#ffd166" : "#5ad1c8";
        g.fillRect(x + 4 + b * ((pw - 12) / 8), y + 19 - h, (pw - 16) / 8, h);
      }
    } else if (t === 1) {
      g.beginPath();
      for (let k = 0; k <= 20; k++) {
        const px = x + 3 + (k / 20) * (pw - 10);
        const py = y + 5 + (k / 20) ** 2 * 6 + Math.sin(k + frame) * 0.4;
        if (k) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.strokeStyle = "#7bd389";
      g.lineWidth = 0.9;
      g.stroke();
    } else if (t === 2) {
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 4; b++) {
          g.fillStyle = `rgba(178,141,255,${0.2 + (((a * 3 + b * 5) % 7) / 7) * 0.8})`;
          g.fillRect(x + 4 + a * ((pw - 10) / 6), y + 3 + b * 4.2, (pw - 12) / 6, 3.6);
        }
    } else {
      for (let k = 0; k < 8; k++) {
        ell(g, x + 6 + ((k * 13) % (pw - 14)), y + 5 + ((k * 7) % 13), 1.3, 1.3);
        g.fillStyle = k % 2 ? "#6ec6ff" : "#ff9f68";
        g.fill();
      }
    }
  }
}

/** The volcano viewer: a screen with a volcano plot. */
export function drawVolcanoScreen(g: G, W: number): void {
  rr(g, 2, 3, W - 4, 52, 3);
  fs(g, "#151a33");
  rr(g, 6, 7, W - 12, 44, 2);
  fs(g, "#0b1028", null);
  const r = rng(77);
  for (let i = 0; i < 140; i++) {
    const lfc = (r() + r() + r() - 1.5) * 2.4;
    const sig = Math.abs(lfc) * (0.6 + r() * 0.8) + r() * 0.4;
    const x = W / 2 + lfc * ((W - 20) / 9);
    const y = 48 - Math.min(38, sig * 9);
    const hit = Math.abs(lfc) > 1 && sig > 1.3;
    ell(g, x, y, 0.9, 0.9);
    g.fillStyle = hit ? (lfc > 0 ? "#ff9f68" : "#6ec6ff") : "rgba(200,210,235,0.45)";
    g.fill();
  }
  line(g, [[8, 36], [W - 8, 36]], "rgba(255,255,255,0.25)", 0.5);
}
