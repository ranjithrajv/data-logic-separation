# Combined Checklist

## Detection

- [ ] Domain data, rules, mappings, workflows, and configuration identified.
- [ ] Duplicates found by meaning, not text.
- [ ] Unknown/missing/default/ordering behavior named.
- [ ] Hidden behavior changes separated from structure.
- [ ] Protocol constants and one-off values left alone.

## Decision

- [ ] Owner and change cadence named.
- [ ] Lowest sufficient rung chosen.
- [ ] Schema/type and validation defined.
- [ ] Secrets kept out of config and logs.
- [ ] No framework for one case.

## Baseline

- [ ] Observable behavior listed.
- [ ] Existing tests run and recorded.
- [ ] Characterization/golden tests added for gaps.
- [ ] Edge cases covered: null, empty, unknown, duplicate, ordering, errors.
- [ ] Public interfaces and adapters identified.

## Refactor

- [ ] One structural change at a time.
- [ ] Old and new paths can coexist.
- [ ] Old and new outputs compared on real-shaped inputs.
- [ ] No behavior change mixed in.
- [ ] Feature flags/adapters have owners and removal dates.

## Stateful changes

- [ ] Expand/contract phases separated.
- [ ] Old/new compatibility matrix complete.
- [ ] Backfill batched, idempotent, resumable.
- [ ] Dual-write source of truth and reconciliation defined.
- [ ] Rollback tested or documented.

## Close

- [ ] Old path and duplicated data deleted.
- [ ] Tests cover every rule row, default, and invalid input.
- [ ] Errors, status codes, and side effects preserved.
- [ ] Performance and security checked.
- [ ] Docs and ownership updated.
- [ ] Follow-ups listed, not silently deferred.
