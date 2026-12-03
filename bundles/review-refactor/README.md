# Review + Refactor Bundle

An orchestration bundle that chains detection, prioritization, behavior parity, and review.
It is not a new skill; it composes the existing skills.

## When to use

- A PR mixes hardcoded data, rules, and configuration with a refactor.
- A legacy module needs extraction but has thin tests.
- A change touches money, permissions, workflows, or configuration.
- A team wants one workflow from “what is wrong?” to “how do we prove the fix is safe?”

## Chain

1. **Detect and prioritize** — `data-logic-separation` and its code-review checklist.
2. **Decide the representation** — `data-logic-separation` ladder, or `config-boundary`
   when the value is configuration.
3. **Capture behavior** — `behavior-parity-refactoring` baseline and test strategy.
4. **Handle state** — `migration-safety` when the change touches schemas, data, APIs,
   events, or in-flight workflows.
5. **Refactor incrementally** — one seam, one consumer, parity before cleanup.
6. **Review and close** — severity by drift risk × blast radius, old path removed, tests
   and docs updated.

## Artifacts

| Artifact | Purpose |
| --- | --- |
| [prompts.md](prompts.md) | Copy-paste prompts for each stage |
| [checklist.md](checklist.md) | Combined detection, parity, and review checklist |
| [example.md](example.md) | A worked review-and-refactor walkthrough |

## Output

A complete run produces:

- prioritized findings with location, impact, and target representation;
- a baseline/parity plan;
- a migration sequence when stateful;
- a reviewable diff with old paths removed;
- a verification report: tests, parity evidence, rollback, deferred follow-ups.

## Guardrails

- Do not start editing before the behavior baseline exists.
- Do not mix a behavior change into the structural refactor.
- Do not add a database or config service for a static list with no owner.
- Do not leave dual writes, flags, or adapters without an owner and removal date.
- Do not claim parity from “tests pass” if the tests do not cover the moved behavior.

## License

Bundle content is **CC-BY-SA-4.0**; see [LICENSE](LICENSE). Executable repository code is
**AGPL-3.0-only**; see the repository `LICENSE`.
