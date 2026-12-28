import { createHash } from "node:crypto";
import { lstat, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Brain } from "./brain.js";
import { hasSecret, readDraft, writeDraft, type Draft } from "./draft.js";
import { apply, record, requireWorkBranch, withLock, writeInside, type Changes } from "./files.js";
import { splitFrontmatter } from "./note.js";
import { closeNotes, logLine, nameOf, planChange, Refusal, type Plan } from "./plan.js";

const PROPOSALS = "00-inbox/proposals";
const MAX_WAITING = 200;

export type Proposal = { id: string; file: string } & ({ draft: Draft; created: string } | { problem: string });

/** Writes a proposal to the inbox. Approved notes stay as they are until a person accepts it. */
export async function propose(brain: Brain, draft: Draft, closeAbove?: number): Promise<{ id: string }> {
  if (hasSecret(`${JSON.stringify(draft)}\n${draft.text}`)) throw new Refusal("This looks like it has a password or key. Remove it: the vault never stores secrets.");
  const created = today();
  const plan = planChange(draft, created, await brain.snapshot());

  const waiting = await listProposals(brain.root);
  if (waiting.length >= MAX_WAITING) throw new Refusal("Too many proposals are waiting. A person must review them first.");
  const same = waiting.find((other) => "draft" in other && (other.draft.text === draft.text.trim() ||
    (draft.action !== "update" && other.draft.action !== "update" && nameOf(other.draft.title!) === plan.note)));
  if (same) throw new Refusal(`A proposal about this is already waiting for approval: ${same.id}.`);

  if (draft.action === "create") {
    const close = (await closeNotes(brain, draft, closeAbove)).filter(({ note }) => !draft.distinctFrom?.includes(note.name));
    if (close.length > 0) {
      throw new Refusal(
        "The vault may already cover this. Read the similar notes, then: save nothing if they say the same, update one if this adds to it, " +
        "supersede one if this replaces it, or repeat this call with their names in distinctFrom if the subject is really another.", close);
    }
  }
  const content = writeDraft(draft, created);
  const id = `${draft.action}-${plan.note}-${createHash("sha256").update(content).digest("hex").slice(0, 6)}`;
  await writeInside(brain.root, `${PROPOSALS}/${id}.md`, content, { mustBeNew: true });
  return { id };
}

export async function listProposals(root: string): Promise<Proposal[]> {
  const entries = await readdir(path.join(root, PROPOSALS), { withFileTypes: true }).catch(() => []);
  const names = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".md")).map((entry) => entry.name).sort();
  return Promise.all(names.map(async (name) => {
    const file = `${PROPOSALS}/${name}`;
    const { fields, body } = splitFrontmatter(await readFile(path.join(root, file), "utf8"));
    return { id: name.slice(0, -3), file, ...readDraft(fields, body) };
  }));
}

export interface Outcome {
  note: string;
  /** Why the change is not in git, when it isn't. */
  problem: string | undefined;
}

/** Applies the plan a person has just seen. The MCP server does not offer it. */
export async function approve(brain: Brain, stateFolder: string, plan: Plan, proposal?: Proposal): Promise<Outcome> {
  await requireWorkBranch(brain.root);
  return withLock(stateFolder, async () => {
    if (proposal && "draft" in proposal) {
      const now = planChange(proposal.draft, proposal.created, await brain.snapshot());
      if (JSON.stringify(now) !== JSON.stringify(plan)) throw new Refusal("The vault changed since this was shown. Look at it again.");
    }
    const { library } = await brain.snapshot();
    for (const [file] of plan.changes.writes) {
      const known = library.texts.has(file) || library.extra.has(file);
      if (!known && (await exists(path.join(brain.root, file)))) throw new Refusal(`${file} is already there and can't be read. Nothing was changed.`);
    }
    const changes: Changes = { ...plan.changes, removes: [...plan.changes.removes, ...(proposal ? [proposal.file] : [])] };
    await apply(brain.root, stateFolder, changes);
    return { note: plan.note, problem: await record(brain.root, changes) };
  });
}

/** The reason stays in the log, so the same idea is not proposed again without a new argument. */
export async function reject(brain: Brain, stateFolder: string, { id, file }: Proposal, reason: string): Promise<Outcome> {
  await requireWorkBranch(brain.root);
  return withLock(stateFolder, async () => {
    const entry = `${today()} · reject · ${id.replace(/[^\w-]/g, "")} · ${reason.replace(/\s+/g, " ").trim().slice(0, 200)}`;
    const changes: Changes = { writes: [logLine(await brain.snapshot(), entry)], removes: [file], message: `brain: reject ${id}` };
    await apply(brain.root, stateFolder, changes);
    return { note: id, problem: await record(brain.root, changes) };
  });
}

function exists(file: string): Promise<boolean> {
  return lstat(file).then(() => true, () => false);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}
