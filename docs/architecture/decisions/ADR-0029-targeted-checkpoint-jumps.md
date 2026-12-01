# ADR-0029 — Targeted checkpoint jumps

Status: **ACCEPTED** (instructor request, 2026-12-01).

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
