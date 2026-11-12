#!/usr/bin/env bash
# Stop hook shared by Claude Code and Codex: before the agent declares it is
# done, run the app's fast verification (typecheck + unit tests + content
# schema check) if app code changed. Exit 2 with the failure tail keeps the
# agent working (Claude Code semantics). No-op until the app scaffold exists.
set -uo pipefail

input="$(cat)"
# Avoid infinite loops: if we are already continuing because of this hook, stop.
if printf '%s' "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  exit 0
fi

root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
[ -f "$root/app/package.json" ] || exit 0
command -v pnpm >/dev/null 2>&1 || exit 0

# Only verify when something under app/ changed (tracked or untracked).
if git -C "$root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  changed="$(git -C "$root" status --porcelain -- app 2>/dev/null)"
  [ -z "$changed" ] && exit 0
fi

# `verify` must exist in app/package.json: typecheck + unit tests + content:check.
if ! grep -q '"verify"' "$root/app/package.json"; then
  exit 0
fi

out="$(cd "$root/app" && timeout 540 pnpm -s verify 2>&1)"
rc=$?
if [ $rc -ne 0 ]; then
  {
    echo "Verification failed (pnpm -C app verify, exit $rc). Fix before finishing:"
    printf '%s\n' "$out" | tail -n 60
  } >&2
  exit 2
fi
exit 0
