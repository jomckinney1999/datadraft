/**
 * The learner's workbench: what's in the editor for each question, the
 * answer that was accepted, and the questions saved for later. Per browser,
 * like the rest of the local progress, and never part of `Progress`: a
 * draft is scratch work, not a claim about what someone has done, so it
 * doesn't sync and can't inflate anything.
 *
 * Every read and write is wrapped: storage can be blocked or full, and a
 * workbench that throws would take the question page down with it.
 */

const DRAFTS_KEY = "sqlsports.drafts.v1";
const SOLUTIONS_KEY = "sqlsports.solutions.v1";
const SAVED_KEY = "sqlsports.saved.v1";

/** Keep the newest this many drafts, so the store can't grow without end. */
const MAX_DRAFTS = 150;
/** A draft longer than this is not a draft, it's a paste; don't keep it. */
const MAX_CODE = 20_000;

type Stamped = { code: string; at: number };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return (parsed && typeof parsed === "object" ? parsed : fallback) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* blocked or full: the page works without it */
  }
}

/* ── Drafts ─────────────────────────────────────────────── */

export function readDraft(id: string): string | null {
  const all = read<Record<string, Stamped>>(DRAFTS_KEY, {});
  const d = all[id];
  return d && typeof d.code === "string" ? d.code : null;
}

/** Save what's in the editor; the starter (or nothing) clears the draft. */
export function saveDraft(id: string, code: string, starter: string) {
  const all = read<Record<string, Stamped>>(DRAFTS_KEY, {});
  if (!code.trim() || code.trim() === starter.trim() || code.length > MAX_CODE) {
    if (!(id in all)) return;
    delete all[id];
    write(DRAFTS_KEY, all);
    return;
  }
  all[id] = { code, at: Date.now() };
  const ids = Object.keys(all);
  if (ids.length > MAX_DRAFTS) {
    ids
      .sort((a, b) => all[a].at - all[b].at)
      .slice(0, ids.length - MAX_DRAFTS)
      .forEach((old) => delete all[old]);
  }
  write(DRAFTS_KEY, all);
}

export function clearDraft(id: string) {
  const all = read<Record<string, Stamped>>(DRAFTS_KEY, {});
  if (!(id in all)) return;
  delete all[id];
  write(DRAFTS_KEY, all);
}

/** Question ids with work in the editor, for the bank's "in progress" mark. */
export function draftIds(): Set<string> {
  return new Set(Object.keys(read<Record<string, Stamped>>(DRAFTS_KEY, {})));
}

/* ── Accepted answers ───────────────────────────────────── */

export function readSolution(id: string): string | null {
  const all = read<Record<string, Stamped>>(SOLUTIONS_KEY, {});
  const s = all[id];
  return s && typeof s.code === "string" ? s.code : null;
}

/** The answer that was graded right, newest wins. */
export function saveSolution(id: string, code: string) {
  if (code.length > MAX_CODE) return;
  const all = read<Record<string, Stamped>>(SOLUTIONS_KEY, {});
  all[id] = { code, at: Date.now() };
  write(SOLUTIONS_KEY, all);
}

/* ── Saved for later ────────────────────────────────────── */

export function savedIds(): string[] {
  const list = read<unknown>(SAVED_KEY, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
}

export function isSaved(id: string): boolean {
  return savedIds().includes(id);
}

/** Toggle a question on the saved list; returns whether it's now saved. */
export function toggleSaved(id: string): boolean {
  const list = savedIds();
  const on = !list.includes(id);
  const next = on ? [id, ...list] : list.filter((x) => x !== id);
  write(SAVED_KEY, next);
  try {
    window.dispatchEvent(new CustomEvent("datadraft:saved", { detail: next }));
  } catch {
    /* no window */
  }
  return on;
}
