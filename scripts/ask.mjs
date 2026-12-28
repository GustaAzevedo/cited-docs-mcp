// Searches a folder without any AI: npm run ask -- "your question" [folder]
import { connect } from "./connect.mjs";

const [question, folder = "examples/handbook"] = process.argv.slice(2);
if (!question) {
  console.error('Usage: npm run ask -- "your question" [folder]');
  process.exit(2);
}

const client = await connect(folder);
try {
  const result = await client.callTool({ name: "search_docs", arguments: { query: question, limit: 3 } });
  if (result.isError) throw new Error(result.content[0]?.text);
  const { results, searchedFiles } = result.structuredContent;
  console.log(`${results.length} result(s) in ${searchedFiles} files\n`);
  for (const { file, startLine, endLine, headings, excerpt } of results) {
    console.log(`${file}:${startLine}-${endLine}  ${headings.join(" > ")}`);
    console.log(excerpt.replace(/^/gm, "    ") + "\n");
  }
} finally {
  await client.close();
}
