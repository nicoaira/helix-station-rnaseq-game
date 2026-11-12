# System overview & roadmap

> Status: **DRAFT v0.1** (2026-11-08). Decisions: ADR-0001…0005 in
> `decisions/`. This page is the map; the ADRs are the contracts.

## 1. Context

```
 BUILD TIME (instructor workstation / CI)                 RUNTIME (class)
 ┌──────────────────────────────────────┐   static   ┌───────────────────────────────┐
 │ app/tools/scenario-builder (R)       │──packs───▶ │ Cloudflare Worker (custom      │
 │   airway counts → real DESeq2 → packs│            │ domain): serves client assets   │
 │ app/tools/nfcore-capture (bash)      │──fixtures─▶│ + routes wss:// to a           │
 │   real nf-core/rnaseq runs → logs    │            │ Durable Object per course (EU) │
 │ app/packages/content (YAML/MD)       │──bundle──▶ └──────────────┬────────────────┘
 │   validated by shared schemas        │                           │ wss:443
 └──────────────────────────────────────┘        ┌──────────────────┼──────────────────┐
                                                  ▼                  ▼                  ▼
                                          Student browsers     GM console (/gm)   Projector (/screen,
                                          (Phaser + React)     instructor          read-only)
```

## 2. Components (`app/`)

| Package | Responsibility | Key interfaces |
|---|---|---|
| `packages/shared` | Pure TS: game reducer & events, protocol schemas, content schemas, seeded RNG, run planner (cache semantics), params validator | `Authority` (`LocalAuthority` / `RemoteAuthority`), `GameEvent`, `ContentSchema` |
| `packages/client` | Phaser 4 scenes (world), React overlay (modals, terminal, Microscope, charts, GM/projector views), i18n, service worker, dev-only `window.__TTT__` | typed EventBus, zustand store |
| `packages/server` | Durable Object room (PartyServer): validates intents with `shared`, persists events (SQLite), broadcasts, GM commands | protocol messages |
| `packages/content` | Rooms, dialogue, Reality Cards, checks, storyboards, terminal tasks, translations | schemas in `shared` |
| `tools/scenario-builder` | Scenario packs + manifest (ADR-0003) | `manifest.json`, per-allocation packs |
| `tools/nfcore-capture` | Real pipeline captures (ADR-0004) | `captured/rnaseq-<tag>_nextflow-<ver>/` |
| `e2e` | Playwright flows, visual snapshots, multi-context class tests | `__TTT__` |

## 3. Runtime modes

| Mode | Authority | Use |
|---|---|---|
| **Solo / offline** | `LocalAuthority` (IndexedDB) | Absent students, homework, rehearsal, network failure |
| **Class** | `RemoteAuthority` (Durable Object) | Live sessions: squads, allocation board, GM console, projector |
| **Rehearsal** | Remote + bots | Load/reconnect tests before each session (skill `classroom-rehearsal`) |

## 4. Data flows

1. Content YAML/MD → schema validation (`content:check`) → bundled.
2. Scenario packs → lazy-loaded by allocation (class decision) and GM strength `m`.
3. Captured logs → terminal replay (run planner decides cached/submitted lines).
4. Class events → Durable Object SQLite (pseudonymous) → GM export JSON;
   deleted ~30 days after the course.

## 5. Roadmap (phases have exit criteria, not dates — dates depend on the course calendar)

| Phase | Scope | Exit criteria |
|---|---|---|
| **0 — Foundations** ✅ 2026-11-08 | Research, design drafts, agent environment, batch-effect spike, nf-core resume experiment | Docs + skills + agents in repo; proposals ready to install |
| **1a — Harvest run** | One real offline nf-core/rnaseq 3.27.0 run on the 8 airway samples (HPC or workstation); keep inputs/outputs per ADR-0004 | Harvested files in `app/tools/nfcore-capture/`; base counts switched in the scenario builder |
| **1 — Walking skeleton (solo)** | Scaffold (pnpm workspace from Phaser 4 React template), content schemas, `__TTT__`, Launch Bay → QC Observatory → Trimming Mill with terminal, validator, dummy-run playback, doors, 2 Reality Cards | Act II slice playable end-to-end offline; `verify` + Playwright smoke green; playtester + science review pass |
| **2 — Bench Deck** | Act I stations, allocation board (solo), Microscope scenes (ligation, PCR, SBS), production scenario builder | Act I playable; 3 scenes science-reviewed; packs pass validation gates |
| **3 — Analysis decks** | Reference Vault, Alignment, Salmon Run, Control Room (MultiQC panels, PCA cliffhanger), Observatory Deck, Council, Master Launch Key | Full course playable solo; all LOs exercised; pedagogy review pass |
| **4 — Class mode** | Durable Object room, join flow, squads, GM console, projector, reconnection, bots | 30-bot rehearsal green; GM dry run; on-campus network test |
| **5 — Polish & pilot** | Accessibility pass, performance budget, pilot with volunteers/TAs | Pilot feedback addressed; session runbooks ready |

## 6. Open questions for the instructor

1. **Course calendar:** dates/times of the three sessions (decided 2026-11-12: three sessions of 90 minutes) (drives scope per phase
   and the matchday-blocking check).
2. **Language(s):** decided 2026-11-12: English only, no translations.
3. **Allocation nudge:** should Liga tempt the class toward the confounded
   design (productive failure), or stay neutral?
4. **Artefact strength:** default `m = 0.75` (from the spike) — accept?
5. **Hosting:** Workers Paid ($5/month during course months) + a custom domain — OK?
6. **Assessment:** is the Master Launch Key / PCA–DE write-up graded?
7. **Contributors:** will TAs or colleagues also use the agent setup?
8. **Harvest run:** where should the one-time airway run happen (MareNostrum 5,
   or this workstation with an existing GRCh38 STAR index and ~32 GB free RAM),
   and at full depth (preferred: same counts feed Act IV) or subsampled?
