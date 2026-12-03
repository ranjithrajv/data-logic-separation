# Refactoring Playbook: Behavior-Preserving Extraction

Use this playbook before changing code. The goal is to move data without changing what
the system does. A refactor that also changes behavior is a feature change wearing a
refactor's clothes.

## Phase 0 — Scope the change

Write one sentence:

> Move **what** from **where** to **which representation**, so that **which future
> change** becomes safer or cheaper.

Examples:

- "Move the plan prices from `checkout.ts` into one typed pricing table so checkout and
  invoicing stop drifting."
- "Move the order workflow topology out of nested conditionals into a declarative
  definition so operations can review transitions."
- "Move the orders API URL and timeout out of source into validated configuration so
  staging and production can differ."

Also write the non-goals: interfaces that must not change, behavior that must not
change, modules that are out of scope, and cleanup you are deliberately deferring.

Identify the risk surface:

- money, billing, tax, or pricing;
- authorization, tenant isolation, or personal data;
- database migrations or destructive changes;
- a hot path with performance constraints;
- public API or event contracts;
- user-visible copy or localization;
- in-flight workflows or long-running jobs.

## Phase 1 — Pin behavior

Run the existing checks before touching anything and record the commands and results.
If coverage is thin, add characterization tests. They describe current behavior, not
ideal behavior.

Useful forms:

- **Unit tests** around the function or module being changed.
- **Golden/approval tests** that compare a full output document or fixture.
- **Differential tests** that run old and new implementations on the same inputs.
- **A small harness** that exercises the public behavior and writes a baseline file.
- **Database snapshots** for seed or migration changes.

Cover the edges that extraction tends to break:

- unknown keys and missing fields;
- `null` vs `undefined` vs empty string vs empty list;
- duplicate entries and which one wins;
- ordering and first-match vs all-match;
- default and fallthrough behavior;
- numeric precision and rounding;
- case sensitivity and trimming;
- locale, timezone, and currency;
- error type, message, and status code;
- side effects, call order, and retry behavior;
- mutation or aliasing of shared data;
- feature-flag defaults.

If the behavior is genuinely unspecified, stop and make it explicit with the domain
owner. Do not encode an accident as a contract without saying so.

## Phase 2 — Inventory and classify

Build a short table before choosing a representation:

| Knowledge | Current location | Consumers | Change frequency | Owner | Blast radius | Target rung |
| --- | --- | --- | --- | --- | --- | --- |
| Plan prices | `checkout.ts`, `invoice.ts` | 2 services | Quarterly | Finance | Charged wrong amount | 2 |
| Orders API URL | `client.ts` | 1 service | Per environment | Ops | Calls wrong region | 3 |
| Role matrix | `auth.ts` | API + admin | Rarely | Security | Access bypass | 2 or 4 |

### Finding candidates

- Start with the domain vocabulary: statuses, roles, plans, tiers, categories, limits,
  policies, workflow states, and source names. Search for those words in code, config,
  tests, seeds, and docs.
- Look for literal arrays and objects of domain terms, long `if`/`switch` chains,
  repeated string keys, bare rates and thresholds, and scattered environment reads.
- Compare modules that render, bill, notify, or authorize the same concept. Duplicated
  meaning often hides behind different names.
- Check git history for files that change together for business reasons while the
  surrounding logic stays stable.
- Inspect migrations, seeds, fixtures, and docs for a second copy of the same table.
- Ask the people who own the policy what changes, how often, and who approves it. Their
  answer is better evidence than a code smell.
- Prefer candidates with money, security, legal, or multi-consumer impact.

Classify each candidate:

- **Data** — static reference data, catalog, mapping, taxonomy.
- **Rule** — conditions and outcomes; separate content from evaluation.
- **Config** — deployment context, endpoint, timeout, flag.
- **Secret** — value belongs in a secret manager.
- **Logic** — algorithm, invariant, side effect, protocol semantics; leave it alone.

Then test each candidate with the six questions in `SKILL.md`. Record the reason:
independent change, reuse, ownership, comprehension, or a real management requirement.
"Cleaner" is not a reason.

Prioritize:

```text
impact  = drift likelihood × blast radius
cost    = schema + migration + indirection + ongoing ownership
priority = impact / cost
```

Do the high-impact, low-cost slice first. A duplicated money rule used by two services
outranks a one-off UI label.

## Phase 3 — Design the target

Define the contract before writing the loader:

