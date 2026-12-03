# Configuration and Generic Processors

Configuration is data with a deployment lifecycle. A generic processor is logic that
consumes different datasets without knowing their names. Both are easy to overdo: a
config key for everything becomes a second programming language, and a "generic"
pipeline for one source becomes a framework with no users.

## 1. API client: embedded settings → validated config

### Before

```ts
// orders/client.ts
const ORDERS_URL = "https://api.example.com/v2/orders";
const TIMEOUT_MS = 3000;

export async function fetchOrders() {
  const response = await fetch(ORDERS_URL, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Orders API failed: ${response.status}`);
  }

  return response.json();
}
```

Staging and production cannot differ without a code change. The timeout is invisible to
operations. The URL is duplicated in tests and docs. If an API key appears next, it is
tempting to put it here too.

The examples use Zod; use your stack's schema validator. The point is a typed contract
and a single validated load, not the library.

### After

```ts
// config.ts
import { z } from "zod";

const HttpsUrl = z.string().url().refine(
  (value) => new URL(value).protocol === "https:",
  "must be an https:// URL",
);

export const ConfigSchema = z.object({
  ORDERS_API_URL: HttpsUrl,
  ORDERS_TIMEOUT_MS: z.coerce.number().int().positive().default(3000),
});

export type OrdersConfig = Readonly<z.infer<typeof ConfigSchema>>;

function parseConfig<T extends z.ZodTypeAny>(
  schema: T,
  input: Record<string, unknown>,
): Readonly<z.infer<T>> {
  const parsed = schema.safeParse(input);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid configuration:\n${details}`);
  }

  return Object.freeze(parsed.data);
}

export function loadConfig(
  input: Record<string, unknown> = process.env,
): OrdersConfig {
  return parseConfig(ConfigSchema, input);
}
```

```ts
// orders/client.ts
export async function fetchOrders(cfg: OrdersConfig): Promise<unknown> {
  const response = await fetch(`${cfg.ORDERS_API_URL}/orders`, {
    signal: AbortSignal.timeout(cfg.ORDERS_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Orders API failed: ${response.status}`);
  }

  return response.json();
}
```

```ts
// main.ts — composition root
const config = loadConfig();
await fetchOrders(config);
```

```text
# .env.example — names and shapes only, never real secrets
ORDERS_API_URL=https://api.example.com/v2
ORDERS_TIMEOUT_MS=3000
```

Allow `http://` only in a dev-only schema; production URLs should be HTTPS. If the
orders API needs a key, the config holds a reference such as `ORDERS_API_KEY_ID`; the
value comes from the secret manager. Never put the key in `.env.example`, source, logs,
or a client bundle.

What stayed in code: the request, error mapping, and authentication signing. The values
are data; the mechanics are logic. Adding retries is a separate behavior change: if you
add them, keep the retry loop, classification, backoff, jitter, and budget in code, and
add parity tests. It is not part of this extraction.

### Why this is config, not domain data

The URL and timeout change per deployment and are owned by operations. They do not
change because the business changes its pricing policy. A retry count is config only if
operations owns it; the set of retryable statuses and the backoff policy are code.

### Migration notes

1. Add the schema and loader; keep the old constants temporarily.
2. Load config once at the composition root and pass `OrdersConfig` into the client;
   tests pass a fixture.
3. If `fetchOrders` is a public interface, keep an adapter that captures the
   composition-root config; do not reintroduce a module-level singleton.
4. Add tests for a missing URL, a non-numeric timeout, and a non-positive timeout.
5. Switch callers; delete the constants.
6. Add a startup smoke test that loads the production-shaped config.
7. If retries are needed, add them separately with parity tests; do not mix them into the
   config extraction.

## 2. Environment overlays: duplicated files → base plus overrides

### Before

`config/development.json`:

```json
{
  "ORDERS_API_URL": "https://staging.example.com/v2",
  "ORDERS_TIMEOUT_MS": 3000,
  "LOG_LEVEL": "debug",
  "NEW_CHECKOUT": true
}
```

