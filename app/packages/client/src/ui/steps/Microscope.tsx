/**
 * Magic Microscope: schematic SVG scenes driven by GSAP timelines with one
 * label per caption step (skill `microscope-storyboard`). Captions and scene
 * labels come from content (microscope.yaml); scene drawings live in
 * ./microscope/. No jokes inside the scene (seductive details).
 */
import { useEffect, useMemo, useRef, useState } from "react";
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
 */
export function MicroscopeStep({ scene, embedded = false, gate, play, idle }: { scene: SceneId; embedded?: boolean; gate?: number; play?: number; idle?: string }) {
  const meta = SCENES.get(scene)!;
  const def = SCENE_DEFS[scene];
  const nSteps = meta.steps.length;
  const svg = useRef<SVGSVGElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [step, setStep] = useState(0);
  const [progress, setProgress] = useState(0);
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
  };

  // `play` (bench steps): the step the last bench action triggered. Unlocking more steps (gate) does not move the view.
  useEffect(() => {
    goTo(gate === undefined ? 0 : (play ?? gate - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, reduced, play, waiting]);

  const legend = def.legend?.(L) ?? [];
  return (
    <div data-testid={`microscope-${scene}`}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <h3 style={{ margin: "0 0 8px" }}>Magic Microscope — {t(meta.title)}</h3>
        <span className="badge">schematic</span>
        {hasDetail && !embedded && (
          <span style={{ marginLeft: "auto" }}>
            <LevelToggle />
          </span>
        )}
      </div>
      <div className="scope">
        <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`${t(meta.title)}: step ${step + 1} of ${nSteps}`}>
          {def.render(L)}
        </svg>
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
      <div className="caption" aria-live="polite" data-testid="microscope-caption">
        {waiting ? (
          <span className="caption-idle">{idle ?? ""}</span>
        ) : (
          <>
            <strong>
              {step + 1}/{nSteps}.
            </strong>{" "}
            {t(meta.steps[step]!.caption)}
            {level === "advanced" && meta.steps[step]!.detail !== undefined && (
              <div className="caption-detail" data-testid="microscope-detail">
                {t(meta.steps[step]!.detail)}
              </div>
            )}
          </>
        )}
      </div>
      {!waiting && <ParamChips params={meta.steps[step]!.params} />}
      <div className="scope-controls">
        <button className="btn" onClick={() => goTo(step - 1)} disabled={step === 0 || waiting}>
          <span className="arr-l" aria-hidden />
          Back
        </button>
        <button className="btn" onClick={() => goTo(step)} title="Replay this step" disabled={waiting}>
          Replay
        </button>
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
        <button className="btn primary" onClick={() => goTo(step + 1)} disabled={step >= maxStep} data-testid="microscope-next">
          Step
          <span className="arr-r" aria-hidden />
        </button>
      </div>
      {step === nSteps - 1 && !waiting && (
        <div className="feedback" style={{ fontSize: 14 }}>
          <strong>What this animation simplifies: </strong>
          {t(meta.simplifies)}
        </div>
      )}
    </div>
  );
}
