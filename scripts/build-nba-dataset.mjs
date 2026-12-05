// Builds the NBA database for the question bank, from the sportsdataverse
// releases of ESPN's box scores (hoopR-nba-data):
//
//   node scripts/build-nba-dataset.mjs
//
// Writes public/practice/nba-2026.json (fetched only by a question that uses
// it) and the same tables as CSVs in public/data/nba/. Pinned like the lesson
// data: rebuild by hand, then run scripts/verify-answer-keys.mjs, which runs
// every NBA key against this file.
//
// Licensing: the hoopR repositories license their code (MIT); the data is
// ESPN's box scores as republished there, with no separate data licence
// stated. It's credited on the site (NBA_CREDIT in lib/practice-schemas.ts)
// and listed in docs/PLAN.md as a question to settle before charging money,
// like the owl avatars.
//
// What is kept, and why:
//   - nba_games: every regular-season, play-in and playoff game of SEASONS,
//     one row per game, for records, streaks, home court and margins. The
//     NBA Cup final is game_type 'cup-final' (see below).
//   - nba_box_scores: one row per player per regular-season game of the
//     newest complete season, players who got on the floor only (a DNP is
//     a missing row, like a missed NFL game).
//   - nba_players: one row per player in that season, his listed position
//     and his last team.
//   - Seasons are written the way the league writes them ('2025-26'). ESPN
//     files them under the year they end (2026).
//   - Team codes are mapped from ESPN's short forms (GS, NY, SA, UTAH…) to
//     the league's three-letter codes (GSW, NYK, SAS, UTA). The All-Star
//     teams in ESPN's files are dropped.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse/sync";

const SEASONS = [2024, 2025, 2026]; // ESPN's end years: 2023-24, 2024-25, 2025-26
const LATEST = SEASONS[SEASONS.length - 1];
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://github.com/sportsdataverse/sportsdataverse-data/releases/download";

const TEAM = {
  ATL: "ATL", BKN: "BKN", BOS: "BOS", CHA: "CHA", CHI: "CHI", CLE: "CLE", DAL: "DAL", DEN: "DEN", DET: "DET",
  GS: "GSW", HOU: "HOU", IND: "IND", LAC: "LAC", LAL: "LAL", MEM: "MEM", MIA: "MIA", MIL: "MIL", MIN: "MIN",
  NO: "NOP", NY: "NYK", OKC: "OKC", ORL: "ORL", PHI: "PHI", PHX: "PHX", POR: "POR", SA: "SAS", SAC: "SAC",
  TOR: "TOR", UTAH: "UTA", WSH: "WAS",
};
const GAME_TYPE = { 2: "regular", 3: "playoffs", 5: "play-in" };
const seasonLabel = (end) => `${end - 1}-${String(end).slice(2)}`;
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (iso) => WEEKDAY[new Date(`${iso}T12:00:00Z`).getUTCDay()];
const int = (v) => (v === undefined || v === "" ? null : Math.round(Number(v)));
const n0 = (v) => (v === undefined || v === "" ? 0 : Math.round(Number(v)));
const yes = (v) => (String(v).toLowerCase() === "true" ? 1 : 0);

