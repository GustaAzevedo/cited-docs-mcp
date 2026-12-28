---
type: playbook
scope: global
status: canonical
summary: "Severity levels, response times and roles during an incident."
owner: team
updated: 2026-06-30
review_by: 2026-12-30
sources: []
supersedes: []
related: ["[[deploy-emergencial-hotfix]]", "[[slo-e-orcamento-de-erro]]"]
---

# Incident response and severity

## Levels

- **SEV1**: customers cannot sell, book or bill, or personal data leaked. Acknowledge in 5 minutes, any hour.
- **SEV2**: a main function is degraded or there is no workaround for some customers. 15 minutes, any hour.
- **SEV3**: annoying, has a workaround. Next business day.

If in doubt, pick the higher one. Lowering it later is free.

## Roles

One person **leads** and does not touch the keyboard. One **fixes**. One **writes** updates every 30 minutes for SEV1, every 60 for SEV2. With two people on hand, the leader also writes.

## Flow

1. `/incident open sev2 "sync failing for some stores"` creates the channel and pages the on-call.
2. Stop the damage before looking for the cause. Roll back first, ask later.
3. Close only after 30 minutes of normal metrics.

## Afterwards

Written review within 5 business days for SEV1 and SEV2. It names systems and decisions, never people as causes. Each action has an owner and a date; if nobody will do it, delete it.

Urgent releases follow [[deploy-emergencial-hotfix]].
