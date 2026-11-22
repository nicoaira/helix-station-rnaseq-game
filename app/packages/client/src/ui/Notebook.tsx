import { useEffect, useState } from "react";
import { CHECKPOINTS, classifyAllocation, SAMPLES, t, type Card, type SceneId } from "@ttt/shared";
import { CARDS, CONTENT, GUIDES, MANUALS, SCENES } from "../content";
import { me, useStore } from "../store";
import { GuideView } from "./Guide";
import { ManualView } from "./Manual";
import { MicroscopeStep } from "./steps/Microscope";

const DECKS = [
  ["bench", "Bench Deck"],
  ["flow", "Flow Deck"],
  ["observatory", "Observatory Deck"],
] as const;

/**
 * The station map: every place of the expedition in the order of the path, with what the trainee leaves it with.
 * It shows where they are, what is done and what comes next, and it is the plan of a whole RNA-seq analysis.
 */
function StationMap() {
  const game = useStore((s) => s.game);
  const here = useStore((s) => s.ui.room);
  const reached = me(game)?.checkpoints ?? [];
  const next = CHECKPOINTS.find((c) => !reached.includes(c.id));
  return (
    <div className="station-map" data-testid="station-map">
      {DECKS.map(([deck, name]) => (
        <div key={deck} className="deck-row">
          <div className="deck-name">{name}</div>
          <ol>
            {CONTENT.rooms
              .filter((r) => r.deck === deck)
              .map((r) => {
                const cps = CHECKPOINTS.filter((c) => c.room === r.id);
                const done = cps.length > 0 ? cps.every((c) => reached.includes(c.id)) : reached.length > 0;
                const state = r.id === here ? "here" : next?.room === r.id ? "next" : done ? "done" : "";
                return (
                  <li key={r.id} className={`place ${state} ${done ? "is-done" : ""}`} data-testid={`map-${r.id}`}>
                    <span className="place-name">
                      {done && <span className="mk-ok" aria-hidden />}
                      {t(r.name)}
                    </span>
                    {r.makes !== undefined && <span className="place-makes">{t(r.makes)}</span>}
                    {state === "here" && <span className="place-flag">you are here</span>}
                    {state === "next" && <span className="place-flag next">next</span>}
                  </li>
                );
              })}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** Every Microscope scene of a station: in its steps, at its bench, and in the guides it opens. */
function scenesOfSequence(seq: (typeof CONTENT.sequences)[number]): SceneId[] {
  const out: SceneId[] = [];
  for (const st of seq.steps) {
    if (st.type === "microscope" || st.type === "bench") out.push(st.scene);
    if (st.type === "guide") for (const pg of GUIDES.get(st.guide)?.pages ?? []) if (pg.type === "scene") out.push(pg.scene);
  }
  return out;
}

export function RealityCard({ card }: { card: Card }) {
  return (
    <div className="card" data-testid={`card-${card.id}`}>
      <span className={`tag ${card.provenance}`}>{card.provenance}</span>
      <h3 style={{ margin: "8px 0 4px" }}>{t(card.title)}</h3>
      <p style={{ margin: 0 }}>{t(card.body)}</p>
      <dl>
        <dt>Real tool</dt>
        <dd>{card.real_tool}</dd>
        {card.real_command && (
          <>
            <dt>Command</dt>
            <dd>
              <code>{card.real_command}</code>
            </dd>
          </>
        )}
        {card.real_output && (
          <>
            <dt>Output</dt>
            <dd>
              <code>{card.real_output}</code>
            </dd>
          </>
        )}
        <dt>Look for</dt>
        <dd>{t(card.look_for)}</dd>
        <dt>Facts</dt>
        <dd className="mono">{card.facts.join(", ")}</dd>
      </dl>
    </div>
  );
}

export function Notebook({ onClose }: { onClose: () => void }) {
  const game = useStore((s) => s.game);
  const p = me(game);
  const alloc = game?.allocation.locked;
  /** A guide, a manual or a Microscope scene opened from the Notebook (for study after class, or for the projector). */
  const [doc, setDoc] = useState<{ kind: "guide" | "manual"; id: string } | { kind: "scene"; id: SceneId } | null>(null);
  // Esc in a guide or manual closes only that page and goes back to the Notebook (the game's own Esc would close the Notebook too)
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setDoc(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [doc]);
  if (doc?.kind === "scene") {
    return (
      <div className="panel wide scene-panel" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-testid="notebook-doc">
        <div className="body">
          <MicroscopeStep
            scene={doc.id}
            headExtra={
              <button className="btn" onClick={() => setDoc(null)} autoFocus data-testid="scene-close">
                Back to the Notebook
              </button>
            }
          />
        </div>
      </div>
    );
  }
  if (doc) {
    return (
      <div className="panel wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-testid="notebook-doc">
        {doc.kind === "guide" ? <GuideView id={doc.id} onClose={() => setDoc(null)} /> : <ManualView id={doc.id} onClose={() => setDoc(null)} />}
      </div>
    );
  }
  const guides = [...GUIDES.values()];
  // the Microscope shelf: scenes of the stations already done (every scene for the Station Director, who projects them)
  const director = game?.mode === "rehearsal";
  const started = (p?.checkpoints.length ?? 0) > 0 || (p?.cards.length ?? 0) > 0;
  const shelf: Array<{ id: SceneId; open: boolean }> = [];
  for (const seq of CONTENT.sequences)
    for (const id of scenesOfSequence(seq)) {
      const open = director || (seq.completes ? !!p?.checkpoints.includes(seq.completes) : started);
      const seen = shelf.find((x) => x.id === id);
      if (seen) seen.open ||= open;
      else shelf.push({ id, open });
    }
  // scenes that no station shows by itself (the "deeper" guides of the Library, the overview): open once the expedition
  // has started; the overview names the three genes, so it waits until the Volcano has revealed them
  for (const id of SCENES.keys() as IterableIterator<SceneId>)
    if (!shelf.some((x) => x.id === id)) shelf.push({ id, open: director || (id === "overview" ? !!p?.checkpoints.includes("volcano") : started) });
  // decisions, in the trainee's words: the station and the option chosen (not the internal keys)
  const decisions = CONTENT.sequences.flatMap((seq) =>
    seq.steps.flatMap((st) => {
      if (st.type !== "decision" || p?.choices[st.key] === undefined) return [];
      const opt = st.options.find((o) => o.value === p.choices[st.key]);
      return opt ? [{ key: st.key, where: t(seq.title), text: t(opt.text) }] : [];
    }),
  );
  return (
    <div className="panel wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-testid="notebook">
      <header>
        <h2>Lab Notebook</h2>
        <button className="btn" onClick={onClose} aria-label="Close" autoFocus data-testid="notebook-close">
          <span className="icon-x" aria-hidden />
        </button>
      </header>
      <div className="body">
        <h3 style={{ marginTop: 0 }}>Station map</h3>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>The expedition, place by place, and what you leave each place with. Together they are a whole RNA-seq analysis.</p>
        <StationMap />
        <h3>Experiment</h3>
        {alloc ? (
          <table className="data">
            <thead>
              <tr>
                <th>Tube</th>
                <th>Sample</th>
                <th>Cell line</th>
                <th>Condition</th>
                <th>Kit</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLES.map((s) => (
                <tr key={s.tube}>
                  <td>{s.tube}</td>
                  <td className="mono">{s.name}</td>
                  <td>{s.line}</td>
                  <td>{s.condition}</td>
                  <td style={{ color: alloc[s.tube] === "A" ? "var(--kit-a)" : "var(--kit-b)", fontWeight: 700 }}>Kit {alloc[s.tube]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ color: "var(--muted)" }}>No design locked yet — visit the Briefing Corner.</p>
        )}
        {decisions.length > 0 && (
          <>
            <h4 style={{ margin: "12px 0 4px" }}>Your decisions</h4>
            <ul className="decisions" data-testid="notebook-decisions">
              {decisions.map((d) => (
                <li key={d.key}>
                  <span className="where">{d.where}:</span> {d.text}
                </li>
              ))}
              {alloc && p?.checkpoints.includes("launchkey") && (
                <li>
                  <span className="where">Your tube split:</span> {classifyAllocation(alloc)}
                </li>
              )}
            </ul>
          </>
        )}
        <h3>Magic Microscope</h3>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          {director
            ? "Every scene on Helix Station, to show on the class screen."
            : "The scenes of the stations you have finished, to watch again. The others open as you go."}
        </p>
        <div className="library" data-testid="scene-shelf">
          {shelf.map(({ id, open }) => (
            <button key={id} className="btn" disabled={!open} onClick={() => setDoc({ kind: "scene", id })} data-testid={`shelf-${id}`}>
              <span className="lib-kind scene">Scene</span>
              {open ? t(SCENES.get(id)!.title) : "not seen yet"}
            </button>
          ))}
        </div>
        <h3>Library</h3>
        <p style={{ color: "var(--muted)", marginTop: 0 }}>
          Every guide and manual of the station, to read again at your own pace. "Deeper" = more detail than the class needs. In a guide, switch to
          Advanced to see every page.
        </p>
        <div className="library" data-testid="library">
          {guides.map((g) => (
            <button key={g.id} className="btn" onClick={() => setDoc({ kind: "guide", id: g.id })} data-testid={`library-${g.id}`}>
              <span className={`lib-kind ${g.deeper ? "deeper" : ""}`}>{g.deeper ? "Deeper" : "Guide"}</span>
              {t(g.title)}
            </button>
          ))}
          {[...MANUALS.values()].map((m) => (
            <button key={m.id} className="btn" onClick={() => setDoc({ kind: "manual", id: m.id })} data-testid={`library-manual-${m.id}`}>
              <span className="lib-kind manual">Manual</span>
              {m.name}
            </button>
          ))}
        </div>
        <h3>Reality Cards ({p?.cards.length ?? 0} / {CARDS.size})</h3>
        <div className="grid2">
          {[...CARDS.values()].map((c) =>
            p?.cards.includes(c.id) ? (
              <RealityCard key={c.id} card={c} />
            ) : (
              <div key={c.id} className="card locked">
                <span className="tag">locked</span>
                <h3 style={{ margin: "8px 0 0" }}>{t(c.title)}</h3>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
