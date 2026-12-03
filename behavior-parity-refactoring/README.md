# Behavior-Parity Refactoring

**Companion skill** to `data-logic-separation`, and an enabling practice for its refactor
step. It is independent and can be installed alone.

A harness-agnostic Agent Skill for changing code structure without changing observable
behavior.

- **Core rule:** a refactor changes structure, not behavior.
- **Format:** open Agent Skills specification (`SKILL.md` with YAML frontmatter).
- **Dependencies:** none. No scripts, network calls, credentials, or tool permissions.
- **License:** CC-BY-SA-4.0 for this skill's content; executable repository code is
  AGPL-3.0-only.

## Install

```sh
ln -s "$PWD/behavior-parity-refactoring" ~/.claude/skills/behavior-parity-refactoring
ln -s "$PWD/behavior-parity-refactoring" ~/.config/opencode/skills/behavior-parity-refactoring
ln -s "$PWD/behavior-parity-refactoring" ~/.agents/skills/behavior-parity-refactoring
```

Or install with the repository installer:

```sh
bash scripts/install.sh behavior-parity-refactoring all
```

For Cursor, Copilot, Gemini CLI, and other rule-based harnesses, use the pointer adapters
in the repository `adapters/` directory.

## What is inside

| Path | Purpose |
| --- | --- |
| [SKILL.md](SKILL.md) | Behavior baseline, parity workflow, test strategy, guardrails |
| [references/characterization-and-golden-tests.md](references/characterization-and-golden-tests.md) | Capturing untested current behavior |
| [references/refactoring-seams.md](references/refactoring-seams.md) | Adapters, stranglers, flags, parallel runs |
| [examples/legacy-price-calculator.md](examples/legacy-price-calculator.md) | A worked extraction with a parity table |

## Evals

- [evals/evals.json](evals/evals.json) — output-quality cases and assertions.
- [evals/triggers.json](evals/triggers.json) — should-trigger and should-not-trigger prompts.

The official Agent Skills validator should pass from this folder:

```sh
npx --yes skills-ref validate .
```

## Security and trust

This skill is instructions only. It bundles no executable scripts, makes no network
requests, requests no credentials, and declares no pre-approved tools.

## License

This skill's content is **CC-BY-SA-4.0**; see [LICENSE](LICENSE). Executable repository
code is **AGPL-3.0-only**; see the repository `LICENSE`.
