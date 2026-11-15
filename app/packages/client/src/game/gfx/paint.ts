/**
 * Canvas helpers left after the pixel-art pass (ADR-0011). World art is
 * painted with `pixel.ts`; a 2D canvas is only used for text (name tags),
 * which is drawn at screen resolution.
 */
import { PX } from "./pixel";

export type G = CanvasRenderingContext2D;

/** Texture pixels per world unit of the pixel-art textures (1 art pixel = PX world units). */
const RES = 1 / PX;
export const getRes = (): number => RES;

/** A canvas of w × h world units drawn at `res` pixels per world unit (the context is pre-scaled). */
export function makeCanvas(w: number, h: number, res: number): [HTMLCanvasElement, G] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * res));
  c.height = Math.max(1, Math.ceil(h * res));
  const g = c.getContext("2d")!;
  g.scale(res, res);
  return [c, g];
}
