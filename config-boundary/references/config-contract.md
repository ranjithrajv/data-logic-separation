# Config Contract

A config key is an API. Define its type, owner, default, scope, and failure behavior
before writing the loader.

## Schema first

### TypeScript

```ts
import { z } from "zod";

const HttpsUrl = z.string().url().refine(
  (value) => new URL(value).protocol === "https:",
  "must be an https:// URL",
);

export const ConfigSchema = z.object({
  ORDERS_API_URL: HttpsUrl,
  ORDERS_TIMEOUT_MS: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]),
  NEW_CHECKOUT: z
    .union([z.boolean(), z.enum(["true", "false"]).transform((v) => v === "true")])
    .default(false),
});

export type Config = Readonly<z.infer<typeof ConfigSchema>>;
```

### Python

```python
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field, HttpUrl

class Config(BaseModel):
    orders_api_url: HttpUrl
    orders_timeout_ms: int = Field(default=3000, gt=0)
    log_level: Literal["debug", "info", "warn", "error"]
    new_checkout: bool = False
```

Derive the type from the schema; do not hand-maintain a second interface that can drift.

## One loader, one precedence order

```ts
const raw = {
  ...defaults,
  ...readJson("config/default.json"),
  ...readJson(`config/${environment}.json`),
  ...pickKnownEnv(process.env),
};

export const config = loadConfig(raw);
```

Document the order, for example:

```text
schema defaults < base file < environment file < environment variables < CLI
```

Validate the merged result, not each source separately. This keeps coercion and required
keys consistent.

### Merge rules

- Prefer flat keys or an explicit deep merge.
- Reject unknown keys, or strip them deliberately.
- Do not let a `undefined` environment value erase a file/default value.
- Do not treat `"false"`, `"0"`, or `"no"` as truthy strings.
- Do not allow arbitrary environment names to become file paths.
- Do not allow a lower-precedence source to override a higher one accidentally.

## Fail fast, once

The loader should throw with the key and expected shape:

```text
Invalid configuration:
ORDERS_API_URL: must be an https:// URL
LOG_LEVEL: invalid enum value
```

Do not return `undefined` and let the failure surface deep in a request. Fail at startup
or at the composition root.

## Immutable and typed

- Freeze the parsed object.
- Return a `Readonly`/`Mapping` view.
- Do not let callers mutate the config.
- Do not expose raw environment strings throughout the app.
- Inject config into clients rather than importing a global singleton deep in the module.

A module-level `export const config = loadConfig()` at the composition root is acceptable;
a module-level load inside a library that tests import is not.

## Test matrix

| Test | Expected |
| --- | --- |
| Missing required key | Startup error naming the key |
| Invalid type | Startup error with expected shape |
| Out-of-range number | Startup error |
| Empty string boolean | Error, not `true` |
| Valid every environment | Parsed fixture |
| Precedence | Higher source wins, lower still supplies missing keys |
| Unknown env name | Error, no path traversal |
| Unrelated env key | Ignored |
| Secret in logs | Redacted |
| Flag provider down | Documented fallback |

## Failure modes

- Two sources of truth for defaults (schema and every file).
- A config object that can be mutated after load.
- A loader that reads `process.env` in multiple modules.
- Silent defaults for required keys.
- Stringly typed durations and booleans.
- Environment files that repeat every key.
- A schema and a hand-written type that disagree.
- Secrets committed in `.env.example`.
- Logging the entire config object.

## Checklist

- [ ] Schema/type is the source of truth.
- [ ] Precedence is documented and tested.
- [ ] Defaults and required keys are explicit.
- [ ] Parsing is typed and strict.
- [ ] The loader fails once, with actionable errors.
- [ ] The result is immutable and injected.
- [ ] Every environment has a fixture.
- [ ] Unknown keys and environment names are handled deliberately.
