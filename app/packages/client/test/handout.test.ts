/**
 * The class slides of the Lab Notebook (ADR-0030, ui/handout/deck.ts): which explanations a trainee gets for their
 * progress, in which order, and that the whole course has every guide page, scene caption and manual exactly once.
 */
import { describe, expect, it } from "vitest";
import { CHECKPOINTS, sceneStills } from "@ttt/shared";
import { CONTENT } from "../src/content";
import { buildHandout, handoutPages, manualSplit, type Handout, type HandoutSlide } from "../src/ui/handout/deck";

const upTo = (id: string) => CHECKPOINTS.slice(0, CHECKPOINTS.findIndex((c) => c.id === id) + 1).map((c) => c.id);
const slides = (h: Handout): HandoutSlide[] => h.sections.flatMap((s) => s.slides);
const scenesOf = (h: Handout) => new Set<string>(slides(h).flatMap((s) => (s.kind === "still" ? [s.scene] : [])));
const sections = (h: Handout) => h.sections.map((s) => s.id);

describe("class slides", () => {
  const all = buildHandout(CONTENT, { checkpoints: [], started: false, all: true });

  it("a trainee who has not started has no slides; one who has started gets the stations without a checkpoint", () => {
    expect(buildHandout(CONTENT, { checkpoints: [], started: false, all: false }).sections).toEqual([]);
    const started = buildHandout(CONTENT, { checkpoints: [], started: true, all: false });
    const free = CONTENT.sequences.filter((s) => !s.completes).map((s) => s.id);
    expect(sections(started).every((id) => free.includes(id))).toBe(true);
    expect(started.stations.shown).toBeLessThan(started.stations.total);
  });

  it("only the stations finished: no STAR picture before the alignment station, the stations in the path's order", () => {
    const h = buildHandout(CONTENT, { checkpoints: upTo("trim"), started: true, all: false });
    expect(scenesOf(h).has("polya")).toBe(true);
    expect(scenesOf(h).has("readthrough")).toBe(true);
    // a station not reached yet keeps its scenes: they are not shown on their own as scenes no station shows
    for (const scene of ["why_index", "star_sa", "star_lookup", "salmon_em", "volcano"]) expect(scenesOf(h).has(scene), scene).toBe(false);
    const order = CONTENT.sequences.map((s) => s.id);
    const ids = sections(h).filter((id) => id !== "manuals");
    expect(ids).toEqual([...ids].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
    expect(sections(h).at(-1)).toBe("manuals");
    expect(h.stations).toEqual({ shown: ids.length, total: all.stations.total });
  });

  it("the overview, which no station shows, waits for the Volcano: it names the genes found there", () => {
    expect(scenesOf(buildHandout(CONTENT, { checkpoints: upTo("design"), started: true, all: false })).has("overview")).toBe(false);
    expect(scenesOf(buildHandout(CONTENT, { checkpoints: upTo("volcano"), started: true, all: false })).has("overview")).toBe(true);
  });

  it("the Station Director gets the whole course: every guide page, every caption of every scene and every manual, once", () => {
    expect(all.stations.shown).toBe(all.stations.total);
    const s = slides(all);
    // guides: every page that is a slide, once; scene pages become the scene's pictures
    const pages = s.flatMap((x) => (x.kind === "page" ? [`${x.guide}#${x.page}`] : []));
    expect(new Set(pages).size).toBe(pages.length);
    const shownGuides = new Set(s.flatMap((x) => (x.kind === "page" ? [x.guide] : x.kind === "still" && x.guide ? [x.guide] : [])));
    for (const g of CONTENT.guides.filter((g) => shownGuides.has(g.id)))
      g.pages.forEach((p, k) => p.type !== "scene" && expect(pages, `${g.id} page ${k + 1}`).toContain(`${g.id}#${k}`));
    // scenes: every scene, with every caption under exactly one picture
    for (const m of CONTENT.microscope) {
      const stills = s.flatMap((x) => (x.kind === "still" && x.scene === m.id ? [x] : []));
      expect(stills.map((x) => x.at), m.id).toEqual(sceneStills(m).map((x) => x.at));
      expect(stills.flatMap((x) => x.steps), m.id).toEqual(m.steps.map((_, k) => k));
    }
    // manuals: every manual of a console, in the last section, a long one on two slides that share its options
    const manuals = all.sections.at(-1)!;
    expect(manuals.id).toBe("manuals");
    const used = new Set(CONTENT.terminal.flatMap((t) => t.manuals));
    expect(new Set(manuals.slides.map((x) => (x.kind === "manual" ? x.manual : "")))).toEqual(used);
    expect(s.filter((x) => x.kind === "manual")).toEqual(manuals.slides);
  });

  it("a long manual goes on two slides, its options split between them; a short one stays on one", () => {
    const star = CONTENT.manuals.find((m) => m.id === "star")!;
    const k = manualSplit(star)!;
    expect(k).toBeGreaterThan(0);
    expect(k).toBeLessThanOrEqual(star.options.length);
    const parts = slides(all).filter((x) => x.kind === "manual" && x.manual === "star");
    expect(parts).toEqual([
      { kind: "manual", manual: "star", part: { no: 1, options: [0, k] } },
      { kind: "manual", manual: "star", part: { no: 2, options: [k, star.options.length] } },
    ]);
    expect(manualSplit(CONTENT.manuals.find((m) => m.id === "ls")!)).toBeUndefined();
  });

  it("numbers the slides from 2, after the cover", () => {
    const numbered = handoutPages(all);
    expect(numbered.map((p) => p.no)).toEqual(numbered.map((_, k) => k + 2));
    expect(numbered.length).toBe(slides(all).length);
  });
});
