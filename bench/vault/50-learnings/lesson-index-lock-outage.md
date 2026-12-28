---
type: learning
scope: ledgerine
status: canonical
summary: "A plain CREATE INDEX on a 90-million-row table blocked invoicing for 23 minutes."
owner: team
updated: 2026-04-13
review_by: 2027-04-13
sources: ["[[source-postgres-lock-levels]]"]
supersedes: []
related: ["[[source-postgres-lock-levels]]", "[[migracao-expandir-contrair]]"]
---

# Lesson: the index that stopped invoicing

## What happened

On 9 April 2026 a migration ran `CREATE INDEX` on `invoice_line`, 90 million rows. It held back every insert for 23 minutes. Nobody could issue an invoice.

## Why review missed it

The migration took 80 ms in staging, where the table has 40 thousand rows. The reviewer saw a one-line change and a green build.

## What made it longer

We cancelled at minute 6, then ran it again believing the first attempt had been stuck. The second try started from zero.

## Changes

- `squawk` lints every migration and rejects an index without `CONCURRENTLY`.
- Migrations set `lock_timeout = '3s'` by default.
- Staging shows the production row count next to each table touched by the pull request.

## Takeaway

Staging tells you if a migration is correct, not if it is safe. Ask "how many rows in production?" on every schema review. Lock details: [[source-postgres-lock-levels]].
