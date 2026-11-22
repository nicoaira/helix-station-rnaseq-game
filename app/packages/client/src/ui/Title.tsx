import { useState } from "react";
import { allocationFromMask, CHECKPOINTS, type ClassProfile, DEFAULT_TEAM_NAME, MAX_TEAM_NAME, PARTNER_NAME, TEAM_COLORS } from "@ttt/shared";
import { sim } from "../sim";
import { clearSave, hasSave, useStore } from "../store";
import { AVATAR_IDS, loadCustomAvatar, loadFont, saveFont, type AvatarId, type TextSpeed, type UiFont } from "./prefs";
import { TitleBackdrop } from "./TitleBackdrop";
import { DEFAULT_CUSTOM, isCustomAvatar } from "../game/gfx/characters";
import { portrait } from "../game/gfx/portraits";
import { CharacterEditor } from "./CharacterEditor";
import { prepareUpTo, resetTerminal } from "../terminalState";

export function Title() {
  const start = useStore((s) => s.start);
  const loadSaved = useStore((s) => s.loadSaved);
  const dispatch = useStore((s) => s.dispatch);
  const textSpeed = useStore((s) => s.ui.textSpeed);
  const setTextSpeed = useStore((s) => s.setTextSpeed);
  const avatar = useStore((s) => s.ui.avatar);
  const setAvatar = useStore((s) => s.setAvatar);
  const team = useStore((s) => s.ui.team);
  const setTeam = useStore((s) => s.setTeam);
  const [bots, setBots] = useState(9);
  const [profile, setProfile] = useState<ClassProfile>("mixed");
  const [jump, setJump] = useState("alloc");
  const [previewMask, setPreviewMask] = useState(240);
  // the look made in the character editor: kept while a ready-made look is selected
  const [custom, setCustom] = useState<string>(() => (isCustomAvatar(avatar) ? avatar : loadCustomAvatar() ?? DEFAULT_CUSTOM));
  const [editing, setEditing] = useState(false);
  const [font, setFont] = useState<UiFont>(loadFont);
  const picks: AvatarId[] = [...AVATAR_IDS, custom as AvatarId];

  const solo = () => {
    sim.stop();
    clearSave();
    resetTerminal();
    start("solo");
  };
  const rehearse = () => {
    sim.stop();
    resetTerminal();
    start("rehearsal", { seed: 20261108 });
    sim.start(bots, profile, 20261108);
  };
  const jumpTo = () => {
    sim.stop();
    clearSave();
    start("solo");
    const idx = CHECKPOINTS.findIndex((c) => c.id === jump);
    const granted = CHECKPOINTS.slice(0, idx).map((c) => c.id);
    if (idx > 0) dispatch({ type: "gmGrant", checkpoint: CHECKPOINTS[idx - 1]!.id });
    if (granted.includes("alloc")) dispatch({ type: "lockAllocation", allocation: allocationFromMask(previewMask) });
    // after the lock: the workstation holds the libraries of the tube split (ADR-0010)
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
      <div className="title-card">
        <div className="title-head">
          <h1>
            TUBE <span>TO</span> TRUTH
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
            <label>
              Font{" "}
              <select
                value={font}
                onChange={(e) => {
                  const v = e.target.value as UiFont;
                  setFont(v);
                  saveFont(v);
                }}
                data-testid="ui-font"
              >
                <option value="pixel">Pixel</option>
                <option value="plain">Plain (easier to read)</option>
              </select>
            </label>
          </div>
        </div>
        <div className="sub">An RNA-seq expedition aboard Helix Station · prototype v0</div>
        <div className="modes">
          <div className="mode solo">
            <h3>Play solo</h3>
            <p>
              You are a trainee. Dr. Vega guides you from sample tubes to differential expression: library prep, sequencing, an
              nf-core/rnaseq pipeline in a simulated terminal, and real DESeq2 results.
            </p>
            <div
              className="avatars"
              role="radiogroup"
              aria-label="Choose your trainee"
              onKeyDown={(e) => {
                const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                const k = (picks.indexOf(avatar) + step + picks.length) % picks.length;
                setAvatar(picks[k]!);
                (e.currentTarget.querySelectorAll("button")[k] as HTMLButtonElement | undefined)?.focus();
              }}
            >
              {AVATAR_IDS.map((id, i) => (
                <button
                  key={id}
                  className={`avatar-pick ${avatar === id ? "on" : ""}`}
                  role="radio"
                  aria-checked={avatar === id}
                  aria-label={`Trainee look ${i + 1}`}
                  tabIndex={avatar === id ? 0 : -1}
                  onClick={() => setAvatar(id)}
                  data-testid={`avatar-${id}`}
                >
                  <img src={portrait(id)} alt="" width={64} height={64} />
                </button>
              ))}
              <button
                className={`avatar-pick ${avatar === custom ? "on" : ""}`}
                role="radio"
                aria-checked={avatar === custom}
                aria-label="Your own trainee"
                tabIndex={avatar === custom ? 0 : -1}
                onClick={() => setAvatar(custom as AvatarId)}
                data-testid="avatar-custom"
              >
                <img src={portrait(custom)} alt="" width={64} height={64} />
              </button>
            </div>
            <button
              className="btn"
              onClick={() => {
                setAvatar(custom as AvatarId);
                setEditing(true);
              }}
              data-testid="btn-char-editor"
            >
              Make your own trainee
            </button>
            <div className="team-pick">
              <label>
                Team name{" "}
                <input
                  type="text"
                  value={team.name}
                  maxLength={MAX_TEAM_NAME}
                  onChange={(e) => setTeam({ ...team, name: e.target.value })}
                  placeholder={DEFAULT_TEAM_NAME}
                  data-testid="team-name"
                  style={{ width: 150 }}
                />
              </label>
              <div className="team-colors" role="radiogroup" aria-label="Team colour (your lab coats)">
                {TEAM_COLORS.map((c, i) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={team.color === c}
                    aria-label={`Team colour ${i + 1}`}
                    className={`team-color ${team.color === c ? "on" : ""}`}
                    style={{ background: c }}
                    onClick={() => setTeam({ ...team, color: c })}
                    data-testid={`team-color-${i}`}
                  />
                ))}
              </div>
            </div>
            <div className="solo-go">
              <button className="btn primary" onClick={solo} data-testid="btn-solo">
                New expedition
              </button>
              {hasSave() && (
                <button className="btn" onClick={() => loadSaved()} data-testid="btn-continue">
                  Continue saved game
                </button>
              )}
            </div>
            <div className="fineprint" style={{ margin: 0 }}>
              You work as a team of two. Playing alone, {PARTNER_NAME} is your lab partner: they follow you and prepare the other four tubes.
            </div>
          </div>
          <div className="mode">
            <h3>Rehearse a class</h3>
            <p>
              You are the Station Director. Simulated trainees walk the station, vote on the design, answer your broadcast quizzes and
              sometimes get stuck. Test the classroom flow without students.
            </p>
            <label>
              Trainees{" "}
              <input type="number" min={2} max={12} value={bots} onChange={(e) => setBots(Number(e.target.value))} style={{ width: 60 }} />
            </label>
            <label>
              Class instinct{" "}
              <select value={profile} onChange={(e) => setProfile(e.target.value as ClassProfile)}>
                <option value="mixed">Mixed</option>
                <option value="naive">Naive (splits by condition)</option>
                <option value="careful">Careful (blocks by cell line)</option>
              </select>
            </label>
            <button className="btn primary" onClick={rehearse} data-testid="btn-rehearse">
              Start rehearsal
            </button>
          </div>
          <div className="mode">
            <h3>Jump to a station</h3>
            <p>Instructor preview: start solo with all earlier checkpoints done, using the design you pick below.</p>
            <select value={jump} onChange={(e) => setJump(e.target.value)} data-testid="jump-select">
              {CHECKPOINTS.map((c) => (
                <option key={c.id} value={c.id}>
                  Session {c.session} · {c.label}
                </option>
              ))}
            </select>
            <select value={previewMask} onChange={(e) => setPreviewMask(Number(e.target.value))} data-testid="jump-design" aria-label="Design used for the preview">
              <option value={240}>Design: blocked (each cell line with one kit)</option>
              <option value={170}>Design: crossed (one culture of each group per kit)</option>
              <option value={204}>Design: confounded (Haste Lab)</option>
            </select>
            <button className="btn" onClick={jumpTo} data-testid="btn-jump">
              Jump
            </button>
          </div>
        </div>
        <div className="fineprint">
          The experiment is invented and its reads are simulated; the genes and pathways are real. The reports and tables you see are what the
          real tools made from those reads (FastQC, Trim Galore, STAR, Salmon, nf-core/rnaseq 3.27.0, DESeq2); the two kits differ in the simulated
          reads themselves. Pipeline launches are replays, checked against nf-core/rnaseq's real parameter schema.
          Runs fully in your browser — nothing is installed and no data leaves this computer.
        </div>
      </div>
      {editing && (
        <CharacterEditor
          code={custom}
          teamColor={team.color}
          onChange={(c) => {
            setCustom(c);
            setAvatar(c as AvatarId);
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
