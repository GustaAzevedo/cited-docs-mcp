import { createHash } from "node:crypto";
import path from "node:path/posix";
import type { Section } from "./markdown.js";

export const TYPES = [
  "source", "concept", "stack", "playbook", "glossary", "domain-rule", "persona",
  "metric", "product", "feature", "outcome", "adr", "learning",
] as const;
export type NoteType = (typeof TYPES)[number];

export type LinkKind = "supersedes" | "related" | "sources" | "mentions";
export interface Link {
  to: string;
  kind: LinkKind;
}

export interface Note {
  /** File name without the extension. Unique in the vault, and what links use. */
  name: string;
  file: string;
  title: string;
  type: string;
  scope: string;
  status: string;
  summary: string;
  updated: string;
  reviewBy: string;
  owner: string;
  links: Link[];
  /** Text after the frontmatter. */
  body: string;
  sections: Section[];
  /** Changes with any edit. A change is refused when it was written against another version. */
  hash: string;
}

const WIKILINK = /\[\[([^\]|#\n]{1,200})(?:[#|][^\]\n]{0,200})?\]\]/g;

export function wikilinks(text: string): string[] {
  return [...new Set([...text.matchAll(WIKILINK)].map((match) => path.basename(match[1]!.trim())))];
}

/** Reads the small part of YAML that the vault uses: one value per key, and lists of links. */
export function splitFrontmatter(text: string): { fields: Map<string, string>; body: string } {
  const fields = new Map<string, string>();
  const plain = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!plain.startsWith("---\n")) return { fields, body: plain };
  const end = plain.indexOf("\n---", 3);
  if (end === -1) return { fields, body: plain };

  let key = "";
  for (const line of plain.slice(4, end).split("\n")) {
    const pair = /^([A-Za-z_][\w-]*):(.*)$/.exec(line);
    if (pair) {
      key = pair[1]!;
      fields.set(key, unquote(pair[2]!.trim()));
    } else if (key && /^\s+\S/.test(line)) {
      fields.set(key, `${fields.get(key)} ${line.trim()}`.trim());
    }
  }
  const bodyStart = plain.indexOf("\n", end + 1);
  return { fields, body: bodyStart === -1 ? "" : plain.slice(bodyStart + 1) };
}

function unquote(value: string): string {
  const quote = value[0];
  return value.length > 1 && (quote === '"' || quote === "'") && value.endsWith(quote) ? value.slice(1, -1) : value;
}

export function hashOf(text: string): string {
  return createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("hex").slice(0, 12);
}

export function parseNote(file: string, text: string, sections: Section[]): Note {
  const { fields, body } = splitFrontmatter(text);
  const field = (name: string) => fields.get(name) ?? "";
  const name = path.basename(file).replace(/\.(md|markdown)$/i, "");

  const links: Link[] = [];
  const seen = new Set<string>([name]);
  const add = (kind: LinkKind, value: string) => {
    for (const to of wikilinks(value)) {
      if (seen.has(to)) continue;
      seen.add(to);
      links.push({ to, kind });
    }
  };
  add("supersedes", field("supersedes"));
  add("related", field("related"));
  add("sources", field("sources"));
  add("mentions", body);

  return {
    name, file, body, sections, links,
    title: sections.find((section) => section.level > 0)?.headings[0] || name,
    type: field("type"),
    scope: field("scope"),
    status: field("status"),
    summary: field("summary"),
    updated: field("updated"),
    reviewBy: field("review_by"),
    owner: field("owner"),
    hash: hashOf(text),
  };
}
