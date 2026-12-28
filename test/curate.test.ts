import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Interface } from "node:readline/promises";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Brain } from "../src/brain.js";
import { approve, listProposals, propose } from "../src/curate.js";
import { hasSecret, type Draft } from "../src/draft.js";
import { finish, writeInside } from "../src/files.js";
import { check, health } from "../src/health.js";
import { changeSection, planChange, planPromotion, readQuestions } from "../src/plan.js";
import { difference, review } from "../src/review.js";
import { fakeEmbedder, makeVault, noteText } from "./helpers.js";

const LIMIT = 0.8;
const CACHE = "40-products/shop/decisions/cache-rules.md";
const cache = noteText("Cache rules", "Keep prices in cache for five minutes.\n\n## Limits\n\nNever store card numbers. Up to 100 MB.\n\n## Owner\n\nPlatform team.", { review_by: "2020-01-01" });
let base: string;
let root: string;
let state: string;
let brain: Brain;
beforeEach(async () => {
  ({ base, root } = await makeVault({ [CACHE]: cache, "20-knowledge/other.md": noteText("Other", "unrelated words about fonts and colors") }));
  state = path.join(base, "state");
  brain = await Brain.open(root, { embedder: fakeEmbedder });
});
afterEach(() => rm(base, { recursive: true, force: true }));

const read = (file: string) => readFile(path.join(root, file), "utf8");
const hash = async (name: string) => (await brain.snapshot()).byName.get(name)!.hash;
const common = { reason: "It came up in a review", questions: ["How do we send messages?"] };
const queue: Draft = { action: "create", text: "Messages go through a queue, so a slow consumer never blocks a sale.", title: "Fila de mensagens é padrão", type: "adr", scope: "shop", summary: "Queues decouple sales", ...common };
const update = async (extra: Partial<Draft> = {}): Promise<Draft> => ({ action: "update", target: "cache-rules", hash: await hash("cache-rules"), heading: "Limits", text: "Alert when it reaches 80 MB.", ...common, ...extra });
const replacement = async (): Promise<Draft> => ({ action: "supersede", target: "cache-rules", hash: await hash("cache-rules"), text: "Prices leave the cache when the product changes.", title: "Cache by event", type: "adr", scope: "shop", summary: "Cache is cleared by events", ...common });

/** Answers the questions of the review in order, and keeps what a person would see. */
async function decide(...answers: string[]): Promise<string> {
  const seen: string[] = [];
  const terminal = { question: async (text: string) => { seen.push(text); return answers.shift() ?? "q"; } } as unknown as Interface;
  await review(brain, state, LIMIT, terminal, (text) => seen.push(text));
  return seen.join("\n");
}

describe("propose", () => {
  it("leaves the approved notes untouched, and nobody finds the proposal", async () => {
    await propose(brain, queue, LIMIT);
    expect(await read(CACHE)).toBe(cache);
    expect((await brain.search("queue slow consumer")).found.map(({ note }) => note.name)).not.toContain("fila-de-mensagens-e-padrao");
    expect(await listProposals(root)).toHaveLength(1);
  });
  it("refuses to repeat a note, and says which one", async () => {
    const twin: Draft = { ...queue, title: "Prices cache", summary: "About Cache rules", text: cache.split("---\n")[2]! };
    await expect(propose(brain, twin, LIMIT)).rejects.toMatchObject({ similar: [{ note: { name: "cache-rules" } }] });
    await expect(propose(brain, { ...twin, distinctFrom: ["cache-rules"] }, LIMIT)).resolves.toBeDefined();
  });
  it("refuses a second proposal with the same text or the same name", async () => {
    await propose(brain, queue, LIMIT);
    await expect(propose(brain, { ...queue, title: "Another" }, LIMIT)).rejects.toThrow("already waiting");
    await expect(propose(brain, { ...queue, type: "stack", text: "Something else about the same name." }, LIMIT)).rejects.toThrow("already waiting");
  });
  it("refuses a change written against an old version", async () => {
    const draft = await update();
    await writeFile(path.join(root, CACHE), `${cache}\nedited`);
    await expect(propose(brain, draft, LIMIT)).rejects.toThrow("changed since you read it");
  });
  it("refuses links to notes that don't exist, also in an update", async () => {
    await expect(propose(brain, { ...queue, text: `${queue.text} See [[nothing]].` }, LIMIT)).rejects.toThrow("nothing");
    await expect(propose(brain, await update({ text: "Alert at 80 MB, see [[nothing]]." }), LIMIT)).rejects.toThrow("nothing");
  });
  it("refuses secrets", async () => {
    await expect(propose(brain, { ...queue, text: `Remember this. DB_PASSWORD=${"hunter2".repeat(2)}` }, LIMIT)).rejects.toThrow("password or key");
  });
  it("does not write through a link that leaves the vault", async () => {
    const outside = path.join(base, "outside");
    await mkdir(outside);
    await symlink(outside, path.join(root, "00-inbox"), "junction");
    await expect(propose(brain, queue, LIMIT)).rejects.toThrow("is a link");
    expect(await readdir(outside)).toEqual([]);
  });
});

