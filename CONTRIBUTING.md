# Contributing

Thanks for improving the skills. Keep changes focused and evidence-based.

## Adding or changing a skill

1. One skill per top-level directory. The directory name must match the `name` field.
   `adapters/`, `bundles/`, `docs/`, `scripts/`, and `workshops/` are repository support,
   not skills.
2. Follow the [Agent Skills specification](https://agentskills.io/specification):
   lowercase kebab-case name, at most 64 characters; a description of at most 1,024
   characters; optional `license`, `compatibility`, and `metadata`.
3. Keep `SKILL.md` concise and actionable. Move detail to `references/`, before/after
   code to `examples/`, and trigger/output cases to `evals/`.
4. Link every file under `references/` or `examples/` from `SKILL.md`. A root-level
   `README.md` is package metadata.
5. Do not commit secrets, real credentials, or real environment-specific values. Use
   placeholders such as `api.example.com`.

## Validate

```sh
node scripts/validate-skills.mjs
node scripts/validate-evals.mjs
node scripts/validate-links.mjs
for skill in */SKILL.md; do
  npx --yes skills-ref validate "$(dirname "$skill")"
done
```

If a skill needs a rule-based adapter, keep it a pointer in `adapters/`, not a copy of the
skill.

## Evaluate

Add or update:

- `evals/evals.json` for output quality, with realistic prompts and verifiable
  assertions.
- `evals/triggers.json` for description triggering, with should-trigger and
  should-not-trigger prompts.

Run the cases in at least one harness, compare with-skill and without-skill outputs, and
report what changed. Do not add an eval that always passes without the skill.

## Pull request checklist

- [ ] The skill and eval validators pass.
- [ ] The official Agent Skills validator passes.
- [ ] New behavior has a realistic eval or a testable example.
- [ ] No unrelated application code or documentation changed.
- [ ] Links resolve, tables render, and code samples are internally consistent.
- [ ] The description says both what the skill does and when to use it.
- [ ] The chosen representation is the lowest sufficient one; no framework for one case.
- [ ] Adapters remain thin pointers, not duplicated skill content.

## License

Code contributions are accepted under **AGPL-3.0-only**; see [LICENSE](LICENSE).
Content contributions — skill instructions, references, examples, language packs, evals,
agent metadata, workshop materials, bundles, and docs — are accepted under
**CC-BY-SA-4.0**; see [LICENSE-CONTENT](LICENSE-CONTENT).
