# Code Review: Data–Logic Separation

Use this checklist when reviewing a pull request for hardcoded data, embedded rules,
configuration, or duplication. Review for **change risk**, not architectural purity.
The presence of a literal is not a finding; the coupling it creates is.

"Rung" refers to the externalization ladder in `SKILL.md` (inline, named constant, typed
module, config, database, external config service).

## First pass

1. **Understand the behavior.** What does the change make the system do differently?
2. **Locate the knowledge.** Is it a list, mapping, rule, workflow, template, setting,
   or an implementation detail?
3. **Test the candidate.** Would it change independently? Does it have an owner? Is it
   reused? Does it need management or audit? Does adding an entry require editing
   control flow?
4. **Check for duplication by meaning.** The same rule can be expressed with different
   strings in two modules.
5. **Check the safety net.** Are behavior, invalid input, ordering, defaults, and
   migration covered?

Ask the author before asserting. A value that looks hardcoded may be a protocol
constant, a deliberate performance choice, or a one-off with no independent change.

## Severity

| Severity | Meaning | Examples |
| --- | --- | --- |
| **Blocker** | Must fix before merge; correctness, security, or data integrity risk | Secret committed; authorization bypass; data corruption; valid input crashes; silent behavior change |
| **High** | Likely drift or incident; fix in this PR or immediately after | Duplicated money rule; hardcoded production endpoint; unvalidated external config; ambiguous rule order |
| **Medium** | Maintainability cost with a plausible future change | Static list likely to grow; config reads scattered; missing schema or docs |
| **Nit** | Local improvement; optional | A named constant would read better; a comment or example could clarify |

Do not inflate style preferences to High. Do not downgrade a second source of truth for
money, permissions, or security to a Nit because the diff is small.

## Review checklist

### Placement and justification

- [ ] The PR's data has a reason to exist outside the logic: independent change,
      reuse, ownership, management, or comprehension.
- [ ] The chosen rung is the lowest sufficient one. No database or config service for
      a static list with no owner.
- [ ] No framework, rules engine, or generic pipeline was introduced for a single case
      with no second consumer.
- [ ] Behavior, algorithms, invariants, transactions, and security enforcement stayed
      in code.
- [ ] The extraction does not split cohesive logic just to match a diagram.

### Data and rules

- [ ] One authoritative definition; copies are generated or clearly derived.
- [ ] A schema or type defines the shape; types are derived from it rather than
      hand-duplicated.
- [ ] Required/optional, defaults, and empty values are explicit.
- [ ] Rule order, match mode (first/all), overlap handling, and default are explicit.
- [ ] Unknown, missing, null, and duplicate inputs have defined behavior.
- [ ] Every rule row has a test; precedence and default are tested.
- [ ] Actions are named handlers or typed values, not arbitrary expressions in data.
- [ ] Rule or workflow versions are recorded when old decisions must be reproducible.

### Configuration and secrets

- [ ] Environment-specific values are outside application logic.
- [ ] Configuration is validated at startup, with an error that names the key and the
      expected shape.
- [ ] Precedence (defaults, files, environment, CLI) is documented and tested.
- [ ] Environment strings are parsed into typed values once, not leaked as strings.
- [ ] No secret value is in source, config, examples, logs, errors, analytics, or a
      client bundle.
- [ ] Secret references point to a secret manager; local development has a safe path.
- [ ] Personal data is not exposed in config, logs, errors, or client bundles; its
      classification, access controls, and retention are explicit.
- [ ] Feature flags have an owner, a default, and a removal plan; stale flags are gone.
- [ ] Dead or duplicated config keys are removed, not left for compatibility without a
      reason.

### Duplication and single source of truth

- [ ] The same knowledge is not duplicated across modules, services, environments,
      docs, seeds, or tests.
- [ ] Code and database are not both hand-maintained for the same rows.
- [ ] Generated artifacts are marked and checked for drift in CI.
- [ ] Tests do not derive expected values from the implementation table (tautology).
- [ ] A cache or copy has an invalidation story.

### Safety and behavior

- [ ] Existing public interfaces and user-visible behavior are preserved, or the change
      is explicitly called out.
- [ ] Characterization or parity tests cover the extracted behavior.
- [ ] Edge cases are covered: unknown keys, nulls, duplicates, ordering, precision,
      locale, errors.
- [ ] The migration path is incremental; the old path is removed after cutover.
- [ ] Rollback is possible for code, config, database, and in-flight workflows.
- [ ] Performance is acceptable: no per-request parsing, N+1 queries, or hot-path
      indirection introduced without measurement.
- [ ] Authorization and tenant isolation behavior is unchanged; policy data is still
      enforced by code with default deny.

### Readability and maintenance

- [ ] The data lives where a maintainer would look for it, near the domain that owns it.
- [ ] The processing logic is generic and has no branches for specific data entries.
- [ ] Names reflect the domain, not the storage format.
- [ ] The loader/accessor is narrow; callers cannot mutate the authority.
- [ ] The indirection earns its cost; a reader can follow the behavior without chasing
      five files.
- [ ] Adding a new entry is documented and does not require understanding the engine.

### Tests and docs

