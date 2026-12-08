/**
 * The course catalog shown on /learn.
 *
 * A "course" here is the learner-facing product (SQL, Tableau, Excel …). Where
 * lessons already exist, `moduleId` points at the matching module in
 * lib/curriculum.ts and the card links into that roadmap. Where they don't,
 * `moduleId` is null and the card is marked "In build" — never dressed up as
 * ready. SQL ships as three tiered courses (Fundamentals → Intermediate →
 * Advanced) rather than one; every other language is still one card. Full
 * lesson-by-lesson plans live in docs/COURSE-CATALOG.md.
 *
 * `lessons` is the number you can play today. It matches `LIVE_LESSONS`
 * for that module (counted 8 Dec 2026). The longer plan stays in
 * docs/COURSE-CATALOG.md and is not shown as if it were already built.
 * `hours` is still the planned length.
 */

import { ALL_MODULE } from "./all-module";

export type CourseStatus = "live" | "building";

export type Course = {
  id: string;
  /** Module id in lib/curriculum.ts, or null when nothing is built yet. */
  moduleId: string | null;
  title: string;
  /** Short mark shown on the card thumbnail. */
  mark: string;
  blurb: string;
  hours: number;
  /** Lessons you can play today. Matches LIVE_LESSONS for moduleId. */
  lessons: number;
  projects: number;
  level: string;
  accent: "turf" | "gold";
  status: CourseStatus;
  /**
   * True when this course grades the learner's SQL, Python, R, or Excel.
   * A chart builder or a DAX measure is not this: Tableau, Power BI, and Git
   * stay lessons, because those products are not hosted here.
   */
  liveCode: boolean;
  /** One line on the card. What the page runs. */
  runs: string;
};

/**
 * Units whose product statement is taught, not executed.
 * Views, temp tables, triggers, and CREATE INDEX return no result grid, so
 * the grader cannot check them. A SELECT or an EXPLAIN on the same unit
 * still runs.
 */
export const LESSON_ONLY_UNITS: Record<string, string> = {
  u20: "Lesson. This page does not run CREATE VIEW.",
  "sa-temp": "The SELECT runs. CREATE TEMP TABLE is a lesson.",
  u21: "Lesson. This page does not run CREATE TRIGGER.",
  u22: "EXPLAIN runs here. CREATE INDEX is a lesson.",
};

