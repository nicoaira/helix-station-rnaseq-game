import { create } from "zustand";
import { checkpointAllowed, type Checkpoint } from "@ttt/shared";

import { importDraftKey, openDraft, readTabDraft, sealDraft, storeTabDraft, type Snapshot } from "./accountDraft";
/** `rooms`: rooms unlocked beyond the act grant, for this student or the class (ADR-0025). */
/** `reset`: start the station over (later progress and the workstation's files are cleared, ADR-0029). */
export type Jump = { id: string; checkpoint: string; reset?: boolean };
type Session = { admin: boolean; maxAct: number; rooms: readonly string[]; jump?: Jump };
export const accountRequired = import.meta.env.MODE !== "e2e";
export const useAccount = create<{
  status: "loading" | "signed-in" | "signed-out" | "unavailable";
  session: Session | null;
  saveFailed: boolean;
  saveConflict: boolean;
  recovery: "restored" | "newer-save" | null;
}>(() => ({ status: "loading", session: null, saveFailed: false, saveConflict: false, recovery: null }));

let snapshot: Snapshot = { game: null, terminal: null };
let dirty = false;
let version: string | null = null;
let saving: Promise<boolean> | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let checkingAccess = false;
let lastJump: string | undefined;
let jumpReceipt: string | undefined;
let draftKey: CryptoKey | null = null;
let saveScope: string | undefined;
let draftWrite = 0;
let booting = false;

export function clearAccountDraft() {
  draftWrite++;
  storeTabDraft(null);
}

function keepDraft() {
  if (!draftKey || snapshot.game === null || snapshot.terminal === null) return;
  const write = ++draftWrite;
  void sealDraft(draftKey, { version, snapshot, jumpId: jumpReceipt }).then((encoded) => {
    if (write === draftWrite) storeTabDraft(encoded);
  }).catch(() => undefined);
}

export async function accountRequest(route: string, init?: RequestInit) {
  return fetch("/api/account/" + route, { ...init, cache: "no-store", credentials: "same-origin" });
}

export async function loadSession() {
  if (booting || useAccount.getState().status === "signed-in") return;
  booting = true;
  try {
    const response = await accountRequest("session");
    if (!response.ok) {
      useAccount.setState({ status: response.status === 401 ? "signed-out" : "unavailable", session: null });
      return;
    }
    const { admin, maxAct, rooms, jump, save, version: remoteVersion, draftKey: rawKey, saveScope: scope } = (await response.json()) as Session & {
      save: Snapshot | null; version: string | null; draftKey?: string; saveScope?: string;
    };
    version = remoteVersion;
    snapshot = save ?? { game: null, terminal: null };
    saveScope = scope;
    if (rawKey) draftKey = await importDraftKey(rawKey).catch(() => null);
    let recovery: "restored" | "newer-save" | null = null;
    const encoded = readTabDraft();
    if (encoded && draftKey) {
      const draft = await openDraft(draftKey, encoded);
      if (draft && draft.version === version) {
        snapshot = draft.snapshot;
        jumpReceipt = lastJump = draft.jumpId;
        recovery = "restored";
        dirty = true;
      } else {
        if (draft && JSON.stringify(draft.snapshot) !== JSON.stringify(save)) recovery = "newer-save";
        clearAccountDraft();
      }
    }
    useAccount.setState({ status: "signed-in", session: { admin, maxAct, rooms: rooms ?? [], jump }, recovery });
    if (dirty) void syncSave();
  } catch {
    useAccount.setState({ status: "unavailable", session: null });
  } finally {
    booting = false;
  }
}

export async function refreshAccess() {
  const { status } = useAccount.getState();
  if (status === "unavailable" && saveScope === undefined) return loadSession();
  if (status !== "signed-in" || checkingAccess) return;
  checkingAccess = true;
  try {
    const response = await accountRequest("access");
    if (response.status === 401) {
      useAccount.setState({ status: "signed-out", session: null });
    } else if (response.ok) {
      const { saveScope: scope, ...result } = await response.json() as Session & { saveScope?: string };
      if (saveScope !== undefined && scope !== saveScope) {
        location.reload();
        useAccount.setState({ status: "unavailable", session: null });
        return;
      }
      const session = { ...result, rooms: result.rooms ?? [] };
      const previous = useAccount.getState().session;
      if (previous && (previous.admin !== session.admin || previous.maxAct !== session.maxAct
        || previous.rooms.join() !== session.rooms.join() || previous.jump?.id !== session.jump?.id)) {
        useAccount.setState({ session });
      }
      if (dirty) void syncSave();
    }
  } catch {
    // Keep playing within the last granted act and retry when the connection returns.
  } finally {
    checkingAccess = false;
  }
}

/** Deliver only to a running expedition. Acknowledge it with the same save as the move. */
export function applyDirectorJump(apply: (jump: Jump) => boolean): Jump | undefined {
  const { session, saveConflict } = useAccount.getState();
  const jump = session?.jump;
  if (!jump || session.admin || saveConflict || jump.id === lastJump || !apply(jump)) return;
  lastJump = jumpReceipt = jump.id;
  dirty = true;
  keepDraft();
  void syncSave();
  return jump;
}

/** Whether this account may earn the checkpoint now (act grant or unlocked room); without accounts (e2e mode) all are open. */
export function canEarn(c: Checkpoint): boolean {
  return checkpointAllowed(c, useAccount.getState().session ?? { maxAct: 4, rooms: [] });
}

let preview = false;
let previewSnapshot: Snapshot = { game: null, terminal: null };
export function setPreview(value: boolean) {
  preview = value;
  previewSnapshot = { game: null, terminal: null };
}

export const isPreview = () => preview;
export const accountHasSave = () => snapshot.game !== null;
export const getAccountData = (kind: keyof Snapshot): string | null => {
  const entry = (preview ? previewSnapshot : snapshot)[kind];
  return entry === null ? null : JSON.stringify(entry);
};

export function setAccountData(kind: keyof Snapshot, value: unknown) {
  if (preview) {
    previewSnapshot[kind] = value;
    return;
  }
  snapshot[kind] = value;
  dirty = true;
  keepDraft();
  clearTimeout(timer);
  timer = setTimeout(() => void syncSave(), 250);
}

export async function syncSave(): Promise<boolean> {
  if (useAccount.getState().saveConflict) return false;
  if (saving) return saving;
  saving = (async () => {
    while (dirty && snapshot.game !== null && snapshot.terminal !== null) {
      if (useAccount.getState().status !== "signed-in") return false;
      dirty = false;
      try {
        const jumpId = jumpReceipt;
        const response = await accountRequest("save", {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ save: snapshot, version, jumpId, saveScope }),
        });
        if (response.status === 409) {
          dirty = true;
          useAccount.setState({ saveConflict: true });
          return false;
        }
        if (!response.ok) throw new Error();
        version = (await response.json() as { version: string }).version;
        if (jumpReceipt === jumpId) jumpReceipt = undefined;
        if (dirty) keepDraft();
        else clearAccountDraft();
        useAccount.setState({ saveFailed: false });
      } catch {
        dirty = true;
        useAccount.setState({ saveFailed: true });
        return false;
      }
    }
    return true;
  })();
  try { return await saving; }
  finally { saving = null; }
}


export function warnUnsaved(event: BeforeUnloadEvent) {
  if (dirty || saving) event.preventDefault();
}
