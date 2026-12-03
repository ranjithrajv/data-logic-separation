# Prompts

## Stage 1 — Detect and prioritize

```text
Review <PR or files> for data/logic separation.

Identify:
1. Hardcoded domain data, business rules, mappings, workflows, or configuration.
2. Duplicated meanings across modules, environments, tests, or docs.
3. Behavior changes hidden inside a refactor.
4. Unknown/missing/default/ordering/error-contract changes.

For each finding use:
[severity] path:line — knowledge at issue
Why: drift risk, blast radius, ownership, or coupling
Target: rung + representation
Move: concrete steps; behavior risks and tests

Prioritize money, permissions, and duplicated business rules. Do not flag protocol
constants, test fixtures, or one-off values with no owner.
```

## Stage 2 — Plan the refactor

```text
Plan a behavior-preserving refactor for <module>.

- State the observable behavior to preserve.
- Identify public interfaces and required adapters.
- Choose the seam and the migration sequence.
- Propose characterization, golden, or differential tests.
- Name what stays code and what moves to data/config.
- Define rollback and the old-path removal point.

Do not change behavior in this plan.
```

## Stage 3 — Verify and close

```text
Verify the refactor against the baseline.

- Compare old and new outputs on production-shaped fixtures.
- Check errors, ordering, defaults, nulls, side effects, and performance.
- Confirm public interfaces and error contracts.
- Remove the old path if parity holds.
- Report what was verified, what was not, and what remains deferred.
```

## Stage 4 — Stateful changes

```text
The change touches <schema/data/API/event/queue>. Add the migration-safety layer:
expand/contract phases, compatibility matrix, batched backfill, dual-write authority,
rollback, and post-deploy checks.
```
