/**
 * Hands-on bench work in first person (Act I): the player's four sample tubes
 * stand in a rack in front of them; reagents, tools and machines sit on the
 * shelf. Dragging the right item onto the tubes (or picking it up with a
 * click or Enter, then clicking the tubes) performs the action, and a panel
 * opens with the Magic Microscope showing what that did to the molecules.
 * Actions and items are content (sequences/act1.yaml, bench.yaml).
 */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { SAMPLES, t, type Step } from "@ttt/shared";
import { BENCH, SCENES } from "../../content";
import { useStore } from "../../store";
import { MicroscopeStep } from "./Microscope";

type BenchStepDef = Extract<Step, { type: "bench" }>;

/** Sample tube colours, shared with the world art: untreated teal, dexamethasone orange. */
export const TUBE_COLORS = { untrt: "#4fd1a5", trt: "#ff9f5a" } as const;

function ItemIcon({ kind, color, size = 44 }: { kind: string; color: string; size?: number }) {
  // small schematic icons: bottle, tube, bead vial, tool, machine
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      {kind === "bottle" && (
        <>
          <rect x={15} y={4} width={10} height={6} rx={1.5} fill="#2a3353" stroke="#0b1020" />
          <path d="M12 12 h16 v20 a4 4 0 0 1 -4 4 h-8 a4 4 0 0 1 -4 -4 z" fill="#e8ecff" stroke="#0b1020" />
          <path d="M12 20 h16 v12 a4 4 0 0 1 -4 4 h-8 a4 4 0 0 1 -4 -4 z" fill={color} />
        </>
      )}
      {kind === "tube" && (
        <>
          <rect x={12} y={5} width={16} height={5} rx={2} fill="#dfe8ff" stroke="#0b1020" />
          <path d="M14 10 h12 v14 l-6 12 l-6 -12 z" fill="#f4f7ff" stroke="#0b1020" />
          <path d="M14 18 h12 v6 l-6 12 l-6 -12 z" fill={color} />
        </>
      )}
      {kind === "beads" && (
        <>
          <rect x={12} y={5} width={16} height={5} rx={2} fill="#dfe8ff" stroke="#0b1020" />
          <path d="M14 10 h12 v14 l-6 12 l-6 -12 z" fill="#f4f7ff" stroke="#0b1020" />
          {[[18, 20], [23, 22], [19, 26], [22, 16], [20, 31]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={2.3} fill={color} stroke="#0b1020" strokeWidth={0.6} />
          ))}
        </>
      )}
      {kind === "tool" && (
        <>
          <rect x={6} y={16} width={28} height={14} rx={3} fill="#2a3353" stroke="#0b1020" />
          <rect x={9} y={19} width={22} height={8} rx={2} fill={color} />
          <rect x={17} y={8} width={6} height={8} rx={1.5} fill="#8a94ab" stroke="#0b1020" />
        </>
      )}
      {kind === "machine" && (
        <>
          <rect x={5} y={10} width={30} height={24} rx={3} fill="#3c4c7a" stroke="#0b1020" />
          <rect x={9} y={14} width={22} height={9} rx={2} fill="#0e1630" />
          <rect x={11} y={16} width={12} height={5} rx={1} fill={color} />
          <circle cx={29} cy={29} r={2.2} fill="#5df2a4" />
        </>
      )}
    </svg>
  );
}