// The marks are removed when the test runs, so no scanner takes these inventions for real keys.
describe("secrets", () => {
  it.each([
    "DB~_PASSWORD=h~unter2hunter2", '{"~password": "~Correct1Horse"}', "aw~s_secret_access_key~ = wJalrXUtnFEMI7MDENG", "cl~ient_secret~=abc123def456",
    "po~stgres://user~:s3cret@host/db", "Au~thorization: Beare~r abc.def123456789012", "sk~_live_abc~defghij1234", "AS~IAABCDEF~GHIJKLMNOP",
    "np~m_abcdefghijklmnop~qrstuvwxyz0123456789", "ht~tps://hooks.slack.~com/services/T0/B0/x", "--~---BEGIN RSA ~PRIVATE KEY-----", "gh~p_abcdefghijklmnop~qrstuvwxyz0123456789",
  ])("finds %s", (text) => expect(hasSecret(text.replaceAll("~", ""))).toBe(true));
  it.each([
    "token = process.env.API_TOKEN", "token: autenticacao", "secret: https://vault.example.com/1", "task-sk-this-is-a-long-kebab-name-here", "The token expires after 15 minutes",
    "postgres://localhost:5432/db", "password: ${DB_PASSWORD_2}",
  ])("lets %s pass", (text) => expect(hasSecret(text)).toBe(false));
});

