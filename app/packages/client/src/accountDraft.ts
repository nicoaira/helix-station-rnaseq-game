// ADR-0031: encrypted tab-local recovery for a save that has not synced.
export type Snapshot = { game: unknown; terminal: unknown };
export type AccountDraft = { version: string | null; snapshot: Snapshot; jumpId?: string };
export const DRAFT_KEY = "ttt.account-draft.v1";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function importDraftKey(raw: string): Promise<CryptoKey> {
  const base64 = raw.replace(/-/g, "+").replace(/_/g, "/");
  return crypto.subtle.importKey("raw", Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)), "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function sealDraft(key: CryptoKey, draft: AccountDraft): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(draft))));
  const parts: string[] = [];
  for (let i = 0; i < encrypted.length; i += 8192) parts.push(String.fromCharCode(...encrypted.subarray(i, i + 8192)));
  return `${btoa(String.fromCharCode(...iv))}.${btoa(parts.join(""))}`;
}

export async function openDraft(key: CryptoKey, encoded: string): Promise<AccountDraft | null> {
  try {
    const [iv, payload, extra] = encoded.split(".");
    if (!iv || !payload || extra !== undefined) return null;
    const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(iv) }, key, bytes(payload));
    const draft: AccountDraft = JSON.parse(decoder.decode(clear));
    if (!draft?.snapshot?.game || !draft.snapshot.terminal || !(typeof draft.version === "string" || draft.version === null)
        || (draft.jumpId !== undefined && typeof draft.jumpId !== "string")) return null;
    return draft;
  } catch { return null; }
}

export function readTabDraft(): string | null {
  try { return sessionStorage.getItem(DRAFT_KEY); } catch { return null; }
}

export function storeTabDraft(value: string | null): void {
  try {
    if (value === null) sessionStorage.removeItem(DRAFT_KEY);
    else sessionStorage.setItem(DRAFT_KEY, value);
  } catch { /* Storage is optional; the ordinary save and warning still work. */ }
}
