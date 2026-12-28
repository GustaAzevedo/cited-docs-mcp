---
type: concept
scope: global
status: canonical
summary: "Draft: how a service should refuse work early instead of collapsing under load."
owner: team
updated: 2026-09-02
review_by: 2026-12-02
sources: []
supersedes: []
related: ["[[mensageria-sqs-padrao]]", "[[slo-e-orcamento-de-erro]]"]
---

# Backpressure and load shedding

> Draft. The thresholds below come from one load test on one service.

A queue in front of a slow service hides the problem, then makes it worse: by the time a request is served, its caller has given up.

## Two different tools

**Backpressure** tells the producer to slow down. It works when we control the producer, for example a worker that stops polling when its in-memory buffer has 100 items.

**Load shedding** drops work. It is for traffic we do not control: answer `503` with `Retry-After` in under 5 ms rather than time out after 30 s.

## Proposed order of refusal

1. Prefetch and background refresh.
2. Reports and exports.
3. Reads for anonymous users.
4. Payments and check-ins, never.

## Open questions

- Is concurrency (limit 64 per instance in the test) a better signal than CPU?
- Should priority travel in a header, and who is allowed to set it?

Related: [[slo-e-orcamento-de-erro]] would tell us when shedding is acceptable.
