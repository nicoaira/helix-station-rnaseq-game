import { useEffect, useRef } from "react";
import { uiText } from "../content";
import { CUSTOM_FIELDS, customChoices, customCode, customLook, figure } from "../game/gfx/characters";

/**
 * Character editor: the trainee picks skin tone, hair, eyewear and
 * clothes. The look is one short code (see CUSTOM_FIELDS), so it needs no
 * extra storage and nothing about the player beyond the choices themselves.
 */
export function CharacterEditor({ code, onChange, onConfirm, onClose }: { code: string; onChange: (code: string) => void; onConfirm: () => void; onClose: () => void }) {
  const choices = customChoices(code);
  const look = customLook(code);
  const box = useRef<HTMLDivElement>(null);
  // the caller passes a new onClose on every render: keep the latest in a ref so focus is set once, when the editor opens
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>("button[aria-checked=true]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const stops = box.current?.querySelectorAll<HTMLButtonElement>("button:not([tabindex='-1'])");
      if (!stops?.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const set = (field: number, value: number) => onChange(customCode(choices.map((c, k) => (k === field ? value : c))));
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={uiText("character_title")} data-testid="char-editor" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="char-editor" ref={box}>
        <div className="char-preview">
          <div className="char-figures" data-testid="char-preview" data-code={code}>
            {(["down", "right", "up"] as const).map((dir) => (
              <img key={dir} src={figure(look, dir)} alt="" width={96} height={156} />
            ))}
          </div>
          <div className="char-actions">
            <button className="btn" onClick={onClose} data-testid="char-cancel">
              {uiText("character_cancel")}
            </button>
            <button className="btn primary" onClick={onConfirm} data-testid="char-done">
              {uiText("character_start")}
            </button>
          </div>
        </div>
        <div className="char-options">
          <h3>{uiText("character_title")}</h3>
          {CUSTOM_FIELDS.map((f, k) => f.id !== "face" && (
            <div
              key={f.id}
              className="char-row"
              role="radiogroup"
              aria-label={f.label}
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                const next = (choices[k]! + step + f.values.length) % f.values.length;
                set(k, next);
                (e.currentTarget.querySelectorAll("button")[next] as HTMLButtonElement | undefined)?.focus();
              }}
            >
              <span className="char-label">{f.label}</span>
              <span className="char-choices">
                {f.values.map((v, i) => {
                  const on = choices[k] === i;
                  const common = { role: "radio", "aria-checked": on, tabIndex: on ? 0 : -1, onClick: () => set(k, i), "data-testid": `char-${f.id}-${i}` } as const;
                  return f.swatch ? (
                    <button key={v} {...common} className={`char-swatch ${on ? "on" : ""}`} style={{ background: v }} aria-label={f.labels[i]} title={f.labels[i]} />
                  ) : (
                    <button key={v} {...common} className={`char-chip ${on ? "on" : ""}`}>
                      {f.labels[i]}
                    </button>
                  );
                })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
