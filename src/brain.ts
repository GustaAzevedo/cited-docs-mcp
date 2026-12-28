import { VectorCache, similarity, type Embedder } from "./embedder.js";
import { LibraryReader, type Library } from "./library.js";
import { parseNote, type Note } from "./note.js";
import { QUESTIONS } from "./plan.js";
import { SearchIndex } from "./search.js";

/** Folders and files that hold rules, not knowledge. */
const OUTSIDE = /^(_system|00-inbox|\.)|^[^/]+$/;

export interface Snapshot {
  notes: Note[];
  byName: Map<string, Note>;
  /** Names used by more than one file. Links to them are ambiguous. */
  repeated: string[];
  /** For each replaced note, the approved note that took its place. */
  replacedBy: Map<string, string>;
  /** Links in both directions, by name. */
  neighbors: Map<string, Set<string>>;
  library: Library;
}

export interface SearchOptions {
  scope?: string | undefined;
  type?: string | undefined;
  limit?: number;
  /** For the lab only: turns one signal off, or uses the original fusion. */
  signals?: { words?: boolean; meaning?: boolean; plainFusion?: boolean };
}

export interface Found {
  note: Note;
  score: number;
  /** Closeness in meaning, from -1 to 1. Missing when only words were compared. */
  meaning?: number;
}

export interface Answer {
  found: Found[];
  /** How many notes passed the filters. Useful when there was no question. */
  total: number;
  /** The model is missing, broken or still reading the vault. */
  wordsOnly: boolean;
  /** Notes nobody approved yet, that share most of the words of the question. */
  drafts: string[];
}

export interface Settings {
  embedder?: Embedder;
  cacheFolder?: string;
  /** How long a search waits for the model before it answers with words only. */
  patience?: number;
}

/** From Cormack et al. (2009). It was not tuned here. */
const RRF = 60;
const CANDIDATES = 50;

export class Brain {
  readonly #reader: LibraryReader;
  readonly #settings: Settings;
  readonly #cache: VectorCache | undefined;
  #last: { library: Library; snapshot: Snapshot } | undefined;
  #indexes = new WeakMap<Snapshot, SearchIndex>();

  private constructor(reader: LibraryReader, settings: Settings) {
    this.#reader = reader;
    this.#settings = settings;
    this.#cache = settings.embedder && new VectorCache(settings.embedder, settings.cacheFolder);
  }

  static async open(vault: string, settings: Settings = {}): Promise<Brain> {
    return new Brain(await LibraryReader.open(vault, [QUESTIONS]), settings);
  }

  get root(): string {
    return this.#reader.root;
  }

