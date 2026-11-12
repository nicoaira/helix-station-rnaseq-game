---
name: classroom-rehearsal
description: Prepare, rehearse, deploy, and recover the game for a live class session — pre-class deploy and freeze, bot load tests, on-campus network checks (eduroam, SSL inspection, workers.dev filtering), GM console and projector setup, offline fallback, in-class incident runbook, post-session export and data retention. Use before any session, when changing server/networking code, when deploying, or when something breaks during class.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Classroom rehearsal & live-ops

Architecture: `docs/architecture/decisions/ADR-0002-multiplayer-and-hosting.md`.
The class is 9–10 students + GM (instructor) + projector, 90 minutes, four
sessions a week apart. A broken session costs 10 people 90 minutes —
optimise for boring reliability.

## T−7 days: on-site network check (do it on the real campus Wi-Fi)

1. From 3–4 laptops on eduroam (and the classroom's own network if different),
   open the class URL (custom domain), join, walk around, answer a quiz.
2. Confirm `wss://` on 443 upgrades (DevTools → Network → WS). If it fails:
   note SSL-inspection/proxy behaviour and switch to the fallback plan below.
3. Check the `*.workers.dev` URL as well; if it is filtered, only use the
   custom domain.
4. Check the projector machine: resolution, browser, audio off, zoom 100%.
5. **Spain-specific: LaLiga matchday IP blocking.** Spanish ISPs (Movistar,
   Vodafone, Orange, Digi, MásMóvil) block shared Cloudflare IPs during
   football matches; it was observed live on 2026-11-08 while researching this
   project. Check every session date/time against the LaLiga fixture list;
   test once from a mobile hotspot (students may tether); campus networks
   (RedIRIS) are probably unaffected — verify. If a session overlaps a match,
   prepare fallback (a) or (b) below and preload the client (service worker)
   the day before.

## T−1 day: freeze and rehearse

1. Merge, tag the release, deploy (`vite build && wrangler deploy`), then
   **freeze**: no deploys until the session ends (a deploy restarts the
   Durable Object and drops every socket).
2. Bot rehearsal against the deployed URL: 15–30 `partysocket` bots that join,
   move at the real intent rate, drop and rejoin, late-join; assert every
   client receives a GM "pause" within 500 ms and that progress survives
   reconnects. Watch the plan's request usage.
3. Playwright rehearsal: 10 browser contexts through the session's critical
   path with `__TTT__` jumps (see `visual-qa`).
4. GM console dry run: start act, pause all, broadcast a quiz, unlock a door,
   summon, spotlight, export class state.
5. Prepare fallbacks: (a) instructor-laptop server (`wrangler dev --ip 0.0.0.0`)
   + travel router or `cloudflared` Quick Tunnel; (b) offline single-player
   build cached on the instructor laptop; (c) the latest class-state JSON export.
6. Print/project: short URL, class PIN, QR code (generated locally).

## In class: incident runbook

| Symptom | Action |
|---|---|
| One student can't connect | Reload; check they are on the right network; join via QR; if still failing, pair them with a neighbour (pair play is pedagogically fine). |
| Many can't connect / sockets drop | GM "pause all" (if reachable); switch to fallback (a); worst case fallback (b) — instructor plays on the projector, students answer checks on paper/poll. |
| A client is stuck in a room | GM "jump to checkpoint" for that player; never force-reload everyone. |
| Server state looks wrong | GM export state first (evidence), then restore from the start-of-session export. |
| Projector view frozen | Reload the read-only projector route; it is stateless. |

## After the session

1. GM export: class state + debrief report (aggregates only on shared screens).
2. Write a 5-line incident/observation note in `docs/pedagogy/session-notes/`
   (what confused students, what broke, timing vs plan).
3. Unfreeze deploys.
4. After the last session: delete per-student rows within ~30 days
   (pseudonymous nicknames only; no emails, no IPs; nothing in logs/URLs).

## Never

- Deploy, migrate, or rotate keys during a session.
- Use real names in examples, logs, or exports shown on the projector.
- Load third-party CDNs, fonts, or analytics (GDPR and campus filtering).
