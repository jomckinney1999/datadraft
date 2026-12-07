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
