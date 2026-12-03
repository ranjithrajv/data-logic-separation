# Choosing Where Data Lives

Use this guide after you have decided that something is data. It helps choose a
representation, define its contract, and avoid turning a clean extraction into a new
failure mode.

## Start with constraints

Answer these before comparing formats:

1. **Is it a secret?** If yes, the value goes in a secret manager; config holds only a
   reference.
2. **Who owns it?** A developer, ops, support, a business team, a tenant, or an end
   user.
3. **How does it change?** With a code release, a deployment, a support action, a
   tenant setting, or continuously at runtime.
4. **When is it needed?** Build time, process start, request time, or hot path.
5. **Does it need history?** Approval, audit, effective dates, rollback, or
   reproducibility.
6. **How large and queryable?** A dozen rows, thousands, or millions; fetched by key
   or queried by many dimensions.
7. **What can enforce correctness?** The compiler, a schema, database constraints, or
   only convention.
8. **Who operates it?** Adding a service or database requires an owner, monitoring,
   backups, and an on-call path.

## Decision flow

```text
Is the value a secret?
  yes -> secret manager; put only the reference in config
  no  -> continue

Is it known at build time and changed only by developers?
  yes -> typed module or named constant (lowest sufficient rung)
  no  -> continue

Does it vary by deployment or environment?
  yes -> config file / environment variable, validated at startup
  no  -> continue

Must non-developers change it at runtime, or is it per-tenant, audited, or large?
  yes -> database or admin-managed store
  no  -> continue

Is it central policy for many services, changed frequently?
  yes -> external config service, with an owner and a fallback plan
  no  -> typed module; revisit when a real requirement appears
```

Choose the **lowest** rung that satisfies the requirement. A higher rung is not more
architecturally pure; it is more expensive to operate.

## Representation options

| Representation | Best for | Watch out for |
| --- | --- | --- |
| Inline literal | Structural values local to one expression | Unexplained magic values; domain meaning hidden in code |
| Named constant | Stable meaning shared in code | Pretending a business-owned value is a code constant |
| Typed module (TS, Python, etc.) | Static reference data, mappings, typed rule tables | Requires a release to change; can become a dumping ground |
| JSON | Generated data, API payloads, language-neutral exchange | No comments, no native types, duplicate keys, no schema by default |
| YAML | Human-edited config, comments, multi-line text | Implicit typing, duplicate keys, anchors that hide structure |
| TOML | Application config with clear sections | Less common for deeply nested data; still needs a schema |
| CSV / spreadsheet | Tabular data edited by non-developers | Encoding, quoting, types, row order, no referential integrity |
| Environment variables | Deployment identity, endpoints, simple flags, secret injection | Strings only, poor structure, easy to leak in logs, process-wide |
| Config file | Structured deployment config, environment overlays | Duplication across environments, precedence confusion, stale keys |
| Database table | Runtime ownership, audit, per-tenant data, queries, large sets | Ops cost, migrations, caching, transaction boundaries |
| External config service | Central dynamic policy, fleet-wide flags, rapid rollout | Availability, latency, vendor lock-in, operational maturity |
| Secret manager | Credentials, keys, tokens | Rotation, access control, local development story |
| Generated artifact | Code, docs, seeds, or types derived from an authority | Editing generated output by hand; drift without a CI check |

### Typed module

The default for static reference data. Co-locate the type, the data, and a small
accessor. Freeze or treat it as immutable. Keep it close to the domain that owns it,
not in a generic `constants` directory.

```ts
// domain/pricing.ts
export const PRICING = {
  starter: { monthlyPerSeat: 12 },
  growth: { monthlyPerSeat: 28 },
  scale: { monthlyPerSeat: 54 },
} as const satisfies Record<string, { monthlyPerSeat: number }>;

export type Tier = keyof typeof PRICING;

export function isTier(value: string): value is Tier {
  return Object.prototype.hasOwnProperty.call(PRICING, value);
}
```

Do not hide behavior inside the data structure or serialize functions into JSON/YAML. A
small accessor or type guard in the same module is fine; keep larger behavior in a
separate module or a typed registry, where it can be tested and reviewed.

### JSON and YAML

Use these when the data is generated, exchanged with another system, or edited by
someone who should not need to read the application language. Both need a schema and a
loader. YAML's flexibility is a trap for deeply nested executable-looking structures;
prefer a flat, fixed schema.

