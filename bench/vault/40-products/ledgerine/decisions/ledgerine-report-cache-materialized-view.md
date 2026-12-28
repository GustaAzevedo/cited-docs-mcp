---
type: adr
scope: ledgerine
status: canonical
summary: "Revenue reports read a materialized view refreshed every 15 minutes, not Redis."
owner: team
updated: 2026-08-31
review_by: 2027-02-28
sources: []
supersedes: []
related: ["[[cache-aside-e-estampida]]", "[[ledgerine-row-level-security]]"]
---

# Decision: materialized view for revenue reports

## Problem

The monthly revenue report scanned 40 million lines and took 11 seconds. Finance opens it about 30 times a day.

## Decision

A materialized view `report_revenue_daily`, one row per account and day:

```sql
REFRESH MATERIALIZED VIEW CONCURRENTLY report_revenue_daily;
```

It runs every 15 minutes and takes 50 seconds. Reports now load in 120 ms. The screen shows "updated at 10:45", which ended the questions about numbers not matching.

## Why not Redis

People filter by any range, customer and currency, so cached answers are almost never reused. Caching rows we can aggregate again beats caching finished answers. The usual pattern in [[cache-aside-e-estampida]] suits lookups by id.

## Watch out

- `CONCURRENTLY` needs a unique index.
- Row-level security does **not** apply to materialized views. Access goes through a wrapper view that filters by account, and direct access is revoked.
