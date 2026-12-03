# Principles: Finding the Seam Between Data and Logic

This reference explains the model behind the skill. Read it when a case is ambiguous,
when you need to defend an extraction decision, or when a refactor is drifting toward
over-abstraction.

## The distinction

- **Data** is inert information: names, values, mappings, definitions, topology,
  copy, and policy content. It does not decide anything by itself.
- **Logic** is active: transformations, calculations, control flow, validation
  semantics, orchestration, and side effects.
- **Configuration** is data supplied by the deployment context. It has a lifecycle
  (defaults, environments, secret references, rollout) rather than a domain lifecycle.
- **A rule** is data when its content can be expressed in a fixed schema and
  evaluated by a stable engine. It is logic when it needs arbitrary branching,
  side effects, or code-level type checking.

These labels describe roles, not file types. A JSON file can contain logic if it
holds executable expressions. A TypeScript function can contain data if it is a
table of domain facts. The question is always: **what is this thing, and why does it
change?**

## The change-axis test

A boundary is useful when the two sides change for different reasons.

| Change trigger | Natural home |
| --- | --- |
| Behavior, algorithm, error handling, invariants | Code |
| Domain content: catalog, policy, rates, statuses, workflow shape | Data |
| Deployment context: endpoint, region, timeout, flag | Config |
| Tenant or user preference | Runtime store |
| Credential rotation | Secret manager |
| A one-off value with no independent meaning | Inline code or named constant |

When two pieces change together, splitting them adds indirection without reducing
coupling. When they change independently, separating them lets each evolve on its own
schedule and with its own review process.

This is the practical meaning of **separation of concerns**: a concern is a reason to
change, not a folder or a layer.

## Four reasons to externalize — and the cost

### 1. Independent change

The data changes for domain, business, operational, or environmental reasons while the
processing behavior stays the same. Prices, tax rates, role definitions, limits, and
workflow steps are typical. The strongest signal is history: if a value changes in
git for business reasons while the surrounding function does not, it is a candidate.

### 2. Reuse

The same knowledge is needed by more than one consumer: checkout and invoicing,
the API and the admin UI, several environments, or several import sources. A single
authority prevents copies from drifting.

Reuse is measured by **meaning**, not by string equality. Two different strings can
encode the same rule; the same string can mean different things in two contexts.

### 3. Ownership and management

Someone other than the code author needs to inspect, approve, localize, audit, or
change the content. This is what pushes data from a typed module to a database or an
admin surface. If nobody owns it and no process manages it, runtime editability is
usually cost without benefit.

### 4. Comprehension

The data is the specification. A pricing table, permission matrix, or workflow diagram
is easier to review and discuss when it is listed explicitly rather than reconstructed
from nested conditionals. This benefit is real but easy to overclaim: a well-named
constant can also be clear.

### The cost side

Externalization is not free. It adds some combination of:

- a schema, loader, validation, and error handling;
- a new deployment or migration path;
- an owner and an operational process;
- indirection between the reader and the behavior;
- runtime failure modes for data that could have failed at build time;
- performance and caching concerns;
- debugging difficulty when behavior depends on external state.

Extraction is justified when the expected benefit exceeds this cost. "It is a literal"
and "configuration is cleaner" are not benefits.

## Separation of concerns is not fragmentation

- **Cohesion:** things that change together should live together. A typed data module
  and its accessor can be one cohesive unit even if one is "data" and one is "logic".
- **Information hiding:** expose a narrow, typed API over data. Do not leak a mutable
  map that every caller can reshape.
- **Anemic models:** moving every behavior out of a domain type can leave a record
  with no invariants. If a type must protect an invariant, the behavior belongs with
  the type even if some of its fields are data.
- **Change axes, not diagram layers:** do not split code just to satisfy a layered
  architecture diagram. Split where the reasons to change diverge.

A useful test: if you deleted the boundary, would a future change require editing the
same two places again? If not, the boundary may be ceremonial.

## Single source of truth

Every piece of knowledge should have one authoritative definition. Other appearances
are copies, and copies must be derived mechanically or clearly marked as caches.

DRY is about knowledge, not text: two similar functions can be fine; two copies of a
pricing rule are not.

### Choosing the authority

Ask:

- **Who owns it?** The team or role that changes it should own the authoritative form.
- **Which form can enforce the rules?** A database can enforce uniqueness and foreign
  keys; a typed module can enforce exhaustive handling; a schema can enforce shape.
- **Which form is generated?** Generated artifacts are never the authority.
- **Which form is closest to the change?** Keeping the authority next to the process
  that owns it reduces handoffs.

### Common dual-authority traps

- Status lists in both code and the database, maintained by hand.
- Seed data duplicated in migrations and application constants.
- A pricing table in code and a copy in the documentation.
- Validation rules in the API and again in the client, with no shared schema.
- Tests that re-encode the rule table and silently drift from it.
- Environment config duplicated across every environment file.

### Making copies safe

