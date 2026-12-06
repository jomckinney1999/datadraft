/**
 * The baseball and basketball Stat Duels: the same game as football's
 * (lib/stat-duel.ts), five head-to-heads a day, each with the SQL that
 * proves it, on the pinned question data (`mlb_*`, `nba_*`). The pools come
 * from lib/sport-duel-data.generated.ts, so the page never reads the 10 MB
 * of JSON; "Run it yourself" fetches it, the way a question does.
 *
 * Same rules as football's: seeded from the day (never Math.random), no
 * name twice in a day, no category twice, rounds get closer as the day goes
 * on, and a number is only ever one its SQL returns (the verifier runs them).
 */

import type { Duel, DuelCategory, DuelRound, DuelSide } from "@/lib/stat-duel";
import { dailyNumber } from "@/lib/daily-share";
import {
  MLB_CLOSERS,
  MLB_DUEL_SEASON,
  MLB_HITTERS,
  MLB_STARTERS,
  MLB_TEAMS,
  NBA_DUEL_SEASON,
  NBA_PLAYERS,
  NBA_TEAMS,
} from "@/lib/sport-duel-data.generated";
import { MLB_STARS, NBA_STARS } from "@/lib/sport-headshots.generated";
import { MLB_URL, NBA_URL } from "@/lib/sport-datasets";

export type DuelSport = "mlb" | "nba";

type Cand = { name: string; team: string; position: string | null; value: number; headshot?: string | null };
type Template = {
  kind: "player" | "team";
  category: DuelCategory;
  prompt: string;
  unit: string;
  decimals?: number;
  higherWins?: boolean;
  cands: Cand[];
  sql: (a: string, b: string) => string;
};

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const shot = (stars: readonly { id: string; url: string }[], id: string) => stars.find((s) => s.id === id)?.url ?? null;

// ── Baseball ──
const MS = MLB_DUEL_SEASON;
const hitter = (col: number) =>
  MLB_HITTERS.map(([id, name, team, ...v]) => ({ name, team, position: "Hitter", value: v[col - 3], headshot: shot(MLB_STARS, id) }));
const batSql = (expr: string, alias: string) => (a: string, b: string) =>
  `SELECT player, SUM(${expr}) AS ${alias}\nFROM mlb_batting\nWHERE player IN (${q(a)}, ${q(b)})\nGROUP BY player\nORDER BY ${alias} DESC;`;
const mlbTeamSql = (col: "won" | "scored" | "allowed", alias: string, desc: boolean) => (a: string, b: string) =>
  `SELECT team, SUM(${col}) AS ${alias}\nFROM (\n  SELECT home_team AS team, home_runs > away_runs AS won, home_runs AS scored, away_runs AS allowed\n  FROM mlb_games WHERE season = ${MS}\n  UNION ALL\n  SELECT away_team, away_runs > home_runs, away_runs, home_runs\n  FROM mlb_games WHERE season = ${MS}\n)\nWHERE team IN (${q(a)}, ${q(b)})\nGROUP BY team\nORDER BY ${alias} ${desc ? "DESC" : "ASC"};`;
const mlbTeam = (col: number) => MLB_TEAMS.map(([team, ...v]) => ({ name: team, team, position: null, value: v[col - 1] }));

