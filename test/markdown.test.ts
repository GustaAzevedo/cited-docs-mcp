import { describe, expect, it } from "vitest";
import { slugify, splitSections } from "../src/markdown.js";

const ids = (text: string) => splitSections("a.md", text).map((section) => section.id);

describe("splitSections", () => {
  it("gives each section its headings and exact lines", () => {
    const sections = splitSections("a.md", "intro\n\n# Top\ntext\n## Child\none\ntwo\n# Other\n");
    expect(sections.map(({ id, headings, startLine, endLine }) => ({ id, headings, startLine, endLine }))).toEqual([
      { id: "a.md", headings: [], startLine: 1, endLine: 2 },
      { id: "a.md#top", headings: ["Top"], startLine: 3, endLine: 4 },
      { id: "a.md#child", headings: ["Top", "Child"], startLine: 5, endLine: 7 },
      { id: "a.md#other", headings: ["Other"], startLine: 8, endLine: 8 },
    ]);
  });

  it("covers every line once, so a citation always points to the right place", () => {
    const text = "x\n# A\n\n```\n# no\n```\n## B\ny\n### C\n# D\nz";
    const sections = splitSections("a.md", text);
    expect(sections.flatMap((section) => section.lines).join("\n")).toBe(text);
    for (const section of sections) expect(section.lines).toHaveLength(section.endLine - section.startLine + 1);
  });

  it("does not take code for headings", () => {
    expect(ids("# A\n```bash\n# comment\n```\n# B")).toEqual(["a.md#a", "a.md#b"]);
    expect(ids("# A\n~~~\n```\n# comment\n~~~\n# B")).toEqual(["a.md#a", "a.md#b"]);
    expect(ids("# A\n````\n```\n# comment\n````\n# B")).toEqual(["a.md#a", "a.md#b"]);
    expect(ids("# A\n```inline``` text\n# B")).toEqual(["a.md#a", "a.md#b"]);
  });

  it("treats a code block that never closes as text until the end", () => {
    expect(ids("# A\n```\n# comment")).toEqual(["a.md#a"]);
  });

  it("gives different ids to repeated headings", () => {
    expect(ids("# A\n# A\n# A-1\n# A")).toEqual(["a.md#a", "a.md#a-1", "a.md#a-1-1", "a.md#a-2"]);
  });

  it("reads Windows line endings and a byte order mark", () => {
    const [section] = splitSections("a.md", "\uFEFF# A\r\ntext\r\n");
    expect(section).toMatchObject({ id: "a.md#a", endLine: 2, lines: ["# A", "text"] });
  });

  it("keeps closing marks out of the title, except when they belong to it", () => {
    const titles = splitSections("a.md", "## One ##\n## C#\n## ##\n#hashtag").map((s) => s.headings.at(-1));
    expect(titles).toEqual(["One", "C#", ""]);
  });

  it("has nothing to say about an empty file", () => {
    expect(ids("")).toEqual([]);
    expect(ids("\n \n")).toEqual([]);
  });

  it.each([
    ["repeated headings", "# a\n".repeat(20_000)],
    ["hashes", "# " + "#".repeat(900_000)],
    ["spaces", "#" + " ".repeat(900_000) + "x"],
    ["fences", "```\n".repeat(200_000)],
    ["backticks", "`".repeat(900_000) + "x`"],
  ])("stays fast with a hostile file: %s", (_name, text) => {
    const start = performance.now();
    splitSections("a.md", text);
    expect(performance.now() - start).toBeLessThan(1_000);
  });
});

describe("slugify", () => {
  it("follows the links that GitHub creates", () => {
    expect(slugify("Port already in use?")).toBe("port-already-in-use");
    expect(slugify("Configuração & deploy")).toBe("configuração--deploy");
  });
});
