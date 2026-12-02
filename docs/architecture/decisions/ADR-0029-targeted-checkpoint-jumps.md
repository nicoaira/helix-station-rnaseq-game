# ADR-0029 — Targeted checkpoint jumps

Status: **ACCEPTED** (instructor request, 2026-12-01; amended 2026-12-02 with
"Start this station over", below).

## Context

The instructor can already jump to a checkpoint in their own expedition.
The classroom recovery runbook calls for the same action for a student who
is stuck. A room grant alone ([ADR-0025](ADR-0025-instructor-panel-student-profiles.md))
does not move the student or prepare the preceding checkpoints.

## Decision

- From a student's profile, the instructor selects and confirms a destination.
  The server grants the rooms on that student's route through the destination.
  It queues one outstanding instruction per account; a later jump replaces it.
- The student receives the instruction through the existing access refresh
  or on the next sign-in. It applies in an active expedition with no activity
  panel open, using the same preparation as the instructor's jump. It adds
  missing prerequisites without recording answers or commands, keeps later
  progress, and leaves the destination checkpoint for the student to do if it
  is not already complete. A notice tells the student that their instructor
  moved them and that unfinished earlier checkpoints were skipped.
- The student saves their own expedition through the existing versioned save
  route. Only a successful save can acknowledge its exact instruction. The
  Instructor Panel never reads the full save or stores player coordinates.

## Consequences

Migration `0005_checkpoint_jumps.sql` adds the pending-instruction table. The
row is removed after delivery and save (or account deletion); there is no
history of jumps. Room grants remain under the existing retention rules.
Only the chosen student's access changes; there is no class-wide jump.

## Amendment 2026-12-02: start this station over

Instructor's decision, 2026-12-02. A student kept a save from before
`a5efee2`: their workstation still held the ready-made `index/star` and
`index/salmon`, and their STAR checkpoint counted as done. A plain jump keeps
later progress and only adds files, so it cannot repair such a save.

- The jump dialog has a **Start the chosen station over** box, unticked by
  default (worded "chosen" so it is not read as the student's current station).
  When ticked, the student is put in the state of a trainee arriving at the
  station now: the checkpoints before it and none after; the sequence parts
  before it (with the talk that must come first) and none of the station's or
  later ones (`progressBefore` in `shared/src/parts.ts`); a workstation rebuilt
  from scratch with the files those checkpoints bring (`rebuildWorkstation`),
  with no Nextflow cache and no ticked console tasks; and the station's room.
- Quiz answers, decisions and the command log are kept (instructor's answer,
  2026-12-02), so the Answers tab and the profile still show the earlier work.
- The instruction travels as before; a reset is marked by the prefix `reset-`
  on its id, which the access route reports as `reset: true`. Migration 0005
  needs no new column. Delivery, acknowledgement and replacement are unchanged.
- The student sees a different notice, for 12 s instead of 8 s: their
  instructor restarted the station, they do its tasks again from the start,
  and their earlier answers are kept. The instructor's confirmation says that
  the student must redo the station and every later one.
