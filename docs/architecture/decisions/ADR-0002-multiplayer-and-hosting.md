# ADR-0002 — Multiplayer & hosting: Cloudflare Workers + Durable Objects

- Status: **PROPOSED** (2026-11-08) — instructor to accept
- Evidence: multiplayer research (summarised in `docs/research/engine-evaluation.md` §4)
- Related: `docs/design/classroom-model.md` (requirements), ADR-0001 (client)

## Context

10–15 live clients (students + GM + projector) per 90-min session, four
sessions a week apart, EU university (GDPR), campus Wi-Fi (eduroam, possible
SSL inspection, client isolation), no student accounts, near-zero budget,
one-command redeploy by the instructor, and code written mostly by AI agents.

## Decision

1. **One Cloudflare Worker** serves the built client as static assets *and*
   routes `wss://…:443` to **one SQLite-backed Durable Object per course**
   created with `jurisdiction: "eu"`. Deploy: `vite build && wrangler deploy`.
2. **Server library:** PartyServer (`partyserver`) on the DO, `partysocket` on
   the client, our own typed protocol validated with schemas. (The Cloudflare
   Agents SDK is the alternative if we want built-in state sync/RPC; decide in
   the multiplayer spike.)
3. **Authority split:** the server is authoritative for progress, checkpoints,
   unlocks, team choices, quiz answers and GM commands (discrete events with
   a monotonic `seq`, persisted). Clients own their movement and send
   *intents* (≤ 4 msg/s); the server relays position batches at 5–10 Hz.
   **Positions are never persisted.**
4. **Shared pure core:** one TypeScript reducer validates events on both sides.
   An `Authority` interface has `LocalAuthority` (offline, single-player,
   IndexedDB) and `RemoteAuthority` (class mode). Single-player ships first.
5. **Identity:** class PIN (rotated per session) + nickname → `playerId` +
   resume token in localStorage; roster re-pick + short personal PIN on a
   different laptop. GM console behind a GM key; projector view is read-only.
6. **Plan:** Workers **Paid ($5/month) during course months** (removes the
   unresolved question of how WebSocket messages count against the Free
   plan's daily request cap — a cap hit would be a hard error mid-class).
   Free plan otherwise.
7. **Custom domain** for class use (`*.workers.dev` is sometimes filtered on
   institutional networks).

## Spain-specific risk: LaLiga matchday IP blocking

Since 2025, Spanish courts let LaLiga order the main ISPs (Movistar, Vodafone,
Orange, Digi, MásMóvil) to block IP addresses during football matches; shared
Cloudflare IPs are routinely caught, taking unrelated sites offline. During
this research (Sunday 2026-11-08, ~21:30 CET) Cloudflare-hosted sites were
unreachable from the instructor's workstation connection (source on the
blocking regime: <https://www.euronews.com/2026/09/18/in-spain-football-matches-knock-thousands-of-websites-and-services-offline>).
Mitigations, in order:

1. Schedule check: compare session dates/times with the LaLiga fixture list
   (weekday daytime classes rarely overlap).
2. Campus networks (RedIRIS/eduroam) are not among the ordered ISPs —
   probably unaffected; verify during the T−7 on-site test.
3. Service-worker precache: once loaded, the client and offline single-player
   mode work without the network.
4. Keep the room logic **host-agnostic** (pure reducer + storage interface in
   `shared`), so the same rules can run behind a small Node WebSocket server on
   an EU VPS or the instructor laptop if blocking proves frequent.

## Fallbacks (in order)

1. Same Worker on the instructor laptop (`wrangler dev --ip 0.0.0.0`) behind
   a travel router, or exposed with a `cloudflared` Quick Tunnel.
2. Offline single-player (`LocalAuthority`) with the instructor projecting.
3. Framework fallback if Durable Objects disappoint: **Colyseus 0.18** on an
   EU VPS (port 443 + TLS), reusing the shared reducer.

Rejected: Hathora (shut down), Rune (app-only), geckos.io (UDP), Supabase
Free (project pauses after ~7 idle days — the gap between sessions),
Liveblocks/Playroom (no EU residency, high lock-in), Socket.IO on free Node
hosts (cold starts).

## Guardrails for agents (also in AGENTS.md)

- Never deploy during a session (a deploy restarts the DO and drops sockets).
- Never write a Durable Object migration that deletes a class.
- Keep positions out of persisted state; rate-limit intents server-side.
- Cap `partysocket` `maxEnqueuedMessages` (sleeping laptops flood on wake).
- Pin `wrangler`, `partyserver`, `partysocket` versions; consult the
  Cloudflare docs MCP / skills rather than memory (0.x APIs churn).
- No personal data beyond nicknames; no third-party CDNs, fonts or analytics;
  nicknames never in URLs or logs.

## Consequences

- ✅ One deploy for client + realtime; no servers to babysit; no cold starts.
- ✅ EU data residency for stored state; GDPR-minimal by design.
- ✅ Both coding agents already have Cloudflare skills (durable-objects,
  wrangler, agents-sdk) and the Cloudflare docs MCP.
- ⚠️ 0.x libraries churn → pin and test; rehearsal with bots before each course.
- ⚠️ Campus network unknowns (SSL inspection, filtering) → on-site test a week
  before the first session (see `classroom-rehearsal` skill).