JSON has no comments and silently accepts duplicate keys in many parsers. If humans
edit it, validate duplicate keys or use a format with comments and a linter. YAML
parsers differ on implicit types (`yes`, `on`, dates, octal-looking strings); quote
values when the type matters. Use a parser that rejects duplicate keys and does not
execute tags; never use an unsafe YAML loader.

### Environment variables

Use them for deployment identity and secret injection, not as a general data store.
They are strings: parse and validate them. A list in an environment variable needs a
documented encoding and a test. Do not read them deep inside request handlers; load
and validate once at startup.

### Database

Use a table when the data is runtime-owned, audited, per-tenant, large, or queried in
ways a file cannot support. Define constraints (primary key, unique, foreign key,
check), migrations, and a backup/restore story. Decide whether the application or the
database is authoritative; do not maintain the same rows in both.

### External config service

This is a distributed system dependency. Use it when central dynamic policy and fast
rollout are genuine requirements. Define a local fallback, a cache, failure behavior,
and an owner. Do not add it for one endpoint or one flag.

### Secret manager

Secrets are not a rung on the data ladder; they are a storage constraint. Keep the
value out of source, config files, logs, error messages, analytics, and client bundles.
Put the reference (a key name or ARN) in config. Provide a local development path that
does not require production secrets. Plan rotation and access control.

If configuration contains personal data, classify it, limit access, and define
retention. Prefer keeping personal data out of configuration and logs entirely.

## Type safety and validation

Static data in code can be checked by the compiler. Runtime data cannot; it needs a
schema at the boundary. Derive types from the schema so the type and the validator
cannot drift.

### TypeScript

```ts
import { z } from "zod";

const PlanSchema = z.object({
  id: z.string().min(1),
  monthlyPerSeat: z.number().nonnegative(),
  features: z.array(z.string()).default([]),
});

export type Plan = z.infer<typeof PlanSchema>;

export const PLANS: readonly Plan[] = Object.freeze(
  z.array(PlanSchema).parse(rawPlans),
);
```

`as const satisfies` is a compile-time shape check. It does not validate JSON at
runtime; use a schema for anything loaded from a file, database, or network.

### Python

```python
from decimal import Decimal
from pydantic import BaseModel, Field

class Plan(BaseModel):
    id: str = Field(min_length=1)
    monthly_per_seat: Decimal = Field(ge=0)
    features: list[str] = Field(default_factory=list)

raw = list(raw_plans)
PLANS = {plan.id: plan for plan in (Plan.model_validate(row) for row in raw)}

if len(PLANS) != len(raw):
    raise ValueError("duplicate plan id")
```

Use `Decimal` for money and rates that must not suffer binary floating-point drift.
Validate uniqueness and referential integrity separately; a row schema does not catch
a duplicate key or a missing foreign key.

### Validation rules

- Validate at the boundary, once, and fail fast with the key and expected shape.
- Distinguish missing, null, empty, and invalid; do not collapse them silently.
- Validate cross-row invariants: unique keys, valid references, non-overlapping rules,
  reachable workflow states.
- Test invalid data, not just the happy path.
- Freeze or defensively copy data after loading so callers cannot mutate the authority.
- Include a schema version when the data outlives a deployment.

## Configuration design

### One loader, one precedence order

```ts
const raw = {
  ...defaults,
  ...readJson("config/default.json"),
  ...readJson(`config/${environment}.json`),
  ...process.env,
};

export const config = loadConfig(raw);
```

Document the order (for example: defaults < base file < environment file < environment
variables < CLI). Validate the merged result, not each source separately, so type
coercion and required keys are consistent. Prefer flat keys or a deliberate deep merge;
accidental shallow merges of nested objects are a common source of lost settings.

### Environment overlays

Do not copy every key into every environment file. Keep a base with safe defaults and
override only what differs. If an environment must be explicit about a value, mark it
required and let validation fail when it is absent.

```text
config/
  default.json      # safe defaults, no secrets
  development.json  # local overrides
  production.json   # production overrides, no secrets
.env.example        # key names and shapes, no real values
```

### Every key is an API

Document the key, type, default, owner, and effect. Remove dead keys. A flag that has
been `true` for a year is either permanent behavior (delete the flag) or debt (decide
and delete it). Avoid `NODE_ENV`/`ENV` checks scattered through business logic; pass an
explicit, typed setting from the composition root.

### Secrets

