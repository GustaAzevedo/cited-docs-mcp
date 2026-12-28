# Cited Docs MCP

A small, read-only [MCP](https://modelcontextprotocol.io) server. It lets an AI assistant search a folder of Markdown files and answer with the file and the lines it used.

*[Leia em português](README.pt-BR.md)*

```text
$ npm run ask -- "undo a release"

guides/deployment.md:13-16  Deployment > Rollback
    Run `harbor release undo`. It points traffic back to the previous image in less than a minute. ...
```

## The problem

Project documentation is often too long to paste into a conversation, and an answer without a source is hard to trust.

| What the reader needs | What the server does |
|---|---|
| Only the part that matters | Splits files by heading and returns the best sections |
| To check the answer | Every result has the file, the headings and the exact lines |
| No surprises on the computer | It never writes, never uses the network and never leaves the folder |
| Current information | Every call notices changed files. There is nothing to reindex |

This is the retrieval step of RAG, on its own. The assistant you connect writes the answer.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/GustaAzevedo/cited-docs-mcp.git
cd cited-docs-mcp
npm ci
npm run build
npm run ask -- "How do I undo a release?"
```

The last command searches the sample documents in `examples/handbook`, with no AI and no account. To search your own folder, add it at the end: `npm run ask -- "your question" /path/to/docs`.

### Connect an assistant

**Claude Code**

```bash
claude mcp add docs -- node /full/path/to/cited-docs-mcp/dist/main.js /full/path/to/your/docs
```

**Other clients** that read a JSON file, such as Claude Desktop:

```json
{
  "mcpServers": {
    "docs": {
      "command": "node",
      "args": ["/full/path/to/cited-docs-mcp/dist/main.js", "/full/path/to/your/docs"]
    }
  }
}
```

On Windows, write the paths with forward slashes, such as `C:/projects/docs`.

## The tools

| Tool | Use |
|---|---|
| `search_docs` | Finds sections by keyword, with a short excerpt of each one |
| `read_section` | Reads one section by its id. Long ones come in parts |
| `list_docs` | Lists the files, or the sections of one file |

An id looks like `guides/deployment.md#rollback`, which is also a link that works on GitHub.

## How good is the search

`npm run eval` asks 21 questions through the real server and compares each result with the section that has the answer.

| Questions | Right section first | In the top five |
|---|---|---|
| 10 that use the words of the document | 10 | 10 |
| 8 that use other words | 3 | 6 |

Three more questions have no answer in the documents. The server returned nothing for one of them and unrelated sections for the other two.

**What this means:** the search matches words, not meaning. "How long does a login last?" misses the section that says "tokens expire". An assistant can search again with other terms, and each result says which words matched, but this test does not measure that.

**Read the numbers with care.** The eight sample files and the questions were written for this project, by the same author. Matching singular and plural was added after the first run, which had 2 and 4 on the second row. They catch a change that makes the search worse. They don't predict the result on your documents.

There is no promise about saving tokens. The same command prints the characters sent for each question, and that depends on the size of your documents: on a small folder, reading everything can be just as good.

**Speed:** with 2,000 generated files (about 14 MB) on one Windows laptop, the first search took 2.7 seconds and the next five took less than 0.9.

## Security

| Attack | Defense | Proof |
|---|---|---|
| Asking for a file outside the folder | No tool opens a path. Ids are looked up in the list of sections already found | [`server.test.ts`](test/server.test.ts), with 12 hostile paths |
| A link inside the folder that points outside | Links are never followed, and are reported as skipped | [`library.test.ts`](test/library.test.ts) |
| Reading settings and keys | Only `.md` and `.markdown`. Hidden files and folders are ignored | `library.test.ts` |
| Files made to exhaust the computer | Limits for size, number of files and depth. Reading takes time in proportion to the size | [`markdown.test.ts`](test/markdown.test.ts) |
| Unexpected arguments | Every field has a type and a limit, and unknown fields are refused | `server.test.ts` |
| Secrets in the repository and vulnerable libraries | Gitleaks and OSV-Scanner on every change | [`ci.yml`](.github/workflows/ci.yml) |

**What it can't stop:** a document may contain text written to manipulate the assistant. The server returns it as data and tells the assistant not to obey it, but that is a request, not a barrier. Point it only to folders you trust, and keep your client's confirmation on for tools that change things.

## Decisions and what they cost

| Decision | Why | Cost |
|---|---|---|
| Keyword search (BM25), no embeddings | No model to download, no key, and the same answer every time | Misses synonyms, as measured above |
| Sections as the unit, not fixed-size pieces | A citation matches something a person recognizes | A section can be very short or very long |
| Checks the folder on every call | No background process and no stale answer | A slower search on very large folders |
| Only stdio, no HTTP | No open port and no login to protect | One user, on one computer |
| Two libraries at run time, the official MCP SDK and Zod | Less to update and less to trust | The search is written here, in [`search.ts`](src/search.ts) |

It follows the 2026-07-28 MCP specification, and a test confirms that clients from the 2025-06-18 version still work.

## Tests

```bash
npm test
npm run eval
```

There are 75 tests. Those in `server.test.ts` start the built server as a separate process and talk to it through the official client.

## Limits

- Up to 2,000 files, 1 MB each and 50 MB in total. Anything left out appears in `skipped`.
- Only headings that start with `#`. Those underlined with `===` are read as text.
- Stop words are known in English and Portuguese only. Languages written without spaces, such as Chinese, search poorly.
- Hard links look like ordinary files, so they are read.

## Stack

TypeScript, Node.js, MCP TypeScript SDK 2, Zod, Vitest, GitHub Actions

## License

[MIT](LICENSE)
