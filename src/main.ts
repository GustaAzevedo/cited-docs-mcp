#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { Brain } from "./brain.js";
import { approve, listProposals, today } from "./curate.js";
import { visible } from "./draft.js";
import { GRANITE as MODEL, localEmbedder, type Embedder } from "./embedder.js";
import { finish, record, requireWorkBranch, withLock } from "./files.js";
import { openGaps } from "./gaps.js";
import { check, health } from "./health.js";
import { planPromotion, Refusal, scopesOf } from "./plan.js";
import { report, review } from "./review.js";
import { createServer, summaryOf } from "./server.js";

const HELP = `brain: a curated memory for people and AI agents

  brain serve                 Talk to an AI client over MCP
  brain search <question>     Search the approved notes
  brain review                See each proposal as before and after, and decide
  brain promote <note>        Approve a draft that is already in the vault
  brain health                Show what needs care
  brain gaps                  Questions no note answered, the most repeated first
  brain check                 Run the vault's own questions, and fail when one finds nothing
  brain brief                 One line for the start of a session
  brain model                 Download the search model (about 125 MB)
  brain connect <claude|kiro> Show how to connect a client to this vault

The vault is the folder in BRAIN_VAULT, or the one after --vault.`;

const home = process.env.BRAIN_HOME ?? path.join(homedir(), ".cache", "second-brain");
const models = path.join(home, "models");
const print = (text: string) => console.log(text);

const args = process.argv.slice(2);
const flag = args.indexOf("--vault");
const vault = flag === -1 ? process.env.BRAIN_VAULT : args.splice(flag, 2)[1];
const [command, ...rest] = args;

try {
  process.exitCode = await run(command, rest.join(" "));
} catch (error) {
  console.error(visible(error instanceof Refusal ? error.message : `Something went wrong: ${(error as Error).message}`));
  process.exitCode = 1;
}

async function run(name: string | undefined, value: string): Promise<number> {
  if (name === undefined || name === "help" || name === "--help") {
    console.error(HELP);
    return name === undefined ? 2 : 0;
  }
  if (name === "model") return downloadModel();
  if (!vault) {
    console.error("Say where the vault is, in BRAIN_VAULT or after --vault.");
    return 2;
  }

  const ready = ["tokenizer.json", "onnx/model_quantized.onnx"].every((file) => existsSync(path.join(models, MODEL.repository, file)));
  if (!ready) console.error("The search model is not on this computer, so only words are compared. Run: brain model");
  // Each vault has its own folder, so two of them never erase each other's cache.
  const state = path.join(home, "vaults", createHash("sha256").update(path.resolve(vault)).digest("hex").slice(0, 16));
  let brain: Brain;
  try {
    brain = await Brain.open(vault, ready ? { embedder: lazyEmbedder(), cacheFolder: state, patience: name === "serve" ? 10_000 : 600_000 } : {});
  } catch {
    console.error(`Can't open this folder: ${vault}`);
    return 1;
  }
  const closeAbove = ready ? MODEL.same : undefined;

  switch (name) {
    case "connect":
      return connect(value, brain.root);
    case "serve":
      // On stdio, stdout belongs to the protocol. Everything for people goes to stderr.
      serveStdio(() => createServer(brain, { closeAbove }), { onerror: (error) => console.error(error.message) });
      console.error("brain is ready. Waiting for an MCP client on stdin.");
      brain.warmUp().catch((error: Error) => console.error(`The search model failed: ${error.message}`));
      return 0;
    case "search":
      for (const found of (await brain.search(value)).found) print(visible(summaryOf(found)));
      return 0;
    case "review": {
      const interactive = process.stdin.isTTY;
      if (interactive) {
        await requireWorkBranch(brain.root);
        await resume(brain, state);
      }
      const terminal = interactive ? createInterface({ input: process.stdin, output: process.stdout }) : undefined;
      await review(brain, state, closeAbove, terminal, print).finally(() => terminal?.close());
      return 0;
    }
    case "promote": {
      // Approving is for people. An agent with a shell can still get around this, so branches and pull requests remain the real gate.
      if (!process.stdin.isTTY) throw new Refusal("Only a person can approve. Run this in a terminal.");
      await requireWorkBranch(brain.root);
      await resume(brain, state);
      const plan = planPromotion(value, today(), await brain.snapshot());
      print(visible(plan.after));
      const terminal = createInterface({ input: process.stdin, output: process.stdout });
      const answer = await terminal.question("\nApprove this note? [y/N] > ").finally(() => terminal.close());
      if (answer.trim().toLowerCase() !== "y") return 0;
      report(await approve(brain, state, plan), print);
      return 0;
    }
    case "health":
      for (const line of await health(brain, closeAbove)) print(line);
      return 0;
    case "gaps": {
      const gaps = await openGaps(brain);
      for (const { question, scope, days, file } of gaps) print(visible(`${days.length}x [${scope}] ${question} (${file})`));
      if (gaps.length === 0) print("Every recorded question has a note.");
      return 0;
    }
    case "check": {
      const rows = await check(brain);
      const lost = rows.filter((row) => row.rank === 0);
      for (const row of lost) print(visible(`Lost: "${row.question}" should find ${row.note}`));
      print(`${rows.length - lost.length} of ${rows.length} questions find their note.`);
      return lost.length === 0 ? 0 : 1;
    }
    case "brief": {
      const { notes } = await brain.snapshot();
      const approved = notes.filter((note) => note.status === "canonical");
      const waiting = (await listProposals(brain.root)).length;
      print(visible(`The brain MCP server has ${approved.length} approved notes (scopes: ${scopesOf(approved).join(", ").slice(0, 200) || "none"}). ` +
        `Search it before deciding something the team may have decided.${waiting > 0 ? ` ${waiting} proposals wait for a person.` : ""}`));
      return 0;
    }
    default:
      console.error(HELP);
      return 2;
  }
}

