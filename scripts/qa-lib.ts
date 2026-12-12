/**
 * Pure logic for the QA gates. See docs/WORKFLOW.md.
 *
 * Gate 1 (feature -> dev):  the PR must add or change a qa/pending/*.md file
 *                           that has at least one unchecked task.
 * Gate 2 (dev -> main):     no qa/pending/*.md file may have an unchecked task.
 */

export const PENDING_DIR = "qa/pending/";
export const DONE_DIR = "qa/done/";

export interface QaTask {
  line: number;
  text: string;
  done: boolean;
}

export interface QaFile {
  path: string;
  title: string | null;
  tasks: QaTask[];
}

const TASK_RE = /^\s*[-*]\s+\[( |x|X)\]\s+(.*\S)\s*$/;
const TITLE_RE = /^#\s+QA:\s*(.+?)\s*$/;

export function parseQaFile(path: string, content: string): QaFile {
  let title: string | null = null;
  const tasks: QaTask[] = [];
  content.split(/\r?\n/).forEach((raw, i) => {
    const t = TITLE_RE.exec(raw);
    if (t && title === null) title = t[1] ?? null;
    const m = TASK_RE.exec(raw);
    if (m) tasks.push({ line: i + 1, text: m[2] ?? "", done: m[1] !== " " });
  });
  return { path, title, tasks };
}

export function isPendingQaPath(path: string): boolean {
  return path.startsWith(PENDING_DIR) && path.endsWith(".md") && !path.endsWith("README.md");
}

export interface GateResult {
  ok: boolean;
  messages: string[];
}

/** Gate 1. `changed` = files added or modified by the PR, with their new contents. */
export function checkQaAttached(changed: { path: string; content: string }[]): GateResult {
  const qaFiles = changed.filter((f) => isPendingQaPath(f.path)).map((f) => parseQaFile(f.path, f.content));
  const messages: string[] = [];

  if (qaFiles.length === 0) {
    return {
      ok: false,
      messages: [
        `This PR adds no QA tasks. Add a file under ${PENDING_DIR} (see qa/TEMPLATE.md),`,
        `or label the PR "no-qa" if it changes nothing a person could test (docs, CI only).`,
      ],
    };
  }

  let ok = true;
  for (const f of qaFiles) {
    const open = f.tasks.filter((t) => !t.done).length;
    if (!f.title) {
      ok = false;
      messages.push(`${f.path}: missing a "# QA: <feature>" title line.`);
    }
    if (open === 0) {
      ok = false;
      messages.push(`${f.path}: has no unchecked "- [ ]" tasks. New QA tasks start unchecked.`);
    } else {
      messages.push(`${f.path}: ${open} QA task(s) attached.`);
    }
  }
  return { ok, messages };
}

/** Gate 2. `pending` = every file currently under qa/pending/. */
export function checkQaComplete(pending: { path: string; content: string }[]): GateResult {
  const files = pending.filter((f) => isPendingQaPath(f.path)).map((f) => parseQaFile(f.path, f.content));
  const messages: string[] = [];
  let ok = true;

  for (const f of files) {
    const open = f.tasks.filter((t) => !t.done);
    if (open.length > 0) {
      ok = false;
      messages.push(`${f.path}: ${open.length} unchecked QA task(s):`);
      for (const t of open) messages.push(`  line ${t.line}: ${t.text}`);
    } else {
      messages.push(`${f.path}: all ${f.tasks.length} task(s) checked. Move it to ${DONE_DIR}.`);
    }
  }
  if (ok) messages.unshift(`QA complete: ${files.length} pending file(s), no unchecked tasks.`);
  return { ok, messages };
}

/**
 * Lists tasks that went from unchecked to checked between two versions of a file,
 * so reviewers can see who ticked what. (Agents must never tick QA boxes.)
 */
export function newlyTicked(before: string, after: string): string[] {
  const was = new Set(parseQaFile("", before).tasks.filter((t) => !t.done).map((t) => t.text));
  return parseQaFile("", after)
    .tasks.filter((t) => t.done && was.has(t.text))
    .map((t) => t.text);
}
