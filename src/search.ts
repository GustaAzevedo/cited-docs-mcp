/** Text to index. Words in the title count more than words in the body. */
export interface Document {
  title: string;
  body: string;
}

export interface Match {
  /** Position of the document in the list given to the index. */
  index: number;
  score: number;
  /** How much of the query the document covers, from 0 to 1. Rare words count more. */
  coverage: number;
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
/** A word in the title says more about a document than one in its body. */
const HEADING_WEIGHT = 3;

/** Ranks documents by BM25, the usual formula for keyword search. */
export class SearchIndex {
  readonly #size: number;
  readonly #postings = new Map<string, Map<number, number>>();
  readonly #lengths: number[] = [];
  readonly #averageLength: number;

  constructor(documents: Document[]) {
    this.#size = documents.length;
    let total = 0;
    documents.forEach((document, index) => {
      const body = words(document.body);
      const headings = words(document.title);
      for (const word of body) this.#count(word, index, 1);
      for (const word of headings) this.#count(word, index, HEADING_WEIGHT);
      const length = body.length + headings.length * HEADING_WEIGHT;
      this.#lengths.push(length);
      total += length;
    });
    this.#averageLength = total / Math.max(1, documents.length);
  }

  search(query: string, limit: number): Match[] {
    const all = split(query);
    const meaningful = all.filter((word) => !STOPWORDS.has(word));
    const asked = new Set((meaningful.length > 0 ? meaningful : all).map(singular));

    const found = new Map<number, { score: number; known: number }>();
    let total = 0;
    for (const word of asked) {
      const postings = this.#postings.get(word);
      const count = postings?.size ?? 0;
      const idf = Math.log(1 + (this.#size - count + 0.5) / (count + 0.5));
      total += idf;
      if (!postings) continue;
      for (const [index, frequency] of postings) {
        const lengthRatio = this.#lengths[index]! / this.#averageLength;
        const score = (idf * frequency * (K1 + 1)) / (frequency + K1 * (1 - B + B * lengthRatio));
        const entry = found.get(index) ?? { score: 0, known: 0 };
        entry.score += score;
        entry.known += idf;
        found.set(index, entry);
      }
    }

    return [...found]
      .sort(([a, x], [b, y]) => y.score - x.score || a - b)
      .slice(0, limit)
      .map(([index, { score, known }]) => ({ index, score, coverage: known / total }));
  }

  #count(word: string, index: number, weight: number): void {
    let postings = this.#postings.get(word);
    if (!postings) this.#postings.set(word, (postings = new Map()));
    postings.set(index, (postings.get(index) ?? 0) + weight);
  }
}

/** Cuts text without splitting an emoji or another character stored as a pair. */
export function clip(text: string, maxCharacters: number): string {
  if (text.length <= maxCharacters) return text;
  const code = text.charCodeAt(maxCharacters - 1);
  const splitsPair = code >= 0xd800 && code <= 0xdbff;
  return text.slice(0, splitsPair ? maxCharacters - 1 : maxCharacters) + "…";
}
