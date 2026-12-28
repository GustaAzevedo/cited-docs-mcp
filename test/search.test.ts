import { describe, expect, it } from "vitest";
import { clip, SearchIndex } from "../src/search.js";

const index = (...documents: [string, string][]) => new SearchIndex(documents.map(([title, body]) => ({ title, body })));
const order = (documents: [string, string][], query: string) => index(...documents).search(query, 10).map((match) => match.index);

describe("SearchIndex", () => {
  it("puts a word in the title above the same word in the text", () => {
    expect(order([["Setup", "rollback once"], ["Rollback", "steps here"]], "rollback")).toEqual([1, 0]);
  });
  it("ignores case, accents and plural", () => {
    expect(order([["A", "Devoluções às sextas"], ["B", "Fridays"]], "SEXTA")).toEqual([0]);
    expect(order([["A", "CONFIGURAÇÃO"]], "configuracao")).toEqual([0]);
  });
  it("ignores common words, unless the question has nothing else", () => {
    expect(order([["A", "how to do it"], ["B", "deploy"]], "how do I deploy")).toEqual([1]);
    expect(order([["A", "how to do it"], ["B", "deploy"]], "how to")).toEqual([0]);
  });
  it("says how much of the question was found, and unknown words count against it", () => {
    const documents: [string, string][] = [["A", "deploy"], ["B", "other"]];
    expect(index(...documents).search("deploy", 1)[0]!.coverage).toBeCloseTo(1);
    expect(index(...documents).search("deploy zebra quokka", 1)[0]!.coverage).toBeLessThan(0.4);
  });
  it("is not confused by names that exist inside JavaScript", () => {
    for (const word of ["constructor", "__proto__", "toString"]) expect(order([["A", "text"]], word)).toEqual([]);
  });
  it("returns nothing for an empty index or a query without words", () => {
    expect(order([], "text")).toEqual([]);
    expect(order([["A", "text"]], "?!")).toEqual([]);
  });
  it("never splits an emoji when it cuts text", () => {
    expect(clip("ab😀cd", 3)).toBe("ab…");
  });
});
