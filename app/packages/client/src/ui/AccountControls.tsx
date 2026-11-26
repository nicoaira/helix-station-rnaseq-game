import { useEffect, useState } from "react";
import { accountRequest, syncSave, useAccount } from "../account";
import { uiText } from "../content";

export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function signOut() {
    setBusy(true);
    setError(false);
    try {
      if (!await syncSave()) throw new Error();
      const response = await accountRequest("logout", { method: "POST" });
      if (!response.ok && response.status !== 401) throw new Error();
      location.replace("/");
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <>
      <button className="btn" disabled={busy} onClick={() => void signOut()} data-testid="sign-out">{uiText("account_sign_out")}</button>
      {error && <p role="alert">{uiText("account_sign_out_failed")}</p>}
    </>
  );
}

type Student = { id: string; email: string; maxAct: number };
export function AdminPanel() {
  const [students, setStudents] = useState<Student[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setError(false);
    try {
      const response = await accountRequest("students");
      if (!response.ok) throw new Error();
      const result = await response.json() as { students: Student[] };
      setStudents(result.students);
    } catch { setError(true); }
    finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  async function unlock(student: Student, maxAct: number) {
    setPending(student.id);
    setError(false);
    try {
      const response = await accountRequest("students", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: student.id, maxAct }),
      });
      if (!response.ok) throw new Error();
      await refresh();
    } catch { setError(true); }
    finally { setPending(null); }
  }

  return (
    <section className="mode" data-testid="admin-panel">
      <h3>{uiText("account_admin")}</h3>
      <p>{uiText("account_admin_help")}</p>
      {error && <p role="alert">{uiText("account_admin_failed")}</p>}
      {loading && <p role="status">{uiText("account_loading")}</p>}
      {!loading && !error && students.length === 0 && <p>{uiText("account_no_students")}</p>}
      {students.length > 0 && (
        <div className="student-roster">
          {students.map((student) => (
            <label key={student.id}>
              {student.email}{" "}
              <select data-testid="student-act" value={student.maxAct} disabled={pending !== null} onChange={(e) => void unlock(student, Number(e.target.value))}>
                {[1, 2, 3, 4].map((act) => <option key={act} value={act} disabled={act < student.maxAct}>{uiText("account_act", { act })}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}
      <button className="btn" onClick={() => void refresh()} data-testid="refresh-students">{uiText("account_refresh_students")}</button>
    </section>
  );
}
