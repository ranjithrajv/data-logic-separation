# Expand / Contract

Expand/contract makes a breaking change in safe, deployable steps. Old and new code and
data coexist during a compatibility window.

## Phases

### 1. Expand

Add the new structure without removing the old.

- New nullable column or new table.
- New code writes both representations.
- Old readers continue to read the old representation.
- No destructive constraint yet.
- Deploy the expand migration before code that needs it.

### 2. Dual write

Deploy code that writes old and new.

- Define write order and failure behavior.
- Make retries idempotent.
- Log mismatches, not secrets.
- Keep reads on the old representation until the new data is trustworthy.

### 3. Backfill

Copy or transform existing data.

- Batched, idempotent, resumable.
- Checkpointed and observable.
- Throttled to protect production.
- Validated on a sample before completion.

### 4. Switch reads

Move readers to the new representation.

- Compare old and new results where possible.
- Canary one caller, tenant, or percentage.
- Keep the old read path until the new one is stable.

### 5. Stop writing old

Keep the old representation readable for the compatibility window.

- Remove old writes after all writers are upgraded.
- Verify no old code remains in deploy history or long-running jobs.

### 6. Contract

Remove the old structure.

- Confirm no deployed code, consumer, report, or job reads it.
- Drop columns/tables, remove old fields from APIs/events, delete old code.
- Schedule and complete the cleanup; do not leave it indefinitely.

## Schema examples

### Rename a column

```sql
-- Expand
ALTER TABLE orders ADD COLUMN customer_ref TEXT;

-- Backfill in batches outside this migration
UPDATE orders SET customer_ref = customer_id WHERE customer_ref IS NULL;

-- Code writes both, reads the new one
-- Contract, after the compatibility window
ALTER TABLE orders DROP COLUMN customer_id;
```

Do not rename in place on a live table. Add, backfill, switch, then remove.

### Add a NOT NULL constraint

```sql
-- Expand: nullable
ALTER TABLE orders ADD COLUMN status TEXT;

-- Backfill values in batches
-- Validate no nulls remain
ALTER TABLE orders ALTER COLUMN status SET NOT NULL;
```

The constraint comes after the data is valid, not before.

## API compatibility

- Add optional fields; do not rename or repurpose a field in place.
- Keep old fields readable during deprecation.
- Version the API or event when consumers cannot upgrade together.
- Make consumers tolerant of unknown fields.
- Publish a deprecation date and a migration guide.
- Test old consumer against new producer and new consumer against old producer.

## Event and queue compatibility

- Version the payload or add optional fields.
- Keep old consumers able to ignore unknown fields.
- Handle duplicate delivery and retries idempotently.
- Drain in-flight messages before removing a field.
- Do not assume all consumers deploy at once.

## Compatibility matrix

| Old code | New code | Must hold |
| --- | --- | --- |
| Reads old schema | Reads new schema | Both work during rollout |
| New code | Old schema | Missing fields are tolerated or feature-gated |
| Old consumer | New event | Unknown fields ignored; old fields present |
| New consumer | Old event | Old fields still available |
| Retry after deploy | Either schema | Operation is idempotent |

## Anti-patterns

- Expand, backfill, and contract in one deploy.
- Dropping a column while old code still selects it.
- Adding `NOT NULL` before backfilling.
- Renaming an API field in place.
- Assuming a rolling deploy is atomic.
- Ignoring cached or derived copies.
- Leaving dual writes forever.
- Deleting the old path without a compatibility window.

## Checklist

- [ ] Expand is additive and backward compatible.
- [ ] Dual write has a source of truth and failure behavior.
- [ ] Backfill is batched, idempotent, and checkpointed.
- [ ] Reads switch only after validation.
- [ ] Old writes stop before contract.
- [ ] Contract is scheduled and completed.
- [ ] API/event consumers have a compatibility window.
- [ ] Rollback remains possible at every phase.