- Never commit secret values, even in "example" files.
- Never log the config object without redaction.
- Never expose a secret in a client bundle; a public build has no secrets.
- Use short-lived credentials where possible.
- Separate secret configuration from ordinary configuration in the loader.

## Rules and decision tables

A good rule table has:

- a stable row id for tests and audit;
- fixed condition columns with explicit types;
- an explicit order and match semantics;
- a named action, not an inline script;
- a default outcome;
- load-time validation for unique ids, allowed ranges, and nonnegative thresholds;
- tests for every row, every overlap, and the default.

```yaml
version: 1
match: first
default: no_discount
rules:
  - id: vip-500
    when: { vip: true, min_total: 500 }
    action: discount_20
  - id: vip-200
    when: { vip: true, min_total: 200 }
    action: discount_10
```

The action names resolve through a typed handler map in code. If a rule needs a
condition the schema cannot express, either add a typed column or move that rule to a
predicate registry in code. Do not add an `expression` string column.

When rules change over time, version the table and record the version used for each
decision. Effective dates belong in the data; clock comparison belongs in code.

## Workflows

```ts
type Workflow = {
  version: number;
  initial: string;
  states: Record<
    string,
    {
      isolated?: boolean;
      terminal?: boolean;
      on: Record<string, { to: string; effect?: string }>;
    }
  >;
};
```

Validate at load or in tests:

- the initial state exists;
- every transition target exists;
- every named effect resolves to a handler;
- every state is reachable or explicitly marked `isolated`;
- terminal states are intentional;
- the parser is configured to reject duplicate keys, with a test that proves it;
- in-flight instances remain valid after a version change.

Keep effects, complex guards, and transaction boundaries in code. A workflow definition
should read like a diagram, not like a program.

## Single source of truth and generation

Pick one authority and derive the rest:

| Authority | Derived artifacts |
| --- | --- |
| TypeScript/Python data module | Database seed, docs table, fixtures |
| Database schema | Application types, API schema, docs |
| JSON Schema / OpenAPI | Types, validators, client SDKs |
| YAML rule table | Generated tests, documentation, audit report |

Generated files should carry a header saying they are generated and naming the source.
Add a CI check that regenerates and fails on drift. If generation is not practical,
add a test that compares the copies on the dimensions that matter.

## Migrations and compatibility

- Prefer additive changes: add a field with a default before requiring it.
- Version the schema; readers should handle the versions they claim to support.
- For a database move, use backfill, dual-read, cutover, then cleanup.
- Do not silently coerce invalid values into a plausible default.
- Keep old workflow definitions readable while instances are in flight.
- Test the migration on a copy of production-shaped data.
- Make rollback possible: keep the old path until the new one is verified.

## Testing data

- Schema validation for every file or table.
- Uniqueness and referential integrity.
- At least one test per rule row; explicit tests for precedence and default.
- Golden outputs for generated artifacts.
- Invalid, missing, null, duplicate, and unknown-key cases.
- Property-based tests for evaluators: generated tables should never crash or return
  an undefined action.
- A CI check that runs validation on every change.

## Quick matrix

| Need | Choose | Avoid |
| --- | --- | --- |
| A dozen static statuses with labels and colors | Typed module | A database with no owner |
| Prices and rates used by two services | Typed module or shared schema, generated if needed | Copying the table into both services |
| API base URL and timeout per environment | Config file or environment variables, validated | A constant in source |
| API key | Secret manager, reference in config | JSON, YAML, committed `.env` |
| Per-tenant feature entitlements | Database with constraints and audit | A global boolean |
| Workflow shape stable for years | Typed module or declarative definition | A workflow engine for three states |
| Workflow edited by operations | Database/admin surface with validation and versioning | YAML in a repo only ops can deploy |
| Large catalog with search and filters | Database | A JSON file loaded into memory |
| Generated docs table | Generated artifact with a drift check | Hand-maintained duplicate |

## Representation smells

- JSON or YAML containing expressions, scripts, or function bodies.
- A "config" key that changes behavior rather than supplying a value.
- Environment variables holding structured lists or entire documents.
- A database table with ten static rows, no owner, and no runtime edits.
- A typed module with hundreds of entries and no generation or review process.
- A schema and a hand-written interface that can drift.
- A rules table with an ever-growing set of special-case columns.
- Generated files edited by hand.
- Secrets in any file that is not a secret manager.