const MLB: Record<string, () => Template> = {
  hr: () => ({ kind: "player", category: "Home runs", prompt: `Who hit more home runs in ${MS}?`, unit: "home runs", cands: hitter(3), sql: batSql("hr", "home_runs") }),
  hits: () => ({ kind: "player", category: "Hitting", prompt: `Who had more hits in ${MS}?`, unit: "hits", cands: hitter(4), sql: batSql("h", "hits") }),
  rbi: () => ({ kind: "player", category: "Run producers", prompt: `Who drove in more runs in ${MS}?`, unit: "RBI", cands: hitter(5), sql: batSql("rbi", "rbi") }),
  sb: () => ({ kind: "player", category: "Speed", prompt: `Who stole more bases in ${MS}?`, unit: "stolen bases", cands: hitter(6), sql: batSql("sb", "steals") }),
  bb: () => ({ kind: "player", category: "Plate discipline", prompt: `Who drew more walks in ${MS}?`, unit: "walks", cands: hitter(7), sql: batSql("bb", "walks") }),
  doubles: () => ({ kind: "player", category: "Hitting", prompt: `Who hit more doubles in ${MS}?`, unit: "doubles", cands: hitter(8), sql: batSql("doubles", "doubles") }),
  tb: () => ({
    kind: "player",
    category: "Home runs",
    prompt: `Who piled up more total bases in ${MS}?`,
    unit: "total bases",
    cands: hitter(9),
    sql: batSql("h + doubles + 2 * triples + 3 * hr", "total_bases"),
  }),
  so: () => ({
    kind: "player",
    category: "Pitching",
    prompt: `Which pitcher struck out more batters in ${MS}?`,
    unit: "strikeouts",
    cands: MLB_STARTERS.map(([id, name, team, so]) => ({ name, team, position: "Pitcher", value: so, headshot: shot(MLB_STARS, id) })),
    sql: (a, b) => `SELECT player, SUM(so) AS strikeouts\nFROM mlb_pitching\nWHERE player IN (${q(a)}, ${q(b)})\nGROUP BY player\nORDER BY strikeouts DESC;`,
  }),
  wins: () => ({
    kind: "player",
    category: "Pitching",
    prompt: `Which pitcher was credited with more wins in ${MS}?`,
    unit: "wins",
    cands: MLB_STARTERS.map(([id, name, team, , win]) => ({ name, team, position: "Pitcher", value: win, headshot: shot(MLB_STARS, id) })),
    sql: (a, b) => `SELECT player, SUM(win) AS wins\nFROM mlb_pitching\nWHERE player IN (${q(a)}, ${q(b)})\nGROUP BY player\nORDER BY wins DESC;`,
  }),
  innings: () => ({
    kind: "player",
    category: "Workhorse",
    prompt: `Which pitcher threw more innings in ${MS}?`,
    unit: "innings, as a decimal",
    decimals: 1,
    // Three outs an inning. Never a tie at one decimal: outs / 3 ends in .0, .3 or .7.
    cands: MLB_STARTERS.map(([id, name, team, , , outs]) => ({ name, team, position: "Pitcher", value: Math.round((outs / 3) * 10) / 10, headshot: shot(MLB_STARS, id) })),
    sql: (a, b) => `SELECT player, ROUND(SUM(outs) / 3.0, 1) AS innings\nFROM mlb_pitching\nWHERE player IN (${q(a)}, ${q(b)})\nGROUP BY player\nORDER BY innings DESC;`,
  }),
  saves: () => ({
    kind: "player",
    category: "Bullpen",
    prompt: `Which closer had more saves in ${MS}?`,
    unit: "saves",
    cands: MLB_CLOSERS.map(([id, name, team, save]) => ({ name, team, position: "Pitcher", value: save, headshot: shot(MLB_STARS, id) })),
    sql: (a, b) => `SELECT player, SUM(save) AS saves\nFROM mlb_pitching\nWHERE player IN (${q(a)}, ${q(b)})\nGROUP BY player\nORDER BY saves DESC;`,
  }),
  teamWins: () => ({ kind: "team", category: "Team records", prompt: `Which team won more games in ${MS}?`, unit: "wins", cands: mlbTeam(1), sql: mlbTeamSql("won", "wins", true) }),
  teamRuns: () => ({ kind: "team", category: "Team scoring", prompt: `Which team scored more runs in ${MS}?`, unit: "runs scored", cands: mlbTeam(2), sql: mlbTeamSql("scored", "runs", true) }),
  teamAllowed: () => ({
    kind: "team",
    category: "Defense",
    prompt: `Which team gave up fewer runs in ${MS}?`,
    unit: "runs allowed",
    higherWins: false,
    cands: mlbTeam(3),
    sql: mlbTeamSql("allowed", "runs_allowed", false),
  }),
};

// ── Basketball ──
const NS = NBA_DUEL_SEASON;
const POS: Record<string, string> = { G: "Guard", F: "Forward", C: "Center", PG: "Guard", SG: "Guard", SF: "Forward", PF: "Forward" };
const nbaPlayer = (col: number) =>
  NBA_PLAYERS.map(([id, name, team, pos, ...v]) => ({ name, team, position: POS[pos] ?? (pos || "Player"), value: v[col - 4], headshot: shot(NBA_STARS, id) }));
