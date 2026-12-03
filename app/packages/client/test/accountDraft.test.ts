import { expect, it } from "vitest";
import { importDraftKey, openDraft, sealDraft } from "../src/accountDraft";

const draft = { version: null, snapshot: { game: { player: "trainee" }, terminal: { history: ["ls"] } }, jumpId: "jump" };
const key = (bytes: number) => importDraftKey(btoa(String.fromCharCode(...new Uint8Array(32).fill(bytes))));

it("encrypts recoverable drafts with a fresh IV and keeps the key account-specific", async () => {
  const firstKey = await key(1);
  const encoded = await sealDraft(firstKey, draft);
  expect(encoded).not.toContain("trainee");
  expect(await sealDraft(firstKey, draft)).not.toBe(encoded);
  expect(await openDraft(await key(1), encoded)).toEqual(draft);
  expect(await openDraft(await key(2), encoded)).toBeNull();
});

it("rejects corrupted ciphertext and incomplete snapshots", async () => {
  const draftKey = await key(1);
  const [iv, payload] = (await sealDraft(draftKey, draft)).split(".");
  const changed = (payload![0] === "A" ? "B" : "A") + payload!.slice(1);
  expect(await openDraft(draftKey, `${iv}.${changed}`)).toBeNull();
  expect(await openDraft(draftKey, "invalid storage value")).toBeNull();
  expect(await openDraft(draftKey, await sealDraft(draftKey, { ...draft, snapshot: { ...draft.snapshot, terminal: null } }))).toBeNull();
});
