/**
 * Illustrated guide (content: guides*.yaml): classroom-style slides mixed
 * with Magic Microscope animations. Everyone sees every page (one route,
 * ADR-0018). Every page can name the real command-line options that control
 * what it explains.
 */
import { Fragment, useEffect, useState } from "react";
import { t, type GuidePage } from "@ttt/shared";
import { GUIDES } from "../content";
import { useStore } from "../store";
import { MicroscopeStep, ParamChips } from "./steps/Microscope";

export function GuideView({ id, onClose, onDone }: { id: string; onClose?: () => void; onDone?: () => void }) {
  const guide = GUIDES.get(id);
  const [i, setI] = useState(0);
  /** Scene pages whose animation has been stepped to the end (by page index). */
  const [sceneSeen, setSceneSeen] = useState<Record<number, boolean>>({});
  const pages = guide?.pages ?? [];
  const idx = Math.min(i, Math.max(0, pages.length - 1));
  const last = idx === pages.length - 1;
  useEffect(() => {
    if (last) onDone?.();
  }, [last, onDone]);
  // K-mer (ADR-0008) is told which guide page is open (its text, never the picture, is in the helper's index)
  useEffect(() => {
    useStore.getState().setUi({ helperGuide: { guide: id, page: idx } });
  }, [id, idx]);
  useEffect(() => () => useStore.getState().setUi({ helperGuide: null }), []);
  if (!guide || pages.length === 0) return null;
  const page = pages[idx]!;
  const count = (
    <span className="count" data-testid="guide-count">
      {idx + 1} / {pages.length}
    </span>
  );
  const tools = onClose && (
    <button className="btn" onClick={onClose} data-testid="guide-close">
      Close
    </button>
  );
  const isScene = page.type === "scene";
  const prev = (
    <button className="btn" disabled={idx === 0} onClick={() => setI(idx - 1)} data-testid="guide-prev">
      <span className="arr-l" aria-hidden />
      Previous page
    </button>
  );
  // on a scene page the main button is the scene's own Step, until its last step has been seen
  const next = (
    <button className={`btn ${isScene && !sceneSeen[idx] ? "" : "primary"}`} disabled={last} onClick={() => setI(idx + 1)} data-testid="guide-next">
      Next page
      <span className="arr-r" aria-hidden />
    </button>
  );
  if (page.type === "scene")
    // a scene page gives its height to the picture: the guide's buttons sit in the scene's own title and control rows
    return (
      <div className="guide on-scene" data-testid={`guide-${id}`}>
        <div className="doc-body guide-body">
          <MicroscopeStep
            scene={page.scene}
            embedded
            key={`${id}-${idx}`}
            headExtra={
              <>
                <span className="guide-page-of" title={t(guide.title)}>
                  page {count}
                </span>
                {tools}
              </>
            }
            navBefore={prev}
            navAfter={next}
            onComplete={() => setSceneSeen((m) => ({ ...m, [idx]: true }))}
          />
        </div>
      </div>
    );
  return (
    <div className="guide" data-testid={`guide-${id}`}>
      <header className="doc-head">
        <h3>{t(guide.title)}</h3>
        {tools}
      </header>
      <div className="doc-body guide-body">
        <PageView page={page} key={`${id}-${idx}`} />
      </div>
      <footer className="guide-nav">
        {prev}
        <span className="guide-dots" aria-label={`Page ${idx + 1} of ${pages.length}`}>
          {pages.map((_, k) => (
            <button key={k} className={`dot ${k === idx ? "on" : ""}`} onClick={() => setI(k)} aria-label={`Go to page ${k + 1}`} />
          ))}
          {count}
        </span>
        {next}
      </footer>
    </div>
  );
}

type Slide = Exclude<GuidePage, { type: "scene" }>;

/** Lanes side by side, each a column of boxes, joined into one shared box (e.g. two routes to Salmon's counts). */
function FlowView({ flow }: { flow: NonNullable<Slide["flow"]> }) {
  return (
    <figure className="slide-flow" data-testid="guide-flow">
      <div className="flow-lanes" style={{ gridTemplateColumns: `repeat(${flow.lanes.length}, minmax(0, 1fr))` }}>
        {flow.lanes.map((lane, k) => (
          <section key={k} className={`flow-lane${lane.ours ? " ours" : ""}`} aria-label={t(lane.label)}>
            <header className="flow-label">
              <span>{t(lane.label)}</span>
              {lane.code && <code>{lane.code}</code>}
            </header>
            {/* the arrows stretch: a lane with fewer boxes gets longer arrows, so the lanes end level */}
            <div className="flow-steps">
              {lane.steps.map((s, j) => (
                <Fragment key={j}>
                  {j > 0 && <span className="flow-arrow" aria-hidden />}
                  <div className="flow-box">{t(s)}</div>
                </Fragment>
              ))}
            </div>
            {lane.note && <p className="flow-note">{t(lane.note)}</p>}
          </section>
        ))}
      </div>
      <div className="flow-join">
        <span>{t(flow.join)}</span>
        {flow.out && <code className="flow-out">{flow.out}</code>}
      </div>
    </figure>
  );
}

/** A guide's slide page; also drawn, unchanged, on the class slides (ui/handout, ADR-0030). */
export function PageView({ page }: { page: Slide }) {
  return (
    <section className="slide" data-testid="guide-slide">
      <h2>{t(page.title)}</h2>
      {page.bullets.length > 0 && (
        <ul className="slide-bullets">
          {page.bullets.map((b) => (
            <li key={t(b)}>{t(b)}</li>
          ))}
        </ul>
      )}
      {page.flow && <FlowView flow={page.flow} />}
      {page.code && <pre className="manual-code">{page.code}</pre>}
      {page.table && (
        <table className="slide-table">
          <thead>
            <tr>
              {page.table.head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.table.rows.map((r, k) => (
              <tr key={k}>
                {r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <ParamChips params={page.params} />
    </section>
  );
}
