import path from "node:path/posix";
import { isCurrent, type Brain, type Found, type Snapshot } from "./brain.js";
import { frontmatter, linkList, type Draft } from "./draft.js";
import type { Changes } from "./files.js";
import { splitSections } from "./markdown.js";
import { wikilinks, type Note, type NoteType } from "./note.js";

export const ARCHIVE = "90-archive";
export const QUESTIONS = "_system/brain-questions.tsv";
const LOG = "log.md";
/** A replaced section may not lose more than this share of its text. */
const SMALLEST_REPLACEMENT = 0.5;

const REVIEW_MONTHS: Partial<Record<NoteType, number>> = {
  concept: 12, stack: 6, playbook: 6, glossary: 6, "domain-rule": 6, persona: 6, metric: 3, product: 6, feature: 6, learning: 3,
};

/** A refusal that says how to fix the request, and shows the notes involved. */
export class Refusal extends Error {
  readonly similar: Found[];
  constructor(message: string, similar: Found[] = []) {
    super(message);
    this.similar = similar;
  }
}

/** Exactly what an approval will do. A person sees this, and this is what is applied. */
export interface Plan {
  changes: Changes;
  /** Name of the note that will hold the knowledge. */
  note: string;
  /** The text that changes, before and after. */
  before: string;
  after: string;
}

export function planChange(draft: Draft, created: string, snapshot: Snapshot): Plan {
  const target = draft.target === undefined || draft.action === "create" ? undefined : currentNote(draft.target, snapshot);
  if (target && target.hash !== draft.hash) throw new Refusal(`${target.name} changed since you read it. Read it again and use the new hash.`);
  const missing = [...(draft.related ?? []), ...wikilinks(draft.text)].filter((link) => !snapshot.byName.has(link));
  if (missing.length > 0) throw new Refusal(`These linked notes don't exist: ${[...new Set(missing)].join(", ")}.`);

  const writes: Changes["writes"] = [];
  const removes: string[] = [];
  let name: string;
  let before = "";
  let after: string;

  if (draft.action === "update") {
    name = target!.name;
    const original = snapshot.library.texts.get(target!.file)!;
    const text = original.replace(/\r\n?/g, "\n");
    const body = changeSection(target!.body, draft.heading!, draft.mode ?? "add", draft.text);
    let head = setField(text.slice(0, text.length - target!.body.length), "updated", created);
    if (target!.reviewBy) head = setField(head, "review_by", reviewDate(target!.type as NoteType, created));
    if (draft.summary) head = setField(head, "summary", `"${draft.summary}"`);
    const next = head + body;
    writes.push([target!.file, original.includes("\r\n") ? next.replace(/\n/g, "\r\n") : next]);
    before = `${draft.summary ? `Summary: ${target!.summary}\n` : ""}${sectionText(target!.body, draft.heading!)}`;
    after = `${draft.summary ? `Summary: ${draft.summary}\n` : ""}${sectionText(body, draft.heading!)}`;
  } else {
    name = nameOf(draft.title!);
    if (snapshot.byName.has(name)) throw new Refusal(`A note called ${name} already exists. Update it, or choose a title that shows the difference.`);
    const type = draft.type!;
    const heading = /^\s*#\s/.test(draft.text) ? "" : `# ${draft.title}\n\n`;
    after = `${heading}${draft.text.replace(/\r\n?/g, "\n").trim()}\n`;
    writes.push([`${folderOf(type, draft.scope!, snapshot.notes)}/${name}.md`, frontmatter([
      ["type", type], ["scope", draft.scope], ["status", "canonical"], ["summary", draft.summary], ["owner", (target ?? snapshot.notes[0])?.owner || "unknown"],
      ["updated", created], ["review_by", reviewDate(type, created)], ["sources", "[]"],
      ["supersedes", linkList(target ? [target.name] : [])], ["related", linkList(draft.related)],
    ]) + after]);
    if (target) {
      before = target.body.trim();
      const archived = `${ARCHIVE}/${path.basename(target.file)}`;
      if (snapshot.library.texts.has(archived)) throw new Refusal(`The archive already has a file called ${path.basename(target.file)}.`);
      writes.push([archived, setField(snapshot.library.texts.get(target.file)!.replace(/\r\n?/g, "\n"), "status", "superseded")]);
      removes.push(target.file);
    }
  }

  const questions = readQuestions(snapshot).map((row) => (row.note === target?.name ? { ...row, note: name } : row));
  for (const question of draft.questions) if (!questions.some((row) => row.question === question && row.note === name)) questions.push({ question, note: name });
  writes.push([QUESTIONS, questions.map((row) => `${row.question}\t${row.note}\n`).join("")]);
  writes.push(logLine(snapshot, `${created} · ${draft.action} · [[${name}]]${draft.action === "supersede" ? ` · [[${target!.name}]]` : ""}`));
  return { changes: { writes, removes, message: `brain: ${draft.action} ${name}` }, note: name, before, after };
}

