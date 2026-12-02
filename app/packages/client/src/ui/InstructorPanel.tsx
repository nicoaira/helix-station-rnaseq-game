import { useEffect, useRef, useState } from "react";
import { CHECKPOINTS, GRANTABLE_ROOMS, t, type Access } from "@ttt/shared";
import { accountRequest } from "../account";
import { uiText } from "../content";
import {
  answerSummary, classPositions, commandsByConsole, effectiveAccess, limitInput, nextCheckpoint, otherChoices, parseProfile, parseRoster,
  roomAct, roomName, roomStates, savedAgo, studentAnswers, waitsForGrant,
  type HelperInfo, type Progress, type Roster, type StudentProfile, type StudentSummary,
} from "../instructor";

/**
 * The instructor panel (ADR-0023, ADR-0025, ADR-0027): opened from the title screen by the
 * admin only. The server checks admin access on every route; this view only shows
 * what it returns. Nothing here deletes or lowers a grant; the only reset is K-mer's question count.
 */

type Tab = "students" | "class" | "answers";
const TABS: readonly Tab[] = ["students", "class", "answers"];
const TAB_TEXT: Record<Tab, string> = { students: "instructor_tab_students", class: "instructor_tab_class", answers: "instructor_tab_answers" };
const ACTS = [1, 2, 3, 4] as const;

const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const nowSeconds = () => Math.floor(Date.now() / 1000);
const checkpointName = (c: { room: string; label: string }) => `${roomName(c.room)} / ${c.label}`;
/** A name for a table cell: an email may break before its "@", never mid-word. */
function Who({ text }: { text: string }) {
  const at = text.lastIndexOf("@");
  return at > 0 ? <>{text.slice(0, at)}<wbr />{text.slice(at)}</> : <>{text}</>;
}
const doneCount = (p: Progress | null) => (p ? CHECKPOINTS.filter((c) => p.checkpoints.includes(c.id)).length : 0);

