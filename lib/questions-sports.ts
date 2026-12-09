/**
 * The first baseball and basketball questions (2026-12-05), on the real
 * Retrosheet and ESPN data in public/practice/ (built by
 * scripts/build-mlb-dataset.mjs and scripts/build-nba-dataset.mjs).
 *
 * Same rules as the rest of the bank (lib/questions.ts): every key was run
 * against the real rows before its prompt was written, a LIMIT never cuts
 * through a tie, the Return line names every column with the sort and its
 * tie-break, and `added` is the day after shipping so no day's question
 * changes under anyone. Easy means the basics (the verifier holds it).
 *
 * Two traps in this data are taught on purpose:
 *   - three players called Luis Garcia and two called Max Muncy played in
 *     2025, so every MLB key groups by player_id, not the name;
 *   - the NBA Cup final is filed as a regular-season game but doesn't count
 *     in the standings (game_type 'cup-final').
 */

import type { Question } from "@/lib/questions";

const ADDED = "2026-12-06";
/** The second batch, shipped 2026-12-06, joins the dailies the next day. */
const ADDED_2 = "2026-12-07";
/** The third batch, shipped 2026-12-09, joins the dailies the next day. */
const ADDED_3 = "2026-12-10";

export const SPORT_QUESTIONS: Question[] = [
  // ── Baseball · easy ──────────────────────────────────────────
  {
    id: "mlb-moonshot-leaders",
    title: "Moonshot Leaders",
    ask: "Find the five players who hit the most home runs in 2025.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "mlb_batting is one row per player per 2025 game, and hr is that game's home runs. Return the five players with the most home runs: player, hr, most first.",
    returns: "player, hr — most home runs first. Five rows.",
    tables: ["mlb_batting"],
    expected: `SELECT player, SUM(hr) AS hr
FROM mlb_batting
GROUP BY player_id, player
ORDER BY hr DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "One row per game, so add each player's games up: GROUP BY, then SUM(hr).",
    explain:
      "Group by player_id as well as the name. Two different players can share a name (2025 had two Max Muncys), and grouping by the name alone would add them together.",
    art: "moonshot-leaders",
    added: ADDED,
  },
  {
    id: "mlb-three-homer-games",
    title: "Three-Homer Games",
    ask: "List every 2025 game in which a player hit three or more home runs.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY"],
    prompt:
      "Three home runs in one game is a night a hitter tells his grandkids about. Find every one of them from 2025.",
    returns: "player, game_date, opponent, hr — by game_date, then player A–Z.",
    tables: ["mlb_batting"],
    expected: `SELECT player, game_date, opponent, hr
FROM mlb_batting
WHERE hr >= 3
ORDER BY game_date, player;`,
    orderMatters: true,
    hint: "Each row is already one player in one game, so this is a filter, not a GROUP BY.",
    explain:
      "When the table's grain is one player-game, a question about single games needs no aggregate at all. Work out what one row is before you reach for GROUP BY.",
    art: "three-homer-games",
    added: ADDED,
  },
  {
    id: "mlb-free-baseball",
    title: "Free Baseball",
    ask: "For each season, count the games that went to extra innings (more than 9).",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "COUNT", "GROUP BY"],
    prompt:
      "Fans call extra innings free baseball. mlb_games has every regular-season game of 2023 to 2025, and innings is how many were played. How much free baseball did each season give out?",
    returns: "season, extra_inning_games — oldest season first.",
    tables: ["mlb_games"],
    expected: `SELECT season, COUNT(*) AS extra_inning_games
FROM mlb_games
WHERE innings > 9
GROUP BY season
ORDER BY season;`,
    orderMatters: true,
    hint: "Filter to the long games first, then count them per season.",
    explain:
      "WHERE runs before GROUP BY, so the count only sees games that already passed the filter. A few games are shorter than 9 too: rain-shortened ones.",
    art: "free-baseball",
    added: ADDED,
  },
  {
    id: "mlb-biggest-crowd",
    title: "Biggest Crowd",
    ask: "Find the five 2025 games with the biggest attendance.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY", "LIMIT"],
    prompt:
      "Somebody claims Dodger Stadium drew the biggest crowd of 2025. Check it against mlb_games.",
    returns: "game_date, away_team, home_team, attendance — biggest first. Five rows.",
    tables: ["mlb_games"],
    expected: `SELECT game_date, away_team, home_team, attendance
FROM mlb_games
WHERE season = 2025
ORDER BY attendance DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Filter to 2025, sort by attendance from the top, keep five.",
    explain:
      "The top row isn't a ballpark at all: in August 2025 the Reds and Braves played at a NASCAR speedway in Bristol, Tennessee. Always look at the top row of a leaderboard before you quote it.",
    art: "biggest-crowd",
    added: ADDED,
  },
  {
    id: "mlb-strikeout-kings",
    title: "Strikeout Kings",
    ask: "Find the three pitchers with the most strikeouts in 2025.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "mlb_pitching has one row per pitcher per game, and so is a pitcher's strikeouts that day. Crown the 2025 strikeout kings.",
    returns: "player, strikeouts — most first. Three rows.",
    tables: ["mlb_pitching"],
    expected: `SELECT player, SUM(so) AS strikeouts
FROM mlb_pitching
GROUP BY player_id, player
ORDER BY strikeouts DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "Add up so for each pitcher across his games.",
    explain:
      "Same shape as any season leaderboard: per-game rows, GROUP BY the player, SUM the stat, sort, cut. Once you know it, every sport's leaderboard is the same query.",
    art: "strikeout-kings",
    added: ADDED,
  },
  {
    id: "mlb-under-the-lights",
    title: "Under the Lights",
    ask: "Count the 2025 games played during the day and at night.",
    difficulty: "easy",
    lang: "sql",
    tags: ["COUNT", "GROUP BY"],
    prompt: "Baseball used to be a day game. How many 2025 games were day games and how many were under the lights?",
    returns: "day_night, games — most games first.",
    tables: ["mlb_games"],
    expected: `SELECT day_night, COUNT(*) AS games
FROM mlb_games
WHERE season = 2025
GROUP BY day_night
ORDER BY games DESC;`,
    orderMatters: true,
    hint: "GROUP BY the column that holds 'day' or 'night', then count.",
    explain: "GROUP BY on a column with two values gives you two rows: the quickest way to see how a table splits.",
    art: "under-the-lights",
    added: ADDED,
  },

  // ── Baseball · medium ────────────────────────────────────────
  {
    id: "mlb-batting-title",
    title: "Batting Title",
    ask: "Find the 2025 batting champion: the best average (hits ÷ at-bats) among players with at least 502 plate appearances.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND", "Integer division"],
    prompt:
      "The batting title goes to the best batting average (hits divided by at-bats), but only among qualified hitters: at least 502 plate appearances (pa) in 2025. A backup who went 4 for 8 doesn't win it.",
    returns: "One row: player, pa, avg (rounded to 3 decimals).",
    tables: ["mlb_batting"],
    expected: `SELECT player, SUM(pa) AS pa, ROUND(1.0 * SUM(h) / SUM(ab), 3) AS avg
FROM mlb_batting
GROUP BY player_id, player
HAVING SUM(pa) >= 502
ORDER BY avg DESC
LIMIT 1;`,
    orderMatters: true,
    hint: "HAVING filters the players after they're added up. And watch the division: hits and at-bats are both whole numbers.",
    explain:
      "SUM(h) / SUM(ab) is integer divided by integer, which SQLite (and Postgres) round down to 0. Multiply by 1.0 first. And the minimum has to be in HAVING: WHERE runs before the games are added up.",
    art: "batting-title",
    added: ADDED,
  },
  {
    id: "mlb-on-base-machine",
    title: "On-Base Machine",
    ask: "Find the five qualified 2025 hitters (502+ plate appearances) with the best on-base percentage.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND", "Integer division"],
    prompt:
      "On-base percentage counts every way of reaching base: (hits + walks + hit by pitch) ÷ (at-bats + walks + hit by pitch + sacrifice flies). In mlb_batting those are h, bb, hbp, ab and sf. Rank the qualified 2025 hitters, at least 502 plate appearances.",
    returns: "player, pa, obp (rounded to 3 decimals) — best first. Five rows.",
    tables: ["mlb_batting"],
    expected: `SELECT player, SUM(pa) AS pa,
       ROUND(1.0 * (SUM(h) + SUM(bb) + SUM(hbp)) / (SUM(ab) + SUM(bb) + SUM(hbp) + SUM(sf)), 3) AS obp
FROM mlb_batting
GROUP BY player_id, player
HAVING SUM(pa) >= 502
ORDER BY obp DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Sum each stat over the season first, then build the ratio from the sums.",
    explain:
      "A rate stat is a ratio of season totals, never an average of game-by-game ratios: AVG of each game's OBP would weigh a one-plate-appearance game the same as a five-plate-appearance one.",
    art: "on-base-machine",
    added: ADDED,
  },
  {
    id: "mlb-ace-era",
    title: "Ace",
    ask: "Find the five 2025 pitchers with the lowest ERA among those with at least 162 innings (486 outs).",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND"],
    prompt:
      "ERA is earned runs per nine innings: 9 × earned runs ÷ innings. mlb_pitching records outs rather than innings, and an inning is three outs. Rank the 2025 starters who threw at least 162 innings, which is 486 outs.",
    returns: "player, innings (outs ÷ 3, rounded to 1 decimal), era (rounded to 2 decimals) — lowest era first. Five rows.",
    tables: ["mlb_pitching"],
    expected: `SELECT player, ROUND(SUM(outs) / 3.0, 1) AS innings, ROUND(27.0 * SUM(er) / SUM(outs), 2) AS era
FROM mlb_pitching
GROUP BY player_id, player
HAVING SUM(outs) >= 486
ORDER BY era
LIMIT 5;`,
    orderMatters: true,
    hint: "9 × er ÷ (outs ÷ 3) is the same as 27 × er ÷ outs. Keep a decimal in there.",
    explain:
      "Storing outs instead of innings is how real baseball data avoids the 6.1 / 6.2 notation, which isn't a decimal at all (6.1 innings is 6⅓). Convert units once, in the formula, and lowest-first is ORDER BY without DESC.",
    art: "ace-card",
    added: ADDED,
  },
  {
    id: "mlb-home-cooking",
    title: "Home Cooking",
    ask: "Find the 2025 teams that won at least 50 home games, with their home wins and losses.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "SUM"],
    prompt:
      "Every team plays 81 at home. Which ones turned their ballpark into a fortress in 2025, winning at least 50 there?",
    returns: "team, home_wins, home_losses — most home wins first, then team A–Z.",
    tables: ["mlb_games"],
    expected: `SELECT home_team AS team,
       SUM(home_runs > away_runs) AS home_wins,
       SUM(home_runs < away_runs) AS home_losses
FROM mlb_games
WHERE season = 2025
GROUP BY home_team
HAVING SUM(home_runs > away_runs) >= 50
ORDER BY home_wins DESC, team;`,
    orderMatters: true,
    hint: "A comparison is 1 when it's true and 0 when it isn't, so SUM of one counts the games where it held.",
    explain:
      "SUM(condition) is a count with a condition, and it works because SQLite treats true as 1. Elsewhere write SUM(CASE WHEN … THEN 1 ELSE 0 END), or COUNT(*) FILTER (WHERE …) in Postgres.",
    art: "home-cooking-plate",
    added: ADDED,
  },
  {
    id: "mlb-speed-kills",
    title: "Speed Kills",
    ask: "For 2025 players with 30+ stolen bases, show steals, times caught and success rate.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND"],
    prompt:
      "Stealing is only worth it if you don't get thrown out. For every player who stole at least 30 bases in 2025, show his steals (sb), times caught (cs) and his success rate: steals ÷ attempts, as a percentage.",
    returns: "player, sb, cs, success_pct (rounded to 1 decimal) — best success_pct first, then player A–Z.",
    tables: ["mlb_batting"],
    expected: `SELECT player, SUM(sb) AS sb, SUM(cs) AS cs,
       ROUND(100.0 * SUM(sb) / (SUM(sb) + SUM(cs)), 1) AS success_pct
FROM mlb_batting
GROUP BY player_id, player
HAVING SUM(sb) >= 30
ORDER BY success_pct DESC, player;`,
    orderMatters: true,
    hint: "Attempts are steals plus caught stealing. 100.0, not 100, keeps the division honest.",
    explain:
      "The leaderboard by raw steals and the leaderboard by success rate disagree, and that disagreement is usually the interesting finding. Two players tie exactly here, so the tie-break decides their order.",
    art: "speed-kills",
    added: ADDED,
  },
  {
    id: "mlb-two-of-a-name",
    title: "Two of a Name",
    ask: "Find every name in the 2025 batting table that belongs to more than one player, with how many players share it.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "COUNT DISTINCT", "Data quality"],
    prompt:
      "Before you group a whole season by player name, check that a name means one person. player_id is Retrosheet's real key. Which names in mlb_batting belong to more than one player_id?",
    returns: "player, players (how many different player_id values) — player A–Z.",
    tables: ["mlb_batting"],
    expected: `SELECT player, COUNT(DISTINCT player_id) AS players
FROM mlb_batting
GROUP BY player
HAVING COUNT(DISTINCT player_id) > 1
ORDER BY player;`,
    orderMatters: true,
    hint: "Group by the name, then count how many different ids sit under it.",
    explain:
      "Names aren't keys. Two Max Muncys came to the plate in 2025 (and three Luis Garcias played, though only one batted), so a leaderboard grouped by name alone would quietly add two careers together.",
    art: "two-of-a-name",
    added: ADDED,
  },

  // ── Baseball · hard ──────────────────────────────────────────
  {
    id: "mlb-run-differential",
    title: "Run Differential",
    ask: "Find the five 2025 teams with the best run differential (runs scored minus allowed), with their wins.",
    difficulty: "hard",
    lang: "sql",
    tags: ["UNION ALL", "CTE", "GROUP BY"],
    prompt:
      "Run differential predicts next year better than wins do. Each game in mlb_games has a home team and an away team, so a team's season is spread across two columns. Build each team's 2025 runs scored, runs allowed and wins.",
    returns: "team, wins, run_diff — best run_diff first. Five rows.",
    tables: ["mlb_games"],
    expected: `WITH g AS (
  SELECT home_team AS team, home_runs AS scored, away_runs AS allowed FROM mlb_games WHERE season = 2025
  UNION ALL
  SELECT away_team, away_runs, home_runs FROM mlb_games WHERE season = 2025
)
SELECT team, SUM(scored > allowed) AS wins, SUM(scored) - SUM(allowed) AS run_diff
FROM g
GROUP BY team
ORDER BY run_diff DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Turn each game into two rows, one per team, with that team's runs as scored and the other's as allowed. UNION ALL stacks them.",
    explain:
      "Games have two teams, so team stats need the game unpivoted into team-games first. UNION ALL, not UNION: UNION would drop two teams' identical rows, like two 5–3 wins.",
    art: "run-differential",
    added: ADDED,
  },
  {
    id: "mlb-hitting-streak",
    title: "Hitting Streak",
    ask: "Find every 2025 hitting streak of 20 or more games (a hit in each game with an at-bat), with its start and end dates.",
    difficulty: "hard",
    lang: "sql",
    tags: ["Gaps and islands", "ROW_NUMBER", "CTE"],
    prompt:
      "A hitting streak counts consecutive games with at least one hit. A game with no at-bats (he only walked, say) doesn't end it, so leave those games out. Find every streak of 20 games or more in 2025.",
    returns: "player, streak, started, ended (game dates) — longest first, then player A–Z.",
    tables: ["mlb_batting"],
    expected: `WITH g AS (
  SELECT player_id, player, game_date, h,
         ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY game_date, game_id) AS n
  FROM mlb_batting
  WHERE ab > 0
),
hits AS (
  SELECT player_id, player, game_date,
         n - ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY n) AS grp
  FROM g
  WHERE h > 0
)
SELECT player, COUNT(*) AS streak, MIN(game_date) AS started, MAX(game_date) AS ended
FROM hits
GROUP BY player_id, player, grp
HAVING COUNT(*) >= 20
ORDER BY streak DESC, player;`,
    orderMatters: true,
    hint: "Number his games with an at-bat, then number just the games with a hit. Inside a streak the two numbers rise together, so their difference stays the same.",
    explain:
      "This is gaps and islands: subtracting a second ROW_NUMBER from the first gives every run of consecutive rows its own constant, so GROUP BY that constant is one row per streak. Order by game_id after the date too, or a doubleheader's two games have no order. One simplification: MLB's official rule also ends a streak on a game whose only plate appearance was a sacrifice fly, which this key treats like a walk.",
    art: "hitting-streak",
    added: ADDED,
  },
  {
    id: "mlb-win-streak",
    title: "Win Streak",
    ask: "Find each 2025 team's longest winning streak, keeping teams whose longest was 10 games or more.",
    difficulty: "hard",
    lang: "sql",
    tags: ["Gaps and islands", "ROW_NUMBER", "UNION ALL", "CTE"],
    prompt:
      "Ten straight wins is a run people remember. Using mlb_games, find every team's longest 2025 winning streak and keep the ones that reached 10.",
    returns: "team, longest_streak — longest first, then team A–Z.",
    tables: ["mlb_games"],
    expected: `WITH g AS (
  SELECT home_team AS team, game_date, game_id, home_runs > away_runs AS won FROM mlb_games WHERE season = 2025
  UNION ALL
  SELECT away_team, game_date, game_id, away_runs > home_runs FROM mlb_games WHERE season = 2025
),
s AS (
  SELECT team, won,
         ROW_NUMBER() OVER (PARTITION BY team ORDER BY game_date, game_id)
       - ROW_NUMBER() OVER (PARTITION BY team, won ORDER BY game_date, game_id) AS grp
  FROM g
),
streaks AS (
  SELECT team, COUNT(*) AS streak FROM s WHERE won = 1 GROUP BY team, grp
)
SELECT team, MAX(streak) AS longest_streak
FROM streaks
GROUP BY team
HAVING MAX(streak) >= 10
ORDER BY longest_streak DESC, team;`,
    orderMatters: true,
    hint: "Unpivot to one row per team per game first. Then the two-ROW_NUMBER trick finds each run of wins, and MAX picks each team's longest.",
    explain:
      "A team can have several 10-game streaks. Grouping twice (streaks, then each team's longest) is what keeps a team to one row.",
    art: "win-streak",
    added: ADDED,
  },

  // ── Basketball · easy ────────────────────────────────────────
  {
    id: "nba-fifty-piece",
    title: "Fifty Piece",
    ask: "List every 2025-26 regular-season game in which a player scored 50 or more points.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY"],
    prompt: "Fifty points in a game is a fifty piece. nba_box_scores has one row per player per 2025-26 game. Find them all.",
    returns: "player, game_date, opponent, points — most points first, then game_date.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, game_date, opponent, points
FROM nba_box_scores
WHERE points >= 50
ORDER BY points DESC, game_date;`,
    orderMatters: true,
    hint: "Each row is one player in one game: filter on points.",
    explain: "Several games tie on 55, so the second sort key is what makes the order the same every time you run it.",
    art: "fifty-piece",
    added: ADDED,
  },
  {
    id: "nba-triple-double-watch",
    title: "Triple-Double Watch",
    ask: "Find the three players with the most 2025-26 triple-doubles (10+ points, rebounds and assists in a game).",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "GROUP BY", "COUNT", "LIMIT"],
    prompt:
      "A triple-double is double figures in three stats in one game. Using points, rebounds and assists, who racked up the most in 2025-26?",
    returns: "player, triple_doubles — most first, then player A–Z. Three rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, COUNT(*) AS triple_doubles
