# Exercise 1 — Spot the Data

**Time:** 15–20 minutes. **Groups:** 2–4. **Output:** a marked-up snippet and five decisions.

For each snippet:

1. Mark what is data and what is logic.
2. Find duplicated meaning.
3. Identify unknown/missing behavior.
4. Name the likely owner.
5. Propose a rung, or say “keep in code.”

## Snippet A — TypeScript

```ts
export function shippingCents(country: string, weightKg: number): number {
  if (country === "IN") return 400 + Math.ceil(weightKg) * 80;
  if (country === "US") return 800 + Math.ceil(weightKg) * 120;
  if (country === "DE") return 900 + Math.ceil(weightKg) * 140;
  throw new Error(`Unknown country: ${country}`);
}

export const FREE_SHIPPING_COUNTRIES = ["IN", "US"];
```

## Snippet B — Python

```python
ROLE_LABELS = {
    "owner": "Owner",
    "admin": "Administrator",
    "member": "Member",
}

def can_edit(role: str, is_owner: bool) -> bool:
    if role == "owner":
        return True
    if role == "admin":
        return True
    if role == "member" and is_owner:
        return True
    return False

def role_label(role: str) -> str:
    if role == "owner":
        return "Owner"
    if role == "admin":
        return "Administrator"
    if role == "member":
        return "Member"
    return "Unknown"
```

## Snippet C — Go

```go
var planPrices = map[string]int{
	"starter": 12,
	"growth":  28,
	"scale":   54,
}

func monthlyPrice(plan string, seats int) int {
	return planPrices[plan] * seats
}
```

## Questions

- Which values have an independent owner or change cadence?
- Which behavior is currently accidental or unspecified?
- Where is the same knowledge expressed twice?
- What happens for an unknown country, role, or plan?
- Which extraction would you do first, and which would you refuse?

## Answer key

### Snippet A

- **Data:** country base rates and per-kg rates; free-shipping country list.
- **Logic:** rounding weight up, arithmetic, unknown-country error.
- **Duplication:** country list appears in the conditionals and in
  `FREE_SHIPPING_COUNTRIES`; the list may drift.
- **Unknown behavior:** throws; that is explicit and should be preserved.
- **Owner:** logistics/operations, likely.
- **Candidate:** a typed table keyed by country, with a lookup that throws the same error.
  Free-shipping eligibility may belong in the same table or a separate policy table.
- **Keep in code:** `Math.ceil`, multiplication, error type/message.

### Snippet B

- **Data:** role labels and the permission matrix.
- **Logic:** the decision function and fallback behavior.
- **Duplication:** labels appear in `ROLE_LABELS` and the `if` chain; permissions are
  scattered.
- **Unknown behavior:** `role_label` returns `"Unknown"`; `can_edit` returns `False`.
  Both are security-relevant and must be explicit.
- **Owner:** security/product; permissions are high blast radius.
- **Candidate:** a typed role definition and an explicit permission table, with default
  deny. Keep enforcement in code and test it. Do not put authorization policy in editable
  config without audit and default-deny.
- **Keep in code:** the enforcement point, default deny, audit hooks.

### Snippet C

- **Data:** plan prices.
- **Logic:** multiplication.
- **Unknown behavior:** Go map lookup returns `0`, so an unknown plan silently charges
  zero. This is a bug or an unstated policy.
- **Owner:** finance/product.
- **Candidate:** a private typed table with an accessor returning `(price, ok)` or an
  error; test the unknown case. If finance needs runtime changes, promote to an owned
  config/database surface.
- **Keep in code:** multiplication, currency/rounding.

## Debrief

Ask each group for:

- one thing they would extract;
- one thing they would keep in code;
- one unknown behavior that needs a product decision.

The best answers distinguish **data** from **behavior** and make the unknown case explicit.
