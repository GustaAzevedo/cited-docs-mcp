---
type: playbook
scope: global
status: superseded
summary: "Repositories must keep 80% total line coverage or CI fails."
owner: team
updated: 2025-08-27
review_by: 2026-08-27
sources: []
supersedes: []
related: ["[[lesson-flaky-tests-real-clock]]"]
---

# Coverage gate: 80% of the repository

> Superseded by [[diff-coverage-gate]].

## Rule

Every repository keeps at least **80% line coverage in total**. CI fails below that.

```
npm test -- --coverage --coverageThreshold='{"global":{"lines":80}}'
```

## Why 80

It is a common number, and most of our repositories were between 70% and 78% when we chose it. We wanted a push that was possible within one quarter.

## For repositories below the line

Start from the present value and raise the threshold by 2 points each sprint until it reaches 80.

## Exceptions

Prototypes under `labs/` have no gate. Any other exception needs the engineering lead.

## Reporting

A badge in each README shows the current percentage. The monthly engineering meeting reviews the ranking of repositories.
