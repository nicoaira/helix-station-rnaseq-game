import { useEffect, useState } from "react";
import { classifyAllocation, SAMPLES, t, type Card } from "@ttt/shared";
import { CARDS, GUIDES, MANUALS } from "../content";
import { me, useStore } from "../store";
import { GuideView } from "./Guide";
import { ManualView } from "./Manual";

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
  /** A guide or manual opened from the Library (for study after class). */
  const [doc, setDoc] = useState<{ kind: "guide" | "manual"; id: string } | null>(null);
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
  if (doc) {
    return (
      <div className="panel wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-testid="notebook-doc">
        {doc.kind === "guide" ? <GuideView id={doc.id} onClose={() => setDoc(null)} /> : <ManualView id={doc.id} onClose={() => setDoc(null)} />}
      </div>
    );
  }
  const guides = [...GUIDES.values()];
  return (
    <div className="panel wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" data-testid="notebook">
      <header>
        <h2>Lab Notebook</h2>
        <button className="btn" onClick={onClose} aria-label="Close" autoFocus data-testid="notebook-close">
          <span className="icon-x" aria-hidden />
        </button>
      </header>
      <div className="body">
        <h3 style={{ marginTop: 0 }}>Experiment</h3>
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
        {p && Object.keys(p.choices).length > 0 && (
          <p style={{ color: "var(--muted)" }}>
            Your decisions:{" "}
            {Object.entries(p.choices)
              .map(([k, v]) => `${k} = ${String(v)}`)
              .join(" · ")}
            {alloc && p.checkpoints.includes("launchkey") && ` · design class: ${classifyAllocation(alloc)}`}
          </p>
        )}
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
