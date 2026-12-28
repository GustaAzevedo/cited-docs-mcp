# What was tested, and what it changed

Five rounds. In each one: a hypothesis, a change, a measurement and a decision. Three AI agents worked apart from the author agent: one wrote the test vault without seeing the code, one attacked the system, and one reviewed the architecture.

The test vault has 70 invented notes, 140 questions and 48 proposals, in Portuguese and English. Half was used to choose (`dev`). The other half (`test`) stayed closed and was opened once, in round 5. Its limits are in [bench/README.md](../bench/README.md).

## Decisions

| Hypothesis | dev | test | Decision |
|---|---|---|---|
| Words and meaning together find more than words alone | +11 points | **+18 points** (95% CI 7 to 29) | Kept |
| Words and meaning together find more than meaning alone | +3 (CI includes 0) | −1 (CI includes 0) | Not shown. Kept because it also works without the model |
| Weighting words by how much of the question they cover beats the original rank fusion | +8 | +1 (CI includes 0) | **Not confirmed.** Kept, with no claim |
| Granite finds more than multilingual-e5-small | +7 (CI includes 0) | **+11** (95% CI 3 to 20) | Granite |
| Links between notes improve the ranking | Worse | Not run | **Rejected.** Links guide reading, not ranking |
| One vector for each section finds more | No gain | Not run | **Rejected.** One vector for each note |
| A closeness limit can tell when there is no answer | 4 of 8 | **0 of 8** | **Rejected and removed.** The agent reads and decides |
| A closeness limit (0.82) warns about repeated knowledge | 17 of 18 | 14 of 18 | Partial. It also warned about 2 of 6 new subjects |
| The repeated note is among the five closest | 18 of 18 | **18 of 18** | A person always sees the closest notes |

The numbers of links and sections come from an earlier run of rounds 1 and 2.

## Search, on the closed half

Share of the right notes among the first five, in 62 questions that have an answer.

| | Words | Meaning (Granite) | Both, used here |
|---|---|---|---|
| Direct | 92% | 100% | 100% |
| Said in other words | 75% | 69% | 88% |
| Question in one language, note in the other | 33% | 92% | 58% |
| Rule that changed | 63% | 88% | 75% |
| Needs two notes | 62% | 80% | 97% |
| List everything | 33% | 46% | 46% |
| **All** | **64%** | **82%** | **81%** |
| Median time | 56 ms | 54 ms | 51 ms |

"List everything" is weak as a search. That is why `brain_search` lists by scope and type without a question.

## Agents answering real questions

Four fresh agents got the same 14 questions from the closed half, two of each kind. Two could read the folder with file tools. Two could only use this server. None knew about the comparison. An answer was right when it cited the expected notes, and when it admitted that two questions had no answer.

| | Folder | This server |
|---|---|---|
| Right answers | 14 and 14 | 14 and 14 |
| Characters read | 78,775 and 105,781 | 35,648 and 39,755 |

**Same accuracy, with 59% less text read.** The agents did not become more accurate. The vault is small and tidy, and there it is hard to beat reading files. Each command also started the server again, so time was not compared.

A search answer has 699 characters on average. As JSON, the same data has 936.

## What the reviewers broke, and what changed

| Found | Now |
|---|---|
| Hidden terminal codes could change what a person saw before approving | Refused on arrival, and shown as codes |
| Replacing a section hid the rule it deleted | The review shows before and after, line by line |
| Stopping halfway through an approval left the vault stuck | The change is written down first, and completed the next time |
| The first search could use 6.9 GB and take 11 minutes | 0.6 GB and under 8 seconds in vaults of the same size |
| The same text got a slightly different vector depending on its batch | One text at a time |
| Approvals went straight to `main` | Refused before anything is written |
| A proposal file edited by hand could write outside the vault | Checked again by the same rules |

## Run it

```bash
npm run brain -- model   # about 125 MB
npm run lab              # needs multilingual-e5-small too, see lab/e5.mjs
```
