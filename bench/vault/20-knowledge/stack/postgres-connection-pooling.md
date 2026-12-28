---
type: stack
scope: global
status: canonical
summary: "PgBouncer in transaction mode: pool sizes and the session features you lose."
owner: team
updated: 2026-05-27
review_by: 2026-11-27
sources: []
supersedes: []
related: ["[[eventual-consistency-read-your-writes]]", "[[ledgerine-row-level-security]]"]
---

# PostgreSQL connection pooling

Each PostgreSQL connection costs a process and roughly 10 MB. With 40 containers opening 20 connections each we hit `max_connections = 500` and new deploys failed to start.

## Setup

PgBouncer sits in front of every primary, `pool_mode = transaction`.

- `default_pool_size = 25` per database and user
- `max_client_conn = 2000`
- application pool: 5 per container
- `server_idle_timeout = 60`

## What breaks in transaction mode

A connection returns to the pool at `COMMIT`, so anything tied to the session leaks or disappears: plain `SET`, advisory session locks, `LISTEN`. Use `SET LOCAL` inside the transaction. This matters a lot for [[ledgerine-row-level-security]].

## Migrations

They bypass the pooler and connect on port 5432, because `CREATE INDEX CONCURRENTLY` and long statements do not belong in a shared pool.

## Symptoms of a starved pool

`cl_waiting` above zero for more than 30 s in `SHOW POOLS`. The usual cause is an HTTP call made while a transaction is open, not a small pool.
