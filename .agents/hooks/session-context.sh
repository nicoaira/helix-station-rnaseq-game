#!/usr/bin/env bash
# SessionStart hook shared by Claude Code and Codex: prints a short project
# status that is injected into the agent's context. Keep output < 15 lines.
set -uo pipefail
root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"

echo "## rnaseq-game session context"
if git -C "$root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  branch="$(git -C "$root" branch --show-current 2>/dev/null)"
  dirty="$(git -C "$root" status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
  echo "- git: branch '${branch:-detached}', ${dirty} uncommitted path(s)"
else
  echo "- git: not initialised yet (run 'git init' before using worktrees)"
fi
if [ -f "$root/app/package.json" ]; then
  echo "- app scaffold: present (verify with: pnpm -C app verify)"
else
  echo "- app scaffold: NOT created yet — see docs/architecture/system-overview.md §Roadmap"
fi
ref="$root/docs/science/nfcore-rnaseq-reference.md"
if [ -f "$ref" ]; then
  pin="$(grep -m1 -oE 'nf-core/rnaseq[^|]*[0-9]+\.[0-9]+\.[0-9]+' "$ref" | head -1)"
  echo "- pinned pipeline: ${pin:-see docs/science/nfcore-rnaseq-reference.md}"
fi
echo "- before shipping player-facing content: science-reviewer, pedagogy-reviewer, lore-keeper"
exit 0