/** Only prints. The settings of other programs belong to the person. */
function connect(client: string, root: string): number {
  const main = path.resolve(process.argv[1]!);
  if (client === "claude") {
    print(`claude mcp add brain --scope user --env "BRAIN_VAULT=${root}" -- node "${main}" serve`);
    return 0;
  }
  if (client === "kiro") {
    console.error("Put this in ~/.kiro/settings/mcp.json. In Kiro Crew, use the same values in Customize > MCP Servers.");
    print(JSON.stringify({ mcpServers: { brain: { command: "node", args: [main, "serve"], env: { BRAIN_VAULT: root }, autoApprove: ["brain_search", "brain_read", "brain_health"] } } }, null, 2));
    return 0;
  }
  console.error("Say which client: claude or kiro.");
  return 2;
}

/** If the last approval was interrupted, completes it before showing anything else. */
async function resume(brain: Brain, state: string): Promise<void> {
  const changes = await withLock(state, () => finish(brain.root, state));
  if (!changes) return;
  const problem = await record(brain.root, changes);
  print(`An interrupted change was completed: ${visible(changes.message)}${problem ? `. But it is not in git: ${visible(problem)}` : ""}`);
}

/** Loading takes a second or two, so it waits for the first use. */
function lazyEmbedder(): Embedder {
  let loading: Promise<Embedder> | undefined;
  return {
    id: `${path.basename(MODEL.repository)}@${MODEL.revision.slice(0, 8)}`,
    async embed(texts, use) {
      loading ??= localEmbedder(MODEL, models);
      return (await loading).embed(texts, use);
    },
  };
}

async function downloadModel(): Promise<number> {
  const { repository, revision, sha256 } = MODEL;
  for (const file of ["config.json", "tokenizer_config.json", "special_tokens_map.json", "tokenizer.json", "onnx/model_quantized.onnx"]) {
    const target = path.join(models, repository, file);
    if (existsSync(target)) continue;
    console.error(`Downloading ${file}`);
    const response = await fetch(`https://huggingface.co/${repository}/resolve/${revision}/${file}`);
    if (!response.ok) throw new Error(`${file}: the server answered ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (file.endsWith(".onnx") && createHash("sha256").update(bytes).digest("hex") !== sha256) throw new Error("The model is not the expected file. Nothing was saved.");
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(`${target}.part`, bytes);
    await rename(`${target}.part`, target);
  }
  console.error("The search model is ready.");
  return 0;
}
