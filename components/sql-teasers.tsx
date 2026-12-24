"use client";

/**
 * SQL Teasers, played Duolingo style: one question a screen, pick a tile,
 * Check, a coloured bar slides up with the answer and why, Continue. A miss
 * comes back at the end of the set (once), so a set ends on everything right.
 * No clock and nothing to lose: it's a refresher, the opposite of Rapid Fire.
 *
 * The bank is small and comes from the server as a prop (lib/teasers.ts).
 * What you've seen and missed is per browser (sqlsports.teasers.v1), and a new
 * set deals what you missed last time first, then what you haven't seen.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Coach, { celebrationFor } from "@/components/coach";
import SqlBlock from "@/components/sql-block";
import { playSfx } from "@/lib/sfx";
import { awardRapidFire, scoreRapidRound } from "@/lib/rapid-fire";
import {
  LEVEL_LABEL,
  TEASER_SET_SIZE,
  TEASER_TOPICS,
  type Teaser,
  type TeaserTopic,
} from "@/lib/teasers";

const KEY = "sqlsports.teasers.v1";

type Record_ = {
  stats: Record<string, { right: number; wrong: number; last: "right" | "wrong" }>;
  sets: number;
  bestCombo: number;
};
const EMPTY: Record_ = { stats: {}, sets: 0, bestCombo: 0 };

function load(): Record_ {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const r = JSON.parse(raw);
    return { stats: r.stats ?? {}, sets: r.sets ?? 0, bestCombo: r.bestCombo ?? 0 };
  } catch {
    return EMPTY;
  }
}
function save(r: Record_) {
  try {
    localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    /* private mode: the set still plays */
  }
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LEVEL_ORDER: Record<Teaser["level"], number> = { "warm-up": 0, tricky: 1, "brain-burner": 2 };

/**
 * Choose: missed last time first, then never seen, then the rest, shuffled
 * within each. Then play them easiest first, so a set ramps up the way a
 * Duolingo lesson does instead of opening on a brain burner.
 */
function deal(pool: Teaser[], rec: Record_): Teaser[] {
  const missed = pool.filter((t) => rec.stats[t.id]?.last === "wrong");
  const unseen = pool.filter((t) => !rec.stats[t.id]);
  const rest = pool.filter((t) => rec.stats[t.id]?.last === "right");
  return [...shuffle(missed), ...shuffle(unseen), ...shuffle(rest)]
    .slice(0, TEASER_SET_SIZE)
    .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
}

type Phase = "pick" | "play" | "done";
type Slot = { teaser: Teaser; retry: boolean };

const LEVEL_TONE: Record<Teaser["level"], string> = {
  "warm-up": "border-turf/40 bg-turf/10 text-turf",
  tricky: "border-ice/40 bg-ice/10 text-ice",
  "brain-burner": "border-gold/50 bg-gold/10 text-gold",
};

