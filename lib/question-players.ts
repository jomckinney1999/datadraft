/**
 * Which players a question is about — for the faces on its card.
 *
 * Three tiers, in order, and the first that yields anyone wins:
 *
 *   1. `question.players` — set by hand on questions that name someone.
 *      "Week 3 Hammer" is about Saquon Barkley whether or not the prompt
 *      says his name, so the author says so.
 *   2. A position the prompt mentions. "Tight End Premium" shows tight
 *      ends; "Floor and Ceiling" (running backs) shows running backs. The
 *      pick within a position is by 2024 season total, so the faces are the
 *      names a fan already knows.
 *   3. A deterministic slice of the roster keyed on the question id, so a
 *      question about nothing in particular still gets faces — different
 *      ones per question, and the same ones every time it renders.
 *
 * Never random. A card that reshuffles its own faces on re-render flickers
 * while you read it, and a server render that disagrees with the client's
 * tears hydration.
 *
 * Every football name here is one of the twenty players the lesson data is
 * built on; baseball and basketball questions draw from their leagues' stars
 * (see sportFaces below). The verifier fails a `players` entry that isn't in
 * its sport's cast — a typo would otherwise silently render as an initial in
 * a circle.
 */

import type { Question } from "@/lib/questions";
import { LEAGUE_TABLES } from "@/lib/practice-schemas";
import {
  PLAYER_HEADSHOTS,
  type PlayerHeadshot,
} from "@/lib/player-headshots.generated";
import {
  MLB_STARS,
  NBA_STARS,
  type SportStar,
} from "@/lib/sport-headshots.generated";
import { sportOfTables, type Sport } from "@/lib/sport";

export type FeaturedPlayer = Pick<PlayerHeadshot, "url" | "team"> & {
  name: string;
  /** Whose league he plays in. Only football faces wear team colours. */
  sport: Sport;
};

/**
 * The twenty, by 2024 season total, highest first. Read out of the database
 * (same figures as PY_SETUP in lib/questions.ts), not typed from memory.
 */
export const RANKED_PLAYERS: readonly string[] = [
  "Lamar Jackson",
  "Ja'Marr Chase",
  "Josh Allen",
  "Jahmyr Gibbs",
  "Saquon Barkley",
  "Bijan Robinson",
  "Derrick Henry",
  "Justin Jefferson",
  "Amon-Ra St. Brown",
  "Jalen Hurts",
  "Patrick Mahomes",
  "CeeDee Lamb",
  "Davante Adams",
  "George Kittle",
  "Tyreek Hill",
  "A.J. Brown",
  "Puka Nacua",
  "Travis Kelce",
  "Sam LaPorta",
  "Christian McCaffrey",
];

/** Lesson-era positions, so a position question matches the data it runs on. */
const POSITION: Record<string, "QB" | "RB" | "WR" | "TE"> = {
  "Lamar Jackson": "QB",
  "Ja'Marr Chase": "WR",
  "Josh Allen": "QB",
  "Jahmyr Gibbs": "RB",
  "Saquon Barkley": "RB",
  "Bijan Robinson": "RB",
  "Derrick Henry": "RB",
  "Justin Jefferson": "WR",
  "Amon-Ra St. Brown": "WR",
  "Jalen Hurts": "QB",
  "Patrick Mahomes": "QB",
  "CeeDee Lamb": "WR",
  "Davante Adams": "WR",
  "George Kittle": "TE",
  "Tyreek Hill": "WR",
  "A.J. Brown": "WR",
  "Puka Nacua": "WR",
  "Travis Kelce": "TE",
  "Sam LaPorta": "TE",
  "Christian McCaffrey": "RB",
};

const POSITION_WORDS: [RegExp, "QB" | "RB" | "WR" | "TE"][] = [
  [/quarterbacks?|\bqbs?\b/i, "QB"],
  [/running backs?|\brbs?\b|\bbacks?\b/i, "RB"],
  [/wide receivers?|receivers?|\bwrs?\b/i, "WR"],
  [/tight ends?|\btes?\b/i, "TE"],
];

function lookup(name: string): FeaturedPlayer | null {
  const shot = PLAYER_HEADSHOTS[name];
  return shot ? { name, url: shot.url, team: shot.team, sport: "nfl" } : null;
}

