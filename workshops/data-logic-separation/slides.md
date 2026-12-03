# Slide Outline

A 20-slide deck outline. Each slide has a title, key points, and a speaker note.

## 1. Title

**Data–Logic Separation**

Teaching engineers to distinguish what things are from how things work.

> Note: This is a judgment workshop, not a campaign for more configuration.

## 2. Two failure modes

- Hardcoding domain knowledge in logic.
- Turning simple code into a configuration system.

> Note: Both increase the cost of change. The goal is a boundary, not maximal abstraction.

## 3. Core principle

**Code defines how things work. Data defines what things are.**

> Note: Some data is structural: workflow states, schema fields, template placeholders.

## 4. What counts as data?

- Catalogs, statuses, roles, mappings.
- Prices, rates, thresholds, entitlements.
- Rule content, workflows, templates, copy.
- Environment settings and source definitions.

> Note: Ask participants for one example from their own codebase.

## 5. What stays logic?

- Algorithms, calculations, parsing.
- Control flow and error handling.
- Invariants and security enforcement.
- Transactions, retries, side effects.
- Protocol constants.

> Note: “Calculation stays code; rates move to data” is the key distinction.

## 6. The six questions

1. Does it change independently?
2. Who owns it?
3. Is it reused?
4. Does it need validation, audit, or runtime updates?
5. Would separating it improve comprehension?
6. Does adding an entry require editing stable control flow?

> Note: A “no” to all is a reason to keep it in code.

## 7. The externalization ladder

- Inline literal
- Named constant
- Typed data module
- Config file / environment
- Database / admin surface
- External config service

> Note: Choose the lowest rung that satisfies the reason to change. Secrets are separate.

## 8. Two examples

A price table vs a price formula.

A status label table vs a status validation rule.

> Note: Ask which part is data in each.

## 9. Single source of truth

- One authority.
- Generate the copies.
- Duplicate by meaning, not by text.
- Tests are not a second rule table.

> Note: Code + database + docs maintained by hand is the classic drift trap.

## 10. Conditional chains → lookup tables

Show a tier `if` chain and a typed pricing table.

> Note: Keep arithmetic, rounding, and unknown-key behavior in code/explicit.

## 11. Duplicated mappings → one definition

Show `STATUS_LABELS` plus an `if/elif` chain.

> Note: Preserve the old unknown fallback or change it as a product decision.

## 12. Workflows as data

- States, transitions, terminal states.
- Effects stay code.
- Validate the graph and effect names.
- One handler applies transition + effect in the transaction.

> Note: A separate effects map is a second authority.

## 13. Decision tables

- Fixed condition columns.
- Explicit order and default.
- Named actions.
- Validate ids/ranges and test overlaps.

> Note: A short stable `if` may still be clearer than a table.

## 14. Configuration boundaries

- Named constant → typed module → config → database → secret manager.
- Deployment-specific vs runtime-owned.
- Config is a contract: schema, precedence, defaults, validation.

> Note: Do not put business rules in environment variables.

## 15. Behavior parity

- A refactor changes structure, not observable behavior.
- Capture the baseline first.
- Compare old and new.
- Split behavior changes out.

> Note: “Tests pass” is not parity if they do not cover the behavior.

## 16. Exercise 1

Spot the data.

> Note: 20 minutes; groups mark data, logic, duplication, owner, rung.

## 17. Exercise 2

Plan the refactor.

> Note: 15 minutes; baseline, target, migration, tests.

## 18. Exercise 3

Review the PR.

> Note: 15 minutes; severity, blast radius, comment format.

## 19. Review heuristics

- Prioritize by drift risk × blast radius.
- “Hardcoded” is not a finding; name the change axis.
- Do not flag protocol constants or test fixtures.
- Do not demand a database for a static list.

> Note: Review for change risk, not architectural purity.

## 20. Close

- One thing to extract.
- One thing to keep in code.
- One question to ask next week.

> Note: Leave the handout and skill link with participants.
