/**
 * The solve log: which questions you solved on which day, LeetCode's
 * submission calendar and its streak.
 *
 * Kept apart from `Progress` on purpose. `Progress` mirrors a Supabase row
 * 1:1 and only holds counters that merge by max; a calendar is a history,
 * and it's per browser like the workbench. `solvedQuestions` stays the
 * record of what you've solved; this only says when.
 *
 * Days are league days (America/New_York, `leagueDay()`), passed in by the
 * caller, so the calendar turns over with the daily question and the server
 * and browser agree on what "today" is.
 */

const KEY = "sqlsports.solvelog.v1";
/** About thirteen months: enough for a year's calendar and the best streak. */
const KEEP_DAYS = 400;

/** day → the questions first accepted that day (each once per day). */
export type SolveLog = Record<string, string[]>;

export function loadSolveLog(): SolveLog {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: SolveLog = {};
    for (const [day, ids] of Object.entries(parsed as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Array.isArray(ids)) {
        out[day] = ids.filter((x): x is string => typeof x === "string");
      }
    }
    return out;
  } catch {
    return {};
  }
}

/** Record an accepted answer. Returns the log as it now stands. */
export function logSolve(questionId: string, day: string): SolveLog {
  const log = loadSolveLog();
  const ids = log[day] ?? [];
  if (!ids.includes(questionId)) log[day] = [...ids, questionId];
  const days = Object.keys(log).sort();
  for (const old of days.slice(0, Math.max(0, days.length - KEEP_DAYS))) delete log[old];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* storage blocked: the solve still counts in Progress */
  }
  return log;
}

export function shiftDay(day: string, by: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/**
 * Days in a row with at least one accepted answer. A run that ended
 * yesterday is still alive today (you have until midnight Eastern), as on
 * LeetCode; one that ended before that is over.
 */
export function solveStreak(log: SolveLog, today: string): { current: number; best: number; today: boolean } {
  const has = (d: string) => (log[d]?.length ?? 0) > 0;
  let current = 0;
  let d = has(today) ? today : shiftDay(today, -1);
  while (has(d)) {
    current++;
    d = shiftDay(d, -1);
  }
  let best = 0;
  let run = 0;
  let prev = "";
  for (const day of Object.keys(log).filter(has).sort()) {
    run = prev && shiftDay(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return { current, best: Math.max(best, current), today: has(today) };
}

/** Accepted answers in the last `days` days, today included. */
export function solvedInLast(log: SolveLog, today: string, days: number): number {
  let n = 0;
  for (let i = 0; i < days; i++) n += log[shiftDay(today, -i)]?.length ?? 0;
  return n;
}

/**
 * The calendar's grid: `weeks` columns of Sunday→Saturday, ending with the
 * week that holds `today`. Days after today are null.
 */
export function calendarWeeks(log: SolveLog, today: string, weeks: number): ({ day: string; n: number } | null)[][] {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const start = shiftDay(today, -dow - (weeks - 1) * 7);
  const cols: ({ day: string; n: number } | null)[][] = [];
  for (let w = 0; w < weeks; w++) {
    const col: ({ day: string; n: number } | null)[] = [];
    for (let i = 0; i < 7; i++) {
      const day = shiftDay(start, w * 7 + i);
      col.push(day > today ? null : { day, n: log[day]?.length ?? 0 });
    }
    cols.push(col);
  }
  return cols;
}

/** The solved-count milestones worth a banner, LeetCode-badge style. */
export const SOLVE_MILESTONES = [1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500] as const;

/** The milestone a solve just crossed, if it did. */
export function milestoneCrossed(before: number, after: number): number | null {
  for (const m of SOLVE_MILESTONES) if (before < m && after >= m) return m;
  return null;
}

/** The next milestone above `solved`, if any. */
export function nextMilestone(solved: number): number | null {
  return SOLVE_MILESTONES.find((m) => m > solved) ?? null;
}
