import { useState, useRef } from "react";
import { CHECKPOINTS } from "@ttt/shared";
import { clearSave, hasSave, useStore } from "../store";
import { type TextSpeed } from "./prefs";
import { TitleBackdrop } from "./TitleBackdrop";
import { DEFAULT_CUSTOM } from "../game/gfx/characters";
import { CharacterEditor } from "./CharacterEditor";
import { forgetTerminal, prepareUpTo, resetTerminal } from "../terminalState";
import { accountHasSave, accountRequired, setPreview, useAccount } from "../account";
import { AdminPanel, SignOut } from "./AccountControls";
import { uiText } from "../content";

export function Title() {
  const session = useAccount((s) => s.session);
  const canPreview = !accountRequired || session?.admin === true;
  const saved = accountRequired ? accountHasSave() : hasSave();
  const [adminOpen, setAdminOpen] = useState(false);
  const start = useStore((s) => s.start);
  const loadSaved = useStore((s) => s.loadSaved);
  const dispatch = useStore((s) => s.dispatch);
  const textSpeed = useStore((s) => s.ui.textSpeed);
  const setTextSpeed = useStore((s) => s.setTextSpeed);
  const [jump, setJump] = useState("alloc");
  const [custom, setCustom] = useState(DEFAULT_CUSTOM);
  const [editing, setEditing] = useState<"new" | "jump" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const solo = (avatar: string) => {
    if (accountRequired && accountHasSave()) return;
    if (!accountRequired) clearSave();
    setPreview(false);
    start(avatar);
    resetTerminal();
  };
  const resumeSolo = () => {
    setPreview(false);
    forgetTerminal();
    loadSaved();
  };
  const jumpTo = (avatar: string) => {
    if (!canPreview) return;
    if (!accountRequired) clearSave();
    setPreview(accountRequired);
    start(avatar);
    const idx = CHECKPOINTS.findIndex((c) => c.id === jump);
    const granted = CHECKPOINTS.slice(0, idx).map((c) => c.id);
    if (idx > 0) dispatch({ type: "grantThrough", checkpoint: CHECKPOINTS[idx - 1]!.id });
    resetTerminal();
    prepareUpTo(granted);
    const room = CHECKPOINTS[idx]!.room;
    const g = useStore.getState().game!;
    dispatch({ type: "enterRoom", playerId: g.humanId, room });
    useStore.getState().setUi({ room });
  };

  return (
    <div className="title-screen" data-testid="title">
      <TitleBackdrop />
      <div className="title-card" inert={editing !== null}>
        <div className="title-head">
          <h1>
            {uiText("game_title")}
          </h1>
          <div className="settings-row">
            <label>
              Text speed{" "}
              <select value={textSpeed} onChange={(e) => setTextSpeed(e.target.value as TextSpeed)} data-testid="text-speed">
                <option value="slow">Slow</option>
                <option value="normal">Normal</option>
                <option value="fast">Fast</option>
                <option value="instant">Instant (no letter-by-letter)</option>
              </select>
            </label>
          </div>
        </div>
        <div className="sub">{uiText("game_subtitle")}</div>
        <div className="modes">
          <div className="mode solo">
            <h3>Play solo</h3>
            <p>
              You are a trainee. Dr. Vega guides you from sample tubes to differential expression: library prep, sequencing, an
              nf-core/rnaseq pipeline in a simulated terminal, and real DESeq2 results.
            </p>
            <div className="solo-go">
              {(!accountRequired || !saved) && <button className="btn primary" onClick={(e) => { trigger.current = e.currentTarget; setEditing("new"); }} data-testid="btn-solo">
                New expedition
              </button>}
              {saved && (
                <button className="btn" onClick={resumeSolo} data-testid="btn-continue">
                  Continue saved game
                </button>
              )}
              {accountRequired && <SignOut />}
              {session?.admin && <button className="btn" aria-expanded={adminOpen} data-testid="btn-admin" onClick={() => setAdminOpen(!adminOpen)}>{uiText("account_admin")}</button>}
            </div>
          </div>
          {canPreview && <div className="mode">
            <h3>Jump to a station</h3>
            <p>{uiText("account_preview_help")}</p>
            <select value={jump} onChange={(e) => setJump(e.target.value)} data-testid="jump-select" aria-label={uiText("account_preview_station")}>
              {CHECKPOINTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <button className="btn" onClick={(e) => { trigger.current = e.currentTarget; setEditing("jump"); }} data-testid="btn-jump">
              Jump
            </button>
          </div>}
        </div>
        {session?.admin && adminOpen && <AdminPanel />}
        {/* The game's one disclaimer (instructor's decision, 2026-11-23): the stations no longer repeat it. */}
        <div className="fineprint" data-testid="disclaimer">
          <strong>{uiText("about_title")}</strong> {uiText("about_body")}
        </div>
      </div>
      {editing && (
        <CharacterEditor
          code={custom}
          onChange={setCustom}
          onConfirm={() => {
            if (editing === "jump") jumpTo(custom);
            else solo(custom);
          }}
          onClose={() => {
            setEditing(null);
            requestAnimationFrame(() => trigger.current?.focus());
          }}
        />
      )}
    </div>
  );
}