/** A draft that a person wrote by hand, or that was in the vault before this tool, becomes approved knowledge. */
export function planPromotion(name: string, today: string, snapshot: Snapshot): Plan {
  const note = snapshot.byName.get(name);
  if (!note || note.status !== "draft") throw new Refusal(`No draft is called ${name}.`);
  const absent = [["type", note.type], ["scope", note.scope], ["summary", note.summary]].filter(([, value]) => !value).map(([key]) => key);
  if (absent.length > 0) throw new Refusal(`${name} still needs: ${absent.join(", ")}.`);
  let text = snapshot.library.texts.get(note.file)!.replace(/\r\n?/g, "\n");
  text = setField(setField(text, "status", "canonical"), "updated", today);
  text = setField(text, "review_by", reviewDate(note.type as NoteType, today));
  return {
    changes: { writes: [[note.file, text], logLine(snapshot, `${today} · promote · [[${name}]]`)], removes: [], message: `brain: promote ${name}` },
    note: name, before: "", after: note.body.trim(),
  };
}

/** What a person should know before saying yes. */
export async function warningsFor(brain: Brain, draft: Draft, closeAbove: number | undefined): Promise<string[]> {
  const { notes } = await brain.snapshot();
  const warnings: string[] = [];
  if (draft.scope && !notes.some((note) => note.scope === draft.scope)) warnings.push(`"${draft.scope}" is a new scope. The vault has: ${scopesOf(notes).join(", ")}`);
  if (draft.action === "create") {
    if (closeAbove === undefined) warnings.push("The search model is off, so repeated subjects were not checked");
    // The limit misses some repeated notes, but the right one was always among the closest. So a person sees them every time.
    for (const { note, meaning } of await brain.similar(draft.title!, `${draft.summary}\n${draft.text}`, 5)) {
      warnings.push(`${meaning! >= (closeAbove ?? 1) ? "May repeat" : "Closest"}: ${note.name}: ${note.summary}${draft.distinctFrom?.includes(note.name) ? " (the agent says it is another subject)" : ""}`);
    }
  }
  return warnings;
}

export async function closeNotes(brain: Brain, draft: Draft, closeAbove: number | undefined): Promise<Found[]> {
  if (closeAbove === undefined) return [];
  const near = await brain.similar(draft.title!, `${draft.summary}\n${draft.text}`);
  return near.filter(({ meaning }) => meaning !== undefined && meaning >= closeAbove);
}

export function scopesOf(notes: Note[]): string[] {
  return [...new Set(notes.map((note) => note.scope).filter(Boolean))].sort();
}

/** The questions that approved notes promised to answer. They are the vault's own tests. */
export function readQuestions({ library }: Snapshot): { question: string; note: string }[] {
  return (library.extra.get(QUESTIONS) ?? "").split(/\r?\n/).map((line) => line.split("\t"))
    .filter((cells) => cells.length === 2 && cells[0] && cells[1]).map(([question, note]) => ({ question: question!, note: note! }));
}

export function logLine({ library }: Snapshot, entry: string): [string, string] {
  const log = library.texts.get(LOG) ?? "# log\n\n";
  return [LOG, `${log.replace(/\n*$/, "\n")}- ${entry}\n`];
}

