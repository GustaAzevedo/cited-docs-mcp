import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Embedder } from "../src/embedder.js";

/** Counts words into a short vector. Texts that share words are close, and no model is needed. */
export const fakeEmbedder: Embedder = {
  id: "fake",
  async embed(texts) {
    return texts.map((text) => {
      const vector = new Float32Array(256);
      for (const word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
        let hash = 7;
        for (const char of word) hash = (hash * 31 + char.charCodeAt(0)) % 256;
        vector[hash]! += 1;
      }
      const length = Math.hypot(...vector) || 1;
      return vector.map((value) => value / length);
    });
  },
};

export interface Fields {
  status?: string; type?: string; scope?: string; summary?: string; related?: string; supersedes?: string; review_by?: string;
}

export const noteText = (title: string, body: string, fields: Fields = {}) => {
  const all = { type: "adr", scope: "shop", status: "canonical", summary: `About ${title}`, owner: "team", updated: "2026-01-01", review_by: "", sources: "[]", supersedes: "[]", related: "[]", ...fields };
  return `---\n${Object.entries(all).map(([key, value]) => `${key}: ${value}`).join("\n")}\n---\n\n# ${title}\n\n${body}\n`;
};

export async function makeVault(files: Record<string, string>): Promise<{ base: string; root: string }> {
  const base = await mkdtemp(path.join(tmpdir(), "brain-"));
  const root = path.join(base, "vault");
  await mkdir(root);
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), text);
  }
  return { base, root };
}