- [ ] Invalid, missing, and duplicate data are tested, not just the happy path.
- [ ] Data validation runs in CI.
- [ ] Docs state the authority, owner, schema, and how to add or change an entry.
- [ ] The PR description states what was verified and what was deliberately deferred.

## Comment templates

### Duplicated business rule

```text
[High] src/checkout/pricing.ts:42 — tier rates are duplicated in checkout and invoicing.
Why: a price change must land in two places; drift charges one amount and displays another.
Target: rung 2 — one typed PRICING table in domain/pricing.ts; both callers read it.
Move: add a parity test for both paths, switch checkout first, then invoicing; keep the
per-seat calculation in code. I can take the follow-up if you want to keep this PR small.
```

### Hardcoded deployment value

```text
[High] src/orders/client.ts:8 — the API base URL and timeout are production values in code.
Why: staging cannot differ without a code change, and the timeout is invisible to ops.
Target: rung 3 — validated config with ORDERS_API_URL and ORDERS_TIMEOUT_MS.
Move: add defaults, validate once at startup, inject the config into the client, and
test a missing/invalid URL. Keep retry mechanics in code.
```

### Ambiguous rule order

```text
[High] src/discounts.ts:17 — the new rule overlaps the VIP rule and the outcome depends
on array order, which is not documented or tested.
Why: a reorder or a new row can silently change charges.
Target: explicit first-match semantics with a row-order test and a default.
Move: document precedence, add tests for the overlapping pair, and make the default
outcome explicit.
```

### Over-extraction pushback

```text
[Nit / question] src/format.ts:12 — this is the only consumer of the date format and it
changes with the function, not independently. A named constant keeps it readable; a
config key would add a deployment surface with no owner. I would keep it local unless
we expect a second format consumer.
```

### Secret

```text
[Blocker] deploy/production.env:3 — a live API key is committed.
Why: it is now in git history and may be in CI logs; rotation alone does not remove it.
Target: secret manager, reference in config, redacted loader.
Move: revoke and rotate the key, purge it from the artifact, add a secret scan to CI,
and document the local development path.
```

## Weak comments to avoid

- **"This is hardcoded."** So is every literal. Name the independent change and the
  cost.
- **"Move it to config."** Config is the wrong home for domain rules and secrets, and it
  may be a higher rung than needed.
- **"Make it data-driven."** This is a slogan, not a target. Say which data, which
  representation, and what stays in code.
- **"We should be consistent."** Consistency with a bad pattern is not a reason.
- **"Extract everything while we're here."** Scope creep increases review risk and often
  creates a framework with no second consumer.

## Prioritization

Use a rough score:

```text
priority = drift likelihood × blast radius ÷ migration cost
```

- **Money, billing, tax, authorization, tenant isolation, legal policy:** high drift
  impact; review carefully even if the diff is small.
- **Business rules with multiple consumers:** high; duplication will drift.
- **Deployment values in source:** high if they differ per environment or affect
  incidents; medium if truly constant.
- **One-off UI copy or labels:** usually low; a named constant or a data file may be
  enough.
- **A three-state exhaustive switch:** often lower than it looks; the compiler already
  protects it.

Group nits into one comment. Keep blockers separate and specific. Do not block a PR on
a follow-up unless it creates a second authority, a security risk, or an irreversible
data problem.

## Review output

Keep the review compact:

```text
Summary: what the change does and the main risk.

Blockers:
- location — issue — required action.

High:
- location — issue — target and migration note.

Medium / Nits:
- location — suggestion — why it can wait.

Questions:
- assumptions that need the author or domain owner.

Verification:
- tests/checks run; behavior that still needs manual verification.
```

## Flag these

- Security policy moved into editable data without enforcement, audit, and default-deny
  tests — **Blocker**.
- A database, config service, or rules engine introduced for a static list with no
  runtime owner — **High** (over-engineering).

## Do not flag

- Local structural literals: array indices, protocol fields, `0`/`1`, `Math.PI`.
- Test fixtures and expected values that are intentionally literal.
- Protocol constants: HTTP codes, header names, wire formats.
- A small exhaustive `switch` the compiler checks and that is not growing.
- A one-off value with no independent owner or change history.
- Configuration that is already validated, typed, and owned.
- Framework conventions that are clearer than a custom abstraction.

## Quick triage

| What you see | Likely response |
| --- | --- |
| Price table in `if`/`else`, duplicated in two paths | **High**: extract to one typed table; parity tests |
| `if (response.status === 404)` | Keep: protocol semantics |
| API URL and timeout in a client module | **High**: validated config per environment |
| `MAX_ATTEMPTS = 3` in one retry helper | **Nit**: named constant; config only if ops tunes it |
| Role or status list in API and admin UI | **High**: single source of truth |
| Three-state `switch` with exhaustive typing | Keep unless the set is growing independently |
| YAML containing JavaScript expressions | **Blocker/High**: replace with fixed schema or code |
| Scattered `process.env` reads | **Medium/High**: one validated loader |
| Copied development/production config with all keys | **Medium**: base plus overrides, validated |
| Static list of five countries used once | **Medium/Nit**: typed module if it will grow; not urgent |
| Feature flag default changed silently | **High**: explicit default, owner, test, rollout |
| Seed data duplicated in migration and constants | **High**: choose authority and generate |
