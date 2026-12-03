# Refactoring Seams

A seam is the place where old and new implementations can coexist long enough to compare
them. Choose the least machinery that lets you verify parity and roll back.

## Options

| Seam | Use when | Cost / risk |
| --- | --- | --- |
| Extract function or module | The change stays inside one process and has a clear boundary | Low; preserve the public wrapper |
| Adapter or port | You are replacing an implementation behind a stable interface | Low–medium; adapter can leak |
| Branch by abstraction | Old and new implementations must coexist during rollout | Medium; temporary complexity |
| Strangler | Traffic or callers move gradually to the new path | Medium–high; routing and observability |
| Parallel run / shadow | You can call both paths and compare without user-visible effect | Medium; duplicate side effects |
| Feature flag | Operators need a kill switch or gradual rollout | Medium; flag debt |
| Rewrite | The old path cannot be safely instrumented or the boundary is truly absent | High; avoid unless necessary |

## Extract function or module

The smallest seam. Move logic behind a function or module, keep the public interface, and
test the new function directly.

- Preserve the old function as a thin wrapper while callers migrate.
- Do not change parameter order, defaults, or error types in the same step.
- Delete the wrapper only when no callers remain.

## Adapter or port

Define the contract the caller needs, implement it with the old code, then replace the
implementation.

- Keep the adapter narrow; do not expose the old library's entire surface.
- Translate errors at the boundary.
- Test the contract, not the adapter's internal calls.

## Branch by abstraction

Put old and new behind one interface and select between them at runtime.

- Default to the old path until parity is verified.
- Make the switch observable and reversible.
- Remove the branch when the new path is the only path.

## Strangler

Route a growing share of traffic or callers to the new path.

- Start with one low-risk caller or a small percentage.
- Compare outputs or error rates continuously.
- Increase only while the new path is healthy.
- Keep a rollback route until the old path is retired.

## Parallel run and shadow mode

Call both implementations and compare results. Return the old result until parity is
proven.

- Ensure the new path has no user-visible side effects while shadowing.
- Compare normalized outputs, not raw bytes, when nondeterminism exists.
- Log mismatches with enough context to reproduce.
- Watch cost and latency; calling both is not free.

## Feature flags

A flag is a temporary seam, not a permanent architecture.

- Give it an owner, a default, and a removal date.
- Define the kill switch and what happens when the flag service is unavailable.
- Test both states.
- Remove the flag and the losing path after rollout.

## Rewrite versus incremental

A rewrite is justified when the old path cannot be instrumented, the boundary is truly
absent, or incremental change would cost more than a controlled replacement. Even then,
run the old and new systems side by side where possible. "We will test it in production"
is not a parity plan.

## Rollback

- **Code:** revert the commit or disable the flag.
- **Traffic:** shift back to the old path.
- **Data:** keep old columns/rows readable until the compatibility window closes.
- **Consumers:** keep the old contract available for the agreed deprecation period.

A refactor that cannot be rolled back is a release with extra steps.

## Observability

At minimum, track:

- which path served the request;
- parity mismatches and their rate;
- error rate and latency by path;
- volume of traffic on the old path;
- age of temporary flags and adapters.

## Checklist

- [ ] One seam is chosen and named.
- [ ] The old path remains available until parity is proven.
- [ ] The new path is testable without the old path.
- [ ] Outputs are compared on real-shaped inputs.
- [ ] Side effects are not duplicated in shadow mode.
- [ ] The flag or adapter has an owner and removal date.
- [ ] Rollback is tested or explicitly documented.
- [ ] The old path is deleted after cutover.
