---
type: feature
scope: ledgerine
status: canonical
summary: "Draft: schedule and tone of overdue invoice reminders."
owner: team
updated: 2026-11-03
review_by: 2027-02-03
sources: []
supersedes: []
related: ["[[pagamentos-pix-ciclo-de-vida]]", "[[ledgerine-money-as-integers]]"]
---

# Ledgerine: overdue invoice reminders (draft)

Dunning means asking for money that is late. The schedule below is a proposal, still waiting for finance.

## Proposed schedule

| Day after due date | Action |
|---|---|
| +1 | friendly note, payment link |
| +7 | second note, invoice attached |
| +15 | notice that access becomes read-only |
| +30 | read-only, account manager calls |

We never delete data for late payment.

## Rules

- Stop the sequence within one minute of payment. Nothing annoys people more than a reminder for a paid invoice.
- One message per customer per day, even with five late invoices. Group them.
- Amounts under 20.00 wait and are added to the next invoice.

## Open points

- Should the customer pick the billing contact, or do we write to the account owner?
- Does a disputed invoice pause everything or only itself?
- Late fee: legal has not answered.

Payment states come from [[pagamentos-pix-ciclo-de-vida]].
