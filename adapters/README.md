# Harness Adapters

Adapters are thin pointers to the canonical `SKILL.md` files. They do not duplicate the
skill content, so updates in `SKILL.md` and `references/` flow through automatically.

They are for harnesses that use rules or context files instead of native Agent Skills.

Available adapters: `data-logic-separation`, `behavior-parity-refactoring`,
`config-boundary`, and `migration-safety`.

## Cursor

Copy the rule into the project:

```sh
mkdir -p .cursor/rules
cp adapters/cursor/data-logic-separation.mdc .cursor/rules/
```

If the skill lives somewhere other than `data-logic-separation/` in the workspace,
update the path inside the rule. Cursor's rule is auto-attached only when the description
matches the task.

## GitHub Copilot

Copy the instruction file into the repository:

```sh
mkdir -p .github/instructions
cp adapters/copilot/data-logic-separation.instructions.md .github/instructions/
```

For a single project-wide instruction file, append the same pointer to
`.github/copilot-instructions.md` instead.

## Gemini CLI

Copy `adapters/gemini/GEMINI.md` to the project root, or include the same pointer in the
context file or extension your setup reads. Adjust the relative path to the skill folder.

## Other skills

For another skill, copy an adapter and replace `data-logic-separation` with the skill
folder name. The adapter should contain a pointer and a short scope statement, not a copy
of the skill. Keeping one source of truth is part of the design.

## Other rule-based harnesses

The same pattern works for Windsurf, Cline, and similar tools: put a short pointer in the
tool's project rules or context file.

```text
When a task involves hardcoded data, business rules, mappings, workflows, templates,
schemas, or configuration, read and follow `data-logic-separation/SKILL.md`.
```
