---
type: playbook
scope: global
status: canonical
summary: "Pull requests need 85% coverage on changed lines only; no global percentage is enforced."
owner: team
updated: 2026-09-10
review_by: 2027-03-10
sources: []
supersedes: ["[[coverage-80-percent-gate]]"]
related: ["[[lesson-flaky-tests-real-clock]]"]
---

# Coverage gate on changed lines

CI fails when less than 85% of the lines **changed in the pull request** are covered. There is no target for the repository as a whole.

## Reason

The global target we had before rewarded the wrong thing. People added tests to trivial getters to move the number while risky code stayed bare. Measuring only the diff puts the effort where the change is.

## How to run it

```
npm test -- --coverage
npx diff-cover coverage/cobertura.xml --compare-branch=main --fail-under=85
```

## Exemptions

- Generated code and migrations are excluded in `coverage.config.json`.
- Pull requests under 10 changed lines only get a comment.
- A `coverage-waiver` label skips the check, needs a written reason, and is reviewed monthly. We had 6 in the first quarter.

## What it does not prove

Executed is not verified. Payment and scheduling modules also run mutation testing weekly, with a minimum score of 60%.
