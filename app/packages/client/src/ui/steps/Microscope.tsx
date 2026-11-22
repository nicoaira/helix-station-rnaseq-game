/**
 * Magic Microscope: schematic SVG scenes driven by GSAP timelines with one
 * label per caption step (skill `microscope-storyboard`). Captions and scene
 * labels come from content (microscope.yaml); scene drawings live in
 * ./microscope/. No jokes inside the scene (seductive details).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { t, type SceneId } from "@ttt/shared";
import { SCENES } from "../../content";
import { useStore } from "../../store";
import { SCENE_DEFS } from "./microscope";
import { VH, VW } from "./microscope/kit";

gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin);

/** Simple / Advanced switch shared by Microscope scenes and guides (remembered in this browser). */
export function LevelToggle() {
  const level = useStore((s) => s.ui.guideLevel);
  const setLevel = useStore((s) => s.setGuideLevel);
  return (
    <div className="level-toggle" role="group" aria-label="Level of detail">
      {(["simple", "advanced"] as const).map((v) => (
        <button key={v} className={`btn ${level === v ? "primary" : ""}`} aria-pressed={level === v} onClick={() => setLevel(v)} data-testid={`level-${v}`}>
          {v === "simple" ? "Simple" : "Advanced"}
        </button>
      ))}
    </div>
  );
}

