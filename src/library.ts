import { constants } from "node:fs";
import { lstat, open, readdir, realpath } from "node:fs/promises";
import path from "node:path";
import { splitSections, type Section } from "./markdown.js";

export const LIMITS = {
  files: 2_000,
  fileBytes: 1_000_000,
  totalBytes: 50_000_000,
  depth: 12,
} as const;

export interface Library {
  sections: Section[];
  files: string[];
  /** The whole text of each file, by name. */
  texts: Map<string, string>;
  /** Other files the caller asked for by name. */
  extra: Map<string, string>;
  /** What was left out, so that an incomplete answer never looks complete. */
  skipped: { path: string; reason: string }[];
}

interface CachedFile {
  stamp: string;
  bytes: number;
  text: string;
  sections: Section[];
}

/**
 * Reads every Markdown file under one folder.
 *
 * Callers never give it a path. They ask for sections that this scan found,
 * so a request can't point to a file outside the folder.
 */
export class LibraryReader {
  readonly #root: string;
  #cache = new Map<string, CachedFile>();
  #last: { key: string; library: Library } | undefined;
  #pending: Promise<Library> | undefined;

  readonly #extra: string[];

  private constructor(root: string, extra: string[]) {
    this.#root = root;
    this.#extra = extra;
  }

  get root(): string {
    return this.#root;
  }

  static async open(folder: string, extra: string[] = []): Promise<LibraryReader> {
    const root = await realpath(folder);
    if (!(await lstat(root)).isDirectory()) throw new Error("Not a folder");
    return new LibraryReader(root, extra);
  }

  /**
   * Calls that arrive together share one scan. Files that did not change are not
   * read again, and when nothing changed the answer is the same object as before.
   */
  load(): Promise<Library> {
    this.#pending ??= this.#scan().finally(() => {
      this.#pending = undefined;
    });
    return this.#pending;
  }

  async #scan(): Promise<Library> {
    const library: Library = { sections: [], files: [], texts: new Map(), extra: new Map(), skipped: [] };
    const next = new Map<string, CachedFile>();
    let totalBytes = 0;

    const visit = async (folder: string, depth: number): Promise<void> => {
      const relative = this.#relative(folder) || ".";
      if (depth > LIMITS.depth) {
        library.skipped.push({ path: relative, reason: "too many folder levels" });
        return;
      }
      let entries;
      try {
        entries = await readdir(folder, { withFileTypes: true });
      } catch {
        library.skipped.push({ path: relative, reason: "can't be read" });
        return;
      }
      entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

      for (const entry of entries) {
        // Hidden folders and files often hold settings and keys.
        if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
        const full = path.join(folder, entry.name);
        const name = this.#relative(full);
        if (entry.isSymbolicLink()) {
          library.skipped.push({ path: name, reason: "links are not followed" });
        } else if (entry.isDirectory()) {
          await visit(full, depth + 1);
        } else if (entry.isFile() && /\.(md|markdown)$/i.test(entry.name)) {
          if (library.files.length >= LIMITS.files) {
            library.skipped.push({ path: name, reason: `more than ${LIMITS.files} files` });
            continue;
          }
          const file = await this.#read(full, name, LIMITS.totalBytes - totalBytes);
          if ("reason" in file) {
            library.skipped.push({ path: name, reason: file.reason });
            continue;
          }
          totalBytes += file.bytes;
          next.set(name, file);
          library.files.push(name);
          library.texts.set(name, file.text);
          for (const section of file.sections) library.sections.push(section);
        }
      }
    };

    await visit(this.#root, 0);
    for (const name of this.#extra) {
      const file = await this.#read(path.join(this.#root, name), name, LIMITS.fileBytes);
      if ("reason" in file) continue;
      next.set(name, file);
      library.extra.set(name, file.text);
    }
    this.#cache = next;
    const key = JSON.stringify([[...next].map(([name, file]) => [name, file.stamp]), library.skipped]);
    if (this.#last?.key !== key) this.#last = { key, library };
    return this.#last.library;
  }

  async #read(full: string, name: string, bytesLeft: number): Promise<CachedFile | { reason: string }> {
    let handle;
    try {
      // A folder can be swapped for a link after it was listed. Check where the path really ends.
      if ((await realpath(full)) !== full) return { reason: "links are not followed" };
      handle = await open(full, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
      const stat = await handle.stat();
      if (!stat.isFile()) return { reason: "not a regular file" };
      if (stat.size > LIMITS.fileBytes) return { reason: `larger than ${LIMITS.fileBytes} bytes` };
      if (stat.size > bytesLeft) return { reason: `the folder has more than ${LIMITS.totalBytes} bytes` };

      const stamp = `${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}`;
      const cached = this.#cache.get(name);
      if (cached?.stamp === stamp) return cached;

      const buffer = await handle.readFile();
      if (buffer.includes(0)) return { reason: "not a text file" };
      const text = buffer.toString("utf8");
      return { stamp, bytes: buffer.length, text, sections: splitSections(name, text) };
    } catch {
      return { reason: "can't be read" };
    } finally {
      await handle?.close();
    }
  }

  #relative(full: string): string {
    return path.relative(this.#root, full).split(path.sep).join("/");
  }
}
