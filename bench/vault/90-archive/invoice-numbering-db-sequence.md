---
type: adr
scope: ledgerine
status: superseded
summary: "Invoice numbers come from a PostgreSQL sequence; gaps are accepted."
owner: team
updated: 2025-05-26
review_by: 2026-05-26
sources: []
supersedes: []
related: ["[[ledgerine-money-as-integers]]"]
---

# Decision: invoice numbers from a sequence

> Superseded by [[invoice-numbering-gapless-counter]].

## Decision

Each series has a PostgreSQL `SEQUENCE`, and the number is a column default: `nextval('invoice_a_seq')`.

## Why

- No locks. Many invoices can be issued at once, thousands per second.
- Nothing to write or test, the database does it.
- Numbers are unique, which is what the interface needs.

## Known gap behaviour

`nextval` is not undone when a transaction rolls back, so failed attempts leave holes. A restart may also skip up to 32 cached values. We consider this acceptable: numbers are increasing and unique, only not consecutive.

## Creating a series

When a customer adds a series the application runs `CREATE SEQUENCE`. The role therefore needs DDL permission in production.

## Review

Ask an accountant whether holes are a problem before the first large customer. Amounts follow [[ledgerine-money-as-integers]].