FROM nba_box_scores
WHERE points >= 10 AND rebounds >= 10 AND assists >= 10
GROUP BY player_id, player
ORDER BY triple_doubles DESC, player
LIMIT 3;`,
    orderMatters: true,
    hint: "Filter to triple-double games with three conditions joined by AND, then count per player.",
    explain: "Second and third place tie, so the tie-break (player A–Z) decides their order. Without it, LIMIT 3 could hand back either one first.",
    art: "triple-double-watch",
    added: ADDED,
  },
  {
    id: "nba-home-court",
    title: "Home Court",
    ask: "For each season, count regular-season home wins and road wins.",
    difficulty: "easy",
    lang: "sql",
    tags: ["SUM", "GROUP BY", "WHERE"],
    prompt:
      "Is home court worth anything? nba_games has three seasons of games. Leave out the play-in, the playoffs and the NBA Cup final and count how often the home team won and how often the road team did.",
    returns: "season, home_wins, road_wins — oldest season first.",
    tables: ["nba_games"],
    expected: `SELECT season,
       SUM(home_score > away_score) AS home_wins,
       SUM(away_score > home_score) AS road_wins
FROM nba_games
WHERE game_type = 'regular'
GROUP BY season
ORDER BY season;`,
    orderMatters: true,
    hint: "game_type = 'regular' keeps the regular season. A comparison inside SUM counts the rows where it's true.",
    explain:
      "Seasons are text like '2025-26', and they still sort correctly because every one has the same shape. Basketball has no ties, so the two columns add up to every game.",
    art: "home-court",
    added: ADDED,
  },
  {
    id: "nba-blowout",
    title: "Blowout",
    ask: "Find the five most lopsided 2025-26 regular-season games by final margin.",
    difficulty: "easy",
    lang: "sql",
    tags: ["ABS", "ORDER BY", "LIMIT"],
    prompt: "Some nights it's over by halftime. Find the five biggest regular-season beatings of 2025-26.",
    returns: "game_date, away_team, home_team, away_score, home_score, margin — biggest margin first, then game_date. Five rows.",
    tables: ["nba_games"],
    expected: `SELECT game_date, away_team, home_team, away_score, home_score,
       ABS(home_score - away_score) AS margin
