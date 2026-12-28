---
type: outcome
scope: ledgerine
status: canonical
summary: "Row-level security cost 4% on average, after fixing one slow query pattern."
owner: team
updated: 2026-06-15
review_by: 2026-12-15
sources: []
supersedes: []
related: ["[[ledgerine-row-level-security]]"]
---

# Outcome: what row-level security cost us

Measured in May 2026 by replaying one hour of production traffic with and without policies.

## Numbers

- Average query time: +4%.
- p99 on the invoice list: 210 ms to **1.9 s** at first, then 225 ms after the fix.
- Leaks found by the automatic test since launch: 3 tables without a policy, all before production.

## The slow pattern

Policies call `current_setting` for each row when the planner cannot treat it as a constant. Wrapping it in a subquery makes it run once:

```sql
USING (account_id = (SELECT current_setting('app.account_id')::bigint))
```

We also put `account_id` first in 14 composite indexes.

## Human cost

Support engineers were confused by errors in `psql` when no account was set. A small script, `ledger-shell --account 5521`, solved it.

## Verdict

Keep it. See [[ledgerine-row-level-security]] for the original reasoning.
