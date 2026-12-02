/**
 * Brief manual of one real tool (content: manuals.yaml): only how to run it
 * and what its essential options do, plus a link to the official documentation.
 * Shown beside the terminal (button or `man <tool>`).
 */
import { useState } from "react";
import { t, type Manual } from "@ttt/shared";
import { MANUALS, uiText } from "../content";
import { loadManualLevel, saveManualLevel, type ManualLevel } from "./prefs";

export interface ManualSlidePart {
  no: 1 | 2;
  options: [number, number];
}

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

export function ManualView({ id, onClose, mode, slide }: {
  id: string;
  onClose?: () => void;
  mode?: "dock" | "page";
  slide?: { advanced?: true; part?: ManualSlidePart };
}) {
  const [level, setLevelState] = useState<ManualLevel>(loadManualLevel);
  const m = MANUALS.get(id);
  if (!m) return null;
  const Heading = mode === "page" ? "h1" : "h3";
  const Subheading = mode === "page" ? "h2" : "h4";
  const slideLevel = slide?.advanced ? "advanced" : "basic";
  const section = slide?.advanced ? m.advanced! : m;
  const adv = !slide && level === "advanced" ? m.advanced : undefined;
  const setLevel = (l: ManualLevel) => {
    setLevelState(l);
    saveManualLevel(l);
  };
  const synopsis = [...section.synopsis, ...(adv?.synopsis ?? [])];
  const examples = [...section.examples, ...(adv?.examples ?? [])];
  const notes = [...section.notes, ...(adv?.notes ?? [])];
  const part = slide?.part;
  const options = part ? section.options.slice(...part.options) : section.options;
  return (
    <div className="manual" data-testid={`manual-page-${id}`} data-level={m.advanced ? (slide ? slideLevel : level) : undefined}>
      <header className="doc-head">
        <Heading>
          {uiText("manual_title", { name: m.name })} <span className="badge">{m.version}</span>
          {slide && m.advanced && <span className="badge">{uiText(`manual_level_${slideLevel}`)}</span>}
          {part && <span className="badge">{uiText("slides_manual_part", { n: part.no, of: 2 })}</span>}
        </Heading>
        {onClose && (
          <button className="btn" onClick={onClose} data-testid="manual-close" autoFocus>
            Close
          </button>
        )}
      </header>
      <div className="doc-body" tabIndex={mode === "dock" ? 0 : undefined}
        onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === " ") e.stopPropagation(); }}>
        {m.advanced && !slide && (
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
        {part?.no !== 2 && (
          <>
            {section.summary && (
              <p className="manual-summary">
                {t(section.summary)}
                {adv?.summary && ` ${t(adv.summary)}`}
              </p>
            )}
            {synopsis.length > 0 && (
              <>
                <Subheading>How to run it</Subheading>
                <pre className="manual-code">{synopsis.join("\n")}</pre>
              </>
            )}
          </>
        )}
        {options.length > 0 && (
          <>
            <Subheading>{slide?.advanced ? uiText("manual_more_options") : "Options you need here"}</Subheading>
            <OptionsTable options={options} />
          </>
        )}
        {adv && adv.options.length > 0 && (
          <>
            <Subheading>{uiText("manual_more_options")}</Subheading>
            <OptionsTable options={adv.options} />
          </>
        )}
        {part?.no !== 1 && (
          <>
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
          </>
        )}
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
