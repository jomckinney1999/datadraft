/**
 * SQL Teasers: quick multiple choice for when you want a refresher, not a
 * workout. No typing, no clock, five at a time (components/sql-teasers.tsx,
 * /questions/teasers).
 *
 * Most teasers are "what does this return?" on a tiny table built inside the
 * query (a CTE over VALUES), so they never depend on the weekly data refresh
 * and the verifier can run every one: `run: "value"` means the query returns
 * one cell and it must equal the marked choice (and no other choice);
 * `run: "rows"` means the row count must equal the number the marked choice
 * starts with. Teasers about what a database does in general (errors,
 * clause order, dialects) have no `run` and are checked by reading.
 *
 * SQLite is what runs here, and where SQLite differs from Postgres or the
 * rest (LIKE's case, where NULLs sort, aliases in WHERE) the explain says so:
 * a teaser that taught one dialect's quirk as a law would be a bad teaser.
 *
 * Voice: a short situation or a plain question, then the code. One idea per
 * teaser. The explain is the takeaway in one or two sentences.
 */

export type TeaserTopic = "filter" | "aggregate" | "nulls" | "joins" | "windows" | "order" | "text";
export type TeaserLevel = "warm-up" | "tricky" | "brain-burner";

export type Teaser = {
  id: string;
  topic: TeaserTopic;
  level: TeaserLevel;
  prompt: string;
  code?: string;
  choices: string[];
  answer: number;
  explain: string;
  run?: "value" | "rows";
};

export const TEASER_TOPICS: { id: TeaserTopic; label: string; blurb: string }[] = [
  { id: "filter", label: "Filters & CASE", blurb: "WHERE, LIKE, BETWEEN, AND vs OR" },
  { id: "aggregate", label: "Group & count", blurb: "COUNT, SUM, GROUP BY, HAVING" },
  { id: "nulls", label: "NULL traps", blurb: "The value that isn't a value" },
  { id: "joins", label: "Joins", blurb: "Row counts, fan-outs, LEFT JOIN gotchas" },
  { id: "windows", label: "Window functions", blurb: "RANK, running totals, LAG" },
  { id: "order", label: "Order of operations", blurb: "What the database runs first" },
  { id: "text", label: "Text, numbers & dates", blurb: "Sorting text, division, dates" },
];

export const LEVEL_LABEL: Record<TeaserLevel, string> = {
  "warm-up": "Warm-up",
  tricky: "Tricky",
  "brain-burner": "Brain burner",
};

/** How many teasers a set deals. Short on purpose: it's a refresher. */
export const TEASER_SET_SIZE = 5;