export default function SqlTeasers({ teasers }: { teasers: Teaser[] }) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [topic, setTopic] = useState<TeaserTopic | "all">("all");
  const [rec, setRec] = useState<Record_>(EMPTY);
  const [hydrated, setHydrated] = useState(false);

  const [queue, setQueue] = useState<Slot[]>([]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [solved, setSolved] = useState(0);
  const [firstTry, setFirstTry] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [tickets, setTickets] = useState(0);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const setSize = useRef(TEASER_SET_SIZE);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRec(load());
    setHydrated(true);
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: teasers.length };
    for (const t of teasers) c[t.topic] = (c[t.topic] ?? 0) + 1;
    return c;
  }, [teasers]);

  const seenCount = hydrated ? Object.keys(rec.stats).length : 0;

  const start = useCallback(
    (which: TeaserTopic | "all") => {
      const pool = which === "all" ? teasers : teasers.filter((t) => t.topic === which);
      const dealt = deal(pool, load());
      setTopic(which);
      setQueue(dealt.map((teaser) => ({ teaser, retry: false })));
      setAt(0);
      setPicked(null);
      setChecked(false);
      setSolved(0);
      setFirstTry(0);
      setCombo(0);
      setBestCombo(0);
      setTickets(0);
      setMissedIds([]);
      setSize.current = dealt.length;
      setPhase("play");
      window.scrollTo({ top: 0 });
    },
    [teasers],
  );

  const slot = queue[at] ?? null;
  const right = slot !== null && picked === slot.teaser.answer;

  const check = useCallback(() => {
    if (!slot || picked === null || checked) return;
    setChecked(true);
    const t = slot.teaser;
    const ok = picked === t.answer;
    playSfx(ok ? "correct" : "miss");
    if (ok) {
      setSolved((n) => n + 1);
      if (!slot.retry) setFirstTry((n) => n + 1);
      setCombo((c) => {
        const next = c + 1;
        setBestCombo((b) => Math.max(b, next));
        return next;
      });
    } else {
      setCombo(0);
      // Duolingo's review: a miss comes back at the end of the set, once.
      if (!slot.retry) {
        setQueue((q) => [...q, { teaser: t, retry: true }]);
        setMissedIds((m) => [...m, t.id]);
      }
    }
    // Remember only the first answer of a set, so a retry can't wash a miss.
    if (!slot.retry) {
      const r = load();
      const prev = r.stats[t.id] ?? { right: 0, wrong: 0, last: "right" as const };
      r.stats[t.id] = {
        right: prev.right + (ok ? 1 : 0),
        wrong: prev.wrong + (ok ? 0 : 1),
        last: ok ? "right" : "wrong",
      };
      save(r);
      setRec(r);
    }
  }, [slot, picked, checked]);

  const next = useCallback(() => {
    if (!checked) return;
    if (at + 1 >= queue.length) {
      const total = setSize.current;
      const result = scoreRapidRound({ correct: firstTry, total, bestStreak: bestCombo });
      awardRapidFire(result.tickets);
      const r = load();
      r.sets += 1;
      r.bestCombo = Math.max(r.bestCombo, bestCombo);
      save(r);
      setRec(r);
      setTickets(result.tickets);
      playSfx("complete");
      setPhase("done");
      window.scrollTo({ top: 0 });
      return;
    }
    setAt((i) => i + 1);
    setPicked(null);
    setChecked(false);
  }, [checked, at, queue.length, firstTry, bestCombo]);

  // Keys: 1–4 pick, Enter checks, then continues. Not while typing anywhere.
  useEffect(() => {
    if (phase !== "play") return;
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!slot) return;
      const n = Number(e.key);
      if (!checked && n >= 1 && n <= slot.teaser.choices.length) {
        setPicked(n - 1);
        return;
      }
      if (e.key === "Enter") {
        // A focused button handles its own Enter, except a choice tile:
        // there Enter means Check, as it does in Duolingo.
        if (el && el.tagName === "BUTTON" && !el.classList.contains("teaser-choice")) return;
        e.preventDefault();
        if (checked) next();
        else check();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, slot, checked, check, next]);

  useEffect(() => {
    if (checked) feedbackRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [checked]);

  // ── Pick a topic ────────────────────────────────────────────
  if (phase === "pick") {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="flex items-start gap-4">
          <Coach mood="think" size={84} className="hidden shrink-0 sm:block" />
          <div>
            <p className="label-broadcast text-gold">SQL teasers</p>
            <h1 className="mt-1 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
              Quick SQL brain teasers
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-soft">
              Multiple choice, {TEASER_SET_SIZE} at a time, about two minutes. Read the query, pick what it
              does. No typing, no clock, and a miss just comes back at the end.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => start("all")}
          className="press btn-turf mt-6 flex w-full items-center justify-between gap-4 whitespace-normal rounded-2xl px-5 py-4 text-left font-sans normal-case tracking-normal text-night"
        >
          <span className="min-w-0">
            <span className="block font-display text-xl font-bold">Start a mixed set</span>
            <span className="block text-sm font-medium opacity-80">
              {TEASER_SET_SIZE} from every topic · what you missed last time comes first
            </span>
          </span>
          <span aria-hidden className="font-display text-2xl font-bold">
            →
          </span>
        </button>

        <p className="mt-8 font-mono text-[11px] font-bold uppercase tracking-widest text-ink-muted">
          Or pick a topic
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {TEASER_TOPICS.map((t) => {
            const inTopic = teasers.filter((x) => x.topic === t.id);
            const done = hydrated ? inTopic.filter((x) => rec.stats[x.id]?.last === "right").length : 0;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => start(t.id)}
                className="lift surface rounded-2xl border border-panel-border bg-panel p-4 text-left transition-colors hover:border-turf/40"
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-lg font-bold text-ink">{t.label}</span>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    {counts[t.id] ?? 0} teasers
                  </span>
                </span>
                <span className="mt-1 block text-sm text-ink-soft">{t.blurb}</span>
                <span
                  className="mt-3 block h-1.5 overflow-hidden rounded-full bg-night/60"
                  role="progressbar"
                  aria-label={`${t.label}: ${done} of ${inTopic.length} answered right`}
                  aria-valuemin={0}
                  aria-valuemax={inTopic.length}
                  aria-valuenow={done}
                >
                  <span
                    className="block h-full rounded-full bg-turf transition-[width] duration-500"
                    style={{ width: `${inTopic.length ? (done / inTopic.length) * 100 : 0}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-6 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
          {hydrated && seenCount > 0
            ? `${seenCount} of ${teasers.length} seen · ${rec.sets} set${rec.sets === 1 ? "" : "s"} played · best combo ${rec.bestCombo}`
            : `${teasers.length} teasers, every runnable one checked against SQLite`}
        </p>
      </div>
    );
  }

  // ── Set complete ────────────────────────────────────────────
  if (phase === "done") {
    const total = setSize.current;
    const perfect = firstTry === total;
    const topicLabel = topic === "all" ? "Mixed" : TEASER_TOPICS.find((t) => t.id === topic)?.label;
    return (
      <div className="mx-auto max-w-lg text-center">
        <div className="flex justify-center">
          <Coach mood={perfect ? "dance" : firstTry >= total - 1 ? "clap" : "flex"} size={120} />
        </div>
        <p className="mt-4 label-broadcast text-turf">Set complete · {topicLabel}</p>
        <h2 className="mt-2 font-display text-4xl font-bold text-ink">
          {perfect ? "Perfect set!" : `${firstTry}/${total} first try`}
        </h2>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            { label: "First try", value: `${Math.round((firstTry / total) * 100)}%`, tone: "text-turf" },
            { label: "Best combo", value: `${bestCombo}`, tone: "text-gold" },
            { label: "Tickets", value: `+${tickets}`, tone: "text-ice" },
          ].map((s) => (
            <div key={s.label} className="surface rounded-2xl border border-panel-border bg-panel px-2 py-3">
              <p className={`font-display text-2xl font-bold ${s.tone}`}>{s.value}</p>
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">{s.label}</p>
            </div>
          ))}
        </div>
        {missedIds.length > 0 && (
          <p className="mt-5 text-sm text-ink-soft">
            {missedIds.length === 1 ? "The one you missed comes" : `The ${missedIds.length} you missed come`} first
            next time.
          </p>
        )}
        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => start(topic)}
            className="press btn-turf w-full max-w-xs rounded-xl px-5 py-3 font-mono text-[12px] font-bold uppercase tracking-widest text-night"
          >
            Another set
          </button>
          <button
            type="button"
            onClick={() => setPhase("pick")}
            className="w-full max-w-xs rounded-xl border border-panel-border px-5 py-3 font-mono text-[12px] font-bold uppercase tracking-widest text-ink-soft hover:border-turf/40 hover:text-turf"
          >
            Change topic
          </button>
          <Link href="/questions" className="mt-2 text-sm text-ink-soft underline hover:text-turf">
            Ready to write one? Today&apos;s question →
          </Link>
        </div>
      </div>
    );
  }

  // ── Playing ─────────────────────────────────────────────────
  if (!slot) return null;
  const t = slot.teaser;
  const progress = solved / setSize.current;
  const topicLabel = TEASER_TOPICS.find((x) => x.id === t.topic)?.label;

  return (
    <div className="mx-auto flex min-h-[calc(100svh-7rem)] max-w-2xl flex-col">
      {/* Top: quit, progress, combo */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPhase("pick")}
          aria-label="Leave this set"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl text-ink-muted hover:bg-panel hover:text-ink"
        >
          ×
        </button>
        <div
          className="teaser-progress h-4 flex-1 overflow-hidden rounded-full"
          role="progressbar"
          aria-label="Set progress"
          aria-valuemin={0}
          aria-valuemax={setSize.current}
          aria-valuenow={solved}
        >
          <div className="teaser-progress-fill h-full rounded-full" style={{ width: `${Math.max(progress * 100, 3)}%` }} />
        </div>
        <span
          className={`w-12 shrink-0 text-right font-mono text-sm font-bold tabular-nums ${combo >= 2 ? "text-gold" : "text-ink-muted"}`}
          aria-label={`Combo ${combo}`}
        >
          {combo >= 2 ? `🔥${combo}` : `${solved}/${setSize.current}`}
        </span>
      </div>

      <div className="mt-6 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {slot.retry && (
            <span className="rounded-full border border-gold/50 bg-gold/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-gold">
              ↺ Second look
            </span>
          )}
          <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${LEVEL_TONE[t.level]}`}>
            {LEVEL_LABEL[t.level]}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">{topicLabel}</span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold leading-snug text-ink sm:text-[1.75rem]">{t.prompt}</h1>
        {t.code && <SqlBlock sql={t.code} className="mt-4 text-[13px] max-sm:whitespace-pre-wrap max-sm:break-words sm:text-[14px]" />}

        <div className="mt-5 grid gap-2.5" role="group" aria-label="Choices">
          {t.choices.map((c, i) => {
            let tone = "border-panel-border bg-panel text-ink hover:border-ice/50 hover:bg-panel-hover";
            if (!checked && picked === i) tone = "border-ice bg-ice/10 text-ink";
            if (checked) {
              if (i === t.answer) tone = "border-turf bg-turf/15 text-ink";
              else if (i === picked) tone = "border-gold bg-gold/10 text-ink";
              else tone = "border-panel-border bg-panel text-ink-muted opacity-60";
            }
            return (
              <button
                key={`${t.id}-${i}`}
                type="button"
                disabled={checked}
                aria-pressed={picked === i}
                onClick={() => {
                  setPicked(i);
                  playSfx("ui");
                }}
                className={`teaser-choice flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3.5 text-left transition-colors ${tone}`}
              >
                <span
                  aria-hidden
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 font-mono text-xs font-bold ${
                    checked && i === t.answer
                      ? "border-turf bg-turf text-night"
                      : !checked && picked === i
                        ? "border-ice text-ice"
                        : "border-panel-border text-ink-muted"
                  }`}
                >
                  {checked && i === t.answer ? "✓" : i + 1}
                </span>
                <span className={`text-[15px] font-medium leading-snug ${c.length > 40 ? "font-mono text-[13px]" : ""}`}>{c}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* The bar: Check, then the verdict and Continue */}
      <div
        ref={feedbackRef}
        aria-live="polite"
        className={`teaser-bar sticky bottom-0 -mx-4 mt-6 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:-mx-6 sm:px-6 ${
          checked ? (right ? "teaser-bar-right animate-feedback-rise" : "teaser-bar-wrong animate-feedback-rise") : ""
        }`}
      >
        {checked ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <Coach mood={right ? celebrationFor(t.id) : "thumbsup"} size={48} className="hidden shrink-0 sm:block" />
              <div className="min-w-0">
                <p className={`font-display text-xl font-bold ${right ? "text-turf" : "text-gold"}`}>
                  {right ? (slot.retry ? "Got it this time." : "Nailed it!") : `Answer: ${t.choices[t.answer]}`}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink">{t.explain}</p>
                {!right && !slot.retry && (
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    It&apos;ll come back at the end of the set
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={next}
              className={`press shrink-0 rounded-xl px-6 py-3 font-mono text-[12px] font-bold uppercase tracking-widest text-night sm:w-44 ${right ? "btn-turf" : "btn-gold"}`}
            >
              Continue
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="hidden font-mono text-[10px] uppercase tracking-widest text-ink-muted sm:block">
              Keys 1–{t.choices.length} pick · Enter checks
            </p>
            <button
              type="button"
              onClick={check}
              disabled={picked === null}
              className="press btn-turf w-full rounded-xl px-6 py-3 font-mono text-[12px] font-bold uppercase tracking-widest text-night disabled:cursor-not-allowed disabled:opacity-40 sm:w-44"
            >
              Check
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