- **Authority:** which copy is canonical, and which copies are generated?
- **Schema:** fields, types, required/optional, defaults, allowed values.
- **Invariants:** uniqueness, references, ranges, non-overlap, reachability.
- **Evaluation semantics:** order, match mode, conflict handling, default.
- **Error behavior:** what happens on invalid, missing, or unknown data, and where it
  surfaces.
- **Access pattern:** loaded once at startup, injected, or fetched per request? If per
  request, what are the cache and failure semantics?
- **Compatibility:** can callers keep their current interface? Is an adapter needed?
- **Ownership:** who edits the data, who reviews it, and how is it deployed?

Choose the **lowest sufficient rung** from `SKILL.md`. Write down why the rung above is
not needed. If the answer is "we might need it later", that is YAGNI, not a design.

## Phase 4 — Migrate incrementally

A safe sequence:

1. **Add the data and schema, with tests, without changing consumers.** The new table
   can coexist with the old code temporarily.
2. **Add the accessor or loader.** Validate once; expose a typed, immutable view.
3. **Add the generic evaluator or processor alongside the old implementation.** Write
   differential tests that compare old and new outputs on real-shaped fixtures.
4. **Switch one consumer at a time.** Keep the public interface stable. If a consumer
   needs a different shape, adapt at the boundary rather than leaking the new shape
   everywhere.
5. **Compare behavior after each switch.** Tests, logs, shadow traffic, or a manual
   output diff. Stop and fix before moving on.
6. **Remove the old path.** Delete the old constants, branches, and duplicated data.
   Do not leave two authorities "for safety".

Use a feature flag or dual path only when the risk justifies the operational cost.
Define the flag's owner, default, rollout, and removal date. A permanent dual path is
a second source of truth.

Keep commits reviewable: data + schema, evaluator, each consumer migration, cleanup,
and docs can be separate commits or separate pull requests. Do not mix unrelated
renames, formatting, or dependency upgrades into the refactor.

## Phase 5 — Clean up and document

- Delete the old implementation, not just its call sites.
- Remove duplicated tables, seeds, docs, and fixtures.
- Update tests to assert the data's invariants and the evaluator's semantics.
- Document the authority, schema, owner, and how to add or change an entry.
- Add validation to CI: schema, uniqueness, references, generated artifact drift.
- Remove temporary flags, adapters, and migration code.
- Update the module's README or runbook if the data is operationally owned.

## Phase 6 — Verify

Run the full relevant gate, not just the new unit test:

```text
tests
typecheck
lint
build
migration dry run (if any)
runtime smoke test
```

Then check:

- **Behavior parity:** old vs new outputs on the baseline fixtures.
- **Data validation:** invalid and missing data produce the intended error at the
  intended time.
- **Performance:** no accidental N+1, repeated file reads, or per-request parsing in a
  hot path.
- **Security:** no secret in the diff, logs, error messages, or client bundle; authz
  behavior unchanged. If configuration carries personal data, verify its classification,
  access controls, retention, and redaction.
- **Operations:** the deployment path, rollback, and ownership are real.
- **Diff hygiene:** no unrelated changes; old copies are gone.

Report what you verified and what you could not. "Tests pass" is not a behavior-parity
claim if the tests do not cover the extracted behavior.

## Techniques

### Extract a named constant

Use when the value has a name and stable meaning but no independent owner. Move it to
the smallest scope that shares it. Do not create a global constants file for one
function's value.

### Extract a typed data module

Use for static reference data, mappings, and rule tables. Co-locate the type, the data,
and an accessor. Freeze or treat it as immutable. Add a type guard or schema for
untrusted input.

### Replace a conditional chain with a lookup table

Preserve the old unknown-key behavior exactly: throw, return a default, or return
`undefined`. Document and test whichever you choose; `undefined` is a behavior, not an
absence of behavior. If the old chain had side effects or ordered predicates, a plain map
is not enough; use an ordered rule list or keep the logic in code.

### Replace a type switch with a registry

Map keys to typed handlers. Keep the handlers as code. Decide whether a missing handler
is a startup error, a runtime error, or a no-op, and test it. Do not use a registry to
avoid a small exhaustive `switch` that the compiler already checks.

### Parameterize a function

Pass the dataset, config, or handler into the function instead of closing over a
hardcoded one. Keep a default parameter only for backward compatibility, and remove it
when callers migrate.

### Extract configuration

Move deployment values to a validated loader. Define precedence, defaults, required
keys, and secret references. Read the config once at the composition root and inject it;
do not scatter environment reads.

### Introduce a decision table

