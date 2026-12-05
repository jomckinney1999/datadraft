// Builds the MLB database for the question bank, from Retrosheet's parsed
// CSV downloads (https://www.retrosheet.org/downloads/csvdownloads.html):
//
//   node scripts/build-mlb-dataset.mjs
//
// Writes public/practice/mlb-2025.json (fetched only by a question that uses
// it) and the same tables as CSVs in public/data/mlb/. Pinned like the lesson
// data: rebuild by hand, then run scripts/verify-answer-keys.mjs, which runs
// every MLB key against this file.
//
// Retrosheet's terms ask for this notice wherever the data is used, and the
// site carries it (MLB_CREDIT in lib/practice-schemas.ts):
//
//   The information used here was obtained free of charge from and is
//   copyrighted by Retrosheet. Interested parties may contact Retrosheet
//   at "www.retrosheet.org".
//
// What is kept, and why:
//   - mlb_games: every regular-season game of SEASONS, for records, streaks,
//     home and road, day and night, attendance and time of game. innings is
//     innings played, counted from the line scores (more than 9 is extras).
//   - mlb_batting / mlb_pitching: one row per player per game of the newest
//     season, regular season only. A batting line needs a plate appearance;
//     a pitching line is every pitcher who appeared.
//   - mlb_players: one row per player in the newest season, with his primary
//     position (where he played most games) and his last team.
//   - Team codes are mapped from Retrosheet's (LAN, NYA, SFN…) to the ones
//     fans and the scoreboard use (LAD, NYY, SF). The Athletics are ATH, as
//     MLB itself has written them since leaving Oakland.
//   - Retrosheet's player ids (ohtas001) are kept: they're the real key, and
//     two players can share a name.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "csv-parse/sync";

const SEASONS = [2023, 2024, 2025];
const LATEST = SEASONS[SEASONS.length - 1];
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const TEAM = {
  ANA: "LAA", ARI: "ARI", ATH: "ATH", OAK: "ATH", ATL: "ATL", BAL: "BAL", BOS: "BOS", CHA: "CWS", CHN: "CHC",
  CIN: "CIN", CLE: "CLE", COL: "COL", DET: "DET", HOU: "HOU", KCA: "KC", LAN: "LAD", MIA: "MIA", MIL: "MIL",
  MIN: "MIN", NYA: "NYY", NYN: "NYM", PHI: "PHI", PIT: "PIT", SDN: "SD", SEA: "SEA", SFN: "SF", SLN: "STL",
  TBA: "TB", TEX: "TEX", TOR: "TOR", WAS: "WSH",
};
const team = (code) => {
  const t = TEAM[code];
  if (!t) throw new Error(`no team mapping for Retrosheet code ${code}`);
  return t;
};

