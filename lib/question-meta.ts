/**
 * The question bank's labels and prices, without the bank. Cards on the home
 * page and the dashboard show a language and an XP figure; importing these
 * from lib/questions.ts put every question, answer key and setup prelude in
 * those pages' JavaScript (2026-10-05). lib/questions.ts re-exports all of it.
 */

export type QuestionDifficulty = "easy" | "medium" | "hard";

/**
 * Which runtime grades this question.
 *
 * `sql` and `excel` run locally with no download. `python` pulls ~12 MB of
 * Pyodide and `r` ~30 MB of WebR, on first use only — which is why the
 * landing page's Question of the Day is pinned to SQL.
 */
export type QuestionLang = "sql" | "python" | "r" | "excel";

export const LANG_LABEL: Record<QuestionLang, string> = {
  sql: "SQL",
  python: "Python",
  r: "R",
  excel: "Excel",
};

/** Shown before a cold start, so a 30 MB download is never a surprise. */
export const LANG_WEIGHT: Partial<Record<QuestionLang, string>> = {
  python: "~12 MB first run",
  r: "~30 MB first run",
};

export const DIFFICULTY_XP: Record<QuestionDifficulty, number> = {
  easy: 10,
  medium: 20,
  hard: 35,
};

/**
 * The SQL daily's difficulty by day of the week (2026-12-08, the owner's
 * ask: "mix up the variation for QOTD, sometimes super easy, easy, medium,
 * hard, Hall of Fame", with a rookie one that recurs). Two tiers sit outside
 * Easy / Medium / Hard: Rookie questions are easy ones with a single idea
 * (one table, no grouping, no join), and Hall of Fame questions are the
 * bank's hardest. A question's tier is its `tier` field where set, else its
 * difficulty.
 */
export type DailyTier = "rookie" | "easy" | "medium" | "hard" | "hof";

export const TIER_LABEL: Record<DailyTier, string> = {
  rookie: "Rookie",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  hof: "Hall of Fame",
};

/** Sunday first, as Date#getUTCDay counts. Rookie twice, Hall of Fame on Saturday. */
export const TIER_WEEK: readonly DailyTier[] = ["rookie", "easy", "medium", "hard", "rookie", "medium", "hof"];

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * From this day the football SQL daily follows TIER_WEEK. It is the day
 * after the change shipped, so nobody's question changed mid-day.
 */
export const DAILY_TIERS_FROM = "2026-12-09";

/** The weekday of a league day (YYYY-MM-DD), 0 = Sunday. */
export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

/** The tier the football SQL daily has on a day. */
export function dailyTierFor(day: string): DailyTier {
  return TIER_WEEK[weekdayOf(day)];
}

/** A question's tier: its `tier` field where set, else its difficulty. */
export function tierOf(q: { difficulty: QuestionDifficulty; tier?: "rookie" | "hof" }): DailyTier {
  return q.tier ?? q.difficulty;
}
