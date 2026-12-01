# ADR-0027 — K-mer's question limits are set from the instructor panel

Status: **ACCEPTED** (instructor's notes part 4, item 13, 2026-12-01). The default values
in A are an author's choice and wait for the instructor's confirmation (they raise the
possible API spend; `AGENTS.md` §9).

The instructor saw the hosted K-mer refuse with "K-mer has reached its question limit for
now. Use the station hints or try again later." and wrote: "This ends too fast. Also, allow
from the instructor panel to increase it or reset it to 0. Make it unlimited for the
instructor". This ADR records what changes in the hosted helper (the Cloudflare Worker,
`packages/accounts/src/helper-worker.ts`) and in the instructor panel. It amends
[ADR-0008](ADR-0008-helper-bot.md) decision 5 for the hosted helper and clarifies
[ADR-0025](ADR-0025-instructor-panel-student-profiles.md) decision 7.

## Context

Before this change the hosted helper allowed **5 questions per student per hour** (fixed in
the code) and **100 questions a day for the class** in production, **20** on staging
(`HELPER_MAX_PER_DAY`). In a class of 9–10 students working through a station, 5 questions
an hour runs out quickly. The local helper (`packages/helper`, ADR-0008) already defaults to
30 per student per hour and 600 a day (`app/.env.example`); it is not changed here.

## Decisions

**A. Higher defaults.** The hosted helper reads both limits from the deployment
(`HELPER_MAX_PER_STUDENT_PER_HOUR`, `HELPER_MAX_PER_DAY`, set in
`packages/client/cloudflare.config.ts`): 30 per student per rolling hour, and 600 per rolling
day for the class in production, 100 on staging. Missing or invalid values fall back to 30
and 600. These are the local helper's defaults.

**B. The instructor sets the limits in the panel's Class tab.** "Questions per student in an
hour" (1 to 500) and "Questions for the whole class in a day" (1 to 10,000). The values are
stored in one row of a new table, `helper_limits` (migration `0004_helper_limits.sql`), and
replace the deployment's values until changed again. They can be raised or lowered. The
caps bound a typing mistake, not the instructor's choice. The tab also shows how many
questions the class asked in the last 24 hours.

**C. Reset to 0.** The student's profile shows "n of max in the last hour" and a "Reset to 0"
button. The Class tab has "Reset everyone to 0", behind a confirmation. A reset deletes rows
of `helper_quota` (one student's, or all), the table that holds only an account id and a
time for each question (`0002_helper_quota.sql`, README "Hosted K-mer"). Nothing else is
touched: no save, answer, command log or grant.

**D. The instructor has no limit.** Questions from the account whose email is
`TTT_ADMIN_EMAIL` (compared without case) skip the quota, including the 3-second spacing,
and are not recorded, so they never use up the class's day.

**E. Refusals say which limit was reached.** The class's day: "K-mer has answered all the
questions it can today. Ask the Director, or use the station hints." A student's hour: "You
have asked K-mer as many questions as it answers in an hour. Use the station hints, or ask
the Director to reset your count." The spacing: "Wait a few seconds before asking K-mer
again." The check and the insert stay one SQL write, so simultaneous Worker requests share
the quota.

## Consequences

- **Spend.** The ceiling on paid questions rises: per student 5 → 30 an hour, class day
  100 → 600 (production) and 20 → 100 (staging), and the panel can raise the day to 10,000.
  The day limit is the bound on the API bill from students; the instructor's own questions
  are outside it. Each model turn stays capped at 2,048 output tokens.
- **Migration.** Each D1 database needs `0004_helper_limits.sql` applied once (it only
  creates a table). Until then K-mer uses the defaults, the panel shows the counts, and
  saving limits returns an error. The Node server (`pnpm serve`) applies it at start; it
  does not run K-mer, but its panel can show and set the limits.
- **ADR-0025 decision 7 ("the panel cannot reset or delete a student's data") still holds.**
  The question count is quota bookkeeping, not student data. It already expired by itself
  after 24 hours; the reset only makes that happen now.
- **Privacy.** Nothing new is stored about students: the limits row holds two numbers. The
  roster now includes each student's count for the last hour, for the instructor only.
- Not built: limits per student, a different limit per station, and a history of questions
  beyond the 24-hour window.
