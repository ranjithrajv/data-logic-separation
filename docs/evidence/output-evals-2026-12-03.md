# Output Eval Results — 2026-12-03

First with-skill vs. without-skill run for `data-logic-separation`.

## Method

- **Cases:** all five output evals in
  [`data-logic-separation/evals/evals.json`](../../data-logic-separation/evals/evals.json).
- **With skill:** a fresh OpenCode general subagent was told to read `SKILL.md` and the
  references/examples it links to, then answer the prompt.
- **Without skill:** a fresh OpenCode general subagent was told to answer from general
  knowledge, with no file access, no skill, and no tools.
- **Output limit:** 450 words per answer.
- **Grading:** each answer was checked against the eval assertions. Binary pass/fail per
  assertion; no partial credit.
- **Environment:** OpenCode general subagents, default model, single run per configuration.
- **Date:** 2026-12-03.

This measures the value of the skill *content*, not trigger activation. It is not a
harness-native skill run.

## Results

| Eval | Case | With skill | Without skill | Notes |
| --- | --- | ---: | ---: | --- |
| 1 | Duplicated pricing + hardcoded URL review | 5/5 | 5/5 | Both prioritized the money rule, chose a typed table, and treated the URL as config. |
| 2 | Python status mapping refactor | 5/5 | 5/5 | Both preserved `"Unknown"` and kept a public adapter; both covered completeness. |
| 3 | Timeout constant vs config vs database | 4/4 | 4/4 | Both chose a named constant, rejected the database, and named promotion triggers. |
| 4 | Workflow effects map | 5/5 (initial 4/5) | 5/5 | Initial with-skill answer identified the second authority but did not explicitly recommend one handler/transaction. After adding that guidance to `SKILL.md`, the re-run passed. Without skill did. |
| 5 | Config duplication + all `process.env` | 5/5 | 5/5 | Both proposed base + overrides, a schema, an allowlist, and fixture tests. |
| **Total** |  | **24/24 (100%)**<br>initial 23/24 | **24/24 (100%)** | No case where with-skill uniquely passed. |

## Qualitative differences

**With skill**

- Used the decision ladder, “rung,” authority, drift risk, and parity vocabulary.
- Separated the pricing change from the URL change into two PRs.
- Consistently prioritized money and duplicated rules over cosmetic extraction.
- Was concise and review-oriented.

**Without skill**

- Also strong; often more detailed on implementation specifics.
- Eval 2 added a compatibility re-export and considered unhashable input.
- Eval 4 explicitly recommended a single reducer returning state and effects inside the
  transaction boundary.
- Eval 5 proposed a resolved-config snapshot test before changing the loader.

## Follow-up re-run

The initial suite exposed one concrete gap: the with-skill answer did not explicitly say to
use one handler that transitions and applies effects inside the transaction boundary. I
added that language to the main skill guidance and re-ran Eval 4 with the current skill. It
passed 5/5.

The revised with-skill total is **24/24**, tying the without-skill baseline. This is useful
evidence of iteration, but it still does not show a pass-rate lift.

## Interpretation

This suite is **saturated** for a capable general model. It does not show a pass-rate lift
from the skill. The skill improved consistency and vocabulary, but the baseline already knew
the core engineering patterns.

The one miss is concrete and fixable: the workflow guidance should state more prominently
that a single handler should transition and apply effects inside one transaction boundary.
That is already in the example, but it was not carried into the with-skill answer.

## Limitations

- Single run per configuration; no statistical significance.
- Grading was not blind; the grader saw which configuration produced each answer.
- The prompts are short and self-contained.
- The “without skill” agent may still benefit from general pretraining on these patterns.
- This does not measure activation, harness compatibility, or real-repository performance.
- Model and harness behavior changes over time; rerun before making strong claims.

## What to do next

1. Add harder evals that discriminate:
   - multi-file repositories with conflicting authorities;
   - over-extraction traps where the correct answer is “keep it in code”;
   - a behavior change hidden inside a refactor;
   - a rule table with an ambiguous order/default;
   - a migration with in-flight consumers;
   - a request to move security policy into editable config.
2. Grade with a blinded judge and multiple runs.
3. Run a harness-native trigger evaluation in Claude Code, OpenCode, and Codex.
4. Add the single-handler/transaction recommendation to the main workflow guidance.

## Evidence status

This is a truthful first result, not a claim of improvement. It is published to make the
quality bar visible and to drive better evals, not to market the skill.
