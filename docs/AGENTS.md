# docs/AGENTS.md — documentation conventions

Applies to everything under `docs/`. The root `AGENTS.md` rules still apply.
`docs/` holds non-code assets only (the single exception is
`architecture/agent-config/`, which holds proposed config files).

## Every document

- Starts with a status line: `DRAFT vX.Y (YYYY-MM-DD)`, `PROPOSED`/`ACCEPTED`
  (ADRs), `complete` (research), or `SUPERSEDED by …`. Use absolute dates.
- States its sources. Research notes include question, method, results,
  caveats, and links/DOIs; record what you could not verify.
- Uses LO IDs (`LO1`–`LO18`) from `pedagogy/course-map.md` and fact IDs from
  `science/facts-ledger.md` instead of restating them.

## Source-of-truth hierarchy (when documents disagree)

1. `science/` → 2. accepted ADRs → 3. `pedagogy/course-map.md` →
4. `lore/world-bible.md` → 5. `design/`. Fix the lower document, or raise the
conflict with the instructor if the higher one looks wrong.

## Special folders

- `science/facts-ledger.md`: add facts only after verifying them against a
  primary source (skill `rnaseq-science-check`); never delete a fact that
  content still references — mark it `SUPERSEDED` and point to the new ID.
- `science/nfcore-rnaseq-reference.md`: tied to one pinned pipeline release;
  re-verify against that release's `nextflow_schema.json` when updating.
- `architecture/decisions/`: one ADR per decision (`ADR-NNNN-kebab-title.md`:
  Context, Decision, Consequences, Status). Accepted ADRs change only via a
  new ADR that supersedes them.
- `lore/world-bible.md`: canon. Changes need the instructor's approval.
- `research/data/`: generated outputs — never hand-edit.
