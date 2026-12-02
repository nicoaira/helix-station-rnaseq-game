/**
 * One still of a Magic Microscope scene for the class slides (ADR-0030): the scene's own drawing and timeline, paused at
 * the end of step `at` (1-based) — the same picture the viewer shows at that step with reduced motion.
 */
import { useEffect, useId, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { t, type SceneId } from "@ttt/shared";
import { SCENES, uiText } from "../../content";
import { SCENE_DEFS } from "../steps/microscope";
import { VH, VW } from "../steps/microscope/kit";

/**
 * Give every `id` inside `svg` a suffix and point its references (`url(#…)`, `href="#…"`) at the new names. Several
 * stills of one scene share a page, and a reference to an id resolves to the first element in the whole document with
 * it: the PCR scene's clip paths would then follow another still's timeline. Returns the undo.
 */
export function isolateSvgIds(svg: SVGSVGElement, suffix: string): () => void {
  const named = [...svg.querySelectorAll("[id]")];
  if (!named.length) return () => {};
  const map = new Map(named.map((el) => [el.id, `${el.id}--${suffix}`]));
  const changes: Array<{ el: Element; name: string; old: string }> = [];
  const rename = (v: string) => v.replace(/url\(#([^)]+)\)/g, (m, id: string) => (map.has(id) ? `url(#${map.get(id)})` : m)).replace(/^#(.+)$/, (m, id: string) => (map.has(id) ? `#${map.get(id)}` : m));
  for (const el of [svg, ...svg.querySelectorAll("*")])
    for (const a of [...el.attributes]) {
      const next = a.name === "id" ? (map.get(a.value) ?? a.value) : a.value.includes("#") ? rename(a.value) : a.value;
      if (next === a.value) continue;
      changes.push({ el, name: a.name, old: a.value });
      el.setAttribute(a.name, next);
    }
  return () => {
    for (const c of changes) c.el.setAttribute(c.name, c.old);
  };
}

/**
 * Take the text this still does not show (opacity 0 at this step, its own or an ancestor's) out of the page: invisible
 * text is still printed into the PDF's text layer, so search, copy and screen readers would find labels of other
 * steps ("Blocked" before the drug binds). Returns the undo.
 */
export function dropHiddenText(svg: SVGSVGElement): () => void {
  const shown = (el: Element | null): boolean => {
    for (let e = el; e && e !== svg.parentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.01) return false;
    }
    return true;
  };
  const dropped = [...svg.querySelectorAll<SVGTextElement>("text")].filter((el) => !shown(el));
  for (const el of dropped) el.style.setProperty("display", "none");
  return () => {
    for (const el of dropped) el.style.removeProperty("display");
  };
}

export function SceneStill({ scene, at }: { scene: SceneId; at: number }) {
  const meta = SCENES.get(scene)!;
  const def = SCENE_DEFS[scene];
  const n = meta.steps.length;
  const svg = useRef<SVGSVGElement>(null);
  const suffix = useId().replace(/[^a-zA-Z0-9]/g, "");
  const L = useMemo(() => (key: string, fallback: string) => (meta.labels?.[key] !== undefined ? t(meta.labels[key]) : fallback), [meta]);
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    let undoIds = () => {};
    let undoText = () => {};
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el);
      const tl = gsap.timeline({ paused: true });
      def.build(tl, q);
      tl.addLabel(`s${n}`);
      tl.seek(`s${at}`, false); // false: run the callbacks on the way (counters), as the viewer does when it jumps
      undoIds = isolateSvgIds(el, suffix);
      undoText = dropHiddenText(el);
    }, el);
    return () => {
      undoText();
      undoIds();
      ctx.revert();
    };
  }, [def, n, at, suffix]);
  return (
    <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`${t(meta.title)}: ${uiText("slides_still", { at, of: n })}`} data-testid={`still-${scene}-${at}`}>
      {def.render(L)}
    </svg>
  );
}