FROM nba_games
WHERE season = '2025-26' AND game_type = 'regular'
ORDER BY margin DESC, game_date
LIMIT 5;`,
    orderMatters: true,
    hint: "home_score - away_score is negative when the road team won big. ABS makes it a size.",
    explain: "Without ABS, every road blowout sorts to the bottom as a big negative number. Two games tie at 54, so game_date breaks the tie.",
    art: "blowout",
    added: ADDED,
  },
  {
    id: "nba-iron-man",
    title: "Iron Man",
    ask: "Find the five players who played the most total minutes in the 2025-26 regular season.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt: "Coaches rest stars now. Who logged the most minutes in 2025-26 anyway?",
    returns: "player, minutes — most first. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, SUM(minutes) AS minutes
FROM nba_box_scores
GROUP BY player_id, player
ORDER BY minutes DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Add each player's minutes across all his games.",
    explain: "Group by player_id too: an id is what makes a player one person, and it costs nothing to include.",
    art: "iron-man",
    added: ADDED,
  },
  {
    id: "nba-christmas-day",
    title: "Christmas Day",
    ask: "List the 2025-26 Christmas Day games with both scores.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "LIKE", "Dates"],
    prompt:
      "Christmas belongs to the NBA. game_date is text like '2025-12-25'. Pull the 2025-26 Christmas games.",
    returns: "away_team, home_team, away_score, home_score — by home_team A–Z.",
    tables: ["nba_games"],
    expected: `SELECT away_team, home_team, away_score, home_score
