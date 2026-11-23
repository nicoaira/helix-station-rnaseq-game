# docs/ — non-code assets

Pedagogical design, research, architecture drafts, scientific ground truth and
game lore. Nothing in here is executed by the app (the one exception is
`architecture/agent-config/`, which holds *proposed* agent configuration
files for the instructor to review and install).

| Folder | What lives here | Start with |
|---|---|---|
| `research/` | Investigations that informed decisions, with sources | `engine-evaluation.md`, `agentic-environment.md`, `batch-effect-spike.md`, `nfcore-resume-experiment.md` |
| `pedagogy/` | Learning outcomes, session plans, evidence base, misconceptions; generated from the content: what Advanced adds (`advanced-route.md`) and the instructor's answer key (`cheatsheet.md`) | `course-map.md`, `evidence-and-misconceptions.md` |
| `design/` | Game design: loops, interactions, rooms, classroom model | `game-design.md`, `classroom-model.md` |
| `lore/` | World bible: setting, characters, Checkpoint Protocol, metaphor↔reality ledger | `world-bible.md` |
| `science/` | **Ground truth for content**: facts ledger, pinned nf-core/rnaseq reference, verified references | `facts-ledger.md`, `nfcore-rnaseq-reference.md`, `references.bib` |
| `architecture/` | System overview, roadmap, Architecture Decision Records, proposed agent config | `system-overview.md`, `decisions/` |

## Status conventions

Every document starts with a status line: `DRAFT`, `ACCEPTED` (ADRs),
`complete` (research spikes), or `SUPERSEDED by …`. Drafts are the
instructor's to approve; agents may propose edits but must not silently change
an accepted decision — they write a new ADR instead.

## Source-of-truth hierarchy (when documents disagree)

1. `science/` (facts ledger, pinned pipeline reference) — scientific truth
2. `architecture/decisions/` (accepted ADRs) — technical truth
3. `pedagogy/course-map.md` — learning outcomes and session structure
4. `lore/world-bible.md` — story canon
5. `design/` — mechanics (must conform to 1–4)