`config/production.json`:

```json
{
  "ORDERS_API_URL": "https://api.example.com/v2",
  "ORDERS_TIMEOUT_MS": 3000,
  "LOG_LEVEL": "info",
  "NEW_CHECKOUT": false
}
```

Every environment repeats every key, so shared defaults drift; the feature flag is
duplicated instead of expressed as an override.

### After

Extend the same schema with app-level keys:

```ts
// config.ts (continued)
const booleanFromEnv = z.union([
  z.boolean(),
  z.enum(["true", "false"]).transform((value) => value === "true"),
]);

export const AppConfigSchema = ConfigSchema.extend({
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]),
  NEW_CHECKOUT: booleanFromEnv.default(false),
});

export type AppConfig = Readonly<z.infer<typeof AppConfigSchema>>;

export function loadAppConfig(
  input: Record<string, unknown> = process.env,
): AppConfig {
  return parseConfig(AppConfigSchema, input);
}

const ENVIRONMENTS = new Set(["development", "production"]);

const CONFIG_KEYS = new Set([
  "ORDERS_API_URL",
  "ORDERS_TIMEOUT_MS",
  "LOG_LEVEL",
  "NEW_CHECKOUT",
]);

function pickConfigEnv(env: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(env).filter(
      ([key, value]) => CONFIG_KEYS.has(key) && value !== undefined,
    ),
  );
}

export function loadEnvironmentConfig(
  environment: string,
  env: Record<string, unknown> = process.env,
): AppConfig {
  if (!ENVIRONMENTS.has(environment)) {
    throw new Error(`Unknown environment: ${environment}`);
  }

  // readJson returns a plain object; only known environment keys override file values.
  return loadAppConfig({
    ...readJson("config/default.json"),
    ...readJson(`config/${environment}.json`),
    ...pickConfigEnv(env),
  });
}
```

`config/default.json` — base values shared by all environments (schema defaults stay in
the schema):

```json
{
  "LOG_LEVEL": "info"
}
```

`config/development.json` — overrides only:

```json
{
  "ORDERS_API_URL": "https://staging.example.com/v2",
  "LOG_LEVEL": "debug",
  "NEW_CHECKOUT": true
}
```

`config/production.json` — overrides only:

```json
{
  "ORDERS_API_URL": "https://api.example.com/v2"
}
```

```ts
// main.ts — composition root
const config = loadEnvironmentConfig(process.env.APP_ENV ?? "development");
```

Document the precedence (defaults < base file < environment file < environment
variables < CLI) and validate the merged result once. The environment allowlist prevents
`APP_ENV` from becoming an arbitrary file path; the key allowlist ignores unrelated
process variables. Parse JSON/YAML with a parser that rejects duplicate keys and does not
execute tags; never use an unsafe YAML loader. Prefer flat keys or a deliberate deep
merge; a shallow spread of nested objects silently drops settings.

`NEW_CHECKOUT` is a feature flag: give it an owner, a default, and a removal plan. Do not
leave it in the config forever.

### Migration notes

1. Inventory the keys and their values across environments.
2. Move shared values to `default.json`; keep schema defaults in the schema, not in every
   file.
3. Leave only genuine overrides in each environment file.
4. Mark required values as required; do not give them a plausible default.
5. Add a fixture test for every environment; include the development override.
6. Delete duplicated keys and stale flags.

## 3. Generic processor: hardcoded sources → source definitions

### Before

```python
def import_all() -> None:
    for row in read_csv("data/cars.csv"):
        save(
            {
                "id": row["car_id"],
                "name": row["model"],
                "category": "car",
            }
        )

    for row in read_json("data/bikes.json"):
        save(
            {
                "id": row["bikeId"],
                "name": row["name"],
                "category": "bike",
            }
        )
```

The engine knows each source's path, format, field names, and category. Adding a third
source means editing the engine. The two loops duplicate the save and validation path,
and a failure does not say which source or row caused it.

