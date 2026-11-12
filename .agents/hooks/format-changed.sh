#!/usr/bin/env bash
# PostToolUse formatter shared by Claude Code and Codex. Formats edited files
# with the app's own Prettier if (and only if) the app scaffold exists.
# Handles Claude's `tool_input.file_path` and patch-style payloads
# ("*** Update File: path" lines, as sent by Codex apply_patch).
# Never blocks: formatting problems are reported, not enforced here.
set -uo pipefail

root="${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}"
prettier="$root/app/node_modules/.bin/prettier"
[ -x "$prettier" ] || exit 0

input="$(cat)"
files="$(python3 -I - "$input" <<'PY'
import json, re, sys
try:
    ti = json.loads(sys.argv[1]).get("tool_input") or {}
except Exception:
    sys.exit(0)
out = [ti["file_path"]] if isinstance(ti.get("file_path"), str) else []
for key in ("patch", "input", "command"):
    v = ti.get(key)
    if isinstance(v, str):
        out += re.findall(r"^\*\*\* (?:Add|Update) File: (.+)$", v, re.M)
print("\n".join(out))
PY
)"
[ -n "$files" ] || exit 0

while IFS= read -r f; do
  case "$f" in /*) ;; *) f="$root/$f" ;; esac
  [ -f "$f" ] || continue
  case "$f" in
    "$root"/app/*.ts|"$root"/app/*.tsx|"$root"/app/*.js|"$root"/app/*.json|\
    "$root"/app/*.css|"$root"/app/*.yaml|"$root"/app/*.yml|"$root"/app/*.md)
      "$prettier" --log-level warn --write "$f" >/dev/null 2>&1 || \
        echo "prettier could not format $f" >&2 ;;
  esac
done <<< "$files"
exit 0