export const COURSES: Course[] = [
  {
    id: "sql-fundamentals",
    moduleId: "sql-fundamentals",
    title: "SQL Fundamentals",
    mark: "SQL",
    blurb:
      "Sixteen modules in order, from what a table is through JOINs and a capstone. Every module has lessons you can play.",
    hours: 10,
    lessons: 36,
    projects: 2,
    level: "Beginner",
    accent: "turf",
    status: "live",
    liveCode: true,
    runs: "Your SQL runs here.",
  },
  {
    // CTEs/recursion and EXPLAIN QUERY PLAN run real, gradable query
    // exercises. Views, temp tables, triggers, and CREATE INDEX itself are
    // mc/fill-only, same treatment as Git — SQLite's DDL statements return no
    // rows, so the query-diff grader can't safely check them (see the
    // "Advanced SQL" section of docs/COURSE-CATALOG.md for why). The
    // capstone (spec §1.14) isn't a curriculum.ts lesson; it uses the
    // existing public.capstones submission flow, which is why `projects: 1`
    // below has no matching unit in lib/curriculum.ts.
    id: "sql-advanced",
    moduleId: "sql-advanced",
    title: "Advanced SQL",
    mark: "SQL II",
    blurb:
      "CTEs, window functions, and the queries after that, run here. Views, indexes, and triggers are lessons on the same path.",
    hours: 6,
    lessons: 45,
    projects: 1,
    level: "Advanced",
    accent: "turf",
    status: "live",
    liveCode: true,
    runs: "Your queries run here. Views and indexes are lessons.",
  },
  {
    id: "python",
    moduleId: "python",
    title: "Python & pandas",
    mark: "Py",
    blurb:
      "Variables to DataFrames, with real Python executing as you type. Every SQL verb you know has a pandas twin — you already understand half of it.",
    hours: 14,
    lessons: 12,
    projects: 1,
    level: "Beginner → Advanced",
    accent: "gold",
    status: "live",
    liveCode: true,
    runs: "Your Python runs here.",
  },
  {
    id: "stats",
    moduleId: "stats",
    title: "Statistics That Hold Up",
    mark: "Stat",
    blurb:
      "Sample size, significance, and regression to the mean. The course that stops you confidently reporting a fluke — and the reason anyone trusts your numbers.",
    hours: 11,
    lessons: 10,
    projects: 1,
    level: "Beginner → Advanced",
    accent: "turf",
    status: "live",
    liveCode: true,
    runs: "Later lessons run Python. The first ones are judgment.",
  },
  {
    id: "excel",
    moduleId: "excel",
    title: "Excel for Analysts",
    mark: "XL",
    blurb:
      "Lookups, PivotTables, and formulas that run in this browser, graded on the value they produce.",
    hours: 10,
    lessons: 17,
    projects: 1,
    level: "Beginner → Advanced",
    accent: "gold",
    status: "live",
    liveCode: true,
    runs: "Your formulas run here.",
  },
  {
    id: "tableau",
    moduleId: "tableau",
    title: "Tableau for Data Visualization",
    mark: "Tab",
    blurb:
      "What a Tableau view, calculation, and dashboard are for. You build a chart here. The Tableau file is made in Tableau Public.",
    hours: 10,
    lessons: 12,
    projects: 2,
    level: "Beginner → Advanced",
    accent: "turf",
    status: "live",
    liveCode: false,
    runs: "Lessons, plus a chart builder. Not Tableau.",
  },
  {
    id: "powerbi",
    moduleId: "powerbi",
    title: "Power BI & DAX",
    mark: "PBI",
    blurb:
      "What a model and a DAX measure are for. You write the measure here. Power BI Desktop is not on this page.",
    hours: 11,
    lessons: 12,
    projects: 2,
    level: "Beginner → Advanced",
    accent: "gold",
    status: "live",
    liveCode: false,
    runs: "Lessons, plus a DAX builder. Not Power BI.",
  },
  {
    id: "git",
    moduleId: "git",
    title: "Git & GitHub",
    mark: "Git",
    blurb:
      "What commits, branches, and pull requests do, and the README that carries a project. Git runs on your machine.",
    hours: 6,
    lessons: 10,
    projects: 1,
    level: "Beginner → Intermediate",
    accent: "turf",
    status: "live",
    liveCode: false,
    runs: "Lessons. Git runs on your machine.",
  },
  {
    id: "r",
    moduleId: "r",
    title: "R & the Tidyverse",
    mark: "R",
    blurb:
      "dplyr runs live in your browser; ggplot2 is taught, not drawn here. A huge share of public sports analytics is published in R — reading it is a real edge.",
    hours: 9,
    lessons: 10,
    projects: 1,
    level: "Beginner → Intermediate",
    accent: "gold",
    status: "live",
    liveCode: true,
    runs: "Your R runs here.",
  },
  {
    id: "ai",
    moduleId: "ai",
    title: "LLMs & AI for Analysts",
    mark: "AI",
    blurb:
      "How to prompt, what to check, and why a generated query still has to be run by you.",
    hours: 9,
    lessons: 10,
    projects: 1,
    level: "Beginner → Intermediate",
    accent: "turf",
    status: "live",
    liveCode: false,
    runs: "Lessons. No model runs here.",
  },
];

/** The combined pathway, presented as its own card ahead of the grid. */
export const ALL_IN_ONE = {
  moduleId: ALL_MODULE,
  title: "The All-in-One Pathway",
  blurb:
    "Every course in the order a career-changer should take them, ending in one capstone that touches all of them.",
};

export function courseById(id: string): Course | undefined {
  return COURSES.find((c) => c.id === id);
}

export function courseByModule(moduleId: string): Course | undefined {
  return COURSES.find((c) => c.moduleId === moduleId);
}
