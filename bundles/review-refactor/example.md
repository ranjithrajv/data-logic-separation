# Worked Bundle Example

A small PR that claims to “clean up billing” but mixes a price table, a hardcoded endpoint,
and a behavior change.

## Stage 1 — Detect

Findings:

- **High:** tier rates duplicated in checkout and invoicing; adding a tier edits two
  branches.
- **High:** unknown status now raises instead of rendering `"Unknown"`; hidden behavior
  change.
- **Medium:** orders API URL is a production literal; environments cannot differ.
- **Medium:** retry policy was added in the same PR as the extraction; no parity tests.

## Stage 2 — Decide

| Knowledge | Target |
| --- | --- |
| Tier rates | Typed pricing table, rung 2; finance-owned later if needed |
| Tier calculation | Code: multiplication, rounding, currency |
| Orders URL | Validated config, rung 3, loaded at composition root |
| Unknown status fallback | Preserve or split into a product change |
| Retry policy | Separate feature change with tests |

## Stage 3 — Baseline

- Pricing: every tier, unknown tier, empty cart, fractional quantity, rounding boundary.
- Status: every known status, unknown string, `None`.
- Config: missing URL, non-numeric timeout, environment precedence.
- Error contracts: type, message, status code.

## Stage 4 — Refactor

1. Add one pricing table and a generic `priceFor`; keep the old function as a wrapper.
2. Add characterization tests and compare old/new outputs.
3. Switch checkout, then invoicing.
4. Move the URL to validated config; inject it at the composition root.
5. Delete the duplicate branches and old config constants.
6. Handle unknown-status behavior in a separate PR.

## Stage 5 — Review and close

- [ ] Every tier covered by parity tests.
- [ ] Unknown behavior explicit.
- [ ] No secret or endpoint literal committed.
- [ ] Public interfaces stable or adapted.
- [ ] Old path deleted.
- [ ] Retry behavior change separated and tested.
- [ ] Rollback documented.

The bundle is complete when a reviewer can answer: **what changed, what stayed code, how
was parity proven, and what was deliberately deferred?**
