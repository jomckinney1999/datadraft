/**
 * The Question of the Day, as a headline rather than a card.
 *
 * Gold-lit panel, the question's art blown up behind it as light, and the
 * players the question is about as ringed headshots — a running-back
 * question shows running backs, "Rolling Form" shows Lamar Jackson. The
 * faces come from `featuredPlayers`, which is deterministic on purpose: a
 * card that reshuffles itself on re-render flickers while you read it.
 *
 * No hooks in here, so it renders from server and client parents alike.
 * `Headshot` is a client component (it needs onError for the fallback) and
 * receives only plain props, which is fine across that boundary.
 *
 * Two variants. `hero` is the full treatment for /questions and the landing
 * page. `compact` is one row for the dashboard, where the card has to share
 * the screen with "Up next" and must not win that argument.
 */

import TransitionLink from "@/components/transition-link";
import DailyShare from "@/components/daily-share";
import { QuestionTask } from "@/components/question-task";
import { FaceCluster } from "@/components/face-cluster";
import type { Question } from "@/lib/questions";
import { DIFFICULTY_XP, LANG_LABEL, TIER_LABEL, TIER_WEEK, WEEKDAY_SHORT, weekdayOf, DAILY_TIERS_FROM } from "@/lib/question-meta";
import { sportOfTables } from "@/lib/sport";
import { featuredPlayers } from "@/lib/question-players";
import type { ReactNode } from "react";
import DifficultyChip from "@/components/difficulty-chip";
import DailyCountdown from "@/components/daily-countdown";

