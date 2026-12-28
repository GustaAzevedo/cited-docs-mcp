import { describe, expect, it } from "vitest";
import { splitSections } from "../src/markdown.js";
import { clip, excerpt, SearchIndex } from "../src/search.js";

const index = (text: string) => new SearchIndex(splitSections("a.md", text));
const ids = (text: string, query: string) => index(text).search(query, 10).map((match) => match.section.id);

describe("SearchIndex", () => {
  it("puts a word in the heading above the same word in the text", () => {
    expect(ids("# Setup\nrollback once\n# Rollback\nsteps here", "rollback")).toEqual(["a.md#rollback", "a.md#setup"]);
  });

  it("gives more weight to rare words", () => {
    const text = "# A\norder order order\n# B\norder refund\n# C\norder\n# D\norder";
    expect(ids(text, "order refund")[0]).toBe("a.md#b");
  });

  it("ignores case, accents and plural", () => {
    expect(ids("# A\nDevoluções às sextas\n# B\nFridays", "SEXTA")).toEqual(["a.md#a"]);
    expect(ids("# A\nCONFIGURAÇÃO", "configuracao")).toEqual(["a.md#a"]);
    expect(ids("# A\nFridays only", "friday")).toEqual(["a.md#a"]);
  });

  it("ignores common words, unless the question has nothing else", () => {
    expect(ids("# A\nhow to do it\n# B\ndeploy", "how do I deploy")).toEqual(["a.md#b"]);
    expect(ids("# A\nhow to do it\n# B\ndeploy", "how to")).toEqual(["a.md#a"]);
  });

  it("returns nothing when no word is found", () => {
    expect(ids("# A\ntext", "zebra")).toEqual([]);
    expect(ids("# A\ntext", "?!")).toEqual([]);
    expect(ids("", "text")).toEqual([]);
  });

  it("reports the words as they were typed", () => {
    expect(index("# A\none status order").search("Statuses status orders zebra", 1)[0]!.matched).toEqual(["status", "orders"]);
  });

  it("is not confused by words that are names inside JavaScript", () => {
    for (const word of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
      expect(ids("# A\ntext", word)).toEqual([]);
      expect(ids(`# A\n${word}`, word)).toEqual(["a.md#a"]);
    }
  });
});

describe("excerpt", () => {
  it("starts at the line with most of the words", () => {
    const [section] = splitSections("a.md", "# A\nfirst\nsecond retry\nretry limit here\nlast");
    expect(excerpt(section!, ["retry", "limit"], 300)).toBe("retry limit here\nlast");
  });

  it("never splits an emoji", () => {
    expect(clip("ab😀cd", 3)).toBe("ab…");
    expect(clip("ab😀cd", 4)).toBe("ab😀…");
  });
});
