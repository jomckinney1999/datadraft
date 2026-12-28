/**
 * What the site search can find. Built from the same lists the pages use, so
 * a new question or course shows up the moment it ships — no separate index
 * to keep in sync.
 *
 * Kept small and DOM-free so the search dialog can import it from a client
 * component without dragging in engines or datasets.
 */

import { COURSES } from "@/lib/courses";
import { INTERVIEW_CASES } from "@/lib/interview-cases";
import { liveProjects } from "@/lib/projects";
import { LANG_LABEL, LIVE_QUESTIONS } from "@/lib/questions";
import { isSportLive } from "@/lib/sport";
import { NAV } from "@/lib/nav";
import { EXCEL_GUIDE, GUIDES_BASE, PANDAS_GUIDE, PATTERN_GUIDES, TOPIC_GUIDES } from "@/lib/pattern-guides";
import { TOPICS } from "@/lib/topics";

export type SearchHit = {
  href: string;
  title: string;
  blurb: string;
  kind: "page" | "guide" | "topic" | "question" | "course" | "project" | "case";
  /** Lowercased haystack for matching. */
  needle: string;
};

function hit(
  kind: SearchHit["kind"],
  href: string,
  title: string,
  blurb: string,
  extra = "",
): SearchHit {
  return {
    kind,
    href,
    title,
    blurb,
    needle: `${title} ${blurb} ${extra}`.toLowerCase(),
  };
}

/** Flat list, pages first, then the catalogues. Built once per module load. */
export const SEARCH_INDEX: SearchHit[] = (() => {
  const pages: SearchHit[] = [
    hit("page", "/", "Home", "The front door"),
    hit("page", "/dashboard", "Dashboard", "Your locker — what's next"),
    hit("page", "/account", "Account", "Sign in, save progress"),
    hit("page", "/welcome", "Start here", "A map of the site"),
    hit("page", "/data", "The data", "Where every row comes from"),
    hit("page", "/field", "Practice Field", "Free-play SQL on this season"),
    hit("page", "/excel", "Spreadsheet", "Real formulas on a real workbook"),
    hit("page", "/questions/duel", "Stat Duel", "Five head-to-heads on real numbers"),
    hit("page", "/questions/teasers", "SQL Teasers", "Quick multiple choice brain teasers", "multiple choice quiz mcq refresher brain teaser duolingo"),
    hit("page", "/questions/roll-call", "Roll Call", "Name every player on a real list, then see the SQL", "trivia grid list name every player daily game"),
    hit("page", "/draft", "Draft Room", "Draft a real season, scouting with SQL"),
    hit("page", "/learn/rapid", "Rapid Fire", "Twelve seconds a question"),
    hit("page", "/learn/arcade", "Arcade", "Pattern Call, Foul Call, Film Room Match", "prep games foul pattern"),
    hit("page", "/questions/mock", "Mock SQL screens", "Timed phone or technical screen"),
    hit("page", "/questions/prep", "Hiring prep", "Drill patterns, then OA, SQL screen, take-home", "interview analyst oa funnel patterns"),
    hit("page", "/account#locker", "Your locker", "Callsign, jersey, kit, tenure rank and level", "character avatar rank level undrafted rookie hall of famer"),
    hit("page", "/questions/screen", "Analyst Screen", "Timed online assessment: SQL plus multiple choice", "oa assessment stats a/b"),
    hit("page", "/projects/challenge", "Data Challenge", "A take-home on messy data with a rubric", "take-home market pulse dq"),
    hit("page", "/pricing", "Season Pass", "Free vs Season Pass — pricing and the founding offer"),
    hit("page", "/achievements", "Hall of Fame", "Trophies and achievements you've earned", "hof badges enshrined"),
  ];

  for (const section of NAV) {
    for (const group of section.groups) {
      for (const item of group.items) {
        if (pages.some((p) => p.href === item.href)) continue;
        pages.push(hit("page", item.href, item.label, item.blurb));
      }
    }
  }

  const questions = LIVE_QUESTIONS.map((q) =>
    hit(
      "question",
      `/questions/${q.id}`,
      q.title,
      `${LANG_LABEL[q.lang]} · ${q.difficulty}`,
      `${q.tags.join(" ")} ${q.ask} ${q.prompt.slice(0, 120)}`,
    ),
  );

  const courses = COURSES.map((c) =>
    hit(
      "course",
      c.moduleId ? `/learn/track/${c.moduleId}` : "/learn",
      c.title,
      c.blurb,
      c.level,
    ),
  );

  const projects = liveProjects().map((p) =>
    hit("project", `/projects/${p.id}`, p.title, p.blurb, p.skills.join(" ")),
  );

  const cases = INTERVIEW_CASES.map((c) =>
    hit("case", `/projects/case/${c.id}`, c.title, c.blurb, `${c.org} ${c.skills.join(" ")}`),
  );

  // The interview guides and the bank's topic filters are where a search for
  // a technique ("joins", "window functions", "vlookup") should land.
  const guides = [
    ...PATTERN_GUIDES.map((g) => ({ ...g, href: `${GUIDES_BASE}/${g.slug}` })),
    ...TOPIC_GUIDES.map((g) => ({ ...g, href: `${GUIDES_BASE}/${g.slug}` })),
    ...[PANDAS_GUIDE, EXCEL_GUIDE].map((g) => ({ ...g, href: g.path })),
  ].map((g) =>
    hit("guide", g.href, g.h1, "Interview guide with answers and practice", `${g.href.replace(/[/-]/g, " ")} ${g.metaDescription} ${g.mistakes.map((m) => `${m.title} ${m.body}`).join(" ")}`),
  );
  const filters = [
    isSportLive("mlb")
      ? hit("topic", "/questions?sport=mlb", "Baseball questions", "SQL on real MLB games and box scores", "mlb baseball")
      : hit("topic", "/data#mlb", "Baseball", "Coming soon. The data it will run on", "mlb baseball"),
    isSportLive("nba")
      ? hit("topic", "/questions?sport=nba", "Basketball questions", "SQL on real NBA games and box scores", "nba basketball hoops")
      : hit("topic", "/data#nba", "Basketball", "Coming soon. The data it will run on", "nba basketball hoops"),
    hit("topic", "/questions?lang=python", "Python questions", "pandas and core Python, graded in your browser", "python pandas"),
    hit("topic", "/questions?lang=r", "R questions", "dplyr in your browser", "r dplyr tidyverse"),
    hit("topic", "/questions?lang=excel", "Excel questions", "Real formulas, graded on the value", "excel spreadsheet formula vlookup xlookup"),
  ];
  const topics = TOPICS.map((t) =>
    hit("topic", `/questions?topic=${t.id}`, `${t.name} questions`, t.blurb, t.id.replace(/-/g, " ")),
  );

  return [...pages, ...guides, ...filters, ...topics, ...courses, ...projects, ...cases, ...questions];
})();

