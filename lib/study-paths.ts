/**
 * Two views over courses that already exist.
 *
 * Analyst is SQL, Excel, Python, statistics, then the league scorecard.
 * Engineer starts on those same SQL lessons, then advanced SQL, Python,
 * Git, and the warehouse project. Finished lessons live in
 * progress.completedLessons, so switching the view does not clear them.
 *
 * This is not the interview plan at /questions/prep, and it is not the
 * retired career kit.
 */

export type StudyPathId = "analyst" | "engineer";

export const STUDY_PATH_KEY = "sqlsports.studyPath.v1";

export type StudyStep =
  | { kind: "course"; moduleId: string }
  | {
      kind: "project";
      projectId: string;
      title: string;
      href: string;
      note: string;
    };

export type StudyPath = {
  id: StudyPathId;
  title: string;
  blurb: string;
  steps: StudyStep[];
};

export const STUDY_PATHS: StudyPath[] = [
  {
    id: "analyst",
    title: "Analyst",
    blurb: "SQL, Excel, Python, statistics, then your league scorecard.",
    steps: [
      { kind: "course", moduleId: "sql-fundamentals" },
      { kind: "course", moduleId: "excel" },
      { kind: "course", moduleId: "python" },
      { kind: "course", moduleId: "stats" },
      {
        kind: "project",
        projectId: "my-league-scorecard",
        title: "Your League Scorecard",
        href: "/projects/my-league-scorecard",
        note: "Load your league in the browser.",
      },
    ],
  },
  {
    id: "engineer",
    title: "Engineer",
    blurb: "The same SQL lessons, then advanced SQL, Python, Git, and a warehouse you build on your machine.",
    steps: [
      { kind: "course", moduleId: "sql-fundamentals" },
      { kind: "course", moduleId: "sql-advanced" },
      { kind: "course", moduleId: "python" },
      { kind: "course", moduleId: "git" },
      {
        kind: "project",
        projectId: "nflverse-dbt-warehouse",
        title: "Build the Warehouse",
        href: "/projects/nflverse-dbt-warehouse",
        note: "dbt runs on your machine, not on this page.",
      },
    ],
  },
];

export type BuiltStep = {
  key: string;
  title: string;
  href: string;
  done: number;
  total: number;
  complete: boolean;
  nextHref: string;
  nextLabel: string;
  nextLessonId: string | null;
  note: string;
};

export function studyPathById(id: StudyPathId): StudyPath {
  return STUDY_PATHS.find((p) => p.id === id) ?? STUDY_PATHS[0];
}

export function buildStudyPath(
  path: StudyPath,
  completed: readonly string[],
  liveLessons: Record<string, readonly string[]>,
  courseTitle: (moduleId: string) => string | undefined,
  projectDone: (projectId: string) => boolean,
): BuiltStep[] {
  const steps: BuiltStep[] = [];
  for (const step of path.steps) {
    if (step.kind === "course") {
      const lessons = liveLessons[step.moduleId] ?? [];
      let done = 0;
      let nextId: string | null = null;
      for (const id of lessons) {
        if (completed.includes(id)) done += 1;
        else if (!nextId) nextId = id;
      }
      const title = courseTitle(step.moduleId) ?? step.moduleId;
      const complete = lessons.length > 0 && done === lessons.length;
      steps.push({
        key: step.moduleId,
        title,
        href: nextId ? `/learn/${nextId}` : `/learn/track/${step.moduleId}`,
        done,
        total: lessons.length,
        complete,
        nextHref: nextId ? `/learn/${nextId}` : `/learn/track/${step.moduleId}`,
        nextLabel: done === 0 ? `Start ${title}` : complete ? `Review ${title}` : `Continue ${title}`,
        nextLessonId: nextId,
        note: "",
      });
    } else {
      const complete = projectDone(step.projectId);
      steps.push({
        key: step.projectId,
        title: step.title,
        href: step.href,
        done: complete ? 1 : 0,
        total: 1,
        complete,
        nextHref: step.href,
        nextLabel: step.title,
        nextLessonId: null,
        note: step.note,
      });
    }
  }
  return steps;
}

/** The first step that still has work, or the last step when the path is finished. */
export function currentStudyStep(steps: BuiltStep[]): BuiltStep | null {
  return steps.find((s) => !s.complete) ?? steps[steps.length - 1] ?? null;
}

export function readStudyPathId(): StudyPathId {
  if (typeof window === "undefined") return "analyst";
  try {
    return window.localStorage.getItem(STUDY_PATH_KEY) === "engineer" ? "engineer" : "analyst";
  } catch {
    return "analyst";
  }
}

export function writeStudyPathId(id: StudyPathId): void {
  try {
    window.localStorage.setItem(STUDY_PATH_KEY, id);
    window.dispatchEvent(new Event("sqlsports:study-path"));
  } catch {
    // Storage off: the view stays on this page only.
  }
}
