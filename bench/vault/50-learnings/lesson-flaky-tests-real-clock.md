---
type: learning
scope: global
status: canonical
summary: "Two thirds of our flaky tests depended on the real clock; how we removed them."
owner: team
updated: 2026-06-22
review_by: 2027-06-22
sources: []
supersedes: []
related: ["[[diff-coverage-gate]]", "[[licao-fuso-horario-nos-lembretes]]"]
---

# Lesson: flaky tests and the real clock

## Starting point

In May 2026, 11% of pipelines failed and passed on retry. People had learned to press "re-run" without reading the error, so a real bug slipped through twice.

## What we found

We tagged 46 unstable tests by cause:

- 31 used the real clock (`sleep(500)`, "created today", month ends)
- 9 depended on the order of execution
- 6 called a real network service

## Fixes

1. Code receives a `Clock` object. Tests advance time by hand.
2. `sleep` is banned in tests by lint. Wait for a condition with a limit instead.
3. Order is shuffled on each run and the seed is printed.
4. An unstable test goes to quarantine the same day, with an owner, for 10 days at most. Then it is fixed or deleted.

## Result

From 11% to 0.7% in six weeks. The pipeline also got 4 minutes faster, because the sleeps were gone.

A test nobody trusts is worse than none. Coverage rules live in [[diff-coverage-gate]].
