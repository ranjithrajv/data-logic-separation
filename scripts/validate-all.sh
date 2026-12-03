#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-only
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "== Skill structure =="
node scripts/validate-skills.mjs

echo "== Eval fixtures =="
node scripts/validate-evals.mjs

echo "== Repository links =="
node scripts/validate-links.mjs

echo "== Script syntax =="
bash -n scripts/install.sh
node --check scripts/validate-skills.mjs
node --check scripts/validate-evals.mjs
node --check scripts/validate-links.mjs

echo "== Official Agent Skills validation =="
for skill in */SKILL.md; do
  npx --yes skills-ref validate "$(dirname "$skill")"
done

echo "All quality gates passed."
