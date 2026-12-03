import { useState, useRef } from "react";
import { CHECKPOINTS } from "@ttt/shared";
import { hasSave, useStore } from "../store";
import { TitleBackdrop } from "./TitleBackdrop";
import { DEFAULT_CUSTOM } from "../game/gfx/characters";
import { CharacterEditor } from "./CharacterEditor";
import { forgetTerminal, prepareUpTo } from "../terminalState";
import { accountHasSave, accountRequired, setPreview, useAccount } from "../account";
import { SignOut } from "./AccountControls";
import { InstructorPanel } from "./InstructorPanel";
import { partsBeforeCheckpoint, uiText } from "../content";

export function Title() {
  const session = useAccount((s) => s.session);
  const recovery = useAccount((s) => s.recovery);
  const canPreview = !accountRequired || session?.admin === true;
  const saved = accountRequired ? accountHasSave() : hasSave();
  const [adminOpen, setAdminOpen] = useState(false);
  const adminButton = useRef<HTMLButtonElement>(null);
  const start = useStore((s) => s.start);
  const loadSaved = useStore((s) => s.loadSaved);
  const dispatch = useStore((s) => s.dispatch);
  const [jump, setJump] = useState("alloc");
  const [custom, setCustom] = useState(DEFAULT_CUSTOM);
  const [editing, setEditing] = useState<"new" | "restart" | "jump" | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restartDialog = useRef<HTMLDialogElement>(null);
  const restartCancel = useRef<HTMLButtonElement>(null);

  const closeRestart = (confirmed: boolean) => {
    restartDialog.current?.close();
    if (confirmed) setEditing("restart");
    else trigger.current?.focus();
  };
  const solo = (avatar: string, replaceSave: boolean) => {
    setPreview(false);
    start(avatar, { replaceSave });
  };
  const resumeSolo = () => {
    setPreview(false);
    forgetTerminal();
    loadSaved();
  };
  const jumpTo = (avatar: string) => {
    if (!canPreview) return;
    setPreview(accountRequired);
    if (!start(avatar, { replaceSave: !accountRequired })) return;
    const idx = CHECKPOINTS.findIndex((c) => c.id === jump);
    const granted = CHECKPOINTS.slice(0, idx).map((c) => c.id);
    if (idx > 0) dispatch({ type: "grantThrough", checkpoint: CHECKPOINTS[idx - 1]!.id });
    prepareUpTo(granted);
    const room = CHECKPOINTS[idx]!.room;
    const g = useStore.getState().game!;
    for (const part of partsBeforeCheckpoint(CHECKPOINTS[idx]!.id)) dispatch({ type: "finishPart", playerId: g.humanId, part });
    dispatch({ type: "enterRoom", playerId: g.humanId, room });
    useStore.getState().setUi({ room });
  };

  return (
    <div className="title-screen" data-testid="title">
      <TitleBackdrop />
      <div className="title-card" inert={editing !== null}>
        <h1>{uiText("game_title")}</h1>
        <div className="sub">{uiText("game_subtitle")}</div>
        <div className="modes">
          <div className="mode solo">
            <h3>Play solo</h3>
            <p>
              You are a trainee. Dr. Vega guides you from sample tubes to differential expression: library prep, sequencing, an
              nf-core/rnaseq pipeline in a simulated terminal, and real DESeq2 results.
            </p>
            {recovery && (
              <>
                <p role="status" data-testid="account-recovery">
                  {uiText(recovery === "restored" ? "account_draft_restored" : "account_draft_newer_save")}
                </p>
                <button className="btn" onClick={() => useAccount.setState({ recovery: null })}>
                  {uiText("account_draft_dismiss")}
                </button>
              </>
            )}
            <div className="solo-go">
              {saved && (
                <button className="btn primary" onClick={resumeSolo} data-testid="btn-continue">
                  {uiText("title_continue")}
                </button>
              )}
              <button className={saved ? "btn" : "btn primary"} aria-haspopup="dialog" onClick={(e) => {
                trigger.current = e.currentTarget;
                if (saved) {
                  restartDialog.current?.showModal();
                  restartCancel.current?.focus();
                } else setEditing("new");
              }} data-testid="btn-solo">
                {uiText(saved ? "title_new_game" : "title_new_expedition")}
              </button>
              {accountRequired && <SignOut />}
              {session?.admin && <button ref={adminButton} className="btn" aria-haspopup="dialog" data-testid="btn-admin" onClick={() => setAdminOpen(true)}>{uiText("account_admin")}</button>}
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
        {/* The game's one disclaimer (instructor's decision, 2026-11-23): the stations no longer repeat it. */}
        <div className="fineprint" data-testid="disclaimer">
          <strong>{uiText("about_title")}</strong> {uiText("about_body")}
        </div>
      </div>
      {saved && (
        <dialog
          ref={restartDialog}
          className="panel restart-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="restart-title"
          aria-describedby="restart-warning"
          onCancel={(event) => { event.preventDefault(); closeRestart(false); }}
          data-testid="restart-dialog"
        >
          <header><h2 id="restart-title">{uiText("title_restart_heading")}</h2></header>
          <div className="body" id="restart-warning">{uiText("title_restart_warning")}</div>
          <footer>
            <button ref={restartCancel} className="btn" onClick={() => closeRestart(false)} data-testid="restart-cancel">
              {uiText("character_cancel")}
            </button>
            <button className="btn primary" onClick={() => closeRestart(true)} data-testid="restart-confirm">
              {uiText("title_restart_confirm")}
            </button>
          </footer>
        </dialog>
      )}
      {session?.admin && adminOpen && (
        <InstructorPanel onClose={() => { setAdminOpen(false); requestAnimationFrame(() => adminButton.current?.focus()); }} />
      )}
      {editing && (
        <CharacterEditor
          code={custom}
          onChange={setCustom}
          onConfirm={() => {
            if (editing === "jump") jumpTo(custom);
            else solo(custom, editing === "restart");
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