const boxSql = (expr: string, alias: string) => (a: string, b: string) =>
  `SELECT player, ${expr} AS ${alias}\nFROM nba_box_scores\nWHERE player IN (${q(a)}, ${q(b)})\nGROUP BY player\nORDER BY ${alias} DESC;`;
const nbaTeamSql = (expr: string, alias: string, desc: boolean) => (a: string, b: string) =>
  `SELECT team, ${expr} AS ${alias}\nFROM (\n  SELECT home_team AS team, home_score AS scored, away_score AS allowed\n  FROM nba_games WHERE season = '${NS}' AND game_type = 'regular'\n  UNION ALL\n  SELECT away_team, away_score, home_score\n  FROM nba_games WHERE season = '${NS}' AND game_type = 'regular'\n)\nWHERE team IN (${q(a)}, ${q(b)})\nGROUP BY team\nORDER BY ${alias} ${desc ? "DESC" : "ASC"};`;
const nbaTeam = (col: number) => NBA_TEAMS.map(([team, ...v]) => ({ name: team, team, position: null, value: v[col - 1] }));

const NBA: Record<string, () => Template> = {
  points: () => ({ kind: "player", category: "Scoring", prompt: `Who scored more points in ${NS}?`, unit: "points", cands: nbaPlayer(4), sql: boxSql("SUM(points)", "points") }),
  rebounds: () => ({ kind: "player", category: "Rebounding", prompt: `Who grabbed more rebounds in ${NS}?`, unit: "rebounds", cands: nbaPlayer(5), sql: boxSql("SUM(rebounds)", "rebounds") }),
  assists: () => ({ kind: "player", category: "Playmaking", prompt: `Who dished out more assists in ${NS}?`, unit: "assists", cands: nbaPlayer(6), sql: boxSql("SUM(assists)", "assists") }),
  steals: () => ({ kind: "player", category: "Defense", prompt: `Who had more steals in ${NS}?`, unit: "steals", cands: nbaPlayer(7), sql: boxSql("SUM(steals)", "steals") }),
  blocks: () => ({ kind: "player", category: "Defense", prompt: `Who blocked more shots in ${NS}?`, unit: "blocks", cands: nbaPlayer(8), sql: boxSql("SUM(blocks)", "blocks") }),
  threes: () => ({ kind: "player", category: "Threes", prompt: `Who made more threes in ${NS}?`, unit: "threes made", cands: nbaPlayer(9), sql: boxSql("SUM(fg3m)", "threes") }),
  best: () => ({ kind: "player", category: "Big games", prompt: `Whose best game of ${NS} had more points?`, unit: "points, one game", cands: nbaPlayer(10), sql: boxSql("MAX(points)", "best_game") }),
  teamWins: () => ({ kind: "team", category: "Team records", prompt: `Which team won more regular-season games in ${NS}?`, unit: "wins", cands: nbaTeam(1), sql: nbaTeamSql("SUM(scored > allowed)", "wins", true) }),
  teamScored: () => ({ kind: "team", category: "Team scoring", prompt: `Which team scored more points in the ${NS} regular season?`, unit: "points scored", cands: nbaTeam(2), sql: nbaTeamSql("SUM(scored)", "points", true) }),
  teamAllowed: () => ({
    kind: "team",
    category: "Team defense",
    prompt: `Which team gave up fewer points in the ${NS} regular season?`,
    unit: "points allowed",
    higherWins: false,
    cands: nbaTeam(3),
    sql: nbaTeamSql("SUM(allowed)", "points_allowed", false),
  }),
  team120: () => ({ kind: "team", category: "Big games", prompt: `Which team had more 120-point games in ${NS}?`, unit: "120-point games", cands: nbaTeam(4), sql: nbaTeamSql("SUM(scored >= 120)", "games_120", true) }),
};

type Band = "easy" | "medium" | "hard";
const BANDS: Record<Band, [number, number]> = { easy: [0, 0.45], medium: [0.3, 0.75], hard: [0.6, 1] };

