# ADR-0014 — A fixed tube split; no batch effect and no RIN question at the start of the game

- Status: **ACCEPTED** for the decisions under "Asked by the instructor" (messages of 2026-11-24);
  the choices under "How" are the author's and are **PROPOSED** until the instructor has played them.
- Builds on ADR-0010 (every tube made with both kits; a scenario pack per tube split) and ADR-0013
  (dialogue and Microscope scenes on the Bench Deck).
- Supersedes in part: ADR-0010 where it lets the trainees choose the tube split (the packs for all
  35 splits stay); ADR-0013 decision 1 where it lists "the tube split (the experimental design)" and
  "the RIN question" among the things the trainees still do in Act I.
- Superseded in part by [ADR-0019](ADR-0019-differential-abundance-line-and-command-deck-finale.md)
  (2026-11-25): LO5 is retired (its number stays unused) instead of being deferred; the
  confounded-design story (the Haste Lab) is removed.
- Superseded in part by [ADR-0024](ADR-0024-one-design-line-batch-condition.md) (2026-11-26,
  instructor's decision): the class route runs `~ line + batch + condition` only, not
  `~ condition` and `~ line + condition` (Consequences).

## Context

Act I had three things the instructor asked to remove on 2026-11-24:

- Dr. Vega's question at the sample table, "Besides the kit box, what else differs between your
  tubes and your partner's?", with the page before it that argued why each partner must take both
  conditions. Instructor: "I dont want this question about batch effect at the begging. In fact, I
  dont want to talk about this at the beggining at all [...]. We will see how to talk about this
  later in the game."
- The allocation board, where a team (or the Director of a class) clicked the eight tubes into
  Kit A and Kit B and locked the design, and the decision after it ("why did you split the tubes
  this way?"). Instructor: "Also remove the experimental design selection."
- Liga's hypothetical question about a tube with RIN 6.1. Instructor: "Remove Lige question about
  RIN too."

The tube split is not only a lesson: it selects the scenario pack (PCA, DESeq2 results, the
Council), the library of each tube at the workstation, and the racks the characters carry. Without
a board the game needs a split from somewhere.

## Decision

### Asked by the instructor

1. **No batch-effect content at the start.** The question and the "Take some of each" page are
   gone. Nothing in the Docking Bay, the Briefing Corner or the Library Bench mentions batches.
   How the batch effect is introduced later is open (the instructor's to decide).
2. **No experimental design selection.** The step type `allocation`, the board, the class votes
   and the `alloc_reason` decision are removed.
3. **No RIN question.** The `rin_choice` decision is removed; Liga's explanation goes straight from
   "Copies, not conversions" to "Catching the messenger RNA".

### How (author's choices)

4. **One split for every game: crossed, mask 170** (`CLASS_SPLIT_MASK` in
   `app/packages/shared/src/allocation.ts`). Kit A: tubes 1, 3, 5, 7 (culture 1 of each cell line
   and condition); Kit B: tubes 2, 4, 6, 8 (culture 2). It is the split the instructor's cheatsheet
   suggested while the board existed. With it the PCA's PC1 separates the kit, `~ condition` finds
   317 genes, `~ line + condition` 631 and `~ line + batch + condition` 2,529 (the cheatsheet's
   table; F-SIM-004). The alternative, blocked (mask 240: each cell line with one kit), would hide
   the kit behind the cell line: 2,736 genes with `~ line + condition`, and DESeq2 stops when the
   kit is added. Changing the split is a one-line change of that constant.
5. **The split is part of the game from its first moment** (`createGame`), not an event. A player
   who joins a class gets a squad and a tube at once; nobody waits for a lock. A solo save made
   before this change with no split gets this one when it is loaded; a save that had locked
   another split keeps it.
6. **The sample table stays as a one-page stop.** Dr. Vega says who prepares which tubes with
   which kit, and the stop still gives the checkpoint `alloc` (label now "Tubes collected"), so
   rooms, doors, saves and the Director's checkpoint list are unchanged. The sequence keeps its
   id `briefing_allocation` and carries no learning-outcome tag.
7. **The instructor's "Jump to a station" preview keeps its design menu** (crossed, blocked,
   confounded), with the game's split as the default. It is the only way left to load another
   split.
8. **Later stations are unchanged.** The Control Room's PCA question, the DESeq2 designs, the Lab
   Notebook's "Your tube split" line and the Council still speak of the two kits.

## Consequences

- **LO5** ("allocate samples so that technical factors are not confounded") has no activity in the
  game, and **LO3** (RNA integrity) keeps only the tube that fails QC. `docs/pedagogy/course-map.md`
  marks both; whether the outcomes change, move or are taught outside the game is the instructor's
  decision. Session 1's exit ticket still lists LO5.
- The first time the trainees meet the kits as a cause of anything is the PCA of the Control Room,
  where PC1 separates Kit A from Kit B. The class route runs `~ condition` and `~ line + condition`
  only (317 and 631 genes). Until the later batch content is written, that separation is explained
  only by the texts that already exist there.
- The Council compares "your tube split" with the Haste Lab's. The trainees no longer chose theirs;
  the wording stands but may need a pass when the later batch content is written.
- Still describing the board, not updated here: `docs/architecture/prototype-v0-plan.md`,
  `docs/architecture/system-overview.md`, `docs/design/classroom-model.md` (planning documents).
- Reviews: the new sample-table page was not sent to the science, pedagogy or lore reviewers
  (it is the old page minus the choice, plus the tube numbers).
