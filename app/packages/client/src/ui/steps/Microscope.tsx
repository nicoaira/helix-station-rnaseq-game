/**
 * Magic Microscope: schematic SVG scenes driven by GSAP timelines with one
 * label per caption step (skill `microscope-storyboard`). Captions and scene
 * labels come from content (microscope.yaml); scene drawings live in
 * ./microscope/. No jokes inside the scene (seductive details).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
    if (target === nSteps - 1 && !done.current) {
      done.current = true;
      live.current?.();
    }
  };

  // `play` (bench steps): the step the last bench action triggered. Unlocking more steps (gate) does not move the view.
  useEffect(() => {
    goTo(gate === undefined ? 0 : (play ?? gate - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, reduced, play, waiting]);

  const legend = def.legend?.(L) ?? [];
  const cur = meta.steps[step]!;
  const atEnd = step === nSteps - 1 && !waiting;
  const locked = step >= maxStep && !atEnd; // at the bench: the next step waits for the next action
  return (
    <div className={`microscope ${embedded ? "embedded" : ""}`} data-testid={`microscope-${scene}`}>
      <div className="scope-head">
        <h3>Magic Microscope — {t(meta.title)}</h3>
        <button className="badge badge-btn" aria-expanded={note || atEnd} onClick={() => setNote(!note)} title="What this animation simplifies" data-testid="microscope-schematic">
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
        <input
          type="range"
          min={0}
          max={1000}
          value={Math.round(progress * 1000)}
          aria-label="Scrub the animation"
          onChange={(e) => {
            const v = Number(e.target.value) / 1000;
            if (gate !== undefined) return; // at the bench, the animation follows the player's actions
            tl.current?.pause().progress(v);
            setStep(Math.min(nSteps - 1, Math.floor(v * nSteps)));
          }}
        />
        <button className={`btn ${atEnd || locked ? "" : "primary"}`} onClick={() => goTo(step + 1)} disabled={step >= maxStep} data-testid="microscope-next">
          {atEnd ? (
            <>
              <span className="mk-ok" aria-hidden />
              All {nSteps} steps seen
            </>
          ) : (
            <>
              Step {Math.min(nSteps, step + 2)}/{nSteps}
              <span className="arr-r" aria-hidden />
            </>
          )}
        </button>
        {navAfter}
      </div>
      {(note || atEnd) && (
        <div className="feedback scope-note" data-testid="microscope-simplifies">
          <strong>What this animation simplifies: </strong>
          {t(meta.simplifies)}
        </div>
      )}
    </div>
  );
}
