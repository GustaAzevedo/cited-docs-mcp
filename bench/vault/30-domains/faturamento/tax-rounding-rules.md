---
type: domain
scope: faturamento
status: canonical
summary: "Round tax per line, half up, and put the leftover cent on the largest line."
owner: team
updated: 2026-02-26
review_by: 2027-02-26
sources: []
supersedes: []
related: ["[[ledgerine-money-as-integers]]"]
---

# Tax rounding rules

An invoice with three lines of 33.33 at 17% can show three different totals depending on where you round. Auditors accept a documented rule. They do not accept two rules.

## Our rule

1. Compute tax **per line** with full precision.
2. Round each line half up to two decimals.
3. The invoice tax is the sum of the rounded lines, never recomputed from the subtotal.

## Splitting discounts

A discount on the whole invoice is spread over lines in proportion to their value. Rounding leaves a cent or two; the remainder goes to the line with the highest amount, and in a tie, to the first one.

## Why not banker's rounding

Half to even is statistically nicer, but the government validator uses half up and rejects the difference. We lost two days on that in the first release.

## Tests

`tax-golden.csv` holds 340 real cases with identifying data removed. A change that alters any expected value needs approval from finance.

How amounts are stored: [[ledgerine-money-as-integers]].
