/**
 * Brief manual of one real tool (content: manuals.yaml): only how to run it
 * and what its essential options do, plus a link to the official
 * documentation. Shown beside the terminal (button or `man <tool>`).
 *
 * A manual with an `advanced` block has two views (instructor, 2026-12-02):
 * Basic (the default) shows only what the required task needs; Advanced adds
 * the options of the optional tasks. The choice is kept in this browser.
 */
import { useState } from "react";
import { t, type Manual } from "@ttt/shared";
import { MANUALS, uiText } from "../content";
import { loadManualLevel, saveManualLevel, type ManualLevel } from "./prefs";

function OptionsTable({ options }: { options: Manual["options"] }) {
  return (
    <table className="manual-opts">
      <tbody>
        {options.map((o) => (
          <tr key={o.flag}>
            <th scope="row">
              <code>{o.flag}</code>
              {o.arg && <span className="arg"> {o.arg}</span>}
            </th>
            <td>{t(o.what)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ManualView({ id, onClose, mode }: { id: string; onClose?: () => void; mode?: "dock" | "page" }) {
  const [level, setLevelState] = useState<ManualLevel>(loadManualLevel);
  const m = MANUALS.get(id);
  if (!m) return null;
  const Heading = mode === "page" ? "h1" : "h3";
  const Subheading = mode === "page" ? "h2" : "h4";
  const adv = level === "advanced" ? m.advanced : undefined;
  const setLevel = (l: ManualLevel) => {
    setLevelState(l);
    saveManualLevel(l);
  };
  const synopsis = [...m.synopsis, ...(adv?.synopsis ?? [])];
  const examples = [...m.examples, ...(adv?.examples ?? [])];
  const notes = [...m.notes, ...(adv?.notes ?? [])];
  return (
    <div className="manual" data-testid={`manual-page-${id}`} data-level={m.advanced ? level : undefined}>
      <header className="doc-head">
        <Heading>
          {uiText("manual_title", { name: m.name })} <span className="badge">{m.version}</span>
        </Heading>
        {onClose && (
          <button className="btn" onClick={onClose} data-testid="manual-close" autoFocus>
            Close
          </button>
        )}
      </header>
      <div className="doc-body" tabIndex={mode === "dock" ? 0 : undefined}
        onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === " ") e.stopPropagation(); }}>
        {m.advanced && (
          <div className="manual-level" role="group" aria-label={uiText("manual_level_label")}
            onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") e.stopPropagation(); }}>
            {(["basic", "advanced"] as const).map((l) => (
              <button key={l} className={`btn${level === l ? " primary" : ""}`} aria-pressed={level === l}
                onClick={() => setLevel(l)} data-testid={`manual-level-${l}`}>
                {uiText(`manual_level_${l}`)}
              </button>
            ))}
            <span className="manual-level-note">
              {uiText(`manual_level_${level}_note`, { deeper: uiText("term_going_deeper_label") })}
            </span>
          </div>
        )}
        <p className="manual-summary">
          {t(m.summary)}
          {adv?.summary && ` ${t(adv.summary)}`}
        </p>
        <Subheading>How to run it</Subheading>
        <pre className="manual-code">{synopsis.join("\n")}</pre>
        <Subheading>Options you need here</Subheading>
        <OptionsTable options={m.options} />
        {adv && adv.options.length > 0 && (
          <>
            <Subheading>{uiText("manual_more_options")}</Subheading>
            <OptionsTable options={adv.options} />
          </>
        )}
        {examples.length > 0 && (
          <>
            <Subheading>Example{examples.length > 1 ? "s" : ""} (other files, same pattern)</Subheading>
            <pre className="manual-code">{examples.join("\n\n")}</pre>
          </>
        )}
        {notes.length > 0 && (
          <ul className="manual-notes">
            {notes.map((n) => (
              <li key={t(n)}>{t(n)}</li>
            ))}
          </ul>
        )}
        <p className="manual-link">
          <a href={m.docs_url} target="_blank" rel="noopener noreferrer" data-testid="manual-docs-link">
            {m.docs_label}
          </a>{" "}
          <span className="file-note">(official documentation; opens in a new browser tab and needs an internet connection)</span>
        </p>
      </div>
    </div>
  );
}

export function ManualPage({ id }: { id: string }) {
  return (
    <main className="standalone-manual" data-testid="standalone-manual">
      {MANUALS.has(id) ? <ManualView id={id} mode="page" /> : (
        <div className="manual-not-found">
          <h1>{uiText("manual_not_found")}</h1>
          <a href={window.location.pathname} data-testid="manual-back-to-game">{uiText("manual_back_to_game")}</a>
        </div>
      )}
    </main>
  );
}