function FlameIcon({ lit }: { lit: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 ${lit ? "text-gold" : "text-ink-muted"}`}
      aria-hidden
    >
      <path
        d="M12 2c1 4-3 5.5-3 9a3 3 0 0 0 6 0c0-1.5-.8-2.6-.8-2.6S17 10 17 13a5 5 0 0 1-10 0c0-4.5 4-6.5 5-11z"
        fill="currentColor"
      />
    </svg>
  );
}

// FaceCluster lives in its own file so the question workspace can use it
// without this card's drawing kit (2026-10-06); re-exported for old imports.
export { FaceCluster };

/**
 * The football SQL daily's week (TIER_WEEK): Rookie on Sundays and
 * Thursdays, Hall of Fame on Saturdays, today's lit. It says when to come
 * back for the one you want.
 */
function TierWeek({ day }: { day: string }) {
  const today = weekdayOf(day);
  return (
    <ol aria-label="This week's daily difficulty" className="mt-5 flex max-w-xl flex-wrap gap-1.5">
      {TIER_WEEK.map((tier, i) => {
        const lit = i === today;
        const litStyle = tier === "hof" || tier === "hard" ? "border-gold bg-gold/15 text-gold" : tier === "medium" ? "border-ice bg-ice/15 text-ice" : "border-turf bg-turf/15 text-turf";
        return (
          <li
            key={i}
            aria-current={lit ? "date" : undefined}
            className={`rounded-lg border px-2 py-1 text-center font-mono text-[10px] uppercase leading-tight tracking-wider ${
              lit ? litStyle : "border-panel-border text-ink-muted"
            }`}
          >
            <span className="block font-bold">{WEEKDAY_SHORT[i]}</span>
            <span className="block">{tier === "hof" ? "★ HoF" : TIER_LABEL[tier]}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function QotdCard({
  question,
  done = false,
  streak = 0,
  hydrated = false,
  variant = "hero",
  art = null,
  day,
}: {
  question: Question;
  /** The hero's drawing, rendered by the caller: importing the drawing kit
   * here put every scene on the dashboard, which shows the compact card
   * with no drawing at all (2026-10-06). */
  art?: ReactNode;
  done?: boolean;
  streak?: number;
  /** Progress has loaded — until then the streak and tick are withheld. */
  hydrated?: boolean;
  variant?: "hero" | "compact";
  /** Today (league day). With it, a football SQL daily shows the week's tiers. */
  day?: string;
}) {
  const players = featuredPlayers(question, variant === "hero" ? 3 : 2);
  const href = `/questions/${question.id}`;
  const xp = DIFFICULTY_XP[question.difficulty];

  if (variant === "compact") {
    return (
      <section className="qotd-hero overflow-hidden rounded-2xl">
        <div className="qotd-sheen" aria-hidden />
        <div className="relative flex items-center gap-4 p-4 sm:p-5">
          <FaceCluster players={players} size={52} names={false} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-gold">
                Question of the day
              </span>
              <DifficultyChip difficulty={question.difficulty} tier={question.tier} />
              {hydrated && !done && <span className="live-dot">Live</span>}
              {hydrated && done && (
                <span className="font-mono text-[10px] uppercase tracking-widest text-turf">
                  ✓ Done
                </span>
              )}
            </div>
            <p className="mt-1 font-display text-lg font-bold text-ink">
              {question.title}
            </p>
            <p className="mt-1 line-clamp-2 text-sm font-semibold leading-relaxed text-ink">
              {question.ask}
            </p>
          </div>
          <div className="hidden shrink-0 text-right sm:block">
            {hydrated && (
              <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                {streak} day{streak === 1 ? "" : "s"} running
              </p>
            )}
            <DailyCountdown className="mt-1 block font-mono text-[10px] uppercase tracking-widest text-ink-muted" />
            <TransitionLink href={href} transition="snap" label="Today's question" className="press btn-gold mt-2 inline-flex">
              {done ? "Replay" : `Solve · +${xp} XP`}
            </TransitionLink>
          </div>
        </div>
        <TransitionLink
          href={href}
          transition="snap"
          label="Today's question"
          className="relative block border-t border-gold/20 px-4 py-3 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-gold sm:hidden"
        >
          {done ? "Replay today's question" : "Solve today's question →"}
        </TransitionLink>
        {hydrated && done && day && (
          <div className="relative px-4 pb-4 sm:px-5 sm:pb-5">
            <DailyShare questionId={question.id} lang={question.lang} day={day} sport={sportOfTables(question.tables)} />
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="qotd-hero overflow-hidden rounded-3xl">
      <div data-deco>{art}</div>
      <div className="qotd-sheen" aria-hidden />

      <div className="relative grid items-center gap-8 p-6 sm:grid-cols-5 sm:p-9">
        <div className="order-2 min-w-0 sm:order-1 sm:col-span-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-gold/60 bg-gold/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-gold shadow-[0_0_24px_-6px_rgb(var(--c-gold)/0.8)]">
              {LANG_LABEL[question.lang]} question of the day
            </span>
            <DifficultyChip difficulty={question.difficulty} tier={question.tier} />
            {/* Rendered from the start and hidden until progress loads, so
                its space is held: appearing after hydration it wrapped this
                row on a phone and pushed the card down (2026-10-06). */}
            {!done && <span className={`live-dot ${hydrated ? "" : "invisible"}`}>Live</span>}
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              +{xp} XP
            </span>
          </div>

          <h2 className="mt-4 font-display text-3xl font-bold leading-[1.05] text-pop sm:text-5xl">
            {question.title}
          </h2>
          <QuestionTask ask={question.ask} returns={question.returns} size="md" className="mt-5 max-w-xl" />
          {day && day >= DAILY_TIERS_FROM && question.lang === "sql" && sportOfTables(question.tables) === "nfl" && (
            <div data-min-hide>
              <TierWeek day={day} />
            </div>
          )}
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            {question.prompt}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <TransitionLink href={href} transition="snap" label="Today's question" className="press btn-gold text-sm">
              {done ? "Solve it again →" : "Attempt now →"}
            </TransitionLink>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-muted ${hydrated ? "" : "invisible"}`}
            >
              <FlameIcon lit={streak > 0} />
              {streak} day{streak === 1 ? "" : "s"} running
            </span>
            <DailyCountdown className="font-mono text-[11px] uppercase tracking-wider text-ink-muted" />
            {hydrated && done && (
              <span className="font-mono text-[11px] uppercase tracking-wider text-turf">
                ✓ Today&apos;s is done
              </span>
            )}
          </div>
          {hydrated && done && day && (
            <DailyShare
              className="mt-5 max-w-xl"
              questionId={question.id}
              lang={question.lang}
              day={day}
              sport={sportOfTables(question.tables)}
            />
          )}
        </div>

        <div className="order-1 flex min-w-0 justify-center sm:order-2 sm:col-span-2">
          <FaceCluster players={players} size={96} />
        </div>
      </div>
    </section>
  );
}
