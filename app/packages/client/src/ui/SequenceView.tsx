import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from "react";
import { CHECKPOINTS, isLastPart, partKey, stepsOfParts, t, type PartId, type Sequence, type Step } from "@ttt/shared";
import { ROOMS, SEQUENCES, SPEAKERS, stationsOf, uiText } from "../content";
import { questionKey } from "../instructor";
import { me, useStore } from "../store";
import { CrawlContext, CrawlText } from "./crawl";
import { Portrait } from "./Portrait";
import type { Mood } from "../game/gfx/portraits";
import { zone } from "../game/map";
import { LevelToggle, MicroscopeStep } from "./steps/Microscope";
import { TerminalStep } from "./steps/TerminalStep";
import { ChartStep } from "./steps/Charts";
import { ControlsStep } from "./steps/Controls";
import { FastqcReportsStep } from "./steps/Reports";
import { GuideView } from "./Guide";
import { DownloadStep } from "./steps/Download";

/** A step's `labels` (content texts) as plain strings. */
const textLabels = (labels?: Record<string, Parameters<typeof t>[0]>): Record<string, string> | undefined =>
  labels ? Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, t(v)])) : undefined;

/** Steps that must be completed before "Next" is enabled. */
const GATED = new Set(["mcq", "decision", "terminal", "controls", "guide", "download", "microscope"]);

/** Steps shown as a dialogue box at the bottom of the screen (the world stays visible). */
const DIALOGUE = new Set(["info", "mcq", "decision"]);

/**
 * Set by the dialogue box: the speaker stands beside it as a large portrait
 * (Fields of Mistria style), so a Speech inside does not draw its own small
 * one; it reports when its text is crawling (the portrait's mouth moves).
 */
const StageContext = createContext<{ onTalking: (talking: boolean) => void; onMood: (mood: Mood) => void } | null>(null);

/**
 * Plays some parts of a sequence (`play`): the whole sequence at most stations; where a station has a computer, the
 * character plays the steps before and after the work and the computer the work alone (parts.ts, ADR-0013).
 * `part` is what finishing them finishes (null on a revisit).
 */
