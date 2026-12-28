# Benchmark gold set

A test vault, questions and incoming notes, written before the engine was tuned and without reading its source code.

**Rule: nobody looks at the `test` split until the last round.** Tune on `dev` only. That covers scores, single results and error analysis. If `test` is opened early, say so next to the reported numbers.

## Files

- `vault/`: 70 notes of Vellumar, a fictional software company with four fictional products: Balcora (point of sale), Rotalume (delivery tracking), Clinaro (clinic scheduling) and Ledgerine (invoicing). Public technologies are real. People, customers, incidents and measurements are invented.
- `questions.json`: 140 questions. `expected` holds note names without `.md`. `stale` names the superseded note that must not be served as the answer. An empty `expected` means the right behaviour is to say the vault has no answer.
- `proposals.json`: 48 pieces of knowledge an agent might save, with the right action and its target.

## Counts

| Vault | |
|---|---|
| Language | 45 Portuguese, 25 English |
| Status | 62 canonical, 8 superseded |
| Body length | 125 to 181 words before links and markup are stripped, 157 on average |

| Question type | dev | test |
|---|---|---|
| direct | 12 | 12 |
| paraphrase | 16 | 16 |
| cross-language | 12 | 12 |
| update | 8 | 8 |
| multi-hop | 10 | 10 |
| list-all | 4 | 4 |
| unanswerable | 8 | 8 |

Questions by language: 78 Portuguese (38 dev, 40 test), 62 English (32 dev, 30 test).

Proposals: 12 each of `create`, `update`, `supersede` and `skip`, split 6 and 6. Of the 36 with a target, 18 are in a different language from it.

## How it was built

1. The notes came first, in groups that are close in topic but differ in detail: caching, deploys, tenant isolation, reminders, retention, payments.
2. Questions were written against the notes. `split` was assigned by a seeded shuffle within each type and language. The exception is `update`: each old/new pair sits entirely in one split.
3. Proposals were written against canonical notes only. Their splits were set by hand.
4. A script checked counts, unique names, frontmatter values, links, targets, languages, and that the notes expected by a multi-hop question are connected by links.

## Changes after it was written

- Labels follow the engine's schema: `decision` became `adr`, and scopes such as `product:balcora` became `balcora`.
- Four notes written as drafts were expected answers to questions. The engine never returns a draft, so they became canonical, in both splits. No text and no question changed.
- `test` was opened once, in round 5. Results are in [docs/evidence.md](../docs/evidence.md).

## Known biases

- Everything is synthetic and was written by one AI model, which also wrote the questions. Wording may match more than it would with real authors. Real developers write messier questions.
- One reader judged which notes answer each question. There was no second annotator, so no agreement figure exists.
- Notes are clean, similar in length and well linked. A real vault is not, so expect lower scores there.
- 70 notes is small. Results say little about ranking at thousands of notes.
- Splits separate questions, not notes. The same note can be expected in both, so `test` measures new questions, not new content.
- Each type has few questions per split (4 to 16). One `list-all` question moves its score by 25 points; report counts with percentages.
- `unanswerable` checks near topics inside software work, not unrelated subjects.
