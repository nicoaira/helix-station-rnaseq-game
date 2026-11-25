---
name: pedagogy-check
description: Review or design player-facing learning content for this RNA-seq teaching game against the course's learning outcomes and novice-learner constraints — modals, NPC dialogue, quizzes and distractors, Microscope scenes, terminal tasks, hints, session plans, exit tickets, and debrief material. Use when creating or reviewing anything students will read or do, or when planning a session, freeze-frame, or assessment.
metadata:
  project: rnaseq-game
  version: "0.1"
---

# Pedagogy check

Audience: undergraduate biomedical-science students, first contact with
RNA-seq, mostly non-native English speakers (Barcelona). The game is in
English only (no translations: instructor's decision, 2026-11-12), so plain
wording matters all the more. They play live in class with the instructor as Station Director.

## Inputs to load first

- `docs/pedagogy/course-map.md` — learning outcomes (LO1–LO18), class meeting template, station plan, scaffolding plan.
- `docs/pedagogy/evidence-and-misconceptions.md` — research-backed design principles and the misconception list.
- The item under review and its `lo:` tags.

## Checklist (report each as PASS / FIX / N/A with a one-line reason)

**Alignment**
1. The item is tagged with at least one LO, and doing the item actually
   exercises that LO (not just mentions it).
2. Assessment items test the LO at its Bloom level (an "Analyse" LO needs
   an interpretation task, not recall).

**Cognitive load**
3. One new concept per modal page; ≤ 120 words per page; NPC lines ≤ 3 sentences.
4. Jargon is defined at first use (acronyms expanded once: "RNA integrity number (RIN)").
5. Decorative or "fun" details are not on the critical path (move them to side quests),
   and **never sit next to explanatory diagrams, plots or Microscope scenes** —
   seductive details hurt learning most when placed beside relevant visuals
   (Sundararajan & Adesope 2020). Jokes live in NPC dialogue, not on plots.
6. Worked example or demonstration comes before independent practice.

**Feedback & decisions**
7. Feedback explains *why* for both right and wrong answers.
8. Distractors come from real misconceptions
   (`.agents/skills/rnaseq-science-check/references/simplification-rules.md`), not from absurd options.
9. Decisions are low-stakes: recoverable, no public scores, no time pressure.

**Scaffolding & fading**
10. The tool stations (Acts II–III) give full commands. The analysis stations
    (Act IV) use scripts with blanks. The Master Launch Key page recaps both pipeline launches.
    Hints escalate from a nudge to a worked example to the answer.

**Bridge to practice**
11. The item names the real tool, command, file or plot it stands for, and says what a scientist would look for.

**Classroom fit**
12. Fits the station's time budget (`course-map.md` §3–4) and never assumes what a class session covers (ADR-0017); freeze-frames are ≤ 8 min and have a projector view.
13. Instructor can run the debrief from it (what to ask, what to show).

**Language & access**
14. Plain English, short sentences (CEFR B2), no idioms or puns inside
    explanations (puns are fine in names): the readers are non-native speakers
    and there is no translation to fall back on.
15. Keyboard-accessible, not colour-only, reduced-motion alternative exists.
16. Inclusive, neutral examples; no blame of individual students in class views.

## Output format

```
Item: <path or id>        LOs: <...>
| # | Check | Verdict | Note / suggested fix |
Summary: <ready | needs fixes | redesign>
```

For larger pedagogical work (outcome rewrites, alignment audits, rubrics,
lesson packages, glossaries, slide decks) use the
`teaching-skills` plugin skills: `/ts-outcomes`, `/ts-align`, `/ts-lesson`,
`/ts-activities`, `/ts-rubric`, `/ts-exam`, `/ts-glossary`,
`/ts-deck`, `/ts-diagnostic` — then bring results back into `docs/pedagogy/`.
