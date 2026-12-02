/**
 * The class slides of the Lab Notebook (ADR-0030): the explanations of the stations, in the order of the path, as
 * slides. A guide's slide pages are kept as they are; a Magic Microscope scene becomes a few stills (`sceneStills`),
 * each with the captions of the steps it pictures. Every guide, scene and manual appears once, where it is first met.
 *
 * Pure: it reads the content bundle and the trainee's progress only, so it is tested without a browser.
 */
import { sceneStills, type ContentBundle, type Manual, type SceneId, type Text } from "@ttt/shared";
import type { ManualSlidePart } from "../Manual";

export type HandoutSlide =
  /** Page `page` (0-based) of a guide: a slide page (scene pages become stills). */
  | { kind: "page"; guide: string; page: number }
  /** The picture at the end of step `at` (1-based) of a scene of `of` steps, with the steps it explains (0-based). */
  | { kind: "still"; scene: SceneId; at: number; steps: number[]; of: number; guide?: string }
  /** A manual; a long one is on two slides, `part` 1 and 2, each with its options `[from, to)` (`manualSplit`). */
  | { kind: "manual"; manual: string; advanced?: true; part?: ManualSlidePart };

export interface HandoutSection {
  /** A sequence id, the id of a scene that no station shows, or "manuals". */
  id: string;
  title: Text;
  slides: HandoutSlide[];
}

export interface HandoutProgress {
  checkpoints: readonly string[];
  /** The expedition has started (a checkpoint or a part done): the stations without a checkpoint are open. */
  started: boolean;
  /** The Station Director: every station, whatever their own progress. */
  all: boolean;
}

export interface Handout {
  sections: HandoutSection[];
  /** Stations with explanations: those in the slides, and all of them. */
  stations: { shown: number; total: number };
}

/** A scene that no station shows and that waits for a checkpoint (the overview names the genes the Volcano reveals). */
const SCENE_WAITS_FOR: Partial<Record<string, string>> = { overview: "volcano" };

/**
 * Lines a manual fills on one slide before its text gets too small to read (below CSS zoom 0.8 on the 1280-px-wide
 * check of e2e/class-slides.spec.ts): an option, a command line, an example line or a note each count as one.
 */
const MANUAL_LINES_PER_SLIDE = 11;

/**
 * Where a long manual goes on to a second slide: the number of options on the first, which also has the summary and
 * the command; the second has the other options, the examples and the notes. The two hold about as many lines.
 * Undefined: the manual fits one slide.
 */
export function manualSplit(m: Pick<Manual, "examples" | "notes" | "options" | "synopsis">): number | undefined {
  const tail = m.examples.join("\n").split("\n").length + m.notes.length;
  if (m.options.length + m.synopsis.length + tail <= MANUAL_LINES_PER_SLIDE) return undefined;
  const head = m.synopsis.length + 2; // the summary takes about two lines
  return Math.min(m.options.length, Math.max(1, Math.ceil((m.options.length + tail - head) / 2)));
}

export function buildHandout(c: ContentBundle, p: HandoutProgress): Handout {
  const seen = { guides: new Set<string>(), scenes: new Set<string>(), manuals: new Set<string>() };
  /** Every scene some station shows, open or not (`seen` forgets those of the stations not reached yet). */
  const atStations = new Set<string>();
  const manuals: HandoutSlide[] = [];
  const sceneSlides = (scene: SceneId, guide?: string): HandoutSlide[] => {
    const meta = c.microscope.find((m) => m.id === scene);
    atStations.add(scene);
    if (!meta || seen.scenes.has(scene)) return [];
    seen.scenes.add(scene);
    return sceneStills(meta).map((s) => ({ kind: "still", scene, at: s.at, steps: s.steps, of: meta.steps.length, ...(guide ? { guide } : {}) }));
  };
  const guideSlides = (id: string | undefined): HandoutSlide[] => {
    const g = c.guides.find((x) => x.id === id);
    if (!g || seen.guides.has(g.id)) return [];
    seen.guides.add(g.id);
    return g.pages.flatMap((pg, k): HandoutSlide[] => (pg.type === "scene" ? sceneSlides(pg.scene, g.id) : [{ kind: "page", guide: g.id, page: k }]));
  };

  const sections: HandoutSection[] = [];
  for (const seq of c.sequences) {
    const open = p.all || (seq.completes ? p.checkpoints.includes(seq.completes) : p.started);
    // a station not reached yet leaves what it would show to a later station that shows it again
    const snapshot = { guides: new Set(seen.guides), scenes: new Set(seen.scenes), manuals: new Set(seen.manuals), n: manuals.length };
    const slides: HandoutSlide[] = [];
    for (const st of seq.steps) {
      if (st.type === "microscope") slides.push(...sceneSlides(st.scene));
      if (st.type === "guide") slides.push(...guideSlides(st.guide));
      if (st.type !== "terminal") continue;
      const con = c.terminal.find((x) => x.id === st.console);
      if (!con) continue;
      slides.push(...guideSlides(con.guide));
      for (const task of con.tasks) if (typeof task === "object" && "match" in task) slides.push(...guideSlides(task.guide));
      for (const d of con.deeper) slides.push(...guideSlides(d));
      for (const m of con.manuals)
        if (!seen.manuals.has(m)) {
          seen.manuals.add(m);
          const meta = c.manuals.find((x) => x.id === m);
          if (!meta) continue;
          const appendManual = (section: Parameters<typeof manualSplit>[0], advanced?: true) => {
            const slide = { kind: "manual" as const, manual: m, ...(advanced ? { advanced } : {}) };
            const k = manualSplit(section);
            if (k === undefined) manuals.push(slide);
            else
              manuals.push(
                { ...slide, part: { no: 1, options: [0, k] } },
                { ...slide, part: { no: 2, options: [k, section.options.length] } },
              );
          };
          appendManual(meta);
          if (meta.advanced) appendManual(meta.advanced, true);
        }
    }
    if (open) {
      if (slides.length > 0) sections.push({ id: seq.id, title: seq.title, slides });
    } else {
      seen.guides = snapshot.guides;
      seen.scenes = snapshot.scenes;
      seen.manuals = snapshot.manuals;
      manuals.length = snapshot.n;
    }
  }
  const stations = sections.length;
  // scenes that no station shows (the overview): open as on the Notebook's Microscope shelf
  for (const m of c.microscope) {
    const wait = SCENE_WAITS_FOR[m.id];
    const open = p.all || (wait !== undefined ? p.checkpoints.includes(wait) : p.started);
    if (open && !atStations.has(m.id)) sections.push({ id: m.id, title: m.title, slides: sceneSlides(m.id) });
  }
  const title = c.ui["slides_manuals"];
  if (title === undefined) throw new Error('ui.yaml has no text "slides_manuals"');
  if (manuals.length > 0) sections.push({ id: "manuals", title, slides: manuals });
  const total = p.all ? stations : buildHandout(c, { ...p, all: true }).stations.total;
  return { sections, stations: { shown: stations, total } };
}

/** The slides in order, numbered from 2 (the cover is page 1). */
export function handoutPages(h: Handout): Array<{ no: number; section: HandoutSection; slide: HandoutSlide }> {
  let no = 1;
  return h.sections.flatMap((section) => section.slides.map((slide) => ({ no: ++no, section, slide })));
}