export const TEASERS: Teaser[] = [
  // ── Filters & CASE ───────────────────────────────────────────
  {
    id: "case-sensitive-equals",
    topic: "filter",
    level: "warm-up",
    prompt: "Someone typed a position in lowercase. How many rows come back?",
    code: `WITH t(pos) AS (VALUES ('QB'), ('qb'), ('RB'), ('WR'))
SELECT * FROM t
WHERE pos = 'QB';`,
    choices: ["1", "2", "0", "4"],
    answer: 0,
    run: "rows",
    explain: "= on text is case-sensitive in SQLite and Postgres, so 'qb' isn't 'QB'. Clean the column with UPPER() first, or compare UPPER(pos) = 'QB'.",
  },
  {
    id: "between-inclusive",
    topic: "filter",
    level: "warm-up",
    prompt: "Does BETWEEN include its ends?",
    code: `WITH t(pts) AS (VALUES (10), (15), (20), (25))
SELECT COUNT(*) FROM t
WHERE pts BETWEEN 10 AND 20;`,
    choices: ["1", "2", "3", "4"],
    answer: 2,
    run: "value",
    explain: "BETWEEN is inclusive at both ends: it's pts >= 10 AND pts <= 20, so 10, 15 and 20 all count.",
  },
  {
    id: "and-before-or",
    topic: "filter",
    level: "tricky",
    prompt: "No brackets anywhere. How many rows pass?",
    code: `WITH t(pos, pts) AS (VALUES
  ('QB', 5), ('RB', 30), ('RB', 5), ('WR', 30))
SELECT COUNT(*) FROM t
WHERE pos = 'QB' OR pos = 'RB' AND pts > 20;`,
    choices: ["1", "2", "3", "4"],
    answer: 1,
    run: "value",
    explain: "AND binds before OR, so this reads QB OR (RB AND pts > 20): the 5-point QB sneaks in. Brackets say what you mean: (pos = 'QB' OR pos = 'RB') AND pts > 20.",
  },
  {
    id: "limit-no-order",
    topic: "filter",
    level: "tricky",
    prompt: "You run this twice. What's guaranteed about the five rows?",
    code: `SELECT player, fantasy_pts
FROM week_results
LIMIT 5;`,
    choices: [
      "The five highest scores",
      "The same five rows both times",
      "Five rows, but which five isn't promised",
      "The first five players A–Z",
    ],
    answer: 2,
    explain: "Without ORDER BY a table has no order, so LIMIT just stops after any five. It often looks stable, until an index or a refresh changes it. Sort first if the five matter.",
  },
  {
    id: "distinct-two-columns",
    topic: "filter",
    level: "warm-up",
    prompt: "Davante Adams moved mid-season. How many rows does DISTINCT keep?",
    code: `WITH t(player, team) AS (VALUES
  ('Adams', 'LV'), ('Adams', 'NYJ'),
  ('Adams', 'NYJ'), ('Hill', 'MIA'))
SELECT COUNT(*) FROM (
  SELECT DISTINCT player, team FROM t
);`,
    choices: ["2", "3", "4", "1"],
    answer: 1,
    run: "value",
    explain: "DISTINCT looks at every selected column together. Adams–LV and Adams–NYJ are different rows, so only the repeated Adams–NYJ collapses.",
  },
  {
    id: "like-case",
    topic: "filter",
    level: "brain-burner",
    prompt: "A lowercase pattern. How many names match here, in SQLite?",
    code: `WITH t(player) AS (VALUES
  ('Josh Allen'), ('Jalen Hurts'),
  ('Ja''Marr Chase'), ('Joe Burrow'))
SELECT COUNT(*) FROM t
WHERE player LIKE 'ja%';`,
    choices: ["0", "2", "3", "4"],
    answer: 1,
    run: "value",
    explain: "SQLite's LIKE ignores case for plain letters, so 'ja%' finds Jalen and Ja'Marr. Postgres's LIKE is case-sensitive and would find none (it has ILIKE for this). Know your database.",
  },
  {
    id: "case-first-match",
    topic: "filter",
    level: "tricky",
    prompt: "A 25-point game. Which label does it get?",
    code: `WITH t(pts) AS (VALUES (25))
SELECT CASE
  WHEN pts >= 10 THEN 'solid'
  WHEN pts >= 20 THEN 'boom'
  ELSE 'bust'
END FROM t;`,
    choices: ["boom", "solid", "bust", "NULL"],
    answer: 1,
    run: "value",
    explain: "CASE stops at the first WHEN that's true. 25 >= 10 wins before 'boom' is ever checked, so put the strictest test first.",
  },
  {
    id: "case-no-else",
    topic: "filter",
    level: "warm-up",
    prompt: "No WHEN matches and there's no ELSE. What comes back?",
    code: `SELECT CASE WHEN 5 > 10 THEN 'big' END;`,
    choices: ["'big'", "An empty string", "NULL", "Error"],
    answer: 2,
    run: "value",
    explain: "A CASE with no matching WHEN and no ELSE returns NULL. Add an ELSE when you want a real default.",
  },

  // ── Group & count ────────────────────────────────────────────
  {
    id: "having-not-where",
    topic: "aggregate",
    level: "warm-up",
    prompt: "You want only teams whose total is over 100. Where does SUM(pts) > 100 go?",
    code: `SELECT team, SUM(pts) AS total
FROM t
GROUP BY team
____ SUM(pts) > 100;`,
    choices: ["WHERE", "HAVING", "ORDER BY", "ON"],
    answer: 1,
    explain: "WHERE filters rows before they're grouped, so it can't see a total yet. HAVING filters the groups after.",
  },
  {
    id: "having-count",
    topic: "aggregate",
    level: "warm-up",
    prompt: "Which team comes back?",
    code: `WITH t(team, pts) AS (VALUES
  ('KC', 10), ('KC', 20),
  ('BUF', 30), ('BUF', 5), ('BUF', 1))
SELECT team FROM t
GROUP BY team
HAVING COUNT(*) > 2;`,
    choices: ["KC", "BUF", "Both", "Neither"],
    answer: 1,
    run: "value",
    explain: "HAVING COUNT(*) > 2 keeps groups with three or more rows. KC has the bigger points but only two rows.",
  },
  {
    id: "count-empty-one-row",
    topic: "aggregate",
    level: "tricky",
    prompt: "Nobody scored over 50. How many rows does this return?",
    code: `WITH t(pts) AS (VALUES (10), (20))
SELECT COUNT(*) FROM t
WHERE pts > 50;`,
    choices: ["0 rows", "1 row", "2 rows", "It errors"],
    answer: 1,
    run: "rows",
    explain: "An aggregate with no GROUP BY always returns one row, even over nothing. Here it's one row holding 0.",
  },
  {
    id: "group-by-rows",
    topic: "aggregate",
    level: "warm-up",
    prompt: "How many rows come back?",
    code: `WITH t(team) AS (VALUES ('KC'), ('KC'), ('BUF'))
SELECT team, COUNT(*) FROM t
GROUP BY team;`,
    choices: ["1", "2", "3", "6"],
    answer: 1,
    run: "rows",
    explain: "GROUP BY gives one row per distinct team: KC with 2, BUF with 1.",
  },
  {
    id: "count-distinct",
    topic: "aggregate",
    level: "warm-up",
    prompt: "Four stat lines. How many different weeks?",
    code: `WITH t(player, week) AS (VALUES
  ('Allen', 1), ('Allen', 2),
  ('Hurts', 1), ('Hurts', 1))
SELECT COUNT(DISTINCT week) FROM t;`,
    choices: ["2", "3", "4", "1"],
    answer: 0,
    run: "value",
    explain: "COUNT(DISTINCT week) counts different values, not rows: weeks 1 and 2.",
  },
  {
    id: "ungrouped-column",
    topic: "aggregate",
    level: "tricky",
    prompt: "You GROUP BY player but also SELECT week without aggregating it. What does Postgres do?",
    code: `SELECT player, week, SUM(fantasy_pts)
FROM week_results
GROUP BY player;`,
    choices: [
      "Errors: week must be grouped or aggregated",
      "Returns every week for each player",
      "Returns each player's latest week",
      "Returns week 1 for everyone",
    ],
    answer: 0,
    explain: "Each player is one row now, but he has many weeks, so which one? Postgres refuses. SQLite quietly picks one from somewhere in the group, which is worse: it looks like it worked.",
  },
  {
    id: "max-text",
    topic: "aggregate",
    level: "warm-up",
    prompt: "MAX on names. What comes back?",
    code: `WITH t(player) AS (VALUES ('Barkley'), ('Allen'), ('Chase'))
SELECT MAX(player) FROM t;`,
    choices: ["Allen", "Barkley", "Chase", "Error"],
    answer: 2,
    run: "value",
    explain: "MAX and MIN work on text too, alphabetically. MAX is the last name A–Z.",
  },

  // ── NULL traps ───────────────────────────────────────────────
  {
    id: "count-star-vs-column",
    topic: "nulls",
    level: "warm-up",
    prompt: "Two games have no score recorded. What's the difference?",
    code: `WITH t(pts) AS (VALUES (12), (NULL), (8), (NULL))
SELECT COUNT(*) - COUNT(pts) FROM t;`,
    choices: ["0", "2", "4", "NULL"],
    answer: 1,
    run: "value",
    explain: "COUNT(*) counts rows (4). COUNT(pts) counts non-NULL values (2). The gap is how many are missing.",
  },
  {
    id: "null-equals-null",
    topic: "nulls",
    level: "tricky",
    prompt: "Is NULL equal to NULL?",
    code: `SELECT NULL = NULL;`,
    choices: ["1 (true)", "0 (false)", "NULL", "Error"],
    answer: 2,
    run: "value",
    explain: "NULL means unknown, and two unknowns aren't known to be equal, so the answer is unknown too. Test for it with IS NULL.",
  },
  {
    id: "not-in-null",
    topic: "nulls",
    level: "brain-burner",
    prompt: "One starter is NULL. How many roster players are 'not a starter'?",
    code: `WITH starters(player) AS (VALUES ('Allen'), (NULL)),
roster(player) AS (VALUES ('Allen'), ('Hurts'), ('Chase'))
SELECT COUNT(*) FROM roster
WHERE player NOT IN (SELECT player FROM starters);`,
    choices: ["0", "1", "2", "3"],
    answer: 0,
    run: "value",
    explain: "NOT IN checks player <> each value, and Hurts <> NULL is unknown, never true. One NULL in the list empties the result. NOT EXISTS doesn't have this trap.",
  },
  {
    id: "null-sorts-first",
    topic: "nulls",
    level: "brain-burner",
    prompt: "Sorting low to high, one score is missing. Who comes first in SQLite?",
    code: `WITH t(player, pts) AS (VALUES ('A', 12), ('B', NULL), ('C', 30))
SELECT player FROM t
ORDER BY pts
LIMIT 1;`,
    choices: ["A", "B", "C", "No row"],
    answer: 1,
    run: "value",
    explain: "SQLite and MySQL sort NULL as the smallest value, so it leads an ascending sort. Postgres and Snowflake put it last. Say NULLS LAST, or filter NULLs out, when it matters.",
  },
  {
    id: "not-equal-drops-null",
    topic: "nulls",
    level: "tricky",
    prompt: "Everything except the 10-point game. How many rows?",
    code: `WITH t(pts) AS (VALUES (10), (NULL), (20))
SELECT COUNT(*) FROM t
WHERE pts <> 10;`,
    choices: ["1", "2", "3", "0"],
    answer: 0,
    run: "value",
    explain: "NULL <> 10 is unknown, and WHERE only keeps rows that are true. Add OR pts IS NULL if the missing row belongs.",
  },
  {
    id: "null-plus",
    topic: "nulls",
    level: "warm-up",
    prompt: "10 points plus a missing bonus. What's the total?",
    code: `SELECT 10 + NULL;`,
    choices: ["10", "0", "NULL", "Error"],
    answer: 2,
    run: "value",
    explain: "Arithmetic with NULL gives NULL. COALESCE(bonus, 0) turns the missing value into a zero first.",
  },
  {
    id: "coalesce-first",
    topic: "nulls",
    level: "warm-up",
    prompt: "What does COALESCE return?",
    code: `SELECT COALESCE(NULL, 0, 5);`,
    choices: ["NULL", "0", "5", "Error"],
    answer: 1,
    run: "value",
    explain: "COALESCE returns the first value that isn't NULL. 0 isn't NULL, so it wins over 5.",
  },
  {
    id: "avg-skips-null",
    topic: "nulls",
    level: "tricky",
    prompt: "A missed game is NULL. What's the average?",
    code: `WITH t(pts) AS (VALUES (10), (NULL), (20))
SELECT AVG(pts) FROM t;`,
    choices: ["10", "15", "NULL", "30"],
    answer: 1,
    run: "value",
    explain: "AVG skips NULLs, so it's (10 + 20) / 2, not / 3. If a missed game should count as zero, COALESCE it first.",
  },
  {
    id: "sum-of-nothing",
    topic: "nulls",
    level: "tricky",
    prompt: "Nobody scored over 50. What does SUM give?",
    code: `WITH t(pts) AS (VALUES (10), (20))
SELECT SUM(pts) FROM t
WHERE pts > 50;`,
    choices: ["0", "NULL", "No row at all", "Error"],
    answer: 1,
    run: "value",
    explain: "SUM over no rows is NULL, not 0 (COUNT is the one that gives 0). COALESCE(SUM(pts), 0) when a report needs a zero.",
  },

  // ── Joins ────────────────────────────────────────────────────
  {
    id: "inner-join-count",
    topic: "joins",
    level: "warm-up",
    prompt: "Three teams, three players, DET has nobody. How many rows?",
    code: `WITH teams(team) AS (VALUES ('KC'), ('BUF'), ('DET')),
players(team, player) AS (VALUES
  ('KC', 'Mahomes'), ('KC', 'Kelce'), ('BUF', 'Allen'))
SELECT COUNT(*) FROM teams
JOIN players ON players.team = teams.team;`,
    choices: ["2", "3", "4", "6"],
    answer: 1,
    run: "value",
    explain: "An inner join keeps matched pairs only: KC twice, BUF once. DET has no match, so it drops.",
  },
  {
    id: "left-join-count",
    topic: "joins",
    level: "warm-up",
    prompt: "Same tables, now a LEFT JOIN. How many rows?",
    code: `WITH teams(team) AS (VALUES ('KC'), ('BUF'), ('DET')),
players(team, player) AS (VALUES
  ('KC', 'Mahomes'), ('KC', 'Kelce'), ('BUF', 'Allen'))
SELECT COUNT(*) FROM teams
LEFT JOIN players ON players.team = teams.team;`,
    choices: ["3", "4", "5", "6"],
    answer: 1,
    run: "value",
    explain: "LEFT JOIN keeps every team. The three matches plus DET, with NULL for its player: 4.",
  },
  {
    id: "fan-out-sum",
    topic: "joins",
    level: "tricky",
    prompt: "KC won 15 games. What does this total say?",
    code: `WITH teams(team, wins) AS (VALUES ('KC', 15)),
players(team, player) AS (VALUES
  ('KC', 'Mahomes'), ('KC', 'Kelce'), ('KC', 'Rice'))
SELECT SUM(wins) FROM teams
JOIN players ON players.team = teams.team;`,
    choices: ["15", "45", "3", "18"],
    answer: 1,
    run: "value",
    explain: "The join repeats the team row once per player, so 15 is summed three times. Aggregate before you join, or join to something with one row per team.",
  },
  {
    id: "left-join-where",
    topic: "joins",
    level: "brain-burner",
    prompt: "A LEFT JOIN, then a filter on the right table. How many teams survive?",
    code: `WITH teams(team) AS (VALUES ('KC'), ('BUF'), ('DET')),
players(team, player) AS (VALUES ('KC', 'Mahomes'), ('BUF', 'Allen'))
SELECT COUNT(*) FROM teams
LEFT JOIN players ON players.team = teams.team
WHERE players.player <> 'Allen';`,
    choices: ["1", "2", "3", "0"],
    answer: 0,
    run: "value",
    explain: "DET's player is NULL, and NULL <> 'Allen' isn't true, so WHERE throws DET away and the LEFT JOIN is undone. Put the condition in the ON clause to keep every team.",
  },
  {
    id: "cross-join",
    topic: "joins",
    level: "warm-up",
    prompt: "Three teams, four weeks, a comma between them. How many rows?",
    code: `WITH teams(team) AS (VALUES ('KC'), ('BUF'), ('DET')),
weeks(week) AS (VALUES (1), (2), (3), (4))
SELECT COUNT(*) FROM teams, weeks;`,
    choices: ["3", "4", "7", "12"],
    answer: 3,
    run: "value",
    explain: "A comma with no join condition is a CROSS JOIN: every team with every week, 3 × 4. Handy for building a team-by-week grid on purpose.",
  },
  {
    id: "join-null-keys",
    topic: "joins",
    level: "tricky",
    prompt: "Both tables have a NULL key. How many rows match?",
    code: `WITH a(k) AS (VALUES (1), (NULL)),
b(k) AS (VALUES (1), (NULL))
SELECT COUNT(*) FROM a
JOIN b ON a.k = b.k;`,
    choices: ["0", "1", "2", "4"],
    answer: 1,
    run: "value",
    explain: "NULL = NULL isn't true, so the NULL keys never pair up. Only 1 matches 1.",
  },
  {
    id: "anti-join",
    topic: "joins",
    level: "tricky",
    prompt: "Which finds rostered players with no stat line at all?",
    choices: [
      "LEFT JOIN week_results w ON w.player = r.player WHERE w.player IS NULL",
      "JOIN week_results w ON w.player = r.player WHERE w.player IS NULL",
      "LEFT JOIN week_results w ON w.player = r.player WHERE w.player IS NOT NULL",
      "JOIN week_results w ON w.player <> r.player",
    ],
    answer: 0,
    explain: "Keep every roster row with a LEFT JOIN, then keep only the ones where nothing matched. An inner join can never produce a NULL match, and <> pairs everyone with everyone else.",
  },
  {
    id: "union-dedupes",
    topic: "joins",
    level: "warm-up",
    prompt: "Allen is on both lists. How many names after UNION?",
    code: `WITH a(p) AS (VALUES ('Allen'), ('Hurts')),
b(p) AS (VALUES ('Allen'), ('Chase'))
SELECT COUNT(*) FROM (
  SELECT p FROM a
  UNION
  SELECT p FROM b
);`,
    choices: ["2", "3", "4", "1"],
    answer: 1,
    run: "value",
    explain: "UNION removes duplicates; UNION ALL keeps them (and is faster, so use it when you know there are none).",
  },

  // ── Window functions ─────────────────────────────────────────
  {
    id: "rank-skips",
    topic: "windows",
    level: "tricky",
    prompt: "A and B tie for first. What rank is C?",
    code: `WITH t(player, pts) AS (VALUES ('A', 30), ('B', 30), ('C', 20)),
r AS (
  SELECT player, RANK() OVER (ORDER BY pts DESC) AS rk
  FROM t
)
SELECT rk FROM r WHERE player = 'C';`,
    choices: ["1", "2", "3", "4"],
    answer: 2,
    run: "value",
    explain: "RANK leaves a gap after a tie: 1, 1, 3. DENSE_RANK would say 2, and ROW_NUMBER would split the tie arbitrarily.",
  },
  {
    id: "dense-rank",
    topic: "windows",
    level: "warm-up",
    prompt: "Same tie, DENSE_RANK this time. What rank is C?",
    code: `WITH t(player, pts) AS (VALUES ('A', 30), ('B', 30), ('C', 20)),
r AS (
  SELECT player, DENSE_RANK() OVER (ORDER BY pts DESC) AS rk
  FROM t
)
SELECT rk FROM r WHERE player = 'C';`,
    choices: ["1", "2", "3", "4"],
    answer: 1,
    run: "value",
    explain: "DENSE_RANK doesn't skip after a tie: 1, 1, 2.",
  },
  {
    id: "running-total",
    topic: "windows",
    level: "warm-up",
    prompt: "A running total. What is it after week 2?",
    code: `WITH t(week, pts) AS (VALUES (1, 10), (2, 20), (3, 5)),
r AS (
  SELECT week, SUM(pts) OVER (ORDER BY week) AS so_far
  FROM t
)
SELECT so_far FROM r WHERE week = 2;`,
    choices: ["20", "30", "35", "10"],
    answer: 1,
    run: "value",
    explain: "SUM with ORDER BY inside OVER adds up every row up to this one: 10 + 20.",
  },
  {
    id: "over-empty",
    topic: "windows",
    level: "tricky",
    prompt: "No ORDER BY inside OVER this time. What's on week 1's row?",
    code: `WITH t(week, pts) AS (VALUES (1, 10), (2, 20), (3, 5)),
r AS (
  SELECT week, SUM(pts) OVER () AS total
  FROM t
)
SELECT total FROM r WHERE week = 1;`,
    choices: ["10", "30", "35", "NULL"],
    answer: 2,
    run: "value",
    explain: "An empty OVER () is the whole table, so every row gets the grand total. That's how you put each row beside the total for a percent-of-total.",
  },
  {
    id: "lag-first-row",
    topic: "windows",
    level: "warm-up",
    prompt: "What's the previous week's score on week 1?",
    code: `WITH t(week, pts) AS (VALUES (1, 10), (2, 20), (3, 5)),
r AS (
  SELECT week, LAG(pts) OVER (ORDER BY week) AS prev
  FROM t
)
SELECT prev FROM r WHERE week = 1;`,
    choices: ["0", "10", "NULL", "5"],
    answer: 2,
    run: "value",
    explain: "The first row has nothing before it, so LAG gives NULL. LAG(pts, 1, 0) supplies a default instead.",
  },
  {
    id: "window-keeps-rows",
    topic: "windows",
    level: "warm-up",
    prompt: "A window, not a GROUP BY. How many rows come back?",
    code: `WITH t(team, pts) AS (VALUES ('KC', 10), ('KC', 20), ('BUF', 30))
SELECT team, SUM(pts) OVER (PARTITION BY team)
FROM t;`,
    choices: ["1", "2", "3", "6"],
    answer: 2,
    run: "rows",
    explain: "GROUP BY collapses rows; a window keeps every row and writes its group's answer beside it. Three rows in, three out.",
  },
  {
    id: "rolling-partial",
    topic: "windows",
    level: "brain-burner",
    prompt: "A 3-week rolling average. What is it on week 1, when there aren't 3 weeks yet?",
    code: `WITH t(week, pts) AS (VALUES (1, 10), (2, 20), (3, 5)),
r AS (
  SELECT week, AVG(pts) OVER (
    ORDER BY week ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ) AS rolling
  FROM t
)
SELECT rolling FROM r WHERE week = 1;`,
    choices: ["NULL", "10", "3.33", "0"],
    answer: 1,
    run: "value",
    explain: "The frame just has fewer rows at the start, so week 1 averages week 1 alone. If early weeks shouldn't count, filter on COUNT(*) OVER the same frame.",
  },
  {
    id: "window-in-where",
    topic: "windows",
    level: "tricky",
    prompt: "You want each player's best game. What happens?",
    code: `SELECT player, fantasy_pts
FROM week_results
WHERE ROW_NUMBER() OVER (
  PARTITION BY player ORDER BY fantasy_pts DESC
) = 1;`,
    choices: [
      "Errors: a window function can't go in WHERE",
      "Returns each player's best game",
      "Returns one row for the whole table",
      "Returns every row",
    ],
    answer: 0,
    explain: "Window functions are worked out after WHERE, so WHERE can't use one. Compute it in a CTE or subquery, then filter rn = 1 outside.",
  },

  // ── Order of operations ──────────────────────────────────────
  {
    id: "logical-order",
    topic: "order",
    level: "tricky",
    prompt: "In what order does the database logically run a query?",
    choices: [
      "SELECT → FROM → WHERE → GROUP BY → ORDER BY",
      "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY",
      "FROM → SELECT → WHERE → GROUP BY → ORDER BY",
      "WHERE → FROM → GROUP BY → SELECT → HAVING",
    ],
    answer: 1,
    explain: "Find the rows (FROM), filter them (WHERE), group (GROUP BY), filter groups (HAVING), then work out the columns (SELECT) and sort. That order explains most 'why can't I use that here' errors.",
  },
  {
    id: "where-before-window",
    topic: "order",
    level: "brain-burner",
    prompt: "C scored the least of the three. What rank does this give C?",
    code: `WITH t(player, pts) AS (VALUES ('A', 30), ('B', 30), ('C', 20))
SELECT RANK() OVER (ORDER BY pts DESC)
FROM t
WHERE player = 'C';`,
    choices: ["1", "2", "3", "NULL"],
    answer: 0,
    run: "value",
    explain: "WHERE runs before the window, so C is ranked against a table of one: itself. Rank first in a CTE, then filter.",
  },
  {
    id: "alias-where",
    topic: "order",
    level: "tricky",
    prompt: "Where can you use the alias doubled, by the SQL standard?",
    code: `SELECT player, fantasy_pts * 2 AS doubled
FROM week_results
WHERE ...
ORDER BY ...;`,
    choices: ["In ORDER BY only", "In WHERE only", "In both", "In neither"],
    answer: 0,
    explain: "SELECT runs after WHERE and before ORDER BY, so only ORDER BY can see the alias. SQLite lets WHERE use it as a favour; Postgres and most others won't. Repeat the expression in WHERE.",
  },
  {
    id: "aggregate-in-where",
    topic: "order",
    level: "warm-up",
    prompt: "What happens?",
    code: `SELECT team
FROM week_results
WHERE SUM(fantasy_pts) > 100
GROUP BY team;`,
    choices: [
      "Errors: aggregates aren't allowed in WHERE",
      "Keeps teams over 100",
      "Keeps rows over 100",
      "Ignores the WHERE",
    ],
    answer: 0,
    explain: "WHERE runs before grouping, so there's no sum to test yet. Move the condition to HAVING.",
  },
  {
    id: "order-by-unselected",
    topic: "order",
    level: "warm-up",
    prompt: "You sort by a column you didn't select. What happens?",
    code: `SELECT player
FROM week_results
ORDER BY fantasy_pts DESC;`,
    choices: [
      "Works: rows sorted by points, points not shown",
      "Errors: fantasy_pts isn't selected",
      "Sorts by player instead",
      "Adds fantasy_pts to the output",
    ],
    answer: 0,
    explain: "ORDER BY can use any column of the rows, selected or not. (With DISTINCT or GROUP BY it's stricter, because the sort column has to survive the collapse.)",
  },

  // ── Text, numbers & dates ────────────────────────────────────
  {
    id: "text-sort",
    topic: "text",
    level: "tricky",
    prompt: "Weeks were loaded as text. Which comes first, biggest to smallest?",
    code: `WITH t(week) AS (VALUES ('9'), ('10'), ('2'))
SELECT week FROM t
ORDER BY week DESC
LIMIT 1;`,
    choices: ["10", "9", "2", "Error"],
    answer: 1,
    run: "value",
    explain: "Text sorts character by character, and '9' beats '1'. CAST(week AS INTEGER) to sort like numbers.",
  },
  {
    id: "integer-division",
    topic: "text",
    level: "warm-up",
    prompt: "Seven points over two games. What's the average?",
    code: `SELECT 7 / 2;`,
    choices: ["3.5", "3", "4", "Error"],
    answer: 1,
    run: "value",
    explain: "Integer divided by integer stays an integer in SQLite, Postgres and SQL Server, so the .5 is dropped. Write 7 / 2.0 or 7 * 1.0 / 2.",
  },
  {
    id: "division-mix",
    topic: "text",
    level: "brain-burner",
    prompt: "Add them up.",
    code: `SELECT 7 / 2 + 7 / 2.0;`,
    choices: ["7", "6.5", "6", "3.5"],
    answer: 1,
    run: "value",
    explain: "7 / 2 is integer division (3); 7 / 2.0 is real division (3.5). One decimal point changes the type.",
  },
  {
    id: "concat-null",
    topic: "text",
    level: "tricky",
    prompt: "Gluing a name to a missing nickname. What comes back?",
    code: `SELECT 'Josh ' || NULL;`,
    choices: ["'Josh '", "'Josh NULL'", "NULL", "Error"],
    answer: 2,
    run: "value",
    explain: "Concatenating NULL gives NULL, like arithmetic does. COALESCE(nickname, '') keeps the rest.",
  },
  {
    id: "pbp-name",
    topic: "text",
    level: "tricky",
    prompt: "Play-by-play writes names short. What does this build?",
    code: `SELECT SUBSTR('Jared Goff', 1, 1) || '.' ||
       SUBSTR('Jared Goff', INSTR('Jared Goff', ' ') + 1);`,
    choices: ["J.Goff", "J. Goff", "Jared.Goff", "J.Jared"],
    answer: 0,
    run: "value",
    explain: "SUBSTR(s, 1, 1) is the first letter; INSTR finds the space, and SUBSTR from one past it is the surname. No space after the full stop because none was added.",
  },
  {
    id: "iso-dates-compare",
    topic: "text",
    level: "warm-up",
    prompt: "Dates stored as 'YYYY-MM-DD' text. Is Christmas after the opener?",
    code: `SELECT '2024-12-25' > '2024-09-05';`,
    choices: ["1 (true)", "0 (false)", "NULL", "Error"],
    answer: 0,
    run: "value",
    explain: "ISO dates sort correctly as text because the biggest unit comes first. '12/25/2024' text would not.",
  },
  {
    id: "julianday-gap",
    topic: "text",
    level: "warm-up",
    prompt: "Days between two Sundays?",
    code: `SELECT julianday('2024-09-15') - julianday('2024-09-08');`,
    choices: ["6", "7", "8", "1"],
    answer: 1,
    run: "value",
    explain: "julianday turns a date into a day number, so subtracting gives days between. Postgres just subtracts the dates.",
  },
  {
    id: "weekday-number",
    topic: "text",
    level: "brain-burner",
    prompt: "8 September 2024 was a Sunday. What does SQLite call it?",
    code: `SELECT strftime('%w', '2024-09-08');`,
    choices: ["0", "1", "7", "Sunday"],
    answer: 0,
    run: "value",
    explain: "%w counts Sunday as 0 and Saturday as 6. Other databases differ (Postgres's DOW agrees; ISO weekdays start Monday at 1), so check before you bucket by day.",
  },
];

/** Teasers in a topic, or all of them. */
export function teasersIn(topic: TeaserTopic | "all"): Teaser[] {
  return topic === "all" ? TEASERS : TEASERS.filter((t) => t.topic === topic);
}

/**
 * For the verifier: a query's cell as the choices write it (NULL for null,
 * JavaScript's own number printing, so 15.0 reads 15), and a choice with
 * any trailing gloss like " (true)" taken off.
 */
export function cellText(v: unknown): string {
  return v === null || v === undefined ? "NULL" : String(v);
}
export function choiceText(choice: string): string {
  return choice.replace(/\s*\([^)]*\)$/, "").replace(/^'(.*)'$/, "$1");
}
