/**
 * Test players: switchable learners for trying the site as different people
 * (2026-12-05, from "can we set up test accounts now to practice on the
 * platform?"). Real accounts need Supabase, which is paused, and even with it
 * a magic link per persona is a slow way to test. So a test player is a
 * snapshot of this browser's own DataDraft storage: every `sqlsports.*` key
 * in localStorage, saved under a name and put back on demand.
 *
 * That makes switching exact, because it's the same storage the real pages
 * read (progress, drafts, saved questions, duel and draft history, the sport
 * and the look), the rule the test bench has always kept: no mock mode.
 *
 * Personas are starting points built from real lesson and question ids, so
 * a persona never names a lesson that doesn't exist.
 */

import { EMPTY_PROGRESS, type Progress } from "@/lib/progress";
import type { Sport } from "@/lib/sport";

const PREFIX = "sqlsports.";
/** The saved players themselves, never part of a snapshot. */
export const PLAYERS_KEY = "sqlsports.testplayers.v1";
/** Which player this browser is playing as, never part of a snapshot. */
export const ACTIVE_KEY = "sqlsports.testplayer.active";
const OWN_KEYS = new Set([PLAYERS_KEY, ACTIVE_KEY]);

export type Snapshot = Record<string, string>;
export type SavedPlayer = { name: string; savedAt: string; data: Snapshot };

/** Every DataDraft key in this browser's localStorage, as stored. */
export function snapshotStorage(): Snapshot {
  const out: Snapshot = {};
  try {
    const ls = window.localStorage;
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (!k || !k.startsWith(PREFIX) || OWN_KEYS.has(k)) continue;
      const v = ls.getItem(k);
      if (v !== null) out[k] = v;
    }
  } catch {
    /* storage blocked */
  }
  return out;
}

/** Replace this browser's DataDraft storage with a snapshot. */
export function restoreSnapshot(snap: Snapshot) {
  try {
    const ls = window.localStorage;
    const doomed: string[] = [];
    for (let i = 0; i < ls.length; i++) {
      const k = ls.key(i);
      if (k && k.startsWith(PREFIX) && !OWN_KEYS.has(k)) doomed.push(k);
    }
    doomed.forEach((k) => ls.removeItem(k));
    Object.entries(snap).forEach(([k, v]) => ls.setItem(k, v));
    // The home page's title screen remembers itself per tab; let a new
    // player see it.
    window.sessionStorage.removeItem("sqlsports.gate.v1");
  } catch {
    /* storage blocked */
  }
}

export function savedPlayers(): SavedPlayer[] {
  try {
    const raw = window.localStorage.getItem(PLAYERS_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list as SavedPlayer[]) : [];
  } catch {
    return [];
  }
}

function writePlayers(list: SavedPlayer[]) {
  try {
    window.localStorage.setItem(PLAYERS_KEY, JSON.stringify(list));
  } catch {
    /* full or blocked */
  }
}

