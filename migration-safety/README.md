# Migration Safety

**Companion skill** to `data-logic-separation`: an adjacent discipline for stateful changes,
not a requirement of the core skill. It is independent and can be installed alone.

A harness-agnostic Agent Skill for changing schemas, data, APIs, events, and stateful
workflows without breaking old code or in-flight work.

- **Core rule:** a migration is a compatibility problem across old and new code and data.
- **Format:** open Agent Skills specification (`SKILL.md` with YAML frontmatter).
- **Dependencies:** none. No scripts, network calls, credentials, or tool permissions.
- **License:** CC-BY-SA-4.0 for this skill's content; executable repository code is
  AGPL-3.0-only.

## Install

```sh
ln -s "$PWD/migration-safety" ~/.claude/skills/migration-safety
ln -s "$PWD/migration-safety" ~/.config/opencode/skills/migration-safety
ln -s "$PWD/migration-safety" ~/.agents/skills/migration-safety
```

Or install with the repository installer:

```sh
bash scripts/install.sh migration-safety all
```

For Cursor, Copilot, Gemini CLI, and other rule-based harnesses, use the pointer adapters
in the repository `adapters/` directory.

## What is inside

| Path | Purpose |
| --- | --- |
| [SKILL.md](SKILL.md) | Compatibility model, phases, checklists, rollback |
| [references/expand-contract.md](references/expand-contract.md) | Schema, API, and event compatibility |
| [references/backfill-and-rollback.md](references/backfill-and-rollback.md) | Batching, checkpoints, rollback, stop conditions |
| [examples/rename-column-safely.md](examples/rename-column-safely.md) | A worked column rename across deploys |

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
