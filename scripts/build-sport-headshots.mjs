#!/usr/bin/env node
/**
 * The faces for baseball and basketball questions.
 *
 * Football's cast is the twenty lesson players (lib/player-headshots.generated.ts).
 * Baseball and basketball questions run on whole leagues, so their cast is
 * each league's stars, picked by a stat out of the same pinned rows the
 * questions query (public/practice/*.json), never typed from memory:
 *
 *   - MLB: the 12 hitters with the most total bases in 2025 and the 12
 *     pitchers with the most strikeouts. Retrosheet ids aren't ESPN's, so each
 *     is looked up by name in ESPN's public search (exactly one MLB player by
 *     that name, or the build fails), and the headshot is ESPN's.
 *   - NBA: the 20 players with the most 2025-26 regular-season points. The
 *     ids are ESPN's already, and so is the CDN.
 *
 * Writes lib/sport-headshots.generated.ts. Images are hotlinked from their
 * source CDNs by components/headshot.tsx, resized there, never proxied.
 *
 * Run: NODE_USE_ENV_PROXY=1 node scripts/build-sport-headshots.mjs
 * (ESPN's search is fetched; the datasets are local).
 */

import { readFileSync, writeFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const table = (data, name) => {
  const t = data.tables.find((x) => x.table === name);
  if (!t) throw new Error(`no ${name}`);
  return t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c, r[i]])));
};

/** Sum a stat per player_id; keep the player's name and his newest team. */
function totals(rows, score) {
  const by = new Map();
  for (const r of rows) {
    const p = by.get(r.player_id) ?? { id: r.player_id, name: r.player, team: r.team, last: "", total: 0, pos: new Map() };
    p.total += score(r);
    if (r.game_date >= p.last) { p.last = r.game_date; p.team = r.team; p.name = r.player; }
    if (r.position) p.pos.set(r.position, (p.pos.get(r.position) ?? 0) + 1);
    by.set(r.player_id, p);
  }
  // Ties broken by id so a rebuild never reorders the cast.
  return [...by.values()].sort((a, b) => b.total - a.total || (a.id < b.id ? -1 : 1));
}

const commonPos = (p) => [...p.pos.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";

// ---------------------------------------------------------------- MLB
const mlb = read("public/practice/mlb-2025.json");
const hitters = totals(table(mlb, "mlb_batting"), (r) => r.h + r.doubles + 2 * r.triples + 3 * r.hr).slice(0, 12);
const pitchers = totals(table(mlb, "mlb_pitching"), (r) => r.so).slice(0, 12);

// ESPN's ids, looked up by name through ESPN's public search. MLB's own CDN
// (img.mlbstatic.com, through the Chadwick register's MLBAM ids) was the
// source until 2026-12-07, when it was found serving its generic home-plate
// picture for every player to any page that isn't MLB's, at every URL shape
// and referrer: every baseball face on the site was that home plate. ESPN's
// CDN already serves the NBA faces and hotlinks fine.
const plain = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\b(jr|sr|ii|iii|iv)\.?$/i, "").replace(/[^a-z ]/gi, "").trim().toLowerCase();
const espnId = new Map();
for (const p of [...hitters, ...pitchers]) {
  const url = `https://site.web.api.espn.com/apis/common/v3/search?query=${encodeURIComponent(p.name)}&type=player&sport=baseball&limit=5`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  let hits = ((await res.json()).items ?? []).filter((i) => i.league === "mlb" && plain(i.displayName) === plain(p.name));
  // Three MLB players are called Julio Rodriguez: the team settles it.
  if (hits.length > 1) hits = hits.filter((i) => i.teamRelationships?.some((t) => t.core?.abbreviation === p.team));
  if (hits.length !== 1) throw new Error(`ESPN search for ${p.name} (${p.team}): ${hits.length} MLB players match`);
  espnId.set(p.id, hits[0].id);
}

const mlbShot = (id) => `https://a.espncdn.com/i/headshots/mlb/players/full/${espnId.get(id)}.png`;

const MLB = [
  ...hitters.map((p) => ({ name: p.name, id: p.id, team: p.team, role: "hitter", stat: `${p.total} total bases`, url: mlbShot(p.id) })),
  ...pitchers.map((p) => ({ name: p.name, id: p.id, team: p.team, role: "pitcher", stat: `${p.total} strikeouts`, url: mlbShot(p.id) })),
];

// ---------------------------------------------------------------- NBA
const nba = read("public/practice/nba-2026.json");
const scorers = totals(table(nba, "nba_box_scores"), (r) => r.points).slice(0, 20);
const NBA = scorers.map((p) => ({
  name: p.name,
  id: p.id,
  team: p.team,
  role: commonPos(p),
  stat: `${p.total} points`,
  url: `https://a.espncdn.com/i/headshots/nba/players/full/${p.id}.png`,
}));

// A cast name must be unique within its sport, or `players: [name]` on a
// question would be ambiguous (two Max Muncys batted in 2025).
for (const [sport, cast] of [["mlb", MLB], ["nba", NBA]]) {
  const seen = new Set();
  for (const p of cast) {
    if (seen.has(p.name)) throw new Error(`${sport}: two cast members called ${p.name}`);
    seen.add(p.name);
  }
}

const row = (p) => `  ${JSON.stringify(p)},`;
const out = `// GENERATED by scripts/build-sport-headshots.mjs - do not edit by hand.
//
// The baseball and basketball casts for question faces: each league's stars
// by a stat from the pinned question data, with a headshot on ESPN's image
// CDN (MLB ids looked up by name in ESPN's search; the NBA's are ESPN's). components/headshot.tsx resizes and hotlinks them, never proxies.

export type SportStar = {
  name: string;
  /** Retrosheet id (MLB) or ESPN athlete id (NBA), as in the question tables. */
  id: string;
  team: string;
  /** MLB: "hitter" | "pitcher". NBA: the position most often listed (G, F, C…). */
  role: string;
  /** What put him in the cast, for anyone reading this file. */
  stat: string;
  url: string;
};

/** 2025: 12 hitters by total bases, then 12 pitchers by strikeouts. */
export const MLB_STARS: readonly SportStar[] = [
${MLB.map(row).join("\n")}
];

/** 2025-26 regular season: the 20 top scorers by total points. */
export const NBA_STARS: readonly SportStar[] = [
${NBA.map(row).join("\n")}
];
`;
writeFileSync(new URL("../lib/sport-headshots.generated.ts", import.meta.url), out);
console.log(`MLB ${MLB.length} (${MLB.slice(0, 3).map((p) => p.name).join(", ")}…), NBA ${NBA.length} (${NBA.slice(0, 3).map((p) => p.name).join(", ")}…)`);