async function csv(url) {
  process.stdout.write(`fetching ${url.split("/").slice(-2).join("/")} … `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  const rows = parse(await res.text(), { columns: true, skip_empty_lines: true, relax_column_count: true });
  console.log(`${rows.length} rows`);
  return rows;
}

// ── Games, from the team box scores (two rows per game) ─────────
const games = new Map();
for (const season of SEASONS) {
  for (const t of await csv(`${BASE}/espn_nba_team_boxscores/team_box_${season}.csv`)) {
    const type = GAME_TYPE[t.season_type];
    if (!type || !(t.team_abbreviation in TEAM) || !(t.opponent_team_abbreviation in TEAM)) continue;
    const g = games.get(t.game_id) ?? { id: t.game_id, season: seasonLabel(season), type, date: t.game_date };
    if (t.team_home_away === "home") {
      g.home = TEAM[t.team_abbreviation];
      g.homeScore = int(t.team_score);
    } else {
      g.away = TEAM[t.team_abbreviation];
      g.awayScore = int(t.team_score);
    }
    games.set(t.game_id, g);
  }
}
const complete = [...games.values()].filter((g) => g.home && g.away && g.homeScore !== null && g.awayScore !== null);
// The NBA Cup final is filed by ESPN as a regular-season game, but it doesn't
// count in the standings: every team plays 82 that do. So in each season the
// two teams with 83 "regular" games played one extra, and that game (the only
// one on its date, in December) is the Cup final. Labelled, not dropped, so
// a records question can leave it out on purpose.
for (const season of new Set(complete.map((g) => g.season))) {
  const reg = complete.filter((g) => g.season === season && g.type === "regular");
  const count = new Map();
  for (const g of reg) for (const t of [g.home, g.away]) count.set(t, (count.get(t) ?? 0) + 1);
  const perDate = new Map();
  for (const g of reg) perDate.set(g.date, (perDate.get(g.date) ?? 0) + 1);
  const finals = reg.filter(
    (g) => count.get(g.home) === 83 && count.get(g.away) === 83 && g.date.slice(5, 7) === "12" && perDate.get(g.date) === 1,
  );
  if (finals.length !== 1) throw new Error(`${season}: expected one NBA Cup final, found ${finals.length}`);
  finals[0].type = "cup-final";
  if ([...count.values()].some((n) => n !== 82 && n !== 83)) throw new Error(`${season}: a team doesn't have 82 regular-season games`);
}
const gameRows = complete
  .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  .map((g) => [g.id, g.season, g.type, g.date, weekday(g.date), g.away, g.home, g.awayScore, g.homeScore]);

// ── Box scores, newest complete season, regular season ──────────
const box = [];
const players = new Map();
for (const r of await csv(`${BASE}/espn_nba_player_boxscores/player_box_${LATEST}.csv`)) {
  if (r.season_type !== "2" || !(r.team_abbreviation in TEAM) || !(r.opponent_team_abbreviation in TEAM)) continue;
  if (yes(r.did_not_play) || !(Number(r.minutes) > 0)) continue;
  // The Cup final's stats don't count toward a player's season either.
  if (games.get(r.game_id)?.type === "cup-final") continue;
  const team = TEAM[r.team_abbreviation];
  box.push([
    r.game_id, r.game_date, r.athlete_id, r.athlete_display_name, r.athlete_position_abbreviation || null,
    team, TEAM[r.opponent_team_abbreviation], r.home_away === "home" ? 1 : 0, yes(r.starter),
    n0(r.minutes), n0(r.points), n0(r.rebounds), n0(r.assists), n0(r.steals), n0(r.blocks), n0(r.turnovers),
    n0(r.field_goals_made), n0(r.field_goals_attempted), n0(r.three_point_field_goals_made), n0(r.three_point_field_goals_attempted),
    n0(r.free_throws_made), n0(r.free_throws_attempted), int(r.plus_minus), yes(r.team_winner),
  ]);
  const p = players.get(r.athlete_id);
  if (!p || r.game_date >= p.last) {
    players.set(r.athlete_id, { id: r.athlete_id, name: r.athlete_display_name, pos: r.athlete_position_abbreviation || null, team, last: r.game_date });
  }
}
box.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]) || b[10] - a[10] || a[3].localeCompare(b[3]));
const playerRows = [...players.values()]
  .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  .map((p) => [p.id, p.name, p.pos, p.team]);

const tables = [
  {
    table: "nba_games",
    columns: ["game_id", "season", "game_type", "game_date", "weekday", "away_team", "home_team", "away_score", "home_score"],
    types: ["TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "INTEGER", "INTEGER"],
    rows: gameRows,
  },
  {
    table: "nba_box_scores",
    columns: ["game_id", "game_date", "player_id", "player", "position", "team", "opponent", "home", "starter", "minutes", "points", "rebounds", "assists", "steals", "blocks", "turnovers", "fgm", "fga", "fg3m", "fg3a", "ftm", "fta", "plus_minus", "won"],
    types: ["TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT", ...Array(17).fill("INTEGER")],
    rows: box,
  },
  {
    table: "nba_players",
    columns: ["player_id", "player", "position", "team"],
    types: ["TEXT", "TEXT", "TEXT", "TEXT"],
    rows: playerRows,
  },
];

mkdirSync(path.join(root, "public/practice"), { recursive: true });
const out = path.join(root, `public/practice/nba-${LATEST}.json`);
writeFileSync(out, JSON.stringify({ source: "ESPN via sportsdataverse", seasons: SEASONS.map(seasonLabel), latest: seasonLabel(LATEST), tables }));

const csvCell = (v) => (v === null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
mkdirSync(path.join(root, "public/data/nba"), { recursive: true });
for (const t of tables) {
  const lines = [t.columns.join(","), ...t.rows.map((r) => r.map(csvCell).join(","))];
  writeFileSync(path.join(root, `public/data/nba/${t.table}.csv`), lines.join("\n") + "\n");
}

for (const t of tables) console.log(`${t.table}: ${t.rows.length} rows`);
console.log(`wrote ${path.relative(root, out)} (${(readFileSync(out).length / 1e6).toFixed(2)} MB) and public/data/nba/*.csv`);
