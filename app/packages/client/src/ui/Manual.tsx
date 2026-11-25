/**
 * Brief manual of one real tool (content: manuals.yaml): only how to run it
 * and what its essential options do, plus a link to the official
 * documentation. Shown beside the terminal (button or `man <tool>`).
 */
import { t } from "@ttt/shared";
import { MANUALS, uiText } from "../content";
import { useStore } from "../store";
import { LevelToggle } from "./steps/Microscope";

export function ManualView({ id, onClose, mode }: { id: string; onClose?: () => void; mode?: "dock" | "page" }) {
  const m = MANUALS.get(id);
  const level = useStore((s) => s.ui.guideLevel);
  if (!m) return null;
  const options = m.options.filter((o) => level === "advanced" || !o.advanced);
  const hidden = m.options.length - options.length;
  const Heading = mode === "page" ? "h1" : "h3";
  const Subheading = mode === "page" ? "h2" : "h4";
  return (
    <div className="manual" data-testid={`manual-page-${id}`}>
      <header className="doc-head">
        <Heading>
          {uiText("manual_title", { name: m.name })} <span className="badge">{m.version}</span>
        </Heading>
        {m.options.some((o) => o.advanced) && <LevelToggle />}
        {onClose && (
          <button className="btn" onClick={onClose} data-testid="manual-close" autoFocus>
            Close
          </button>
        )}
      </header>
      <div className="doc-body" tabIndex={mode === "dock" ? 0 : undefined}
        onKeyDown={(e) => { if (e.target === e.currentTarget && e.key === " ") e.stopPropagation(); }}>
        <p className="manual-summary">{t(m.summary)}</p>
        <Subheading>How to run it</Subheading>
        <pre className="manual-code">{m.synopsis.join("\n")}</pre>
        <Subheading>Options you need here</Subheading>
        <table className="manual-opts">
          <tbody>
            {options.map((o) => (
              <tr key={o.flag} className={o.advanced ? "adv" : ""}>
                <th scope="row">
                  <code>{o.flag}</code>
                  {o.arg && <span className="arg"> {o.arg}</span>}
                </th>
                <td>{t(o.what)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {hidden > 0 && <p className="file-note">Advanced shows {hidden} more option{hidden > 1 ? "s" : ""} that nf-core/rnaseq sets for you.</p>}
        {m.examples.length > 0 && (
          <>
            <Subheading>Example{m.examples.length > 1 ? "s" : ""} (other files, same pattern)</Subheading>
            <pre className="manual-code">{m.examples.join("\n\n")}</pre>
          </>
        )}
        {m.notes.length > 0 && (
          <ul className="manual-notes">
            {m.notes.map((n) => (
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
