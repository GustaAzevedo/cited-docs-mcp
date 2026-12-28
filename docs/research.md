# The research behind it

Two questions guided the reading: how does memory work in people, and what has been measured in AI agents? "Brain" is an inspiration here. This is not a model of one.

## From cognitive science

| Theory | What it says | What it became here |
|---|---|---|
| Complementary learning systems ([McClelland et al., 1995](https://doi.org/10.1037/0033-295X.102.3.419); [Kumaran et al., 2016](https://doi.org/10.1016/j.tics.2016.05.004)) | One system learns fast from single events. Another integrates slowly, so new facts do not erase old ones | A fast inbox of proposals and a slow approved memory |
| Reconsolidation ([Nader et al., 2000](https://doi.org/10.1038/35021052)) | A memory that is recalled can change before it is stored again | An update needs the hash of the version that was read |
| Spreading activation ([Collins & Loftus, 1975](https://doi.org/10.1037/0033-295X.82.6.407)) | Ideas are a network, and one brings its neighbors to mind | Links are shown when a note is read. As a ranking signal they failed our test |
| Rational analysis of memory ([Anderson & Schooler, 1991](https://doi.org/10.1111/j.1467-9280.1991.tb00174.x)) | What was needed recently and often will probably be needed again | Review dates by kind of note. Age never deletes anything |

## From AI research

**Context is a limited resource.** Models use the middle of a long context worse ([Liu et al., 2023](https://arxiv.org/abs/2307.03172)). When words do not match literally, 11 models fell below half of their short-context result at 32,000 tokens ([NoLiMa, 2025](https://arxiv.org/abs/2502.05167)). So search returns one line for each note, and reading is a second step.

**Simple retrieval is hard to beat.** Plain retrieval came first in 6 of 7 comparisons with agent memory systems ([Bao et al., 2026](https://arxiv.org/abs/2610.30755)). Graphs help only some kinds of question ([Xiang et al., 2025](https://arxiv.org/abs/2506.05690)). So there is no graph database and no vector database.

**Curation matters, and a model should not do it alone.**
- Curated skills raised success from 33.9% to 50.5% ([SkillsBench, 2026](https://arxiv.org/abs/2602.12670)), while general context files brought no overall gain and cost over 20% more ([Gloaguen et al., 2026](https://arxiv.org/abs/2602.11988)).
- Errors stored in memory spread to later tasks ([Xiong et al., 2025](https://arxiv.org/abs/2505.16067)).
- Models do not reliably correct their own reasoning without outside feedback ([Huang et al., 2023](https://arxiv.org/abs/2310.01798)).
- When agents organize files alone, the organization erodes ([Zhou et al., 2026](https://arxiv.org/abs/2607.26637)), and no agent tested repaired an old instruction file ([Mehtiyev et al., 2026](https://arxiv.org/abs/2611.09802)).
- Small, itemized changes keep details that a full rewrite loses ([ACE, 2025](https://arxiv.org/abs/2510.04618)).

So an agent proposes one small change, and a person approves it.

**Replacing needs structure.** Explicit "this replaces that" relations answered questions about old decisions far better than retrieval alone ([Adam, 2026](https://arxiv.org/abs/2608.13662)). So a replaced decision leaves the search and stays as history.

**A memory can be poisoned.** Five planted texts were enough to control 90% of the targeted answers of a retrieval system ([PoisonedRAG](https://arxiv.org/abs/2402.07867)), and memory can be attacked through ordinary questions ([MINJA](https://arxiv.org/abs/2503.03704)). So nothing unapproved is ever found.

## What the labs are building

| Work | From | What we took |
|---|---|---|
| [M3-Embedding](https://arxiv.org/abs/2402.03216) | BAAI, China | Combine words and meaning, across languages |
| [LightRAG](https://arxiv.org/abs/2410.05779) | BUPT and Hong Kong University | Connected subjects, but written by people instead of extracted by a model |
| [LightMem](https://arxiv.org/abs/2510.18866) | Zhejiang University, China | Consolidate later, away from the conversation |
| [MemoryOS](https://arxiv.org/abs/2506.06326) | BUPT and Tencent, China | Separate layers for what is new and what is stable |
| [ACE](https://arxiv.org/abs/2510.04618) | Stanford, SambaNova and Berkeley, United States | Small changes instead of rewriting |
| [HippoRAG 2](https://arxiv.org/abs/2502.14802) | Ohio State, United States | The idea of recall by association. It did not help our ranking |
| [Reciprocal rank fusion](https://doi.org/10.1145/1571941.1572114) | Waterloo, Canada | Join two rankings without comparing their scores |

Several of these are preprints. Titles, authors and dates were checked against arXiv and Crossref in December 2026. Their results come from their own tests, not from ours.
