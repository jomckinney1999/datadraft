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
      "Every 2025 plate appearance is in mlb_batting, one row per player per game. Your group chat wants the home run leaderboard, and they want it now.",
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
      "A hitting streak counts consecutive games with at least one hit. A game where he only walked (no at-bats) doesn't end it. Find every streak of 20 games or more in 2025.",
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
      "This is gaps and islands: subtracting a second ROW_NUMBER from the first gives every run of consecutive rows its own constant, so GROUP BY that constant is one row per streak. Order by game_id after the date too, or a doubleheader's two games have no order.",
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
];
