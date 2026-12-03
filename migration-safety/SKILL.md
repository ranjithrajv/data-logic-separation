---
name: migration-safety
description: Use when changing database schemas, data, APIs, events, queues, or stateful workflows in production. Covers expand/contract, backfills, dual reads and writes, compatibility windows, rollout, observability, and rollback. Do not use for greenfield changes with no existing state or consumers.
license: CC-BY-SA-4.0
compatibility: Portable Agent Skill; no scripts, network access, credentials, or tool permissions required.
metadata:
  version: "1.0.0"
---

# Migration Safety

**A migration is a compatibility problem across old and new code, data, and consumers.**

Schema changes, API changes, event changes, and data backfills are not atomic with a
deployment. During rollout, old code and new code coexist. Design for that overlap, not for
the moment when everything is upgraded.

## When to use

- Renaming, splitting, or removing a database column or table.
- Changing a data type, constraint, default, or index on a live table.
- Backfilling or transforming existing rows.
- Changing an API request/response shape or an event payload.
- Moving a queue, cache, or stateful workflow between implementations.
- Changing behavior for in-flight jobs or long-running workflows.

**Do not use** for greenfield code with no existing state, consumers, or deployed version.
Use a normal design workflow there.

## Map the state and consumers

Before writing SQL or code:

- Which tables, columns, indexes, and rows are involved?
- Which services read and write them?
- Which APIs, events, queues, reports, dashboards, and exports consume the data?
- Which jobs are in flight, retrying, or scheduled?
- Which caches or derived stores copy the data?
- What is the rollback path if the new version is wrong?
- Who owns the data and approves the change?

A migration that only considers the primary database is incomplete.

## Expand / contract

The default safe sequence:

1. **Expand** — add the new structure without removing the old one. New columns are
   nullable or have safe defaults; new tables are additive.
2. **Dual write** — deploy code that writes both old and new representations. Reads still
   use the old representation until the new one is trustworthy.
3. **Backfill** — copy/transform existing data in bounded, idempotent, resumable batches.
4. **Switch reads** — move readers to the new representation. Compare old and new where
   possible.
5. **Stop writing old** — keep it readable for the compatibility window.
6. **Contract** — drop the old structure only after no deployed code or consumer needs it.

Each phase is a separate deploy. Do not combine expand, backfill, and contract in one
release on a live system.

## Compatibility matrix

| Situation | Must work |
| --- | --- |
| Old code + new schema | Old code ignores additive fields; old reads still work |
| New code + old schema | New code tolerates missing fields; feature is gated |
| Mixed old/new during rollout | Both representations are readable/writable |
| In-flight messages/jobs | Old and new consumers can process them |
| Retries after deploy | Operations are idempotent |
| Rollback | Old code can still read the expanded schema |

If any cell fails, the migration is not ready.

## Backfills

- Batch by primary key or time range; do not update the whole table in one transaction.
- Make each batch idempotent and resumable.
- Checkpoint progress; log counts and failures.
- Throttle to protect production latency and replication.
- Avoid long locks and full-table rewrites where possible.
- Validate a sample before and after.
- Stop conditions: error rate, lag, lock waits, mismatch count.
- Never backfill secrets or PII into logs.

## Dual reads and writes

- Define the source of truth during the transition.
- Specify write order and conflict resolution.
- Reconcile mismatches; do not let two authorities drift silently.
- Make retries idempotent.
- Remove the dual path after cutover.

Dual write is a temporary consistency mechanism, not a permanent architecture.

## API and event compatibility

- Add fields as optional; do not rename or repurpose a field in place.
- Keep old fields readable for the deprecation window.
- Version events or payloads when consumers cannot upgrade atomically.
- Make consumers tolerant of unknown fields.
- Publish a deprecation date and migration guide.
- Test old consumer against new producer and new consumer against old producer.

## Rollback

- **Code:** deploy the previous version; keep it compatible with the expanded schema.
- **Schema:** prefer additive changes and forward fixes; a down migration must be tested.
- **Data:** keep old columns/rows readable until the window closes.
- **Traffic:** shift back or disable the feature flag.
- **Backups:** test restore, not just backup.
- **In-flight work:** ensure old workers can drain or be safely replayed.

A migration that cannot be rolled back is a release with extra steps.

## Data integrity and privacy

- Add constraints after validating existing data.
- Treat PII as a migration risk: classification, access, retention, and redaction.
- Do not copy production PII into fixtures.
- Verify row counts, null rates, uniqueness, and referential integrity.
- Reconcile derived stores, caches, search indexes, and analytics.

## Testing and rollout

- Run the migration on a production-shaped copy.
- Test old code + new schema, new code + old schema, and mixed rollout.
- Use a canary or one low-risk tenant first.
- Watch error rate, latency, replication lag, lock waits, and data mismatch.
- Have a stop condition and a rollback trigger.
- Do not declare success from "migration ran" alone; verify data and consumers.

## Guardrails

- **Do not drop or rename a column in the same deploy that stops using it.**
- **Do not run unbounded backfills** in one transaction or without checkpoints.
- **Do not assume a rolling deploy is atomic.**
- **Do not leave dual writes or dual reads forever.**
- **Do not add a NOT NULL constraint before backfilling and validating.**
- **Do not ignore in-flight jobs, queues, retries, and caches.**
- **Do not test rollback for the first time during an incident.**
- **Do not put PII in migration logs or fixtures.**

## Checklists

### Design

- [ ] State, consumers, and owners are mapped.
- [ ] Expand/contract phases are separate deploys.
- [ ] Old/new compatibility matrix is complete.
- [ ] Backfill is batched, idempotent, resumable, and observable.
- [ ] Rollback path is defined and tested.
- [ ] PII and derived stores are handled.

### Before deploy

- [ ] Migration ran on production-shaped data.
- [ ] Old code + new schema and new code + old schema are tested.
- [ ] In-flight jobs and messages are covered.
- [ ] Metrics, alerts, and stop conditions exist.
- [ ] Backup/restore is verified.

### After deploy

- [ ] Row counts and integrity checks match expectations.
- [ ] Error rate, latency, replication lag, and locks are normal.
- [ ] Consumers are reading the new representation.
- [ ] Old paths have a removal date.
- [ ] The contract phase is scheduled, not forgotten.

## Output contract

```text
State and consumers: what exists and who depends on it.
Phases: expand, dual write, backfill, switch, contract.
Compatibility: old/new matrix and rollout assumptions.
Backfill: batching, idempotency, checkpoints, stop conditions.
Rollback: code, schema, data, traffic, in-flight work.
Verification: integrity checks, metrics, and canary plan.
```

## Definition of done

- [ ] Every phase is deployable and reversible within its window.
- [ ] Old and new code can coexist during rollout.
- [ ] Backfill is bounded, resumable, and observable.
- [ ] Dual writes/reads have a source of truth and a removal plan.
- [ ] The contract phase is complete; old structure is gone.
- [ ] Data integrity and PII checks pass.
- [ ] Rollback was tested or explicitly documented with its limits.

## Reference map

| Read | When |
| --- | --- |
| [references/expand-contract.md](references/expand-contract.md) | You are planning schema, API, or event compatibility |
| [references/backfill-and-rollback.md](references/backfill-and-rollback.md) | You are designing a backfill or recovery plan |
| [examples/rename-column-safely.md](examples/rename-column-safely.md) | A worked column rename across deploys |
