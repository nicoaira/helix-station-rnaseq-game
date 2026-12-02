# ADR-0008 — Optional LLM helper bot ("K-mer")

- Status: **ACCEPTED** by the instructor's request of 2026-11-11 (an optional
  helper bot per station, backed by an LLM that looks tool documentation up
  instead of carrying it in context, configured from a `.env`; default Claude
  Haiku at max effort). Off by default.
- Touches golden rule 7 (privacy) and AGENTS.md §9 (a dependency that calls an
  external service; API spend): both are the instructor's explicit decision
  here. The bot stays opt-in per deployment.

## Decision

1. **Where it runs.** A small handler (`app/packages/helper/src/helper.ts`)
   served by the Vite dev and preview servers through a plugin
   (`vite-plugin.ts`): `pnpm -C app dev` or `pnpm -C app preview` on the
   instructor's computer serves the game and the bot. The API key never
   reaches the browser. Static hosting has no server, so no bot: the button
   does not appear. The handler has no Node-only code, so it can move into the
   Cloudflare Worker of ADR-0002 when that exists.
2. **Settings: `app/.env`** (git-ignored; template `app/.env.example`):
   `HELPER_BOT=on|off`, `ANTHROPIC_API_KEY`, `HELPER_MODEL`
   (default `claude-haiku-5-5`), `HELPER_EFFORT` (default `max`), plus limits.
   Environment variables override the file.
3. **Grounding.** The system prompt is the bot's skill
   (`app/packages/helper/skill.md`: how to coach, the hint ladder, what the
   course's tools are) plus the open console's requirements. The client adds
   the student's last command and the requirements it missed.
4. **Documentation by lookup, not by context.** The model gets two tools,
   `search_docs(tool, query)` and `read_doc(id)`, over a local index
   (`app/packages/helper/docs/index.json`, built by
   `app/tools/helper-bot/build_docs.py`): each tool's own `--help` text
   chunked per option, nf-core/rnaseq 3.27.0 `usage.md`/`output.md` (MIT), and
   the game's manuals, guides, scene captions and facts ledger. A search
   returns at most three passages of about 700 characters (BM25 ranking).
5. **Cost controls.** Official Anthropic SDK (`@anthropic-ai/sdk`, pinned);
   prompt caching on the stable prefix (tools + skill, then the station
   block); at most six turns of history; at most three lookups per question;
   600-character questions; per-browser hourly and class-wide daily limits; a
   10-minute cache of identical first questions; errors and limits answered
   with plain text. Thinking depth is the configured effort; lower it (or the
   model) in `.env` to spend less. *Hosted helper (2026-12-01):* its limits
   are set from the instructor panel, the instructor has none, and counts can
   be reset to 0; see [ADR-0027](ADR-0027-kmer-limits-from-the-instructor-panel.md).
6. **Privacy.** The panel says that questions go to an AI service and asks for
   no personal information. The server sends the question, the short history
   and the station state; no names, no nickname, no identifiers beyond a
   random per-tab id used only for rate limiting. Nothing is stored.

## Consequences

- ✅ Help that sees the station and the student's last attempt, hints before
  answers.
- ⚠️ Needs internet and an API key on the instructor's machine; the game
  must work without it (it does: manuals, guides and hint ladders remain).
- ⚠️ A model can be wrong; the panel says so, and the tool's own messages and
  the manual stay authoritative.
- ⚠️ Not exercised against the live API by the tests (they use a stand-in
  model and a mocked route); the first real session should be watched.

## Addendum 2026-11-12 (instructor request; first live use)

- **K-mer has a body.** While the bot is switched on, each team has one
  hovering robot in the team's colour. It follows one of the two members:
  picked by the game's seed at the start, changeable in the helper panel
  ("K-mer follows"). In a class, each team's robot follows one of its two
  members. Clicking your team's robot opens the panel. With the bot off there
  are no robots.
- **Workspace.** A key that is not tied to one workspace needs
  `ANTHROPIC_WORKSPACE_ID` in `app/.env` (sent as the `anthropic-workspace-id`
  header).
- **Streaming.** Requests are streamed and collected (`finalMessage()`), so a
  large `HELPER_MAX_TOKENS` does not time out.
- **Measured on the live API (claude-haiku-5-5, 2026-11-12, three questions):**

  | Effort | Question | Time | Output tokens | Lookups | Cost (about) |
  |---|---|---|---|---|---|
  | max | "why is my command not accepted?" (STAR, with the attempt) | 24 s | 5,156 | 1 | $0.003 |
  | max | what `--stringency` does and why 33% (Trim Galore, in Spanish) | 108 s | 27,192 | 5 | $0.015 |
  | low | the same Trim Galore question | 5 s | 763 | 2 | $0.0006 |

  All three answers were correct and gave a hint rather than the command. At
  `max` the wait is too long for a class; `low` or `medium` is the practical
  setting. The default stays `max` because the instructor asked for it.

## Addendum 2026-12-02 (instructor's decision): no "can be wrong" line

- The panel's footer (`helper_note` in `ui.yaml`) keeps only the privacy
  notice: questions go to an AI service, and students must not write names
  or personal information. The sentence "The AI can be wrong: the manual and
  the tool's own messages have the last word." was removed at the
  instructor's request. This replaces the second warning under Consequences
  ("the panel says so"). The manuals, hint ladders and the tools' own
  messages remain in the game as before.
