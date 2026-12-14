"use client";

/**
 * The bank's "your season" panel, LeetCode's profile card in our colours:
 * a ring of solved out of the bank, Easy / Medium / Hard bars, the solve
 * streak, and the submission calendar (one square per day, brighter for
 * more solves).
 *
 * Rendered after mount only (it reads localStorage), with a fixed height so
 * nothing below it jumps when it fills in.
 */

import { useEffect, useMemo, useRef } from "react";
import { calendarWeeks, nextMilestone, solveStreak, solvedInLast, type SolveLog } from "@/lib/solve-log";

type Diff = "easy" | "medium" | "hard";

const DIFF_TEXT: Record<Diff, string> = { easy: "text-turf", medium: "text-ice", hard: "text-gold" };
const DIFF_BAR: Record<Diff, string> = { easy: "bg-turf", medium: "bg-ice", hard: "bg-gold" };
const DIFF_LABEL: Record<Diff, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function SolveStats({
  items,
  solved,
  log,
  day,
  qotdStreak,
  qotdDone,
}: {
  items: { id: string; difficulty: Diff }[];
  solved: Set<string>;
  log: SolveLog;
  day: string;
  qotdStreak: number;
  qotdDone: boolean;
}) {
  const by = useMemo(() => {
    const out = { easy: [0, 0], medium: [0, 0], hard: [0, 0] } as Record<Diff, [number, number]>;
    for (const q of items) {
      out[q.difficulty][1]++;
      if (solved.has(q.id)) out[q.difficulty][0]++;
    }
    return out;
  }, [items, solved]);
  const done = by.easy[0] + by.medium[0] + by.hard[0];
  const total = items.length;
  const streak = solveStreak(log, day);
  const weeks = calendarWeeks(log, day, 26);
  const last = solvedInLast(log, day, 182);
  const activeDays = weeks.flat().filter((c) => c && c.n > 0).length;
  const next = nextMilestone(done);
  // The calendar ends on today: on a phone, where it scrolls, start there.
  const cal = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (cal.current) cal.current.scrollLeft = cal.current.scrollWidth;
  }, []);

  // The ring: one arc per difficulty, end to end, in the ramp's colours.
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const arcs = (["easy", "medium", "hard"] as Diff[]).map((d) => {
    const len = total ? (by[d][0] / total) * C : 0;
    const arc = { d, len: Math.round(len * 10) / 10, off: Math.round(offset * 10) / 10 };
    offset += len;
    return arc;
  });

  return (
    <section aria-label="Your progress" className="surface solve-stats mt-4 rounded-2xl border border-panel-border bg-panel p-4 sm:p-5">
      <div className="grid gap-5 md:grid-cols-[auto_1fr]">
        {/* Ring + difficulty bars */}
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden>
              <circle cx="64" cy="64" r={R} fill="none" strokeWidth="9" className="stroke-panel-border" />
              {arcs.map((a) =>
                a.len > 0 ? (
                  <circle
                    key={a.d}
                    cx="64"
                    cy="64"
                    r={R}
                    fill="none"
                    strokeWidth="9"
                    strokeDasharray={`${a.len} ${Math.round(C * 10) / 10}`}
                    strokeDashoffset={-a.off}
                    className={`solve-ring-arc ${a.d === "easy" ? "stroke-turf" : a.d === "medium" ? "stroke-ice" : "stroke-gold"}`}
                  />
                ) : null,
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-3xl font-bold leading-none text-ink">{done}</span>
              <span className="mt-1 font-mono text-[10px] text-ink-muted">/ {total} solved</span>
            </div>
          </div>
          <div className="min-w-[9.5rem] flex-1 space-y-2.5">
            {(["easy", "medium", "hard"] as Diff[]).map((d) => (
              <div key={d}>
                <div className="flex items-baseline justify-between gap-3 text-[12px]">
                  <span className={`font-bold ${DIFF_TEXT[d]}`}>{DIFF_LABEL[d]}</span>
                  <span className="font-mono text-ink-soft">
                    {by[d][0]}
                    <span className="text-ink-muted">/{by[d][1]}</span>
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-night/70">
                  <span
                    className={`block h-full rounded-full ${DIFF_BAR[d]}`}
                    style={{ width: `${by[d][1] ? (by[d][0] / by[d][1]) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
            {next && (
              <p className="font-mono text-[10px] text-ink-muted">
                {done === 0 ? "Solve one to start your count" : `${next - done} more to ${next} solved`}
              </p>
            )}
          </div>
        </div>

        {/* Streaks + calendar */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px]">
            <span className="flex items-center gap-1.5" title="Days in a row with at least one accepted answer">
              <span aria-hidden className={streak.today ? "" : "opacity-40 grayscale"}>🔥</span>
              <span className="font-display text-lg font-bold text-ink">{streak.current}</span>
              <span className="text-ink-soft">day streak</span>
              {!streak.today && streak.current > 0 && (
                <span className="rounded-full border border-gold/40 px-2 py-0.5 font-mono text-[10px] text-gold">solve one today to keep it</span>
              )}
            </span>
            <span className="text-ink-soft">
              Best <span className="font-bold text-ink">{streak.best}</span>
            </span>
            <span className="text-ink-soft" title="Days in a row you solved the daily question">
              Daily <span className="font-bold text-ink">{qotdStreak}</span>
              {qotdDone ? <span className="ml-1 text-turf">✓ today</span> : null}
            </span>
          </div>
          <div ref={cal} className="mt-3 overflow-x-auto pb-1" tabIndex={0} aria-label="Solve calendar, last six months">
            {/* Fixed cells that scroll sideways on a phone; from md the weeks
                share the card's width, so the calendar fills its half. */}
            <div className="flex w-max gap-[3px] md:w-full md:gap-1">
              {weeks.map((col, w) => {
                const start = col.find((c) => c && c.day.endsWith("-01"));
                return (
                  <div key={w} className="relative flex flex-col gap-[3px] pt-4 md:min-w-0 md:flex-1 md:gap-1">
                    {start && (
                      <span className="absolute left-0 top-0 font-mono text-[9px] text-ink-muted">
                        {MONTHS[Number(start.day.slice(5, 7)) - 1]}
                      </span>
                    )}
                    {col.map((c, i) =>
                      c ? (
                        <span
                          key={i}
                          title={`${c.n} solved · ${c.day}`}
                          data-level={c.n === 0 ? 0 : c.n === 1 ? 1 : c.n <= 3 ? 2 : c.n <= 5 ? 3 : 4}
                          className={`solve-cell h-[11px] w-[11px] rounded-[3px] md:aspect-square md:h-auto md:w-full ${c.day === day ? "ring-1 ring-ink/60" : ""}`}
                        />
                      ) : (
                        <span key={i} className="h-[11px] w-[11px] md:aspect-square md:h-auto md:w-full" />
                      ),
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-ink-muted">
            <p>
              {last} solved on {activeDays} day{activeDays === 1 ? "" : "s"} in the last six months
            </p>
            <p aria-hidden className="flex items-center gap-1">
              Less
              {[0, 1, 2, 3, 4].map((l) => (
                <span key={l} data-level={l} className="solve-cell h-[10px] w-[10px] rounded-[3px]" />
              ))}
              More
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
