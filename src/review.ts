import type { Interface } from "node:readline/promises";
import type { Brain } from "./brain.js";
import { approve, listProposals, reject, type Outcome } from "./curate.js";
import { visible } from "./draft.js";
import { check } from "./health.js";
import { planChange, Refusal, warningsFor } from "./plan.js";

/** Lines that left start with -, and lines that arrived start with +. Every line has a mark, so text can't pass for the program's own words. */
export function difference(before: string, after: string): string {
  const a = before === "" ? [] : before.split("\n");
  const b = after === "" ? [] : after.split("\n");
  // longest[i][j] is how many lines a[i..] and b[j..] have in common, in order.
  const longest = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) longest[i]![j] = a[i] === b[j] ? longest[i + 1]![j + 1]! + 1 : Math.max(longest[i + 1]![j]!, longest[i]![j + 1]!);
  }
  const lines: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push(`  | ${a[i]}`);
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && longest[i + 1]![j]! >= longest[i]![j + 1]!)) lines.push(`- | ${a[i++]}`);
    else lines.push(`+ | ${b[j++]}`);
  }
  return lines.map(visible).join("\n");
}

/** Shows each proposal as it will be applied. With a terminal, asks what to do with each one. */
export async function review(brain: Brain, stateFolder: string, closeAbove: number | undefined, terminal: Interface | undefined, print: (text: string) => void): Promise<void> {
  const waiting = await listProposals(brain.root);
  if (waiting.length === 0) print("Nothing is waiting.");
  for (const [position, proposal] of waiting.entries()) {
    print(`\n=== ${position + 1} of ${waiting.length}: ${visible(proposal.id)}`);
    let plan;
    if ("problem" in proposal) print(`This file is broken: ${visible(proposal.problem)}`);
    else {
      const { draft } = proposal;
      print(visible(`${draft.action} ${draft.target ?? ""}\nWhy: ${draft.reason}\nMust answer: ${draft.questions.join(" / ")}`));
      if (draft.action !== "update") print(visible(`Title: ${draft.title}\nType: ${draft.type}   Scope: ${draft.scope}\nSummary: ${draft.summary}\nLinks: ${draft.related?.join(", ") || "none"}`));
      try {
        plan = planChange(draft, proposal.created, await brain.snapshot());
        for (const warning of await warningsFor(brain, draft, closeAbove)) print(`! ${visible(warning)}`);
        print(`\n${difference(plan.before, plan.after)}\n`);
      } catch (error) {
        if (!(error instanceof Refusal)) throw error;
        print(`Can't be approved: ${visible(error.message)}`);
      }
    }
    if (!terminal) continue;

    const choice = (await terminal.question(`${plan ? "[a]pprove  " : ""}[r]eject  [s]kip  [q]uit > `)).trim().toLowerCase();
    if (choice === "q") return;
    if (choice === "a" && plan) {
      const before = await check(brain);
      const outcome = await approve(brain, stateFolder, plan, proposal);
      report(outcome, print);
      for (const row of await check(brain)) {
        const known = before.find((other) => other.question === row.question && other.note === row.note);
        if (row.rank === 0 && !known) print(`! "${row.question}" does not find ${row.note} yet. A clearer summary may help.`);
        if (row.rank === 0 && known && known.rank > 0) print(`! This change broke a question: "${row.question}" no longer finds ${row.note}.`);
      }
    } else if (choice === "r") {
      const reason = (await terminal.question("Why? It stays in the log > ")).trim();
      report(await reject(brain, stateFolder, proposal, reason || "no reason given"), print);
    } else print("Skipped.");
  }
  if (!terminal && waiting.length > 0) print("\nTo decide, run this in a terminal: brain review");
}

export function report({ note, problem }: Outcome, print: (text: string) => void): void {
  print(problem ? `Done: ${note}. But it is not in git: ${visible(problem)}` : `Done: ${note}. Recorded in git, and nothing was pushed.`);
}
