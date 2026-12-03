# Backfill and Rollback

A backfill is a production workload. Treat it with the same care as a deploy: bounded,
observable, resumable, and reversible.

## Backfill design

- **Batch by a stable key** (primary key, time range, tenant) rather than offset pagination
  on a changing table.
- **Idempotent writes** — rerunning a batch must not duplicate or corrupt data.
- **Checkpoint** after each batch; store the last processed key and counts.
- **Resumable** — restart from the checkpoint, not from zero.
- **Throttled** — cap rows/second or sleep between batches to protect latency and
  replication.
- **Observable** — log processed, skipped, failed, and remaining counts; emit metrics.
- **Validated** — compare a sample before/after; check nulls, uniqueness, references.
- **Stoppable** — define error-rate, lag, lock, and mismatch thresholds.

## Example shape

```sql
-- One batch, driven by a checkpoint
UPDATE orders
SET customer_ref = customer_id
WHERE id > :last_id
  AND id <= :batch_end
  AND customer_ref IS NULL;
```

The application records `last_id` after the batch commits. The next run starts there.

## Backfill anti-patterns

- One transaction over the whole table.
- Offset pagination while rows are being inserted/deleted.
- No checkpoint; restart from zero after a failure.
- Unbounded parallelism that saturates the database.
- Writing derived data without a way to rebuild it.
- Logging row contents that contain PII or secrets.
- Declaring success because the job finished, without integrity checks.
- Leaving the backfill code and old columns forever.

## Dual-write consistency

- Define which store is authoritative during the transition.
- Specify write order and what happens if the second write fails.
- Retry idempotently; use a dedupe key if needed.
- Reconcile periodically; log mismatch counts, not raw PII.
- Stop dual writes after cutover.

## Rollback plan

### Code

- Keep the previous deployable version compatible with the expanded schema.
- Disable the feature flag or route traffic back.
- Verify the old version can read the expanded data.

### Schema

- Prefer additive changes and forward fixes.
- If a down migration exists, test it on production-shaped data.
- Dropping a column is a one-way door; do it only in the contract phase.

### Data

- Keep old columns/rows readable until the compatibility window closes.
- Do not overwrite the only copy of data without a backup.
- Test restore, not just backup.
- For derived stores, define how to rebuild from the source of truth.

### In-flight work

- Old workers must drain or be safely replayable.
- Queues may contain old and new payloads.
- Retries may arrive after the deploy; operations must be idempotent.
- Long-running jobs may straddle the migration; version their input.

## Incident stop conditions

Stop or roll back when:

- error rate exceeds the agreed threshold;
- replication lag or lock waits threaten availability;
- mismatch counts exceed the tolerance;
- a consumer cannot read the new representation;
- rollback would no longer be possible.

Have the stop condition and owner written before starting.

## Verification

- Row counts before/after.
- Null rate and uniqueness.
- Referential integrity.
- Sample comparison old vs new.
- Consumer error rate and latency.
- Derived stores/search indexes reconciled.
- Old path still works during the window.

## Checklist

- [ ] Batches use a stable key and are idempotent.
- [ ] Checkpoints and resumability are implemented.
- [ ] Throttling and stop conditions are defined.
- [ ] Metrics cover processed, failed, remaining, lag, and mismatches.
- [ ] PII and secrets are excluded from logs and fixtures.
- [ ] Dual-write authority and reconciliation are explicit.
- [ ] Rollback covers code, schema, data, and in-flight work.
- [ ] Restore and down migration are tested where applicable.
- [ ] Integrity checks run before declaring success.
