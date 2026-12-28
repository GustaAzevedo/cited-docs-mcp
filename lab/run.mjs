// Compares ways of searching on the same questions. Usage: node lab/run.mjs [dev|test]
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Brain } from "../dist/brain.js";
import { GRANITE, localEmbedder } from "../dist/embedder.js";
import { E5 } from "./e5.mjs";

const split = process.argv[2] ?? "dev";
const bench = (name) => fileURLToPath(new URL(`../bench/${name}`, import.meta.url));
const vault = bench("vault");
const questions = JSON.parse(await readFile(bench("questions.json"), "utf8")).filter((q) => q.split === split);
const models = process.env.BRAIN_MODELS ?? path.join(homedir(), ".cache/second-brain/models");
const K = 5;

const granite = await localEmbedder(GRANITE, models);
const e5 = await localEmbedder(E5, models);
const brains = { none: await Brain.open(vault) };
for (const [name, embedder] of Object.entries({ granite, e5 })) {
  brains[name] = await Brain.open(vault, { embedder });
}
const systems = {
  "words": ["none", {}],
  "meaning, e5": ["e5", { words: false }],
  "meaning, granite": ["granite", { words: false }],
  "both, plain RRF": ["granite", { plainFusion: true }],
  "both, coverage, e5": ["e5", {}],
  "both, coverage": ["granite", {}],
};
const types = [...new Set(questions.map((q) => q.type))].filter((type) => type !== "unanswerable");
const results = {};
for (const [name, [model, signals]] of Object.entries(systems)) {
  results[name] = [];
  for (const q of questions.filter((entry) => entry.expected.length > 0)) {
    const start = performance.now();
    const found = (await brains[model].search(q.question, { limit: K, signals })).found.map(({ note }) => note.name);
    const ms = performance.now() - start;
    const hits = q.expected.filter((note) => found.includes(note)).length;
    const first = found.findIndex((note) => q.expected.includes(note));
    results[name].push({ id: q.id, type: q.type, recall: hits / Math.min(K, q.expected.length), mrr: first < 0 ? 0 : 1 / (first + 1), stale: (q.stale ?? []).some((note) => found.includes(note)), ms });
  }
}
const mean = (list, key) => list.reduce((sum, row) => sum + row[key], 0) / Math.max(1, list.length);
const pct = (value) => `${Math.round(value * 100)}`.padStart(4);
console.log(`${split}: recall@${K} (%) by type, all = every answerable question`);
console.log("system".padEnd(20), ...types.map((type) => type.slice(0, 10).padStart(11)), "        all  MRR    ms");
for (const [name, rows] of Object.entries(results)) {
  const times = rows.map((row) => row.ms).sort((a, b) => a - b);
  console.log(name.padEnd(20), ...types.map((type) => pct(mean(rows.filter((row) => row.type === type), "recall")).padStart(11)), pct(mean(rows, "recall")).padStart(11), mean(rows, "mrr").toFixed(2), times[Math.floor(times.length / 2)].toFixed(1).padStart(5));
}

// Paired bootstrap: is the difference larger than chance?
const compare = (a, b) => {
  const differences = results[a].map((row, i) => row.recall - results[b][i].recall);
  let seed = 42;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const samples = Array.from({ length: 5000 }, () => differences.reduce((sum) => sum + differences[Math.floor(random() * differences.length)], 0) / differences.length).sort((x, y) => x - y);
  console.log(`${a} vs ${b}: ${(100 * mean(differences.map((d) => ({ d })), "d")).toFixed(1)} points, 95% CI ${(100 * samples[125]).toFixed(1)} to ${(100 * samples[4875]).toFixed(1)}`);
};
compare("both, coverage", "words");
compare("both, coverage", "meaning, granite");
compare("both, coverage", "both, plain RRF");
compare("both, coverage", "both, coverage, e5");
