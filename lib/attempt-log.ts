/**
 * Graded submissions, one question at a time.
 *
 * The solve log only records the day a question was first accepted. A coach
 * and a "what to study next" recommendation need the misses too: how many
 * graded tries, whether the last one was accepted, how long it took, and
 * whether a hint was already open. Run (ungraded) is not an attempt.
 *
 * The code itself is not stored — a solved question already keeps the
 * accepted answer in the workbench, and a miss must not keep a copy of the
 * expected result. Signed-in learners also keep this book on
 * learner_progress.attempts (lib/progress-sync.ts). The browser copy is what
 * the question page reads; the account copy is what another device merges in.
 */

const KEY = "sqlsports.attempts.v1";
/** Fired on window after a graded try is logged, so a daily's share card can redraw. */
export const ATTEMPTS_EVENT = "datadraft:attempts";
/** Enough to see a struggle, not enough to fill the browser's storage. */
const MAX_PER_QUESTION = 30;
const MAX_QUESTIONS = 400;

export type AttemptKind = "accepted" | "wrong" | "error" | "timeout";

export type Attempt = {
  /** When the grade came back, epoch ms. */
  t: number;
  day: string;
  ok: boolean;
  kind: AttemptKind;
  /** Wall time of that submit, including a cold runtime download. */
  ms: number;
  /** Hint steps already open when they submitted. */
  hints: number;
};

export type AttemptBook = Record<string, Attempt[]>;

export function loadAttempts(): AttemptBook {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: AttemptBook = {};
    for (const [id, rows] of Object.entries(parsed as Record<string, unknown>)) {
      if (!Array.isArray(rows)) continue;
      const kept = rows.filter(isAttempt).slice(-MAX_PER_QUESTION);
      if (kept.length) out[id] = kept;
    }
    return out;
  } catch {
    return {};
  }
}

function isAttempt(row: unknown): row is Attempt {
  if (!row || typeof row !== "object") return false;
  const a = row as Attempt;
  return (
    typeof a.t === "number" &&
    typeof a.day === "string" &&
    typeof a.ok === "boolean" &&
    (a.kind === "accepted" || a.kind === "wrong" || a.kind === "error" || a.kind === "timeout") &&
    typeof a.ms === "number" &&
    typeof a.hints === "number"
  );
}

export function logAttempt(questionId: string, attempt: Omit<Attempt, "t"> & { t?: number }): Attempt[] {
  const book = loadAttempts();
  const next: Attempt = {
    t: attempt.t ?? Date.now(),
    day: attempt.day,
    ok: attempt.ok,
    kind: attempt.kind,
    ms: attempt.ms,
    hints: attempt.hints,
  };
  book[questionId] = [...(book[questionId] ?? []), next].slice(-MAX_PER_QUESTION);
  const ids = Object.keys(book);
  if (ids.length > MAX_QUESTIONS) {
    const oldest = ids
      .map((id) => ({ id, t: book[id][book[id].length - 1]?.t ?? 0 }))
      .sort((a, b) => a.t - b.t);
    for (const drop of oldest.slice(0, ids.length - MAX_QUESTIONS)) delete book[drop.id];
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(book));
  } catch {
    /* storage full or blocked: this submit still grades */
  }
  try {
    window.dispatchEvent(new Event(ATTEMPTS_EVENT));
  } catch {
    /* no window: nothing listening */
  }
  return book[questionId] ?? [next];
}

/** Tries on this device, and whether any of them was accepted. */
export function attemptTally(rows: Attempt[]): { tries: number; accepted: boolean } {
  return { tries: rows.length, accepted: rows.some((r) => r.ok) };
}

function attemptKey(a: Attempt): string {
  return `${a.t}:${a.kind}:${a.ok}:${a.hints}:${a.ms}`;
}

/** Keep a book inside the same caps as the browser log. */
export function capAttemptBook(book: AttemptBook): AttemptBook {
  const capped: AttemptBook = {};
  for (const [id, rows] of Object.entries(book)) {
    const seen = new Set<string>();
    const unique = rows.filter((row) => {
      const key = attemptKey(row);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    unique.sort((a, b) => a.t - b.t);
    const kept = unique.slice(-MAX_PER_QUESTION);
    if (kept.length) capped[id] = kept;
  }
  const ids = Object.keys(capped);
  if (ids.length <= MAX_QUESTIONS) return capped;
  const oldest = ids
    .map((id) => ({ id, t: capped[id][capped[id].length - 1]?.t ?? 0 }))
    .sort((a, b) => a.t - b.t);
  for (const drop of oldest.slice(0, ids.length - MAX_QUESTIONS)) delete capped[drop.id];
  return capped;
}

/** Union two books. The same graded try on two devices is one try. */
export function mergeAttemptBooks(local: AttemptBook, remote: AttemptBook): AttemptBook {
  const merged: AttemptBook = {};
  for (const id of Object.keys(local)) merged[id] = [...(local[id] ?? [])];
  for (const id of Object.keys(remote)) merged[id] = [...(merged[id] ?? []), ...(remote[id] ?? [])];
  return capAttemptBook(merged);
}

/** A jsonb value from the account, or anything else, as a book. */
export function attemptsFromJson(value: unknown): AttemptBook {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: AttemptBook = {};
  for (const [id, rows] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(rows)) continue;
    const kept = rows.filter(isAttempt);
    if (kept.length) out[id] = kept;
  }
  return capAttemptBook(out);
}

export function saveAttemptBook(book: AttemptBook): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(capAttemptBook(book)));
  } catch {
    /* storage full or blocked */
  }
}
