import type { Section } from "./markdown.js";

export interface Match {
  section: Section;
  score: number;
  /** Query words found in the section. */
  matched: string[];
}

/** Words too common to say what a question is about, in English and Portuguese. */
const STOPWORDS = new Set(
  ("a an and are as at be by can could did do does for from had has have how i if in into is it its may me my of on or our " +
    "should that the their them there they this to was we were what when where which who why will with would you your " +
    "ao aos as com como da das de do dos e ela ele em entre eu essa esse esta este foi isso mais mas meu minha na nas no nos " +
    "o os ou para pela pelo por posso qual quais quando que quem se sem ser seu sua sao tem um uma voce").split(" "),
);

/** Lower case, no accents, letters and digits only. "Configuração" and "configuracao" are one word. */
function split(text: string): string[] {
  const plain = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return plain.match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** "Fridays" finds "Friday". It is the only word ending that the search understands. */
function singular(word: string): string {
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

function words(text: string): string[] {
  return split(text).map(singular);
}

const K1 = 1.2;
const B = 0.75;
/** A word in the heading says more about a section than one in its body. */
const HEADING_WEIGHT = 3;

/** Ranks sections by BM25, the usual formula for keyword search. */
export class SearchIndex {
  readonly #sections: Section[];
  readonly #postings = new Map<string, Map<number, number>>();
  readonly #lengths: number[] = [];
  readonly #averageLength: number;

  constructor(sections: Section[]) {
    this.#sections = sections;
    let total = 0;
    sections.forEach((section, index) => {
      const body = words(section.lines.join("\n"));
      const headings = words(section.headings.join(" "));
      for (const word of body) this.#count(word, index, 1);
      for (const word of headings) this.#count(word, index, HEADING_WEIGHT);
      const length = body.length + headings.length * HEADING_WEIGHT;
      this.#lengths.push(length);
      total += length;
    });
    this.#averageLength = total / Math.max(1, sections.length);
  }

  search(query: string, limit: number): Match[] {
    const all = split(query);
    const meaningful = all.filter((word) => !STOPWORDS.has(word));
    // The key is what the index knows, and the value is what the person typed.
    const asked = new Map((meaningful.length > 0 ? meaningful : all).map((word) => [singular(word), word]));

    const found = new Map<number, { score: number; matched: string[] }>();
    for (const [key, word] of asked) {
      const postings = this.#postings.get(key);
      if (!postings) continue;
      const idf = Math.log(1 + (this.#sections.length - postings.size + 0.5) / (postings.size + 0.5));
      for (const [index, frequency] of postings) {
        const lengthRatio = this.#lengths[index]! / this.#averageLength;
        const score = (idf * frequency * (K1 + 1)) / (frequency + K1 * (1 - B + B * lengthRatio));
        const entry = found.get(index) ?? { score: 0, matched: [] };
        entry.score += score;
        entry.matched.push(word);
        found.set(index, entry);
      }
    }

    return [...found]
      .sort(([a, x], [b, y]) => y.score - x.score || a - b)
      .slice(0, limit)
      .map(([index, { score, matched }]) => ({
        section: this.#sections[index]!, score, matched,
      }));
  }

  #count(word: string, index: number, weight: number): void {
    let postings = this.#postings.get(word);
    if (!postings) this.#postings.set(word, (postings = new Map()));
    postings.set(index, (postings.get(index) ?? 0) + weight);
  }
}

/** The lines around the one with most query words, so the reader can judge the match. */
export function excerpt(section: Section, matched: string[], maxCharacters: number): string {
  const wanted = new Set(matched.map(singular));
  let best = 0;
  let bestHits = 0;
  section.lines.forEach((line, index) => {
    if (index === 0 && section.level > 0) return; // The heading is already in the answer.
    const hits = new Set(words(line).filter((word) => wanted.has(word))).size;
    if (hits > bestHits) [best, bestHits] = [index, hits];
  });
  const from = bestHits > 0 ? best : section.level > 0 ? 1 : 0;
  return clip(section.lines.slice(from, from + 8).join("\n").trim(), maxCharacters);
}

/** Cuts text without splitting an emoji or another character stored as a pair. */
export function clip(text: string, maxCharacters: number): string {
  if (text.length <= maxCharacters) return text;
  const code = text.charCodeAt(maxCharacters - 1);
  const splitsPair = code >= 0xd800 && code <= 0xdbff;
  return text.slice(0, splitsPair ? maxCharacters - 1 : maxCharacters) + "…";
}
