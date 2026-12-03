# Exercise 2 — Refactor Safely

**Time:** 15–20 minutes. **Groups:** 2–4. **Output:** a target structure, baseline tests,
migration sequence, and explicit behavior decisions.

## Starting code

```python
STATUS_LABELS = {
    "pending": "Awaiting review",
    "approved": "Approved",
    "rejected": "Rejected",
}

def status_text(status: str) -> str:
    if status == "pending":
        return "Awaiting review"
    if status == "approved":
        return "Approved"
    if status == "rejected":
        return "Rejected"
    return "Unknown"

def can_cancel(status: str) -> bool:
    return status in {"pending", "approved"}
```

## Constraints

- The public `status_text(status: str)` signature must stay stable.
- Unknown statuses currently render as `"Unknown"`.
- `can_cancel` currently allows pending and approved.
- Do not change behavior in this exercise.
- The code runs in a Python service; propose tests with pytest.

## Tasks

1. Identify the single authority for status labels and the permission rule.
2. Write the behavior baseline: known labels, unknown label, cancel rules.
3. Propose the target structure, including an adapter if needed.
4. Write a migration sequence from the current code to the target.
5. Name at least one thing that should **not** be extracted.

## Answer key

### Target structure

```python
from enum import Enum
from types import MappingProxyType
from typing import Mapping


class OrderStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


STATUS_LABELS: Mapping[OrderStatus, str] = MappingProxyType(
    {
        OrderStatus.PENDING: "Awaiting review",
        OrderStatus.APPROVED: "Approved",
        OrderStatus.REJECTED: "Rejected",
    }
)

UNKNOWN_LABEL = "Unknown"
CANCELLABLE = frozenset({OrderStatus.PENDING, OrderStatus.APPROVED})


def _parse(status: str) -> OrderStatus | None:
    try:
        return OrderStatus(status)
    except ValueError:
        return None


def status_text(status: str) -> str:
    parsed = _parse(status)
    return UNKNOWN_LABEL if parsed is None else STATUS_LABELS[parsed]


def can_cancel(status: str) -> bool:
    parsed = _parse(status)
    return parsed in CANCELLABLE if parsed is not None else False
```

An enum plus a mapping keeps the label content in one place. A completeness check should
assert every `OrderStatus` has a label. The adapter preserves the old string API and the
unknown fallback.

### Baseline tests

```python
import pytest

@pytest.mark.parametrize(
    ("status", "expected"),
    [
        ("pending", "Awaiting review"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("mystery", "Unknown"),
    ],
)
def test_status_text(status: str, expected: str) -> None:
    assert status_text(status) == expected

@pytest.mark.parametrize(
    ("status", "expected"),
    [("pending", True), ("approved", True), ("rejected", False), ("mystery", False)],
)
def test_can_cancel(status: str, expected: bool) -> None:
    assert can_cancel(status) is expected
```

### Migration sequence

1. Add the enum, mapping, and completeness test alongside the old code.
2. Add `status_text` and `can_cancel` adapters that preserve the string API.
3. Run old/new parity tests for every status plus unknown.
4. Switch callers.
5. Delete `STATUS_LABELS` and the `if` chain.
6. Decide separately whether unknown statuses should remain a fallback or become an error.

### Keep in code

- The public adapter and unknown behavior (until explicitly changed).
- Authorization enforcement and default deny.
- Any future workflow/transaction logic.

## Language variants

- Go: private map, accessor with `(value, ok)`, table tests.
- Rust: enum plus `const` definitions, `Result`/`Option` for unknown.
- Java: enum plus immutable `Map`, `Optional` parsing.
- C#: enum plus `IReadOnlyDictionary`, `TryGetValue`.

Use the language packs in the skill for idiom-specific starting points.

## Debrief

Ask:

- Did the refactor preserve the unknown fallback?
- Is the permission rule data or code? Why?
- What would you need before making unknown statuses an error?
- Which test would catch a missing enum row?