export function SequenceView({ sequenceId, play, part, onClose }: { sequenceId: string; play: PartId[]; part: PartId | null; onClose: () => void }) {
  const seq = SEQUENCES.get(sequenceId)!;
  // Class route ("Simple") skips the steps marked advanced; "Advanced" shows every step (for after class).
  const level = useStore((s) => s.ui.guideLevel);
  const isShown = useCallback((st: Step) => level === "advanced" || !("advanced" in st && st.advanced), [level]);
  const scope = useMemo(() => stepsOfParts(seq, play), [seq, play]);
  const shown = useMemo(() => scope.filter((k) => isShown(seq.steps[k]!)), [seq, scope, isShown]);
  const nHidden = scope.length - shown.length;
  const nAdvanced = scope.filter((k) => "advanced" in seq.steps[k]! && (seq.steps[k] as { advanced?: boolean }).advanced).length;
  const { talk, work } = stationsOf(seq.id);
  /** Index into seq.steps (all steps), so progress survives a change of route. */
  const [iRaw, setI] = useState(() => shown[0] ?? 0);
  // if the current step is hidden by a change of route, stand on the next shown one (or the last)
  const i = shown.includes(iRaw) ? iRaw : (shown.find((k) => k > iRaw) ?? shown[shown.length - 1] ?? 0);
  const pos = shown.indexOf(i);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const step = seq.steps[i]!;
  const last = pos === shown.length - 1;
  const game = useStore((s) => s.game);
  const p = me(game);
  const already = !!(seq.completes && p?.checkpoints.includes(seq.completes));
  const canNext = !GATED.has(step.type) || done[i] || already;

  // dialogue crawl: Next (or Space/Enter, or a click on the text) first completes the text
  const [skipToken, setSkipToken] = useState(0);
  const busyIds = useRef(new Set<string>());
  const [busy, setBusy] = useState(false);
  const report = useCallback((id: string, b: boolean) => {
    if (b) busyIds.current.add(id);
    else busyIds.current.delete(id);
    setBusy(busyIds.current.size > 0);
  }, []);
  const crawl = useMemo(() => ({ skipToken, report }), [skipToken, report]);
  const skip = () => setSkipToken((n) => n + 1);

  const markDone = useMemo(() => () => setDone((d) => ({ ...d, [i]: true })), [i]);

  const finish = () => {
    const s = useStore.getState();
    const g = s.game;
    if (g && part) {
      s.dispatch({ type: "finishPart", playerId: g.humanId, part: partKey(seq.id, part) });
      const lastPart = isLastPart(seq, part, isShown);
      if (lastPart && seq.completes && !g.players[g.humanId]?.checkpoints.includes(seq.completes)) {
        s.dispatch({ type: "reach", playerId: g.humanId, checkpoint: seq.completes });
        const idx = CHECKPOINTS.findIndex((c) => c.id === seq.completes);
        const cp = CHECKPOINTS[idx];
        const nextCp = CHECKPOINTS[idx + 1];
        const nextRoom = nextCp ? ROOMS.get(nextCp.room) : undefined;
        let where = "";
        if (nextRoom && cp && nextCp!.room !== cp.room) {
          const sameRoom = zone(nextCp!.room).room === zone(cp.room).room;
          where = uiText(sameRoom ? "toast_next_same_room" : "toast_next_door", { room: t(nextRoom.name) });
        }
        s.toast(uiText("toast_checkpoint", { checkpoint: cp?.label ?? seq.completes, where }));
      } else if (!lastPart && part === "brief" && work) s.toast(uiText("toast_brief_done", { computer: t(work.name) }));
      else if (!lastPart && part === "work" && talk) s.toast(uiText("toast_work_done", { talker: t(talk.name) }));
    }
    onClose();
  };

  const onNext = () => {
    if (busy) return skip();
    if (!canNext) return;
    if (last) finish();
    else setI(shown[pos + 1]!);
  };

  // Keyboard: Space/Enter act like an RPG "A" button wherever focus is (unless a
  // control has it): complete the text, then advance. Tab stays inside the panel.
  const panelRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const live = useRef({ onNext });
  live.current = { onNext };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = e.target as HTMLElement | null;
      if (e.key === "Tab") {
        const items = [...panel.querySelectorAll<HTMLElement>("button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])")].filter(
          (el) => el.offsetParent !== null,
        );
        if (!items.length) return;
        const first = items[0]!;
        const lastEl = items[items.length - 1]!;
        const inside = !!target && panel.contains(target) && target !== panel;
        if (!inside || (e.shiftKey && target === first) || (!e.shiftKey && target === lastEl)) {
          e.preventDefault();
          (e.shiftKey ? lastEl : first).focus();
        }
        return;
      }
      if (e.key !== " " && e.key !== "Enter") return;
      if (target?.closest("button, input, textarea, select, a, .xterm, [contenteditable='true']")) return;
      if (target && target !== document.body && !panel.contains(target)) return;
      e.preventDefault();
      // on a scene page the main action is the scene's own Step button, until its last step
      const stepBtn = panel.querySelector<HTMLButtonElement>(".microscope [data-testid='microscope-next'].primary:not(:disabled)");
      if (stepBtn) stepBtn.click();
      else live.current.onNext();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Keep keyboard focus useful: when it is lost (a button became disabled, options
  // vanished, the text was clicked), put it on Next as soon as Next can be used.
  useEffect(() => {
    const a = document.activeElement as HTMLElement | null;
    const lost = !a || a === document.body || (a as HTMLButtonElement).disabled || !panelRef.current?.contains(a);
    if (!lost) return;
    if ((canNext || busy) && nextRef.current && !nextRef.current.disabled) nextRef.current.focus();
    else (panelRef.current?.querySelector<HTMLElement>(".microscope [data-testid='microscope-next'].primary:not(:disabled)") ?? panelRef.current)?.focus();
  }, [canNext, busy, i]);

  const onBodyClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (busy) return skip();
    // like a text box in an RPG: clicking finished dialogue text moves on
    if (step.type === "info" && (e.target as HTMLElement).closest(".crawl")) onNext();
  };

  const dialogue = DIALOGUE.has(step.type);
  const wide = ["terminal", "chart", "controls", "microscope", "report", "guide", "download"].includes(step.type);
  // the speaker of a dialogue step stands at the left edge of the box
  const speaker = dialogue && "speaker" in step && step.speaker ? SPEAKERS.get(step.speaker) : undefined;
  const [talking, setTalking] = useState(false);
  // the speaker smiles after a right answer; every new page starts neutral
  const [mood, setMood] = useState<Mood>("neutral");
  useEffect(() => setMood("neutral"), [i]);
  const stage = useMemo(() => ({ onTalking: setTalking, onMood: setMood }), []);
  const panel = (
    <div
      className={`panel ${wide ? "wide" : ""} ${step.type === "microscope" ? "scene-panel" : ""} ${dialogue ? "dialogue" : ""} ${speaker ? "has-portrait" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="seq-title"
      data-testid="sequence-panel"
      ref={panelRef}
      tabIndex={-1}
    >
      <header>
        <h2 id="seq-title">{t(seq.title)}</h2>
        <span className="badge" data-testid="seq-count">
          {pos + 1} / {shown.length}
        </span>
        {nAdvanced > 0 && <LevelToggle />}
        <button className="btn" onClick={onClose} aria-label="Close" data-testid="seq-close">
          <span className="icon-x" aria-hidden />
        </button>
      </header>
      <div className="body" onClick={onBodyClick}>
        <StepView step={step} seq={seq} onDone={markDone} key={i} />
      </div>
      <div className="sr-only" aria-live="polite">
        {announce(step)}
      </div>
      <footer>
        <span className="left">
          {busy
            ? "Click the text or press Space to show it all."
            : already
              ? "Checkpoint already reached — feel free to revisit."
              : part === "work" && canNext && talk && !isLastPart(seq, "work", isShown)
                ? uiText("footer_work_done", { talker: t(talk.name) })
                : step.type === "microscope" && !canNext
                ? "Step through the scene to its last step to continue."
                : step.type === "guide" && !canNext
                ? "Turn the guide's pages (Next page) to continue."
                : GATED.has(step.type) && !canNext
                  ? "Complete this step to continue."
                : nHidden > 0
                  ? `Advanced adds ${nHidden} more step${nHidden > 1 ? "s" : ""} here, for after class.`
                : ""}
        </span>
        <button className="btn" disabled={pos <= 0} onClick={() => setI(shown[pos - 1]!)}>
          Back
        </button>
        {last ? (
          <button className="btn primary" disabled={!canNext && !busy} onClick={onNext} data-testid="seq-finish" ref={nextRef}>
            Finish
          </button>
        ) : (
          <button className="btn primary" disabled={!canNext && !busy} onClick={onNext} data-testid="seq-next" ref={nextRef}>
            Next
          </button>
        )}
      </footer>
    </div>
  );
  return (
    <div className={`overlay ${dialogue ? "dialogue-mode" : ""}`}>
      <CrawlContext.Provider value={crawl}>
        {dialogue ? (
          <StageContext.Provider value={stage}>
            <div className="dialogue-stage">
              {speaker && (
                <div className="stage-portrait" aria-hidden data-testid="stage-portrait">
                  <Portrait id={speaker.id} talking={talking} size={256} mood={mood} />
                </div>
              )}
              {panel}
            </div>
          </StageContext.Provider>
        ) : (
          panel
        )}
      </CrawlContext.Provider>
    </div>
  );
}

/** What a screen reader hears when a new page of dialogue opens. */
function announce(step: Step): string {
  const who = "speaker" in step && step.speaker ? `${SPEAKERS.get(step.speaker)?.name ?? ""}: ` : "";
  if (step.type === "info") return `${who}${step.title ? t(step.title) + ". " : ""}${t(step.body)}`;
  if (step.type === "mcq" || step.type === "decision") return `${who}${t(step.prompt)}`;
  return "";
}

function StepView({ step, seq, onDone }: { step: Step; seq: Sequence; onDone: () => void }) {
  switch (step.type) {
    case "info":
      return <Speech speaker={step.speaker} title={t(step.title)} body={t(step.body)} />;
    case "mcq":
      return <Mcq step={step} seq={seq} onDone={onDone} />;
    case "decision":
      return <Decision step={step} onDone={onDone} />;
    case "microscope":
      return <MicroscopeStep scene={step.scene} onComplete={onDone} />;
    case "terminal":
      return <TerminalStep console={step.console} onDone={onDone} />;
    case "chart":
      return <ChartStep chart={step.chart} labels={textLabels(step.labels)} />;
    case "controls":
      return <ControlsStep onDone={onDone} />;
    case "report":
      return <FastqcReportsStep labels={textLabels(step.labels)} />;
    case "guide":
      return <GuideView id={step.guide} onDone={onDone} />;
    case "download":
      return <DownloadStep labels={textLabels(step.labels) ?? {}} onDone={onDone} />;
  }
}

export function Speech({ speaker, title, body, onDone, cue = true }: { speaker?: string; title?: string; body: string; onDone?: () => void; cue?: boolean }) {
  const sp = speaker ? SPEAKERS.get(speaker) : undefined;
  const stage = useContext(StageContext);
  const [talking, setTalking] = useState(false);
  const onBusy = useCallback(
    (b: boolean) => {
      setTalking(b);
      stage?.onTalking(b);
    },
    [stage],
  );
  return (
    <div className={`speaker ${stage ? "staged" : ""}`}>
      {sp && !stage && (
        <div className="portrait" aria-hidden>
          <Portrait id={sp.id} talking={talking} size={128} />
        </div>
      )}
      <div className="bubble">
        {sp && (
          <div className="who">
            <span className="name" style={{ "--c": sp.color } as CSSProperties}>
              {sp.name}
            </span>
            <span className="role">{sp.role}</span>
          </div>
        )}
        {title && <h3>{title}</h3>}
        <CrawlText text={body} onDone={onDone} onBusy={sp ? onBusy : undefined} className={cue ? "cue" : ""} />
      </div>
    </div>
  );
}

/** Record a pick for the instructor's panel (ADR-0025): the picks in order, until the right one. */
function recordAnswer(seq: Sequence, step: Extract<Step, { type: "mcq" }>, option: number) {
  const { game, dispatch } = useStore.getState();
  const key = questionKey(seq, step);
  if (!game || !key) return;
  const picks = me(game)?.answers?.[key] ?? [];
  if (!picks.some((i) => step.options[i]?.correct)) dispatch({ type: "answer", playerId: game.humanId, key, option });
}

function Mcq({ step, seq, onDone }: { step: Extract<Step, { type: "mcq" }>; seq: Sequence; onDone: () => void }) {
  const stage = useContext(StageContext);
  const [picked, setPicked] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const firstOpt = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ready) firstOpt.current?.focus();
  }, [ready]);
  const opt = picked !== null ? step.options[picked] : null;
  // the feedback can open below the fold on a small screen: bring it into view
  const fb = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (picked !== null) fb.current?.scrollIntoView?.({ block: "nearest" });
  }, [picked]);
  return (
    <div>
      <Speech speaker={step.speaker} body={t(step.prompt)} onDone={() => setReady(true)} cue={false} />
      {ready && <div className="options" role="radiogroup">
        {step.options.map((o, k) => (
          <button
            key={k}
            className={`option ${picked === k ? (o.correct ? "correct" : "wrong") : ""}`}
            disabled={picked !== null && step.options[picked]!.correct}
            aria-pressed={picked === k}
            ref={k === 0 ? firstOpt : undefined}
            onClick={() => {
              setPicked(k);
              recordAnswer(seq, step, k);
              // a right answer makes the speaker smile; a wrong one keeps a neutral face
              stage?.onMood(o.correct ? "happy" : "neutral");
              onDone();
            }}
            data-testid={`option-${k}`}
          >
            {picked === k ? <span className={o.correct ? "mk-ok" : "mk-bad"} aria-hidden /> : null}
            {t(o.text)}
          </button>
        ))}
      </div>}
      {opt && (
        <div className={`feedback ${opt.correct ? "" : "bad"}`} aria-live="polite" key={picked} ref={fb}>
          <strong>{opt.correct ? "Correct. " : "Not quite. "}</strong>
          <CrawlText text={t(opt.feedback)} className="inline" />
          {!opt.correct && <div style={{ marginTop: 6, color: "var(--muted)" }}>Try another option — or continue and come back later.</div>}
        </div>
      )}
    </div>
  );
}

function Decision({ step, onDone }: { step: Extract<Step, { type: "decision" }>; onDone: () => void }) {
  const game = useStore((s) => s.game);
  const dispatch = useStore((s) => s.dispatch);
  const current = me(game)?.choices[step.key];
  useEffect(() => {
    if (current !== undefined) onDone();
  }, [current, onDone]);
  const chosen = step.options.find((o) => o.value === current);
  const [ready, setReady] = useState(false);
  const firstOpt = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ready && current === undefined) firstOpt.current?.focus();
  }, [ready, current]);
  return (
    <div>
      <Speech speaker={step.speaker} body={t(step.prompt)} onDone={() => setReady(true)} cue={false} />
      {ready && <div className="options">
        {step.options.map((o) => (
          <button
            key={String(o.value)}
            className={`option ${current === o.value ? "chosen" : ""}`}
            ref={o === step.options[0] ? firstOpt : undefined}
            onClick={() => game && dispatch({ type: "setChoice", playerId: game.humanId, key: step.key, value: o.value })}
            data-testid={`decision-${o.value}`}
          >
            {t(o.text)}
          </button>
        ))}
      </div>}
      {chosen && (
        <div className="feedback" key={String(chosen.value)}>
          <CrawlText text={t(chosen.feedback)} className="inline" />
        </div>
      )}
    </div>
  );
}