/** The player's tubes, seen up close. What is in them follows the actions done so far. */
function Rack({ tubes, used, pouring }: { tubes: Array<{ tube: number; condition: "untrt" | "trt" }>; used: string[]; pouring: string | null }) {
  const has = (id: string) => used.includes(id);
  const liquids = used.map((id) => BENCH.get(id)).filter((it) => it && (it.kind === "bottle" || it.kind === "tube" || it.kind === "beads"));
  const lastLiquid = liquids[liquids.length - 1];
  const beads = has("oligo_dt_beads");
  const magnet = has("magnet") && !has("heat_block");
  // the liquid is taken off once (pipette after the magnet); otherwise each addition raises the level a little
  const removed = has("pipette");
  const level = Math.min(0.82, (removed ? 0.14 : 0.3) + (removed ? Math.max(0, liquids.length - 2) : liquids.length) * 0.09);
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
            <rect x={x - 26} y={top - 20} width={52} height={18} rx={6} fill={TUBE_COLORS[s.condition]} stroke="#0b1020" strokeWidth={1.5} />
            <path d={`M${x - 22} ${top} H${x + 22} V${bodyBottom} L${x} ${bottom} L${x - 22} ${bodyBottom} Z`} fill="rgba(244,247,255,0.92)" stroke="#0b1020" strokeWidth={1.5} />
            <clipPath id={`fp-clip-${s.tube}`}>
              <path d={`M${x - 20.5} ${top + 1} H${x + 20.5} V${bodyBottom - 0.5} L${x} ${bottom - 2.5} L${x - 20.5} ${bodyBottom - 0.5} Z`} />
            </clipPath>
            <g clipPath={`url(#fp-clip-${s.tube})`}>
              <rect className="fp-liquid" x={x - 24} y={y} width={48} height={bottom - y} fill={liquid} opacity={0.85} />
              {beads &&
                [0, 1, 2, 3, 4, 5, 6].map((k) => (
                  <circle
                    key={k}
                    className="fp-bead"
                    cx={magnet ? x + 15 - (k % 2) * 4 : x - 12 + ((k * 9) % 26)}
                    cy={magnet ? bodyBottom - 6 - k * 9 : bottom - 22 - ((k * 13) % 44)}
                    r={3.6}
                    fill={BENCH.get("oligo_dt_beads")?.color ?? "#c9a26b"}
                    stroke="#0b1020"
                    strokeWidth={0.7}
                  />
                ))}
            </g>
            <text x={x} y={top - 6.5} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0b1020">
              {s.tube}
            </text>
            <text x={x} y={242} textAnchor="middle" fontSize={11.5} fill={TUBE_COLORS[s.condition]} fontWeight={700}>
              {s.condition === "trt" ? "dexamethasone" : "untreated"}
            </text>
            {magnet && <rect x={x + 23} y={top + 30} width={9} height={74} rx={2} fill="#ff6b6b" stroke="#0b1020" strokeWidth={1.2} />}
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
      <rect x={8} y={120} width={tubes.length * W + 24} height={16} rx={6} fill="rgba(40,52,84,0.9)" stroke="#0b1020" strokeWidth={1.2} />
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
  useEffect(() => {
    if (allDone) onDone();
  }, [allDone, onDone]);

  // the player's own four tubes (Kit A = the player in solo play)
  const alloc = game?.allocation.locked;
  const mine = SAMPLES.filter((s) => !alloc || alloc[s.tube] === "A").slice(0, 4);

  const apply = (id: string) => {
    setHeld(null);
    if (!action || pouring) return;
    if (id !== action.use) {
      setWrong(id);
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
        <h3>🧪 {t(step.title)}</h3>
        <button className="btn" onClick={() => setMicro(true)} disabled={gate <= 0} data-testid="bench-micro-open">
          🔬 Look inside the tube
        </button>
      </div>
      <div className={`fp-task ${allDone ? "done" : ""}`} aria-live="polite" data-testid="bench-task">
        {allDone ? (
          <>
            <strong>✔ Bench work done.</strong> Look inside the tube to step through the rest, then go on.
          </>
        ) : (
          <>
            <strong>
              Action {done + 1} of {step.actions.length}:
            </strong>{" "}
            {t(action!.say)} <span className="fp-ask">Drag what does it onto your tubes.</span>
          </>
        )}
      </div>
      <div className="fp-scene">
        <div className="fp-shelf" role="group" aria-label="On the shelf">
          {step.items.map((id) => {
            const it = BENCH.get(id);
            if (!it) return null;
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
          <Rack tubes={mine} used={used} pouring={pouring} />
          <div className="fp-rack-hint">{heldItem ? `Click the tubes to use: ${t(heldItem.name)}` : "your tubes"}</div>
        </button>
      </div>
      {last && !wrong && (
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
          <div className="fp-micro-head">
            <strong>🔬 Inside the tube</strong>
            {last && <span className="fp-micro-done">{t(last.done)}</span>}
            <button className="btn primary" onClick={() => setMicro(false)} autoFocus data-testid="bench-micro-close">
              {allDone ? "Close" : "Back to the bench"}
            </button>
          </div>
          <MicroscopeStep scene={step.scene} gate={gate} play={advanced - 1} idle="Nothing has been added yet." />
        </div>
      )}
    </div>
  );
}
