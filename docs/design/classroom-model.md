# Classroom Model — roles, squads, and the batch-effect mechanic

> Status: **DRAFT v0.3** (2026-11-25, ADR-0017: no session plan). v0.2 (2026-11-23, voting and pacing updated). Decision record for the network layer:
> `docs/architecture/decisions/ADR-0002-multiplayer-and-hosting.md`.
> Evidence for the batch mechanic: `docs/research/batch-effect-spike.md`.

## 1. Recommendation in one paragraph

Run each session as a **guided expedition with two squads**. The instructor
plays the **Station Director** with a **GM console** (pause everyone, broadcast,
unlock doors, summon, spotlight a screen). Students form **Squad Alpha** and
**Squad Beta** (4–5 each). **A squad is a batch**: one library-prep kit, one
set of operators, one prep day. Each student owns one of the 8 real sample
tubes. At the Briefing Room the class *decides* which tubes each squad processes — the
allocation is the experimental design, and it determines what the class sees
in the PCA and the DE analysis. Whatever they choose,
the ending also shows the **counterfactual** allocation (the Haste Lab), so the
lesson always lands.

## 2. Options compared

| Model | Agency | Instructor control | Batch lesson | Verdict |
|---|---|---|---|---|
| Follow-the-leader (everyone trails the instructor avatar) | Low — students watch | Total | Weak — one shared dataset | Use only for the first 10 min (tour) and freeze-frames |
| **Teams = experimental conditions** (Team 1 = controls, Team 2 = treated) | High | Medium | **Confounded by construction** — team (kit, operator, day) is indistinguishable from treatment | Use only as the deliberate cautionary counterfactual |
| **Teams = batches, class decides the allocation** (recommended) | High | High (GM console + gates) | All three lessons possible: confounded, blocked, crossed | **Recommended** |
| Individuals, fully independent | Highest | Lowest (10 parallel stories) | Each student = own batch; hard to debrief | Use for homework/solo replay |

Key insight to keep in front of everyone: **if each team runs a different
condition, the experiment cannot separate team effects from biology** — the
spike shows DESeq2 then reports ~10,000 "DE genes" of which thousands are
artefacts, while the PCA looks *more* convincing than the real data.

## 3. Roles

| Role | Who | What they do |
|---|---|---|
| **Station Director** (GM) | Instructor | Leads briefings, runs freeze-frames, unlocks gates, sets the artefact strength *m*, can override the allocation |
| **Trainee Analyst** | 8 students | Own one tube each through Act I; work as a squad in Acts II–IV |
| **Core Facility crew** (optional) | Students 9–10 | Run the QC Bay and the sequencer for *both* squads (they see both kits' libraries side by side — a natural "aha" for batch), then rejoin a squad for the pipeline |
| **Projector view** | Instructor's second window | Spectator camera / class dashboards (allocation board, quiz histograms, pooled PCA) |

## 4. The allocation decision (Briefing Room)

- A shared board shows 8 tubes (4 donors × untreated/dexamethasone) and two
  squad columns. Students drag tubes; the Director facilitates the discussion
  ("what else differs between squads besides the kit?").
- The game classifies the result live (hidden until the Council Chamber, in the last session):
  - **confounded** — every untreated tube with one squad;
  - **blocked** — each donor's pair kept together in one squad;
  - **crossed** — balanced, but not aligned with donors;
  - **partially confounded** — anything in between (3:1 splits, etc.).
- NPC nudge (optional, GM-toggled): Liga suggests "it's tidier if each squad
  does one condition…", which tempts the class toward the classic mistake
  (productive-failure design). The GM decides whether to enable it.
- Locked at the end of the Briefing; stored in the Lab Notebook.

## 5. How choices propagate (data model)

| Choice | Made by | Where it shows up |
|---|---|---|
| Allocation of tubes to squads | Class (S1) | Counts → PCA (S3), DE results (S4) — precomputed scenario packs (70 allocations × designs) |
| Kit artefact strength *m* | GM | Same scenario pack family (default m = 0.75) |
| Per-tube choices: RNA input amount, RIN go/no-go, PCR cycles, bead ratio | Each student (S1) | Their sample's QC in Acts II–III: duplication % follows input amount (library complexity), 3′ bias follows RIN, size-trace artefacts follow cycles and bead ratio, adapter content follows insert size; story-level, not count-level, in v1 |
| Trimming / reference / aligner params | Squad (S2–S3) | Terminal validation + realistic logs and MultiQC panels |
| Design formula | Each student (S4) | Live DE result from the scenario pack (incl. DESeq2's real "not full rank" error for confounded + batch) |

Scope rule for v1: only the **allocation × m** changes the count matrix; every
other choice changes QC visuals and narration. This keeps the scenario space
precomputable and the science honest (we never fake a DE result).

## 6. GM console — required functions

1. **Session control:** start act, pause all / resume, summon all to a room,
   jump everyone to a checkpoint (recovery after a crash), end session.
2. **Broadcast:** push a modal, quiz or Microscope scene to all screens.
   While an anonymous vote is open, the Director and projector show only
   how many have answered. The results appear when voting closes.
3. **Gating:** doors open only when the GM releases a checkpoint (or
   automatically, GM's choice per act).
4. **Monitoring:** progress board (who is where, idle/stuck > N min, failed
   attempts at a terminal task) with a "send hint" button.
5. **Scenario controls:** lock/override allocation, set *m*, reveal counterfactual.
6. **Persistence:** save/restore class state between sessions; export a JSON
   backup and a debrief report (no personal data — nicknames only).

## 7. Pacing & differentiation

- Within an act, students move freely; acts are gated.
- Fast finishers: the "Going deeper" guides and the optional commands
  (everyone follows one route, ADR-0018).
- Struggling students: NPC hints escalate (nudge → worked example → answer);
  the GM sees who is stuck.
- Scaffolding fades across sessions, from worked commands to scripts with
  blanks. The Master Launch Key page recaps the files and releases used for
  the two pipeline launches.

## 8. Resilience requirements (drive ADR-0002)

- **Single-player first:** every act must be completable offline/solo with an
  NPC Director and a default allocation (absent students, rehearsal, network failure).
- **Reconnect without loss:** closing the laptop lid or losing Wi-Fi must not
  lose progress; rejoin with the same nickname + class code.
- **No accounts, no personal data:** class code + nickname; decision logs are
  pseudonymous and deleted after the course (GDPR-friendly by design).
- **One-command deploy & rehearsal:** the instructor can redeploy and run a
  10-bot rehearsal the day before class.