describe("review", () => {
  it("creates the note in the folder of its type, ready to be found, with its questions as tests", async () => {
    await propose(brain, queue, LIMIT);
    await decide("a");
    expect((await brain.search("queue slow consumer")).found[0]!.note).toMatchObject({ file: "40-products/shop/decisions/fila-de-mensagens-e-padrao.md", status: "canonical", owner: "team" });
    expect(readQuestions(await brain.snapshot())).toEqual([{ question: "How do we send messages?", note: "fila-de-mensagens-e-padrao" }]);
    expect(await read("log.md")).toContain("create · [[fila-de-mensagens-e-padrao]]");
    expect(await listProposals(root)).toEqual([]);
  });
  it("shows a rule that would be deleted", async () => {
    await propose(brain, await update({ mode: "replace", text: "Up to 200 MB per service is fine." }), LIMIT);
    expect(await decide("s")).toMatch(/- \| Never store card numbers\. Up to 100 MB\.\n\+ \| Up to 200 MB/);
    expect(await read(CACHE)).toBe(cache);
  });
  it("adds to one section, keeps every other line and renews the review date", async () => {
    await propose(brain, await update({ summary: "Prices stay five minutes" }), LIMIT);
    await decide("a");
    const text = await read(CACHE);
    expect(text).toContain("Up to 100 MB.\n\nAlert when it reaches 80 MB.\n\n## Owner\n\nPlatform team.");
    expect(text).toContain('summary: "Prices stay five minutes"');
    expect(text).not.toMatch(/review_by: 2020|updated: 2026-01-01/);
  });
  it("keeps Windows line endings", async () => {
    await writeFile(path.join(root, CACHE), cache.replace(/\n/g, "\r\n"));
    await propose(brain, await update(), LIMIT);
    await decide("a");
    expect((await read(CACHE)).replace(/\r\n/g, "")).not.toContain("\n");
  });
  it("keeps the old decision as history, and only finds the new one", async () => {
    await propose(brain, await replacement(), LIMIT);
    await decide("a");
    const names = (await brain.search("cache prices")).found.map(({ note }) => note.name);
    expect(names[0]).toBe("cache-by-event");
    expect(names).not.toContain("cache-rules");
    expect(await read("90-archive/cache-rules.md")).toContain("status: superseded");
  });
  it("warns again about repeated knowledge, because the vault may have grown since the proposal", async () => {
    await propose(brain, queue, LIMIT);
    await writeFile(path.join(root, "20-knowledge/late.md"), noteText("Fila de mensagens é padrão 2", queue.text, { summary: queue.summary! }));
    expect(await decide("s")).toContain("! May repeat: late");
  });
  it("keeps the reason of a rejection", async () => {
    await propose(brain, queue, LIMIT);
    await decide("r", "We already decided this");
    expect(await read("log.md")).toMatch(/reject · create-fila\S+ · We already decided this/);
    expect(await listProposals(root)).toEqual([]);
  });
  it.each([
    ["type: product\nscope: ../../../out", "scope"], ["type: nope\nscope: shop", "type"], ["type: adr", "needs scope"],
  ])("does not trust a proposal file that was edited: %s", async (fields, problem) => {
    await mkdir(path.join(root, "00-inbox/proposals"), { recursive: true });
    await writeFile(path.join(root, "00-inbox/proposals/x.md"), `---\naction: create\ncreated: 2026-01-01\ntitle: Escaped\nsummary: s\nreason: r\nquestions: q\n${fields}\n---\n\nTwenty characters or more here.\n`);
    const seen = await decide("a");
    expect(seen).toContain("This file is broken");
    expect(seen).toContain(problem);
    expect(await readdir(base)).toEqual(["state", "vault"].filter((name) => name === "vault"));
  });
  it("refuses when the note changed while a person was deciding", async () => {
    await propose(brain, await update(), LIMIT);
    const [proposal] = await listProposals(root);
    if (!proposal || !("draft" in proposal)) throw new Error("no proposal");
    const plan = planChange(proposal.draft, proposal.created, await brain.snapshot());
    await writeFile(path.join(root, CACHE), `${cache}\nedited by a person`);
    await expect(approve(brain, state, plan, proposal)).rejects.toThrow("changed");
    expect(await read(CACHE)).toContain("edited by a person");
  });
  it("completes a change that was interrupted", async () => {
    const plan = planChange(await replacement(), "2026-02-02", await brain.snapshot());
    await mkdir(state);
    await writeFile(path.join(state, "unfinished.json"), JSON.stringify(plan.changes));
    await writeFile(path.join(root, plan.changes.writes[0]![0]), "half");
    await finish(root, state);
    expect((await brain.search("cache prices")).found[0]!.note.name).toBe("cache-by-event");
    await expect(read(CACHE)).rejects.toThrow();
    expect(await finish(root, state)).toBeUndefined();
  });
  it("accepts a vault opened through another path, such as a link or a short Windows name", async () => {
    const alias = path.join(base, "alias");
    await symlink(root, alias, "junction");
    await writeInside(alias, "20-knowledge/new.md", "x");
    expect(await read("20-knowledge/new.md")).toBe("x");
  });
  it("never writes outside the vault", async () => {
    for (const file of ["../out.md", "a/../../out.md", path.join(base, "out.md"), "."]) await expect(writeInside(root, file, "x")).rejects.toThrow("outside the vault");
  });
});

