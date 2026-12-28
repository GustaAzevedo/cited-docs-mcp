---
type: source
scope: global
status: canonical
summary: "Which PostgreSQL DDL commands block reads or writes, from the official docs."
owner: team
updated: 2026-04-14
review_by: 2027-04-14
sources: ["https://www.postgresql.org/docs/current/explicit-locking.html"]
supersedes: []
related: ["[[lesson-index-lock-outage]]", "[[migracao-expandir-contrair]]"]
---

# PostgreSQL lock levels for schema changes

A condensed reading of the explicit locking chapter, limited to the commands we actually run.

| Command | Lock | Blocks |
|---|---|---|
| `CREATE INDEX` | SHARE | writes |
| `CREATE INDEX CONCURRENTLY` | SHARE UPDATE EXCLUSIVE | other DDL and vacuum |
| `ALTER TABLE ... ADD COLUMN` | ACCESS EXCLUSIVE | everything, normally for milliseconds |
| `ALTER TABLE ... VALIDATE CONSTRAINT` | SHARE UPDATE EXCLUSIVE | other DDL |

## The queue is the real danger

A short ACCESS EXCLUSIVE request still waits behind any long-running query, and every later query waits behind it. A one-millisecond change can therefore freeze a table for minutes. `SET lock_timeout = '3s'` turns the freeze into a failed migration that can be retried.

## Limits of CONCURRENTLY

It cannot run inside a transaction block, takes longer, and leaves an INVALID index behind when it fails. Drop that index before retrying.

We learned this the hard way: [[lesson-index-lock-outage]].
