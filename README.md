# rnaseq-game — *Tube to Truth*

A top-down, browser-based RPG for teaching bulk RNA-seq to undergraduate
biomedical-science students over four live 90-minute sessions. Students
travel aboard *Helix Station* from the wet lab (library prep, the "Magic
Microscope", sequencing) through an nf-core/rnaseq pipeline run in a
simulated terminal (QC, trimming, alignment, quantification) to differential
expression and biological interpretation — while their own design choices
create batch effects that come back to haunt (or spare) them in the analysis.

**Status (2026-11-22): playable prototype.** All four acts run in the browser
(`pnpm -C app dev`); what to try, what is real and what is missing:
[`docs/architecture/prototype-v0.md`](docs/architecture/prototype-v0.md).

## Layout

| Path | Contents |
|---|---|
| [`app/`](app/README.md) | **All application source code** (planned pnpm workspace + build-time tools: R scenario builder, nf-core capture) |
| [`docs/`](docs/README.md) | **All non-code assets**: research, pedagogy, design, lore, science ground truth, architecture & ADRs |
| [`AGENTS.md`](AGENTS.md) | Instructions for every AI coding agent (Claude Code, Codex, …) |
| `.agents/`, `.claude/` | Agent skills, hooks, reviewer agents (see the agentic environment report) |

## Start here

1. **Engine & stack evaluation** → [`docs/research/engine-evaluation.md`](docs/research/engine-evaluation.md)
   (Phaser 4 + TypeScript + React overlay; Cloudflare Durable Objects for class mode)
2. **Agentic environment** → [`docs/research/agentic-environment.md`](docs/research/agentic-environment.md)
   (AGENTS.md, skills, reviewer agents, hooks, MCP servers, plugins)
3. **Classroom model & batch effects** → [`docs/design/classroom-model.md`](docs/design/classroom-model.md),
   evidence: [`docs/research/batch-effect-spike.md`](docs/research/batch-effect-spike.md)
4. **Story & the "Checkpoint Protocol"** → [`docs/lore/world-bible.md`](docs/lore/world-bible.md),
   evidence: [`docs/research/nfcore-resume-experiment.md`](docs/research/nfcore-resume-experiment.md)
5. **Sessions & learning outcomes** → [`docs/pedagogy/course-map.md`](docs/pedagogy/course-map.md)
6. **Decisions to accept** → [`docs/architecture/decisions/`](docs/architecture/decisions/)
   and open questions in [`docs/architecture/system-overview.md`](docs/architecture/system-overview.md) §6

## Finish the agent setup (instructor action)

Configuration that grants tools, permissions or hooks is provided as reviewed
proposals — install it with the commands in
[`docs/architecture/agent-config/README.md`](docs/architecture/agent-config/README.md)
(starts with `git init`).
