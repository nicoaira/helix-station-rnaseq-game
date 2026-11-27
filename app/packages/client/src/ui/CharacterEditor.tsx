import { useEffect, useMemo, useRef } from "react";
import { uiText } from "../content";
import { CUSTOM_FIELDS, customChoices, customCode, customValue, type CustomFieldId } from "../game/gfx/characters";
import { pilotStandingFigure } from "../game/gfx/pilotCharacters";

const fieldOrder: readonly CustomFieldId[] = ["skin", "style", "hat", "hair", "eyes", "beard", "beard-color", "kind", "outfit-color", "pants", "shoes"];
const pilotOutfits: ReadonlySet<string> = new Set(["labcoat", "scrubs"]);

/**
 * Character editor: the trainee picks skin tone, hair, eyewear and
 * clothes. The look is one short code (see CUSTOM_FIELDS), so it needs no
 * extra storage and nothing about the player beyond the choices themselves.
 */
export function CharacterEditor({ code, onChange, onConfirm, onClose }: { code: string; onChange: (code: string) => void; onConfirm: () => void; onClose: () => void }) {
  const choices = customChoices(code);
  const figure = useMemo(() => pilotStandingFigure(code), [code]);
  const box = useRef<HTMLDivElement>(null);
  // the caller passes a new onClose on every render: keep the latest in a ref so focus is set once, when the editor opens
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>("button[aria-checked=true]")?.focus({ preventScroll: true });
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
          <div className="char-figure" data-testid="char-preview" data-code={code}>
            <img src={figure} alt={uiText("character_preview")} width={160} height={160} />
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
          {fieldOrder.map((field) => {
            if (field === "beard-color" && customValue(choices, "beard") === "no") return null;
            const k = CUSTOM_FIELDS.findIndex((entry) => entry.id === field);
            const f = CUSTOM_FIELDS[k]!;
            const indexes = f.values.map((_, i) => i).filter((i) => field !== "kind" || pilotOutfits.has(f.values[i]!));
            const selected = indexes.includes(choices[k]!) ? choices[k]! : indexes[0]!;
            const label = uiText(`character_field_${field}`);
            return (
              <div
                key={field}
                className="char-row"
                role="radiogroup"
                aria-label={label}
                onKeyDown={(e) => {
                  const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = (indexes.indexOf(selected) + step + indexes.length) % indexes.length;
                  set(k, indexes[next]!);
                  e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
                }}
              >
                <span className="char-label">{label}</span>
                <span className="char-choices">
                  {indexes.map((i) => {
                    const v = f.values[i]!;
                    const option = uiText(`character_value_${field}_${i}`);
                    const on = selected === i;
                    const common = { role: "radio", "aria-checked": on, tabIndex: on ? 0 : -1, onClick: () => set(k, i), "data-testid": `char-${field}-${i}` } as const;
                    return f.swatch ? (
                      <button key={v} {...common} className={`char-swatch ${on ? "on" : ""}`} style={{ background: v }} aria-label={option} title={option} />
                    ) : (
                      <button key={v} {...common} className={`char-chip ${on ? "on" : ""}`}>{option}</button>
                    );
                  })}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