### After

```python
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Iterable, Mapping, TypedDict, cast


class Record(TypedDict):
    id: str
    name: str
    category: str


@dataclass(frozen=True)
class Source:
    name: str
    path: Path
    reader: Callable[[Path], Iterable[dict[str, object]]]
    normalize: Callable[[dict[str, object]], Record]
    constants: Mapping[str, object] = field(default_factory=dict)


SOURCES = (
    Source("cars", Path("data/cars.csv"), read_csv, normalize_car, {"category": "car"}),
    Source("bikes", Path("data/bikes.json"), read_json, normalize_bike, {"category": "bike"}),
)


def read_rows(source: Source) -> Iterable[dict[str, object]]:
    try:
        yield from source.reader(source.path)
    except Exception as exc:
        raise RuntimeError(
            f"{source.name}:{source.path}: failed to read source"
        ) from exc


def ingest(sources: Iterable[Source], save: Callable[[Record], None]) -> None:
    for source in sources:
        for record_number, row in enumerate(read_rows(source), start=1):
            try:
                record = source.normalize(row)
            except (KeyError, TypeError, ValueError) as exc:
                raise ValueError(
                    f"{source.name}:{source.path}: record {record_number}: invalid row"
                ) from exc

            save(cast(Record, {**source.constants, **record}))


def import_all() -> None:
    """Preserve the old entry point."""
    ingest(SOURCES, save)
```

The engine no longer knows the names of the sources. Adding a source is a new `Source`
entry plus a normalizer. `read_rows` adds source context to reader failures; `ingest`
adds record context to normalization failures; `save` errors propagate unchanged. The
`SOURCES` tuple is a typed registry of metadata and handler references, not portable
data; readers and normalizers are code because format parsing and field mapping are
behavior.

`record_number` is the reader's ordinal, not necessarily a file line. If the reader knows
a real line, include it in the error. `Record` is a `TypedDict` row schema; use a
dataclass or Pydantic model if you need runtime validation.

If several sources share a simple column mapping, move that mapping into data:

```python
def column_mapping(fields: dict[str, str]) -> Callable[[dict[str, object]], Record]:
    def normalize(row: dict[str, object]) -> Record:
        return cast(
            Record,
            {target: row[source] for target, source in fields.items()},
        )

    return normalize


Source(
    "cars",
    Path("data/cars.csv"),
    read_csv,
    column_mapping({"id": "car_id", "name": "model"}),
    {"category": "car"},
)
```

Do this only when the shape repeats. A unique normalizer for one source is clearer as a
function.

### Why this is not a framework

The engine has one job: iterate sources, call the reader, normalize, save. It does not
discover plugins, parse a DSL, or support arbitrary hooks. If a second source needs a
different lifecycle, extend the `Source` contract deliberately rather than building a
generic extensibility system.

### Migration notes

1. Capture the current output as a count and checksum per source.
2. Add `Source`, `SOURCES`, `ingest`, and `import_all` alongside the old function.
3. Run both paths on the same fixtures; compare records, error messages, and save
   failure behavior.
4. Switch the entry point; keep `import_all` if it is a public interface, then delete the
   old loops.
5. Add tests for a reader failure, a bad record, a missing field, and a save failure that
   propagates unchanged.
6. Add a source only when it is real; do not pre-build empty adapters.

## 4. When to keep it simple

- One source, one format, no second source planned: the simple function is clearer.
- A source with genuinely different behavior and lifecycle may deserve its own module,
  not a generic pipeline.
- A single endpoint and timeout used once may be a named constant until deployment needs
  differ.
- Do not put secrets in config files, even as placeholders with real-looking values.
- Do not create a config key for a value that is fixed by the protocol or the algorithm.
- Do not build a plugin system for two importers that share nothing but a `save` call.

The question is not "can I make this generic?" It is "does the dataset vary
independently, and will the next variation be cheaper because of this boundary?"
