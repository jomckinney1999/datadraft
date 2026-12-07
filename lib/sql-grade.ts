/**
 * Shared SQL result grading — lesson player and interview cases both compare
 * learner output to an answer key by value, not by query text.
 */

import type { QueryExecResult } from "sql.js";

export function normalizeResult(
  res: QueryExecResult | undefined,
  orderMatters: boolean,
): string {
  if (!res || res.columns.length === 0) return "empty";
  const rows = res.values.map((row) =>
    row.map((cell) =>
      typeof cell === "number"
        ? String(Math.round(cell * 1000) / 1000)
        : String(cell),
    ),
  );
  if (!orderMatters) {
    // Sort on the whole row as JSON, so ["a", "bc"] and ["ab", "c"] can't
    // share a key and land in whichever order they arrived in.
    rows.sort((a, b) => {
      const ka = JSON.stringify(a);
      const kb = JSON.stringify(b);
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
  }
  return JSON.stringify(rows);
}

/**
 * The learner's grid with its columns put in the key's order, when both
 * have the same column names (any case, each name once). Column order isn't
 * the skill (2026-12-07, the owner: "the point is to get good at SQL and
 * mimic real interview questions, not be annoying about order"), so
 * SELECT player, fantasy_pts, season, week answers a question that lists
 * player, season, week, fantasy_pts. Anything else comes back as it was,
 * and is compared by position.
 */
export function alignColumns(
  learner: QueryExecResult | undefined,
  expected: QueryExecResult | undefined,
): QueryExecResult | undefined {
  if (!learner || !expected) return learner;
  const have = learner.columns.map((c) => c.toLowerCase());
  const want = expected.columns.map((c) => c.toLowerCase());
  if (have.length !== want.length || have.join() === want.join()) return learner;
  if (new Set(have).size !== have.length || new Set(want).size !== want.length) return learner;
  const idx = want.map((c) => have.indexOf(c));
  if (idx.some((i) => i < 0)) return learner;
  return {
    columns: idx.map((i) => learner.columns[i]),
    values: learner.values.map((row) => idx.map((i) => row[i])),
  };
}

/**
 * Right when the values match by position (so a learner who named a column
 * differently but kept the order still passes), or once the columns are
 * lined up by name (any order passes when the names match).
 */
export function resultsMatch(
  learner: QueryExecResult | undefined,
  expected: QueryExecResult | undefined,
  orderMatters = false,
): boolean {
  const want = normalizeResult(expected, orderMatters);
  if (normalizeResult(learner, orderMatters) === want) return true;
  const aligned = alignColumns(learner, expected);
  return aligned !== learner && normalizeResult(aligned, orderMatters) === want;
}
