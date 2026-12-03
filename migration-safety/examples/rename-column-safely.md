# Rename a Column Safely

Renaming a column in place breaks old code during a rolling deploy. Use expand/contract.

## Before

```sql
CREATE TABLE orders (
  id          BIGSERIAL PRIMARY KEY,
  customer_id TEXT NOT NULL,
  total_cents INTEGER NOT NULL
);
```

```ts
await db.query(
  "INSERT INTO orders (customer_id, total_cents) VALUES ($1, $2)",
  [order.customerId, order.totalCents],
);
```

The application reads `customer_id` directly everywhere. A rename to `customer_ref` would
break old code as soon as the migration runs.

## Phase 1 — Expand

```sql
ALTER TABLE orders ADD COLUMN customer_ref TEXT;
```

Deploy code that writes both columns and still reads the old one.

```ts
await db.query(
  `INSERT INTO orders (customer_id, customer_ref, total_cents)
   VALUES ($1, $1, $2)`,
  [order.customerId, order.totalCents],
);
```

Old code continues to work because `customer_id` is still present.

## Phase 2 — Backfill

```sql
UPDATE orders
SET customer_ref = customer_id
WHERE id > :last_id
  AND id <= :batch_end
  AND customer_ref IS NULL;
```

Run in batches with a checkpoint. Validate:

```sql
SELECT count(*) FROM orders WHERE customer_ref IS NULL;
SELECT count(*) FROM orders WHERE customer_ref <> customer_id;
```

Both should be zero before switching reads.

## Phase 3 — Switch reads

Deploy code that reads `customer_ref`. Keep writing both columns during the compatibility
window.

```ts
const row = await db.one(
  "SELECT customer_ref, total_cents FROM orders WHERE id = $1",
  [id],
);
```

Canary one service or tenant first. Compare results with the old read path.

## Phase 4 — Stop writing old

After every writer uses the new column and no old code is deployed:

```sql
-- Keep the old column readable for the agreed window
-- Remove dual writes in code
```

Check long-running jobs, workers, reports, exports, and cached copies before removing the
old column.

## Phase 5 — Contract

```sql
ALTER TABLE orders DROP COLUMN customer_id;
```

Only after:

- no deployed code reads or writes `customer_id`;
- in-flight jobs have drained;
- derived stores are rebuilt;
- the compatibility window has passed;
- a backup/restore path exists.

## Rollback at each phase

| Phase | Rollback |
| --- | --- |
| Expand | Drop the new column or leave it unused |
| Dual write | Disable new writes; old column still correct |
| Backfill | Stop the job; old column unchanged |
| Switch reads | Route reads back to the old column |
| Stop writing old | Re-enable dual writes |
| Contract | One-way; require backup/restore or forward fix |

The contract phase is the one-way door. Delay it until the evidence is clear.

## What not to do

- Rename the column in place in one migration.
- Drop `customer_id` while old code still selects it.
- Run the backfill in one transaction.
- Switch reads before verifying no nulls or mismatches.
- Forget reports, exports, caches, or analytics that copy the column.
- Leave both columns and dual writes forever.

The migration is done when the old column is gone, the new column is the only
representation, and every consumer has been verified.
