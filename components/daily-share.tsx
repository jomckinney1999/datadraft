"use client";

/**
 * Today's daily, solved: the squares, the line to paste and the buttons to
 * send it, Wordle-style. It reads the attempt log rather than the page's own
 * state, so the result is still there after a reload, on the bank's daily
 * card, and on another device once the log has synced. It renders nothing
 * until that question has an accepted try today.
 */

import { useEffect, useState } from "react";
import {
  copyText,
  dailyNumber,
  dailyOutcome,
  dailyShareMessage,
  encodeDailyResult,
  shareText,
  triesSquares,
  withIdentity,
  type DailyOutcome,
} from "@/lib/daily-share";
import { ATTEMPTS_EVENT, loadAttempts } from "@/lib/attempt-log";
import { liveQotdStreak, loadProgress, onProgressChange } from "@/lib/progress";
import { shareIdentity } from "@/lib/tenure";
import { LANG_LABEL, type QuestionLang } from "@/lib/question-meta";
import { sportInfo, type Sport } from "@/lib/sport";
import { SITE_URL } from "@/lib/site";

export default function DailyShare({
  questionId,
  lang,
  day,
  sport = "nfl",
  className = "",
}: {
  questionId: string;
  lang: QuestionLang;
  day: string;
  sport?: Sport;
  className?: string;
}) {
  const [outcome, setOutcome] = useState<DailyOutcome | null>(null);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const read = () => {
      const o = dailyOutcome(loadAttempts()[questionId] ?? [], day);
      setOutcome(o);
      if (!o) return;
      const progress = loadProgress();
      const n = dailyNumber(day);
      setMessage(
        withIdentity(
          dailyShareMessage({
            lang: LANG_LABEL[lang],
            sportLabel: sport === "nfl" ? null : sportInfo(sport).label,
            number: n,
            tries: o.tries,
            hints: o.hints,
            streak: liveQotdStreak(progress, day),
            url: `${SITE_URL}/questions/${questionId}/vs/${encodeDailyResult(n, o.tries)}`,
          }),
          shareIdentity(progress),
        ),
      );
    };
    read();
    window.addEventListener(ATTEMPTS_EVENT, read);
    window.addEventListener("storage", read);
    const off = onProgressChange(read);
    return () => {
      window.removeEventListener(ATTEMPTS_EVENT, read);
      window.removeEventListener("storage", read);
      off();
    };
  }, [questionId, lang, day, sport]);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2500);
    return () => window.clearTimeout(t);
  }, [note]);

  if (!outcome) return null;

  return (
    <div className={`rounded-xl border border-gold/40 bg-gold/10 p-3 ${className}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-mono text-lg tracking-[0.12em]" aria-hidden>
          {triesSquares(outcome.tries)}
        </span>
        <span className="text-sm text-ink">
          Today&apos;s question in <strong>{outcome.tries}</strong> {outcome.tries === 1 ? "try" : "tries"}
          {outcome.hints === 0 ? ", no hints." : `, ${outcome.hints} ${outcome.hints === 1 ? "hint" : "hints"}.`}
        </span>
      </div>
      <pre
        className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-panel-border bg-night/50 px-3 py-2 font-mono text-[12px] leading-relaxed text-ink-soft"
        aria-label="Your result, ready to paste"
      >
        {message}
      </pre>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={async () => {
            const how = await shareText(message);
            setNote(how === "copied" ? "Copied" : how === "failed" ? "Couldn't share" : null);
          }}
          className="press btn-gold text-xs"
        >
          Share with friends
        </button>
        <button
          type="button"
          onClick={async () => setNote((await copyText(message)) ? "Copied" : "Couldn't copy")}
          className="press rounded-lg border border-gold/60 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-gold transition-colors hover:bg-gold/15"
        >
          Copy result
        </button>
        <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted" role="status" aria-live="polite">
          {note ?? "The link opens the same question with your score to beat"}
        </span>
      </div>
    </div>
  );
}
