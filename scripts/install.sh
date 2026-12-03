#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-only
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILL="${1:-data-logic-separation}"
TARGET="${2:-all}"
SOURCE="$ROOT/$SKILL"

if [[ ! -f "$SOURCE/SKILL.md" ]]; then
  echo "Unknown skill: $SKILL" >&2
  echo "Available:" >&2
  find "$ROOT" -mindepth 2 -maxdepth 2 -name SKILL.md -print | sed "s|$ROOT/||; s|/SKILL.md||" >&2
  exit 1
fi

install_skill() {
  local label="$1"
  local destination="$2"

  if [[ -e "$destination" && ! -L "$destination" && "${COPY:-0}" != "1" ]]; then
    echo "Refusing to replace non-symlink: $destination" >&2
    echo "Move it aside or set COPY=1 to replace it." >&2
    exit 1
  fi

  mkdir -p "$(dirname "$destination")"

  if [[ "${COPY:-0}" == "1" ]]; then
    rm -rf "$destination"
    cp -R "$SOURCE" "$destination"
    echo "$label: copied to $destination"
  else
    ln -sfn "$SOURCE" "$destination"
    echo "$label: linked $destination"
  fi
}

case "$TARGET" in
  claude)
    install_skill "Claude Code" "$HOME/.claude/skills/$SKILL"
    ;;
  opencode)
    install_skill "OpenCode" "$HOME/.config/opencode/skills/$SKILL"
    ;;
  codex)
    install_skill "Codex" "$HOME/.agents/skills/$SKILL"
    ;;
  claude-project)
    install_skill "Claude Code project" "$PWD/.claude/skills/$SKILL"
    ;;
  opencode-project)
    install_skill "OpenCode project" "$PWD/.opencode/skills/$SKILL"
    ;;
  codex-project)
    install_skill "Codex project" "$PWD/.agents/skills/$SKILL"
    ;;
  all)
    install_skill "Claude Code" "$HOME/.claude/skills/$SKILL"
    install_skill "OpenCode" "$HOME/.config/opencode/skills/$SKILL"
    install_skill "Codex" "$HOME/.agents/skills/$SKILL"
    ;;
  *)
    cat >&2 <<EOF
Usage: scripts/install.sh [skill] [target]

Skill: a top-level skill folder. An unknown name lists available skills.
Targets: claude, opencode, codex, claude-project, opencode-project,
         codex-project, all (default)

Set COPY=1 to copy instead of symlink (useful on Windows).
EOF
    exit 1
    ;;
esac
