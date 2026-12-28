import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Brain } from "./brain.js";
import { today } from "./curate.js";
import { hasSecret } from "./draft.js";
import { writeInside } from "./files.js";
import { splitFrontmatter } from "./note.js";
import { readQuestions, Refusal } from "./plan.js";

const GAPS = "00-inbox/gaps";
const MAX_GAPS = 200;

export interface Gap {
  question: string;
  scope: string;
  /** The days somebody asked it. The same day counts once. */
  days: string[];
  file: string;
}

const same = (question: string) => question.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu)?.join(" ") ?? "";

/** Remembers a question that no note answered. It says what to write next, and teaches nothing by itself. */
export async function missing(brain: Brain, question: string, scope = "global"): Promise<Gap> {
  if (hasSecret(question)) throw new Refusal("This looks like it has a password or key. Ask without it.");
  const key = same(question);
  if (key === "") throw new Refusal("Write the question in words.");
  const known = await all(brain.root);
  const old = known.find((gap) => same(gap.question) === key && gap.scope === scope);
  if (!old && known.length >= MAX_GAPS) throw new Refusal("Too many questions are waiting for a note. A person must look at them first.");
  const file = old?.file ?? `${GAPS}/${createHash("sha256").update(`${scope}\n${key}`).digest("hex").slice(0, 12)}.md`;
  const days = [...new Set([...(old?.days ?? []), today()])];
  const gap = { question: old?.question ?? question, scope, days, file };
  await writeInside(brain.root, file, `---\nscope: ${scope}\ndays: ${days.join(" ")}\n---\n\n${gap.question}\n`);
  return gap;
}

/** The questions still open, the most repeated first. One that an approved note promises to answer is closed. */
export async function openGaps(brain: Brain): Promise<Gap[]> {
  const answered = new Set(readQuestions(await brain.snapshot()).map(({ question }) => same(question)));
  return (await all(brain.root)).filter((gap) => !answered.has(same(gap.question)))
    .sort((a, b) => b.days.length - a.days.length || b.days.at(-1)!.localeCompare(a.days.at(-1)!));
}

async function all(root: string): Promise<Gap[]> {
  const entries = await readdir(path.join(root, GAPS), { withFileTypes: true }).catch(() => []);
  const read = await Promise.all(entries.filter((entry) => entry.isFile() && entry.name.endsWith(".md")).map(async ({ name }) => {
    const file = `${GAPS}/${name}`;
    const { fields, body } = splitFrontmatter(await readFile(path.join(root, file), "utf8"));
    const days = (fields.get("days") ?? "").match(/\d{4}-\d{2}-\d{2}/g) ?? [];
    return { question: body.trim(), scope: fields.get("scope") ?? "global", days, file };
  }));
  return read.filter((gap) => gap.question !== "" && gap.days.length > 0);
}
