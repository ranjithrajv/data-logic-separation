# Workflows and Decision Tables

Workflows and business rules are good candidates when the **topology** or **policy
content** changes independently of the effects. The evaluator stays in code; the
definition becomes reviewable data.

Use this example when you see a workflow encoded in nested `if`s or a policy that reads
like a table but is written as a conditional chain.

## 1. Order workflow: conditionals → declarative topology

### Before

```ts
// orders/transition.ts
export function nextState(state: string, event: string): string {
  if (state === "pending" && event === "PAY") return "paid";
  if (state === "pending" && event === "CANCEL") return "cancelled";
  if (state === "paid" && event === "SHIP") return "shipped";
  if (state === "shipped" && event === "DELIVER") return "delivered";
  if (state === "paid" && event === "REFUND") return "refunded";
  throw new Error(`Invalid transition ${state}/${event}`);
}
```

The topology is spread across branches. Adding a state means editing conditions; the
allowed transitions cannot be reviewed as a whole; `string` accepts any value; and the
side effects live somewhere else with no link to the transition.

### After

```ts
// domain/order-workflow.ts — data
function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
    Object.freeze(value);
  }
  return value;
}

export const ORDER_WORKFLOW = deepFreeze({
  version: 1,
  initial: "pending",
  states: {
    pending: {
      on: {
        PAY: { to: "paid", effect: "charge" },
        CANCEL: { to: "cancelled" },
      },
    },
    paid: {
      on: {
        SHIP: { to: "shipped", effect: "ship" },
        REFUND: { to: "refunded", effect: "refund" },
      },
    },
    shipped: { on: { DELIVER: { to: "delivered" } } },
    delivered: { on: {} },
    cancelled: { on: {} },
    refunded: { on: {} },
  },
} as const);

// domain/order-workflow.ts — derived types
export type OrderState = keyof typeof ORDER_WORKFLOW.states;
export type OrderEvent = {
  [S in OrderState]: keyof (typeof ORDER_WORKFLOW.states)[S]["on"];
}[OrderState];
export type OrderEffect = "charge" | "ship" | "refund";
export type OrderTransition = { to: OrderState; effect?: OrderEffect };
```

`deepFreeze` makes the exported topology immutable at runtime; `as const` alone is only
compile-time. The effect is part of the transition, not a second map. The transition
function stays pure; `handle` applies the effect:

```ts
// orders/transition.ts
export function transition(
  state: OrderState,
  event: OrderEvent,
): OrderTransition {
  const transitions = ORDER_WORKFLOW.states[state].on as Partial<
    Record<OrderEvent, OrderTransition>
  >;
  const next = transitions[event];

  if (!next) {
    throw new Error(`Invalid transition ${state}/${event}`);
  }

  return next;
}
```

Effects stay in code, referenced by name:

```ts
// orders/effects.ts
type OrderEffects = Record<
  OrderEffect,
  (order: Order) => Promise<void>
>;

const HANDLERS: OrderEffects = {
  charge: chargeOrder,
  ship: createShipment,
  refund: refundOrder,
};

export async function handle(
  state: OrderState,
  event: OrderEvent,
  order: Order,
): Promise<OrderState> {
  const next = transition(state, event);

  // Call inside the transaction that persists the new state. If the effect fails,
  // roll back the transition rather than committing a half-applied change.
  if (next.effect) {
    await HANDLERS[next.effect](order);
  }

  return next.to;
}
```

Validate the graph and the effect names at startup or in tests:

```ts
export function validateWorkflow(): void {
  const states = new Set<string>(Object.keys(ORDER_WORKFLOW.states));
  const effects = new Set<string>(Object.keys(HANDLERS));

  if (!states.has(ORDER_WORKFLOW.initial)) {
    throw new Error(`Unknown initial state: ${ORDER_WORKFLOW.initial}`);
  }

  for (const [state, definition] of Object.entries(ORDER_WORKFLOW.states)) {
    for (const [event, next] of Object.entries(definition.on)) {
      if (!states.has(next.to)) {
        throw new Error(`Unknown target ${next.to} for ${state}/${event}`);
      }

      if (next.effect && !effects.has(next.effect)) {
        throw new Error(`Unknown effect ${next.effect} for ${state}/${event}`);
      }
    }
  }
}
```

The `Record<OrderEffect, ...>` type makes the handler map exhaustive at compile time.
The runtime check catches a transition that names an effect absent from the map, which
can happen when the workflow is loaded from JSON/YAML.

Add reachability and terminal-state assertions if the workflow grows. A state that can
never be reached is usually a data bug, not a feature. If the definition is loaded from
YAML or JSON, use a parser that rejects duplicate keys; a JavaScript object literal
cannot detect duplicates after parsing, so add a lint rule if humans edit it.

### Migration notes

1. Write a table of current transitions, effects, and error messages; test every valid
   pair plus an invalid pair.
2. Add the definition, transition, and handler map without switching callers.
3. Compare `nextState` and `transition` for every pair; compare effect invocation order
   and failures.
4. Switch callers to `handle`; delete `nextState`. If `nextState` is a public interface,
   keep it as a wrapper: `return transition(state, event).to`.
5. Add tests for every transition, every effect, an unknown effect, and effect failure
   rollback.

## 2. Discount policy: nested rules → decision table

### Before