/** Options of the real tool that control what is being explained. */
export function ParamChips({ params }: { params: ReadonlyArray<{ flag: string; note: unknown }> }) {
  if (!params.length) return null;
  return (
    <ul className="param-chips" aria-label="Parameters that control this" data-testid="param-chips">
      {params.map((p) => (
        <li key={p.flag}>
          <code>{p.flag}</code>
          <span>{t(p.note as Parameters<typeof t>[0])}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * `gate` (bench steps): how many steps the player has unlocked by acting at
 * the bench. 0 = nothing happened yet (the scene waits at its starting
 * picture and shows `idle`). `play` is the step the latest action triggers.
 * `onComplete` fires once, when the last step has been shown.
 */
export function MicroscopeStep({ scene, embedded = false, gate, play, idle, onComplete, headExtra, navBefore, navAfter }: {
  scene: SceneId;
  /** Inside a guide page: the guide supplies the right side of the title row (`headExtra`) and the picture leaves room for the guide's page buttons. */
  embedded?: boolean;
  gate?: number;
  play?: number;
  idle?: string;
  onComplete?: () => void;
  headExtra?: ReactNode;
  /** Buttons placed at the two ends of the control row (a guide's Previous page / Next page). */
  navBefore?: ReactNode;
  navAfter?: ReactNode;
}) {
  const meta = SCENES.get(scene)!;
  const def = SCENE_DEFS[scene];
  const nSteps = meta.steps.length;
  const svg = useRef<SVGSVGElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
  /** The last step has been shown to its end (stepped to, or scrubbed to the end of the timeline). */
  const [seenEnd, setSeenEnd] = useState(false);
  /** The "what this simplifies" note: opened with the schematic badge, and shown by itself at the last step. */
  const [note, setNote] = useState(false);
  const reduced = useStore((s) => s.ui.reducedMotion);
  const level = useStore((s) => s.ui.guideLevel);
  const hasDetail = meta.steps.some((x) => x.detail !== undefined);
  const L = useMemo(() => (key: string, fallback: string) => (meta.labels?.[key] !== undefined ? t(meta.labels[key]) : fallback), [meta]);

  useEffect(() => {
    if (!svg.current) return;
    // A context reverts every inline style the timeline set, so React's double mount (dev) starts clean.
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(svg.current);
      const timeline = gsap.timeline({ paused: true, onUpdate: () => setProgress(timeline.progress()) });
      def.build(timeline, q);
      timeline.addLabel(`s${nSteps}`);
      tl.current = timeline;
      timeline.seek("s0");
    }, svg.current);
    return () => {
      tl.current = null;
      ctx.revert();
    };
  }, [def, nSteps]);

  const maxStep = gate === undefined ? nSteps - 1 : Math.min(nSteps - 1, gate - 1);
  const waiting = gate !== undefined && gate <= 0;
  const done = useRef(false);
  const live = useRef(onComplete);
  live.current = onComplete;
  const complete = () => {
    setSeenEnd(true);
    if (done.current) return;
    done.current = true;
    live.current?.();
  };
  /** The step whose part of the timeline holds `time`: steps are not equally long, so this is read from the labels. */
  const stepAt = (timeline: gsap.core.Timeline, time: number) => {
    let k = 0;
    for (let j = 1; j < nSteps; j++) if ((timeline.labels[`s${j}`] ?? Infinity) <= time + 1e-3) k = j;
    return k;
  };
  const goTo = (k: number) => {
    const timeline = tl.current;
    if (!timeline) return;
    if (maxStep < 0) {
      setStep(0);
      timeline.pause().seek("s0", false);
      return;
    }
    const target = Math.max(0, Math.min(maxStep, k));
    setStep(target);
    if (reduced) timeline.seek(`s${target + 1}`, false); // false: run callbacks (counters) when jumping
    else timeline.tweenFromTo(`s${target}`, `s${target + 1}`);
    if (target === nSteps - 1) complete();
  };

  // `play` (bench steps): the step the last bench action triggered. Unlocking more steps (gate) does not move the view.
  const shown = useRef(scene);
  useEffect(() => {
    if (shown.current !== scene) {
      // the same viewer shows another scene (a guide, the Notebook shelf): nothing of it has been seen yet
      shown.current = scene;
      done.current = false;
      setSeenEnd(false);
      setNote(false);
    }
    goTo(gate === undefined ? 0 : (play ?? gate - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, reduced, play, waiting]);

  const legend = def.legend?.(L) ?? [];
  const cur = meta.steps[step]!;
  const atEnd = step === nSteps - 1 && !waiting && seenEnd;
  const lastUnplayed = step === nSteps - 1 && !waiting && !seenEnd; // scrubbed into the last step, not to its end
  const locked = step >= maxStep && !atEnd && !lastUnplayed; // at the bench: the next step waits for the next action
  const showNote = note || atEnd;
  // The note takes its height from the picture, so that it never opens below the fold.
  const noteEl = useRef<HTMLDivElement>(null);
  const [noteH, setNoteH] = useState(0);
  useLayoutEffect(() => {
    const el = noteEl.current;
    if (!showNote || !el) {
      setNoteH(0);
      return;
    }
    const measure = () => setNoteH(el.offsetHeight + 8);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showNote, scene]);
  return (
    <div className={`microscope ${embedded ? "embedded" : ""}`} style={{ "--note-h": `${noteH}px` } as CSSProperties} data-testid={`microscope-${scene}`}>
      <div className="scope-head">
        <h3>Magic Microscope — {t(meta.title)}</h3>
        <button className="badge badge-btn" aria-expanded={showNote} onClick={() => setNote(!note)} title="What this animation simplifies" data-testid="microscope-schematic">
          schematic
        </button>
        {headExtra !== undefined ? (
          <span className="scope-head-extra">{headExtra}</span>
        ) : (
          hasDetail && !embedded && (
            <span className="scope-head-extra">
              <LevelToggle />
            </span>
          )
        )}
      </div>
      <div className="scope">
        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`${t(meta.title)}: step ${step + 1} of ${nSteps}`}>
          {def.render(L)}
        </svg>
        {/* the caption belongs to the picture: same frame, right under it */}
        <div className="scope-caption" aria-live="polite" data-testid="microscope-caption">
          {waiting ? (
            <span className="caption-idle">{idle ?? ""}</span>
          ) : (
            <>
              <span className="step-no">
                {step + 1}/{nSteps}.
              </span>{" "}
              {cur.title !== undefined && <strong className="step-title">{t(cur.title).replace(/([^.?!:])$/, "$1.")} </strong>}
              {t(cur.caption)}
            </>
          )}
        </div>
      </div>
      {legend.length > 0 && (
        <ul className="scope-legend" aria-label="Colour key">
          {legend.map((it) => (
            <li key={it.label}>
              <span className="sw" style={{ background: it.color }} aria-hidden />
              {it.label}
            </li>
          ))}
        </ul>
      )}
      {!waiting && level === "advanced" && cur.detail !== undefined && (
        <div className="caption-detail" data-testid="microscope-detail">
          {t(cur.detail)}
        </div>
      )}
      {!waiting && <ParamChips params={cur.params} />}
      <div className="scope-controls">
        {navBefore}
        <button className="btn" onClick={() => goTo(step - 1)} disabled={step === 0 || waiting}>
          <span className="arr-l" aria-hidden />
          Back
        </button>
        <button className="btn" onClick={() => goTo(step)} title="Replay this step" disabled={waiting}>
          Replay
        </button>
        <span className="scope-dots" aria-hidden>
          {meta.steps.map((st, k) => (
            <button
              key={k}
              tabIndex={-1}
              className={`dot ${k === step && !waiting ? "on" : ""} ${k < step ? "seen" : ""}`}
              disabled={waiting || k > maxStep}
              onClick={() => goTo(k)}
              title={st.title !== undefined ? `${k + 1}. ${t(st.title)}` : `Step ${k + 1}`}
            />
          ))}
        </span>
        {gate === undefined ? (
          <input
            type="range"
            min={0}
            max={1000}
            value={Math.round(progress * 1000)}
            aria-label="Scrub the animation"
            onChange={(e) => {
              const timeline = tl.current;
              if (!timeline) return;
              const v = Number(e.target.value) / 1000;
              timeline.pause().progress(v);
              setStep(stepAt(timeline, timeline.time()));
              if (v >= 0.995) complete();
            }}
          />
        ) : (
          // at the bench the animation follows the player's actions: no scrubber
          <span className="scope-gap" />
        )}
        <button
          className={`btn ${atEnd || locked ? "" : "primary"}`}
          onClick={() => goTo(lastUnplayed ? step : step + 1)}
          disabled={step >= maxStep && !lastUnplayed}
          data-testid="microscope-next"
        >
          {atEnd ? (
            <>
              <span className="mk-ok" aria-hidden />
              All {nSteps} steps seen
            </>
          ) : (
            <>
              Step {lastUnplayed ? nSteps : Math.min(nSteps, step + 2)}/{nSteps}
              <span className="arr-r" aria-hidden />
            </>
          )}
        </button>
        {navAfter}
      </div>
      {showNote && (
        <div className="feedback scope-note" ref={noteEl} data-testid="microscope-simplifies">
          <strong>What this animation simplifies: </strong>
          {t(meta.simplifies)}
        </div>
      )}
    </div>
  );
}
