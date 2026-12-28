import { describe, expect, it } from "vitest";
import { hashOf, parseNote, splitFrontmatter, wikilinks } from "../src/note.js";
import { splitSections } from "../src/markdown.js";

describe("frontmatter", () => {
  it("reads values, quotes and the three ways of writing a list of links", () => {
    const text = '---\ntype: adr\nsummary: "One: two"\nrelated: [[a]], [[b]]\nsources: ["[[c]]"]\nsupersedes:\n  - "[[d]]"\n---\n# T\nsee [[e|name]] and [[a]]';
    const note = parseNote("x/my-note.md", text, splitSections("", splitFrontmatter(text).body));
    expect(note).toMatchObject({ name: "my-note", title: "T", type: "adr", summary: "One: two" });
    expect(note.links).toEqual([
      { to: "d", kind: "supersedes" }, { to: "a", kind: "related" }, { to: "b", kind: "related" },
      { to: "c", kind: "sources" }, { to: "e", kind: "mentions" },
    ]);
  });
  it("accepts Windows line endings, and gives the same hash for the same text", () => {
    expect(splitFrontmatter("---\r\ntype: adr\r\n---\r\nbody\r\n")).toMatchObject({ body: "body\n" });
    expect(hashOf("a\r\nb")).toBe(hashOf("a\nb"));
  });
  it("treats a block that never closes as text", () => {
    expect(splitFrontmatter("---\ntype: adr\nbody").fields.size).toBe(0);
  });
  it("is not confused by a key called __proto__", () => {
    expect(splitFrontmatter("---\n__proto__: x\n---\n").fields.get("__proto__")).toBe("x");
  });
  it("uses only the name of a link that has a path", () => {
    expect(wikilinks("[[../../secret]] [[folder/note#part]]")).toEqual(["secret", "note"]);
  });
});
