import { execFile } from "node:child_process";
import { mkdir, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { Refusal } from "./plan.js";

export interface Changes {
  /** New content of each file, by its name in the vault. */
  writes: [file: string, content: string][];
  removes: string[];
  message: string;
}

/** Creates the folder and proves that the file is inside the vault, even when a link is in the way. */
async function placeInside(vault: string, file: string): Promise<string> {
  const root = await realpath(vault);
  const full = path.resolve(root, file);
  const relative = path.relative(root, full);
  if (relative === "" || relative.startsWith("..") || path.isAbsolute(relative)) throw new Refusal("This file is outside the vault.");
  // One level at a time, so nothing is created on the other side of a link.
  let current = root;
  for (const part of relative.split(path.sep).slice(0, -1)) {
    current = path.join(current, part);
    await mkdir(current, { recursive: true });
    if ((await realpath(current)) !== current) throw new Refusal("A folder in the way is a link. The vault only writes to its own folders.");
  }
  return full;
}

export async function writeInside(root: string, file: string, content: string, options: { mustBeNew?: boolean } = {}): Promise<void> {
  const full = await placeInside(root, file);
  if (options.mustBeNew) {
    await writeFile(full, content, { flag: "wx" });
    return;
  }
  // Writing beside it and renaming means nobody ever reads half a file.
  const temporary = `${full}.${process.pid}.tmp`;
  await writeFile(temporary, content);
  await rename(temporary, full);
}

/**
 * Applies changes that belong together. They are written down first, outside the vault,
 * so that if the computer stops halfway, finish() completes the same change later.
 */
export async function apply(root: string, stateFolder: string, changes: Changes): Promise<void> {
  await mkdir(stateFolder, { recursive: true });
  const journal = path.join(stateFolder, "unfinished.json");
  await writeFile(`${journal}.tmp`, JSON.stringify(changes));
  await rename(`${journal}.tmp`, journal);
  await finish(root, stateFolder);
}

/** Completes a change that was interrupted. Repeating a step that was already done has no effect. */
export async function finish(root: string, stateFolder: string): Promise<Changes | undefined> {
  const journal = path.join(stateFolder, "unfinished.json");
  const saved = await readFile(journal, "utf8").catch(() => undefined);
  if (saved === undefined) return undefined;
  const changes = JSON.parse(saved) as Changes;
  for (const [file, content] of changes.writes) await writeInside(root, file, content);
  for (const file of changes.removes) await rm(await placeInside(root, file), { force: true });
  await rm(journal);
  return changes;
}

/** One approval at a time, even with two terminals open. */
export async function withLock<T>(stateFolder: string, work: () => Promise<T>): Promise<T> {
  await mkdir(stateFolder, { recursive: true });
  const lock = path.join(stateFolder, "lock");
  try {
    await writeFile(lock, String(process.pid), { flag: "wx" });
  } catch {
    const owner = Number(await readFile(lock, "utf8").catch(() => "0"));
    if (owner > 0 && isRunning(owner)) throw new Refusal("Another approval is running on this vault. Try again when it ends.");
    await writeFile(lock, String(process.pid));
  }
  try {
    return await work();
  } finally {
    await rm(lock, { force: true });
  }
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

const git = async (root: string, ...args: string[]) => (await promisify(execFile)("git", ["-C", root, ...args], { maxBuffer: 50_000_000 })).stdout;

export async function isRepository(root: string): Promise<boolean> {
  return git(root, "rev-parse", "--is-inside-work-tree").then((answer) => answer.trim() === "true", () => false);
}

/** The vault's rule: knowledge reaches the main branch through a pull request. Checked before anything is written. */
export async function requireWorkBranch(root: string): Promise<void> {
  if (!(await isRepository(root))) return;
  const branch = (await git(root, "symbolic-ref", "-q", "--short", "HEAD").catch(() => "")).trim();
  if (branch === "" || branch === "main" || branch === "master") {
    throw new Refusal(`The vault is ${branch ? `on ${branch}` : "not on a branch"}. Approvals go to a branch, and reach main by pull request. Run: git -C "${root}" switch -c learnings`);
  }
}

/** Records only the files of this change, and never pushes. Returns what went wrong, if anything. */
export async function record(root: string, { writes, removes, message }: Changes): Promise<string | undefined> {
  if (!(await isRepository(root))) return "The vault is not a git repository.";
  try {
    const removed = removes.length === 0 ? [] : (await git(root, "ls-files", "-z", "--", ...removes)).split("\0").filter(Boolean);
    const files = [...writes.map(([file]) => file), ...removed];
    await git(root, "add", "-A", "--", ...files);
    await git(root, "commit", "-q", "-m", message, "--", ...files);
    return undefined;
  } catch (error) {
    return ((error as { stderr?: string }).stderr || (error as Error).message).trim();
  }
}

export async function unrecorded(root: string): Promise<string[]> {
  if (!(await isRepository(root))) return [];
  const status = await git(root, "status", "--porcelain", "-z", "--", ".", ":(exclude)00-inbox").catch(() => "");
  return status.split("\0").filter((entry) => /\.md$/i.test(entry)).map((entry) => entry.slice(3));
}
