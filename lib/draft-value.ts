/**
 * ADP vs Outcome: three graded SQL questions on the pinned 2024 draft board.
 *
 * The board is public/draft/2024.json, the same file the Draft Room loads.
 * `players` is preseason Sleeper PPR ADP. `results` is that season's real
 * weekly points, added only after the season (lib/draft-scout.ts). Grading
 * compares result grids with lib/sql-grade.ts, the same check a question uses.
 */

export const DRAFT_VALUE_SEASON = 2024;

export type DraftValueQuestion = {
  id: string;
  title: string;
  prompt: string;
  /** Exactly which columns, in which order. */
  returns: string;
  hint: string;
  starter: string;
  expected: string;
};

const RANKS = `WITH totals AS (
  SELECT p.player_id, p.player, p.position, p.adp,
         ROUND(COALESCE(SUM(r.fantasy_pts), 0), 1) AS points
  FROM players p
  LEFT JOIN results r ON r.player_id = p.player_id
  GROUP BY p.player_id, p.player, p.position, p.adp
),
ranked AS (
  SELECT player, position, adp, points,
         ROW_NUMBER() OVER (ORDER BY adp, player) AS adp_rank,
         ROW_NUMBER() OVER (ORDER BY points DESC, player) AS points_rank
  FROM totals
)`;

export const DRAFT_VALUE: DraftValueQuestion[] = [
  {
    id: "scoreboard",
    title: "The scoreboard",
    prompt:
      "The 2024 season is over. Who actually scored? Return the five players with the most total PPR points.",
    returns:
      "Five rows: player, position, points. points is the season total, rounded to one decimal. Sort by points descending, then by player A to Z.",
    hint: "Sum fantasy_pts from results for each player. Round to one decimal, then take the top five.",
    starter: "SELECT player, position,\n       ROUND(SUM(fantasy_pts), 1) AS points\nFROM results\n",
    expected: `SELECT player, position, ROUND(SUM(fantasy_pts), 1) AS points
FROM results
GROUP BY player_id, player, position
ORDER BY points DESC, player
LIMIT 5`,
  },
  {
    id: "steals",
    title: "The steals",
    prompt:
      "A steal finished higher in the points list than his preseason ADP said he would. Rank every player on the board by ADP (1 is the earliest; ties go A to Z) and again by total points (1 is the most; a player with no games scores 0; ties go A to Z). spots is the ADP rank minus the points rank.",
    returns:
      "Five rows: player, position, adp, points, spots. The five largest spots. Sort by spots descending, then by player A to Z.",
    hint: "ROW_NUMBER for both ranks, over the whole board. Subtract. Keep the five biggest gaps.",
    starter: "SELECT player, position, adp\nFROM players\n",
    expected: `${RANKS}
SELECT player, position, adp, points, adp_rank - points_rank AS spots
FROM ranked
ORDER BY spots DESC, player
LIMIT 5`,
  },
  {
    id: "busts",
    title: "The busts",
    prompt:
      "Same two ranks as the steals, still over the whole board. Now keep only players whose ADP is 36 or earlier — the first three rounds of a 12-team draft — and find the five who fell the furthest.",
    returns:
      "Five rows: player, position, adp, points, spots. The five smallest spots. Sort by spots ascending, then by player A to Z.",
    hint: "Build the ranks first, then filter to adp of 36 or less. The smallest spots are the biggest falls.",
    starter: "SELECT player, position, adp\nFROM players\nWHERE adp <= 36\n",
    expected: `${RANKS}
SELECT player, position, adp, points, adp_rank - points_rank AS spots
FROM ranked
WHERE adp <= 36
ORDER BY spots, player
LIMIT 5`,
  },
];
