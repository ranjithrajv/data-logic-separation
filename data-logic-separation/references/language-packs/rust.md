# Rust Language Pack

Use this pack when the codebase is Rust. Prefer typed data and exhaustive enums over
stringly-typed maps.

## Lookup table instead of a match

```rust
#[derive(Clone, Copy)]
struct Tier {
    monthly_per_seat: u32,
}

const PRICING: &[(&str, Tier)] = &[
    ("starter", Tier { monthly_per_seat: 12 }),
    ("growth", Tier { monthly_per_seat: 28 }),
    ("scale", Tier { monthly_per_seat: 54 }),
];

fn price_for(tier: &str, seats: u32) -> Result<u32, String> {
    let (_, plan) = PRICING
        .iter()
        .find(|(name, _)| *name == tier)
        .ok_or_else(|| format!("unknown tier {tier:?}"))?;
    Ok(plan.monthly_per_seat * seats)
}
```

If the key set is closed and compile-time checked, an `enum` plus `match` is often better
than a string lookup. If the set is open or needs data review, a table is better.

## Enum plus definitions

```rust
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum OrderStatus {
    Pending,
    Approved,
    Rejected,
}

struct StatusDefinition {
    label: &'static str,
    color: &'static str,
}

const STATUS_DEFINITIONS: &[(OrderStatus, StatusDefinition)] = &[
    (OrderStatus::Pending, StatusDefinition { label: "Awaiting review", color: "amber" }),
    (OrderStatus::Approved, StatusDefinition { label: "Approved", color: "green" }),
    (OrderStatus::Rejected, StatusDefinition { label: "Rejected", color: "red" }),
];

fn status_label(status: OrderStatus) -> &'static str {
    STATUS_DEFINITIONS
        .iter()
        .find(|(candidate, _)| *candidate == status)
        .map(|(_, definition)| definition.label)
        .unwrap_or("Unknown")
}
```

The fallback is explicit. If unknown statuses must be rejected, return `Option`/`Result`
instead of a string fallback.

## Config at the boundary

```rust
use std::env;

struct Config {
    orders_api_url: String,
    timeout_ms: u64,
}

fn load_config() -> Result<Config, String> {
    let orders_api_url = env::var("ORDERS_API_URL")
        .map_err(|_| "ORDERS_API_URL is required".to_string())?;

    let timeout_ms = env::var("ORDERS_TIMEOUT_MS")
        .map_err(|_| "ORDERS_TIMEOUT_MS is required".to_string())?
        .parse::<u64>()
        .map_err(|_| "ORDERS_TIMEOUT_MS must be an integer".to_string())?;

    if timeout_ms == 0 {
        return Err("ORDERS_TIMEOUT_MS must be positive".to_string());
    }

    Ok(Config { orders_api_url, timeout_ms })
}
```

Use `serde` for JSON/YAML only after choosing the representation; don't derive config
structs for everything by default. For production, use a proper error type and validate
URLs rather than accepting arbitrary strings.

## Tests

```rust
#[test]
fn prices_every_known_tier() {
    assert_eq!(price_for("starter", 2), Ok(24));
    assert_eq!(price_for("growth", 2), Ok(56));
    assert!(price_for("mystery", 1).is_err());
}

#[test]
fn unknown_status_has_a_named_fallback() {
    assert_eq!(status_label(OrderStatus::Pending), "Awaiting review");
}
```

Use table tests for every row, and test the fallback/unknown behavior explicitly.

## What stays code

- Algorithms, arithmetic, rounding.
- I/O, async orchestration, transactions.
- Error types and conversions.
- Retry classification and backoff.
- Protocol constants.

## Rust notes

- `const` data is compile-time; it is not a runtime configuration system.
- `HashMap` is mutable; prefer a private table behind functions or a `phf` map if
  measured and justified.
- Enums give exhaustive matching; don't replace a small exhaustive match with a string map
  unless the set is genuinely open.
- Use `Result` for parse/validation failures; don't panic in library code.
- Avoid `lazy_static`/`once_cell` for config unless runtime initialization is required.

## When to keep the code

A closed enum with a small `match` is usually clearer than a table. A single constant does
not need a config crate. Do not introduce `serde` just to move one literal.
