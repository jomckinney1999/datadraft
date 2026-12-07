/**
 * The one NFL warehouse. Not a second SQL course.
 *
 * The statements are what Redshift will run: a distribution key, a sort key,
 * and COPY from the files this site already hosts. The cluster stays off
 * until the Season Pass is for sale, so the lab cannot start a bill. A run
 * on the project page uses the lesson database and has to say so.
 */

import { PAYWALL_LIVE } from "@/lib/season-pass";

/** Hard stop for the month, in dollars. The lab does not cross it. */
export const REDSHIFT_MONTHLY_CAP_USD = 25;

export const REDSHIFT_FILES = [
  {
    href: "/data/week_results.csv",
    name: "week_results.csv",
    grain: "One player, one week.",
  },
  {
    href: "/data/games.csv",
    name: "games.csv",
    grain: "One game.",
  },
] as const;

/** Columns of the two files, in the order COPY reads them. */
export const WAREHOUSE_COLUMNS = {
  week_results: ["player", "team", "position", "season", "week", "fantasy_pts"],
  games: [
    "game_id",
    "season",
    "week",
    "gameday",
    "weekday",
    "home_team",
    "away_team",
    "home_score",
    "away_score",
    "roof",
    "surface",
    "temp",
  ],
} as const;

const INTEGER_COLUMNS = new Set(["season", "week", "home_score", "away_score", "temp"]);
const REAL_COLUMNS = new Set(["fantasy_pts"]);

/** Split a warehouse CSV. These files have no quoted commas. */
export function parseWarehouseCsv(text: string): string[][] {
  const lines = text.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error("A warehouse file has no rows.");
  return lines.map((line) => line.split(","));
}

type WarehouseDb = {
  run: (sql: string) => void;
  prepare: (sql: string) => {
    run: (values: Array<string | number | null>) => void;
    free: () => void;
  };
};

function coerce(column: string, value: string): string | number | null {
  if (INTEGER_COLUMNS.has(column) || REAL_COLUMNS.has(column)) {
    if (value === "") return null;
    const n = Number(value);
    if (!Number.isFinite(n)) throw new Error(`${column} is not a number`);
    return n;
  }
  return value === "" ? null : value;
}

/**
 * Load the two CSVs into tables the checks can query. This is the browser
 * stand-in for COPY. It does not open Redshift.
 */
export function loadWarehouseCsvs(
  database: WarehouseDb,
  files: { week_results: string; games: string },
) {
  const tables = ["week_results", "games"] as const;
  database.run("BEGIN");
  try {
    for (const table of tables) {
      const [header, ...rows] = parseWarehouseCsv(files[table]);
      const columns = WAREHOUSE_COLUMNS[table];
      if (header.join(",") !== columns.join(",")) {
        throw new Error(`${table}.csv columns are ${header.join(", ")}`);
      }
      const defs = columns.map((name) => {
        const type = INTEGER_COLUMNS.has(name) ? "INTEGER" : REAL_COLUMNS.has(name) ? "REAL" : "TEXT";
        return `${name} ${type}`;
      });
      database.run(`CREATE TABLE ${table} (${defs.join(", ")});`);
      const stmt = database.prepare(
        `INSERT INTO ${table} VALUES (${columns.map(() => "?").join(", ")})`,
      );
      for (const row of rows) {
        if (row.length !== columns.length) throw new Error(`${table}.csv has a short row`);
        stmt.run(row.map((value, index) => coerce(columns[index], value)));
      }
      stmt.free();
    }
    database.run("COMMIT");
  } catch (err) {
    database.run("ROLLBACK");
    throw err;
  }
}

/**
 * The warehouse definition. Placeholders stay placeholders: there is no
 * bucket and no role until an account is attached.
 */
export const REDSHIFT_DDL = `CREATE TABLE week_results (
  player VARCHAR(64) NOT NULL,
  team VARCHAR(8),
  position VARCHAR(8),
  season INTEGER NOT NULL,
  week INTEGER NOT NULL,
  fantasy_pts DECIMAL(6, 1)
)
DISTKEY (player)
SORTKEY (season, week);

CREATE TABLE games (
  game_id VARCHAR(32) NOT NULL,
  season INTEGER NOT NULL,
  week INTEGER NOT NULL,
  gameday DATE,
  weekday VARCHAR(12),
  home_team VARCHAR(8),
  away_team VARCHAR(8),
  home_score INTEGER,
  away_score INTEGER,
  roof VARCHAR(16),
  surface VARCHAR(16),
  temp INTEGER
)
DISTSTYLE ALL
SORTKEY (season, week);

-- COPY runs when these files sit in the account's bucket.
-- Today they are the CSVs on this site, and the cluster is off.
COPY week_results
FROM 's3://<bucket>/week_results.csv'
IAM_ROLE '<role>'
CSV
IGNOREHEADER 1;

COPY games
FROM 's3://<bucket>/games.csv'
IAM_ROLE '<role>'
CSV
IGNOREHEADER 1;`;

export type RedshiftCheck = {
  id: string;
  title: string;
  prompt: string;
  tip: string;
  sql: string;
};