  async snapshot(): Promise<Snapshot> {
    const library = await this.#reader.load();
    if (this.#last?.library !== library) this.#last = { library, snapshot: takeSnapshot(library) };
    return this.#last.snapshot;
  }

  /** Reads the vault with the model before anyone asks. */
  async warmUp(): Promise<void> {
    if (this.#cache) await this.#vectorsOf((await this.snapshot()).notes);
  }

  async search(query: string, options: SearchOptions = {}): Promise<Answer> {
    const { limit = 5, scope, type, signals = {} } = options;
    const snapshot = await this.snapshot();
    const { notes } = snapshot;
    const fits = (note: Note) => (type === undefined || note.type === type) && (scope === undefined || note.scope === scope || note.scope === "global");
    const allowed = (note: Note) => fits(note) && isCurrent(note, snapshot);

    // With no question, the filters alone answer "which decisions does this product have?".
    if (query.trim() === "") {
      const all = notes.filter((note) => allowed(note) && (scope === undefined || note.scope === scope));
      return { found: all.slice(0, limit).map((note) => ({ note, score: 0 })), total: all.length, wordsOnly: false, drafts: [] };
    }

    const scores = new Map<number, number>();
    const add = (index: number, amount: number) => scores.set(index, (scores.get(index) ?? 0) + amount);
    const byWords = this.#indexOf(snapshot).search(query, notes.length);
    if (signals.words !== false) {
      // A note that has one word of a long question gets a small vote. The original fusion gives it a full one.
      byWords.filter(({ index }) => allowed(notes[index]!)).slice(0, CANDIDATES)
        .forEach(({ index, coverage }, rank) => add(index, (signals.plainFusion ? 1 : coverage) / (RRF + rank + 1)));
    }
    const closeness = signals.meaning === false ? undefined : await this.#closeness(query, notes);
    if (closeness) {
      closeness.map((meaning, index) => ({ meaning, index })).filter(({ index }) => allowed(notes[index]!))
        .sort((a, b) => b.meaning - a.meaning).slice(0, CANDIDATES).forEach(({ index }, rank) => add(index, 1 / (RRF + rank + 1)));
    }

    const found = [...scores].sort(([a, x], [b, y]) => y - x || a - b).slice(0, limit)
      .map(([index, score]) => ({ note: notes[index]!, score, ...(closeness && { meaning: closeness[index]! }) }));
    const drafts = byWords.filter(({ index, coverage }) => coverage >= 0.5 && notes[index]!.status === "draft" && fits(notes[index]!)).slice(0, 3).map(({ index }) => notes[index]!.name);
    return { found, total: scores.size, wordsOnly: closeness === undefined, drafts };
  }

  /** Approved notes that say something close to this text, closest first. */
  async similar(title: string, text: string, limit = 5): Promise<Found[]> {
    if (!this.#cache) return [];
    const snapshot = await this.snapshot();
    const vectors = await this.#vectorsOf(snapshot.notes);
    const [vector] = await this.#settings.embedder!.embed([`${title}\n${text}`], "passage");
    return snapshot.notes
      .map((note, index) => ({ note, meaning: similarity(vector!, vectors[index]!) }))
      .filter(({ note }) => isCurrent(note, snapshot))
      .sort((a, b) => b.meaning - a.meaning).slice(0, limit)
      .map(({ note, meaning }) => ({ note, meaning, score: meaning }));
  }

  /** Pairs of approved notes that are close in meaning, closest first. */
  async closePairs(limit = 50): Promise<{ a: string; b: string; meaning: number }[]> {
    if (!this.#cache) return [];
    const snapshot = await this.snapshot();
    const vectors = await this.#vectorsOf(snapshot.notes);
    const current = snapshot.notes.map((note, index) => ({ note, vector: vectors[index]! })).filter(({ note }) => isCurrent(note, snapshot));
    const pairs: { a: string; b: string; meaning: number }[] = [];
    current.forEach((a, index) => {
      for (const b of current.slice(index + 1)) pairs.push({ a: a.note.name, b: b.note.name, meaning: similarity(a.vector, b.vector) });
    });
    return pairs.sort((x, y) => y.meaning - x.meaning).slice(0, limit);
  }

  async #closeness(query: string, notes: Note[]): Promise<number[] | undefined> {
    if (!this.#cache) return undefined;
    const work = (async () => {
      const vectors = await this.#vectorsOf(notes);
      const [vector] = await this.#settings.embedder!.embed([query], "query");
      return vectors.map((other) => similarity(vector!, other));
    })();
    let timer: NodeJS.Timeout | undefined;
    const tired = new Promise<undefined>((resolve) => { timer = setTimeout(resolve, this.#settings.patience ?? 10_000, undefined); });
    try {
      return await Promise.race([work, tired]);
    } catch (error) {
      console.error(`The search model failed, so only words were compared: ${(error as Error).message}`);
      return undefined;
    } finally {
      clearTimeout(timer);
      work.catch(() => undefined);
    }
  }

  #indexOf(snapshot: Snapshot): SearchIndex {
    let index = this.#indexes.get(snapshot);
    if (!index) {
      index = new SearchIndex(snapshot.notes.map((note) => ({
        title: `${note.title} ${note.name.replaceAll("-", " ")} ${note.summary}`, body: note.body,
      })));
      this.#indexes.set(snapshot, index);
    }
    return index;
  }

  /** One vector for each note. Notes hold one idea, and in the lab a vector for each section did not help. */
  #vectorsOf(notes: Note[]): Promise<Float32Array[]> {
    return this.#cache!.embed(notes.map((note) => `${note.title}\n${note.summary}\n${note.body}`));
  }
}

export function isCurrent(note: Note, { replacedBy }: Snapshot): boolean {
  return note.status === "canonical" && !replacedBy.has(note.name);
}

function takeSnapshot(library: Library): Snapshot {
  const sections = Map.groupBy(library.sections, (section) => section.file);
  const notes = library.files.filter((file) => !OUTSIDE.test(file))
    .map((file) => parseNote(file, library.texts.get(file)!, sections.get(file) ?? []));

  const byName = new Map<string, Note>();
  const repeated = new Set<string>();
  for (const note of notes) {
    if (byName.has(note.name)) repeated.add(note.name);
    else byName.set(note.name, note);
  }
  const replacedBy = new Map<string, string>();
  const neighbors = new Map<string, Set<string>>(notes.map((note) => [note.name, new Set()]));
  for (const note of notes) {
    for (const { to, kind } of note.links) {
      if (kind === "supersedes" && note.status === "canonical") replacedBy.set(to, note.name);
      if (!byName.has(to)) continue;
      neighbors.get(note.name)!.add(to);
      neighbors.get(to)!.add(note.name);
    }
  }
  return { notes, byName, repeated: [...repeated], replacedBy, neighbors, library };
}
