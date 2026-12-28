import * as z from "zod/v4";
import { TYPES, wikilinks } from "./note.js";

/** Characters that change what a person sees without being seen: controls, direction marks, zero width and odd line breaks. */
const HIDDEN = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]/;

/** Shows hidden characters as codes, so a terminal can't be told to erase or hide text. */
export function visible(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(new RegExp(HIDDEN, "g"), (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

const clean = (max: number) => z.string().trim().min(1).max(max).refine((text) => !HIDDEN.test(text.replace(/\r\n/g, "\n")), "Remove control or invisible characters");
export const line = (max: number) => clean(max).regex(/^[^\n\t"\\|]*$/, "Use one line, without tabs, quotes, backslashes or |");
export const noteName = z.string().trim().min(1).max(200);
export const scopeName = z.string().max(60).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case words joined by hyphens");

const REQUIRED = {
  create: ["title", "type", "scope", "summary"],
  update: ["target", "hash", "heading"],
  supersede: ["target", "hash", "title", "type", "scope", "summary"],
} as const;

/** What an agent sends, and also what a proposal file must still be when a person approves it. */
export const draftShape = z.strictObject({
  action: z.enum(["create", "update", "supersede"]),
  text: clean(8_000).min(20).describe("Markdown. One idea, with the reason and the numbers"),
  reason: line(200).describe("What happened that makes this worth keeping"),
  questions: z.array(line(200)).min(1).max(3).describe("Specific questions this must answer. They become tests of the memory"),
  title: line(120).optional().describe("create, supersede"),
  type: z.enum(TYPES).optional().describe("create, supersede"),
  scope: scopeName.optional().describe("create, supersede. Product, domain or global"),
  summary: line(140).optional().describe("The conclusion in one line. In update, only when it changed"),
  related: z.array(noteName).max(10).optional().describe("create, supersede. Notes on connected subjects"),
  target: noteName.optional().describe("update, supersede"),
  hash: z.string().max(64).optional().describe("update, supersede. From brain_read"),
  heading: line(200).optional().describe("update. Section to change, or a new one"),
  mode: z.enum(["add", "replace"]).optional().describe("update. Default add"),
  distinctFrom: z.array(noteName).max(20).optional().describe("create. Similar notes you read and confirmed to be about something else"),
}).superRefine((draft, context) => {
  for (const field of REQUIRED[draft.action]) {
    if (draft[field] === undefined) context.addIssue({ code: "custom", message: `${draft.action} needs ${field}`, path: [field] });
  }
});
export type Draft = z.infer<typeof draftShape>;

const linkList = (names: string[] = []) => `[${names.map((name) => `"[[${name}]]"`).join(", ")}]`;

/** Values were validated: one line, no quotes and no backslashes. */
export function frontmatter(fields: [string, string | undefined][]): string {
  const lines = fields.filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${value === "" || value!.startsWith("[") ? value : /^[\w-]+$/.test(value!) ? value : `"${value}"`}`.trimEnd());
  return `---\n${lines.join("\n")}\n---\n\n`;
}
export { linkList };

export function writeDraft(draft: Draft, created: string): string {
  return frontmatter([
    ["action", draft.action], ["created", created], ["target", draft.target], ["hash", draft.hash], ["heading", draft.heading], ["mode", draft.mode],
    ["title", draft.title], ["type", draft.type], ["scope", draft.scope], ["summary", draft.summary],
    ["related", draft.related && linkList(draft.related)], ["distinctFrom", draft.distinctFrom && linkList(draft.distinctFrom)],
    ["reason", draft.reason], ["questions", draft.questions.join(" | ")],
  ]) + draft.text.replace(/\r\n?/g, "\n").trim() + "\n";
}

/** A file can be edited or arrive from another computer, so it goes through the same rules again. */
export function readDraft(fields: Map<string, string>, text: string): { draft: Draft; created: string } | { problem: string } {
  const data: Record<string, unknown> = { text: text.trim() };
  for (const [key, value] of fields) {
    if (key === "created") continue;
    data[key] = key === "related" || key === "distinctFrom" ? wikilinks(value) : key === "questions" ? value.split(" | ") : value;
  }
  const parsed = draftShape.safeParse(data);
  const created = fields.get("created") ?? "";
  if (!parsed.success) return { problem: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(created)) return { problem: "created: use YYYY-MM-DD" };
  return { draft: parsed.data, created };
}

const SHAPES = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\bgithub_pat_\w{40,}/, /\bnpm_[A-Za-z0-9]{30,}/,
  /\bsk-(?=[\w-]*\d)(?=[\w-]*[A-Z])[\w-]{20,}/, /\b[rsp]k_(?:live|test)_\w{10,}/, /\bxox[abprs]-[\w-]{10,}/, /hooks\.slack\.com\/services\/\w/,
  /\bAIza[\w-]{35}/, /\beyJ[\w-]{15,}\.eyJ[\w-]{15,}\./, /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s:@/]{1,100}:(?![<${*])[^\s@/]{3,200}@/i,
  /\bBearer\s+(?=[\w.~+/-]{0,200}\d)[\w.~+/-]{16,}/,
];
const ASSIGNMENT = /(?:password|passwd|senha|secret|api[_-]?key|access[_-]?key|token)[\w-]{0,40}["']?\s{0,5}[:=]\s{0,5}["']?([^\s"',;<>]{8,200})/gi;

/** Shapes of well-known keys. It catches accidents, not a person who wants to hide one. */
export function hasSecret(text: string): boolean {
  if (SHAPES.some((shape) => shape.test(text))) return true;
  return [...text.matchAll(ASSIGNMENT)].some(([, value]) =>
    !/^(?:process\.|import\.|os\.|env\.|https?:|[${*[(])/.test(value!) && (/\d/.test(value!) || (/[a-z]/.test(value!) && /[A-Z]/.test(value!))));
}