describe("git", () => {
  const git = (...args: string[]) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  beforeEach(async () => {
    await writeFile(path.join(root, "20-knowledge/Decisão.md"), noteText("Decisão", "sobre outra coisa"));
    git("init", "-q", "-b", "main");
    git("config", "user.name", "t");
    git("config", "user.email", "t@example.com");
    git("config", "core.autocrlf", "false");
    git("add", ".");
    git("commit", "-qm", "start");
  });
  it("never approves on the main branch", async () => {
    await propose(brain, queue, LIMIT);
    await expect(decide("a")).rejects.toThrow("switch -c");
    expect(git("log", "--oneline").trim().split("\n")).toHaveLength(1);
  });
  it("records only its own files, also when a name has accents", async () => {
    git("switch", "-qc", "learnings");
    await writeFile(path.join(root, "20-knowledge/unfinished.md"), "a person is writing this");
    await propose(brain, { ...(await replacement()), target: "Decisão", hash: await hash("Decisão") }, LIMIT);
    expect(await decide("a")).toContain("Recorded in git");
    expect(git("status", "--short", "-uall").trim()).toBe("?? 20-knowledge/unfinished.md");
    expect(git("ls-files", "-z")).not.toContain("20-knowledge/Decisão.md");
  });
  it("says why a commit failed, and health remembers it", async () => {
    git("switch", "-qc", "learnings");
    await writeFile(path.join(root, ".git/hooks/pre-commit"), "#!/bin/sh\necho blocked by the hook >&2\nexit 1\n", { mode: 0o755 });
    await propose(brain, queue, LIMIT);
    expect(await decide("a")).toContain("blocked by the hook");
    expect((await health(brain, LIMIT)).join("\n")).toContain("not recorded in git: 40-products/shop/decisions/fila-de-mensagens-e-padrao.md");
  });
});

describe("changeSection", () => {
  const body = "# T\n\nintro\n\n## A\n\none two three four five six\n\n## B\n\nlast\n";
  it("replaces one section, and refuses to lose most of it", () => {
    expect(changeSection(body, "A", "replace", "one two three four five seven")).toBe(body.replace("six", "seven"));
    expect(() => changeSection(body, "A", "replace", "short")).toThrow("less than half");
  });
  it("creates a section that is missing, only when adding", () => {
    expect(changeSection(body, "C", "add", "new")).toMatch(/last\n\n## C\n\nnew\n$/);
    expect(() => changeSection(body, "C", "replace", "new")).toThrow("no section");
  });
  it("refuses a code block that would swallow the rest", () => {
    expect(() => changeSection(body, "A", "add", "```\nopen")).toThrow("not closed");
  });
  it("keeps every fact after twenty changes", () => {
    let text = body;
    for (let i = 0; i < 20; i++) text = changeSection(text, i % 2 ? "A" : "B", "add", `fact ${i}.`);
    for (let i = 0; i < 20; i++) expect(text).toContain(`fact ${i}.`);
    expect(text).toContain("intro");
  });
});

describe("the rest", () => {
  it("shows what left and what arrived", () => {
    expect(difference("a\nb\nc", "a\nx\nc")).toBe("  | a\n- | b\n+ | x\n  | c");
    expect(difference("", "== fake\u001b[2K")).toBe("+ | == fake\\u001b[2K");
  });
  it("promotes a complete draft, and says what is missing in the others", async () => {
    await writeFile(path.join(root, "20-knowledge/idea.md"), noteText("Idea", "text", { status: "draft", related: "[[other]], [[cache-rules]]" }));
    await writeFile(path.join(root, "20-knowledge/bare.md"), noteText("Bare", "text", { status: "draft", summary: "" }));
    const plan = planPromotion("idea", "2026-02-02", await brain.snapshot());
    expect(plan.changes.writes[0]![1]).toMatch(/status: canonical[\s\S]*updated: 2026-02-02[\s\S]*related: \[\[other\]\], \[\[cache-rules\]\]/);
    const snapshot = await brain.snapshot();
    expect(() => planPromotion("bare", "2026-02-02", snapshot)).toThrow("summary");
  });
  it("points to what needs care", async () => {
    await writeFile(path.join(root, "20-knowledge/twin.md"), cache);
    await writeFile(path.join(root, "20-knowledge/odd.md"), noteText("Odd", "see [[ghost]]", { status: "Canonical" }));
    await writeFile(path.join(root, "20-knowledge/late.md"), noteText("Late", "see [[ghost]]"));
    const report = (await health(brain, LIMIT)).join("\n");
    for (const line of ["may say the same thing: twin = cache-rules", "review date passed: cache-rules (2020-01-01)", "late -> ghost", "no links in or out: other", "20-knowledge/odd.md (Canonical)"]) expect(report).toContain(line);
  });
  it("notices when a question stops finding its note", async () => {
    await mkdir(path.join(root, "_system"));
    await writeFile(path.join(root, "_system/brain-questions.tsv"), "cache prices\tcache-rules\nanything\tgone\n");
    expect((await check(brain)).map((row) => row.rank)).toEqual([1, 0]);
  });
});