export function InstructorPanel({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("students");
  const [roster, setRoster] = useState<Roster | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [hideEmails, setHideEmails] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(nowSeconds);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  /** Reload the roster (and the open profile): the server's answer is the only truth. */
  async function load(id = profileId): Promise<boolean> {
    setError(false);
    try {
      const response = await accountRequest("students");
      if (!response.ok) throw new Error();
      setRoster(parseRoster(await response.json()));
      if (id) {
        const answer = await accountRequest("profile", json("POST", { id }));
        const parsed = answer.ok ? parseProfile(await answer.json()) : null;
        if (!parsed) throw new Error();
        setProfile(parsed.student);
      }
      setNow(nowSeconds());
      return true;
    } catch {
      setError(true);
      return false;
    }
  }
  useEffect(() => { void load(null); }, []);

  async function change(route: string, body: unknown) {
    setBusy(true);
    setError(false);
    try {
      const response = await accountRequest(route, json("PUT", body));
      if (!response.ok) throw new Error();
      await load();
      return true;
    } catch {
      setError(true);
      return false;
    } finally { setBusy(false); }
  }

  const students = roster?.students ?? [];
  const name = (s: StudentSummary) => (hideEmails ? uiText("instructor_student_n", { n: students.findIndex((x) => x.id === s.id) + 1 }) : s.email);
  const savedText = (savedAt: number | null) => {
    const { key, n } = savedAgo(savedAt, now);
    return uiText(key, { n });
  };

  async function openProfile(s: StudentSummary) {
    setProfileId(s.id);
    setProfile(null);
    setBusy(true);
    await load(s.id);
    setBusy(false);
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLElement>("[data-testid='profile-back']")?.focus());
  }
  function closeProfile() {
    const index = students.findIndex((s) => s.id === profileId);
    setProfileId(null);
    setProfile(null);
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLElement>(`[data-profile-index='${index}']`)?.focus());
  }

  const view = { name, savedText, busy, cls: roster?.access ?? { maxAct: 1, rooms: [] }, helper: roster?.helper ?? null };
  return (
    <dialog
      ref={dialog}
      className="panel wide instructor-panel"
      aria-labelledby="instructor-title"
      data-testid="admin-panel"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <header>
        <h2 id="instructor-title">{uiText("account_admin")}</h2>
        <label className="hide-emails">
          <input type="checkbox" checked={hideEmails} onChange={(e) => setHideEmails(e.target.checked)} data-testid="instructor-hide-emails" />
          {uiText("instructor_hide_emails")}
        </label>
        <button className="btn" disabled={busy} onClick={() => void load()} data-testid="refresh-students">{uiText("instructor_refresh")}</button>
        <button className="btn" onClick={onClose} aria-label={uiText("instructor_close")} data-testid="instructor-close">
          <span className="icon-x" aria-hidden />
        </button>
      </header>
      <div className="instructor-tabs" role="tablist" aria-label={uiText("instructor_tabs")}>
        {TABS.map((id) => (
          <button
            key={id}
            role="tab"
            id={`instructor-tab-${id}`}
            aria-selected={tab === id}
            aria-controls="instructor-tabpanel"
            className={`btn ${tab === id ? "primary" : ""}`}
            onClick={() => setTab(id)}
            data-testid={`instructor-tab-${id}`}
          >
            {uiText(TAB_TEXT[id])}
          </button>
        ))}
      </div>
      <div className="body" role="tabpanel" id="instructor-tabpanel" aria-labelledby={`instructor-tab-${tab}`}>
        {error && <p role="alert" className="feedback bad">{uiText("account_admin_failed")}</p>}
        {!roster && !error && <p role="status">{uiText("account_loading")}</p>}
        {roster && tab === "students" && (profileId
          ? profile
            ? <ProfileView key={profile.id} student={profile} {...view} onBack={closeProfile}
                onAct={(maxAct) => void change("students", { id: profile.id, maxAct })}
                onUnlock={(room) => void change("rooms", { id: profile.id, room })}
                onReset={() => void change("helper-reset", { id: profile.id })}
                onJump={(checkpoint, reset) => change("jump", { id: profile.id, checkpoint, reset })} />
            : !error && <p role="status">{uiText("account_loading")}</p>
          : <StudentsTable students={students} {...view} onAct={(s, maxAct) => void change("students", { id: s.id, maxAct })} onOpen={(s) => void openProfile(s)} />)}
        {roster && tab === "class" && (
          <ClassView
            students={students}
            {...view}
            onAct={(maxAct) => void change("class", { maxAct })}
            onRoom={(room) => void change("class", { room })}
            onLimits={(perHour, perDay) => void change("helper", { perHour, perDay })}
            onResetAll={() => void change("helper-reset", { all: true })}
          />
        )}
        {roster && tab === "answers" && <AnswersView students={students} />}
      </div>
    </dialog>
  );
}

type View = { name: (s: StudentSummary) => string; savedText: (savedAt: number | null) => string; busy: boolean; cls: Access; helper: HelperInfo | null };

/** The last act a student (or the class) can play: raised only (ADR-0023), so acts below `floor` cannot be picked. */
function ActSelect({ value, floor = value, label, id, disabled, onChange, testId }: {
  value: number; floor?: number; label?: string; id?: string; disabled: boolean; onChange: (act: number) => void; testId: string;
}) {
  return (
    <select id={id} value={value} disabled={disabled} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} data-testid={testId}>
      {ACTS.map((act) => <option key={act} value={act} disabled={act < floor}>{uiText("account_act", { act })}</option>)}
    </select>
  );
}