/** Small, stable hash so tier 3 varies by question but never by render. */
function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Baseball and basketball (lib/sport-headshots.generated.ts): each league's
 * stars by a stat from the question data. Same tiers as football: named by
 * the author, then the kind of player the question is about (pitchers for a
 * question on mlb_pitching, hitters for mlb_batting; guards, forwards or
 * centres when the prompt says so), then a slice keyed on the question id.
 */
const NBA_ROLE_WORDS: [RegExp, string][] = [
  [/\bguards?\b/i, "G"],
  [/\bforwards?\b/i, "F"],
  [/\bcent(er|re)s?\b/i, "C"],
];

function star(sport: Sport, p: SportStar): FeaturedPlayer {
  return { name: p.name, url: p.url, team: p.team, sport };
}

/** Hitters and pitchers alternating, so a mixed slice shows both. */
function interleave<T>(a: readonly T[], b: readonly T[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
}

function sportFaces(q: Question, sport: "mlb" | "nba", max: number): FeaturedPlayer[] {
  const cast = sport === "mlb" ? MLB_STARS : NBA_STARS;

  const named = (q.players ?? [])
    .map((n) => cast.find((p) => p.name === n))
    .filter((p): p is SportStar => Boolean(p));
  if (named.length > 0) return named.slice(0, max).map((p) => star(sport, p));

  let pool: readonly SportStar[] = cast;
  if (sport === "mlb") {
    const hitters = cast.filter((p) => p.role === "hitter");
    const pitchers = cast.filter((p) => p.role === "pitcher");
    const bats = q.tables.includes("mlb_batting");
    const arms = q.tables.includes("mlb_pitching");
    pool = arms && !bats ? pitchers : bats && !arms ? hitters : interleave(hitters, pitchers);
  } else {
    const text = `${q.title} ${q.prompt}`;
    const roles = NBA_ROLE_WORDS.filter(([re]) => re.test(text)).map(([, r]) => r);
    const fit = cast.filter((p) => roles.includes(p.role));
    if (fit.length >= max) pool = fit;
  }

  const start = hashId(q.id) % pool.length;
  const out: FeaturedPlayer[] = [];
  for (let i = 0; out.length < max && i < pool.length; i++) {
    out.push(star(sport, pool[(start + i) % pool.length]));
  }
  return out;
}

export function featuredPlayers(q: Question, max = 3): FeaturedPlayer[] {
  // Baseball and basketball have casts of their own.
  const sport = sportOfTables(q.tables);
  if (sport !== "nfl") return sportFaces(q, sport, max);

  // 0. A question on a practice schema (the store) isn't about any player,
  //    so it shows no faces rather than three that mean nothing. Nor is one
  //    on the waiver wire alone: its players aren't in the cast, so a
  //    fallback slice would put Gibbs beside a line about Khalil Herbert, as
  //    if he were the one on the wire.
  const noCast = (t: string) => t === "waiver_wire" || !LEAGUE_TABLES.includes(t);
  if (q.tables.length > 0 && q.tables.every(noCast)) return [];
  //    A function-graded question builds its own small data in each test,
  //    with made-up numbers, so it isn't about the cast either.
  if (q.tests?.length) return [];

  // 1. Named by the author.
  if (q.players && q.players.length > 0) {
    const picked = q.players
      .map(lookup)
      .filter((p): p is FeaturedPlayer => Boolean(p));
    if (picked.length > 0) return picked.slice(0, max);
  }

  // 2. A position the question talks about.
  const text = `${q.title} ${q.prompt}`;
  const positions = POSITION_WORDS.filter(([re]) => re.test(text)).map(
    ([, pos]) => pos,
  );
  if (positions.length > 0) {
    const picked = RANKED_PLAYERS.filter((n) =>
      positions.includes(POSITION[n]),
    )
      .map(lookup)
      .filter((p): p is FeaturedPlayer => Boolean(p));
    if (picked.length > 0) return picked.slice(0, max);
  }

  // 3. A stable slice of the roster, so the faces differ per question and
  //    hold still per render.
  const start = hashId(q.id) % RANKED_PLAYERS.length;
  const out: FeaturedPlayer[] = [];
  for (let i = 0; out.length < max && i < RANKED_PLAYERS.length; i++) {
    const p = lookup(RANKED_PLAYERS[(start + i) % RANKED_PLAYERS.length]);
    if (p) out.push(p);
  }
  return out;
}
