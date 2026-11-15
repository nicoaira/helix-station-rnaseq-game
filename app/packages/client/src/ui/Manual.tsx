/**
 * Brief manual of one real tool (content: manuals.yaml): only how to run it
 * and what its essential options do, plus a link to the official
 * documentation. Shown beside the terminal (button or `man <tool>`).
 */
import { t } from "@ttt/shared";
import { MANUALS } from "../content";
import { useStore } from "../store";
import { LevelToggle } from "./steps/Microscope";

export function ManualView({ id, onClose }: { id: string; onClose?: () => void }) {
  const m = MANUALS.get(id);
  const level = useStore((s) => s.ui.guideLevel);
  if (!m) return null;
  const options = m.options.filter((o) => level === "advanced" || !o.advanced);
  const hidden = m.options.length - options.length;
  return (
    <div className="manual" data-testid={`manual-page-${id}`}>
      <header className="doc-head">
        <h3>
          {m.name} manual <span className="badge">{m.version}</span>
        </h3>
        {m.options.some((o) => o.advanced) && <LevelToggle />}
        {onClose && (
          <button className="btn" onClick={onClose} data-testid="manual-close" autoFocus>
            Close
          </button>
        )}
      </header>
      <div className="doc-body">
        <p className="manual-summary">{t(m.summary)}</p>
        <h4>How to run it</h4>
        <pre className="manual-code">{m.synopsis.join("\n")}</pre>
        <h4>Options you need here</h4>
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
            <h4>Example{m.examples.length > 1 ? "s" : ""} (other files, same pattern)</h4>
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
