import { useState } from "react";
import { accountRequest, clearAccountDraft, syncSave } from "../account";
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
      clearAccountDraft();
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
