# Install Demo

A copy-paste demo of installing and validating a skill. Paths use `~` for brevity; the
installer prints absolute paths.

## 1. Install globally

```console
$ bash scripts/install.sh data-logic-separation all
Claude Code: linked ~/.claude/skills/data-logic-separation
OpenCode: linked ~/.config/opencode/skills/data-logic-separation
Codex: linked ~/.agents/skills/data-logic-separation
```

Verify one path:

```console
$ ls -l ~/.claude/skills/data-logic-separation
... data-logic-separation -> /path/to/data-logic-separation/data-logic-separation
```

Install a project-local copy:

```console
$ bash scripts/install.sh behavior-parity-refactoring claude-project
Claude Code project: linked ./.claude/skills/behavior-parity-refactoring
```

Use `COPY=1` instead of symlinks when needed:

```console
$ COPY=1 bash scripts/install.sh config-boundary codex
Codex: copied to ~/.agents/skills/config-boundary
```

## 2. Install rule-based adapters

```console
$ mkdir -p .cursor/rules
$ cp adapters/cursor/data-logic-separation.mdc .cursor/rules/

$ mkdir -p .github/instructions
$ cp adapters/copilot/data-logic-separation.instructions.md .github/instructions/

$ cp adapters/gemini/GEMINI.md ./GEMINI.md
```

The adapters point to the skill; adjust the path if the skill lives elsewhere.

## 3. Validate the install

```console
$ npx --yes skills-ref validate ./data-logic-separation
Valid skill: ./data-logic-separation

$ node scripts/validate-skills.mjs
✓ data-logic-separation: SKILL.md 213 lines, 8 references, 3 examples
...
```

## 4. Try a prompt

After installing, ask the agent:

```text
Review this PR for hardcoded data, duplicated business rules, and environment
configuration. Prioritize by drift risk and blast radius. Do not flag protocol constants.
```

Or:

```text
Refactor this module to separate its pricing table from the calculation. Capture current
behavior first, keep the public interface stable, and prove parity before deleting the old
path.
```

## 5. Uninstall

Remove the symlink or copied folder from the target directory. For rule-based adapters,
remove the copied rule/instruction/GEMINI file.

```console
$ rm ~/.claude/skills/data-logic-separation
```

The skill has no scripts, services, or runtime state to clean up.
