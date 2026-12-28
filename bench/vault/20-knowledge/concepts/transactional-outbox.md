---
type: concept
scope: global
status: canonical
summary: "Write the event in the same transaction as the data, then publish it from a table."
owner: team
updated: 2026-04-29
review_by: 2027-04-29
sources: []
supersedes: []
related: ["[[mensageria-sqs-padrao]]", "[[idempotencia-em-apis]]"]
---

# Transactional outbox

Saving an order and publishing `order.created` are two systems. If the process dies between them, we have an order nobody hears about, or an event for an order that was rolled back.

## Pattern

Insert the event into an `outbox` table inside the business transaction. A relay process reads unpublished rows, sends them to the broker and marks them as sent.

```sql
SELECT id, topic, payload FROM outbox
WHERE sent_at IS NULL ORDER BY id
LIMIT 200 FOR UPDATE SKIP LOCKED;
```

## Facts about our relay

- Polls every 500 ms, 200 rows per batch.
- Sent rows are deleted after 7 days by a nightly job.
- Alert when the oldest unsent row is older than 60 seconds.

## What it does not give

Exactly-once delivery. The relay can crash after sending and before marking, so the same event may go out twice. Consumers must deduplicate, see [[idempotencia-em-apis]].

The broker itself is described in [[mensageria-sqs-padrao]].
