---
type: adr
scope: ledgerine
status: canonical
summary: "Amounts are stored as integer minor units plus a currency code, never floats."
owner: team
updated: 2026-01-15
review_by: 2027-01-15
sources: []
supersedes: []
related: ["[[tax-rounding-rules]]"]
---

# Decision: money as integers

## Decision

Store amounts as `bigint` in the smallest unit of the currency, next to a `char(3)` currency code. R$ 19,90 is `1990` and `BRL`.

## Why not numeric

`numeric(14,2)` works in the database. The trouble starts in JavaScript, where the driver returns a string and somebody eventually calls `parseFloat`. Integers survive JSON and are exact up to 2^53, about 90 trillion in cents.

## Details that bite

- Not every currency has two decimals: JPY has none, KWD has three. The exponent comes from a table, never from the number 100 in code.
- Unit prices such as 0.0035 per message do not fit. Those use `numeric(18,8)` and are converted when the line total is closed.
- API fields end in `_minor`, so `total_minor: 1990` cannot be read as 1,990 reais.

## Arithmetic

Adding two currencies throws. Percentages go through one helper, `applyRate`, which follows [[tax-rounding-rules]].
