---
type: adr
scope: ledgerine
status: canonical
summary: "Tenant isolation in Ledgerine uses PostgreSQL row-level security on a shared schema."
owner: team
updated: 2026-03-09
review_by: 2027-03-09
sources: []
supersedes: []
related: ["[[clinaro-isolamento-por-schema]]", "[[postgres-connection-pooling]]", "[[ledgerine-rls-performance-outcome]]"]
---

# Decision: row-level security in Ledgerine

## Context

About 7,800 accounts, most with under 500 invoices. One schema each would mean 7,800 copies of 60 tables.

## Decision

Shared tables, an `account_id` column everywhere and a policy:

```sql
CREATE POLICY tenant ON invoice
USING (account_id = current_setting('app.account_id')::bigint);
ALTER TABLE invoice FORCE ROW LEVEL SECURITY;
```

`FORCE` matters: without it, the table owner bypasses the policy.

## Setting the account

`SET LOCAL app.account_id = '…'` at the start of each transaction. Plain `SET` would survive on the pooled connection and show one customer the data of the next, as explained in [[postgres-connection-pooling]].

If the setting is missing the query fails. It does not return an empty list, because empty looks normal.

## Safety net

A test creates two accounts and checks every table in the catalog for leaks. A new table without a policy fails CI.

## Compared with Clinaro

They chose the opposite: [[clinaro-isolamento-por-schema]]. Measured cost: [[ledgerine-rls-performance-outcome]].
