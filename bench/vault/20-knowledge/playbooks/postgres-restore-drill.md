---
type: playbook
scope: global
status: canonical
summary: "Monthly drill to restore PostgreSQL from backup, with target times and checks."
owner: team
updated: 2026-08-28
review_by: 2026-11-28
sources: []
supersedes: []
related: ["[[rollback-de-migracao]]", "[[incident-response-severity]]"]
---

# PostgreSQL restore drill

A backup nobody restored is a hope. On the first Tuesday of each month, the on-call restores one production database, picked in turn.

## Targets

- Data loss (RPO): at most 5 minutes, thanks to continuous WAL archiving.
- Time to recover (RTO): 60 minutes. The last drill took 41 for a 380 GB database.

## Procedure

1. Create a new instance from the point in time: `make pg-restore DB=ledgerine AT="2026-08-04T10:15:00Z"`.
2. Never restore on top of the running instance.
3. Run `scripts/verify-restore.sql`: row counts for the 10 largest tables, newest `updated_at`, and constraint validation.
4. Connect a staging copy of the app and open three known records.
5. Write the elapsed time in the drill sheet and destroy the instance the same day, since it holds real data.

## Common failures

An expired encryption key grant (twice), and a disk too small to replay the logs. Ask for 1.3 times the source size.

Using this to recover damaged rows is described in [[rollback-de-migracao]].
