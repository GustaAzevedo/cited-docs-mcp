// Asks every question through the real server and compares with the section that has the answer.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { LibraryReader } from "../dist/library.js";
import { connect } from "../scripts/connect.mjs";

const folder = fileURLToPath(new URL("../examples/handbook", import.meta.url));
const questions = JSON.parse(await readFile(new URL("./questions.json", import.meta.url), "utf8"));
const library = await (await LibraryReader.open(folder)).load();
const client = await connect(folder);

const rows = [];
try {
  for (const { question, expected, kind } of questions) {
    const search = await client.callTool({ name: "search_docs", arguments: { query: question } });
    const ids = search.structuredContent.results.map((result) => result.id);
    let characters = search.content[0].text.length;
    if (ids.length > 0) {
      const read = await client.callTool({ name: "read_section", arguments: { id: ids[0] } });
      characters += read.content[0].text.length;
    }
    rows.push({ kind, question, rank: expected ? ids.indexOf(expected) + 1 : null, results: ids.length, characters });
  }
} finally {
  await client.close();
}

const answerable = rows.filter((row) => row.rank !== null);
const count = (list, test) => `${list.filter(test).length}/${list.length}`;
for (const kind of ["same words", "other words"]) {
  const list = answerable.filter((row) => row.kind === kind);
  console.log(`${kind}: first ${count(list, (r) => r.rank === 1)}, top five ${count(list, (r) => r.rank > 0)}`);
}
const absent = rows.filter((row) => row.rank === null);
console.log(`not in the documents: no result ${count(absent, (r) => r.results === 0)}`);

for (const row of answerable.filter((r) => r.rank !== 1)) {
  console.log(`  ${row.rank === 0 ? "missed" : `place ${row.rank}`}: ${row.question}`);
}
for (const row of absent.filter((r) => r.results > 0)) console.log(`  returned something anyway: ${row.question}`);

const sizes = rows.map((row) => row.characters).sort((a, b) => a - b);
console.log(
  `characters sent per question (search plus first section): median ${sizes[Math.floor(sizes.length / 2)]}, ` +
    `largest ${sizes.at(-1)}. All documents together: ${library.characters}`,
);

// The build fails when a change makes the search worse than it is today.
const top = answerable.filter((row) => row.rank > 0).length;
const FLOOR = 16;
if (top < FLOOR) {
  console.error(`Top five fell to ${top}. The floor is ${FLOOR}.`);
  process.exitCode = 1;
}
