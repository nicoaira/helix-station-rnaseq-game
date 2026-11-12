# Engine & technical stack evaluation

> Status: **complete v1.0** (2026-11-08). Versions checked on npm/GitHub on
> that date; sizes are measured esbuild+gzip of minimal imports. Decisions:
> ADR-0001 (client), ADR-0002 (multiplayer & hosting), ADR-0003 (science
> data), ADR-0004 (pipeline simulation).

## 1. Recommendation

| Layer | Choice | Version |
|---|---|---|
| Engine | Phaser (MIT) + TypeScript + Vite | 4.2.1 |
| Maps | Tiled `.tmj`, generated from ASCII room specs | Tiled 1.12.2 |
| UI overlay | React DOM layer + typed EventBus + zustand; i18next | React 19.3, zustand 5.1, i18next 27 |
| Terminal | @xterm/xterm + own line editor + virtual FS | 6.0.0 |
| Molecular animations | Inline SVG + GSAP timelines (Motion as MIT fallback) | GSAP 3.15.1 |
| Charts | ECharts, tree-shaken | 6.1.0 |
| Science data | Precomputed real DESeq2 scenario packs (R at build time) | DESeq2 1.42.1 (local) |
| Realtime | Cloudflare Workers + Durable Objects (PartyServer/partysocket), EU jurisdiction | partyserver 0.5.10, partysocket 1.3.0, wrangler 4.158 |
| Tests | Vitest + Playwright + dev-only `window.__TTT__` | Vitest 5.1, Playwright 1.65 |
| Assets | Kenney, MurphysDad "Sci-Fi Facility" / "Robot Lab" (CC0) | — |

**Single-player first.** Build the full game playable offline with an NPC
Director; add the realtime class layer once Acts I–II work end to end.

## 2. Requirements matrix

| Requirement (from the brief) | How the stack meets it |
|---|---|
| Deployment ease for a live classroom | One `vite build && wrangler deploy`; static client + realtime in one Worker; offline/LAN fallbacks; service-worker precache |
| Top-down 2D rendering | Phaser 4 scenes, Tiled tilemaps, arcade physics, cameras |
| UI modals | React DOM overlay (rich text, images, quizzes, i18n, accessibility) |
| Simulated terminal | xterm.js 6 + schema-validated `nextflow run` + replayed real logs (ADR-0004) |
| Multiplayer networking | Durable Object room per course; server-authoritative events; GM console (ADR-0002) |
| "Magic microscope" | SVG + GSAP scrubbable timelines with reduced-motion stills |
| Downstream DE plots | ECharts volcano/MA/PCA/heatmap from scenario packs |
| Built by AI agents | Phaser ships agent skills; Context7 + docs MCP; text-only assets/specs; Playwright-verifiable |

## 3. Engine comparison

| Engine (latest) | Licence | Tilemaps | DOM overlay | JS gz | Agent fit | Verdict |
|---|---|---|---|---|---|---|
| **Phaser 4.2.1** (2026-07-09) | MIT | Tiled JSON built in | Excellent (official React/Vue/Svelte/Solid templates) | 369 KB | High: TS types, 28 bundled skills, docs MCP, Context7 | **Chosen** |
| Godot 4.7.2 | MIT | Own TileMapLayer | Poor (canvas UI) | ~9–10 MB gz wasm | Medium (editor-centric) | No C# web export; threads need COOP/COEP |
| Excalibur 1.0.0 (released 2026-11-08) | BSD-2 | Official Tiled/LDtk plugins | Good | 151 KB | Medium (APIs just renamed) | Revisit in 2027 |
| KAPLAY 3001.0.19 | MIT | ASCII levels only | OK | 69 KB | Medium | Too simple for this scope |
| PixiJS 8.22 | MIT | @pixi/tilemap | Good | 153 KB (renderer) | Medium | Build-your-own engine |
| LittleJS 1.29 | MIT | Tiled JSON | OK | 120 KB | High (AGENTS.md, single reference) | Small community |
| Defold 1.14 | Defold licence | Own | Poor | — | Medium (Lua) | Editor-centric |
| GDevelop / Construct 3 | MIT / proprietary | Limited | Poor | — | Low (GUI) | No-code tools |
| RPG Maker MZ | Proprietary | Own editor | Poor | PixiJS 5 runtime | Low | Successor is Unity-based |

Phaser caveats: v4 is ~7 months old (agents drift to v3 idioms — use the
bundled `node_modules/phaser/skills/` and the v3→v4 migration guide);
`phaser.io/llms.txt` promotes Phaser AE (credit-based, PolyForm Shield) —
not used here; Phaser Editor MCP needs the GUI editor — not needed.

## 4. Multiplayer & hosting

| Option | Fit for 10–15 clients, EU, near-zero ops | Verdict |
|---|---|---|
| **Cloudflare Workers + Durable Objects** (PartyServer / Agents SDK) | One deploy for client + WebSockets on 443; SQLite per room; `jurisdiction: "eu"`; no cold starts; skills already installed for both agents | **Primary** |
| Colyseus 0.18 (MIT) | Best game netcode (schema deltas, reconnection, loadtest, Phaser tutorial); needs a Node host (EU VPS or Colyseus Cloud from $15/month) | Framework fallback |
| Socket.IO 4.8 | Long-polling fallback is a plus; free Node hosts cold-start (~1 min) | Possible on a VPS |
| Supabase Realtime | Free projects pause after ~7 idle days (= gap between sessions) | Rejected |
| Firebase RTDB | Workable; higher lock-in, no server authority without Functions | Not chosen |
| Liveblocks, Playroom | No EU residency, lock-in | Rejected |
| Hathora / Rune / geckos.io | Shut down / app-only / UDP | Rejected |

