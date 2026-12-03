# Facilitator Guide

## Before the session

- Pick one real example from the participants' codebase for the warm-up, if possible.
- Print or share [handout.md](handout.md).
- Open the [skill](../../data-logic-separation/SKILL.md) and the three exercises.
- Decide whether groups will use TypeScript, Python, Go, Rust, Java, or C#.
- Prepare a whiteboard with two columns: **data** and **logic**.

## 90-minute run of show

### 0–10 minutes — Warm-up

Ask participants to classify three things from a familiar system:

- a list of order statuses;
- a tax calculation;
- a 3-second timeout;
- a feature flag;
- a protocol status code.

There is no single answer for every context. The point is to expose the reasoning:
ownership, change cadence, reuse, and whether behavior is involved.

### 10–25 minutes — Core model

Teach:

1. **Data defines what things are; logic defines how things work.**
2. The six questions: independent change, ownership, reuse, management, comprehension,
   change shape.
3. The externalization ladder: inline, named constant, typed module, config, database,
   external config service. Secrets are orthogonal.
4. The two failure modes: hardcoding and over-externalization.
5. “Lowest sufficient rung,” not “maximal configuration.”

Use the whiteboard to compare a price table and a price formula:
- rates move to data;
- multiplication, rounding, and currency rules stay in code.

### 25–45 minutes — Exercise 1: spot the data

Groups read [exercises/01-spot-the-data.md](exercises/01-spot-the-data.md). They mark:

- data vs logic;
- duplicated meanings;
- unknown-key behavior;
- likely owner;
- a candidate rung.

Debrief by asking each group for one finding and one thing they would **not** extract.
Push back on “move everything to config.”

### 45–60 minutes — Exercise 2: plan the refactor

Groups use [exercises/02-refactor-safely.md](exercises/02-refactor-safely.md). They produce:

- the behavior baseline;
- the target structure;
- the migration sequence;
- the tests/parity checks.

Emphasize that the old `"Unknown"` fallback must be preserved or explicitly changed as a
product decision. Ask groups to name the public interface and whether an adapter is needed.

### 60–75 minutes — Exercise 3: review the PR

Groups review [exercises/03-review-the-pr.md](exercises/03-review-the-pr.md). They rank
findings by drift risk and blast radius, then write comments in the skill's format:

```text
[severity] location — knowledge at issue
Why: ...
Target: rung + representation
Move: ...
```

Debrief: which finding is a blocker, which is a follow-up, and which is a non-finding?

### 75–85 minutes — Patterns and anti-patterns

Summarize:

- typed module for static reference data;
- config for deployment values;
- database/admin surface for runtime ownership;
- decision table for policy with fixed columns;
- workflow topology as data, effects as code;
- behavior parity before cleanup.

Call out anti-patterns:

- config sprawl;
- YAML with arbitrary expressions;
- rules engine for one rule;
- one global mutable map;
- “data-driven” with no schema;
- dual sources of truth;
- mixing a behavior change into a refactor.

### 85–90 minutes — Assessment and close

Use [assessment.md](assessment.md) as an exit ticket. Ask each participant to write:

- one thing they will extract;
- one thing they will deliberately keep in code;
- one review question they will ask next week.

## Half-day extension

Add:

- a live refactor of a small real module;
- a language-specific breakout using the Go/Rust/Java/C# packs;
- a review clinic with real PRs;
- a 20-minute team policy discussion: what belongs in config, what belongs in the database,
  and who owns each.

## Common misconceptions

| Misconception | Correction |
| --- | --- |
| “All constants are data.” | Structural and protocol constants stay in code. Extract when ownership or change cadence differs. |
| “Config is always better.” | Config adds a deployment contract, validation, and failure modes. Use the lowest sufficient rung. |
| “Data-driven means JSON.” | A typed module is often better. Data-driven means the engine is independent of the dataset. |
| “We need a rules engine.” | A fixed-column decision table is usually enough. A DSL is a product investment. |
| “If it is in YAML, it is data.” | YAML with expressions or scripts is untyped code. |
| “Refactor and fix the bug together.” | Split behavior changes from structural changes. |
| “The unknown key should just default.” | Make unknown behavior explicit and tested. |
| “More abstraction means better architecture.” | Abstraction has a cost; justify it with a second consumer or owner. |

## Debrief questions

- Which finding had the largest blast radius?
- Which extraction would you defer, and why?
- Where did “lowest sufficient rung” change your answer?
- What would you need to know before changing unknown-key behavior?
- What test would make the refactor safe?
- Who owns the data after extraction?

## Facilitation notes

- Do not let the group turn the exercise into a syntax debate; focus on change axes.
- If a group proposes a framework for one case, ask what second case justifies it.
- If a group proposes a database for a static list, ask who operates it and who edits it.
- If a group proposes keeping everything in code, ask what happens when the next entry
  arrives and who owns it.
- Reward explicit unknowns and documented behavior over confident guesses.
