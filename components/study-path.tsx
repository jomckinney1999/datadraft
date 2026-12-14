"use client";

/**
 * The course sequence. Analyst and engineer are two orders of the same
 * lessons. Switching only changes which order is on screen.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { COURSES } from "@/lib/courses";
import { LIVE_LESSONS } from "@/lib/lesson-index.generated";
import { loadProgress, PROGRESS_EVENT } from "@/lib/progress";
import { readPathInputs } from "@/lib/analyst-path";
import {
  STUDY_PATHS,
  buildStudyPath,
  currentStudyStep,
  readStudyPathId,
  studyPathById,
  writeStudyPathId,
  type StudyPathId,
} from "@/lib/study-paths";

export default function StudyPathPanel() {
  const [pathId, setPathId] = useState<StudyPathId>("analyst");
  const [completed, setCompleted] = useState<string[]>([]);
  const [leagueLoaded, setLeagueLoaded] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setPathId(readStudyPathId());
      setCompleted(loadProgress().completedLessons);
      setLeagueLoaded(Boolean(readPathInputs().marks.leagueLoaded));
      setHydrated(true);
    };
    sync();
    window.addEventListener("sqlsports:study-path", sync);
    window.addEventListener("sqlsports:path", sync);
    window.addEventListener(PROGRESS_EVENT, sync);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, sync);
      window.removeEventListener("sqlsports:study-path", sync);
      window.removeEventListener("sqlsports:path", sync);
    };
  }, []);

  const path = studyPathById(pathId);
  const steps = buildStudyPath(
    path,
    hydrated ? completed : [],
    LIVE_LESSONS,
    (id) => COURSES.find((c) => c.moduleId === id)?.title,
    (id) => id === "my-league-scorecard" && leagueLoaded,
  );
  const current = currentStudyStep(steps);

  return (
    <section id="paths" className="surface mt-6 rounded-2xl border border-panel-border bg-panel p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold text-ink">{path.title}</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-soft">{path.blurb}</p>
          <p className="mt-1 text-sm text-ink-soft">Switching keeps every lesson you have finished.</p>
        </div>
        <div role="group" aria-label="Which path" className="flex rounded-xl border border-panel-border p-1">
          {STUDY_PATHS.map((choice) => (
            <button
              key={choice.id}
              type="button"
              aria-pressed={pathId === choice.id}
              onClick={() => {
                writeStudyPathId(choice.id);
                setPathId(choice.id);
              }}
              className={`rounded-lg px-3 py-1.5 font-display text-sm font-bold ${
                pathId === choice.id ? "bg-turf text-night" : "text-ink-soft hover:text-ink"
              }`}
            >
              {choice.title}
            </button>
          ))}
        </div>
      </div>

      <ol className="mt-4 space-y-2">
        {steps.map((step, index) => {
          const course = COURSES.find((c) => c.moduleId === step.key);
          const note = step.note || course?.runs || "";
          const open = current?.key === step.key;
          return (
            <li key={step.key}>
              <Link
                href={step.href}
                className={`group flex items-center gap-3.5 rounded-xl border px-3.5 py-3 transition-colors ${
                  open
                    ? "border-turf/50 bg-turf/5 hover:bg-turf/10"
                    : "border-panel-border hover:border-ink-muted/40 hover:bg-panel-hover"
                }`}
              >
                {/* The step's number on a disc: lit on the step you're on, a
                    tick once it's done. */}
                <span
                  aria-hidden
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-[12px] font-bold ${
                    hydrated && step.complete
                      ? "border-turf bg-turf text-night"
                      : open
                        ? "border-turf/70 bg-turf/15 text-turf"
                        : "border-panel-border bg-night/40 text-ink-muted"
                  }`}
                >
                  {hydrated && step.complete ? "✓" : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-sm font-bold text-ink">{step.title}</span>
                  {note && <span className="mt-0.5 block text-xs text-ink-muted">{note}</span>}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-mono text-[11px] text-ink-muted">
                    {hydrated ? (step.complete ? "Done" : `${step.done}/${step.total}`) : "—"}
                  </span>
                  <span aria-hidden className="block h-1 w-16 overflow-hidden rounded-full bg-night/60">
                    <span
                      className="block h-full rounded-full bg-turf"
                      style={{ width: `${hydrated && step.total ? Math.round((step.done / step.total) * 100) : 0}%` }}
                    />
                  </span>
                </span>
                <span aria-hidden className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink">
                  →
                </span>
              </Link>
            </li>
          );
        })}
      </ol>

      {current && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link href={current.nextHref} className="press btn-turf">
            {current.complete ? "Review the path" : current.done > 0 ? "Continue" : "Start here"}
          </Link>
          <Link href="/questions/prep" className="text-sm text-ink-soft underline underline-offset-2 hover:text-ink">
            Interview practice stays on its own plan
          </Link>
        </div>
      )}
    </section>
  );
}
