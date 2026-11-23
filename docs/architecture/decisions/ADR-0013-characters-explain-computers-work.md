# ADR-0013 — Characters explain, computers open their work; theory in pictures, not bench exercises

- Status: **ACCEPTED** for the decisions under "Asked by the instructor" (notes of 2026-11-23,
  "Notes for the rnaseq game 2"); the choices under "How" are the author's implementation of
  them and are **PROPOSED** until the instructor has played them.
- Builds on ADR-0007 (every tool by hand, then the pipeline), ADR-0009 and ADR-0010 (the
  simulated dataset), ADR-0011 (pixel art) and ADR-0012 (the Microscope viewer).
- Supersedes: golden rule 3 of `AGENTS.md` in part ("every metaphor has a Reality Card");
  ADR-0009's "a Reality Card is mandatory at the end of the story" (the disclosure stays, its
  carrier changes: decision 4); the hands-on bench steps added on 2026-11-09 (never recorded in
  an ADR; described in `docs/design/game-design.md`); ADR-0007's "after the pipeline is
  automated the cart carries the data" for the drive (decision 6).

## Context

After playing the state of 2026-11-22 the instructor wrote a second round of notes.
Four requests change how stations or the title screen work.

1. "I want to remove the wet-lab experiments 'challenges'. I just want to have a few
   slides/animations showing the theory behind the library prep." And for the sequencer: "I
   don't want any wet lab experiments in the sequencer. Only show the sequencing animation."
2. "Remove reality cards."
3. "When we interact with the computers, we get the terminal directly, without a dialogue. If
   necessary, block the interaction with the computer until we complete the dialog. […] This
   should be a dialog explained by a character, but not prompted when we click the computers."
4. "I don't want this kind of text with the disclaimers. […] Maybe we could add just one
   disclaimer at the beginning of the game."

Three more concern the data drive: "we get the pen drive directly from a computer connected to
the sequencer"; "I don't want the pendrive to disappear after reaching the last step"; and, as
an optional feature, "each group has to know which index they used and they only can download,
to their pendrive, the reads with their indexes".

## Decision

### Asked by the instructor

1. **No bench exercises.** Act I explains library preparation, PCR and sequencing with
   dialogue pages and Magic Microscope scenes only. The step type `bench`, `bench.yaml` and
   the bench view are removed. The decisions that are questions, not manipulations, stay: the
   tube split (the experimental design), the RIN question and the number of PCR cycles.
2. **No Reality Cards.** The step type `card`, `cards.yaml` and the cards section of the Lab
   Notebook are removed.
3. **A computer opens its work directly.** Using a computer shows its terminal at once. The
   explanation is a dialogue with a character, and the computer stays locked until that
   dialogue is done.
4. **One disclaimer, at the start.** The title screen carries the only statement of what is
   simulated, what is replayed and what the ◆ lines are. The stations no longer repeat it.
5. **The drive comes from the sequencer's computer**, and
6. **the drive is never lost.**
7. **Remove Vega's opening Haste Lab dialogue.** The notes place "Remove
   the" directly above the dialogue titled "A list nobody could repeat".
   The Council hologram introduces the Haste Lab and tells its story there.

### How (author's choices)

**Stations in parts** (`app/packages/shared/src/parts.ts`). A sequence that contains one step
of work at a computer (`terminal`, or the new `download`) is played in three parts:

| Part | Steps | Where |
|---|---|---|
| brief | the steps before the work | a character (`stations.yaml`: `part: talk`) |
| work | the work step alone | the computer (`part: work`) |
| debrief | the steps after the work: the questions about the result | the character again |

- The split is computed from the step types: the sequences in `sequences/*.yaml` stay as they
  were written, one list per station.
- The computer is locked until the brief is finished (the prompt and a toast name the
  character). A checkpoint that is already reached, or granted by the Director, unlocks it.
- The station's checkpoint is reached with its last part, as before: the questions about a
  result still stand between a trainee and the next door.
- The gold marker points to the character, then to the computer, then to the character.
- On a revisit the computer opens its terminal and the character says everything again.
- Finished parts are stored per player (`PlayerState.parts`, action `finishPart`).
  New solo saves use `ttt.solo.v4`. Continue also opens v3 saves with
  their checkpoints and terminal files. A station that was unfinished in
  v3 starts with its character's briefing.
- Cutter, Nav, Salma and the Oracle, who stood beside their consoles as decoration, are
  stations now. Phred's own small station ("Phred's telescope") is merged into the QC
  station. **Dr. Vega is in one place at a time**: she has a spot beside each of her six
  stations and stands at the one the gold marker points to (or, on a revisit, at the one in
  the area the trainee is in).
- The MultiQC wall and the Haste Lab hologram are not computers and play their sequences
  whole, as before.

**The sequencer's workstation** (`download` step, `ui/steps/Download.tsx`). The desk beside
the Lumen is the computer wired to it. It lists sixteen index pairs found in the run: the
team's eight (F-SIM-007) and eight more real pairs of the same index set (UDI0009–UDI0016,
F-SIM-011) for the other libraries on the flow cell. The team's tube labels are on the same
screen; the trainee ticks the pairs that are on them and copies their reads to the drive. No
read counts are shown for the other libraries: no reads were simulated for them. This reaches
the checkpoint `fastq` ("FASTQ downloaded"). The Lab Notebook's experiment table also shows
each tube's index pair.

**The drive.** It appears with `fastq`, is carried in both hands while the pipeline is run by
hand (until `auto`), and afterwards stays in the HUD ("in your pocket") with the count table on
it, to the end of the game: the courier cart moves the data along the Conduit, the drive keeps
the trainee's own copy. Alternatives that were considered: carrying it overhead for the whole
game (tiring to watch, and it hides the hop of a reached checkpoint), or docking it visibly in
the Flow Engine console (it would still leave the trainee's hands).

**The simulation disclosure** appears on the title screen ("About this game").
It distinguishes recorded tool output from the differentialabundance
demonstration. The first Microscope scene labels its own schematic, and
Dr. Vega's closing dialogue connects the fictional study to real research.

**Two new Microscope scenes.** `braf` opens the game: the growth pathway, BRAF V600E stuck
on, the drug binding, the pathway going down, the cells growing again (the instructor's note:
"the student must understand what is the relevance of BRAF and BRAF V600E"). `qc_report` is
Phred's picture of how to read a FastQC report, drawn from the report of tube 1.

## Consequences

- ✅ A trainee who goes back to a computer gets the terminal at once.
- ✅ Session 1 is shorter: five bench exercises are five scenes to step through.
- ✅ Every station follows one pattern (listen, work, report back), which the gold marker
  shows.
- ⚠️ More walking inside a room: two or three short visits per station instead of one.
- ⚠️ The "this is what it looks like in a real lab" material of the 18 Reality Cards (real
  commands, real outputs, what to look for) is no longer in the game. The manuals, the guides
  and the terminals still show the real commands and outputs; the instructor's cheatsheet keeps
  the answers.
- ⚠️ Without bench exercises nothing in Act I is "done by hand"; the hands-on part of the
  course is the Flow Deck and the Observatory Deck.
- ⚠️ `docs/design/game-design.md`, `docs/lore/world-bible.md` (§5, the metaphor ledger) and the
  skills `game-content-authoring`, `pedagogy-check` and `microscope-storyboard` described bench
  steps and Reality Cards; they are updated with this ADR. Lore canon about Dr. Vega's
  whereabouts needs the instructor's confirmation (world bible §5).
