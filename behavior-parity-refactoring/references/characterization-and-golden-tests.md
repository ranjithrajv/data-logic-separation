# Characterization and Golden Tests

Characterization tests document what code does today. They are the safety net for a
refactor when the existing tests do not cover the behavior you are about to move.

They are not a specification of what the code *should* do. If current behavior is wrong,
record it and get an explicit decision before changing it.

## When to use

- Legacy code with thin or no tests.
- A function whose output is complex: reports, exports, pricing, parsing, formatting.
- A refactor that moves logic across modules or languages.
- A replacement implementation that must match an old one.
- A migration where old and new paths will run side by side.

## Workflow

1. **Pick one behavior surface.** A function's return value, an HTTP response, a file
   output, a sequence of calls, or a database side effect.
2. **Collect real inputs.** Use fixtures, production-shaped samples, edge cases, and
   malformed inputs. Remove or redact personal data and secrets.
3. **Run the current implementation.** Capture output exactly as callers see it.
4. **Normalize only what is genuinely volatile.** Timestamps, generated IDs, temp paths,
   and irrelevant ordering make good normalizers; error messages and status codes usually
   do not.
5. **Store the result as a golden/approval file or inline fixture.** Keep it readable and
   reviewable.
6. **Assert against it.** The test fails when behavior changes.
7. **Review the diff.** A changed golden file is a behavior change; approve it explicitly.

## Golden-file rules

- One scenario per file or clearly labeled section; avoid one giant snapshot.
- Keep fixtures small enough to review.
- Normalize nondeterminism at the boundary, not by weakening assertions.
- Include error paths and empty/unknown inputs.
- Do not include secrets, tokens, personal data, or unstable machine paths.
- Store the input next to the expected output when the input is not obvious.
- Regenerate only after reviewing why the output changed.

## Normalization checklist

| Volatile | Normalize how |
| --- | --- |
| Timestamps | Freeze the clock or replace with `<timestamp>` |
| Generated IDs | Deterministic seed or replace with `<id>` |
| Temp paths | Replace with `<tmp>` |
| Map/object order | Sort keys before serializing |
| Floating point | Compare with tolerance or fixed decimal places |
| Locale/timezone | Pin locale and timezone in the test |
| Network latency | Fake the clock or assert ranges |
| Randomness | Seed it; never assert on unseeded output |

Do not normalize away the behavior you are trying to protect. If callers depend on an
error message, keep it in the golden output.

## Approval workflow

1. Run the test; it writes a `received` output and fails on first use.
2. Compare `received` with `approved` manually.
3. If the difference is only the intended structural change, approve it.
4. If the difference is unexpected, stop and investigate before approving.
5. Commit the approved fixture with the refactor.

A golden file approved without review is just a snapshot of a bug.

## Test-type selection

| Situation | Use |
| --- | --- |
| Pure function | Table tests, property tests, golden values |
| Serializer/formatter | Golden output with normalized fields |
| Parser | Fixture corpus, malformed inputs, round-trip tests |
| HTTP handler | Contract test plus golden response body |
| CLI | Golden stdout/stderr and exit code |
| Database write | Transactional test plus row snapshot |
| Event producer | Golden event payload and ordering assertions |

## Pitfalls

- **Baking in a bug.** Characterization preserves current behavior; it does not bless it.
  Record known bugs and get a decision.
- **Over-broad snapshots.** A 5,000-line snapshot is not reviewable. Split by scenario.
- **Flaky goldens.** Normalize time, IDs, ordering, and locale.
- **Tautological tests.** Do not generate the expected output from the new implementation
  you are testing; capture it from the old one or specify it independently.
- **Secret leakage.** Scrub fixtures before committing.
- **Testing implementation details.** Assert the contract callers see, not private calls
  unless the calls themselves are the behavior.
- **Ignoring side effects.** If the function writes, sends, or mutates, capture that too.

## Minimal example

```python
def test_invoice_total_matches_current_behavior(tmp_path):
    invoice = load_fixture("invoices/legacy_case_17.json")
    result = calculate_invoice(invoice)
    assert result == load_golden("invoices/legacy_case_17.expected.json")
```

The important parts are the real-shaped fixture, the golden output, and the review of any
diff. The test framework is secondary.

## Checklist

- [ ] The behavior surface and caller-visible contract are named.
- [ ] Inputs cover normal, boundary, empty, unknown, and error cases.
- [ ] Volatile fields are normalized deliberately.
- [ ] Secrets and personal data are removed.
- [ ] A changed golden output is treated as a behavior change.
- [ ] The golden file is committed with the refactor.
- [ ] Known bugs are recorded, not silently preserved or fixed.
