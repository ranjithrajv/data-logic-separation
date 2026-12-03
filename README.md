# Agentic Skills

Reusable skills for coding agents. Each skill is a self-contained folder with a
`SKILL.md` and optional supporting references, examples, and evals.

## Skills

| Skill | Use it for |
| --- | --- |
| [`data-logic-separation/`](data-logic-separation/README.md) | Finding data, rules, workflows, templates, schemas, and configuration embedded in logic; choosing the lowest sufficient representation; refactoring safely; includes Go, Rust, Java, and C# language packs |
| [`behavior-parity-refactoring/`](behavior-parity-refactoring/README.md) | Changing structure while proving observable behavior stays identical |
| [`config-boundary/`](config-boundary/README.md) | Deciding what belongs in code, config, a database, or a secret manager |
| [`migration-safety/`](migration-safety/README.md) | Changing schemas, data, APIs, events, or workflows with compatibility and rollback |

The core examples use TypeScript/JavaScript and Python; the `data-logic-separation` skill
also includes Go, Rust, Java, and C# language packs. The principles are language-neutral;
adapt the types, schemas, and validators to the target stack.

## Install

All skills follow the open [Agent Skills specification](https://agentskills.io/specification).
Use the install matrix in each skill README for Claude Code, Claude.ai/API, OpenCode,
Codex, Cursor, and rule-based harnesses.

Install one skill globally:

```sh
bash scripts/install.sh data-logic-separation all
```

Install a specific harness:

```sh
bash scripts/install.sh behavior-parity-refactoring claude
bash scripts/install.sh config-boundary opencode
bash scripts/install.sh migration-safety codex
```

Install every skill globally:

```sh
for skill in data-logic-separation behavior-parity-refactoring config-boundary migration-safety; do
  bash scripts/install.sh "$skill" all
done
```

Use `COPY=1` to copy instead of symlink. For project-local installs, use
`claude-project`, `opencode-project`, or `codex-project` as the target. `all` installs to
each native global path; OpenCode also reads the Claude and Agents paths, so use a single
target if you want exactly one registration.

For Cursor, Copilot, Gemini CLI, and other rule-based harnesses, see
[`adapters/README.md`](adapters/README.md). The adapters are thin pointers to `SKILL.md`,
not copies.

The folder name must match the `name` in `SKILL.md` frontmatter.

For copy-paste review/refactor recipes, see [QUICKSTART.md](QUICKSTART.md). For a terminal
walkthrough, see [docs/install-demo.md](docs/install-demo.md).

## Repository conventions

- One skill per top-level directory. The directory name is the skill name. `adapters/`,
  `bundles/`, `docs/`, `scripts/`, and `workshops/` are repository support, not skills.
- `SKILL.md` is required and starts with YAML frontmatter:

  ```yaml
  ---
  name: skill-name
  description: Use when ...
  license: CC-BY-SA-4.0
  metadata:
    version: "1.0.0"
  ---
  ```

- `name` must be lowercase kebab-case, at most 64 characters, and match the directory.
  `description` must be non-empty and at most 1,024 characters.
- Optional `license`, `compatibility`, and `metadata` fields follow the Agent Skills
  specification. Keep `SKILL.md` concise and actionable (target under 500 lines).
- Put depth in `references/`, before/after code in `examples/`, and optional trigger or
  output evals in `evals/`.
- Link to supporting files with relative paths and say when to read them. Every file under
  `references/` or `examples/` must be linked from `SKILL.md`. A root-level `README.md`
  is package metadata and does not need to be linked.
- Do not include secrets, real credentials, or real environment-specific values in
  examples. Use obvious placeholders such as `api.example.com`.
- Every skill must pass the validator.

## Validate

```sh
node scripts/validate-skills.mjs
node scripts/validate-evals.mjs
node scripts/validate-links.mjs
```

The skill validator checks frontmatter, name/directory agreement, local links,
supporting-file links, compatibility length, code-fence balance, and the `SKILL.md`
length budget. The eval validator checks every `evals/evals.json` and
`evals/triggers.json` for shape and coverage. Both have no dependencies. GitHub Actions
runs them and the official spec validator.

For the official Agent Skills specification check:

```sh
for skill in */SKILL.md; do
  npx --yes skills-ref validate "$(dirname "$skill")"
done
```

## Evals

Each skill includes:

- `evals/evals.json` — output-quality cases and assertions in the Agent Skills evaluation
  format.
- `evals/triggers.json` — should-trigger and should-not-trigger prompts for description
  tuning.

Use your harness's skill runner or the `skill-creator` skill to execute them. Compare
with-skill and without-skill outputs; do not just check that the skill ran.

## Workshops

A facilitator-ready workshop kit lives at
[`workshops/data-logic-separation/`](workshops/data-logic-separation/README.md). It includes
a facilitator guide, slide outline, handout, three exercises, and an assessment.

## Bundles

A review + refactor bundle chains detection, representation decisions, behavior parity, and
review:

- [`bundles/review-refactor/`](bundles/review-refactor/README.md) — workflow, prompts,
  checklist, and worked example.

## Evidence and quality

- [Output eval results](docs/evidence/output-evals-2026-12-03.md)
- [Install demo](docs/install-demo.md)
- [Real before/after case study](docs/case-study.md)
- [Quality gate](docs/quality-gate.md)

## Adding a skill

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full checklist.

1. Create `<skill-name>/SKILL.md`.
2. Add `references/` for principles, decision guides, and checklists; `examples/`
   for before/after code; `evals/` for trigger and quality cases.
3. Link each supporting file from `SKILL.md` with a trigger for when to read it.
4. Add a harness adapter pointer in `adapters/` if the skill needs one.
5. Run both validators.
6. Test the description against real prompts: would an agent know when to load it?

## License

Dual-licensed by scope:

- **Executable code** — `scripts/` and CI workflows: **AGPL-3.0-only**. See
  [LICENSE](LICENSE).
- **Skill content** — `SKILL.md`, references, examples, language packs, evals, agent
  metadata, the workshop kit, bundles, and documentation: **CC-BY-SA-4.0**. See
  [LICENSE-CONTENT](LICENSE-CONTENT).

See [NOTICE](NOTICE) for attribution.
