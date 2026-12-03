# Config Decision Cases

The useful question is not "could this be configurable?" but "who owns it, how often does
it change, and what does moving it cost?"

## Decision table

| Value | Decision | Why |
| --- | --- | --- |
| 3-second timeout used once | Named constant | No owner, no environment difference, no history of change |
| Orders API base URL | Validated config | Differs by environment; operations owns it |
| Log level | Config with an enum | Deployment-specific, bounded set, safe default |
| API key | Secret manager + config reference | Disclosure grants access |
| New checkout flow | Feature flag | Gradual rollout and kill switch; needs an owner and expiry |
| Tier prices | Typed module or database | Finance-owned; independent change cadence |
| Tenant request quota | Database/admin store | Per-tenant, runtime-owned, auditable |
| Retry count | Named constant or config | Config only if operations tunes it; retry classification stays code |
| Tax formula | Code | Behavior, not a setting |
| Tax rates by jurisdiction | Data | Independently owned policy with a schema |
| Build-time feature list | Typed module | Known at build time; runtime machinery adds no value |
| Page size in one query | Constant | Structural and local; no independent change |

## Example: timeout

### Before

```ts
const TIMEOUT_MS = 3000;

export async function fetchOrders() {
  return fetch(URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
}
```

### After — keep it in code

```ts
const ORDERS_TIMEOUT_MS = 3000;

export async function fetchOrders(cfg: OrdersConfig) {
  return fetch(`${cfg.ORDERS_API_URL}/orders`, {
    signal: AbortSignal.timeout(ORDERS_TIMEOUT_MS),
  });
}
```

A named constant is enough until the timeout differs by environment or an owner tunes it.
If it becomes deployment-specific, move it to validated config; do not create a database
row for one number.

## Example: API URL

```ts
const ConfigSchema = z.object({
  ORDERS_API_URL: z.string().url().refine(
    (value) => new URL(value).protocol === "https:",
    "must be an https:// URL",
  ),
});
```

The URL is environment-specific and operations-owned. Validate it once at startup, pass
it into the client, and keep the path construction in code.

## Example: API key

```ts
const ConfigSchema = z.object({
  ORDERS_API_KEY_ID: z.string().min(1),
});
```

The key ID is config; the secret value is resolved from the secret manager at runtime.
Never put `ORDERS_API_KEY` in the schema as a value, a file, or a log line.

## Example: feature flag

```ts
const AppConfigSchema = ConfigSchema.extend({
  NEW_CHECKOUT: z
    .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
    .default(false),
});
```

The flag needs an owner, a default, a kill switch, and a removal date. Test both states
and provider-unavailable behavior.

## Example: pricing tiers

```ts
export const PRICING = Object.freeze({
  starter: Object.freeze({ monthlyPerSeat: 12 }),
  growth: Object.freeze({ monthlyPerSeat: 28 }),
  scale: Object.freeze({ monthlyPerSeat: 54 }),
} as const satisfies Record<string, { monthlyPerSeat: number }>);
```

If only developers change prices, a typed module is the lowest sufficient rung. If finance
needs to change them without a release, move the table to config or a database with an
owner, validation, and an audit trail.

## Example: tenant quota

```sql
CREATE TABLE tenant_quotas (
  tenant_id    TEXT PRIMARY KEY REFERENCES tenants(id),
  requests_per_day INTEGER NOT NULL CHECK (requests_per_day > 0),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Per-tenant, runtime-owned, and auditable. Use the database or an admin surface, not a
global environment variable.

## Example: tax formula

```ts
export function taxFor(amount: Decimal, rate: Decimal): Decimal {
  return amount.mul(rate).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}
```

The formula is code. The rates are data. Do not put a currency formula in a YAML file and
call it configuration.

## Common mistakes

- Moving a one-off constant to config and adding a deployment surface with no owner.
- Putting a business rule in an environment variable because it is easy to change.
- Loading all of `process.env` and trusting the schema to sort it out.
- Giving a required key a plausible default so bad deployments start.
- Keeping a feature flag for years because nobody owns its removal.
- Treating a secret value as ordinary config and logging the whole object.
- Duplicating defaults in the schema and every environment file.

## Checklist

- [ ] The value has an owner and a change cadence.
- [ ] The chosen representation is the lowest sufficient one.
- [ ] The decision is documented where operators can find it.
- [ ] Validation and failure behavior are explicit.
- [ ] Secrets are references, not values.
- [ ] Feature flags have a lifecycle.
- [ ] No business rule is hidden in an environment string.
