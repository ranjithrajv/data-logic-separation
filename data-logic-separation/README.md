# Data–Logic Separation Skill

**Core skill** in this repository. Companion skills live alongside it but are independent.

A harness-agnostic Agent Skill for separating data, business rules, workflows, and
configuration from application logic without over-abstracting.

- **Core principle:** code defines how things work; data defines what things are.
- **Format:** open Agent Skills specification (`SKILL.md` with YAML frontmatter).
- **Dependencies:** none. No scripts, network calls, credentials, or tool permissions.
- **Progressive disclosure:** read `SKILL.md` first; load `references/` and `examples/`
  only when the task needs them.
- **License:** CC-BY-SA-4.0 for this skill's content; see [LICENSE](LICENSE).
  Executable repository code is AGPL-3.0-only; see the repository `LICENSE`.

## Why use it

- It avoids both failure modes: hardcoding domain knowledge in logic, and turning simple
  code into an over-engineered configuration system.
- It gives reviewers and refactorers a repeatable decision process, parity checklist, and
  concrete before/after patterns.
- It is language-neutral; the core examples use TypeScript and Python, with Go, Rust, Java,
  and C# language packs.
- It is instruction-only, so installing it does not grant scripts, network access, or
  tool permissions.

## Install

Copy or symlink this folder into the skills directory your harness reads. Keep the folder
name `data-logic-separation`; the Agent Skills specification requires it to match the
`name` field.

### Native Agent Skills support

| Harness | Personal / global | Project |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/data-logic-separation` | `.claude/skills/data-logic-separation` |
| OpenCode | `~/.config/opencode/skills/data-logic-separation` | `.opencode/skills/data-logic-separation` |
| Codex | `~/.agents/skills/data-logic-separation` | `.agents/skills/data-logic-separation` |

OpenCode also reads `~/.claude/skills` and `~/.agents/skills` for compatibility. Codex
supports symlinked skill folders.

```sh
# Claude Code, personal
ln -s "$PWD/data-logic-separation" ~/.claude/skills/data-logic-separation

# OpenCode, global
ln -s "$PWD/data-logic-separation" ~/.config/opencode/skills/data-logic-separation

# Codex, user
ln -s "$PWD/data-logic-separation" ~/.agents/skills/data-logic-separation
```

For Claude.ai, upload a zip of the skill folder through Skills settings. For the Claude
API, attach the skill through the Skills API. Custom skills do not automatically sync
across Claude surfaces.

On Windows, copy the folder instead of symlinking if symlink creation is unavailable.

Or install with the repository installer:

```sh
bash scripts/install.sh data-logic-separation all
```

### Rule or context fallback

Harnesses without native Agent Skills support can still use the skill as a rule or
system instruction. `SKILL.md` is self-contained; references are optional.

**Cursor** — create `.cursor/rules/data-logic-separation.mdc`:

```text
---
description: Data/logic separation for hardcoded data, rules, workflows, and configuration
alwaysApply: false
---

When a task involves hardcoded data, business rules, mappings, workflows, templates, or
configuration, read and follow `data-logic-separation/SKILL.md`. If that path is
unavailable, use the skill body pasted into this rule.
```

**Any harness that reads `AGENTS.md`, `GEMINI.md`, or project instructions** — add:

```text
## Data–logic separation

For tasks involving hardcoded data, rules, workflows, schemas, or configuration, read
`data-logic-separation/SKILL.md` and follow it. Load `references/` or `examples/` only
when the task needs the deeper material.
```

**GitHub Copilot** — put the same pointer in `.github/copilot-instructions.md` or a
`.github/instructions/*.instructions.md` file.

**Windsurf, Cline, and similar rule-based tools** — use their project rules or context
file with the same pointer to `SKILL.md`.

If the harness only accepts one instruction blob, paste `SKILL.md` directly. If it does
not parse YAML frontmatter, paste the Markdown body after the closing `---`. Do not paste
the entire `references/` tree unless the harness has no file access; progressive
disclosure is part of the design.

## What is inside

| Path | Purpose |
| --- | --- |
| [SKILL.md](SKILL.md) | Primary instructions and decision workflow |
| [references/principles.md](references/principles.md) | Boundary model, SSOT, data-driven patterns, anti-patterns |
| [references/representation-guide.md](references/representation-guide.md) | Format/storage selection, schemas, config, rules, workflows |
| [references/refactoring-playbook.md](references/refactoring-playbook.md) | Behavior-preserving migration and checklist |
| [references/code-review.md](references/code-review.md) | Severity, review checklist, comment templates |
| [examples/lookup-tables-and-mappings.md](examples/lookup-tables-and-mappings.md) | Conditional chains, SSOT mappings, when to keep code |
| [examples/workflows-and-decision-tables.md](examples/workflows-and-decision-tables.md) | Declarative workflows and decision tables |
| [examples/configuration-and-generic-processors.md](examples/configuration-and-generic-processors.md) | Config overlays and dataset-independent processors |

## Language packs

- [Go](references/language-packs/go.md) — tables, status definitions, config injection.
- [Rust](references/language-packs/rust.md) — enums, slices, typed config.
- [Java](references/language-packs/java.md) — records, `Map.of`, config validation.
- [C#](references/language-packs/csharp.md) — records, read-only dictionaries, options.

## Evals

- [evals/evals.json](evals/evals.json) contains output-quality cases and assertions.
- [evals/triggers.json](evals/triggers.json) contains 20 should-trigger and
  should-not-trigger prompts for description tuning.

## Quick starts

**Review this PR**

```text
Review the change in <files or PR> for data/logic separation. Find hardcoded data, rules,
workflows, or configuration; duplicated meanings; hidden behavior changes; and unknown-key
or error-contract changes. For each finding use: [severity] location — issue; Why; Target;
Move. Prioritize money, permissions, and duplicated rules. Do not flag protocol constants,
test fixtures, or one-off values with no owner.
```

**Refactor this module**

```text
Refactor <module> without changing observable behavior. Capture the baseline first
(returns, errors, ordering, side effects, persistence). Choose the seam, keep public
interfaces stable or add an adapter, compare old and new on real-shaped inputs, and delete
the old path only after parity.
```

The repository has expanded recipes in `QUICKSTART.md` and a review + refactor bundle.


The skill follows the Agent Skills evaluation format. Use your harness's skill runner, or
the [skill-creator](https://github.com/anthropics/skills/tree/main/skills/skill-creator)
skill, to run the cases and compare with-skill and without-skill outputs. The repository
validator is separate:

```sh
node scripts/validate-skills.mjs
```

The official Agent Skills validator should also pass. From this folder:

```sh
npx --yes skills-ref validate .
```

## Security and trust

This skill is instructions only. It bundles no executable scripts, makes no network
requests, requests no credentials, and declares no pre-approved tools. Code samples are
illustrative, not runnable automation. Review `references/` before installing if your
harness grants broad filesystem or shell access.

## Version

`0.1.0`. See the repository `CHANGELOG.md`.

## License

This skill's content — instructions, references, examples, evals, and agent metadata —
is **CC-BY-SA-4.0**; see [LICENSE](LICENSE) and [NOTICE](NOTICE). Executable repository
code such as the validator and CI workflows is **AGPL-3.0-only**; see the repository
`LICENSE`.