const SLOTS: Record<DuelSport, { templates: string[]; band: Band }[]> = {
  mlb: [
    { templates: ["hr", "hits", "rbi"], band: "easy" },
    { templates: ["teamWins", "teamRuns"], band: "easy" },
    { templates: ["so", "wins", "innings"], band: "medium" },
    { templates: ["sb", "bb", "doubles", "tb", "rbi"], band: "medium" },
    { templates: ["saves", "teamAllowed", "tb", "innings", "hr"], band: "hard" },
  ],
  nba: [
    { templates: ["points", "rebounds", "assists"], band: "easy" },
    { templates: ["teamWins", "teamScored"], band: "easy" },
    { templates: ["steals", "blocks", "threes"], band: "medium" },
    { templates: ["best", "rebounds", "assists", "points"], band: "medium" },
    { templates: ["teamAllowed", "team120", "threes", "best", "blocks"], band: "hard" },
  ],
};

function pickPair(t: Template, band: Band, r: () => number, used: Set<string>): [Cand, Cand] | null {
  const shown = (v: number) => v.toFixed(t.decimals ?? 0);
  const pairs: { a: Cand; b: Cand; gap: number }[] = [];
  for (let i = 0; i < t.cands.length; i++) {
    for (let j = i + 1; j < t.cands.length; j++) {
      const a = t.cands[i];
      const b = t.cands[j];
      if (a.value <= 0 || b.value <= 0 || shown(a.value) === shown(b.value)) continue;
      if (used.has(a.name) || used.has(b.name)) continue;
      pairs.push({ a, b, gap: Math.abs(a.value - b.value) / Math.max(a.value, b.value) });
    }
  }
  if (!pairs.length) return null;
  pairs.sort((x, y) => y.gap - x.gap || (x.a.name + x.b.name < y.a.name + y.b.name ? -1 : 1));
  const [lo, hi] = BANDS[band];
  const from = Math.floor(lo * (pairs.length - 1));
  const to = Math.max(from, Math.floor(hi * (pairs.length - 1)));
  const p = pairs[from + Math.floor(r() * (to - from + 1))];
  return r() < 0.5 ? [p.a, p.b] : [p.b, p.a];
}

/** Where "Run it yourself" fetches each sport's tables. */
export const SPORT_DUEL_DATA: Record<DuelSport, string> = { mlb: MLB_URL, nba: NBA_URL };

/** The day's five rounds for baseball or basketball. Pure. */
export function sportDuel(day: string, sport: DuelSport): Duel {
  const r = seeded(seedOf(`stat-duel-${sport}:${day}`));
  const templates = sport === "mlb" ? MLB : NBA;
  const scope = sport === "mlb" ? `${MS} season` : `${NS} regular season`;
  const used = new Set<string>();
  const usedTemplates = new Set<string>();
  const usedCategories = new Set<DuelCategory>();
  const rounds: DuelRound[] = [];
  SLOTS[sport].forEach((slot, i) => {
    for (let attempt = 0; attempt < 24 && rounds.length === i; attempt++) {
      const name = slot.templates[Math.floor(r() * slot.templates.length)];
      if (usedTemplates.has(name)) continue;
      const t = templates[name]();
      if (usedCategories.has(t.category)) continue;
      const pair = pickPair(t, slot.band, r, used);
      if (!pair) continue;
      const [a, b] = pair;
      used.add(a.name).add(b.name);
      usedTemplates.add(name);
      usedCategories.add(t.category);
      const side = (c: Cand): DuelSide => ({
        name: c.name,
        kind: t.kind,
        team: c.team,
        position: c.position,
        value: c.value,
        ...(t.kind === "player" ? { headshot: c.headshot ?? null } : {}),
      });
      rounds.push({
        n: i + 1,
        prompt: t.prompt,
        category: t.category,
        source: sport,
        dataUrl: SPORT_DUEL_DATA[sport],
        scope,
        unit: t.unit,
        decimals: t.decimals ?? 0,
        higherWins: t.higherWins ?? true,
        a: side(a),
        b: side(b),
        sql: t.sql(a.name, b.name),
      });
    }
  });
  return { day, number: dailyNumber(day), rounds };
}
