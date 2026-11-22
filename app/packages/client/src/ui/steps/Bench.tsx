/**
 * Hands-on bench work in first person (Act I): the player's four sample tubes
 * stand in a rack in front of them; reagents, tools and machines sit on the
 * shelf. Dragging the right item onto the tubes (or picking it up with a
 * click or Enter, then clicking the tubes) performs the action, and a panel
 * opens with the Magic Microscope showing what that did to the molecules.
 * An item of kind "switch" (the magnet) is not dragged: it is an on/off
 * control under the rack, and the beads follow it.
 * Actions and items are content (sequences/act1.yaml, bench.yaml).
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { SAMPLES, t, type Condition, type Step } from "@ttt/shared";
import { BENCH, SCENES } from "../../content";
import { useStore } from "../../store";
import { MicroscopeStep } from "./Microscope";

type BenchStepDef = Extract<Step, { type: "bench" }>;

/** Sample tube colours, shared with the world art: sensitive cells teal, resistant cells orange. */
export const TUBE_COLORS: Record<Condition, string> = { sensitive: "#4fd1a5", resistant: "#ff9f5a" };
/** The same colours, dark enough for labels on the light bench. */
const TUBE_INK: Record<Condition, string> = { sensitive: "#0f6e5a", resistant: "#9a4316" };

function ItemIcon({ kind, color, size = 44 }: { kind: string; color: string; size?: number }) {
  // small schematic icons: bottle, tube, bead vial, tool, machine
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      {kind === "bottle" && (
        <>
          <rect x={15} y={4} width={10} height={6} rx={1.5} fill="#2a3353" stroke="#3b2620" />
          <path d="M12 12 h16 v20 a4 4 0 0 1 -4 4 h-8 a4 4 0 0 1 -4 -4 z" fill="#e8ecff" stroke="#3b2620" />
          <path d="M12 20 h16 v12 a4 4 0 0 1 -4 4 h-8 a4 4 0 0 1 -4 -4 z" fill={color} />
        </>
      )}
      {kind === "tube" && (
        <>
          <rect x={12} y={5} width={16} height={5} rx={2} fill="#dfe8ff" stroke="#3b2620" />
          <path d="M14 10 h12 v14 l-6 12 l-6 -12 z" fill="#f4f7ff" stroke="#3b2620" />
          <path d="M14 18 h12 v6 l-6 12 l-6 -12 z" fill={color} />
        </>
      )}
      {kind === "beads" && (
        <>
          <rect x={12} y={5} width={16} height={5} rx={2} fill="#dfe8ff" stroke="#3b2620" />
          <path d="M14 10 h12 v14 l-6 12 l-6 -12 z" fill="#f4f7ff" stroke="#3b2620" />
          {[[18, 20], [23, 22], [19, 26], [22, 16], [20, 31]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={2.3} fill={color} stroke="#3b2620" strokeWidth={0.6} />
          ))}
        </>
      )}
      {kind === "tool" && (
        <>
          <rect x={6} y={16} width={28} height={14} rx={3} fill="#2a3353" stroke="#3b2620" />
          <rect x={9} y={19} width={22} height={8} rx={2} fill={color} />
          <rect x={17} y={8} width={6} height={8} rx={1.5} fill="#8a94ab" stroke="#3b2620" />
        </>
      )}
      {kind === "machine" && (
        <>
          <rect x={5} y={10} width={30} height={24} rx={3} fill="#3c4c7a" stroke="#3b2620" />
          <rect x={9} y={14} width={22} height={9} rx={2} fill="#0e1630" />
          <rect x={11} y={16} width={12} height={5} rx={1} fill={color} />
          <circle cx={29} cy={29} r={2.2} fill="#5df2a4" />
        </>
      )}
    </svg>
  );
}

