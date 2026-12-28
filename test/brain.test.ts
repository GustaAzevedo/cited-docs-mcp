import { rm } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Brain, type SearchOptions } from "../src/brain.js";
import { VectorCache } from "../src/embedder.js";
import { fakeEmbedder, makeVault, noteText } from "./helpers.js";

let base = "";
afterEach(() => rm(base, { recursive: true, force: true }));
const open = async (files: Record<string, string>, embedder = true) => {
  const vault = await makeVault(files);
  base = vault.base;
  return Brain.open(vault.root, embedder ? { embedder: fakeEmbedder, cacheFolder: path.join(base, "cache") } : {});
};
const names = async (brain: Brain, query: string, options?: SearchOptions) => (await brain.search(query, options)).found.map(({ note }) => note.name);

describe("Brain", () => {
  it("shows only what is approved and current", async () => {
    const brain = await open({
      "20-knowledge/new.md": noteText("New queue", "queue on sqs", { supersedes: '["[[old]]"]' }),
      "90-archive/old.md": noteText("Old queue", "queue on rabbit", { status: "superseded" }),
      "20-knowledge/draft.md": noteText("Draft queue", "queue idea", { status: "draft" }),
      "00-inbox/raw.md": noteText("Raw queue", "queue"),
      "_system/rules.md": noteText("Queue rules", "queue"),
      "AGENTS.md": "# queue",
    });
    expect(await names(brain, "queue")).toEqual(["new"]);
  });
  it("hides a replaced note even when nobody changed its status", async () => {
    const brain = await open({ "a/new.md": noteText("New", "queue", { supersedes: '["[[old]]"]' }), "a/old.md": noteText("Old", "queue") });
    expect(await names(brain, "queue")).toEqual(["new"]);
  });
  it("does not let a draft hide an approved note", async () => {
    const brain = await open({ "a/new.md": noteText("New", "queue", { status: "draft", supersedes: '["[[old]]"]' }), "a/old.md": noteText("Old", "queue") });
    expect(await names(brain, "queue")).toEqual(["old"]);
  });
  it("searches one scope together with global, and lists only that scope", async () => {
    const brain = await open({
      "a/x.md": noteText("X", "cache"), "a/y.md": noteText("Y", "cache", { scope: "bank" }), "a/z.md": noteText("Z", "cache", { scope: "global" }),
    });
    expect((await names(brain, "cache", { scope: "shop" })).sort()).toEqual(["x", "z"]);
    expect(await names(brain, "", { scope: "shop", type: "adr" })).toEqual(["x"]);
  });
  it("still works with words only when there is no model", async () => {
    const brain = await open({ "a/x.md": noteText("X", "cache") }, false);
    expect(await names(brain, "cache")).toEqual(["x"]);
    expect((await brain.search("cache")).wordsOnly).toBe(true);
    expect(await brain.closePairs()).toEqual([]);
  });
  it("answers with words when the model fails or takes too long", async () => {
    const vault = await makeVault({ "a/x.md": noteText("X", "cache") });
    base = vault.base;
    const broken = { id: "broken", embed: () => Promise.reject(new Error("no tokenizer")) };
    const slow = { id: "slow", embed: () => new Promise<never>(() => undefined) };
    for (const embedder of [broken, slow]) {
      const brain = await Brain.open(vault.root, { embedder, patience: 50 });
      expect(await brain.search("cache")).toMatchObject({ wordsOnly: true, found: [{ note: { name: "x" } }] });
    }
  });
  it("says when only a draft talks about it", async () => {
    const brain = await open({ "a/x.md": noteText("X", "colors"), "a/y.md": noteText("Cubic weight", "formula", { status: "draft" }) });
    expect(await brain.search("cubic weight formula")).toMatchObject({ drafts: ["y"] });
  });
  it("does the same work only once when two searches arrive together", async () => {
    let computed = 0;
    const cache = new VectorCache({ id: "count", embed: (texts) => { computed += texts.length; return fakeEmbedder.embed(texts, "passage"); } });
    await Promise.all([cache.embed(["a", "b"]), cache.embed(["a", "b"])]);
    expect(computed).toBe(2);
  });
  it("only computes the vectors of texts that changed", async () => {
    base = (await makeVault({})).base;
    let computed = 0;
    const counting = { id: "count", embed: (texts: string[]) => { computed += texts.length; return fakeEmbedder.embed(texts, "passage"); } };
    const first = await new VectorCache(counting, base).embed(["a", "b", "a"]);
    const again = await new VectorCache(counting, base).embed(["a", "b", "c"]);
    expect(computed).toBe(3);
    expect(again[0]).toEqual(first[0]);
  });
});