- Generate code, docs, seeds, or fixtures from the authority.
- Add a CI check that regenerates and fails on drift.
- If runtime caching is necessary, define invalidation and treat the cache as a copy.
- If two systems must both write, define one writer and one reader, or introduce a
  reconciliation process. "Both are authoritative" is not a design.

Tests deserve special care. A table-driven test that derives its expected values from
the same table it is testing is tautological. Expected behavior should be specified
independently, even if the input rows come from the table.

## Data-driven design patterns

These patterns sit on a spectrum from least to most machinery. Use the least one that
solves the actual problem.

| Pattern | Shape | Good for | Cost / limit |
| --- | --- | --- | --- |
| Parameterization | Pass values or a dataset into a function | Removing a single hardcoded dependency | Callers must supply the data; no new infrastructure |
| Lookup table | Key → value | Finite, named sets: rates, labels, limits | Poor fit for conditional behavior with side effects |
| Registry | Key → function or handler | Extensible actions, plugin-like dispatch | The handlers are still code and need types and tests |
| Declarative pipeline | Ordered steps + engine | Ingestion, validation, build steps, ETL | Step contracts and error semantics must be explicit |
| State machine | States, transitions, effects | Workflows with a stable topology | Effects and guards usually stay in code |
| Decision table | Condition columns + ordered actions | Policy with a fixed set of conditions | Becomes awkward when conditions are open-ended |
| DSL or rules engine | Domain-specific language | Rules authored by non-developers at scale | Parser, errors, versioning, security, tooling; last resort |

### Lookup tables

Replace branching over a finite, named set with a table when the keys and values have
domain meaning. Keep the calculation or side effect in code; move the rates, labels,
and mappings out. Define what happens for an unknown key rather than letting the
language's default (`undefined`, `KeyError`, silent fallthrough) decide.

### Registries

A registry maps keys to functions. It is data-driven dispatch, not data. The keys and
the set of handlers can be declared centrally, but the handlers remain typed,
testable code. Do not serialize function bodies into JSON; reference handlers by name
and resolve them through an explicit map.

### Declarative pipelines

A pipeline declares *what* to process and in *what order*; the engine defines *how*.
Keep the step contract small and explicit: input type, output type, error behavior,
and idempotency. Avoid a pipeline abstraction for a two-step process that will never
grow.

### State machines

Model the topology (states, transitions, terminal states) as data when the workflow
shape changes independently of the effects. Keep transition side effects, complex
guards, and transaction boundaries in code, referenced by name. Validate the graph at
load or in tests: unknown targets, unreachable states, duplicate transitions, and
missing handlers are data bugs, not runtime surprises.

### Decision tables

A decision table lists condition columns and an action. Make the evaluation semantics
explicit:

- first match or all matches;
- row order and priority;
- conflict and overlap handling;
- default when no row matches;
- behavior for missing or null inputs;
- effective dates or versions, if policy changes over time.

Prefer a fixed schema with named columns and typed actions. If the table needs an
`expression` column containing arbitrary code, you have built an untyped programming
language. Keep predicates in code or use a vetted rules engine with proper tooling.

### DSLs and rules engines

Use one only when domain experts must author rules, the rule set is large, and you can
invest in parsing, validation, error messages, versioning, testing, and security. A
home-grown expression evaluator is usually a liability: no types, no debugger, no
coverage, and a new injection surface.

## What should stay in code

- **Algorithms and formulas.** A pricing formula stays in code; the rates are data. A
  tax calculation stays in code; the jurisdiction rules may be data.
- **Invariants and validation semantics.** Data can list constraints; the engine that
  enforces them, orders them, and reports errors is code.
- **Security enforcement.** Policy can be data; the decision point, default deny, and
  audit hooks are code. Never let editable data silently grant access.
- **Transactions, concurrency, retries, idempotency.** These are mechanics with
  correctness implications, not domain content.
- **Protocol semantics.** HTTP status codes, header names, and wire formats are
  contract constants. Do not put `404` in a config file.
- **Parsing, serialization, escaping.** These need tests and type discipline.
- **Performance-critical inner loops.** A database lookup or dynamic dispatch in a
  hot path may cost more than the flexibility is worth.
- **Type-level constraints.** If the compiler can prove exhaustiveness, do not replace
  that with an untyped map.
- **One-off glue and private implementation details.** Extracting them creates a
  public surface with no consumer.
- **Error handling and recovery.** The mapping from an error to a user-visible outcome
  is behavior; the catalog of messages can be data.
- **Behavior that needs a debugger, stack traces, and coverage.** If it is executable,
  it belongs where executable things are tested.

## Templates, copy, and localization

A rendered page or email contains both logic and content. Keep the renderer, escaping,
layout conditionals, and URL construction in code. Move copy, subjects, labels, and
per-locale messages into catalogs or template files.

- Do not concatenate translated sentence fragments; use placeholders or ICU messages so
  grammar and word order can change per locale.
- Validate placeholders and required variables when the catalog or template loads.
- Escape by context (HTML, attribute, URL, script). A template engine that disables
  escaping by default is a security decision, not a convenience.