/** The player's tubes, seen up close. What is in them follows the actions done so far. */
function Rack({
  tubes,
  used,
  pouring,
  cells,
  magnet,
}: {
  tubes: Array<{ tube: number; condition: Condition }>;
  used: string[];
  pouring: string | null;
  /** Whole cells are still in the tube (before the lysis buffer). */
  cells: boolean;
  /** The magnet under the rack: null = this bench has none; otherwise on or off. */
  magnet: boolean | null;
}) {
  const has = (id: string) => used.includes(id);
  const liquids = used.map((id) => BENCH.get(id)).filter((it) => it && (it.kind === "bottle" || it.kind === "tube" || it.kind === "beads"));
  // beads are particles in the liquid: they raise its level but do not colour it
  const lastLiquid = liquids.filter((it) => it!.kind !== "beads").pop();
  const beads = has("oligo_dt_beads");
  // the liquid is taken off once (pipette after the magnet); otherwise each addition raises the level a little
  const removed = has("pipette");
  const level = Math.min(0.84, (removed ? 0.14 : 0.42) + (removed ? Math.max(0, liquids.length - 2) : liquids.length) * 0.08);
  const pour = pouring ? BENCH.get(pouring) : undefined;
  const W = 96;
  return (
    <svg viewBox={`0 0 ${tubes.length * W + 40} 250`} className="fp-rack-svg" role="img" aria-label="Your four sample tubes in a rack">
      {tubes.map((s, i) => {
        const x = 20 + i * W + W / 2;
        const top = 46;
        const bottom = 214;
        const bodyBottom = 150; // where the cone starts
        const y = bottom - (bottom - top - 14) * level;
        const liquid = lastLiquid ? lastLiquid.color : TUBE_COLORS[s.condition];
        return (
          <g key={s.tube}>
            {/* cap in the condition's colour: this never changes, it says which sample this is */}
            <rect x={x - 26} y={top - 20} width={52} height={18} rx={6} fill={TUBE_COLORS[s.condition]} stroke="#3b2620" strokeWidth={1.5} />
            <path d={`M${x - 22} ${top} H${x + 22} V${bodyBottom} L${x} ${bottom} L${x - 22} ${bodyBottom} Z`} fill="rgba(244,247,255,0.92)" stroke="#3b2620" strokeWidth={1.5} />
            <clipPath id={`fp-clip-${s.tube}`}>
              <path d={`M${x - 20.5} ${top + 1} H${x + 20.5} V${bodyBottom - 0.5} L${x} ${bottom - 2.5} L${x - 20.5} ${bodyBottom - 0.5} Z`} />
            </clipPath>
            <g clipPath={`url(#fp-clip-${s.tube})`}>
              <rect className="fp-liquid" x={x - 24} y={y} width={48} height={bottom - y} fill={liquid} opacity={0.85} />
              {/* whole cells, as a cloudy suspension: they are gone once the lysis buffer has burst them */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
                <circle
                  key={`c${k}`}
                  className="fp-cell"
                  cx={x - 13 + ((k * 11) % 27)}
                  cy={bottom - 16 - ((k * 17) % 46)}
                  r={cells ? 3.2 : 7}
                  opacity={cells ? 0.9 : 0}
                  fill="#fff1dc"
                  stroke="#c98a4b"
                  strokeWidth={0.8}
                />
              ))}
              {beads &&
                [0, 1, 2, 3, 4, 5, 6].map((k) => (
                  <circle
                    key={k}
                    className="fp-bead"
                    // magnet on: a tight cluster against the wall, beside the magnet; off: afloat in the liquid
                    cx={magnet ? x + 16 - (k % 2) * 6 : x - 12 + ((k * 9) % 26)}
                    cy={magnet ? bodyBottom - 4 - Math.floor(k / 2) * 7 : bottom - 22 - ((k * 13) % 44)}
                    r={3.6}
                    fill={BENCH.get("oligo_dt_beads")?.color ?? "#c9a26b"}
                    stroke="#3b2620"
                    strokeWidth={0.7}
                  />
                ))}
            </g>
            <text x={x} y={top - 6.5} textAnchor="middle" fontSize={12} fontWeight={800} fill="#3b2620">
              {s.tube}
            </text>
            <text x={x} y={242} textAnchor="middle" fontSize={11.5} fill={TUBE_INK[s.condition]} fontWeight={700}>
              {s.condition}
            </text>
            {magnet !== null && (
              <rect className="fp-magnet" x={x + 23} y={top + 30} width={9} height={74} rx={2} fill={magnet ? "#ff6b6b" : "#59627c"} stroke="#3b2620" strokeWidth={1.2} opacity={magnet ? 1 : 0.55} />
            )}
            {pour && (
              <g className="fp-pour">
                <rect x={x - 2.5} y={4} width={5} height={top - 26} rx={2.5} fill={pour.color} />
                <circle cx={x} cy={top - 22} r={4} fill={pour.color} />
              </g>
            )}
          </g>
        );
      })}
      {/* the rack bar */}
      <rect x={8} y={120} width={tubes.length * W + 24} height={16} rx={6} fill="rgba(92,55,38,0.92)" stroke="#3b2620" strokeWidth={1.2} />
    </svg>
  );
}

