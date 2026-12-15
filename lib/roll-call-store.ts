/**
 * Roll Call's saved game and scores: in this browser, and on the account.
 *
 * The board is in `sqlsports.rollcall.v1` and the scores by day in
 * `sqlsports.rollcall.history.v1`, as they always were. Since 2026-12-15
 * they also ride on the account (the `rollcall` column, migration 0015),
 * so a signed-in member plays each day's board once: a phone that opens a
 * board already finished on a laptop shows it finished, with the answer.
 *
 * When two copies of the same board disagree, the one finished first wins
 * (then, if neither is finished, the one further along), so switching
 * device is never a way to play the day again. A board for a newer day
 * beats an older one. Pure and DOM-free apart from load and save, so the
 * verifier can check the merge.
 */

import { scheduleRollCallPush } from "@/lib/session-hint";

export const ROLL_CALL_KEY = "sqlsports.rollcall.v1";
export const ROLL_CALL_HISTORY_KEY = "sqlsports.rollcall.history.v1";
/** Fired on window when the account's copy replaced this browser's. */
export const ROLL_CALL_SYNC_EVENT = "datadraft:rollcall-sync";
/** Scores kept by day: a little over a year. */
export const HISTORY_DAYS = 400;

export type RollCallGame = {
  /** The list's id, e.g. "2026-w13-opponent-LA". */
  key: string;
  /** The league day the board was dealt (saved from 2026-12-15). */
  day?: string;
  found: string[];
  misses: { id: string; name: string }[];
  /** Tiles whose initials a clue token revealed. */
  clues: string[];
  startedAt: number | null;
  endedAt: number | null;
  gaveUp: boolean;
};

export type RollCallBook = { board: RollCallGame | null; history: Record<string, number> };

export const freshGame = (key: string, day?: string): RollCallGame => ({
  key,
  ...(day ? { day } : {}),
  found: [],
  misses: [],
  clues: [],
  startedAt: null,
  endedAt: null,
  gaveUp: false,
});

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const strings = (v: unknown, max: number): string[] | null =>
  Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && x.length <= 40) ? (v as string[]) : null;
const time = (v: unknown): number | null | undefined => (v === null ? null : typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** A saved board, or null if it isn't one. Never trusts the shape it's given. */
export function parseGame(v: unknown): RollCallGame | null {
  if (!v || typeof v !== "object") return null;
  const g = v as Record<string, unknown>;
  if (typeof g.key !== "string" || !g.key || g.key.length > 80) return null;
  const found = strings(g.found, 64);
  const clues = strings(g.clues ?? [], 16);
  const misses =
    Array.isArray(g.misses) &&
    g.misses.length <= 16 &&
    g.misses.every((m) => m && typeof m === "object" && typeof (m as { id?: unknown }).id === "string" && typeof (m as { name?: unknown }).name === "string")
      ? (g.misses as { id: string; name: string }[]).map((m) => ({ id: m.id.slice(0, 40), name: m.name.slice(0, 80) }))
      : null;
  const startedAt = time(g.startedAt ?? null);
  const endedAt = time(g.endedAt ?? null);
  if (!found || !clues || !misses || startedAt === undefined || endedAt === undefined) return null;
  return {
    key: g.key,
    ...(typeof g.day === "string" && DAY.test(g.day) ? { day: g.day } : {}),
    found,
    misses,
    clues,
    startedAt,
    endedAt,
    gaveUp: g.gaveUp === true,
  };
}

/** Scores by day: real dates, whole numbers, the newest HISTORY_DAYS kept. */
export function parseHistory(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const days = Object.entries(v as Record<string, unknown>)
    .filter(([d, n]) => DAY.test(d) && typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 100)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, HISTORY_DAYS);
  return Object.fromEntries(days.sort(([a], [b]) => (a < b ? -1 : 1))) as Record<string, number>;
}

export function parseBook(v: unknown): RollCallBook {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return { board: parseGame(o.board), history: parseHistory(o.history) };
}

const moves = (g: RollCallGame) => g.found.length + g.misses.length + g.clues.length;

/** Which of two saved boards stands. See the file comment for the rule. */
export function pickBoard(a: RollCallGame | null, b: RollCallGame | null): RollCallGame | null {
  if (!a || !b) return a ?? b;
  if (a.key !== b.key) {
    if (a.day && b.day && a.day !== b.day) return a.day > b.day ? a : b;
    return (a.startedAt ?? 0) >= (b.startedAt ?? 0) ? a : b;
  }
  const aDone = a.endedAt !== null;
  const bDone = b.endedAt !== null;
  if (aDone !== bDone) return aDone ? a : b;
  if (aDone && bDone) return (a.endedAt as number) <= (b.endedAt as number) ? a : b;
  return moves(b) > moves(a) ? b : a;
}

/**
 * This browser's book and the account's, as one. The board is pickBoard's;
 * scores are every day either side has, and where both have a day, the
 * finished board's own score if it's that day's, else the higher.
 */
export function mergeRollCall(local: RollCallBook, remote: RollCallBook): RollCallBook {
  const board = pickBoard(local.board, remote.board);
  const history: Record<string, number> = { ...remote.history };
  for (const [d, n] of Object.entries(local.history)) history[d] = d in history ? Math.max(history[d], n) : n;
  if (board?.day && board.endedAt !== null) history[board.day] = board.found.length;
  return { board, history: parseHistory(history) };
}

/** The same book written the same way, so two copies compare as text. */
export function bookJson(b: RollCallBook): string {
  return JSON.stringify({ board: b.board, history: parseHistory(b.history) });
}

function read(k: string): unknown {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadRollCall(): RollCallBook {
  return { board: parseGame(read(ROLL_CALL_KEY)), history: parseHistory(read(ROLL_CALL_HISTORY_KEY)) };
}

/**
 * Keep the book in this browser and, if signed in, send it up: soon after a
 * move, at once when the board ends (so a finished board reaches the account
 * before the tab closes).
 */
export function saveRollCall(book: RollCallBook, { sync = true, now = false }: { sync?: boolean; now?: boolean } = {}): void {
  try {
    if (book.board) localStorage.setItem(ROLL_CALL_KEY, JSON.stringify(book.board));
    localStorage.setItem(ROLL_CALL_HISTORY_KEY, JSON.stringify(parseHistory(book.history)));
  } catch {
    /* private window: the game still plays, it just won't resume */
  }
  if (sync) scheduleRollCallPush(now);
}
