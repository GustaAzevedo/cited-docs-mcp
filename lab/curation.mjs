// Measures the two other decisions: "do we already have this?" and "do we know this at all?"
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Brain } from "../dist/brain.js";
import { GRANITE, localEmbedder } from "../dist/embedder.js";
const split = process.argv[2] ?? "dev";
const bench = (name) => fileURLToPath(new URL(`../bench/${name}`, import.meta.url));
const home = path.join(homedir(), ".cache/second-brain");
const load = async (name) => JSON.parse(await readFile(bench(name), "utf8")).filter((row) => row.split === split);
const brain = await Brain.open(bench("vault"), { embedder: await localEmbedder(GRANITE, process.env.BRAIN_MODELS ?? `${home}/models`) });

const proposals = [];
for (const p of await load("proposals.json")) {
  const near = await brain.similar(p.title, p.text, 5);
  proposals.push({ ...p, rank: near.findIndex(({ note }) => note.name === p.target) + 1, top: near[0].meaning, at: near.find(({ note }) => note.name === p.target)?.meaning ?? 0 });
}
const known = proposals.filter((p) => p.target);
const fresh = proposals.filter((p) => !p.target);
console.log(`${split}: the right note is the closest in ${known.filter((p) => p.rank === 1).length}/${known.length}, in the closest five in ${known.filter((p) => p.rank > 0).length}/${known.length}`);
console.log("closeness to the target:", known.map((p) => `${p.expected[0]}${p.at.toFixed(2)}`).sort().join(" "));
console.log("closest note when the subject is new:", fresh.map((p) => p.top.toFixed(2)).sort().join(" "));
for (let t = 0.7; t <= 0.92; t += 0.02) {
  console.log(`limit ${t.toFixed(2)}: warns about ${known.filter((p) => p.top >= t).length}/${known.length} known, and ${fresh.filter((p) => p.top >= t).length}/${fresh.length} new subjects`);
}
const best = [];
for (const q of await load("questions.json")) best.push({ known: q.expected.length > 0, top: (await brain.search(q.question, { signals: { words: false }, limit: 1 })).found[0].meaning, q: q.question });
const yes = best.filter((b) => b.known), no = best.filter((b) => !b.known);
console.log("best closeness, answer exists:", yes.map((b) => b.top.toFixed(2)).sort().slice(0, 15).join(" "), "...");
console.log("best closeness, no answer:   ", no.map((b) => b.top.toFixed(2)).sort().join(" "));
for (let t = 0.6; t <= 0.86; t += 0.02) console.log(`limit ${t.toFixed(2)}: admits not knowing ${no.filter((b) => b.top < t).length}/${no.length}, wrongly doubts ${yes.filter((b) => b.top < t).length}/${yes.length}`);
