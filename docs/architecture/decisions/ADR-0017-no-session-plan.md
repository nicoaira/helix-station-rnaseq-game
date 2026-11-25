# ADR-0017 — No session plan: the Director sets live how far teams may go

- Status: **ACCEPTED** for the decisions under "Asked by the instructor" (messages of 2026-11-25);
  the choices under "How" are the author's and are **PROPOSED** until the instructor has played them.
- Supersedes in part: the three-session plan of `docs/pedagogy/course-map.md` (v0.2–v0.7, since
  2026-11-12), the session lines of the world bible (§4, §9) and the "Open session N" gate of the
  prototype (`docs/architecture/prototype-v0.md`, fifth round). Earlier ADRs, review notes and
  prototype rounds that name a session keep their wording as dated history.
- Number: ADR-0016 is taken by an uncommitted draft on `main` (command deck and MultiQC).

## Context

Since 2026-11-12 the class route was planned as three 90-minute sessions. Each checkpoint carried
its session (`app/packages/shared/src/checkpoints.ts`), the GM console's "Open session N" unlocked
the doors after a session's last station, and the course map listed the stations of each session
with minute totals and what to cut when a session ran over. Bringing more material into the single
route (`docs/pedagogy/single-route-review.md`) pushed the planned second session past its slot.
The instructor's answer (2026-11-25): "remove the session split. (I don't want anything explicitly
saying what should be covered in each session)."

## Decision

### Asked by the instructor

1. **Nothing says what a class session covers**: not the game, its docs, nor the agent instructions.
2. **The Director picks live** how far teams may go (option chosen on 2026-11-25), in place of
   "Open session N".
3. **The course map's plan is one ordered list** of stations with play-minute targets, plus the
   template of a class meeting (briefing, play, debrief, exit ticket).

### How (author's choices)

4. `Checkpoint.session` is removed. `GameState.openUpTo` (a checkpoint id, or `null` for no limit)
   replaces `releasedSession`, and the action `gmOpenUpTo` replaces `gmReleaseSession`. With gates
   on, the door after a checkpoint opens when the station it leads into is at or before the limit.
   Unknown ids are ignored. The limit can be moved back; that only shuts doors not yet passed.
5. A new class or rehearsal game starts with the limit at the first station (`alloc`): nobody moves
   past the briefing until the Director sets it. Solo games have no limit; a solo save from before
   2026-11-25 loads with no limit.
6. The GM console shows a "Teams may go up to" menu (each station, or "All stations"). The projector
   shows the limit when gates are on. The jump menu, the projector's rows and the HUD's tooltips no
   longer show a session number.
7. The course map lists exit-ticket items per part of the game (Act I and the Launch Bay; Acts
   II–III; Act IV), not per session.

## Consequences

- A meeting that runs long or short breaks no plan; the Director still keeps the brake.
- With gates on, the Director must set the limit at the start of a class; until then teams wait
  after the briefing (visible at once, and safe).
- Minute targets stay per station (course map §4); fitting them into meetings is the Director's
  call on the day, checked in rehearsal.

## Verification

- Unit test: `app/packages/shared/test/core.test.ts` ("with gates on, teams go only as far as the
  Director sets live").
- Browser test: `app/e2e/flows2.spec.ts`, the rehearsal test (trainees wait at the first door, then
  the Director opens up to the Launch Bay).