export function activePlayer(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

function setActive(name: string | null) {
  try {
    if (name) window.localStorage.setItem(ACTIVE_KEY, name);
    else window.localStorage.removeItem(ACTIVE_KEY);
  } catch {
    /* blocked */
  }
}

/** Save what's in this browser now under a name (replacing one of that name). */
export function savePlayer(name: string) {
  const clean = name.trim().slice(0, 40);
  if (!clean) return;
  const list = savedPlayers().filter((p) => p.name !== clean);
  list.unshift({ name: clean, savedAt: new Date().toISOString(), data: snapshotStorage() });
  writePlayers(list);
  setActive(clean);
}

export function deletePlayer(name: string) {
  writePlayers(savedPlayers().filter((p) => p.name !== name));
  if (activePlayer() === name) setActive(null);
}

/**
 * Switch to a saved player. Whoever was playing is saved first under their
 * own name (or "Autosave"), so a switch never loses anyone's progress.
 */
export function switchTo(name: string) {
  const target = savedPlayers().find((p) => p.name === name);
  if (!target) return;
  savePlayer(activePlayer() ?? "Autosave");
  restoreSnapshot(target.data);
  setActive(name);
}

/* ── Personas ───────────────────────────────────────────── */

export type PersonaId = "rookie" | "regular" | "grinder" | "baseball" | "hoops";

export type Persona = {
  id: PersonaId;
  name: string;
  who: string;
  tests: string;
  /** Lives on this sport's site, so it's offered only while that sport is open. */
  sport?: Sport;
};

export const PERSONAS: Persona[] = [
  {
    id: "rookie",
    name: "Rookie",
    who: "First visit. Nothing chosen, nothing solved.",
    tests: "The Choose your sport screen, the title gate, the New here? card and empty states.",
  },
  {
    id: "regular",
    name: "Weekend regular",
    who: "Football. A third of SQL Fundamentals, 25 easy questions, a 6-day streak last played yesterday.",
    tests: "Coach's streak nag, Up next, In progress and Continue, the daily keeping a streak alive.",
  },
  {
    id: "grinder",
    name: "Interview grinder",
    who: "Football. SQL Fundamentals done, half of Advanced SQL, 90 SQL questions, a 21-day streak played today, the minimal look.",
    tests: "The analyst path mid-way, the pattern grid, Pick one for me, rank and Hall of Fame, the minimal look.",
  },
  {
    id: "baseball",
    name: "Baseball fan",
    who: "Baseball site, five MLB questions solved.",
    tests: "The MLB site: switcher, daily, warm-up, faces and what's hidden for non-football sports.",
    sport: "mlb",
  },
  {
    id: "hoops",
    name: "Hoops fan",
    who: "Basketball site, nothing solved yet.",
    tests: "The NBA site from a fresh start, with the sport already chosen.",
    sport: "nba",
  },
];

export type PersonaInputs = {
  /** Live lesson ids per course, in order (LIVE_LESSONS). */
  lessons: Record<string, string[]>;
  /** Every question's id, language, level and sport. */
  questions: { id: string; lang: string; difficulty: "easy" | "medium" | "hard"; sport: string }[];
  /** Today in UTC (what Progress uses) and in the league's time zone. */
  today: string;
  yesterday: string;
  leagueToday: string;
  leagueYesterday: string;
};

const XP: Record<string, number> = { easy: 10, medium: 20, hard: 35 };
/** What a cleared lesson is worth, roughly: five plays at 10 XP. */
const LESSON_XP = 50;

/** The storage a persona starts from: a full snapshot, ready to restore. */
export function personaSnapshot(id: PersonaId, x: PersonaInputs): Snapshot {
  const p: Progress = { ...EMPTY_PROGRESS };
  const extra: Snapshot = {};
  const solve = (ids: string[]) => {
    p.solvedQuestions = ids;
    p.xp += ids.reduce((n, qid) => n + (XP[x.questions.find((q) => q.id === qid)?.difficulty ?? "easy"] ?? 10), 0);
  };
  const lessons = (ids: string[]) => {
    p.completedLessons = ids;
    p.xp += ids.length * LESSON_XP;
  };
  const pick = (f: (q: PersonaInputs["questions"][number]) => boolean, n: number) =>
    x.questions.filter(f).slice(0, n).map((q) => q.id);
  /**
   * The solve calendar (lib/solve-log.ts) to match: a run of `run` days in a
   * row ending on `end`, then the rest scattered over the weeks before it,
   * every few days. Deterministic, so a persona always looks the same.
   */
  const calendar = (ids: string[], end: string, run: number) => {
    const log: Record<string, string[]> = {};
    const day = (back: number) => {
      const d = new Date(`${end}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - back);
      return d.toISOString().slice(0, 10);
    };
    ids.forEach((qid, i) => {
      const back = i < run * 2 ? i % run : run + 1 + ((i * 3) % 120);
      (log[day(back)] ??= []).push(qid);
    });
    extra["sqlsports.solvelog.v1"] = JSON.stringify(log);
  };
  const seen = () => {
    extra["sqlsports.welcome.v1"] = x.today;
  };

  switch (id) {
    case "rookie":
      break;
    case "regular": {
      p.username = "Weekend Regular";
      p.draftedTrack = "sql-fundamentals";
      const sf = x.lessons["sql-fundamentals"] ?? [];
      lessons(sf.slice(0, Math.ceil(sf.length / 3)));
      solve(pick((q) => q.lang === "sql" && q.sport === "nfl" && q.difficulty === "easy", 25));
      calendar(p.solvedQuestions, x.leagueYesterday, 6);
      p.streak = 6;
      p.lastActiveDay = x.yesterday;
      p.daysActive = 11;
      p.qotdStreak = 4;
      p.qotdLastDay = x.leagueYesterday;
      p.tickets = 120;
      p.bestCombo = 7;
      p.favoriteTeam = "DET";
      p.jersey = 12;
      extra["sqlsports.sport.v1"] = "nfl";
      seen();
      break;
    }
    case "grinder": {
      p.username = "Interview Grinder";
      p.draftedTrack = "sql-advanced";
      const sf = x.lessons["sql-fundamentals"] ?? [];
      const sa = x.lessons["sql-advanced"] ?? [];
      lessons([...sf, ...sa.slice(0, Math.ceil(sa.length / 2))]);
      const easy = pick((q) => q.lang === "sql" && q.sport === "nfl" && q.difficulty === "easy", 40);
      const medium = pick((q) => q.lang === "sql" && q.sport === "nfl" && q.difficulty === "medium", 35);
      const hard = pick((q) => q.lang === "sql" && q.sport === "nfl" && q.difficulty === "hard", 15);
      solve([...easy, ...medium, ...hard]);
      calendar(p.solvedQuestions, x.leagueToday, 21);
      p.streak = 21;
      p.lastActiveDay = x.today;
      p.daysActive = 34;
      p.qotdStreak = 18;
      p.qotdLastDay = x.leagueToday;
      p.tickets = 640;
      p.bestCombo = 23;
      p.perfectLessons = 14;
      p.totalYards = 6400;
      p.byeWeeks = 2;
      p.favoriteTeam = "SF";
      p.jersey = 1;
      p.kitAccent = "gold";
      extra["sqlsports.sport.v1"] = "nfl";
      extra["sqlsports.look.v1"] = "minimal";
      seen();
      break;
    }
    case "baseball": {
      p.username = "Baseball Fan";
      solve(pick((q) => q.sport === "mlb", 5));
      calendar(p.solvedQuestions, x.leagueToday, 2);
      p.streak = 2;
      p.lastActiveDay = x.today;
      p.daysActive = 2;
      extra["sqlsports.sport.v1"] = "mlb";
      seen();
      break;
    }
    case "hoops":
      p.username = "Hoops Fan";
      extra["sqlsports.sport.v1"] = "nba";
      seen();
      break;
  }

  return { "sqlsports.progress.v1": JSON.stringify(p), ...extra };
}

/** Start playing as a persona (saving whoever was playing first). */
export function playPersona(id: PersonaId, x: PersonaInputs) {
  const persona = PERSONAS.find((q) => q.id === id);
  if (!persona) return;
  savePlayer(activePlayer() ?? "Autosave");
  restoreSnapshot(personaSnapshot(id, x));
  // Saved under its own name, so switching away and back keeps its progress.
  savePlayer(persona.name);
}
