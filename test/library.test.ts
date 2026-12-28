import { appendFile, mkdir, mkdtemp, open, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LibraryReader, LIMITS } from "../src/library.js";

let base: string;
let root: string;

beforeEach(async () => {
  base = await mkdtemp(path.join(tmpdir(), "cited-docs-"));
  root = path.join(base, "docs");
  await mkdir(root);
});
afterEach(() => rm(base, { recursive: true, force: true }));

const write = async (name: string, content: string | Buffer) => {
  const full = path.join(root, name);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, content);
};

describe("LibraryReader", () => {
  it("reads Markdown files in every folder, in a fixed order", async () => {
    await write("b.md", "# B");
    await write("a/z.markdown", "# Z");
    await write("notes.txt", "# not Markdown");
    expect((await (await LibraryReader.open(root)).load()).files).toEqual(["a/z.markdown", "b.md"]);
  });

  it("leaves hidden files and dependencies alone", async () => {
    await write(".env.md", "SECRET");
    await write(".git/a.md", "SECRET");
    await write("node_modules/x/README.md", "# X");
    expect((await (await LibraryReader.open(root)).load()).files).toEqual([]);
  });

  it("does not follow a linked folder to the outside", async () => {
    const outside = path.join(base, "docs-private");
    await mkdir(outside);
    await writeFile(path.join(outside, "secret.md"), "# Secret");
    // A junction needs no special permission on Windows. Other systems ignore the type.
    await symlink(outside, path.join(root, "shortcut"), "junction");
    const library = await (await LibraryReader.open(root)).load();
    expect(library.files).toEqual([]);
    expect(library.skipped).toEqual([{ path: "shortcut", reason: "links are not followed" }]);
  });

  it.skipIf(process.platform === "win32")("does not follow a linked file to the outside", async () => {
    await writeFile(path.join(base, "secret.md"), "# Secret");
    await symlink(path.join(base, "secret.md"), path.join(root, "innocent.md"));
    const library = await (await LibraryReader.open(root)).load();
    expect(library.files).toEqual([]);
    expect(library.skipped).toHaveLength(1);
  });

  it("says which files it left out and why", async () => {
    await write("binary.md", Buffer.from([35, 32, 0, 1, 2]));
    await write("ok.md", "# Ok");
    const huge = await open(path.join(root, "huge.md"), "w");
    await huge.truncate(LIMITS.fileBytes + 1);
    await huge.close();
    const library = await (await LibraryReader.open(root)).load();
    expect(library.files).toEqual(["ok.md"]);
    expect(library.skipped).toEqual([
      { path: "binary.md", reason: "not a text file" },
      { path: "huge.md", reason: "larger than 1000000 bytes" },
    ]);
  });

  it("stops at a fixed depth", async () => {
    await write(`${"d/".repeat(LIMITS.depth + 1)}deep.md`, "# Deep");
    const library = await (await LibraryReader.open(root)).load();
    expect(library.files).toEqual([]);
    expect(library.skipped[0]!.reason).toBe("too many folder levels");
  });

  it("survives bytes that are not valid text", async () => {
    await write("latin1.md", Buffer.from([35, 32, 0xe7, 0xe3, 10, 111, 107]));
    expect((await (await LibraryReader.open(root)).load()).sections).toHaveLength(1);
  });

  it("notices files that are added, changed and removed", async () => {
    await write("a.md", "# A");
    const reader = await LibraryReader.open(root);
    const first = await reader.load();
    expect(await reader.load()).toBe(first);

    await appendFile(path.join(root, "a.md"), "\n# More");
    await write("b.md", "# B");
    expect((await reader.load()).sections.map((s) => s.id)).toEqual(["a.md#a", "a.md#more", "b.md#b"]);

    await unlink(path.join(root, "a.md"));
    expect((await reader.load()).files).toEqual(["b.md"]);
  });

  it("refuses a folder that does not exist, and a file in its place", async () => {
    await write("a.md", "# A");
    await expect(LibraryReader.open(path.join(root, "nothing"))).rejects.toThrow();
    await expect(LibraryReader.open(path.join(root, "a.md"))).rejects.toThrow();
  });
});