FROM nba_games
WHERE season = '2025-26' AND game_date LIKE '%-12-25'
ORDER BY home_team;`,
    orderMatters: true,
    hint: "LIKE with % matches any start: '%-12-25' is every date that ends on December 25.",
    explain: "Dates stored as YYYY-MM-DD text can be matched with LIKE, or compared directly: game_date = '2025-12-25' works too.",
    art: "christmas-ornament",
    added: ADDED,
  },

  // ── Basketball · medium ──────────────────────────────────────
  {
    id: "nba-scoring-title",
    title: "Scoring Title",
    ask: "Find the 2025-26 top three in points per game among players with at least 65 games.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "AVG", "ROUND"],
    prompt:
      "The league's awards need 65 games played. Rank the 2025-26 scorers by points per game, only counting players who reached 65.",
    returns: "player, games, ppg (rounded to 1 decimal) — best ppg first. Three rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, COUNT(*) AS games, ROUND(AVG(points), 1) AS ppg
FROM nba_box_scores
GROUP BY player_id, player
HAVING COUNT(*) >= 65
ORDER BY ppg DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "A game he sat out isn't in the table, so COUNT(*) per player is games played.",
    explain:
      "Missing games are missing rows, not zeros, which is why AVG(points) here is points per game played. The 65-game rule has to be HAVING: it's about the group, not a row.",
    art: "scoring-title",
    added: ADDED,
  },
  {
    id: "nba-splash-zone",
    title: "Splash Zone",
    ask: "Find the five best three-point shooters of 2025-26 by percentage, among players with 300+ attempts.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND", "Integer division"],
    prompt:
      "Anyone can shoot 60% on five threes. Among players who tried at least 300 (fg3a) in 2025-26, who made the highest share (fg3m ÷ fg3a)?",
    returns: "player, attempts, three_pct (a percentage, rounded to 1 decimal) — best first. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, SUM(fg3a) AS attempts, ROUND(100.0 * SUM(fg3m) / SUM(fg3a), 1) AS three_pct
FROM nba_box_scores
GROUP BY player_id, player
HAVING SUM(fg3a) >= 300
ORDER BY three_pct DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Sum makes and attempts over the season, then divide. 100.0 keeps it from rounding down to 0.",
    explain: "A percentage is season makes over season attempts. Averaging each game's percentage would let a 1-for-1 night count as much as a 6-for-14 one.",
    art: "splash-zone",
    added: ADDED,
  },
  {
    id: "nba-double-double-machine",
    title: "Double-Double Machine",
    ask: "Find the five players with the most 2025-26 double-doubles (10+ in at least two of points, rebounds, assists, steals, blocks).",
    difficulty: "medium",
    lang: "sql",
    tags: ["SUM", "Conditional aggregation", "GROUP BY"],
    prompt:
      "A double-double is double figures in any two of points, rebounds, assists, steals and blocks. Count every player's 2025-26 double-doubles.",
    returns: "player, double_doubles — most first, then player A–Z. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player,
       SUM((points >= 10) + (rebounds >= 10) + (assists >= 10) + (steals >= 10) + (blocks >= 10) >= 2) AS double_doubles
FROM nba_box_scores
GROUP BY player_id, player
ORDER BY double_doubles DESC, player
LIMIT 5;`,
    orderMatters: true,
    hint: "Each comparison is 1 or 0, so adding five of them counts how many stats hit 10 in that game.",
    explain:
      "Adding booleans counts how many conditions hold, which beats writing out every pair with OR. In a database without boolean arithmetic, wrap each one in CASE WHEN … THEN 1 ELSE 0 END.",
    art: "double-double-machine",
    added: ADDED,
  },
  {
    id: "nba-bench-mob",
    title: "Bench Mob",
    ask: "Find the three teams whose bench (non-starters) scored the most points per game in 2025-26.",
    difficulty: "medium",
    lang: "sql",
    tags: ["WHERE", "COUNT DISTINCT", "GROUP BY"],
    prompt:
      "starter is 1 for the five who started. Which teams got the most scoring from everyone else in 2025-26, per game?",
    returns: "team, bench_ppg (rounded to 1 decimal) — most first. Three rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT team, ROUND(1.0 * SUM(points) / COUNT(DISTINCT game_id), 1) AS bench_ppg
FROM nba_box_scores
WHERE starter = 0
GROUP BY team
ORDER BY bench_ppg DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "AVG(points) here would be per bench player, not per game. Divide the team's bench total by its number of games.",
    explain: "The grain decides the denominator: rows are player-games, so per game needs COUNT(DISTINCT game_id), not COUNT(*).",
    art: "bench-mob",
    added: ADDED,
  },
  {
    id: "nba-position-cleanup",
    title: "Position Cleanup",
    ask: "Count players by position, folding PG and SG into G and SF and PF into F.",
    difficulty: "medium",
    lang: "sql",
    tags: ["CASE", "GROUP BY", "Data quality"],
    prompt:
      "nba_players mostly lists G, F and C, but a few rows came through as PG, SF or PF. Clean them into the three groups and count the players in each.",
    returns: "position, players — most first.",
    tables: ["nba_players"],
    expected: `SELECT CASE
         WHEN position IN ('PG', 'SG') THEN 'G'
         WHEN position IN ('SF', 'PF') THEN 'F'
         ELSE position
       END AS position,
       COUNT(*) AS players
FROM nba_players
GROUP BY 1
ORDER BY players DESC;`,
    orderMatters: true,
    hint: "Build the cleaned position with CASE, then GROUP BY that expression (or its position in the SELECT list).",
    explain:
      "Real data comes in messy, and a CASE that maps the stragglers is the usual fix. Group by the cleaned value, not the raw column, or the stragglers stay in their own tiny groups.",
    art: "position-cleanup",
    added: ADDED,
  },
  {
    id: "nba-road-warriors",
    title: "Road Warriors",
    ask: "Find the three teams with the most road wins in the 2025-26 regular season.",
    difficulty: "medium",
    lang: "sql",
    tags: ["WHERE", "SUM", "GROUP BY"],
    prompt: "Winning away is the hard part. Which teams won the most regular-season road games in 2025-26?",
    returns: "team, road_wins — most first, then team A–Z. Three rows.",
    tables: ["nba_games"],
    expected: `SELECT away_team AS team, SUM(away_score > home_score) AS road_wins
FROM nba_games
WHERE season = '2025-26' AND game_type = 'regular'
GROUP BY away_team
ORDER BY road_wins DESC, team
LIMIT 3;`,
    orderMatters: true,
    hint: "A road win is a row where the away team outscored the home team.",
    explain: "The top two tie, so team A–Z sets their order. Keep game_type = 'regular': the NBA Cup final was played on a neutral floor and doesn't count.",
    art: "road-warriors",
    added: ADDED,
  },

  // ── Basketball · hard ────────────────────────────────────────
  {
    id: "nba-standings",
    title: "Standings",
    ask: "Build the 2025-26 regular-season standings (the NBA Cup final doesn't count) and show the top five.",
    difficulty: "hard",
    lang: "sql",
    tags: ["UNION ALL", "CTE", "GROUP BY"],
    prompt:
      "Each game in nba_games has a home team and an away team, so a team's record is spread across two columns. The NBA Cup final is filed in December alongside regular-season games, but it doesn't count in the standings: game_type marks it 'cup-final'. Build every team's record and show the top five.",
    returns: "team, wins, losses — most wins first, then team A–Z. Five rows.",
    tables: ["nba_games"],
    expected: `WITH g AS (
  SELECT home_team AS team, home_score > away_score AS won
  FROM nba_games WHERE season = '2025-26' AND game_type = 'regular'
  UNION ALL
  SELECT away_team, away_score > home_score
  FROM nba_games WHERE season = '2025-26' AND game_type = 'regular'
)
SELECT team, SUM(won) AS wins, COUNT(*) - SUM(won) AS losses
FROM g
GROUP BY team
ORDER BY wins DESC, team
LIMIT 5;`,
    orderMatters: true,
    hint: "Turn each game into two rows, one per team, then add up wins. Every team should come out at 82 games.",
    explain:
      "Count the Cup final and the Spurs come out 62–21, an 83-game season that doesn't exist. Checking that every team has exactly 82 games is how you'd catch it on a real job.",
    art: "standings",
    added: ADDED,
  },
  {
    id: "nba-heat-check",
    title: "Heat Check",
    ask: "Find each player's longest run of consecutive 30-point games in 2025-26 and show the top three.",
    difficulty: "hard",
    lang: "sql",
    tags: ["Gaps and islands", "ROW_NUMBER", "CTE"],
    prompt:
      "A heater is 30 points night after night. Counting only the games a player played, find each player's longest run of straight 30-point games in 2025-26.",
    returns: "player, longest_run — longest first, then player A–Z. Three rows.",
    tables: ["nba_box_scores"],
    expected: `WITH g AS (
  SELECT player_id, player, points,
         ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY game_date) AS n
  FROM nba_box_scores
),
hot AS (
  SELECT player_id, player, n - ROW_NUMBER() OVER (PARTITION BY player_id ORDER BY n) AS grp
  FROM g
  WHERE points >= 30
),
runs AS (
  SELECT player_id, player, COUNT(*) AS games FROM hot GROUP BY player_id, player, grp
)
SELECT player, MAX(games) AS longest_run
FROM runs
GROUP BY player_id, player
ORDER BY longest_run DESC, player
LIMIT 3;`,
    orderMatters: true,
    hint: "Number every game a player played, then number only his 30-point games. The difference is constant across a run.",
    explain:
      "Gaps and islands again: one run per (player, difference). A player can have several runs, so take MAX per player at the end, or he shows up three times.",
    art: "heat-check",
    added: ADDED,
  },
  {
    id: "nba-second-night",
    title: "Second Night",
    ask: "Compare 2025-26 win rates on the second night of a back-to-back against games with rest.",
    difficulty: "hard",
    lang: "sql",
    tags: ["LAG", "Dates", "UNION ALL", "CTE"],
    prompt:
      "Teams say the second night of a back-to-back is the hardest game on the schedule. Using the 2025-26 regular season, call a team's game 'second night' if it played the day before, and 'rested' otherwise (skip each team's first game, which has no game before it). How often did teams win in each?",
    returns: "situation ('second night' or 'rested'), games, win_pct (rounded to 1 decimal) — second night first.",
    tables: ["nba_games"],
    expected: `WITH tg AS (
  SELECT home_team AS team, game_date, home_score > away_score AS won
  FROM nba_games WHERE season = '2025-26' AND game_type = 'regular'
  UNION ALL
  SELECT away_team, game_date, away_score > home_score
  FROM nba_games WHERE season = '2025-26' AND game_type = 'regular'
),
d AS (
  SELECT team, won,
         julianday(game_date) - julianday(LAG(game_date) OVER (PARTITION BY team ORDER BY game_date)) AS rest
  FROM tg
)
SELECT CASE WHEN rest = 1 THEN 'second night' ELSE 'rested' END AS situation,
       COUNT(*) AS games,
       ROUND(100.0 * SUM(won) / COUNT(*), 1) AS win_pct
FROM d
WHERE rest IS NOT NULL
GROUP BY situation
ORDER BY situation DESC;`,
    orderMatters: true,
    hint: "LAG(game_date) gives each team's previous game date. julianday turns dates into day numbers you can subtract.",
    explain:
      "LAG looks back one row within the team's own schedule, which is why the PARTITION BY matters: without it you'd measure rest from another team's game. Both sides of a game play the same night, so both counts come from the same team-games.",
    art: "second-night",
    added: ADDED,
  },

  // ── Batch 2 (2026-12-06): ten more a sport, so the dailies run longer ──

  // Baseball · easy
  {
    id: "mlb-closer",
    title: "Closer",
    ask: "Find the three pitchers with the most saves in 2025.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "Your fantasy league counts saves, and you need a closer before the waiver run. save is 1 in mlb_pitching on a game a pitcher closed out. Who closed the most games in 2025?",
    returns: "player, saves — most first. Three rows.",
    tables: ["mlb_pitching"],
    expected: `SELECT player, SUM(save) AS saves
FROM mlb_pitching
GROUP BY player_id, player
ORDER BY saves DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "save is a 0 or a 1 on each game, so SUM counts the games he saved.",
    explain:
      "Summing a 0/1 column is counting the rows where it's 1. It's the same trick as COUNT with a WHERE, but it keeps every pitcher in the group.",
    art: "closer",
    added: ADDED_2,
  },
  {
    id: "mlb-workhorse",
    title: "Workhorse",
    ask: "Find the three pitchers who threw the most innings in 2025.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ROUND", "Integer division"],
    prompt:
      "A starter who eats innings saves his bullpen. mlb_pitching counts outs, not innings, and three outs make an inning. Who carried the biggest load in 2025?",
    returns: "player, innings (outs ÷ 3, rounded to 1 decimal) — most first. Three rows.",
    tables: ["mlb_pitching"],
    expected: `SELECT player, ROUND(SUM(outs) / 3.0, 1) AS innings
FROM mlb_pitching
GROUP BY player_id, player
ORDER BY innings DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "Add up outs per pitcher, then divide by 3.0, not 3.",
    explain:
      "Divide by 3 and SQLite does whole-number division, so 616 outs would come out as 205 innings, not 205.3. Box scores write it 205.1 (one out past 205), which is a baseball habit, not arithmetic.",
    art: "workhorse",
    added: ADDED_2,
  },
  {
    id: "mlb-quality-start",
    title: "Quality Start",
    ask: "Find the six pitchers with the most quality starts in 2025 (a start of 6+ innings and 3 or fewer earned runs).",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "COUNT", "GROUP BY", "LIMIT"],
    prompt:
      "Plenty of fantasy leagues score quality starts instead of wins: the pitcher started, got at least 18 outs and allowed 3 earned runs or fewer. Who piled them up in 2025?",
    returns: "player, quality_starts — most first, then player A–Z. Six rows.",
    tables: ["mlb_pitching"],
    expected: `SELECT player, COUNT(*) AS quality_starts
FROM mlb_pitching
WHERE started = 1 AND outs >= 18 AND er <= 3
GROUP BY player_id, player
ORDER BY quality_starts DESC, player
LIMIT 6;`,
    orderMatters: true,
    hint: "Three conditions in the WHERE, then count what's left per pitcher.",
    explain:
      "Six innings is 18 outs, so the filter is on outs. Three pitchers tie at the top, which is why the tie-break on player is in the ORDER BY.",
    art: "quality-start",
    added: ADDED_2,
  },
  {
    id: "mlb-hit-for-the-cycle",
    title: "Hit for the Cycle",
    ask: "List every 2025 game in which a batter hit a single, a double, a triple and a home run.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY"],
    prompt:
      "The cycle is one of baseball's rarest nights: a single, a double, a triple and a home run in one game. mlb_batting has doubles, triples and hr, but no singles column. A single is any hit that isn't one of the other three.",
    returns: "player, game_date, opponent, h — by game_date.",
    tables: ["mlb_batting"],
    expected: `SELECT player, game_date, opponent, h
FROM mlb_batting
WHERE doubles >= 1 AND triples >= 1 AND hr >= 1
  AND h - doubles - triples - hr >= 1
ORDER BY game_date;`,
    orderMatters: true,
    hint: "Singles = h − doubles − triples − hr. You can do that arithmetic right in the WHERE.",
    explain:
      "A column you need often isn't stored, but you can build it from the ones that are. Write it out in the WHERE and the database works it out per row.",
    art: "hit-for-the-cycle",
    added: ADDED_2,
  },
  {
    id: "mlb-marathon",
    title: "Marathon",
    ask: "Find the three longest 2025 games by time.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY", "LIMIT"],
    prompt:
      "Since the pitch clock, a four-hour game is rare. minutes in mlb_games is how long a game lasted. Which 2025 games ran longest, and how many innings did they need?",
    returns: "game_date, away_team, home_team, innings, minutes — longest first. Three rows.",
    tables: ["mlb_games"],
    expected: `SELECT game_date, away_team, home_team, innings, minutes
FROM mlb_games
WHERE season = 2025
ORDER BY minutes DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "Filter to 2025, sort by minutes from the top, keep three.",
    explain: "All three went to extras. Showing innings beside minutes is what tells you why they ran long.",
    art: "marathon",
    added: ADDED_2,
  },
  {
    id: "mlb-pitch-clock",
    title: "Pitch Clock",
    ask: "Find the average game length in minutes for each season.",
    difficulty: "easy",
    lang: "sql",
    tags: ["AVG", "ROUND", "GROUP BY"],
    prompt:
      "Your dad swears baseball games still drag on. mlb_games has every regular-season game from 2023 to 2025, and minutes is how long it lasted. Return each season's average as avg_minutes, rounded to one decimal, oldest season first.",
    returns: "season, avg_minutes (rounded to 1 decimal) — oldest season first.",
    tables: ["mlb_games"],
    expected: `SELECT season, ROUND(AVG(minutes), 1) AS avg_minutes
