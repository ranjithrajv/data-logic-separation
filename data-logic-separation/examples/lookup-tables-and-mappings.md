# Lookup Tables and Single-Source Mappings

Lookup tables are the cheapest data-driven refactor: a finite, named set of keys maps to
values. The processing logic becomes generic; the domain content moves to one place.

Use this example when you see branching over domain keys, duplicated labels, or the same
mapping in several modules.

## 1. Pricing tiers: conditional chain → typed table

### Before

```ts
// checkout.ts
export function monthlyPrice(tier: string, seats: number): number {
  if (tier === "starter") return seats * 12;
  if (tier === "growth") return seats * 28;
  if (tier === "scale") return seats * 54;
  throw new Error(`Unknown tier: ${tier}`);
}
```

The rates are business data trapped in control flow. If Finance owns them and changes
them independently of the checkout calculation, any other price-rendering path must copy
them. The `string` type also lets an unvalidated value reach the calculation.

### After

```ts
// domain/pricing.ts — data
export const PRICING = Object.freeze({
  starter: Object.freeze({ monthlyPerSeat: 12 }),
  growth: Object.freeze({ monthlyPerSeat: 28 }),
  scale: Object.freeze({ monthlyPerSeat: 54 }),
} as const satisfies Record<string, { monthlyPerSeat: number }>);

export type Tier = keyof typeof PRICING;

export function isTier(value: string): value is Tier {
  return Object.prototype.hasOwnProperty.call(PRICING, value);
}

// domain/pricing.ts — logic
export function monthlyPrice(tier: Tier, seats: number): number {
  return PRICING[tier].monthlyPerSeat * seats;
}
```

At the boundary, validate untrusted input:

```ts
const rawTier = input.tier;
if (typeof rawTier !== "string" || !isTier(rawTier)) {
  throw new Error(`Unknown tier: ${String(rawTier)}`);
}

const price = monthlyPrice(rawTier, input.seats);
```

If `monthlyPrice` was a public `string` API, keep a thin adapter that preserves its
signature and error message:

```ts
export function monthlyPriceFromInput(tier: string, seats: number): number {
  if (!isTier(tier)) {
    throw new Error(`Unknown tier: ${tier}`);
  }
  return monthlyPrice(tier, seats);
}
```

The multiplication stays in code. The rates are data. `Tier` is derived from the table,
so adding a tier updates the type automatically. `isTier` is derived from the same
table, so validation cannot drift from the keys. Rates are integers here for brevity;
use integer minor units or a decimal money type when fractions are involved.

If Finance owns prices and needs to change them without a release, promote the table to
rung 3 or 4 (config or database). The calculation can stay, but the loader and type may
change. If only developers change prices in code review, stop at rung 2.

### Migration notes

1. Add a parity test that calls the old and new implementations with every tier plus an
   unknown key.
2. If callers pass unvalidated strings, validate at the boundary before narrowing the
   parameter type, or keep a `string` adapter such as `monthlyPriceFromInput` until they
   migrate.
3. Switch the checkout consumer first.
4. Switch the invoice consumer.
5. Delete the old branches and any duplicated rate table.
6. Keep the arithmetic, rounding, and currency rules in code and test them separately.

## 2. Order statuses: duplicated mapping → one authority

### Before

```python
# api/orders.py
STATUS_LABELS = {
    "pending": "Awaiting review",
    "approved": "Approved",
    "rejected": "Rejected",
}

# emails/order_email.py
def status_text(status: str) -> str:
    if status == "pending":
        return "Awaiting review"
    if status == "approved":
        return "Approved"
    if status == "rejected":
        return "Rejected"
    return "Unknown"
```

The same knowledge is expressed in two places, with an implicit "Unknown" fallback in a
third. Add a status and the copies drift. The API and the email can disagree about the
label, the color, and what happens for an unknown value.

### After

