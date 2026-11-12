---
name: game-content-authoring
description: Create or edit player-facing content for the RNA-seq teaching game as validated data — room specs, NPC dialogue, Reality Cards, quizzes/decisions with misconception-based distractors, Microscope storyboards, terminal tasks, and hints, in English (the game has no translations). Use when adding a room, writing or changing any text students read, or adding a quiz or decision. Not for engine code.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Game content authoring

Content is **data, not code**. Engine code renders it; authors (human or
agent) never hard-code player-facing strings in TypeScript.

## Where content lives (app/packages/content/)

| Path | What | Format |
|---|---|---|
| `rooms/<room-id>.yaml` | Room spec (template in `docs/design/game-design.md` §8) | YAML |
| `dialogue/<npc-id>.yaml` | NPC lines, keyed, with `lo` and `facts` tags | YAML |
| `cards/<card-id>.md` | Reality Cards (frontmatter + Markdown body) | MD |
| `checks/<check-id>.yaml` | Quizzes/decisions; feedback for every option | YAML |
| `microscope/<scene-id>.yaml` | Storyboards for the Magic Microscope | YAML |
| `terminal/tasks/<task-id>.yaml` | Terminal tasks: goal, accepted commands/params, hints | YAML |

Schemas live in `app/packages/shared/src/content/` and are enforced at build
time (`pnpm -C app content:check`). If the app scaffold does not exist yet,
write content as Markdown drafts under `docs/design/content-drafts/` instead.

## Workflow (every item)

1. **Plan** — pick the room and LO IDs (`docs/pedagogy/course-map.md`).
2. **Draft** — write the item with `review: draft`, `lo: [...]`, `facts: [...]`.
3. **Self-check** — run the `rnaseq-science-check`, `pedagogy-check` and
   `lore-check` skills on your own draft; fix what they flag.
4. **Independent review** — ask the `science-reviewer`, `pedagogy-reviewer`
   and `lore-keeper` agents (Claude Code: subagents; Codex: custom agents) to
   review. Record outcomes by bumping `review:` to `science-reviewed` →
   `pedagogy-reviewed`. Only the instructor sets `classroom-tested`.
5. **Validate** — `content:check` must pass (schema, fact IDs exist,
   LO IDs exist, no orphan cards).

## Templates

Reality Card (`cards/trim-galore.md`):
```markdown
---
id: trim-galore
title_key: cards.trim_galore.title
room: trimming-mill
lo: [LO9]
facts: [F-TRIM-001]
real_tool: Trim Galore 2.3.0 (self-contained; Cutadapt-format report)
real_command: "nextflow run nf-core/rnaseq ... --trimmer trimgalore"
real_output: "<sample>_1.fastq.gz_trimming_report.txt; MultiQC trimming section"
look_for: "Adapter content near zero after trimming; % reads/bases removed"
provenance: real            # real | simulated | schematic
review: draft
---
<≤120 words: what it really is, why it matters, one thing to watch out for>
```

Check / decision (`checks/adapter-readthrough-why.yaml`):
```yaml
id: adapter-readthrough-why
type: mcq                      # mcq | order | hotspot | numeric | match | decision
lo: [LO9]
facts: [F-TRIM-002]
prompt_key: checks.readthrough.prompt
options:
  - key: checks.readthrough.a   # correct: insert shorter than read length
    correct: true
    feedback_key: checks.readthrough.a_fb
  - key: checks.readthrough.b   # misconception: contamination
    correct: false
    misconception: adapters-are-contamination
    feedback_key: checks.readthrough.b_fb
hints: [checks.readthrough.h1, checks.readthrough.h2]
review: draft
```

## Writing rules (summary — the check skills have the full lists)

- Real names for tools/params/files; copy them from
  `docs/science/nfcore-rnaseq-reference.md`, never from memory.
- ≤ 120 words per modal page, ≤ 3 sentences per NPC line, one concept per page.
- Feedback explains *why* for every option; distractors come from real misconceptions.
- English source is plain (CEFR B2), idiom-free; puns only in names.
- Every new metaphor needs a Reality Card and a world-bible §6 row.
- Mark provenance honestly: `real`, `simulated`, or `schematic`.