FROM mlb_games
GROUP BY season
ORDER BY season;`,
    orderMatters: true,
    hint: "One row per season: GROUP BY season, then AVG(minutes).",
    explain:
      "All three seasons sit around two hours forty, because the pitch clock arrived in 2023. To see what it changed you'd need 2022, which isn't in this table: a trend needs a before.",
    art: "pitch-clock",
    added: ADDED_2,
  },

  // Baseball · medium
  {
    id: "mlb-shutout",
    title: "Shutout",
    ask: "Find the five teams that shut out their opponent most often in 2025.",
    difficulty: "medium",
    lang: "sql",
    tags: ["UNION ALL", "CTE", "GROUP BY"],
    prompt:
      "A shutout is a game where your team's pitchers allow zero runs. In mlb_games a team can be home or away, so the team that did the shutting out sits in a different column depending on which. Which staffs did it most in 2025?",
    returns: "team, shutouts — most first, then team A–Z. Five rows.",
    tables: ["mlb_games"],
    expected: `WITH s AS (
  SELECT home_team AS team FROM mlb_games WHERE season = 2025 AND away_runs = 0
  UNION ALL
  SELECT away_team FROM mlb_games WHERE season = 2025 AND home_runs = 0
)
SELECT team, COUNT(*) AS shutouts
FROM s
GROUP BY team
ORDER BY shutouts DESC, team
LIMIT 5;`,
    orderMatters: true,
    hint: "When the away team scored 0, the home team threw the shutout, and the other way round. Stack the two lists, then count.",
    explain:
      "A games table has one row per game, but the question is per team. UNION ALL turns it into one row per team-game, and from there it's a plain GROUP BY. UNION without ALL would drop repeats.",
    art: "shutout",
    added: ADDED_2,
  },
  {
    id: "mlb-plate-discipline",
    title: "Plate Discipline",
    ask: "Find every 2025 hitter with 400+ plate appearances who drew more walks than strikeouts.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "SUM"],
    prompt:
      "Strikeouts are everywhere now. A hitter who walks more often than he strikes out is close to extinct. Among everyone with at least 400 plate appearances (pa) in 2025, who managed it?",
    returns: "player, walks, strikeouts — biggest gap (walks − strikeouts) first.",
    tables: ["mlb_batting"],
    expected: `SELECT player, SUM(bb) AS walks, SUM(so) AS strikeouts
