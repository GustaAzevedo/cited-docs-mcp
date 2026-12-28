---
type: adr
scope: ledgerine
status: canonical
summary: "Invoice numbers come from a locked counter row per series, so there are no gaps."
owner: team
updated: 2026-05-12
review_by: 2027-05-12
sources: []
supersedes: ["[[invoice-numbering-db-sequence]]"]
related: ["[[ledgerine-money-as-integers]]", "[[tax-rounding-rules]]"]
---

# Decision: gapless invoice numbers

## Problem

Tax authorities want consecutive numbers per series. With the previous approach a rolled-back transaction burned a number, and we had to explain 212 holes in one audit.

## Decision

A table `invoice_counter(account_id, series, last_number)`. Issuing does this inside the same transaction as the invoice insert:

```sql
UPDATE invoice_counter SET last_number = last_number + 1
WHERE account_id = $1 AND series = $2
RETURNING last_number;
```

If anything fails, the counter rolls back too.

## Price

The row lock serialises issuing **per account and series**. Throughput is around 180 invoices per second for one series, against thousands before. Our largest account peaks at 40.

## Rules

- Take the number as the last step, after rendering and tax, to hold the lock briefly.
- Drafts have no number.
- A cancelled invoice keeps its number and appears as cancelled. We never reuse one.

Bulk issuing splits accounts between workers, never one series between two.
