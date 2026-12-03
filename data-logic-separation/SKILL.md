---
name: data-logic-separation
description: Use when code hardcodes data, business rules, mappings, workflows, templates, schemas, pricing, permissions, thresholds, endpoints, or environment settings—including when the user asks "should this be config?", "where should this list live?", or "why is this hardcoded?"—when reviewing a change for hardcoded or duplicated domain data, rules, or configuration; or when deciding whether something belongs in code, a typed module, config, or a database. Also use for data-driven design, configuration externalization, magic values, lookup tables, decision tables, single source of truth questions, and over-engineering checks—even when the user does not use those terms. Identifies data embedded in logic, chooses the lowest sufficient representation, and guides behavior-preserving refactors without over-abstracting. Do not use for pure algorithm design or for moving executable behavior into data files.
license: CC-BY-SA-4.0
compatibility: Portable Agent Skill; no scripts, network access, credentials, or tool permissions required.
metadata:
  version: "1.3.2"
---

# Data–Logic Separation Skill

**Code defines how things work. Data defines what things are.**

Move information out of control flow when it has an independent reason to change, be
reused, be owned, or be understood separately. Keep behavior, invariants, and
algorithms in code. The goal is a clean boundary, not maximal configuration.

Some data is structural: a workflow's states, a schema's fields, a template's
placeholders. The engine still defines how that structure is interpreted.

## Decide before extracting

Ask these questions. A "no" to all is a strong reason to leave the value where it is.

1. **Independent change** — Would this change for domain, business, operational, or
   environmental reasons without a change in behavior?
2. **Ownership** — Is someone other than the code author responsible for its content
   (ops, support, business, a tenant, an end user)?
3. **Reuse** — Is the same knowledge needed by more than one module, process,
   environment, or output?
4. **Management** — Does it need validation, approval, versioning, audit,
   localization, or runtime updates?
5. **Comprehension** — Would a reader understand the system better if the data were
   listed separately from the processing?
6. **Change shape** — Does adding a new entry require editing stable control flow
   when the set is meant to be open? That is an Open/Closed smell.

If the only reason is "it is a literal" or "constants are cleaner", stop. Name it in
code instead. Rule of thumb: if you cannot name the data, who owns it, and the change
that would require editing it, keep it in code.

### The externalization ladder

Choose the **lowest** rung that satisfies the reason to change. Higher rungs add
deployment, validation, ownership, and failure costs.

| Rung | Representation | Use when | Do not use when |
| --- | --- | --- | --- |
| 0 | Inline literal | Structural or algorithmic value local to one expression: array index, protocol field, `0`/`1`, `Math.PI` | Anyone would search for its meaning or change it independently |
| 1 | Named constant | Meaning is shared in code and stable across environments: limits, error codes, algorithm parameters | The value is deployment- or business-owned |
| 2 | Typed data module | Static reference data, mappings, taxonomies, rule tables; type-checked and reviewed with the code | Business users must edit it without a release |
| 3 | Config file or environment variable | Deployment-specific values, endpoints, flags, timeouts, resource paths, secret *references* | The value is really a domain rule or needs runtime audit |
| 4 | Database or admin-managed store | Runtime-owned, per-tenant, audited, queryable, or large data; non-developers maintain it | A static module would do; the extra infrastructure has no owner |
| 5 | External config service | Central policy at scale, dynamic configuration, frequent runtime changes | The team cannot operate it or the problem is one service with one value |

Secrets are orthogonal to the ladder: keep the value in a secret manager and the
reference in config, never the value in the repository.

Rules usually start at rung 2. Move them to rung 3 when the policy is deployment-scoped,
or to rung 4 only when policy ownership, audit, or runtime change is a real requirement.
Do not invent a general expression language along the way.

## What is data, what is logic

| Usually data | Usually logic |
| --- | --- |
| Catalogs, taxonomies, status and role definitions | Algorithms, calculations, parsing, orchestration |
| Lookup tables and mappings | Control flow, error handling, retry mechanics |
| Prices, rates, thresholds, quotas, entitlements | Invariants, safety checks, default-deny security enforcement |
| Validation *rules* and decision tables | The validation *engine* and its ordering semantics |
| Workflow topology (states, transitions, steps) | Transition side effects, a single handler that applies the transition and its effect inside the transaction boundary, guards that need code |
| Templates, copy, localization strings | Rendering mechanics and escaping |
| Environment settings, endpoints, feature flags | Config loading, precedence, and validation |
| Source definitions for a pipeline | Reader and normalizer implementations |

Secrets are neither data nor logic in this sense: keep the value in a secret manager and
the reference in config.

The split is not always clean. When a rule contains behavior, keep the evaluator in
code and model the rule's *content* as data. Prefer a fixed schema with named columns
over arbitrary expressions.

## Workflows

### Reviewing code

1. Read the change and state the knowledge it encodes: a list, a rule, a policy, a
   workflow, a setting, or an implementation detail.
2. Test each candidate with the six questions. Separate "must fix" from "nice to
   have".
3. Look for duplicated **meaning**, not just duplicated strings, and for conflicting
   authorities.
4. Report findings by drift risk × blast radius. For each: location, why it matters,
   target rung and representation, and a behavior-safe migration note.
5. Do not request an extraction you cannot justify. "It is hardcoded" is not a
   finding.

Use [references/code-review.md](references/code-review.md) for severity, checklists,
and comment templates. For a whole-codebase audit rather than a PR, start with the red
flags below and the candidate inventory in the refactoring playbook.