FROM mlb_batting
GROUP BY player_id, player
HAVING SUM(pa) >= 400 AND SUM(bb) > SUM(so)
ORDER BY walks - strikeouts DESC;`,
    orderMatters: true,
    hint: "Both conditions are about season totals, so both go in HAVING.",
    explain:
      "HAVING can hold as many conditions as WHERE can. Anything about a sum belongs there, because the sum doesn't exist until the group does.",
    art: "plate-discipline",
    added: ADDED_2,
  },
  {
    id: "mlb-raw-power",
    title: "Raw Power",
    ask: "Find the five 2025 hitters with the highest isolated power (extra bases per at-bat) among those with 400+ at-bats.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND", "Integer division"],
    prompt:
      "Isolated power counts only the extra bases: a double is worth 1, a triple 2, a home run 3, divided by at-bats (ab). It strips out singles to show who really drives the ball. Among hitters with at least 400 at-bats in 2025, who had the most?",
    returns: "player, iso (rounded to 3 decimals) — highest first. Five rows.",
    tables: ["mlb_batting"],
    expected: `SELECT player,
       ROUND(1.0 * (SUM(doubles) + 2 * SUM(triples) + 3 * SUM(hr)) / SUM(ab), 3) AS iso
FROM mlb_batting
GROUP BY player_id, player
HAVING SUM(ab) >= 400
ORDER BY iso DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Weight each kind of extra-base hit, add them up, then divide by at-bats. Multiply by 1.0 first.",
    explain:
      "Build the season totals first and divide once. Averaging each game's figure would let a 1-for-1 night count as much as a 4-for-5 one.",
    art: "raw-power",
    added: ADDED_2,
  },
  {
    id: "mlb-dog-days",
    title: "Dog Days",
    ask: "Count the home runs hit in each calendar month of 2025.",
    difficulty: "medium",
    lang: "sql",
    tags: ["Dates", "strftime", "GROUP BY", "SUM"],
    prompt:
      "The dog days of summer are supposed to be when the ball flies. Every 2025 game is in mlb_batting with a game_date. Use strftime('%m', game_date) to get the month and see which one had the most home runs.",
    returns: "month (as '03', '04' …), home_runs — in calendar order.",
    tables: ["mlb_batting"],
    expected: `SELECT strftime('%m', game_date) AS month, SUM(hr) AS home_runs
FROM mlb_batting
GROUP BY month
ORDER BY month;`,
    orderMatters: true,
    hint: "Group by the month you pull out of game_date, then sum hr.",
    explain:
      "March only has a few days of games, so it looks tiny next to the rest. A month's total depends on how many games it held: for a fair comparison you'd divide by games.",
    art: "dog-days",
    added: ADDED_2,
  },

  // Baseball · hard
  {
    id: "mlb-team-slugger",
    title: "Team Slugger",
    ask: "For every team, find the player who hit the most home runs for that team in 2025, keeping ties.",
    difficulty: "hard",
    lang: "sql",
    tags: ["RANK", "Window functions", "CTE"],
    prompt:
      "Your league wants one power bat from every club for a draft cheat sheet. Count only the homers a player hit for that team (a traded player is split between his teams), and if two players tie for a team's lead, keep both.",
    returns: "team, player, hr — by team A–Z, then player A–Z.",
    tables: ["mlb_batting"],
    expected: `WITH t AS (
  SELECT team, player_id, player, SUM(hr) AS hr
  FROM mlb_batting
  GROUP BY team, player_id, player
),
r AS (
  SELECT *, RANK() OVER (PARTITION BY team ORDER BY hr DESC) AS rk
  FROM t
)
SELECT team, player, hr
FROM r
WHERE rk = 1
ORDER BY team, player;`,
    orderMatters: true,
    hint: "Total by team and player first. Then RANK within each team and keep rank 1.",
    explain:
      "RANK gives tied players the same number, so a team with three players on 17 keeps all three. ROW_NUMBER would quietly pick one of them, and which one could change from run to run.",
    art: "team-slugger",
    added: ADDED_2,
  },

  // Basketball · easy
  {
    id: "nba-rim-protector",
    title: "Rim Protector",
    ask: "Find the three players with the most blocks in 2025-26.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "Your fantasy basketball league is short on blocks, and the trade deadline is tonight. nba_box_scores has one row per player per game. Who swatted the most shots in 2025-26?",
    returns: "player, blocks — most first. Three rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, SUM(blocks) AS blocks
FROM nba_box_scores
GROUP BY player_id, player
ORDER BY blocks DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "GROUP BY the player, SUM(blocks), sort from the top.",
    explain: "It's the same leaderboard query as points or rebounds. Learn it once and every counting stat is a one-word change.",
    art: "rim-protector",
    added: ADDED_2,
  },
  {
    id: "nba-pickpocket",
    title: "Pickpocket",
    ask: "Find the three players with the most steals in 2025-26.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "Steals win fantasy categories nobody else is paying attention to. Find the 2025-26 leaders in nba_box_scores.",
    returns: "player, steals — most first. Three rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, SUM(steals) AS steals
FROM nba_box_scores
GROUP BY player_id, player
ORDER BY steals DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "Add up steals per player and keep the top three.",
    explain: "The top two are one steal apart over a whole season. Totals hide how close a race is, so look at the gaps before you call it.",
    art: "pickpocket",
    added: ADDED_2,
  },
  {
    id: "nba-dime-night",
    title: "Dime Night",
    ask: "Find the five biggest single-game assist totals of 2025-26.",
    difficulty: "easy",
    lang: "sql",
    tags: ["ORDER BY", "LIMIT"],
    prompt:
      "An assist is a dime, and twenty in one night is a feast. Each row of nba_box_scores is one player's game. Find the five biggest passing nights of 2025-26.",
    returns: "player, game_date, opponent, assists — most first, then game_date, then player A–Z. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, game_date, opponent, assists
FROM nba_box_scores
ORDER BY assists DESC, game_date, player
LIMIT 5;`,
    orderMatters: true,
    hint: "One row is already one game, so no GROUP BY: just sort and cut.",
    explain:
      "Three games tie on 19, and two of them are on the same night. Each tie-break in the ORDER BY settles one level of tie, which is why it needs both game_date and player.",
    art: "dime-night",
    added: ADDED_2,
  },
  {
    id: "nba-shootout",
    title: "Shootout",
    ask: "Find the five 2025-26 regular-season games with the most combined points.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY", "LIMIT"],
    prompt:
      "Nobody played defence and everyone in the arena loved it. nba_games has both teams' scores. Add them together and find the five highest-scoring regular-season games of 2025-26.",
    returns: "game_date, away_team, home_team, total_points — highest first. Five rows.",
    tables: ["nba_games"],
    expected: `SELECT game_date, away_team, home_team, away_score + home_score AS total_points
FROM nba_games
WHERE season = '2025-26' AND game_type = 'regular'
ORDER BY total_points DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "You can add two columns in the SELECT and then sort by that new column.",
    explain:
      "One team is in three of the five. A sum of both scores rewards a team whose defence gives up as many points as its offence scores.",
    art: "shootout",
    added: ADDED_2,
  },
  {
    id: "nba-charity-stripe",
    title: "Charity Stripe",
    ask: "Find the five players who attempted the most free throws in 2025-26, with how many they made.",
    difficulty: "easy",
    lang: "sql",
    tags: ["GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "The free-throw line is the charity stripe, and the best scorers live on it. Using fta (attempts) and ftm (makes), who went to the line most in 2025-26?",
    returns: "player, made, attempts — most attempts first. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, SUM(ftm) AS made, SUM(fta) AS attempts
FROM nba_box_scores
GROUP BY player_id, player
ORDER BY attempts DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Two sums in the same SELECT, sorted by attempts.",
    explain: "You can sort by any column you return, not just the first. Here made is shown, but attempts decides the order.",
    art: "charity-stripe",
    added: ADDED_2,
  },
  {
    id: "nba-forty-burger",
    title: "Forty Burger",
    ask: "Count the 2025-26 games in which a player scored 40 or more, and how many of them his team won.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "COUNT", "SUM"],
    prompt:
      "Forty points in one night is a forty burger. Does dropping one mean your team wins? In nba_box_scores, won is 1 if the player's team won that game.",
    returns: "games, wins — one row.",
    tables: ["nba_box_scores"],
    expected: `SELECT COUNT(*) AS games, SUM(won) AS wins
FROM nba_box_scores
WHERE points >= 40;`,
    orderMatters: true,
    hint: "Filter to the 40-point games. COUNT them, and SUM won to count the wins.",
    explain:
      "An aggregate with no GROUP BY makes one row from the whole table. Summing a 0/1 column counts its 1s, so this answers how often a forty burger came with a win.",
    art: "forty-burger",
    added: ADDED_2,
  },

  // Basketball · medium
  {
    id: "nba-true-shooting",
    title: "True Shooting",
    ask: "Find the five most efficient scorers of 2025-26 by true shooting percentage, among players with 800+ field-goal attempts.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND", "Integer division"],
    prompt:
      "Field-goal percentage ignores threes and free throws. True shooting counts them all: points ÷ (2 × (fga + 0.44 × fta)). Among players with at least 800 field-goal attempts in 2025-26, who scored most efficiently?",
    returns: "player, ts_pct (a percentage, rounded to 1 decimal) — best first. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player,
       ROUND(100.0 * SUM(points) / (2 * (SUM(fga) + 0.44 * SUM(fta))), 1) AS ts_pct
FROM nba_box_scores
GROUP BY player_id, player
HAVING SUM(fga) >= 800
ORDER BY ts_pct DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Season totals first, then the formula. 100.0 turns it into a percentage and keeps the division decimal.",
    explain:
      "The 0.44 is there because not every free throw is a full possession (and-ones, technicals). A formula from a stats site goes straight into SQL; just total the columns before you divide.",
    art: "true-shooting",
    added: ADDED_2,
  },
  {
    id: "nba-plus-minus",
    title: "Plus-Minus",
    ask: "Find the five 2025-26 players with the best average plus-minus among those with 50+ games.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "AVG", "ROUND"],
    prompt:
      "plus_minus is how many points a player's team outscored the other team by while he was on the floor. Over a season it's a rough read on who makes winning happen. Among players with at least 50 games, who had the best average?",
    returns: "player, games, avg_plus_minus (rounded to 1 decimal) — best first. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, COUNT(*) AS games, ROUND(AVG(plus_minus), 1) AS avg_plus_minus
FROM nba_box_scores
GROUP BY player_id, player
HAVING COUNT(*) >= 50
ORDER BY avg_plus_minus DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "AVG per player, with the 50-game rule in HAVING.",
    explain:
      "Plus-minus credits whoever was on the floor, so a good player on a great team looks better than he is. Read it as a clue, not a verdict.",
    art: "plus-minus",
    added: ADDED_2,
  },
  {
    id: "nba-ball-security",
    title: "Ball Security",
    ask: "Find the five best assist-to-turnover ratios of 2025-26 among players with 400+ assists.",
    difficulty: "medium",
    lang: "sql",
    tags: ["GROUP BY", "HAVING", "ROUND", "Integer division"],
    prompt:
      "A point guard is judged on assists, but every pass he throws away is a wasted possession. Among players with at least 400 assists in 2025-26, who created the most for every turnover?",
    returns: "player, assists, turnovers, ast_to (rounded to 2 decimals) — best first. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, SUM(assists) AS assists, SUM(turnovers) AS turnovers,
       ROUND(1.0 * SUM(assists) / SUM(turnovers), 2) AS ast_to
FROM nba_box_scores
GROUP BY player_id, player
HAVING SUM(assists) >= 400
ORDER BY ast_to DESC
LIMIT 5;`,
    orderMatters: true,
    hint: "Total both, divide, and multiply by 1.0 so it isn't whole-number division.",
    explain:
      "Without 1.0, SQLite divides whole numbers and 453 ÷ 108 comes out as 4, flat. A ratio needs a decimal somewhere in the division.",
    art: "ball-security",
    added: ADDED_2,
  },
  {
    id: "nba-sixth-man",
    title: "Sixth Man",
    ask: "Find the three highest-scoring bench players of 2025-26 by points per game off the bench, with 40+ bench games.",
    difficulty: "medium",
    lang: "sql",
    tags: ["WHERE", "GROUP BY", "HAVING", "AVG"],
    prompt:
      "The Sixth Man award goes to the best player who comes off the bench. starter is 0 on a game a player didn't start. Counting only those games, and only players with at least 40 of them, who scored the most per game in 2025-26?",
    returns: "player, games, ppg (rounded to 1 decimal) — best first. Three rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, COUNT(*) AS games, ROUND(AVG(points), 1) AS ppg
FROM nba_box_scores
WHERE starter = 0
GROUP BY player_id, player
HAVING COUNT(*) >= 40
ORDER BY ppg DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "WHERE keeps the bench games; HAVING keeps the players with enough of them.",
    explain:
      "WHERE filters rows before they're grouped, HAVING filters groups after. This question needs both: one about a game, one about a season.",
    art: "sixth-man",
    added: ADDED_2,
  },

  // Basketball · hard
  {
    id: "nba-franchise-player",
    title: "Franchise Player",
    ask: "For every team, find the player who scored the most points for that team in 2025-26.",
    difficulty: "hard",
    lang: "sql",
    tags: ["RANK", "Window functions", "CTE"],
    prompt:
      "Every team has a face. Count only the points a player scored for that team (a traded player is split between his teams), rank the players within each team, and keep the top one. If two tie, keep both.",
    returns: "team, player, points — by team A–Z, then player A–Z.",
    tables: ["nba_box_scores"],
    expected: `WITH t AS (
  SELECT team, player_id, player, SUM(points) AS points
  FROM nba_box_scores
  GROUP BY team, player_id, player
),
r AS (
  SELECT *, RANK() OVER (PARTITION BY team ORDER BY points DESC) AS rk
  FROM t
)
SELECT team, player, points
FROM r
WHERE rk = 1
ORDER BY team, player;`,
    orderMatters: true,
    hint: "Totals per team and player, then RANK() OVER (PARTITION BY team …), then keep rank 1.",
    explain:
      "Top-N per group is one of the most asked interview patterns. PARTITION BY restarts the ranking for every team, so each team gets its own number one.",
    art: "franchise-player",
    added: ADDED_2,
  },
  {
    id: "nba-hot-five",
    title: "Hot Five",
    ask: "Find the three players with the best five-game scoring stretch of 2025-26 (highest average over five straight games played).",
    difficulty: "hard",
    lang: "sql",
    tags: ["Window functions", "Rolling average", "CTE"],
    prompt:
      "Fantasy managers chase hot streaks. For each player, take the average points over every run of five straight games he played, then keep his best one. Skip each player's first four games, which don't have five games behind them yet.",
    returns: "player, best_five (rounded to 1 decimal) — best first. Three rows.",
    tables: ["nba_box_scores"],
    expected: `WITH r AS (
  SELECT player_id, player,
         AVG(points) OVER (PARTITION BY player_id ORDER BY game_date
                           ROWS BETWEEN 4 PRECEDING AND CURRENT ROW) AS avg5,
         COUNT(*) OVER (PARTITION BY player_id ORDER BY game_date
                        ROWS BETWEEN 4 PRECEDING AND CURRENT ROW) AS n
  FROM nba_box_scores
)
SELECT player, ROUND(MAX(avg5), 1) AS best_five
FROM r
WHERE n = 5
GROUP BY player_id, player
ORDER BY best_five DESC
LIMIT 3;`,
    orderMatters: true,
    hint: "AVG(points) OVER (PARTITION BY player_id ORDER BY game_date ROWS BETWEEN 4 PRECEDING AND CURRENT ROW) is a five-game rolling average. Count the rows in the same frame to drop short windows.",
    explain:
      "ROWS counts games, not days, so a stretch with a week off between games still counts as five straight. Without the n = 5 check, a player's first game would be a 'five-game' average of one game.",
    art: "hot-five",
    added: ADDED_2,
  },

  // ── Third batch (2026-12-09) ─────────────────────────────────
  {
    id: "mlb-cold-open",
    title: "Cold Open",
    ask: "Find the five coldest 2025 MLB games by first-pitch temperature.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY", "LIMIT"],
    prompt:
      "Early April baseball in the north is a hand warmer in every pocket. mlb_games has every regular-season game from 2023 to 2025, and temp is the first-pitch temperature in °F. Find 2025's five coldest.",
    returns: "game_date, away_team, home_team, temp — coldest first, then game_date, then home_team A–Z. Five rows.",
    tables: ["mlb_games"],
    expected: `SELECT game_date, away_team, home_team, temp
FROM mlb_games
WHERE season = 2025
ORDER BY temp, game_date, home_team
LIMIT 5;`,
    orderMatters: true,
    hint: "Keep 2025 with WHERE, then sort by temp ascending so the coldest come first.",
    explain:
      "ORDER BY sorts ascending unless you say DESC, so the smallest temperature is first. The table holds three seasons, so without the WHERE the answer could be a 2024 game.",
    art: "cold-open",
    added: ADDED_3,
  },
  {
    id: "mlb-golden-sombrero",
    title: "Golden Sombrero",
    ask: "Find the five 2025 hitters with the most games of four or more strikeouts.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "GROUP BY", "COUNT", "ORDER BY", "LIMIT"],
    prompt:
      "Strike out four times in one game and the dugout hands you the golden sombrero. mlb_batting is one row per player per 2025 game, and so is that game's strikeouts. Who wore it most often?",
    returns: "player, games — most first, then player A–Z. Five rows.",
    tables: ["mlb_batting"],
    expected: `SELECT player, COUNT(*) AS games
FROM mlb_batting
WHERE so >= 4
GROUP BY player_id, player
ORDER BY games DESC, player
LIMIT 5;`,
    orderMatters: true,
    hint: "Filter to the four-strikeout games first with WHERE, then count them per player.",
    explain:
      "WHERE runs before GROUP BY, so COUNT(*) counts only the games that survived the filter. Group by player_id too: a name isn't a unique key in this data.",
    art: "golden-sombrero",
    added: ADDED_3,
  },
  {
    id: "mlb-one-run-wins",
    title: "One-Run Wins",
    ask: "Find the five MLB teams that won the most one-run games in 2025.",
    difficulty: "medium",
    lang: "sql",
    tags: ["CASE", "Subquery", "GROUP BY"],
    prompt:
      "Win a lot of one-run games and people call it clutch; others call it luck. mlb_games has one row per game with home_runs and away_runs (runs scored, not home runs). For 2025, find which teams won the most games decided by exactly one run.",
    returns: "team, one_run_wins — most first, then team A–Z. Five rows.",
    tables: ["mlb_games"],
    expected: `SELECT team, COUNT(*) AS one_run_wins
FROM (
  SELECT CASE WHEN home_runs > away_runs THEN home_team ELSE away_team END AS team
  FROM mlb_games
  WHERE season = 2025
    AND ABS(home_runs - away_runs) = 1
) AS w
GROUP BY team
ORDER BY one_run_wins DESC, team
LIMIT 5;`,
    orderMatters: true,
    hint: "Keep the games with ABS(home_runs - away_runs) = 1, use CASE to name the winner, then count wins per team.",
    explain:
      "The winner lives in one of two columns, so CASE picks the right one for each game before you group. Counting home and away wins separately and adding them works too, it's just longer.",
    art: "one-run-wins",
    added: ADDED_3,
  },
  {
    id: "mlb-leadoff-spark",
    title: "Leadoff Spark",
    ask: "Find the four MLB teams whose leadoff spot scored the most runs in 2025.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "GROUP BY", "SUM", "ORDER BY", "LIMIT"],
    prompt:
      "A leadoff hitter's job is to get on and come around. In mlb_batting, batting_order is a player's spot in the lineup, so 1 is the leadoff spot (a sub who took that spot counts too), and r is runs scored. Add up 2025's runs from the leadoff spot for each team.",
    returns: "team, runs — most first, then team A–Z. Four rows.",
    tables: ["mlb_batting"],
    expected: `SELECT team, SUM(r) AS runs
FROM mlb_batting
WHERE batting_order = 1
GROUP BY team
ORDER BY runs DESC, team
LIMIT 4;`,
    orderMatters: true,
    hint: "WHERE batting_order = 1, then SUM(r) per team.",
    explain:
      "Grouping by team rather than player adds up everyone who batted first for that team, which is what a lineup spot means across a season.",
    art: "leadoff-spark",
    added: ADDED_3,
  },
  {
    id: "nba-perfect-from-deep",
    title: "Perfect From Deep",
    ask: "List every 2025-26 game where a player made all his three-pointers on six or more attempts.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "ORDER BY"],
    prompt:
      "Six or more threes up and not one miss is a night the shooter remembers. nba_box_scores is one row per player per 2025-26 game, with fg3m made and fg3a attempted. Find every perfect night from deep.",
    returns: "player, game_date, team, opponent, fg3m — most threes first, then game_date, then player A–Z.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, game_date, team, opponent, fg3m
FROM nba_box_scores
WHERE fg3a >= 6
  AND fg3m = fg3a
ORDER BY fg3m DESC, game_date, player;`,
    orderMatters: true,
    hint: "Two conditions in the WHERE: enough attempts, and makes equal to attempts.",
    explain:
      "WHERE can compare two columns to each other, not just a column to a number. fg3m = fg3a keeps the games with no misses.",
    art: "perfect-from-deep",
    added: ADDED_3,
  },
  {
    id: "nba-glass-cleaner",
    title: "Glass Cleaner",
    ask: "Find the five players with the most 2025-26 games of 15 or more rebounds.",
    difficulty: "easy",
    lang: "sql",
    tags: ["WHERE", "GROUP BY", "COUNT", "ORDER BY", "LIMIT"],
    prompt:
      "Big men who clean the glass win possessions. nba_box_scores is one row per player per 2025-26 game. Count each player's games with 15 or more rebounds.",
    returns: "player, games — most first, then player A–Z. Five rows.",
    tables: ["nba_box_scores"],
    expected: `SELECT player, COUNT(*) AS games
FROM nba_box_scores
WHERE rebounds >= 15
GROUP BY player_id, player
ORDER BY games DESC, player
LIMIT 5;`,
    orderMatters: true,
    hint: "WHERE rebounds >= 15, then COUNT(*) per player.",
    explain:
      "Counting games that pass a bar is a WHERE followed by COUNT(*). Two players tie at the top, which is why the Return line gives a tie-break.",
    art: "glass-cleaner",
    added: ADDED_3,
  },
  {
    id: "nba-overtime",
    title: "Overtime",
    ask: "Find the four NBA teams that played the most overtime games in 2025-26, working out overtime from minutes played.",
    difficulty: "medium",
    lang: "sql",
    tags: ["CTE", "GROUP BY", "SUM"],
    prompt:
      "The schedule doesn't say which games went to overtime, but the box score does. Regulation is 48 minutes with five players on the floor, so a team's minutes add up to about 240 (each player's minutes are rounded). Each overtime adds 25 more. Call a game overtime for a team when its players' minutes add up to more than 255.",
    returns: "team, ot_games — most first, then team A–Z. Four rows.",
    tables: ["nba_box_scores"],
    expected: `WITH team_games AS (
  SELECT game_id, team, SUM(minutes) AS team_minutes
  FROM nba_box_scores
  GROUP BY game_id, team
)
SELECT team, COUNT(*) AS ot_games
FROM team_games
WHERE team_minutes > 255
GROUP BY team
ORDER BY ot_games DESC, team
LIMIT 4;`,
    orderMatters: true,
    hint: "First add up minutes per team per game, then count the games over 255 per team.",
    explain:
      "Two groupings, one after the other: per team per game to get its minutes, then per team to count the long ones. Rounded minutes land between about 223 and 244 in regulation and 263 or more with overtime, so 255 sits in the gap.",
    art: "overtime",
    added: ADDED_3,
  },
  {
    id: "nba-balanced-attack",
    title: "Balanced Attack",
    ask: "List every 2025-26 game where a team had nine players score 10 or more points.",
    difficulty: "medium",
    lang: "sql",
    tags: ["WHERE", "GROUP BY", "HAVING"],
    prompt:
      "Some nights there's no star, just everyone. nba_box_scores is one row per player per 2025-26 game. Find the games where nine of a team's players scored in double figures.",
    returns: "game_date, team, opponent, double_figures — by game_date, then team A–Z.",
    tables: ["nba_box_scores"],
    expected: `SELECT game_date, team, opponent, COUNT(*) AS double_figures
FROM nba_box_scores
WHERE points >= 10
GROUP BY game_id, team
HAVING COUNT(*) >= 9
ORDER BY game_date, team;`,
    orderMatters: true,
    hint: "WHERE keeps the 10-point games, GROUP BY makes one group per team per game, HAVING keeps the groups with nine.",
    explain:
      "WHERE filters players before grouping; HAVING filters the team-games after. Nine is the most any team managed all season.",
    art: "balanced-attack",
    added: ADDED_3,
  },
];
