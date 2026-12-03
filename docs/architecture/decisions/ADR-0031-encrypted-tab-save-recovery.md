# ADR-0031 — Encrypted tab save recovery

Status: **ACCEPTED** (same-tab recovery selected by the instructor, 2026-12-03).

## Context

[ADR-0023](ADR-0023-account-saves-and-act-access.md) requires Google sign-in for hosted play. If the connection dropped, an open tab kept unsynced progress in memory. Reloading could lose that progress before the server received it.

## Decision

Keep the newest complete unsynced snapshot in the tab's session storage. Encrypt it with AES-GCM using a fresh IV for each write. Derive a separate key for each account with HMAC-SHA-256 from the existing server secret and the authenticated account ID. Return the key through the authenticated, uncached session response. The tab stores the ciphertext and IV. The authenticated response also provides an opaque account scope for save requests.

After launch and sign-in, recover the draft only if it can be decrypted with that account's key and its base version matches the current server version. The version check on the save endpoint also applies to the retry. If the server version changed, use the server save and clear the draft. Carry any pending instructor jump receipt with the snapshot. Clear a successfully synced draft and clear the tab draft on successful sign-out.

## Consequences

Hosted startup still needs a connection. Tab closure, clearing site data, blocked or full browser storage, or server secret rotation can prevent recovery. Use HTTPS or a trusted localhost origin for browser cryptography. Version checks also protect concurrent writes from another tab or device. Server storage and classroom retention follow the account policy in ADR-0023. No new database columns are needed.
