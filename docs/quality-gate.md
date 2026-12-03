# Quality Gate

The repository uses the same gate locally and in CI. A skill is publishable only when all
checks pass.

## Run everything

```sh
bash scripts/validate-all.sh
```

This runs:

1. `node scripts/validate-skills.mjs` — frontmatter, name, links, line budget.
2. `node scripts/validate-evals.mjs` — eval fixture shape and trigger coverage.
3. `node scripts/validate-links.mjs` — every local Markdown link in the repo.
4. Shell and Node syntax checks for repository scripts.
5. `npx --yes skills-ref validate <skill>` for every skill directory.

The same command runs in `.github/workflows/validate.yml` on push and pull request.

## What the gate protects

| Gate | Catches |
| --- | --- |
| Skill validator | Missing/oversized frontmatter, name mismatch, broken supporting links, orphaned references/examples |
| Eval validator | Missing assertions, unbalanced trigger sets, malformed eval JSON |
| Link validator | Broken links in the root README, adapters, docs, workshop kit, and skills |
| Official spec validator | Agent Skills specification violations |
| Script syntax | Broken installer/validator scripts before they reach users |
| CI | Regressions that pass locally but not in a clean environment |

## Release process

1. Update `metadata.version` in every changed `SKILL.md`.
2. Add a `CHANGELOG.md` entry with the date and the user-visible change.
3. Run `bash scripts/validate-all.sh`.
4. Run the eval suite for changed skills and record the result under `docs/evidence/`.
5. Update the skill README if install, behavior, or contents changed.
6. Commit the version bump, changelog, and evidence together.

Stable versions follow semantic versioning:

- **Patch** — typo, broken link, example correction.
- **Minor** — new references, language packs, examples, non-breaking guidance.
- **Major** — changed workflow, removed guidance, behavior change in examples that users
  copy.

## Evidence

The quality gate checks structure; it does not prove the skill improves output. Output
evals are separate:

- `*/evals/evals.json` — output cases with assertions.
- `*/evals/triggers.json` — trigger-quality prompts.
- `docs/evidence/` — recorded with-skill vs. without-skill results.

A release without eval evidence is a structure-only release, not a quality claim.

## Known limits

- The validators cannot judge whether advice is correct; they check shape and references.
- The official spec validator does not check examples or behavior.
- Eval results are model- and harness-dependent; record the environment and date.
- Java/C# snippets need their native toolchains to be compiled.
- CI runs the gate, not the full cross-harness eval matrix.
