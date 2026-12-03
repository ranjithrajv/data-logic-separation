---
name: behavior-parity-refactoring
description: Use when restructuring code, extracting modules, renaming, moving logic, changing interfaces, or replacing an implementation while existing behavior must remain identical. Covers characterization and golden tests, differential testing, seams, incremental migration, and rollback. Do not use when behavior is intentionally changing; use a feature-change workflow instead.
license: CC-BY-SA-4.0
compatibility: Portable Agent Skill; no scripts, network access, credentials, or tool permissions required.
metadata:
  version: "0.1.0"
---

# Behavior-Parity Refactoring

**A refactor changes structure, not observable behavior.**

The old and new implementations must produce the same results for the same inputs,
including the awkward cases: errors, ordering, defaults, side effects, and timing. If you
want different behavior, that is a feature change and needs its own tests and approval.

## When to use

- Extracting a function, class, module, or package.
- Renaming or moving code without changing its contract.
- Replacing an implementation behind a stable interface.
- Introducing a seam, adapter, or dependency injection.
- Untangling legacy code before a feature change.
- Migrating from one library or architecture to another with identical behavior.

**Do not use** when the point is to change behavior, fix a bug, alter an API contract, or
redesign a user flow. Those need a behavior-change plan, not a parity refactor.

## Define the behavior to preserve

| Surface | Examples |
| --- | --- |
| Return values | Types, precision, rounding, null vs missing, ordering |
| Errors | Error type, message, status code, retryability |
| Side effects | Writes, calls, events, audit logs, cache updates |
| Ordering | Evaluation order, first-match rules, event sequence |
| Timing | Timeouts, scheduling, concurrency, idempotency |
| Persistence | Schema, row counts, defaults, migrations |
| Contracts | Public functions, HTTP APIs, events, CLI flags |
| Observability | Metrics, logs, traces that operators depend on |

Write down what must not change. "Same behavior" is not a spec until it is observable.

## Workflow

1. **Bound the refactor.** One sentence for the structural change; list non-goals and
   public interfaces. Do not mix in bug fixes, renames, or dependency upgrades.
2. **Establish a baseline.** Run the existing checks. Record commands and results.
3. **Capture missing behavior.** Add characterization tests for the paths you will touch.
   They describe what the code does today, not what it should do.
4. **Choose one seam.** Decide where the old and new implementations can coexist.
5. **Move in small, reversible steps.** Keep the old path until the new path is proven.
6. **Compare old and new.** Use differential tests, golden files, shadow traffic, or a
   manual output diff on production-shaped inputs.
7. **Remove the old path.** Delete dead code, temporary flags, and duplicated tests, then
   run the full relevant gate.

## Test strategy

| Code under change | Best baseline |
| --- | --- |
| Pure function | Table tests, property tests, boundary values |
| I/O or side effects | Fake adapter, contract test, recorded calls |
| HTTP/API | Contract tests, fixtures, status/error assertions |
| Database | Transactional tests, schema snapshots, row-count assertions |
| UI | Snapshot/visual tests, E2E on critical paths |
| Concurrency | Deterministic scheduler, stress test, invariant checks |
| Legacy or untested | Characterization tests, golden master, approval tests |

Do not demand 100% coverage. Cover the behavior you are about to move and the contracts
callers depend on.

## Characterization tests

A characterization test locks in current behavior, including behavior you dislike.

- Capture inputs and outputs from the real implementation.
- Normalize volatile fields: timestamps, IDs, ordering that is genuinely irrelevant.
- Keep one test per behavior, not one giant snapshot of everything.
- Record weird behavior explicitly. Do not "fix" it inside the refactor.
- If the current behavior is a bug, write it down and get a decision; do not silently
  preserve or silently change it.

See [references/characterization-and-golden-tests.md](references/characterization-and-golden-tests.md)
for setup, normalization, and approval workflows.

## Differential testing

Run the old and new implementations on the same inputs and compare:

- every fixture you have, plus generated boundary cases;
- unknown, missing, null, empty, and duplicate inputs;
- error paths and partial failures;
- ordering and side-effect sequences;
- numeric precision, locale, and timezone.

If outputs are nondeterministic, freeze the clock, seed randomness, sort before
comparing, or compare invariants instead of raw bytes.

## Seams and incremental migration

- **Extract function/module** — smallest move; preserve the public wrapper.
- **Port and adapter** — put the old implementation behind an interface, then swap it.
- **Branch by abstraction** — old and new live behind one switch until parity is proven.
- **Strangler** — route a growing share of traffic to the new path.
- **Parallel run / shadow mode** — call both, compare, return the old result.
- **Feature flag** — a temporary switch with an owner, default, and removal date.

Choose the least machinery that lets you compare safely. See
[references/refactoring-seams.md](references/refactoring-seams.md) for trade-offs.

## Guardrails

- **Do not mix behavior changes into a parity refactor.** Split the commits or PRs.
- **Do not rewrite from scratch** when an incremental path can be verified.
- **Do not refactor a critical untested path** without a baseline or a shadow comparison.
- **Do not over-mock.** Tests that mock the thing being changed prove little.
- **Do not preserve a bug silently.** Record it and get an explicit decision.
- **Do not leave dual paths forever.** A permanent flag is a second implementation.
- **Do not assume tests cover behavior.** Check whether they assert the contract you are
  moving, not just that the code runs.

## Review checklist

- [ ] The refactor's scope and non-goals are explicit.
- [ ] The baseline tests and commands are recorded.
- [ ] Characterization or golden tests cover the behavior being moved.
- [ ] Error types, messages, and status codes are preserved.
- [ ] Ordering, defaults, nulls, duplicates, and side effects are covered.
- [ ] Old and new outputs were compared on production-shaped inputs.
- [ ] Public interfaces stay stable, or an adapter is explicit.
- [ ] No feature change or unrelated cleanup is mixed in.
- [ ] Temporary flags/adapters have an owner and removal plan.
- [ ] The old path is deleted after cutover.
- [ ] Rollback is possible and documented.

## Output contract

For a refactor plan, report:

```text
Behavior baseline: what is covered, how, and what is not.
Structural change: the seam and the sequence.
Parity evidence: old vs new comparison, including edge cases.
Interfaces: what stays stable, what changes, and the adapter.
Rollback: how to revert code, data, or traffic.
Follow-ups: behavior changes deliberately deferred.
```

## Definition of done

- [ ] The structural change is isolated from behavior changes.
- [ ] A baseline exists for every behavior being moved.
- [ ] Old and new outputs match on the agreed inputs and edge cases.
- [ ] Public contracts and error behavior are preserved or explicitly changed.
- [ ] Temporary dual paths are removed or have a dated removal plan.
- [ ] The full relevant test, typecheck, lint, and build gate passes.
- [ ] A reviewer can explain why the refactor is safe.

## Reference map

| Read | When |
| --- | --- |
| [references/characterization-and-golden-tests.md](references/characterization-and-golden-tests.md) | You need to capture untested current behavior |
| [references/refactoring-seams.md](references/refactoring-seams.md) | You are choosing how old and new code coexist |
| [examples/legacy-price-calculator.md](examples/legacy-price-calculator.md) | A worked example of baseline, extraction, and parity checks |