Fix the condition columns and actions. Define order, match mode, default, and conflict
handling. Test every row and the precedence between rows. If conditions become
open-ended, stop and use typed predicates in code instead of inventing a DSL.

### Introduce a workflow definition

Move states and transitions to a declarative structure. Keep effects and complex guards
in code, referenced by name. Validate the graph and test terminal and invalid
transitions. Version the definition if instances can outlive a deployment.

### Consolidate a single source of truth

Choose the authority, generate the copies, and add a drift check. If generation is not
practical, delete the copy or make it explicitly derived and tested. Do not "sync" two
authorities by convention.

## Behavior-parity traps

These are the changes most likely to slip through a refactor:

- **Unknown key behavior changed.** The old code threw; the new table returns
  `undefined`.
- **Order changed.** A map lost the first-match semantics of an ordered rule list.
- **Implicit default changed.** A missing value used to mean "no discount" and now
  means "invalid".
- **Duplicate handling changed.** The old code used the last entry; the new map uses the
  first.
- **Numeric type changed.** Floats replaced `Decimal`, or a percentage changed from
  `0.2` to `20`.
- **Rounding changed.** The formula moved with the data and lost its rounding step.
- **Locale or timezone changed.** Dates and currency now format in the server default.
- **Case or whitespace changed.** A key match became case-sensitive, or a value is no
  longer trimmed.
- **Error contract changed.** The status code or message users depend on changed.
- **Side-effect order changed.** Effects now run before validation, or in a different
  order.
- **Mutation leaked.** Callers can now mutate the shared table.
- **Async timing changed.** A per-request fetch replaced a startup load, or vice versa.
- **Feature-flag default changed.** The old path was the default; the new path is.
- **Reference integrity broke.** A deleted entry is still referenced by another table.

## Commit sequence

A reviewable sequence for a medium-sized refactor:

1. Add characterization tests and baseline fixtures. No production behavior change.
2. Add the data module or config file, schema, and validation tests.
3. Add the loader/accessor and generic evaluator, with differential tests.
4. Migrate one consumer; keep the old path available.
5. Migrate remaining consumers; compare outputs.
6. Delete the old path and duplicated data.
7. Add CI validation, docs, and ownership notes.
8. Remove temporary flags and migration code.

## Refactoring checklist

### Before

- [ ] The goal is one sentence, and the non-goals are written.
- [ ] Existing tests and checks pass; commands are recorded.
- [ ] Characterization tests cover ordering, defaults, unknowns, nulls, duplicates,
      and errors.
- [ ] Each candidate is classified as data, rule, config, secret, or logic.
- [ ] Each extraction has a named reason: independent change, reuse, ownership,
      management, or comprehension.
- [ ] Duplicates are identified by meaning, not just by string equality.
- [ ] The authority and the generated copies are decided.
- [ ] The target rung is the lowest sufficient one, with a reason.
- [ ] The blast radius and rollback path are understood.

### During

- [ ] The schema and types are defined before consumers change.
- [ ] Invalid data fails at the boundary with an actionable message.
- [ ] The evaluator's order, match mode, default, and conflict behavior are explicit.
- [ ] The processing logic contains no branches for specific data entries.
- [ ] Public interfaces remain stable, or the adapter is explicit.
- [ ] One consumer is migrated and compared before the next.
- [ ] No behavior change is mixed into the refactor.
- [ ] No secret, environment-specific value, or generated artifact is committed by
      accident.

### After

- [ ] Old constants, branches, copies, and flags are deleted.
- [ ] Behavior parity is verified against the baseline, including edge cases.
- [ ] Tests cover every rule row, the default, and invalid data.
- [ ] CI validates the data and checks generated artifacts for drift.
- [ ] Docs state the authority, owner, schema, and how to add an entry.
- [ ] Performance and security checks are unchanged or improved.
- [ ] The diff is reviewable and contains no unrelated cleanup.
- [ ] Follow-ups are listed, not silently deferred.

## Rollback

Before deploying, know how to undo:

- **Code:** revert the commit or disable the feature flag. A flag must have an owner
  and a removal plan.
- **Config:** keep the previous values available; validation should catch a bad
  rollout before it reaches all instances.
- **Database:** use additive migrations and a tested down path where possible. Back up
  before destructive changes; never rely on "we can restore from a backup" without
  testing it.
- **Workflow:** keep old definitions readable for in-flight instances.
- **Generated artifacts:** regenerate from the previous authority, not by hand-editing
  output.

A refactor that cannot be rolled back is a release with extra steps. Treat it
accordingly.
