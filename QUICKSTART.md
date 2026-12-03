# Quick Start

Start with the core skill, `data-logic-separation`. Add a companion skill only when the task
needs deeper parity, configuration, or migration guidance.

## Install

```sh
bash scripts/install.sh data-logic-separation all
```

Install a specific harness:

```sh
bash scripts/install.sh data-logic-separation claude
bash scripts/install.sh data-logic-separation opencode
bash scripts/install.sh data-logic-separation codex
```

Use `COPY=1` on Windows or when symlinks are unavailable. For Cursor, Copilot, Gemini, and
other rule-based harnesses, see [adapters/README.md](adapters/README.md).

## Recipe 1 — Review this PR

Use this when a change touches domain data, business rules, workflows, or configuration.

```text
Review the change in <files or PR> for data/logic separation.

Find:
1. Domain data, rules, mappings, workflows, or configuration embedded in logic.
2. The same knowledge duplicated across modules, environments, tests, or docs.
3. Any behavior change hidden inside a refactor.
4. Unknown-key, missing-value, ordering, or error-contract changes.

For each finding, use:
[severity] path:line — the knowledge at issue
Why: drift risk, blast radius, ownership, or coupling
Target: rung + representation
Move: concrete steps; behavior risks and tests

Prioritize money, permissions, and duplicated business rules. Do not flag protocol
constants, test fixtures, or one-off values with no owner.
```

Good output separates must-fix from follow-up and names the target representation.

## Recipe 2 — Refactor this module

Use this when structure must change but behavior must stay the same.

```text
Refactor <module or function> without changing observable behavior.

Before editing:
1. State the behavior to preserve: returns, errors, ordering, side effects, persistence.
2. Capture a baseline with characterization, golden, or differential tests.
3. Choose the seam and the migration sequence.
4. Identify public interfaces and adapters.

Then make one structural change at a time, compare old and new on real-shaped inputs, and
delete the old path after parity. Do not mix in a feature change or bug fix.
```

Good output includes a parity table, rollback path, and explicit non-goals.

## Recipe 3 — Should this be config?

Use this for a single value with unclear ownership.

```text
Decide whether <value> belongs in code, a typed module, config, a database, or a secret
manager. Ask who owns it, how often it changes, whether it differs by environment, and
whether it needs validation, audit, or runtime edits. Choose the lowest sufficient
representation and name the trigger for promotion.
```

Good output often recommends a named constant and rejects a database.

## What to read next

- **Core:** [Data–logic separation skill](data-logic-separation/SKILL.md)
- **Companions:** [Behavior-parity refactoring](behavior-parity-refactoring/SKILL.md),
  [Config boundary](config-boundary/SKILL.md), [Migration safety](migration-safety/SKILL.md)
- **Bundle:** [Review + refactor](bundles/review-refactor/README.md)
- **Quality:** [Quality gate](docs/quality-gate.md), [install demo](docs/install-demo.md)
