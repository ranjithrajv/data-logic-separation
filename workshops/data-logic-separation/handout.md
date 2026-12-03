# Data–Logic Separation Skill — Handout

**Code defines how things work. Data defines what things are.**

## Decide before extracting

Ask in order:

1. **Independent change** — does it change for domain, business, operational, or
   environmental reasons without a behavior change?
2. **Ownership** — is someone other than the code author responsible?
3. **Reuse** — is the same knowledge needed by another module, process, or output?
4. **Management** — does it need validation, audit, versioning, localization, or runtime
   updates?
5. **Comprehension** — would separating it make the system easier to understand?
6. **Change shape** — does adding an entry require editing stable control flow when the set
   is meant to be open?

If you cannot name the data, its owner, and the change that would require editing it, keep
it in code.

## Externalization ladder

| Rung | Use for | Avoid when |
| --- | --- | --- |
| Inline literal | Structural/algorithmic local values | Domain meaning or independent change |
| Named constant | Stable meaning shared in code | Deployment- or business-owned |
| Typed module | Static reference data, mappings, rule tables | Non-developers need runtime edits |
| Config/env | Deployment-specific endpoints, timeouts, flags | Domain rules, structured data, secrets |
| Database/admin | Runtime-owned, per-tenant, audited, large | A static module is enough |
| External config | Central dynamic policy at scale | One service, one value, no owner |

**Secrets are orthogonal:** value in a secret manager, reference in config.

## Data vs logic

| Usually data | Usually logic |
| --- | --- |
| Catalogs, statuses, roles, mappings | Algorithms, calculations, parsing |
| Prices, rates, thresholds, quotas | Invariants and safety checks |
| Validation *rules*, decision tables | Validation *engine* and ordering |
| Workflow topology | Effects, guards, transactions |
| Templates, copy, localization strings | Rendering mechanics and escaping |
| Environment settings, endpoints, flags | Config loading, precedence, validation |
| Source definitions for a pipeline | Readers and normalizers |

## Red flags

- Long `if`/`switch` chains over domain keys.
- Domain arrays, price tables, role matrices inside functions.
- The same mapping in several modules or environments.
- Scattered env reads and hardcoded URLs/timeouts.
- Workflow order encoded in nested conditionals.
- Bare rates, limits, or quotas with no named source.
- Templates concatenated inside rendering logic.
- Seed data duplicated in code and database.

## Review checklist

- [ ] Name the knowledge and its owner.
- [ ] Choose the lowest sufficient rung.
- [ ] Check duplication by meaning.
- [ ] Check unknown/missing/default behavior.
- [ ] Preserve or explicitly change behavior.
- [ ] Validate external data.
- [ ] Keep secrets out of config and logs.
- [ ] Avoid a framework for one case.
- [ ] Test every rule row and the default.
- [ ] Remove old copies and dual paths.

## Refactor guardrails

- Pin behavior before changing structure.
- Cover ordering, defaults, unknowns, nulls, duplicates, and errors.
- Move one consumer or rule at a time.
- Keep public interfaces stable or add an adapter.
- Compare old and new on production-shaped inputs.
- Delete the old path after cutover.
- Do not mix a feature change into a refactor.

## Definition of done

- [ ] One authority, a schema/type, and a documented default.
- [ ] Adding an entry no longer edits stable control flow where the domain is open.
- [ ] Processing logic has no branches for specific entries.
- [ ] Behavior parity is verified.
- [ ] Invalid data fails clearly at load/build time.
- [ ] No secret or environment-specific value is committed.
- [ ] The chosen rung is justified; no unnecessary indirection.

Full skill: [SKILL.md](../../data-logic-separation/SKILL.md).
