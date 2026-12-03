# Assessment

Use this as an exit ticket, quiz, or hiring-style exercise. Answers are below.

## Questions

1. What is the difference between data and logic?
2. Name four reasons to externalize data.
3. What does “lowest sufficient rung” mean?
4. Give one example of a value that should stay in code.
5. Why is a typed module often better than JSON for static reference data?
6. What behavior must a refactor preserve?
7. When should a rules engine or DSL be considered?
8. What is the first thing you check when reviewing a PR that claims to be “just a config
   cleanup”?

## Answer key

1. **Data** is inert information — names, values, mappings, definitions, topology, copy.
   **Logic** transforms, decides, orchestrates, and causes side effects. A rule can be data
   when its content fits a fixed schema and a stable evaluator; otherwise it is logic.
2. Independent change, ownership/management, reuse, comprehension. Also audit, validation,
   localization, or runtime updates.
3. Choose the least expensive representation that satisfies the actual reason to change;
   do not add a database or config service when a typed module is enough.
4. Structural constants, protocol values, a one-off local value with no independent owner,
   algorithms, invariants, security enforcement, transaction mechanics.
5. It is type-checked, reviewable with the code, colocated with its domain, and does not
   add runtime parsing/failure modes. JSON needs a schema and loader.
6. Observable behavior: return values, errors, side effects, ordering, timing, persistence,
   contracts, and operator-visible logs/metrics.
7. Only when non-developers author many rules, the rule set is large, and there is real
   investment in parsing, validation, versioning, testing, and security. A fixed-column
   decision table is usually enough.
8. Check for hidden behavior changes and secrets first, then look for duplicated meaning,
   environment values in source, and whether the PR scope can be split.

## Practical rubric

Use a 0–2 scale for each:

| Criterion | 0 | 1 | 2 |
| --- | --- | --- | --- |
| Boundary | Confuses data and logic | Identifies some data but misses behavior | Separates data, logic, config, and policy correctly |
| Judgment | Extracts everything or nothing | Mentions trade-offs but not the lowest rung | Chooses the lowest sufficient rung and can defend it |
| Safety | Refactors without a baseline | Adds some tests but misses edge cases | Captures behavior, parity, rollback, and interfaces |
| Review | “Hardcoded” without impact | Identifies issues but weak prioritization | Prioritizes by drift risk/blast radius with actionable comments |

**Pass:** 6/8, with at least a 1 in Safety and Review.

## One-minute exit ticket

Ask participants to write:

- one thing they will extract;
- one thing they will keep in code;
- one question they will ask in the next review.