```python
# domain/order_status.py
from collections.abc import Mapping
from dataclasses import dataclass
from enum import Enum
from types import MappingProxyType


class OrderStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


@dataclass(frozen=True)
class StatusDefinition:
    label: str
    color: str
    customer_message: str


UNKNOWN_LABEL = "Unknown"

STATUS_DEFINITIONS: Mapping[OrderStatus, StatusDefinition] = MappingProxyType(
    {
        OrderStatus.PENDING: StatusDefinition(
            label="Awaiting review",
            color="amber",
            customer_message="We are reviewing your order.",
        ),
        OrderStatus.APPROVED: StatusDefinition(
            label="Approved",
            color="green",
            customer_message="Your order has been approved.",
        ),
        OrderStatus.REJECTED: StatusDefinition(
            label="Rejected",
            color="red",
            customer_message="Your order could not be approved.",
        ),
    }
)


def validate_status_definitions() -> None:
    missing = set(OrderStatus) - set(STATUS_DEFINITIONS)
    if missing:
        raise RuntimeError(
            "Missing status definitions: "
            + ", ".join(sorted(status.value for status in missing))
        )


# Fail fast at import; also call this from a test if the module is imported lazily.
validate_status_definitions()


def status_label(status: OrderStatus | None) -> str:
    if status is None:
        return UNKNOWN_LABEL
    return STATUS_DEFINITIONS[status].label
```

Consumers read the same definition:

```python
# api/orders.py
from domain.order_status import OrderStatus, status_label


def order_label(status: OrderStatus | None) -> str:
    return status_label(status)
```

Keep the old unknown-value behavior at the boundary with a small adapter:

```python
# api/serializers.py
from domain.order_status import OrderStatus, status_label


def parse_status(raw_status: str) -> OrderStatus | None:
    try:
        return OrderStatus(raw_status)
    except ValueError:
        return None


def status_text(raw_status: str) -> str:
    """Preserve the old public behavior: unknown values render as 'Unknown'."""
    return status_label(parse_status(raw_status))
```

`status_text` preserves the old fallback while the typed path makes known and unknown
values explicit. If the product wants to reject unknown statuses instead, that is a
behavior change: raise at the boundary and update callers, tests, and error contracts.
Do not silently switch between a fallback and an exception.

`customer_message` is user-facing copy. If the product supports locales, move it to a
message catalog keyed by status and render through that catalog; the status table should
hold keys, not one language's final text.

### Trade-off

The enum plus table still requires two edits to add a status: the enum member and the
table row. The `validate_status_definitions()` call catches a missing row at import, but
that is a runtime check, not compile-time exhaustiveness. The `dict`/`Mapping` type alone
does not prove completeness. If compile-time completeness matters, generate the enum and
table from one source or use a construct that can enforce it.

If statuses must be added at runtime, move the definitions to a database and use a
validated string type; you gain runtime editability and lose exhaustive type checking.
On Python 3.11+, use `StrEnum` if you rely on `str(status)`; with `str, Enum`, use
`status.value`.

### Migration notes

1. Add the dataclass, table, and completeness check; keep the old constants temporarily.
2. Add tests that every `OrderStatus` has a definition, every label is non-empty, and an
   unknown raw status renders as `"Unknown"`.
3. Switch the API and email renderer to `status_label`/`status_text`; keep the adapter if
   `status_text` is a public interface.
4. Delete `STATUS_LABELS` and the old `if` chain.
5. If rejecting unknown statuses is desired, make it a separate product change with
   updated tests and error contracts.

## 3. When to keep the code as it is

Not every literal is data.

```ts
if (response.status === 404) {
  return null;
}
```

`404` is HTTP protocol semantics. Moving it to config makes the code less clear and adds
a failure mode. Keep it in code, or name it `NOT_FOUND` if the name helps readability.

```ts
const MAX_ATTEMPTS = 3;
```

If one retry helper owns this value and operations does not tune it, a named constant is
enough. Promote it to config only when it differs by environment or has an owner who
changes it independently.

A good lookup-table candidate has:

- a finite, named key set;
- values with domain meaning;
- an independent reason to change;
- more than one consumer today, or an owner who changes it independently;
- an explicit unknown-key behavior;
- processing logic that is genuinely generic once the table is removed.

If those are not true, keep the code and name the value well.