const KIND_RANK: Record<SearchHit["kind"], number> = {
  page: 0,
  guide: 1,
  topic: 1,
  course: 2,
  project: 3,
  case: 4,
  question: 5,
};

/**
 * Ranked matches for a query. Empty query → nothing (the dialog shows
 * suggestions separately). Caps the list so a one-letter search can't dump
 * the whole bank into the panel.
 */
export function searchSite(query: string, limit = 12): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);

  const scored: { hit: SearchHit; score: number }[] = [];
  for (const h of SEARCH_INDEX) {
    if (!words.every((w) => h.needle.includes(w))) continue;
    let score = KIND_RANK[h.kind] * 10;
    const title = h.title.toLowerCase();
    if (title.startsWith(q)) score -= 30;
    else if (title.includes(q)) score -= 15;
    else if (words.every((w) => title.includes(w))) score -= 8;
    scored.push({ hit: h, score });
  }

  scored.sort((a, b) => a.score - b.score || a.hit.title.localeCompare(b.hit.title));
  return scored.slice(0, limit).map((s) => s.hit);
}

/** A few doors to show before anyone types. */
export const SEARCH_SUGGESTIONS: SearchHit[] = [
  hit("page", "/questions", "Question bank", "Today's question and the whole bank"),
  hit("page", "/learn", "Courses", "SQL, Python, Excel, R and more"),
  hit("page", "/questions/duel", "Stat Duel", "Five head-to-heads, no code"),
  hit("page", "/draft", "Draft Room", "Scout with SQL, draft a season"),
  hit("page", "/projects/my-league-scorecard", "Your League Scorecard", "Chart your own fantasy league"),
];
