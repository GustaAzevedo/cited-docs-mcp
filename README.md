# Second Brain MCP

A curated memory for people and AI agents. The knowledge is Markdown in your own git repository. Agents search it and propose changes over [MCP](https://modelcontextprotocol.io), and **a person approves every one**.

*[Leia em português](README.pt-BR.md)*

```mermaid
flowchart LR
    A[Agent works] -->|searches and reads| V[(Approved notes)]
    A -->|proposes what it learned| I[Inbox]
    I -->|before and after| P{Person}
    P -->|approves| V
    P -->|rejects, with a reason| L[Log]
```

## The problem

AI agents forget between sessions, and the usual fix makes it worse. A long instruction file fills the context. A memory that writes itself repeats, contradicts and keeps its own mistakes.

| What goes wrong | What happens here |
|---|---|
| The same subject in five notes | Before saving, similar notes are compared, and a person sees the closest ones |
| Old decisions still in use | A replaced decision leaves the search and stays as history |
| Context full of things nobody needs | Search returns one line for each note. The agent reads only what it chooses |
| Nobody knows if the memory still works | Every note brings questions, and they become tests |
| A wrong idea becomes a rule | Nothing unapproved is ever found |

## Does it work?

It was built in five rounds of hypothesis, change and measurement. Half of the questions stayed closed until the last one.

- **Same accuracy, with 59% less text read.** Four agents answered 14 questions, two with file tools and two with this server. All of them got 14 right.
- **81% of the right notes in the first five results**, against 64% with words alone. It takes about 50 ms, on your computer.
- **When a proposal repeated a note, that note was among the five closest every time**, in 36 of 36 cases.

What did not work was removed or is stated: links did not improve the ranking, the system could not tell by itself when there was no answer, and the search is not better than meaning alone. [All results](docs/evidence.md).

These tests used 70 invented notes. Expect different numbers in a real vault.

## Try it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/GustaAzevedo/second-brain-mcp.git
cd second-brain-mcp
npm ci
npm run build
npm run brain -- model
npm run brain -- search "how long can we sell offline?" --vault bench/vault
```

The model step downloads about 125 MB, once. Without it, everything works with words only. Nothing you write leaves your computer.

## Connect your tools

```bash
npm run brain -- connect claude --vault /path/to/your/vault
npm run brain -- connect kiro --vault /path/to/your/vault
```

Each one prints the configuration, ready to paste, and changes nothing.

| Tool | Connection | Habit |
|---|---|---|
| Claude Code | The printed command | Copy [`team-memory`](connect/skills/team-memory/SKILL.md) to `.claude/skills/` |
| Kiro | `~/.kiro/settings/mcp.json` | Copy the skill to `.kiro/skills/` and [the steering](connect/kiro-steering.md) to `.kiro/steering/` |
| Kiro Crew | Customize > MCP Servers | The same skill |

Agents get five tools: `brain_search`, `brain_read`, `brain_propose`, `brain_missing` and `brain_health`. None of them approves.

## Day by day

| Command | What it does |
|---|---|
| `brain review` | Shows each proposal as before and after, and asks what to do |
| `brain promote <note>` | Approves a draft you wrote yourself |
| `brain health` | Repeated notes, overdue reviews, broken links, lost questions |
| `brain gaps` | Questions no note answered, the most repeated first. It says which note to write next |
| `brain check` | Runs the vault's own tests. Good for the vault's CI |
| `brain brief` | One line for the start of a session |

Run them as `npm run brain -- review`, with your vault in `BRAIN_VAULT`. Approvals create a commit on a branch, never on `main`, and nothing is pushed.

## The vault

The tool and the content live in different repositories. The vault is a folder of Markdown files, and it opens in Obsidian.

```markdown
---
type: adr
scope: checkout
status: canonical
summary: "Prices are stored as integer cents, never as decimals."
owner: payments-team
updated: 2026-05-10
review_by:
related: ["[[rounding-incident]]"]
---

# Prices as integer cents
...
```

Only `canonical` notes are found. Types are `source`, `concept`, `stack`, `playbook`, `glossary`, `domain-rule`, `persona`, `metric`, `product`, `feature`, `outcome`, `adr` and `learning`. Notes go in any subfolder. The root, `_system` and `00-inbox` are not searched.

## The ideas behind it

| Idea | From | Here |
|---|---|---|
| Learn fast in one place, integrate slowly in another | [Complementary learning systems](https://doi.org/10.1037/0033-295X.102.3.419), 1995 | Inbox and approved notes |
| A memory can change when it is recalled | [Reconsolidation](https://doi.org/10.1038/35021052), 2000 | Updates need the version that was read |
| Small changes keep details that rewriting loses | [ACE](https://arxiv.org/abs/2510.04618), 2025 | One section at a time |
| Agents left alone let the organization erode | [Zhou et al.](https://arxiv.org/abs/2607.26637), 2026 | A person approves |
| Plain retrieval beats most complex memories | [Bao et al.](https://arxiv.org/abs/2610.30755), 2026 | No graph or vector database |

"Brain" is an inspiration, not a claim. [The full reading](docs/research.md) covers labs in China, the United States and Europe.

## Decisions

| Choice | Instead of | Why |
|---|---|---|
| Markdown in git | A database | History, review and backup already exist, and people can read it |
| Search in memory | A vector database | Under one second with 2,000 notes, and nothing to operate |
| [Granite](https://huggingface.co/ibm-granite/granite-embedding-97m-multilingual-r2), on this computer | A paid API | Private, no key and no cost. It found more than the other model we tested |
| No model inside the server | Automatic merging and summaries | The agent already is one, and errors in memory spread |
| Plain text answers | JSON | 25% smaller |

## Security

- Agents can only write to the inbox. Links to other folders are not followed, and nothing is written outside the vault.
- Common formats of keys and passwords are refused. This catches accidents, not someone who tries to hide one.
- Hidden characters are refused, so what you review is what is saved.
- An agent that has your terminal can do what you can do. Protect the vault's `main` branch, and review its pull requests.

## Limits

- Tested with Portuguese and English, and with small vaults. Only the first part of a very long note counts for meaning, but words cover all of it.
- The comparison with agents was small: 14 questions and four agents.
- It does not merge, forget or approve by itself. That is on purpose.

## License

[MIT](LICENSE)