/** What a student works on next, and whether they wait for a grant. */
function WorkingOn({ student, cls }: { student: StudentSummary; cls: Access }) {
  if (!student.progress) return <>{uiText("instructor_no_save")}</>;
  const next = nextCheckpoint(student.progress);
  if (!next) return <>{uiText("instructor_finished")}</>;
  return (
    <>
      {checkpointName(next)}
      {waitsForGrant(student, cls) && <> <span className="badge sim" data-testid="waiting">{uiText("instructor_waiting")}</span></>}
    </>
  );
}

function ClassActNote({ student, cls }: { student: StudentSummary; cls: Access }) {
  return cls.maxAct > student.maxAct ? <span className="badge">{uiText("instructor_class_act_note", { act: cls.maxAct })}</span> : null;
}

function StudentsTable({ students, name, savedText, busy, cls, onAct, onOpen }: View & {
  students: StudentSummary[]; onAct: (s: StudentSummary, maxAct: number) => void; onOpen: (s: StudentSummary) => void;
}) {
  if (!students.length) return <p>{uiText("account_no_students")}</p>;
  return (
    <>
      <p className="instructor-help">{uiText("account_admin_help")} {uiText("instructor_students_help")}</p>
      <table className="data instructor-roster" data-testid="student-roster">
        <thead>
          <tr>
            <th scope="col">{uiText("instructor_col_student")}</th>
            <th scope="col">{uiText("instructor_col_access")}</th>
            <th scope="col">{uiText("instructor_col_done")}</th>
            <th scope="col">{uiText("instructor_col_next")}</th>
            <th scope="col">{uiText("instructor_col_saved")}</th>
            <th scope="col"><span className="sr-only">{uiText("instructor_open_profile")}</span></th>
          </tr>
        </thead>
        <tbody>
          {students.map((s, i) => (
            <tr key={s.id} data-testid="student-row">
              <th scope="row" className="who"><Who text={name(s)} /></th>
              <td>
                <ActSelect value={s.maxAct} label={`${uiText("instructor_col_access")}: ${name(s)}`} disabled={busy} onChange={(act) => onAct(s, act)} testId="student-act" />
                <ClassActNote student={s} cls={cls} />
              </td>
              <td>{uiText("instructor_done_count", { done: doneCount(s.progress), total: CHECKPOINTS.length })}</td>
              <td><WorkingOn student={s} cls={cls} /></td>
              <td>{savedText(s.savedAt)}</td>
              <td>
                <button className="btn" disabled={busy} onClick={() => onOpen(s)} aria-label={uiText("instructor_open_profile_of", { student: name(s) })} data-testid="open-profile" data-profile-index={i}>
                  {uiText("instructor_open_profile")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function StudentJump({ studentName, busy, onJump }: { studentName: string; busy: boolean; onJump: (checkpoint: string, reset: boolean) => Promise<boolean> }) {
  const [checkpoint, setCheckpoint] = useState("");
  const [reset, setReset] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [sent, setSent] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const review = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirm) cancel.current?.focus(); }, [confirm]);
  const target = CHECKPOINTS.find((c) => c.id === checkpoint);
  return (
    <section aria-labelledby="student-jump-title">
      <h4 id="student-jump-title">{uiText("instructor_jump_title")}</h4>
      <p className="instructor-help" id="student-jump-help">{uiText("instructor_jump_help")}</p>
      <label>
        {uiText("instructor_jump_destination")}{" "}
        <select value={checkpoint} disabled={busy} aria-describedby="student-jump-help" data-testid="profile-jump-select"
          onChange={(e) => { setCheckpoint(e.target.value); setConfirm(false); setSent(false); }}>
          <option value="">{uiText("instructor_jump_pick")}</option>
          {CHECKPOINTS.map((c) => <option key={c.id} value={c.id}>{checkpointName(c)}</option>)}
        </select>
      </label>{" "}
      <label>
        <input type="checkbox" checked={reset} disabled={busy} aria-describedby="student-jump-reset-help" data-testid="profile-jump-reset"
          onChange={(e) => { setReset(e.target.checked); setConfirm(false); setSent(false); }} />{" "}
        {uiText("instructor_jump_reset")}
      </label>{" "}
      <button ref={review} className="btn" disabled={!target || busy || confirm} onClick={() => { setConfirm(true); setSent(false); }} data-testid="profile-jump-review">
        {uiText("instructor_jump_review")}
      </button>
      <p className="instructor-help" id="student-jump-reset-help">{uiText("instructor_jump_reset_help")}</p>
      {confirm && target && (
        <div className="instructor-confirm" role="group" aria-labelledby="student-jump-confirmation">
          <p id="student-jump-confirmation">{uiText(reset ? "instructor_jump_confirm_reset" : "instructor_jump_confirm", { student: studentName, station: checkpointName(target) })}</p>
          <button ref={cancel} className="btn" disabled={busy} onClick={() => {
            setConfirm(false);
            requestAnimationFrame(() => review.current?.focus());
          }} data-testid="profile-jump-cancel">{uiText("instructor_cancel")}</button>
          <button className="btn primary" disabled={busy} onClick={async () => {
            if (await onJump(target.id, reset)) {
              setConfirm(false);
              setSent(true);
              requestAnimationFrame(() => review.current?.focus());
            }
          }} data-testid="profile-jump-confirm">{uiText("instructor_confirm")}</button>
        </div>
      )}
      {sent && target && <p className="feedback" role="status" data-testid="profile-jump-sent">{uiText(reset ? "instructor_jump_sent_reset" : "instructor_jump_sent", { station: checkpointName(target) })}</p>}
    </section>
  );
}

function ProfileView({ student, name, savedText, busy, cls, helper, onBack, onAct, onUnlock, onReset, onJump }: View & {
  student: StudentProfile; onBack: () => void; onAct: (maxAct: number) => void; onUnlock: (room: string) => void;
  onReset: () => void; onJump: (checkpoint: string, reset: boolean) => Promise<boolean>;
}) {
  const progress = student.progress;
  const answers = progress ? studentAnswers(progress) : [];
  const others = progress ? otherChoices(progress) : [];
  const groups = commandsByConsole(student.terminal.log);
  const history = student.terminal.history;
  const stateText = { act: "instructor_room_open_act", class: "instructor_room_open_class", student: "instructor_room_open_student" } as const;
  const access = effectiveAccess(student, cls);
  return (
    <div className="instructor-profile" data-testid="profile">
      <div className="profile-head">
        <button className="btn" onClick={onBack} data-testid="profile-back">{uiText("instructor_back")}</button>
        <h3>{uiText("instructor_profile_title", { student: name(student) })}</h3>
      </div>
      <StudentJump studentName={name(student)} busy={busy} onJump={onJump} />
      <div className="profile-grid">
        <section>
          <dl className="profile-facts">
            <dt>{uiText("instructor_col_access")}</dt>
            <dd>
              <ActSelect value={student.maxAct} label={`${uiText("instructor_col_access")}: ${name(student)}`} disabled={busy} onChange={onAct} testId="profile-act" />
              <ClassActNote student={student} cls={cls} />
            </dd>
            <dt>{uiText("instructor_profile_room")}</dt>
            <dd data-testid="profile-room">{progress?.room ? roomName(progress.room) : uiText("instructor_no_save")}</dd>
            <dt>{uiText("instructor_col_done")}</dt>
            <dd>{uiText("instructor_done_count", { done: doneCount(progress), total: CHECKPOINTS.length })}</dd>
            <dt>{uiText("instructor_col_next")}</dt>
            <dd><WorkingOn student={student} cls={cls} /></dd>
            <dt>{uiText("instructor_col_saved")}</dt>
            <dd>{savedText(student.savedAt)}</dd>
            {helper && (
              <>
                <dt>{uiText("instructor_kmer_student")}</dt>
                <dd>
                  <span data-testid="profile-kmer">{uiText("instructor_kmer_asked", { n: student.asked, max: helper.perHour })}</span>{" "}
                  <button className="btn" disabled={busy || student.asked === 0} onClick={onReset} aria-label={uiText("instructor_kmer_reset_for", { student: name(student) })} data-testid="profile-kmer-reset">
                    {uiText("instructor_kmer_reset")}
                  </button>
                </dd>
              </>
            )}
          </dl>
          <h4>{uiText("instructor_rooms_title")}</h4>
          <p className="instructor-help">{uiText("instructor_rooms_help")}</p>
          <table className="data profile-rooms" data-testid="profile-rooms">
            <thead>
              <tr>
                <th scope="col">{uiText("instructor_col_room")}</th>
                <th scope="col">{uiText("instructor_col_opens")}</th>
                <th scope="col">{uiText("instructor_col_state")}</th>
              </tr>
            </thead>
            <tbody>
              {roomStates(student, cls).map(({ room, act, state }) => (
                <tr key={room}>
                  <th scope="row">{roomName(room)}</th>
                  <td>{uiText("instructor_room_act", { act })}</td>
                  <td>
                    {state === "locked"
                      ? (
                        <button className="btn" disabled={busy} onClick={() => onUnlock(room)} aria-label={uiText("instructor_room_unlock_for", { room: roomName(room), student: name(student) })} data-testid={`room-unlock-${room}`}>
                          {uiText("instructor_room_unlock")}
                        </button>
                      )
                      : <span data-testid={`room-state-${room}`}><span className="mk-ok" aria-hidden />{uiText(stateText[state])}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h4>{uiText("instructor_checkpoints_title")}</h4>
          <div className="profile-checkpoints" data-testid="profile-checkpoints">
            {ACTS.map((act) => (
              <div key={act}>
                <h5>{uiText("instructor_room_act", { act })}</h5>
                <ul>
                  {CHECKPOINTS.filter((c) => c.act === act).map((c) => {
                    const done = !!progress?.checkpoints.includes(c.id);
                    const open = c.act <= access.maxAct || access.rooms.includes(c.room);
                    return (
                      <li key={c.id} className={done ? "done" : open ? "" : "locked"}>
                        <span className={done ? "mk-ok" : "mk-dot"} aria-hidden />
                        {checkpointName(c)}
                        <span className="sr-only"> ({uiText(done ? "instructor_checkpoint_done" : "instructor_checkpoint_todo")})</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      <h4>{uiText("instructor_answers_title")}</h4>
      {answers.length === 0 && <p>{uiText("instructor_answers_none")}</p>}
      {answers.length > 0 && (
        <table className="data profile-answers" data-testid="profile-answers">
          <thead>
            <tr>
              <th scope="col">{uiText("instructor_col_question")}</th>
              <th scope="col">{uiText("instructor_col_first")}</th>
              <th scope="col">{uiText("instructor_col_result")}</th>
            </tr>
          </thead>
          <tbody>
            {answers.map(({ question, picks, rightFirst, solved }) => (
              <tr key={question.key}>
                <td>
                  <span className="q-seq">{t(question.sequence.title)}</span>
                  {question.prompt}
                </td>
                <td>
                  <ol className="picks">
                    {picks.map((i) => (
                      <li key={i}>
                        {question.options[i]!.text}
                        {question.options[i]!.correct && <> <span className="badge real">{uiText("instructor_right_option")}</span></>}
                      </li>
                    ))}
                  </ol>
                </td>
                <td data-testid="answer-result">
                  {question.kind === "decision"
                    ? uiText("instructor_decision")
                    : rightFirst
                      ? <><span className="mk-ok" aria-hidden />{uiText("instructor_right_first")}</>
                      : solved
                        ? uiText("instructor_right_after", { n: picks.findIndex((i) => question.options[i]?.correct) + 1 })
                        : <><span className="mk-bad" aria-hidden />{uiText("instructor_not_yet_right")}</>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {others.length > 0 && (
        <>
          <h5>{uiText("instructor_other_choices")}</h5>
          <dl className="profile-choices" data-testid="profile-choices">
            {others.map(({ key, value }) => (
              <div key={key}><dt>{key}</dt><dd className="mono">{value}</dd></div>
            ))}
          </dl>
        </>
      )}

      <h4>{uiText("instructor_terminal_title")}</h4>
      <div data-testid="profile-terminal">
        {groups.length === 0 && history.length === 0 && <p>{uiText("instructor_terminal_none")}</p>}
        {groups.map((g) => (
          <section key={g.console} className="profile-console">
            <h5>{g.title} <span className="badge">{uiText("instructor_terminal_count", { n: g.commands.length })}</span></h5>
            <pre className="instructor-terminal">{g.commands.map((c, i) => <span key={i} className="cmd">{c}</span>)}</pre>
          </section>
        ))}
        {groups.length === 0 && history.length > 0 && (
          <section className="profile-console">
            <h5>{uiText("instructor_terminal_history")} <span className="badge">{uiText("instructor_terminal_count", { n: history.length })}</span></h5>
            <pre className="instructor-terminal">{history.map((c, i) => <span key={i} className="cmd">{c}</span>)}</pre>
          </section>
        )}
      </div>
    </div>
  );
}

type Confirm = { kind: "act"; act: number } | { kind: "room"; room: string };

/** K-mer's limits and the reset of every count (instructor's notes part 4, ADR-0027). */
function KmerLimits({ helper, busy, onLimits, onResetAll }: {
  helper: HelperInfo | null; busy: boolean; onLimits: (perHour: number, perDay: number) => void; onResetAll: () => void;
}) {
  const [perHour, setPerHour] = useState(String(helper?.perHour ?? ""));
  const [perDay, setPerDay] = useState(String(helper?.perDay ?? ""));
  const [confirm, setConfirm] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirm) cancelRef.current?.focus(); }, [confirm]);
  // the server's values after each save or refresh
  useEffect(() => {
    if (!helper) return;
    setPerHour(String(helper.perHour));
    setPerDay(String(helper.perDay));
  }, [helper?.perHour, helper?.perDay]);
  if (!helper) {
    return (
      <section data-testid="class-kmer">
        <h3>{uiText("instructor_kmer_title")}</h3>
        <p>{uiText("instructor_kmer_none")}</p>
      </section>
    );
  }
  const hour = limitInput(perHour, helper.max.perHour);
  const day = limitInput(perDay, helper.max.perDay);
  const changed = hour !== helper.perHour || day !== helper.perDay;
  return (
    <section data-testid="class-kmer">
      <h3>{uiText("instructor_kmer_title")}</h3>
      <p className="instructor-help">{uiText("instructor_kmer_help")}</p>
      <div className="class-row">
        <label htmlFor="kmer-hour">{uiText("instructor_kmer_per_hour")}</label>
        <input id="kmer-hour" className="limit" type="number" inputMode="numeric" min={1} max={helper.max.perHour} value={perHour}
          aria-invalid={hour === undefined} aria-describedby="kmer-hour-range" disabled={busy || confirm} onChange={(e) => setPerHour(e.target.value)} data-testid="kmer-per-hour" />
        <span id="kmer-hour-range" className="range">{uiText("instructor_kmer_range", { max: helper.max.perHour })}</span>
      </div>
      <div className="class-row">
        <label htmlFor="kmer-day">{uiText("instructor_kmer_per_day")}</label>
        <input id="kmer-day" className="limit" type="number" inputMode="numeric" min={1} max={helper.max.perDay} value={perDay}
          aria-invalid={day === undefined} aria-describedby="kmer-day-range" disabled={busy || confirm} onChange={(e) => setPerDay(e.target.value)} data-testid="kmer-per-day" />
        <span id="kmer-day-range" className="range">{uiText("instructor_kmer_range", { max: helper.max.perDay.toLocaleString("en") })}</span>
      </div>
      <div className="class-row">
        <button className="btn" disabled={busy || confirm || hour === undefined || day === undefined || !changed} onClick={() => onLimits(hour!, day!)} data-testid="kmer-save">
          {uiText("instructor_kmer_save")}
        </button>
      </div>
      <p data-testid="kmer-day">{uiText("instructor_kmer_day", { n: helper.day, max: helper.perDay })}</p>
      <div className="class-row">
        <button className="btn" disabled={busy || confirm} onClick={() => setConfirm(true)} data-testid="kmer-reset-all">{uiText("instructor_kmer_reset_all")}</button>
      </div>
      {confirm && (
        <div className="instructor-confirm" role="alert" data-testid="kmer-confirm">
          <p>{uiText("instructor_confirm_kmer_reset")}</p>
          <button ref={cancelRef} className="btn" onClick={() => setConfirm(false)} data-testid="kmer-cancel">{uiText("instructor_cancel")}</button>
          <button className="btn warn" onClick={() => { setConfirm(false); onResetAll(); }} data-testid="kmer-confirm-apply">{uiText("instructor_confirm")}</button>
        </div>
      )}
    </section>
  );
}

function ClassView({ students, name, busy, cls, helper, onAct, onRoom, onLimits, onResetAll }: View & {
  students: StudentSummary[]; onAct: (maxAct: number) => void; onRoom: (room: string) => void;
  onLimits: (perHour: number, perDay: number) => void; onResetAll: () => void;
}) {
  const [actPick, setActPick] = useState(cls.maxAct);
  const roomsLeft = GRANTABLE_ROOMS.filter((r) => roomAct(r) > cls.maxAct && !cls.rooms.includes(r));
  const [roomPick, setRoomPick] = useState(roomsLeft[0] ?? "");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (confirm) cancelRef.current?.focus(); }, [confirm]);
  const act = Math.max(actPick, cls.maxAct);
  const room = roomsLeft.includes(roomPick) ? roomPick : roomsLeft[0] ?? "";
  const positions = classPositions(students);
  const apply = () => {
    if (confirm?.kind === "act") onAct(confirm.act);
    else if (confirm?.kind === "room") onRoom(confirm.room);
    setConfirm(null);
  };
  const positionName = (id: string) => {
    if (id === "none") return uiText("instructor_no_save");
    if (id === "done") return uiText("instructor_finished");
    const c = CHECKPOINTS.find((x) => x.id === id);
    return c ? checkpointName(c) : id;
  };

  return (
    <div className="instructor-class">
      <section className="class-access" data-testid="class-access">
        <h3>{uiText("instructor_class_title")}</h3>
        <p className="instructor-help">{uiText("instructor_class_help")}</p>
        <div className="class-row">
          <label htmlFor="class-act">{uiText("instructor_class_act")}</label>
          <ActSelect id="class-act" value={act} floor={cls.maxAct} disabled={busy || confirm !== null} onChange={setActPick} testId="class-act" />
          <button className="btn" disabled={busy || confirm !== null || act <= cls.maxAct} onClick={() => setConfirm({ kind: "act", act })} data-testid="class-act-apply">
            {uiText("instructor_class_act_apply")}
          </button>
        </div>
        <div className="class-row">
          <label htmlFor="class-room">{uiText("instructor_class_room")}</label>
          {roomsLeft.length === 0
            ? <span>{uiText("instructor_class_room_none")}</span>
            : (
              <>
                <select id="class-room" value={room} disabled={busy || confirm !== null} onChange={(e) => setRoomPick(e.target.value)} data-testid="class-room">
                  {roomsLeft.map((r) => <option key={r} value={r}>{roomName(r)} ({uiText("instructor_room_act", { act: roomAct(r) })})</option>)}
                </select>
                <button className="btn" disabled={busy || confirm !== null} onClick={() => setConfirm({ kind: "room", room })} data-testid="class-room-apply">
                  {uiText("instructor_class_room_apply")}
                </button>
              </>
            )}
        </div>
        <p data-testid="class-rooms">
          {cls.rooms.length ? uiText("instructor_class_rooms", { rooms: cls.rooms.map(roomName).join(", ") }) : uiText("instructor_class_rooms_none")}
        </p>
        {confirm && (
          <div className="instructor-confirm" role="alert" data-testid="class-confirm">
            <p>{confirm.kind === "act" ? uiText("instructor_confirm_act", { act: confirm.act }) : uiText("instructor_confirm_room", { room: roomName(confirm.room) })}</p>
            <button ref={cancelRef} className="btn" onClick={() => setConfirm(null)} data-testid="class-cancel">{uiText("instructor_cancel")}</button>
            <button className="btn warn" onClick={apply} data-testid="class-confirm-apply">{uiText("instructor_confirm")}</button>
          </div>
        )}
      </section>

      <KmerLimits helper={helper} busy={busy} onLimits={onLimits} onResetAll={onResetAll} />

      <section data-testid="class-positions">
        <h3>{uiText("instructor_where_title")}</h3>
        {students.length === 0 && <p>{uiText("account_no_students")}</p>}
        <ul className="class-positions">
          {positions.map(({ id, count }) => (
            <li key={id}>
              <span className="pos-name">{positionName(id)}</span>
              <span className="pos-bar" aria-hidden><span style={{ width: `${(100 * count) / students.length}%` }} /></span>
              <span className="pos-count">{count === 1 ? uiText("instructor_where_one") : uiText("instructor_where_many", { n: count })}</span>
            </li>
          ))}
        </ul>
      </section>

      {students.length > 0 && (
        <section>
          <h3>{uiText("instructor_grid_title")}</h3>
          <p className="instructor-help">{uiText("instructor_grid_help")}</p>
          <div className="class-grid-wrap">
            <table className="data class-grid" data-testid="class-grid">
              <thead>
                <tr>
                  <th scope="col">{uiText("instructor_col_student")}</th>
                  {CHECKPOINTS.map((c, i) => (
                    <th key={c.id} scope="col" className={`act-${c.act}`}><abbr title={checkpointName(c)}>{i + 1}</abbr></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <th scope="row" className="who"><Who text={name(s)} /></th>
                    {CHECKPOINTS.map((c) => (
                      <td key={c.id} className={`act-${c.act}`}>
                        {s.progress?.checkpoints.includes(c.id) && (
                          <><span className="mk-ok" aria-hidden /><span className="sr-only">{uiText("instructor_grid_done", { student: name(s), checkpoint: checkpointName(c) })}</span></>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/** First picks per option, without names: safe to project. */
function AnswersView({ students }: { students: StudentSummary[] }) {
  const summary = answerSummary(students);
  if (!summary.length) return <p>{uiText("instructor_summary_none")}</p>;
  return (
    <div className="answer-summary">
      <p className="instructor-help">{uiText("instructor_summary_help")}</p>
      {summary.map(({ question, answered, rightFirst, counts }) => (
        <section key={question.key} className="answer-card" data-testid="answer-summary">
          <h4><span className="q-seq">{t(question.sequence.title)}</span>{question.prompt}</h4>
          <p className="answer-counts">
            {rightFirst === null ? uiText("instructor_summary_answered", { answered }) : uiText("instructor_summary_counts", { answered, right: rightFirst })}
          </p>
          <ul>
            {question.options.map((o, i) => (
              <li key={i} className={o.correct ? "right" : ""}>
                <span className="pos-bar" aria-hidden><span style={{ width: `${(100 * counts[i]!) / answered}%` }} /></span>
                <span className="pos-count">{counts[i]}</span>
                <span>
                  {o.text}
                  {o.correct && <> <span className="badge real">{uiText("instructor_right_option")}</span></>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
