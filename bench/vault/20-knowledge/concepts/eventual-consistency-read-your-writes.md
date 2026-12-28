---
type: concept
scope: global
status: canonical
summary: "Why users see stale data right after saving, and how we route reads to avoid it."
owner: team
updated: 2026-03-22
review_by: 2027-03-22
sources: []
supersedes: []
related: ["[[postgres-connection-pooling]]", "[[transactional-outbox]]"]
---

# Eventual consistency and read-your-writes

Our read replicas lag the primary by 80 ms at the median and by up to 4 s during batch jobs. Nobody minds until a user saves a form, gets redirected and sees the old value.

## The guarantee we want

Not strong consistency everywhere. Just this: a person always sees their own changes. Other people may see them a little later.

## How it works here

After a write, the API sets a cookie `rw_until` with now + 5 seconds. While it is valid, reads from that session go to the primary. Everything else goes to a replica.

## Rejected options

- Waiting for replication on every commit (`synchronous_commit = remote_apply`): added 35 ms to each write.
- Sending the log position to the client and comparing: precise, but every client had to change.

## Where it does not apply

Background workers have no session. A job that must read what was just written should receive the data in the event itself, as in [[transactional-outbox]], or query the primary explicitly.
