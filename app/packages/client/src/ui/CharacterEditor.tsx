import { useEffect, useRef } from "react";
import { CUSTOM_FIELDS, customChoices, customCode, customLook, figure, teamLook } from "../game/gfx/characters";

/**
 * Character editor: the trainee picks skin tone, face, hair, eyewear and
 * clothes. The look is one short code (see CUSTOM_FIELDS), so it needs no
 * extra storage and nothing about the player beyond the choices themselves.
 * The coat takes the team colour, as it does in the game.
 */
export function CharacterEditor({ code, teamColor, onChange, onClose }: { code: string; teamColor: string; onChange: (code: string) => void; onClose: () => void }) {
  const choices = customChoices(code);
  const look = teamLook(customLook(code), teamColor);
  const box = useRef<HTMLDivElement>(null);
  // the caller passes a new onClose on every render: keep the latest in a ref so focus is set once, when the editor opens
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>("button[aria-checked=true]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const set = (field: number, value: number) => onChange(customCode(choices.map((c, k) => (k === field ? value : c))));
  const random = () => onChange(customCode(CUSTOM_FIELDS.map((f) => Math.floor(Math.random() * f.values.length))));
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Make your trainee" data-testid="char-editor" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="char-editor" ref={box}>
        <div className="char-preview">
          <div className="char-figures" data-testid="char-preview" data-code={code}>
            {(["down", "right", "up"] as const).map((dir) => (
              <img key={dir} src={figure(look, dir)} alt="" width={96} height={144} />
            ))}
          </div>
          <div className="fineprint" style={{ margin: 0 }}>
            Front, side and back. The coat, or the main colour of your outfit, is your team colour.
          </div>
          <div className="char-actions">
            <button className="btn" onClick={random} data-testid="char-random">
              Surprise me
            </button>
            <button className="btn primary" onClick={onClose} data-testid="char-done">
              Done
            </button>
          </div>
        </div>
        <div className="char-options">
          <h3>Make your trainee</h3>
          {CUSTOM_FIELDS.map((f, k) => (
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
