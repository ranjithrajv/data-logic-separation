# Exercise 3 — Review the PR

**Time:** 15–20 minutes. **Groups:** 2–4. **Output:** prioritized findings and review
comments in the skill's format.

## Context

A pull request claims to “clean up checkout config.” It changes three files:

```diff
--- a/checkout/pricing.ts
+++ b/checkout/pricing.ts
@@
-export const STARTER_PRICE = 12;
-export const GROWTH_PRICE = 28;
+export const PRICES = { starter: 12, growth: 28, scale: 54 } as const;
@@
-  if (tier === "starter") return seats * STARTER_PRICE;
-  if (tier === "growth") return seats * GROWTH_PRICE;
+  if (tier === "starter") return seats * PRICES.starter;
+  if (tier === "growth") return seats * PRICES.growth;
+  if (tier === "scale") return seats * PRICES.scale;
```

```diff
--- a/checkout/client.ts
+++ b/checkout/client.ts
@@
-const ORDERS_URL = "https://api.example.com/v2/orders";
+const ORDERS_URL = "https://api.example.com/v2/orders";
+const API_KEY = "sk_test_example_placeholder";
@@
-  return fetch(ORDERS_URL);
+  return fetch(ORDERS_URL, { headers: { Authorization: `Bearer ${API_KEY}` } });
```

```diff
--- a/orders/status.py
+++ b/orders/status.py
@@
 def status_text(status: str) -> str:
     if status == "pending":
         return "Awaiting review"
     if status == "approved":
         return "Approved"
-    return "Unknown"
+    raise ValueError(f"Unknown status: {status}")
```

The PR description says: “No behavior changes; just configuration cleanup.”

## Tasks

For each finding:

1. Assign a severity: Blocker, High, Medium, Nit.
2. Explain the drift or incident risk.
3. Name the target representation or action.
4. Write a review comment in the skill's format.
5. Order the findings by priority.

## Answer key

### 1. Hardcoded live-looking API key — Blocker

- **Why:** A credential in source is exposed in git history, CI logs, and local clones.
  Rotation is required; deleting the line is not enough.
- **Target:** Secret manager + config reference; redacted loader; secret scan in CI.
- **Comment:** `[Blocker] checkout/client.ts:4 — a live-looking API key is committed. Revoke and rotate it, purge the artifact, move the value to a secret manager, and add a secret scan. Do not put the value in config or logs.`

### 2. Status behavior changed silently — High/Blocker

- **Why:** Unknown statuses used to render `"Unknown"`; now they raise. That is a behavior
  change hidden inside a “cleanup” PR. It can break API responses and user-visible copy.
- **Target:** Preserve the fallback or call out the change as a product decision with
  tests and error-contract updates.
- **Comment:** `[High] orders/status.py:8 — this changes unknown-status behavior from a fallback to an exception. Either preserve 'Unknown' with an adapter or split this into an explicit behavior change with tests and caller updates.`

### 3. Pricing table still not a single authority — High

- **Why:** The new `PRICES` object is better, but the `if` chain still branches on every
  tier; adding a tier still edits control flow, and the table may be duplicated in
  invoicing. The PR does not show parity tests.
- **Target:** One typed pricing table; generic `priceFor(tier, seats)`; parity tests for
  all tiers and unknown input. Keep the multiplication in code.
- **Comment:** `[High] checkout/pricing.ts:12 — the table is a good start, but the tier branches remain and the invoice path is not shown. Move to one typed table and add parity tests for every tier plus unknown input. Keep the arithmetic in code.`

### 4. Hardcoded API URL — Medium/High

- **Why:** The URL is still environment-specific, so staging/production cannot differ
  without a code change. The PR claims config cleanup but does not address it.
- **Target:** Validated config with an HTTPS-only URL, loaded once at the composition root.
- **Comment:** `[Medium] checkout/client.ts:1 — the API URL is still a production constant. If it varies by environment, move it to validated config with a documented precedence and tests; keep path construction in code.`

### 5. Mixed concerns / PR scope — High

- **Why:** The PR mixes a secret, a pricing refactor, a behavior change, and config. It is
  hard to review and hard to roll back.
- **Target:** Split into separate PRs: secret rotation, pricing SSOT + parity, config
  externalization, and (if approved) unknown-status behavior.
- **Comment:** `[High] PR scope — this mixes a credential incident, a structural refactor, a behavior change, and configuration. Split them so each can be tested and rolled back independently.`

## Priority order

1. Revoke/rotate the secret (Blocker).
2. Restore or explicitly approve the status behavior (High/Blocker).
3. Split the PR and add pricing parity (High).
4. Externalize the URL if it varies by environment (Medium/High).

## Non-findings

- The `PRICES` naming is a nit; not worth blocking.
- `as const` is fine as a typed table, but it is not runtime immutability; the bigger issue
  is the remaining branches and missing parity.
- A protocol constant or a test fixture would not be a finding.

## Debrief

Ask:

- Which finding would you block the merge on?
- Which finding is a follow-up rather than a blocker?
- What information would you ask the author for before requesting a database or config
  service?
- How would you rewrite the PR description to separate behavior from structure?