Key design points (ADR-0002): server-authoritative discrete events with
sequence numbers, client-owned movement as low-rate intents, positions never
persisted, `LocalAuthority`/`RemoteAuthority` behind one interface, GM key,
read-only projector view, Workers Paid ($5/month) during course months to
avoid hard request-cap failures mid-class, custom domain (workers.dev may be
filtered). **Spain-specific risk:** LaLiga matchday IP blocking of shared
Cloudflare IPs on major ISPs (observed during this research) — mitigated by
schedule checks, campus network (RedIRIS) testing, service-worker precache,
and a host-agnostic room core.

Classroom network: WSS on 443 only (no custom ports, no UDP/WebRTC); campus
client isolation defeats LAN servers unless the instructor brings a router or
uses a `cloudflared` Quick Tunnel; hidden tabs are throttled, so presence
timeouts must be lenient. GDPR: public-task basis, Art. 13 notice on the join
screen, nicknames only, no third-party requests, deletion ~30 days after the
course; involve the university DPO (APDCAT is the Catalan supervisor).

## 5. In-browser statistics (webR / Pyodide)

| Path | Finding | Use |
|---|---|---|
| webR 0.6.0 + DESeq2 | A wasm build of DESeq2 exists on bioc.r-universe.dev, but its hard dependency `locfit` has no wasm binary (build fails), so `library(DESeq2)` fails | Not viable today |
| webR + edgeR/limma | Available (~4.7 MB); live test blocked by the network incident | Optional side quest |
| Pyodide 314.0.7 + PyDESeq2 0.5.4 | Works after patching the joblib backend; 2,000 genes × 6 samples in 22.6 s; ~53 MB download | Optional, heavy |
| **Precomputed real DESeq2** | Validated by our spike (all three batch lessons reproduced) | **Core path (ADR-0003)** |

## 6. Simulated terminal

xterm.js 6.0 (synchronized output, ESM, screen-reader mode) with a small
in-house line editor (history, Tab completion, Ctrl-C) — `xterm-readline` lacks
history/completion, `local-echo` is unmaintained. Nextflow's ANSI log redraws
with cursor-up + erase-line; the game replays real captured logs
(`docs/research/nfcore-resume-experiment.md`).

## 7. Testing & agent verification

Vitest for pure logic; Playwright 1.65 with `page.clock.install()` for
deterministic frames, `toHaveScreenshot` with masks; dev-only test API with a
**text rendering of game state** (agents' Playwright snapshots see the DOM,
not the canvas). Contract: skill `visual-qa`.

## 8. Assets & licensing

Kenney and MurphysDad packs are CC0 (sci-fi facility walls/floors, hazmat
characters, animated terminals and gates). LPC art is CC-BY-SA/GPL (share-alike)
— avoid. Paid itch.io packs usually forbid redistribution in public repos.
AI pixel-art services (PixelLab, Retro Diffusion) offer MCP servers but cost
credits and have provider-specific output terms — optional.

## 9. Risks

1. Phaser 4 recency → bundled skills, migration guide, Context7.
2. Network in Spain (matchday blocks) → see §4 and ADR-0002.
3. 0.x Cloudflare libraries churn → pin versions, docs MCP.
4. Performance on older student laptops → 5 MB initial budget, lazy loading,
   performance traces with Chrome DevTools MCP.

## Sources

Phaser: <https://github.com/phaserjs/phaser>, migration guide
<https://unpkg.com/phaser@4.2.1/changelog/v4/4.0/MIGRATION-GUIDE.md>,
template <https://github.com/phaserjs/template-react-ts>. Godot web export:
<https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html>.
Excalibur 1.0: <https://github.com/excaliburjs/Excalibur/releases/tag/v1.0.0>.
Tiled: <https://github.com/mapeditor/tiled>; LDtk releases
<https://github.com/deepnight/ldtk/releases>. xterm.js 6.0:
<https://github.com/xtermjs/xterm.js/releases/tag/6.0.0>. GSAP licence:
<https://gsap.com/standard-license>. ECharts large mode:
<https://echarts.apache.org/en/option.html#series-scatter.large>. webR packages:
<https://docs.r-wasm.org/webr/latest/packages.html>, DESeq2 on r-universe
<https://bioc.r-universe.dev/api/packages/DESeq2>. Playwright clock:
<https://playwright.dev/docs/clock>. Colyseus 0.18:
<https://colyseus.io/blog/colyseus-018-is-here/>. Cloudflare Durable Objects:
<https://developers.cloudflare.com/durable-objects/platform/pricing/>,
<https://developers.cloudflare.com/durable-objects/reference/data-location/>.
Supabase pausing: <https://supabase.com/kb/faqs/platform/free-project-pausing>.
Quick Tunnels: <https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/>.
Matchday blocking: <https://www.euronews.com/2026/09/18/in-spain-football-matches-knock-thousands-of-websites-and-services-offline>.
Assets: <https://kenney.nl/support>, <https://murphysdad.itch.io/sci-fi-facility>.