```python
def discount_for(customer: Customer, order: Order) -> Decimal:
    if customer.is_vip:
        if order.total >= 500:
            return Decimal("0.20")
        if order.total >= 200:
            return Decimal("0.10")
        return Decimal("0.05")

    if order.total >= 500:
        return Decimal("0.05")
    if customer.is_new:
        return Decimal("0.03")
    return Decimal("0")
```

The policy is a table wearing an `if` costume. The precedence is implicit: a new VIP
customer gets the VIP rate, a new non-VIP customer with a large order gets the standard
rate before the new-customer rate. Adding a condition means editing nested branches and
hoping the order is preserved.

### After

```python
from dataclasses import dataclass
from decimal import Decimal
from typing import Protocol


class Customer(Protocol):
    is_vip: bool
    is_new: bool


class Order(Protocol):
    total: Decimal


@dataclass(frozen=True)
class DiscountRule:
    id: str
    vip: bool | None
    new_customer: bool | None
    min_total: Decimal
    rate: Decimal


# First match wins. Row order is part of the policy.
DISCOUNT_RULES = (
    DiscountRule("vip-500", vip=True, new_customer=None, min_total=Decimal("500"), rate=Decimal("0.20")),
    DiscountRule("vip-200", vip=True, new_customer=None, min_total=Decimal("200"), rate=Decimal("0.10")),
    DiscountRule("vip-any", vip=True, new_customer=None, min_total=Decimal("0"), rate=Decimal("0.05")),
    DiscountRule("standard-500", vip=False, new_customer=None, min_total=Decimal("500"), rate=Decimal("0.05")),
    DiscountRule("new-any", vip=False, new_customer=True, min_total=Decimal("0"), rate=Decimal("0.03")),
)

DEFAULT_RATE = Decimal("0")


def validate_rules(rules: tuple[DiscountRule, ...]) -> None:
    seen: set[str] = set()
    for rule in rules:
        if rule.id in seen:
            raise ValueError(f"duplicate rule id: {rule.id}")
        seen.add(rule.id)
        if rule.min_total < 0:
            raise ValueError(f"{rule.id}: min_total must be nonnegative")
        if not (Decimal("0") <= rule.rate <= Decimal("1")):
            raise ValueError(f"{rule.id}: rate must be between 0 and 1")

    if not (Decimal("0") <= DEFAULT_RATE <= Decimal("1")):
        raise ValueError("DEFAULT_RATE must be between 0 and 1")


validate_rules(DISCOUNT_RULES)


def matches(rule: DiscountRule, customer: Customer, order: Order) -> bool:
    if rule.vip is not None and customer.is_vip != rule.vip:
        return False
    if rule.new_customer is not None and customer.is_new != rule.new_customer:
        return False
    return order.total >= rule.min_total


def discount_for(customer: Customer, order: Order) -> Decimal:
    for rule in DISCOUNT_RULES:
        if matches(rule, customer, order):
            return rule.rate
    return DEFAULT_RATE
```

The condition columns are fixed, so the table can be reviewed by a domain owner. `None`
means "this rule does not care about that attribute". The default is explicit. Overlaps
are allowed because first match wins; add a test for each overlap you rely on, and
validate ids, ranges, and thresholds at load.

Test the rows and the precedence that matters:

```python
from types import SimpleNamespace

import pytest


@pytest.mark.parametrize(
    ("vip", "new_customer", "total", "expected"),
    [
        (True, False, "500", Decimal("0.20")),
        (True, False, "200", Decimal("0.10")),
        (True, True, "50", Decimal("0.05")),
        (False, False, "500", Decimal("0.05")),
        (False, True, "500", Decimal("0.05")),  # standard-500 wins before new-any
        (False, True, "50", Decimal("0.03")),
        (False, False, "50", Decimal("0")),
    ],
)
def test_discount_policy(vip, new_customer, total, expected):
    customer = SimpleNamespace(is_vip=vip, is_new=new_customer)
    order = SimpleNamespace(total=Decimal(total))
    assert discount_for(customer, order) == expected
```

### Trade-off

A table is not automatically better than a short function. If the policy is a stable
half-page of `if`s and only one developer reads it, the `if` may be clearer. The table
earns its keep when conditions repeat, a domain owner reviews rows, or the policy is
expected to grow. A simpler ordered list of `(predicate, rate)` pairs is often the right
intermediate step; fixed columns are for when the columns themselves are stable.

Fixed columns are readable but less expressive than arbitrary predicates. If every rule
needs a different condition shape, use a typed registry of predicate functions in code
instead of adding an `expression` string column. A rules engine is only worth it when
non-developers author many rules and you can invest in validation, versioning, and
tooling.

### Migration notes

1. Encode the current behavior as a table of cases, including the precedence cases.
2. Add the rule table and `matches`; keep the old function temporarily.
3. Compare old and new outputs for every case plus boundary totals (`199.99`, `200`,
   `499.99`, `500`).
4. Switch callers and delete the nested branches.
5. Add tests for every rule row, the default, duplicate ids, out-of-range rates, and
   negative thresholds.

## 3. When not to make it declarative

- A three-state `switch` with exhaustive type checking may be clearer in code than a
  table, especially if it is not growing.
- A workflow whose next step depends on arbitrary runtime data or side effects may be
  code; only the stable parts are data.
- Never put function bodies, database queries, or arbitrary expressions in JSON/YAML.
  Reference handlers by name and resolve them through a typed map.
- Do not introduce a workflow engine for three states that have not changed in years.

The test is not "can this be represented as data?" but "does the data change
independently, and is the evaluator stable enough to justify a schema?"