/** The checks from the warehouse lessons. Same SQL on Redshift and here. */
export const REDSHIFT_CHECKS: RedshiftCheck[] = [
  {
    id: "width",
    title: "Which column is wide",
    prompt: "How many different players and weeks does 2024 have?",
    tip: "The wide column is the one to keep on one slice. Week is the narrow one.",
    sql: `SELECT COUNT(DISTINCT player) AS players, COUNT(DISTINCT week) AS weeks
FROM week_results
WHERE season = 2024;`,
  },
  {
    id: "grain",
    title: "Did the file double a row",
    prompt: "Compare the row count with the number of distinct player-weeks.",
    tip: "If rows is bigger than player_weeks, COPY wrote the same player-week twice.",
    sql: `SELECT COUNT(*) AS rows,
       COUNT(DISTINCT player || '-' || season || '-' || week) AS player_weeks
FROM week_results;`,
  },
  {
    id: "workload",
    title: "The dashboard and the rebuild",
    prompt: "Count 2024 week 1 beside every row in the table.",
    tip: "one_week is the dashboard. all_rows is the rebuild. A sort key on week helps only the first.",
    sql: `SELECT SUM(CASE WHEN season = 2024 AND week = 1 THEN 1 ELSE 0 END) AS one_week,
       COUNT(*) AS all_rows
FROM week_results;`,
  },
];

export type RedshiftLabStatus = {
  on: false;
  spentUsd: 0;
  capUsd: number;
  reason: string;
};

/**
 * File to staging model to fact. Shown on the capstone page. The dbt
 * project in dbt/nfl_capstone is this same graph, run on DuckDB.
 */
export const CAPSTONE_LINEAGE = [
  { file: "week_results.csv", model: "stg_week_results", fact: "fct_player_week" },
  { file: "games.csv", model: "stg_games", fact: "fct_player_week" },
] as const;

/**
 * One row per player-week, with the one game that team played. SQLite, so
 * the page can run it. The dbt model is the same join.
 */
export const CAPSTONE_FACT_SQL = `SELECT
  w.player || '-' || w.season || '-' || w.week AS player_week_key,
  w.player,
  w.team,
  w.position,
  w.season,
  w.week,
  w.fantasy_pts,
  g.game_id,
  CASE WHEN g.home_team = w.team THEN g.away_team ELSE g.home_team END AS opponent
FROM week_results w
LEFT JOIN games g
  ON g.season = w.season
 AND g.week = w.week
 AND (g.home_team = w.team OR g.away_team = w.team)`;

/** Grain check: a fanned-out join makes fact_rows bigger than distinct_keys. */
export const CAPSTONE_FACT_CHECK = `SELECT COUNT(*) AS fact_rows,
       COUNT(DISTINCT player_week_key) AS distinct_keys
FROM (
${CAPSTONE_FACT_SQL}
)`;

/**
 * Each player-week, and the average of the three weeks before it.
 * The current week is not in the average.
 */
const CAPSTONE_PRIOR = `SELECT player, season, week, fantasy_pts,
       AVG(fantasy_pts) OVER (
         PARTITION BY player
         ORDER BY season, week
         ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING
       ) AS prior_avg
FROM week_results`;

/** How far the last-three average sat from the week that actually happened. */
export const CAPSTONE_MODEL_SCORE = `SELECT ROUND(AVG(ABS(fantasy_pts - prior_avg)), 1) AS mae,
       COUNT(*) AS scored
FROM (
${CAPSTONE_PRIOR}
)
WHERE season = 2024 AND prior_avg IS NOT NULL`;

/** One line for the guess, one line for what happened. Week is the x-axis. */
export const CAPSTONE_MODEL_CHART = `SELECT week, 'actual' AS series, ROUND(AVG(fantasy_pts), 1) AS points
FROM (
${CAPSTONE_PRIOR}
)
WHERE season = 2024 AND prior_avg IS NOT NULL
GROUP BY week
UNION ALL
SELECT week, 'predicted' AS series, ROUND(AVG(prior_avg), 1) AS points
FROM (
${CAPSTONE_PRIOR}
)
WHERE season = 2024 AND prior_avg IS NOT NULL
GROUP BY week
ORDER BY series, week`;

/** Hard stop for a Spark month, in dollars. The job does not cross it. */
export const SPARK_MONTHLY_CAP_USD = 25;

export type SparkLabStatus = {
  on: false;
  spentUsd: 0;
  capUsd: number;
  reason: string;
};

/** No cluster. Nothing here opens a Spark session. */
export function sparkLabStatus(): SparkLabStatus {
  return {
    on: false,
    spentUsd: 0,
    capUsd: SPARK_MONTHLY_CAP_USD,
    reason: "The play file is reduced in the browser. A Spark cluster is not started.",
  };
}

/**
 * One row per passer per week, counted from every play. The dashboard
 * wants this grain. Scanning the play file on every open is the batch job.
 */
export const SPARK_REDUCE_SQL = `SELECT
  (SELECT COUNT(*) FROM plays) AS plays,
  (SELECT COUNT(*) FROM plays WHERE play_type = 'pass' AND passer IS NOT NULL) AS pass_plays,
  (SELECT COUNT(*) FROM (
    SELECT passer, week
    FROM plays
    WHERE play_type = 'pass' AND passer IS NOT NULL
    GROUP BY passer, week
  )) AS passer_weeks`;

/** The cluster is off. Nothing in this function opens a connection. */
export function redshiftLabStatus(): RedshiftLabStatus {
  return {
    on: false,
    spentUsd: 0,
    capUsd: REDSHIFT_MONTHLY_CAP_USD,
    reason: PAYWALL_LIVE
      ? "The cap is set. The cluster stays off until an AWS account is attached."
      : "The Season Pass is not for sale, so this lab does not start a bill.",
  };
}
