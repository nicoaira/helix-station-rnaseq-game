# ADR-0025 — Instructor panel: student profiles, room grants and class-wide grants

Status: **ACCEPTED** (instructor request, 2026-11-27).

The instructor asked: "Add more features to the Instructor panel (when they
login, before entering the game itself). Allow the instructor to enter the
student profile, see their answers, their terminal history, etc.. To unlock
specific rooms for them… Also add useful global features (applied to all the
students)". This changes data-collection behaviour, which `AGENTS.md` §9
reserves for the instructor. This ADR records what the request changes. It
extends [ADR-0023](ADR-0023-account-saves-and-act-access.md) and does not
change that decision.

## Context

ADR-0023 stores one save per Google account and lets the instructor grant
access through a later act for each student. The save already holds the
student's current room, checkpoints, decision choices, and a simulated
terminal with the last 100 commands typed in any console. It did not hold the
answers to multiple-choice questions, the console each command was typed in,
or the time of the last save. The instructor could only see each student's
email and act.

## Decision

1. **Student profile (instructor only).** The panel on the title screen opens
   one student and shows: act access, unlocked rooms, current room,
   checkpoints done, the answers to multiple-choice questions and decisions,
   the commands typed at each station, and when the server last accepted a
   save. The server returns only these fields, never the full save or the
   simulated file system.
2. **New data in the save**, all optional so that older saves still load:
   - `game.players.you.answers`: for each multiple-choice question
     (`<sequence id>#<n>`, the n-th question of the sequence), the options
     picked in order, until the right one. Caps: 200 questions, 10 picks per
     question, option numbers 0–19. Decisions stay in `choices`, as before.
   - `terminal.log`: the commands typed, with the console where each was
     typed (`{ s: console id, c: command }`). Caps: the last 300 commands, each
     cut to 300 characters. The existing `terminal.history` (last 100, used by
     the arrow keys and `history`) is unchanged.
   The server rejects saves that break these caps.
3. **Save time.** The server records the time (seconds) of each accepted save
   in a new table, `save_times`.
4. **Room grants for one student.** The instructor can unlock a room for one
   student. A room grant lets that student earn the checkpoints of that room
   even when its act is not granted yet. Grants only open rooms after Act I,
   because Act I is always open. The station prerequisites stay in place, as
   in ADR-0023: the student still needs the earlier checkpoints. Grants are
   stored on the server (`room_grants`). The server accepts a save only if
   each checkpoint is in a granted act or a granted room. The client opens the
   matching act doors and stations.
5. **Class-wide grants.** The instructor can grant an act or a room to the
   whole class. These grants also apply to students who sign in later. A
   student's access is their own grant plus the class grant
   (`class_access`, and `room_grants` with account `*`).
6. **Class overview and answer summary.** The panel shows how many students
   are at each station, a students × checkpoints grid, and, for each question,
   how many students picked each option on their first try and how many
   answered it right first time. The answer summary shows counts only, with no
   names, so it can be projected for discussion. The student list and grid show
   emails, and a "Hide emails" switch replaces them with numbers for the
   projector.
7. **No destructive actions.** Grants only widen access: an act or room grant
   cannot be withdrawn from the panel, and the panel cannot reset or delete a
   student's data. The panel never shows or stores player positions
   (`AGENTS.md` §10). Account ids and emails travel in request bodies, never in
   URLs, and the server does not log them. *(2026-12-01: the panel can set a
   student's count of questions to K-mer back to 0. That count is quota
   bookkeeping, not student data; see
   [ADR-0027](ADR-0027-kmer-limits-from-the-instructor-panel.md). Also
   2026-12-01: the panel can send one student to a station. The student's own
   game marks their unfinished earlier checkpoints complete and keeps their
   answers; see
   [ADR-0029](ADR-0029-targeted-checkpoint-jumps.md).)*

**Who can see it.** Only the instructor account (`TTT_ADMIN_EMAIL`), through
admin routes that check the session on the server (`students`, `class`,
`rooms`, `profile`, and `jump` from ADR-0029). Students still see only their own save.

**Retention.** It follows ADR-0023. The answers and the command log are part
of the account save, so they go when the save goes: "New Game" replaces them,
and they are kept and backed up like the rest of the account database. Room
grants, class grants and save times stay with the account database.

## Consequences

- Migration `0003_instructor_panel.sql` adds three tables and changes no
  existing table. The Node server applies it at start. Each D1 database needs
  it applied once, like `0002`. Until then, students play and save with their
  act grant only, and the roster still lists students and raises acts. The
  profile, room unlocks and class-wide grants report an error.
- The save grows by at most about 100 kB (the command log) plus the answers.
  This is small compared with the 1.9 MB save limit.
- Option numbers refer to the current content. If a question's options are
  reordered between sessions, older answers will match the wrong option.
- Ideas not built in this pass: withdrawing a grant, resetting or deleting a
  student's save, letting a student skip earlier stations to catch up with the
  class, pausing or messaging the class, exporting answers as CSV, and live
  updates without the Refresh button.
