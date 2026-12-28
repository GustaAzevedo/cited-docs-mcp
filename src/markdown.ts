/** One heading and the text under it, up to the next heading of any level. */
export interface Section {
  /** Stable reference, such as `guides/setup.md#install`. */
  id: string;
  file: string;
  /** Headings from the top of the file to this one. */
  headings: string[];
  level: number;
  /** Lines in the file, counting from 1, both included. */
  startLine: number;
  endLine: number;
  lines: string[];
}

/** The same rule GitHub uses, so an id is also a link that works there. */
export function slugify(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
    .replace(/ /g, "-");
}

/** Splits a file into sections. Lines that look like headings inside code blocks are only text. */
export function splitSections(file: string, text: string): Section[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
  if (lines.at(-1) === "") lines.pop();

  const sections: Section[] = [];
  const used = new Set<string>();
  const repeats = new Map<string, number>();
  const parents: { level: number; title: string }[] = [];
  let fence: { char: string; length: number } | undefined;
  let current: Section = {
    id: file, file, headings: [], level: 0, startLine: 1, endLine: 1, lines: [],
  };

  const close = (endLine: number) => {
    current.endLine = endLine;
    if (current.lines.some((line) => line.trim() !== "")) sections.push(current);
  };

  lines.forEach((line, index) => {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (marker) {
      const run = marker[1]!;
      const rest = marker[2]!;
      if (!fence) {
        // A backtick after the opening run means inline code, not a block.
        if (run[0] === "~" || !rest.includes("`")) fence = { char: run[0]!, length: run.length };
      } else if (run[0] === fence.char && run.length >= fence.length && rest.trim() === "") {
        fence = undefined;
      }
    }

    const heading = fence || marker ? null : /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/.exec(line);
    if (!heading) {
      current.lines.push(line);
      return;
    }

    close(index);
    const level = heading[1]!.length;
    const title = stripClosingHashes((heading[2] ?? "").trim());
    while (parents.length > 0 && parents.at(-1)!.level >= level) parents.pop();
    parents.push({ level, title });

    const base = slugify(title);
    let slug = base;
    // The counter is kept between headings, so a file with the same one 100,000 times is still fast.
    let repeat = repeats.get(base) ?? 0;
    while (used.has(slug)) slug = `${base}-${++repeat}`;
    repeats.set(base, repeat);
    used.add(slug);

    current = {
      id: `${file}#${slug}`,
      file,
      headings: parents.map((parent) => parent.title),
      level,
      startLine: index + 1,
      endLine: index + 1,
      lines: [line],
    };
  });
  close(lines.length);
  return sections;
}

/** `## Title ##` is the heading "Title"; `## C#` stays "C#". Written as a scan to stay linear. */
function stripClosingHashes(title: string): string {
  let end = title.length;
  while (end > 0 && title[end - 1] === "#") end--;
  if (end === title.length) return title;
  if (end === 0) return "";
  return /\s/.test(title[end - 1]!) ? title.slice(0, end).trimEnd() : title;
}
