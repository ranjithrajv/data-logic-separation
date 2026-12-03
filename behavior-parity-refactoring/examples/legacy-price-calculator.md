# Legacy Price Calculator

A worked example of extracting structure from a legacy function without changing how it
charges customers.

## Before

```ts
// billing/total.ts
export function total(items: Item[], region: string): number {
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.price * item.quantity;
  }

  let rate = 0;
  if (region === "EU") rate = 0.2;
  if (region === "UK") rate = 0.2;
  if (region === "US") rate = 0.07;

  const withTax = subtotal + subtotal * rate;
  return Math.round(withTax * 100) / 100;
}
```

The function mixes iteration, tax selection, arithmetic, and rounding. Finance wants the
tax table reviewed separately, and the team wants to reuse the subtotal in invoices.
Before moving anything, capture behavior.

## Baseline

Characterization tests should record the current quirks:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { total } from "./total.js";

const cart = [{ price: 19.99, quantity: 3 }];

test("EU tax and rounding match current charges", () => {
  assert.equal(total(cart, "EU"), 71.96);
});

test("unknown region currently applies no tax", () => {
  assert.equal(total(cart, "XX"), 59.97);
});

test("empty cart is zero", () => {
  assert.equal(total([], "EU"), 0);
});

test("fractional quantities are charged as given", () => {
  assert.equal(total([{ price: 10, quantity: 1.5 }], "US"), 16.05);
});
```

The unknown-region case is a product decision: today it silently applies zero tax. Do not
"fix" it inside this refactor. Record it, ask, and keep it unless the product explicitly
changes it.

## Target structure

```ts
// billing/tax.ts — data
const TAX_RATES: Record<string, number> = {
  EU: 0.2,
  UK: 0.2,
  US: 0.07,
};

// billing/tax.ts — logic
export function taxRateFor(region: string): number {
  return TAX_RATES[region] ?? 0;
}

// billing/total.ts — pure calculation
export function subtotalFor(items: Item[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

export function total(items: Item[], region: string): number {
  const subtotal = subtotalFor(items);
  const withTax = subtotal + subtotal * taxRateFor(region);
  return Math.round(withTax * 100) / 100;
}
```

The public `total` signature is unchanged. The unknown-region fallback is explicit in
`taxRateFor`, with the same behavior as before.

## Parity checks

| Case | Old | New | Preserved? |
| --- | --- | --- | --- |
| EU cart | 71.96 | 71.96 | Yes |
| Unknown region | 59.97 | 59.97 | Yes, implicitly zero tax |
| Empty cart | 0 | 0 | Yes |
| Fractional quantity | 16.05 | 16.05 | Yes |
| Large cart | compare | compare | Needs a fixture |

Add a differential test while both implementations exist:

```ts
test("new total matches the old implementation", () => {
  for (const fixture of fixtures) {
    assert.equal(totalNew(fixture.items, fixture.region), totalOld(fixture.items, fixture.region));
  }
});
```

For production-shaped carts, compare the rounded charge, not the unrounded intermediate.
If the old code rounds at a different point, that is a behavior difference even when the
inputs look equivalent.

## What not to do

- Do not change the unknown-region behavior while extracting the tax table.
- Do not change rounding from `Math.round(x * 100) / 100` to a different money strategy.
- Do not change the public `total` signature in the same step.
- Do not delete the old implementation until the differential tests pass.
- Do not add a tax rate for a new region without a product decision and a test.

## Migration sequence

1. Add characterization tests for EU, unknown region, empty cart, and fractional quantity.
2. Extract `subtotalFor` and `taxRateFor` behind the existing `total`.
3. Run old and new side by side on fixtures.
4. Switch callers only after parity; keep `total` stable.
5. Ask the product owner about unknown-region behavior as a separate change.
6. Delete dead code and temporary comparison code.

The refactor is done when `total` still charges the same amounts, the tax table is
reviewable, and the unknown-region decision is explicit rather than accidental.
