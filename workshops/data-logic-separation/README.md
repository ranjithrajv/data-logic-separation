# Data–Logic Separation Skill Workshop Kit

A facilitator-ready kit for teaching engineers how to separate data, rules, workflows, and
configuration from application logic without over-abstracting.

## Audience

- Application engineers and tech leads.
- Platform and DevEx teams standardizing review practices.
- Architecture reviewers and staff engineers.
- Bootcamps and internal engineering academies.

No specific language is required. Exercises use TypeScript/Python by default, with
language-specific starting points in the skill's Go, Rust, Java, and C# packs.

## Formats

| Format | Time | Best for |
| --- | --- | --- |
| Lightning workshop | 90 minutes | Team lunch-and-learn |
| Half-day workshop | 3–4 hours | Deeper refactor and review practice |
| Self-paced study | 2–3 hours | Individuals or distributed teams |

## Learning outcomes

By the end, participants can:

1. Distinguish data, logic, configuration, and policy in an existing codebase.
2. Decide when extraction is justified and when code should stay code.
3. Choose the lowest sufficient representation: constant, typed module, config, database,
   or secret manager.
4. Refactor without changing behavior and prove parity.
5. Review a change and prioritize data/logic risks by impact.
6. Recognize over-extraction, config sprawl, and “rules in YAML” failure modes.

## Materials

| File | Purpose |
| --- | --- |
| [facilitator-guide.md](facilitator-guide.md) | Run of show, talking points, answers, debrief |
| [slides.md](slides.md) | Slide-by-slide outline with speaker notes |
| [handout.md](handout.md) | One-page decision ladder and checklists |
| [assessment.md](assessment.md) | Quiz, answer key, and practical rubric |
| [exercises/01-spot-the-data.md](exercises/01-spot-the-data.md) | Identify data, logic, and duplication |
| [exercises/02-refactor-safely.md](exercises/02-refactor-safely.md) | Plan a behavior-preserving refactor |
| [exercises/03-review-the-pr.md](exercises/03-review-the-pr.md) | Prioritize review findings |

The reference material is the [skill](../../data-logic-separation/SKILL.md) and its
examples. Use the language packs for [Go](../../data-logic-separation/references/language-packs/go.md),
[Rust](../../data-logic-separation/references/language-packs/rust.md),
[Java](../../data-logic-separation/references/language-packs/java.md), and
[C#](../../data-logic-separation/references/language-packs/csharp.md) where relevant.

## Suggested 90-minute agenda

| Time | Segment |
| --- | --- |
| 0–10 | Warm-up: “What is data, what is logic?” |
| 10–25 | Core model: boundary questions and the externalization ladder |
| 25–45 | Exercise 1: spot the data |
| 45–60 | Exercise 2: plan the refactor |
| 60–75 | Exercise 3: review the PR |
| 75–85 | Debrief and patterns |
| 85–90 | Assessment and close |

## Facilitation principles

- Use the participants' codebase where possible; synthetic examples are a fallback.
- Ask “what changes independently?” before “what should be extracted?”
- Reward judgment, not maximal configuration.
- Make behavior parity and review priority explicit.
- Leave time for disagreement; the boundary is a design decision, not a syntax rule.

## License

Workshop content is **CC-BY-SA-4.0**; see [LICENSE](LICENSE). Executable repository code is
**AGPL-3.0-only**; see the repository `LICENSE`.
