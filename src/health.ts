import { isCurrent, type Brain } from "./brain.js";
import { listProposals, today } from "./curate.js";
import { visible } from "./draft.js";
import { unrecorded } from "./files.js";
import { openGaps } from "./gaps.js";
import { readQuestions } from "./plan.js";

const MAX_CHARACTERS = 8_000;
const PER_KIND = 10;
const STATUSES = new Set(["draft", "canonical", "superseded", "archived"]);

/** Everything a curator should look at, one line each. It reports and never changes anything. */
export async function health(brain: Brain, closeAbove: number | undefined): Promise<string[]> {
  const snapshot = await brain.snapshot();
  const { notes, replacedBy, byName, neighbors } = snapshot;
  const lines: string[] = [];
  const add = (kind: string, details: string[]) => {
    for (const detail of details.slice(0, PER_KIND)) lines.push(`${kind}: ${detail}`);
    if (details.length > PER_KIND) lines.push(`${kind}: and ${details.length - PER_KIND} more`);
  };
  const current = notes.filter((note) => isCurrent(note, snapshot));
  const now = today();

  // Only the names: nobody approved the text of a proposal yet, and agents read this report.
  add("waiting for approval", (await listProposals(brain.root)).map((proposal) => ("problem" in proposal ? `${proposal.id} (broken file)` : proposal.id)));
  add("draft, not found in searches", notes.filter((note) => note.status === "draft").map((note) => note.name));
  add("status nobody knows, not found in searches", notes.filter((note) => !STATUSES.has(note.status)).map((note) => `${note.file} (${note.status || "none"})`));
  add("not recorded in git", await unrecorded(brain.root));
  add("name used twice", snapshot.repeated);
  add("missing metadata", current.filter((note) => !note.type || !note.scope || !note.summary || !note.updated).map((note) => note.name));
  add("review date passed", current.filter((note) => note.reviewBy && note.reviewBy < now).map((note) => `${note.name} (${note.reviewBy})`));
  add("replaced, but still marked as approved", notes.filter((note) => note.status === "canonical" && replacedBy.has(note.name)).map((note) => `${note.name} by ${replacedBy.get(note.name)}`));
  add("link to a note that does not exist", current.flatMap((note) => note.links.filter(({ to }) => !byName.has(to)).map(({ to }) => `${note.name} -> ${to}`)));
  add("link to a replaced note", current.flatMap((note) => note.links.filter(({ to, kind }) => kind !== "supersedes" && replacedBy.has(to))
    .map(({ to }) => `${note.name} -> ${to}, now ${replacedBy.get(to)}`)));
  add("no links in or out", current.filter((note) => neighbors.get(note.name)!.size === 0).map((note) => note.name));
  add("too long, split it", current.filter((note) => note.body.length > MAX_CHARACTERS).map((note) => note.name));
  add("file left out", snapshot.library.skipped.map(({ path: file, reason }) => `${file}: ${reason}`));

  if (closeAbove !== undefined) {
    const pairs = await brain.closePairs();
    add("may say the same thing", pairs.filter((pair) => pair.meaning >= closeAbove + 0.06).map((pair) => `${pair.a} = ${pair.b}`));
    add("close subjects with no link", pairs.filter((pair) => pair.meaning < closeAbove + 0.06 && !neighbors.get(pair.a)!.has(pair.b))
      .slice(0, 5).map((pair) => `${pair.a} ~ ${pair.b}`));
  }
  const gaps = (await openGaps(brain)).length;
  if (gaps > 0) lines.push(`questions nobody answered: ${gaps}. A person sees them with: brain gaps`);
  const tests = await check(brain);
  const lost = tests.filter((row) => row.rank === 0);
  add("question that does not find its note", lost.map((row) => `"${row.question}" should find ${row.note}`));
  if (tests.length > 0) lines.push(`questions that find their note: ${tests.length - lost.length} of ${tests.length}`);
  return lines.map(visible);
}

export interface Tested {
  question: string;
  note: string;
  rank: number;
}

/** Runs the questions that approved notes promised to answer. */
export async function check(brain: Brain): Promise<Tested[]> {
  const rows: Tested[] = [];
  for (const { question, note } of readQuestions(await brain.snapshot())) {
    const { found } = await brain.search(question);
    rows.push({ question, note, rank: found.findIndex((entry) => entry.note.name === note) + 1 });
  }
  return rows;
}