/** Changes one section and keeps every other line as it was. */
export function changeSection(body: string, heading: string, mode: "add" | "replace", text: string): string {
  const lines = body.split("\n");
  const sections = splitSections("", body).filter((section) => section.level > 0);
  const titles = sections.map((section) => section.headings.at(-1)!);
  const matches = sections.filter((section) => section.headings.at(-1) === heading);
  if (matches.length > 1) throw new Refusal(`More than one section is called "${heading}". Supersede the note instead.`);
  const section = matches[0];
  let result: string;
  if (!section) {
    if (mode === "replace") throw new Refusal(`The note has no section called "${heading}". It has: ${titles.join(", ")}.`);
    result = `${body.trimEnd()}\n\n## ${heading}\n\n${text.trim()}\n`;
  } else {
    const current = lines.slice(section.startLine, section.endLine).join("\n").trim();
    if (mode === "replace" && text.trim().length < current.length * SMALLEST_REPLACEMENT) {
      throw new Refusal("The new text is less than half of the current one, so facts may be lost. Keep what is still true, or supersede the note.");
    }
    const next = mode === "add" ? `${current}\n\n${text.trim()}`.trim() : text.trim();
    const after = lines.slice(section.endLine).join("\n");
    result = `${lines.slice(0, section.startLine).join("\n")}\n\n${next}\n${after ? `\n${after}` : ""}`;
  }
  // A code block left open would turn the rest of the note into code.
  const left = splitSections("", result).map((entry) => entry.headings.at(-1));
  if (titles.some((title) => !left.includes(title))) throw new Refusal("After this change, other sections disappear. Check for a code block that was not closed.");
  return result;
}

function sectionText(body: string, heading: string): string {
  return splitSections("", body).find((section) => section.headings.at(-1) === heading)?.lines.join("\n").trim() ?? "";
}

function currentNote(name: string, snapshot: Snapshot): Note {
  const note = snapshot.byName.get(name);
  if (note && isCurrent(note, snapshot)) return note;
  const by = snapshot.replacedBy.get(name);
  throw new Refusal(by ? `${name} was replaced by ${by}. Work on that one.`
    : note?.status === "draft" ? `${name} is a draft. A person must promote it first.` : `No approved note is called ${name}.`);
}

export function nameOf(title: string): string {
  const name = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
  if (!name) throw new Refusal("The title needs letters or numbers.");
  return name;
}

function folderOf(type: NoteType, scope: string, notes: Note[]): string {
  switch (type) {
    case "source": return "10-sources";
    case "learning": return "50-learnings";
    case "stack": return "20-knowledge/stack";
    case "playbook": return "20-knowledge/playbooks";
    case "concept": return "20-knowledge/concepts";
    case "domain-rule": return `30-domains/${scope}/regras`;
    case "glossary": case "persona": case "metric": return `30-domains/${scope}`;
    case "product": return `40-products/${scope}`;
    case "feature": return `40-products/${scope}/features`;
    case "outcome": return `40-products/${scope}/outcomes`;
    case "adr": return notes.some((note) => note.scope === scope && note.file.startsWith("40-products/")) ? `40-products/${scope}/decisions` : "20-knowledge/decisions";
  }
}

function reviewDate(type: NoteType, from: string): string {
  const months = REVIEW_MONTHS[type];
  if (!months) return "";
  const [year, month, day] = from.split("-").map(Number) as [number, number, number];
  // Day 31 plus one month is the last day of that month, not the third of the next one.
  const last = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, last))).toISOString().slice(0, 10);
}

function setField(text: string, key: string, value: string): string {
  const end = text.indexOf("\n---", 3);
  if (!text.startsWith("---\n") || end === -1) throw new Refusal("The note has no metadata block at the top.");
  const kept: string[] = [];
  let skipping = false;
  let done = false;
  for (const line of text.slice(0, end).split("\n")) {
    // The value of the old field may continue in indented lines.
    if (skipping && /^\s+\S/.test(line)) continue;
    skipping = line.startsWith(`${key}:`);
    if (skipping) done = true;
    kept.push(skipping ? `${key}: ${value}`.trimEnd() : line);
  }
  if (!done) kept.push(`${key}: ${value}`.trimEnd());
  return kept.join("\n") + text.slice(end);
}

