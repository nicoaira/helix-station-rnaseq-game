/**
 * Class slides (ADR-0030): the Lab Notebook's explanations as 16:9 slides, one per printed page, to keep as study
 * material. The trainee saves them with the browser's own print window ("Save as PDF"): nothing is uploaded and
 * nothing new is installed, and the pictures stay vector drawings. The slides are drawn from the content, so they
 * always match the game; a trainee gets the stations they have finished, the Station Director every station.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { t } from "@ttt/shared";
import { useAccount } from "../../account";
import { CONTENT, GUIDES, SCENES, uiText } from "../../content";
import { me, useStore } from "../../store";
import { PageView } from "../Guide";
import { keepOptions } from "../keepOptions";
import { ManualView } from "../Manual";
import { ParamChips } from "../steps/Microscope";
import { SCENE_DEFS } from "../steps/microscope";
import { buildHandout, handoutPages, type Handout, type HandoutSection, type HandoutSlide } from "./deck";
import { SceneStill } from "./SceneStill";
import "./handout.css";

/** The trainee's class slides: what `buildHandout` gives for their progress (every station for the Station Director). */
export function useHandout(): Handout {
  const game = useStore((s) => s.game);
  const admin = useAccount((s) => s.session?.admin === true);
  const p = me(game);
  return useMemo(
    () => buildHandout(CONTENT, { checkpoints: p?.checkpoints ?? [], started: (p?.checkpoints.length ?? 0) > 0 || (p?.parts?.length ?? 0) > 0, all: admin }),
    [p, admin],
  );
}

/** Lowest zoom of a slide's text before it is reported as too long (`data-overflow`, checked by the e2e test). */
const MIN_ZOOM = 0.6;

/** Shrink each slide's text block (CSS zoom, so it reflows to the full width) until it fits its page. */
function fitSlides(root: HTMLElement) {
  for (const box of root.querySelectorAll<HTMLElement>(".hs-fit-box")) {
    const fit = box.firstElementChild as HTMLElement | null;
    if (!fit) continue;
    let zoom = 1;
    fit.style.zoom = "1";
    while (box.scrollHeight > box.clientHeight + 1 && zoom > MIN_ZOOM + 1e-6) {
      zoom = Math.round((zoom - 0.04) * 100) / 100;
      fit.style.zoom = String(zoom);
    }
    box.dataset.overflow = box.scrollHeight > box.clientHeight + 1 ? "1" : "0";
  }
}

export function ClassSlides({ onClose }: { onClose: () => void }) {
  const handout = useHandout();
  const pages = handoutPages(handout);
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    fitSlides(el);
    // fit again once the fonts and the guides' pictures have loaded: they change the text's height
    let live = true;
    const refit = () => live && fitSlides(el);
    void document.fonts?.ready.then(refit);
    const imgs = [...el.querySelectorAll("img")].filter((img) => !img.complete);
    for (const img of imgs) img.addEventListener("load", refit);
    return () => {
      live = false;
      for (const img of imgs) img.removeEventListener("load", refit);
    };
  }, [handout]);
  useEffect(() => {
    // the print window names the PDF after the page title; only the slides are printed while they are open
    const title = document.title;
    document.title = uiText("slides_file_title");
    document.documentElement.classList.add("printing-handout");
    // the game behind the slides cannot be reached: no focus, no clicks (Shift+Tab once reached the HUD's Menu)
    const behind = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && el !== root.current && !el.inert);
    for (const el of behind) el.inert = true;
    return () => {
      document.title = title;
      document.documentElement.classList.remove("printing-handout");
      for (const el of behind) el.inert = false;
    };
  }, []);
  // Tab and Shift+Tab go round the slides' own buttons and links
  const keepFocus = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !root.current) return;
    const all = [...root.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]")].filter((el) => el.tabIndex >= 0 && el.offsetParent !== null);
    const first = all[0];
    const last = all[all.length - 1];
    if (!first || !last) return;
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !root.current.contains(at))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !root.current.contains(at))) {
      e.preventDefault();
      first.focus();
    }
  };
  // React events bubble out of a portal through the React tree: stop clicks before the Notebook's overlay closes it
  return createPortal(
    <div
      className="handout"
      ref={root}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={keepFocus}
      role="dialog"
      aria-modal="true"
      aria-label={uiText("slides_title")}
      data-testid="class-slides"
    >
      <div className="handout-bar">
        <button className="btn" onClick={onClose} autoFocus data-testid="slides-close">
          <span className="arr-l" aria-hidden />
          {uiText("slides_back")}
        </button>
        <p className="handout-bar-text">
          <strong>{uiText("slides_title")}</strong> · <span data-testid="slides-count">{uiText("slides_pages", { n: pages.length + 1 })}</span>
          <span className="handout-hint">{uiText("slides_save_hint")}</span>
        </p>
        <button className="btn primary" onClick={() => window.print()} data-testid="slides-print">
          {uiText("slides_save")}
        </button>
      </div>
      <div className="handout-pages">
        <Cover handout={handout} />
        {pages.map(({ no, section, slide }, k) => (
          <SlideFrame key={no} no={no} total={pages.length + 1} anchor={k === 0 || pages[k - 1]!.section !== section ? sectionAnchor(section) : undefined}>
            <SlideBody section={section} slide={slide} />
          </SlideFrame>
        ))}
      </div>
    </div>,
    document.body,
  );
}