const work = mkdtempSync(path.join(tmpdir(), "retrosheet-"));
async function seasonFiles(season) {
  const url = `https://www.retrosheet.org/downloads/${season}/${season}csvs.zip`;
  process.stdout.write(`fetching ${url.split("/").pop()} … `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  const zip = path.join(work, `${season}.zip`);
  writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
  const dir = path.join(work, String(season));
  mkdirSync(dir, { recursive: true });
  execFileSync("unzip", ["-o", "-q", zip, "-d", dir]);
  console.log("ok");
  const read = (name) =>
    parse(readFileSync(path.join(dir, `${season}${name}.csv`), "utf8"), { columns: true, skip_empty_lines: true, relax_column_count: true });
  return { read };
}

const int = (v) => (v === undefined || v === "" ? null : Math.round(Number(v)));
const n0 = (v) => (v === undefined || v === "" ? 0 : Math.round(Number(v)));
const isoDate = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (iso) => WEEKDAY[new Date(`${iso}T12:00:00Z`).getUTCDay()];

const games = [];
let batting = [];
let pitching = [];
let players = [];

for (const season of SEASONS) {
  const { read } = await seasonFiles(season);
  // gameinfo's `innings` is the length scheduled (9), not the length played,
  // so innings come from the line scores: the most innings either team has a
  // score for (a home team that didn't need the bottom of the 9th has 8).
  const played = new Map();
  for (const t of read("teamstats")) {
    let n = 0;
    for (let i = 1; i <= 28; i++) if (t[`inn${i}`] !== undefined && t[`inn${i}`] !== "") n = i;
    played.set(t.gid, Math.max(played.get(t.gid) ?? 0, n));
  }
  for (const g of read("gameinfo")) {
    if (g.gametype !== "regular") continue;
    const date = isoDate(g.date);
    games.push([
      g.gid, season, date, weekday(date),
      team(g.visteam), team(g.hometeam), int(g.vruns), int(g.hruns), played.get(g.gid) || int(g.innings),
      g.daynight || null, int(g.attendance) || null, int(g.timeofgame) || null,
      g.temp && g.temp !== "0" ? int(g.temp) : null,
    ]);
  }
  if (season !== LATEST) continue;

  const names = new Map();
  const seen = new Map();
  for (const p of read("allplayers")) {
    const name = `${p.first} ${p.last}`.trim();
    names.set(p.id, name);
    const rec = seen.get(p.id) ?? { id: p.id, name, bats: p.bat || null, throws: p.throw || null, games: {}, team: null, last: "" };
    for (const [col, pos] of [["g_p", "P"], ["g_c", "C"], ["g_1b", "1B"], ["g_2b", "2B"], ["g_3b", "3B"], ["g_ss", "SS"], ["g_lf", "LF"], ["g_cf", "CF"], ["g_rf", "RF"], ["g_dh", "DH"]]) {
      rec.games[pos] = (rec.games[pos] ?? 0) + n0(p[col]);
    }
    if (p.team in TEAM && (p.last_g ?? "") >= rec.last) {
      rec.last = p.last_g ?? "";
      rec.team = team(p.team);
    }
    seen.set(p.id, rec);
  }

  const gameIds = new Set(games.filter((g) => g[1] === LATEST).map((g) => g[0]));
  for (const b of read("batting")) {
    if (b.gametype !== "regular" || b.stattype !== "value" || n0(b.b_pa) === 0 || !gameIds.has(b.gid)) continue;
    const date = isoDate(b.date);
    batting.push([
      b.gid, date, b.id, names.get(b.id) ?? b.id, team(b.team), team(b.opp), b.vishome === "h" ? 1 : 0, int(b.b_lp),
      n0(b.b_pa), n0(b.b_ab), n0(b.b_r), n0(b.b_h), n0(b.b_d), n0(b.b_t), n0(b.b_hr), n0(b.b_rbi),
      n0(b.b_w), n0(b.b_k), n0(b.b_hbp), n0(b.b_sf), n0(b.b_sb), n0(b.b_cs),
    ]);
  }
  for (const p of read("pitching")) {
    if (p.gametype !== "regular" || p.stattype !== "value" || !gameIds.has(p.gid)) continue;
    const date = isoDate(p.date);
    pitching.push([
      p.gid, date, p.id, names.get(p.id) ?? p.id, team(p.team), team(p.opp), p.vishome === "h" ? 1 : 0,
      n0(p.p_gs), n0(p.p_ipouts), n0(p.p_bfp), n0(p.p_h), n0(p.p_r), n0(p.p_er), n0(p.p_w), n0(p.p_k), n0(p.p_hr),
      n0(p.wp), n0(p.lp), n0(p.save),
    ]);
  }
  const appeared = new Set([...batting.map((r) => r[2]), ...pitching.map((r) => r[2])]);
  players = [...seen.values()]
    .filter((r) => appeared.has(r.id))
    .map((r) => {
      const [position] = Object.entries(r.games).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
      return [r.id, r.name, r.bats, r.throws, position, r.team];
    });
}

// Season → date → game id, so the first rows anyone sees are opening day.
games.sort((a, b) => a[1] - b[1] || a[2].localeCompare(b[2]) || a[0].localeCompare(b[0]));
const byGame = (a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]) || a[2].localeCompare(b[2]);
batting = batting.sort(byGame);
pitching = pitching.sort(byGame);
players.sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]));

const tables = [
  {
    table: "mlb_games",
    columns: ["game_id", "season", "game_date", "weekday", "away_team", "home_team", "away_runs", "home_runs", "innings", "day_night", "attendance", "minutes", "temp"],
    types: ["TEXT", "INTEGER", "TEXT", "TEXT", "TEXT", "TEXT", "INTEGER", "INTEGER", "INTEGER", "TEXT", "INTEGER", "INTEGER", "INTEGER"],
    rows: games,
  },
  {
    table: "mlb_batting",
    columns: ["game_id", "game_date", "player_id", "player", "team", "opponent", "home", "batting_order", "pa", "ab", "r", "h", "doubles", "triples", "hr", "rbi", "bb", "so", "hbp", "sf", "sb", "cs"],
    types: ["TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "INTEGER", "INTEGER", ...Array(14).fill("INTEGER")],
    rows: batting,
  },
  {
    table: "mlb_pitching",
    columns: ["game_id", "game_date", "player_id", "player", "team", "opponent", "home", "started", "outs", "batters_faced", "h", "r", "er", "bb", "so", "hr", "win", "loss", "save"],
    types: ["TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "INTEGER", ...Array(12).fill("INTEGER")],
    rows: pitching,
  },
  {
    table: "mlb_players",
    columns: ["player_id", "player", "bats", "throws", "position", "team"],
    types: ["TEXT", "TEXT", "TEXT", "TEXT", "TEXT", "TEXT"],
    rows: players,
  },
];

mkdirSync(path.join(root, "public/practice"), { recursive: true });
const out = path.join(root, `public/practice/mlb-${LATEST}.json`);
writeFileSync(out, JSON.stringify({ source: "Retrosheet", seasons: SEASONS, latest: LATEST, tables }));

const csvCell = (v) => (v === null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
mkdirSync(path.join(root, "public/data/mlb"), { recursive: true });
for (const t of tables) {
  const lines = [t.columns.join(","), ...t.rows.map((r) => r.map(csvCell).join(","))];
  writeFileSync(path.join(root, `public/data/mlb/${t.table}.csv`), lines.join("\n") + "\n");
}
rmSync(work, { recursive: true, force: true });

for (const t of tables) console.log(`${t.table}: ${t.rows.length} rows`);
console.log(`wrote ${path.relative(root, out)} (${(readFileSync(out).length / 1e6).toFixed(2)} MB) and public/data/mlb/*.csv`);
