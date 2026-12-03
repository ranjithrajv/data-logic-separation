# Config Boundary

**Companion skill** to `data-logic-separation`: a specialization of the core skill's
configuration rung. It is independent and can be installed alone.

A harness-agnostic Agent Skill for deciding what belongs in code, config, a database, or a
secret manager — and for designing configuration that fails safely.

- **Core rule:** configuration is a contract with a deployment lifecycle.
- **Format:** open Agent Skills specification (`SKILL.md` with YAML frontmatter).
- **Dependencies:** none. No scripts, network calls, credentials, or tool permissions.
- **License:** CC-BY-SA-4.0 for this skill's content; executable repository code is
  AGPL-3.0-only.

## Install

```sh
ln -s "$PWD/config-boundary" ~/.claude/skills/config-boundary
ln -s "$PWD/config-boundary" ~/.config/opencode/skills/config-boundary
ln -s "$PWD/config-boundary" ~/.agents/skills/config-boundary
```

Or install with the repository installer:

```sh
bash scripts/install.sh config-boundary all
```

For Cursor, Copilot, Gemini CLI, and other rule-based harnesses, use the pointer adapters
in the repository `adapters/` directory.

## What is inside

| Path | Purpose |
| --- | --- |
| [SKILL.md](SKILL.md) | Decision ladder, config contract, guardrails, review checklist |
| [references/config-contract.md](references/config-contract.md) | Schema, precedence, validation, and test matrix |
| [references/secrets-flags-and-environments.md](references/secrets-flags-and-environments.md) | Secrets, environments, flags, PII, failure behavior |
| [examples/config-decision-cases.md](examples/config-decision-cases.md) | Twelve concrete code-vs-config decisions |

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