export function BenchStep({ step, onDone }: { step: BenchStepDef; onDone: () => void }) {
  const [done, setDone] = useState(0); // actions completed
  const [wrong, setWrong] = useState<string | null>(null);
  const [held, setHeld] = useState<string | null>(null); // picked up with a click or Enter
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: boolean; moved: boolean } | null>(null);
  const [pouring, setPouring] = useState<string | null>(null);
  const [micro, setMicro] = useState(false);
  /** True once the view inside the tube has been stepped to its last step. */
  const [sceneSeen, setSceneSeen] = useState(false);
  /** The switch on the rack (the magnet), if this bench has one. */
  const switchId = step.items.find((id) => BENCH.get(id)?.kind === "switch");
  const switchItem = switchId ? BENCH.get(switchId) : undefined;
  const [switchOn, setSwitchOn] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const rack = useRef<HTMLButtonElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const game = useStore((s) => s.game);
  const reduced = useStore((s) => s.ui.reducedMotion);
  const nSteps = SCENES.get(step.scene)?.steps.length ?? 0;
  const action = step.actions[done];
  const allDone = done >= step.actions.length;
  const advanced = step.actions.slice(0, done).filter((a) => a.advance).length;
  // once every action is done, the rest of the animation can be stepped through freely
  const gate = allDone ? nSteps : advanced;
  const used = step.actions.slice(0, done).map((a) => a.use);
  const last = done > 0 ? step.actions[done - 1] : undefined;
  // the bench is done when every action is done and the view inside the tube has been followed to its end
  useEffect(() => {
    if (allDone && sceneSeen) onDone();
  }, [allDone, sceneSeen, onDone]);

  // the player's own four tubes (Kit A = the player in solo play)
  const alloc = game?.allocation.locked;
  const mine = SAMPLES.filter((s) => !alloc || alloc[s.tube] === "A").slice(0, 4);

  const apply = (id: string) => {
    setHeld(null);
    setNote(null);
    if (!action || pouring) return;
    if (id !== action.use) {
      setWrong(id);
      return;
    }
    // the right item, but it only works while the switch is on (taking the liquid off with the beads afloat)
    if (action.needs && action.needs.item === switchId && !switchOn) {
      setWrong(null);
      setNote(t(action.needs.text));
      return;
    }
    setWrong(null);
    setPouring(id);
    const advance = action.advance;
    window.setTimeout(
      () => {
        setPouring(null);
        setDone((d) => d + 1);
        if (advance) setMicro(true); // look inside the tube: what did that do?
      },
      reduced ? 0 : 650,
    );
  };

  /** Turn the magnet on or off. Turning it on is itself an action when the procedure asks for it. */
  const toggleSwitch = () => {
    if (!switchId || pouring) return;
    const on = !switchOn;
    setSwitchOn(on);
    setWrong(null);
    setNote(null);
    if (on && action?.use === switchId) {
      const advance = action.advance;
      setPouring(switchId); // locks the bench while the beads travel to the wall
      window.setTimeout(
        () => {
          setPouring(null);
          setDone((d) => d + 1);
          if (advance) setMicro(true);
        },
        reduced ? 0 : 900,
      );
    }
  };

  const overRack = (x: number, y: number): boolean => {
    const r = rack.current?.getBoundingClientRect();
    return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const onDown = (id: string) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (allDone || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDrag({ id, x: e.clientX, y: e.clientY, over: false, moved: false });
  };
  const onMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!start.current || !drag) return;
    const moved = drag.moved || Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 6;
    setDrag({ id: drag.id, x: e.clientX, y: e.clientY, over: moved && overRack(e.clientX, e.clientY), moved });
  };
  const onUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag;
    start.current = null;
    setDrag(null);
    if (!d) return;
    if (d.moved) {
      if (overRack(e.clientX, e.clientY)) apply(d.id);
    } else setHeld(held === d.id ? null : d.id); // a click picks the item up (or puts it back)
  };

  const heldItem = held ? BENCH.get(held) : undefined;
  const dragItem = drag?.moved ? BENCH.get(drag.id) : undefined;

  return (
    <div className="fp" data-testid="bench">
      <div className="fp-head">
        <h3>{t(step.title)}</h3>
        <button className="btn" onClick={() => setMicro(true)} disabled={gate <= 0} data-testid="bench-micro-open">
          Look inside the tube
        </button>
      </div>
      <div className={`fp-task ${allDone ? "done" : ""}`} aria-live="polite" data-testid="bench-task">
        {allDone ? (
          <>
            <strong>
              <span className="mk-ok" aria-hidden />
              Bench work done.
            </strong>{" "}
            {sceneSeen ? "You followed everything that happened inside the tube: go on." : "Now look inside the tube and step through to the end."}
          </>
        ) : (
          <>
            <strong>
              Action {done + 1} of {step.actions.length}:
            </strong>{" "}
            {t(action!.say)} {action!.use !== switchId && <span className="fp-ask">Drag what does it onto your tubes.</span>}
          </>
        )}
      </div>
      <div className="fp-scene">
        <div className="fp-shelf" role="group" aria-label="On the shelf">
          {step.items.map((id) => {
            const it = BENCH.get(id);
            if (!it || it.kind === "switch") return null; // a switch lives on the rack, not on the shelf
            return (
              <button
                key={id}
                className={`fp-item ${held === id ? "held" : ""} ${drag?.id === id && drag.moved ? "dragging" : ""}`}
                onPointerDown={onDown(id)}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={() => {
                  start.current = null;
                  setDrag(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    setHeld(held === id ? null : id);
                  }
                }}
                disabled={allDone}
                aria-pressed={held === id}
                title={t(it.what)}
                data-testid={`bench-item-${id}`}
              >
                <ItemIcon kind={it.kind} color={it.color} />
                <span>{t(it.name)}</span>
              </button>
            );
          })}
        </div>
        <button
          ref={rack}
          className={`fp-rack ${drag?.over ? "over" : ""} ${held ? "armed" : ""}`}
          onClick={() => held && apply(held)}
          onKeyDown={(e) => e.stopPropagation()}
          aria-label={heldItem ? `Use ${t(heldItem.name)} on your tubes` : "Your tubes: drag an item here"}
          data-testid="bench-tube"
        >
          <Rack tubes={mine} used={used} pouring={pouring === switchId ? null : pouring} cells={step.items.includes("lysis_buffer") && !used.includes("lysis_buffer")} magnet={switchItem ? switchOn : null} />
          <div className="fp-rack-hint">{heldItem ? `Click the tubes to use: ${t(heldItem.name)}` : "your tubes"}</div>
        </button>
        {switchItem && (
          <div className="fp-switch-row">
            <button
              role="switch"
              aria-checked={switchOn}
              className={`fp-switch ${switchOn ? "on" : ""}`}
              onClick={toggleSwitch}
              disabled={!!pouring}
              title={t(switchItem.what)}
              data-testid={`bench-switch-${switchItem.id}`}
            >
              <span className="fp-switch-knob" aria-hidden />
              <span>
                {t(switchItem.name)}: <strong>{switchOn ? "ON" : "OFF"}</strong>
              </span>
            </button>
            <span className="fp-switch-what">{t(switchItem.what)}</span>
          </div>
        )}
      </div>
      {note && (
        <div className="feedback bad" style={{ marginTop: 8, fontSize: 14 }} data-testid="bench-note">
          <strong>Not yet.</strong> {note}
        </div>
      )}
      {last && !wrong && !note && (
        <div className="feedback" style={{ marginTop: 8, fontSize: 14 }} data-testid="bench-done">
          {t(last.done)}
        </div>
      )}
      {wrong && BENCH.get(wrong) && (
        <div className="feedback bad" style={{ marginTop: 8, fontSize: 14 }} data-testid="bench-wrong">
          <strong>Not this one.</strong> {t(BENCH.get(wrong)!.name)}: {t(BENCH.get(wrong)!.what)} You still need something to: {t(action?.say).replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase())}.
        </div>
      )}
      {dragItem && drag && (
        <div className="fp-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden>
          <ItemIcon kind={dragItem.kind} color={dragItem.color} size={52} />
        </div>
      )}
      {micro && (
        <div className="fp-micro" role="dialog" aria-label="Inside the tube" data-testid="bench-micro">
          <MicroscopeStep scene={step.scene} gate={gate} play={advanced - 1} idle="Nothing has been added yet." onComplete={() => setSceneSeen(true)} />
          <div className="fp-micro-foot">
            <span className="fp-micro-done">
              {allDone
                ? sceneSeen
                  ? "That is everything this bench step does inside the tube."
                  : "The bench work is done: use Step to follow the rest."
                : "The next step of this scene waits for your next action at the bench."}
            </span>
            <button className={`btn ${allDone && !sceneSeen ? "" : "primary"}`} onClick={() => setMicro(false)} autoFocus={!allDone} data-testid="bench-micro-close">
              {allDone ? "Close" : "Back to the bench"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
