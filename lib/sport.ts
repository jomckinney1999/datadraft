/**
 * The sports DataDraft covers (2026-12-05: from football only to football,
 * baseball and basketball, so there's a season on every month of the year).
 *
 * Small and data-free on purpose: client components import it to show the
 * picker and to read the remembered choice. Which sport a question belongs
 * to is worked out from its tables (`sportOfTables`), never stored on the
 * question, so the two can't drift: an MLB question is one that queries an
 * mlb_ table. Everything that isn't baseball or basketball is football,
 * including the invented store and app, which are football-themed.
 */

export type Sport = "nfl" | "mlb" | "nba";

export type SportInfo = {
  id: Sport;
  /** What a fan calls it. */
  label: string;
  league: string;
  /** When it's on, in a fan's words. */
  season: string;
  /** One line for the picker. */
  blurb: string;
  /** Calendar months (1–12) with games that matter, for "in season now". */
  months: number[];
};

export const SPORTS: SportInfo[] = [
  {
    id: "nfl",
    label: "Football",
    league: "NFL",
    season: "September to February",
    blurb: "Every NFL game since 2022, fantasy points, play-by-play",
    months: [9, 10, 11, 12, 1, 2],
  },
  {
    id: "mlb",
    label: "Baseball",
    league: "MLB",
    season: "March to October",
    blurb: "Every MLB game since 2023, every at-bat line of 2025",
    months: [3, 4, 5, 6, 7, 8, 9, 10],
  },
  {
    id: "nba",
    label: "Basketball",
    league: "NBA",
    season: "October to June",
    blurb: "Every NBA game since 2023-24, every box score of 2025-26",
    months: [10, 11, 12, 1, 2, 3, 4, 5, 6],
  },
];

export const SPORT_IDS: Sport[] = SPORTS.map((s) => s.id);

/** The choice, per browser. Read before first paint by the inline script in app/layout.tsx. */
export const SPORT_KEY = "sqlsports.sport.v1";

export function isSport(v: unknown): v is Sport {
  return typeof v === "string" && (SPORT_IDS as string[]).includes(v);
}

export function sportInfo(id: Sport): SportInfo {
  return SPORTS.find((s) => s.id === id) ?? SPORTS[0];
}

/** Which sport a question (or any query) is on, from the tables it touches. */
export function sportOfTables(tables: string[]): Sport {
  if (tables.some((t) => t.startsWith("mlb_"))) return "mlb";
  if (tables.some((t) => t.startsWith("nba_"))) return "nba";
  return "nfl";
}

/**
 * The sport a question claims for the whole site, or null when it claims
 * none: an mlb_/nba_ table is that sport, and a real NFL table (the league's
 * or the play-by-play) is football. A question only on the invented store or
 * app, or with no tables (core Python), leaves the choice alone.
 */
export function sportClaimOf(tables: string[], nflTables: string[]): Sport | null {
  if (tables.some((t) => t.startsWith("mlb_"))) return "mlb";
  if (tables.some((t) => t.startsWith("nba_"))) return "nba";
  if (tables.some((t) => nflTables.includes(t))) return "nfl";
  return null;
}

/**
 * Inline script that puts a page's sport on <html> while the HTML parses, so
 * a baseball question never paints the football switcher first.
 */
export function sportClaimScript(s: Sport): string {
  return `try{localStorage.setItem(${JSON.stringify(SPORT_KEY)},${JSON.stringify(s)});document.documentElement.setAttribute("data-sport",${JSON.stringify(s)})}catch(e){}`;
}

/** The sport the browser chose, or null before they've chosen. Safe on the server. */
export function readSport(): Sport | null {
  try {
    const v = localStorage.getItem(SPORT_KEY);
    return isSport(v) ? v : null;
  } catch {
    return null;
  }
}

/** Remember the choice and put it on <html> so CSS that keys on it updates at once. */
export function saveSport(s: Sport): void {
  try {
    localStorage.setItem(SPORT_KEY, s);
  } catch {
    /* private mode: the choice lasts this page */
  }
  if (typeof document !== "undefined") document.documentElement.dataset.sport = s;
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("datadraft:sport", { detail: s }));
}
