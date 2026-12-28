import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/** Turns text into a list of numbers. Texts with close meanings get close numbers. */
export interface Embedder {
  readonly id: string;
  embed(texts: string[], use: "query" | "passage"): Promise<Float32Array[]>;
}

export interface Model {
  repository: string;
  revision: string;
  sha256: string;
  pooling: "cls" | "mean";
  prefix: { query: string; passage: string };
  /** Above this closeness, two texts may be about the same subject. Chosen with the development half of bench/. */
  same: number;
}

/** Won the comparison in lab/. From IBM, Apache-2.0. */
export const GRANITE: Model = {
  repository: "onnx-community/granite-embedding-97m-multilingual-r2-ONNX",
  revision: "536a9f241cb3f02a9c5995a1e708c784bd274859",
  sha256: "704c1ebca5fbb7cd83ced41827658ac4c9990c64f7f2874d22b78044e5022e22",
  pooling: "cls",
  prefix: { query: "", passage: "" },
  same: 0.82,
};

/** Memory grows with the length of the longest text, so long notes are read only up to here. Words still cover the rest. */
const MAX_TOKENS = 1_024;

/** Runs a model on this computer. It only reads files that are already in the folder, and never downloads. */
export async function localEmbedder(model: Model, folder: string): Promise<Embedder> {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.allowRemoteModels = false;
  env.localModelPath = folder;
  const extract = await pipeline("feature-extraction", model.repository, { dtype: "q8" });
  const shorten = (text: string) => {
    const tokens = extract.tokenizer.encode(text).length;
    return tokens > MAX_TOKENS ? text.slice(0, Math.floor((text.length * MAX_TOKENS) / tokens)) : text;
  };
  return {
    id: `${path.basename(model.repository)}@${model.revision.slice(0, 8)}`,
    async embed(texts, use) {
      const output = await extract(texts.map((text) => model.prefix[use] + shorten(text)), { pooling: model.pooling, normalize: true });
      return (output.tolist() as number[][]).map((row) => Float32Array.from(row));
    },
  };
}

/** Keeps the vectors of texts seen before. The file can be deleted at any time: it is rebuilt from the notes. */
export class VectorCache {
  readonly #embedder: Embedder;
  readonly #file: string | undefined;
  #vectors: Map<string, Float32Array> | undefined;
  #queue: Promise<unknown> = Promise.resolve();

  constructor(embedder: Embedder, folder?: string) {
    this.#embedder = embedder;
    this.#file = folder && path.join(folder, `${embedder.id.replace(/[^\w.-]/g, "_")}.json`);
  }

  /** Calls wait for each other, so two searches never do the same work twice. */
  embed(texts: string[]): Promise<Float32Array[]> {
    const next = this.#queue.then(() => this.#embed(texts));
    this.#queue = next.catch(() => undefined);
    return next;
  }

  async #embed(texts: string[]): Promise<Float32Array[]> {
    const known = (this.#vectors ??= await this.#read());
    const wanted = new Map(texts.map((text) => [createHash("sha256").update(text).digest("base64url"), text]));
    const missing = [...wanted].filter(([key]) => !known.has(key));
    let saved = performance.now();
    for (const [key, text] of missing) {
      // One at a time: inside a batch, this kind of model gives the same text a slightly different vector.
      known.set(key, (await this.#embedder.embed([text], "passage"))[0]!);
      if (performance.now() - saved > 5_000) {
        await this.#write(known);
        saved = performance.now();
      }
    }
    const stale = [...known.keys()].filter((key) => !wanted.has(key));
    for (const key of stale) known.delete(key);
    if (missing.length > 0 || stale.length > 0) await this.#write(known);
    return texts.map((text) => known.get(createHash("sha256").update(text).digest("base64url"))!);
  }

  async #read(): Promise<Map<string, Float32Array>> {
    try {
      const saved = Object.entries(JSON.parse(await readFile(this.#file!, "utf8")) as Record<string, string>);
      return new Map(saved.map(([key, value]) => [key, new Float32Array(new Uint8Array(Buffer.from(value, "base64")).buffer)]));
    } catch {
      return new Map();
    }
  }

  async #write(vectors: Map<string, Float32Array>): Promise<void> {
    if (!this.#file) return;
    const data = Object.fromEntries([...vectors].map(([key, { buffer, byteOffset, byteLength }]) => [key, Buffer.from(buffer, byteOffset, byteLength).toString("base64")]));
    try {
      await mkdir(path.dirname(this.#file), { recursive: true });
      const temporary = `${this.#file}.${process.pid}`;
      await writeFile(temporary, JSON.stringify(data));
      await rename(temporary, this.#file);
    } catch (error) {
      console.error(`Can't save the search cache: ${(error as Error).message}`);
    }
  }
}

/** Both sides have length one, so the product is the cosine. */
export function similarity(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i]! * b[i]!;
  return sum;
}
