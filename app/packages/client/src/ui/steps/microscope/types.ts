import type { ReactElement } from "react";
import type { gsap } from "gsap";

/** Scoped selector over the scene's SVG. */
export type Q = (sel: string) => Element[];
/** Label lookup: content text for `key`, or the English fallback. */
export type L = (key: string, fallback: string) => string;

export interface LegendItem {
  color: string;
  label: string;
}

/**
 * A Magic Microscope scene. `build` must add one timeline label per caption
 * step, "s0" … "s{n-1}", each followed by that step's tweens; the component
 * adds the final label.
 */
export interface SceneDef {
  render: (L: L) => ReactElement;
  build: (tl: gsap.core.Timeline, q: Q) => void;
  legend?: (L: L) => LegendItem[];
}