- A template with arbitrary expressions and loops is a program. Treat it with the same
  review, tests, and sandboxing as code.
- Structural UI markup can stay in code; editor-owned content and translations are data.

## Failure modes

### Hardcoding

Data trapped in logic. Symptoms: duplicated tables, business rules spread across
conditionals, environment values in source, changes that require edits in several
places, and no way to test the logic with a different dataset.

### Over-externalization

Logic trapped in data. Symptoms: config files with expressions, workflows encoded as
nested YAML, hundreds of knobs, untyped maps, hidden defaults, and runtime failures for
values known at build time. This is not data-driven design; it is code without the
compiler.

### Config sprawl

Every behavior becomes a flag. Each knob is an API with a lifetime, a default, an
owner, and a test matrix. Most one-off flags should be constants or deleted. Remove
stale flags and document the ones that remain.

### Dual authority

The same knowledge lives in code, the database, docs, and tests. Eventually they
disagree. Pick one authority and generate or validate the rest.

### Hidden defaults

A missing field silently becomes `0`, `false`, or an empty list. The default may be
reasonable, but it must be explicit, documented, and tested. Fail fast for required
values; default only where the domain has a real default.

### Leaky extraction

A private detail of one function is moved to a shared module "for reuse" that never
arrives. This creates a public API and a naming debate for no benefit. Wait for a
second consumer or a real owner.

### Build-time data moved to runtime

A value known at build time is moved to a runtime service, adding latency and failure
modes. Externalize when runtime change is a requirement, not because runtime feels
more flexible.

### Security theater

Permissions, tenant isolation, or feature access are editable data but enforcement is
ad hoc. Data can describe policy; code must enforce it with default deny, tests, and
audit.

### Tautological tests

Tests derive expected results from the implementation table or function. They pass
when the implementation is wrong. Keep expected behavior independently specified.

## Rules and workflows in more detail

### Rule content vs. evaluation

A rule has two parts:

1. **Content:** which conditions apply, in what order, and what outcome follows.
2. **Evaluation:** how conditions are matched, how conflicts are resolved, and how
   actions are executed.

Move the content to data when it changes independently. Keep evaluation in code unless
you adopt a real rules engine. The evaluator is part of your correctness surface and
needs tests for ordering, defaults, overlaps, and missing inputs.

### Versioning policy

Policy changes over time. If old decisions must be reproducible, version the rule set
and record the version used for each decision. Effective dates are data; the clock
comparison is code. Do not rewrite history by editing the only copy of a rule.

### Workflow topology vs. effects

A workflow definition can say:

- the initial state;
- the allowed transitions;
- which named effect runs on a transition;
- which states are terminal.

It should not embed function bodies, database queries, or arbitrary scripts. Effects
are code, referenced by stable names. Validate that every referenced effect exists and
that every state is reachable or intentionally isolated.

### In-flight instances

Changing a workflow definition can strand instances that are in a state the new
definition no longer recognizes. Version the definition, migrate instances explicitly,
or keep the old definition readable for the lifetime of in-flight work.

## Configuration as a contract

Every configuration key is part of an API:

- **Name and type:** stable, documented, and validated.
- **Default:** explicit; required keys have no silent default.
- **Owner:** who can change it and why.
- **Scope:** global, per-service, per-tenant, or per-user.
- **Lifecycle:** when it is read, whether it can change at runtime, and how changes
  propagate.
- **Secret status:** secret values never live in ordinary config.

Load and validate configuration once at startup, then treat it as immutable. Document
the precedence order (for example: defaults < config file < environment < CLI).
Parse environment strings into typed values; do not leak raw strings through the
application. A configuration error should name the key and the expected shape, not
produce an `undefined` deep in a request.

The twelve-factor idea is deploy-time injection, not "environment variables only".
Structured config files are fine when they are versioned, validated, and selected by
the deployment. What matters is that the artifact is built once and configured per
environment, and that secrets are handled separately.

## Heuristics

Ask these when the decision is not obvious:

- Would a domain expert recognize this as a table, list, or policy?
- If the list grows tenfold, what breaks: data or control flow?
- Can I test the processing logic with a different dataset?
- Does this value have a name, an owner, and a change history?
- Who changes it, how often, and with what review?
- What happens when an entry is missing, unknown, duplicated, or invalid?
- Is the same knowledge already in docs, tests, another module, or the database?
- Is the data needed at build time or runtime? Why?
- Does the "data" contain behavior that needs a debugger and tests?
- Would extraction make the next change easier, or merely move it?
- Is there a second consumer today, or only a speculative one?

## Further reading

- Martin Fowler, [RuleEngine](https://martinfowler.com/bliki/RuleEngine.html) and
  [Feature Toggles](https://martinfowler.com/articles/feature-toggles.html).
- [The Twelve-Factor App: Config](https://12factor.net/config).
- Bertrand Meyer's Open/Closed Principle; Michael Jackson's decision-table work for
  rule-heavy systems.
- Domain-Driven Design's distinction between entities, value objects, and policies;
  keep invariants with the model that owns them.