/** The id of a section's first slide: the contents link to it, and the links stay in the saved PDF. */
const sectionAnchor = (s: HandoutSection) => `hs-${s.id}`;

function SlideFrame({ no, total, cover = false, anchor, children }: { no: number; total: number; cover?: boolean; anchor?: string; children: ReactNode }) {
  return (
    <section id={anchor} className={`hslide${cover ? " hslide-cover" : ""}`} data-testid="hslide">
      <div className="hslide-body">{children}</div>
      <footer className="hslide-foot">
        <span>{uiText("game_title")}</span>
        <span>
          {no} / {total}
        </span>
      </footer>
    </section>
  );
}

function Cover({ handout }: { handout: Handout }) {
  const pages = handoutPages(handout);
  const { shown, total } = handout.stations;
  const scope = shown >= total ? uiText("slides_scope_all") : uiText("slides_scope_some", { shown, total });
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <SlideFrame no={1} total={pages.length + 1} cover>
      <p className="hs-kicker">{uiText("game_title")}</p>
      <h1>{uiText("slides_title")}</h1>
      <p className="hs-scope" data-testid="slides-scope">
        {scope} <span className="hs-date">{date}</span>
      </p>
      <div className="hs-fit-box">
        <div>
          <h2>{uiText("slides_contents")}</h2>
          <ol className="hs-contents">
            {handout.sections.map((s) => {
              // in the view, scroll to the section (the game's URL stays as it is); in the PDF, a link to its page
              const go = (e: MouseEvent) => {
                e.preventDefault();
                document.getElementById(sectionAnchor(s))?.scrollIntoView({ block: "start" });
              };
              return (
                <li key={s.id}>
                  <a href={`#${sectionAnchor(s)}`} onClick={go} data-testid={`slides-toc-${s.id}`}>
                    {t(s.title)}
                  </a>
                  <span className="hs-dots" aria-hidden />
                  <a href={`#${sectionAnchor(s)}`} onClick={go} tabIndex={-1}>
                    {pages.find((p) => p.section === s)?.no}
                  </a>
                </li>
              );
            })}
          </ol>
          <p className="hs-cover-note">{uiText("slides_cover_note")}</p>
        </div>
      </div>
    </SlideFrame>
  );
}

function Kicker({ section, guide }: { section: HandoutSection; guide?: string }) {
  const g = guide !== undefined ? GUIDES.get(guide) : undefined;
  return (
    <p className="hs-kicker">
      {t(section.title)}
      {g && <> · {t(g.title)}</>}
      {g?.deeper && <span className="lib-kind deeper">{uiText("term_going_deeper")}</span>}
    </p>
  );
}

function SlideBody({ section, slide }: { section: HandoutSection; slide: HandoutSlide }) {
  if (slide.kind === "manual")
    return (
      <>
        <Kicker section={section} />
        <div className="hs-fit-box">
          <div>
            <ManualView id={slide.manual} slide={slide} />
          </div>
        </div>
      </>
    );
  if (slide.kind === "page") {
    const page = GUIDES.get(slide.guide)!.pages[slide.page]!;
    if (page.type === "scene") return null; // scene pages are stills (deck.ts)
    return (
      <>
        <Kicker section={section} guide={slide.guide} />
        <div className="hs-fit-box">
          <div>
            <PageView page={page} />
          </div>
        </div>
      </>
    );
  }
  return <StillBody section={section} slide={slide} />;
}

function StillBody({ section, slide }: { section: HandoutSection; slide: Extract<HandoutSlide, { kind: "still" }> }) {
  const meta = SCENES.get(slide.scene)!;
  const L = (key: string, fallback: string) => (meta.labels?.[key] !== undefined ? t(meta.labels[key]) : fallback);
  const legend = SCENE_DEFS[slide.scene].legend?.(L) ?? [];
  return (
    <>
      <Kicker section={section} guide={slide.guide} />
      <h2 className="hs-title">
        {t(meta.title)}
        <span className="hs-sub">{uiText("slides_still", { at: slide.at, of: slide.of })}</span>
      </h2>
      <div className="hs-picture">
        <SceneStill scene={slide.scene} at={slide.at} />
      </div>
      {legend.length > 0 && (
        <ul className="scope-legend hs-legend" aria-label={uiText("slides_colour_key")}>
          {legend.map((it) => (
            <li key={it.label}>
              <span className="sw" style={{ background: it.color }} aria-hidden />
              {it.label}
            </li>
          ))}
        </ul>
      )}
      <div className="hs-fit-box">
        <div>
          {/* one column per step, up to four; five or more steps wrap in rows of three */}
          <ol className="hs-steps" style={{ gridTemplateColumns: `repeat(${slide.steps.length <= 4 ? slide.steps.length : 3}, minmax(0, 1fr))` }}>
            {slide.steps.map((k) => {
              const st = meta.steps[k]!;
              return (
                <li key={k} className={k + 1 === slide.at ? "pictured" : ""}>
                  <span className="hs-step-no">{k + 1}.</span>{" "}
                  {st.title !== undefined && <strong>{t(st.title).replace(/([^.?!:])$/, "$1.")} </strong>}
                  {keepOptions(t(st.caption))}
                  {st.note !== undefined && <span className="hs-note">{keepOptions(t(st.note))}</span>}
                  <ParamChips params={st.params} />
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </>
  );
}