### Refactoring

1. **Pin behavior first.** Add tests or golden outputs for ordering, defaults,
   unknown inputs, nulls, duplicates, side effects, and error messages.
2. **Model the data.** Define keys, schema, invariants, default behavior, authority, and
   provenance.
3. **Choose the lowest sufficient rung.** Keep the processing logic generic and
   dataset-independent.
4. **Migrate incrementally.** Keep public interfaces stable; move one consumer or
   one rule at a time; use a flag or dual path only when the risk justifies it.
5. **Remove the old path.** Delete duplicated data and dead branches, update tests
   and docs, then verify parity.

Use [references/refactoring-playbook.md](references/refactoring-playbook.md) before
editing.

### New code

- Start at the lowest rung. A typed constant or module is often enough; promote only
  when a second consumer, owner, or runtime requirement appears.
- Keep the engine independent of the dataset. Load or inject data at the edge; don't
  let one dataset's names leak into generic logic.
- Validate external data at the boundary and fail fast with an actionable message.
- Make adding a new entry a data edit, not a control-flow edit, when the domain is
  genuinely open.
- Keep secrets out of data files, logs, and client bundles. Use a secret manager or
  injected environment values.

## Guardrails

- **Do not extract every literal.** Structural constants, protocol values, and
  one-off local values belong in code.
- **Apply YAGNI; do not build a framework for one case.** A config system, rules
  engine, or generic pipeline needs a real second case or an owned change surface.
- **Do not move behavior into data.** Data containing arbitrary expressions,
  scripts, or callbacks is code without type checking, tests, or review.
- **Do not sacrifice type safety, readability, or testability.** Schema-validate
  external data and derive types from the schema; avoid untyped maps and stringly-typed
  access. If the extracted form is harder to follow than the code, the boundary is in
  the wrong place.
- **Do not hide security decisions in editable data.** Data may describe policy; code
  enforces it, defaults to deny, and tests it.
- **Do not create a second source of truth.** Pick an authority and generate, export,
  or derive the copies.
- **Do not split cohesive logic** just to make a diagram look layered. Separation of
  concerns is about change axes, not file count.
- **Do not externalize secrets** into JSON, YAML, committed `.env` files, or
  client-visible config.

## Red flags to scan

- Long `if`/`else` or `switch` chains mapping domain keys to values or behavior.
- Arrays of domain objects, price tables, role matrices, or status maps inside
  functions.
- The same list or mapping in multiple modules, environments, or tests.
- Scattered `process.env`, `os.environ`, or config reads; hardcoded URLs, timeouts,
  and retry counts.
- Workflow order encoded in nested conditionals; effects kept in a separate map keyed by
  `state:event` instead of attached to the transition.
- Permissions encoded as ad hoc `if` checks.
- Validation rules copy-pasted across client, server, and database with no shared
  schema.
- Schema definitions duplicated between the database, API, and hand-written types.
- Bare prices, rates, limits, or quotas with no named source.
- Feature behavior changed by editing conditions rather than data.
- Copy or templates concatenated inside rendering logic.
- Seed data duplicated in code and in the database.

## Reference map

| Read | When |
| --- | --- |
| [references/principles.md](references/principles.md) | You need the underlying model, boundary cases, or anti-patterns |
| [references/representation-guide.md](references/representation-guide.md) | You are choosing a format, storage location, schema, or config precedence |
| [references/refactoring-playbook.md](references/refactoring-playbook.md) | You are auditing candidates or about to change code; includes the refactoring checklist |
| [references/code-review.md](references/code-review.md) | You are reviewing a PR; includes severity and the review checklist |
| [examples/lookup-tables-and-mappings.md](examples/lookup-tables-and-mappings.md) | Replacing conditional chains or consolidating repeated mappings |
| [examples/workflows-and-decision-tables.md](examples/workflows-and-decision-tables.md) | Modeling workflows or business rules declaratively |
| [examples/configuration-and-generic-processors.md](examples/configuration-and-generic-processors.md) | Externalizing config or making a processor dataset-independent |
| [references/language-packs/go.md](references/language-packs/go.md) | Go idioms for tables, status definitions, and config |
| [references/language-packs/rust.md](references/language-packs/rust.md) | Rust idioms with enums, slices, and typed config |
| [references/language-packs/java.md](references/language-packs/java.md) | Java records, enums, immutable maps, and config |
| [references/language-packs/csharp.md](references/language-packs/csharp.md) | C# records, read-only dictionaries, and options validation |

## Output contract

For a review finding, use this shape:

```text
[severity] path:line — the knowledge at issue
Why: drift risk, blast radius, ownership, or coupling
Target: rung + representation
Move: concrete steps; behavior risks and test coverage
```

For a completed refactor, report: behavior baseline, data moved and its new authority,
logic left unchanged, verification performed, and follow-ups deliberately deferred.

## Definition of done

- [ ] The extracted data has one authority, a schema or type, and a documented default
      (or is explicitly required).
- [ ] Adding a new entry no longer requires editing stable control flow (where the
      domain is open).
- [ ] The processing logic has no branches for specific extracted entries.
- [ ] Behavior parity is verified, including ordering, defaults, and unknown inputs.
- [ ] Invalid data fails clearly at load or build time.
- [ ] No secret or environment-specific value is committed.
- [ ] The chosen rung is justified; no unnecessary framework or indirection was
      added.
- [ ] Old copies are removed and docs/tests are updated.
