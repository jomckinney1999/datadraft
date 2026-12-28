"use client";

/**
 * The question bank — a LeetCode list with a Question of the Day on top.
 *
 * The QOTD card is the whole retention argument in one component: the same
 * question for everyone, a streak that only advances by solving it, and a
 * reason to open the site on a Tuesday when you are not in the mood for a
 * lesson.
 *
 * **There is a daily per language, and the card follows your filter.** One
 * rotation across the whole bank would hand a SQL learner an R question and
 * break a streak they had done nothing to lose. Solving any language's daily
 * counts for the day.
 *
 * The list itself is deliberately plain — language, difficulty, title, tags,
 * solved tick. A card grid looks better and scans worse, and this is a page
 * people come back to dozens of times.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { draftIds, savedIds } from "@/lib/workbench";
import LookToggle from "@/components/look-toggle";
import { TOPICS, isTopic, type TopicId } from "@/lib/topics";
import { loadSolveLog, type SolveLog } from "@/lib/solve-log";
import SolveStats from "@/components/solve-stats";
import type { Question, QuestionArt as QuestionArtId } from "@/lib/questions";
// The list arrives as props from the server (app/questions/page.tsx): the
// bank itself carries every answer key, setup prelude, hint and explanation,
// and importing it here put all of that in this page's JavaScript.
import {
  DIFFICULTY_XP,
  LANG_LABEL,
  LANG_WEIGHT,
  type QuestionDifficulty,
  type QuestionLang,
} from "@/lib/question-meta";
import { EMPTY_PROGRESS, liveQotdStreak, loadProgress, onProgressChange, type Progress } from "@/lib/progress";
import QuestionArt from "@/components/question-art";
import LazySlot from "@/components/lazy-slot";
import DifficultyChip from "@/components/difficulty-chip";
import AppNav from "@/components/app-nav";
import QotdCard from "@/components/qotd-card";
import DuelCard from "@/components/duel-card";
import PassTag from "@/components/pass-tag";
import PrepArt, { hasPrepArt } from "@/components/prep-art";
import { FACTS } from "@/lib/lesson-facts.generated";
import { DATASETS, datasetOf, type DatasetId } from "@/lib/practice-schemas";
import SportPicker, { SportOnly } from "@/components/sport-picker";
import { LIVE_LEAGUES, LIVE_SPORTS, MANY_SPORTS, isSportLive, readSport, sportInfo, sportOfTables, type Sport } from "@/lib/sport";

type LangFilter = "all" | QuestionLang;

/**
 * Remembered per browser. A Python learner should land on the Python daily,
 * not reselect it every visit; picking "All" clears the memory rather than
 * storing it, so a cleared filter is the same as a fresh one.
 */
const LANG_KEY = "sqlsports.questions.lang";
const LANG_VALUES: readonly string[] = ["sql", "python", "r", "excel"];
/** Rows drawn per page of the list. */
const BANK_PAGE = 40;

type DiffFilter = "all" | QuestionDifficulty | "rookie" | "hof";

const LANGS: QuestionLang[] = ["sql", "python", "r", "excel"];

/**
 * Which language's daily shows is decided before the first paint (2026-10-06).
 * All four dailies are in the HTML and CSS shows the one named by
 * html[data-qlang] (globals.css). This script sets it while the page parses:
 * a deep link's language if there is one, otherwise the remembered filter.
 * Before, the SQL daily painted first and a returning Python learner watched
 * it swap after hydration, pushing the page down (a 0.1 layout shift on a
 * phone, mostly the faces appearing above the text).
 */
function qlangScript(forced: string | null): string {
  const pick = forced ? JSON.stringify(forced) : `localStorage.getItem(${JSON.stringify(LANG_KEY)})`;
  return `(function(){try{var l=${pick};if(l)document.documentElement.setAttribute("data-qlang",l);}catch(e){}})();`;
}

/** Keep html[data-qlang] in step with the filter once React owns it. */
function showDaily(lang: string) {
  try {
    document.documentElement.setAttribute("data-qlang", lang);
  } catch {
    /* no DOM */
  }
}

const LANG_TINT: Record<QuestionLang, string> = {
  sql: "border-turf bg-turf/15 text-turf",
  python: "border-ice bg-ice/15 text-ice",
  r: "border-gold bg-gold/15 text-gold",
  excel: "border-turf bg-turf/15 text-turf",
};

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

/**
 * The minimal look's daily: one row, like the rest of the list, instead of
 * the hero card. Hidden in the arcade look (CSS on data-min-only).
 */
function MinDaily({ q, n, done }: { q: Pick<Question, "id" | "title" | "difficulty" | "tier">; n?: number; done: boolean }) {
  return (
    <Link
      data-min-only
      href={`/questions/${q.id}`}
      className="flex items-center gap-3 rounded-lg border border-panel-border px-4 py-2.5 text-[14px] hover:bg-panel-hover"
    >
      <span className="shrink-0 text-[12px] font-semibold text-gold">Daily</span>
      <span className="min-w-0 flex-1 truncate text-ink">
        {n ? <span className="text-ink-muted">{n}. </span> : null}
        {q.title}
      </span>
      {done && <span className="text-turf" title="Solved">✓</span>}
      <DifficultyChip difficulty={q.difficulty} tier={q.tier} />
    </Link>
  );
}

/** What the list shows for one question: no key, prelude or hints. */
export type BankItem = Pick<Question, "id" | "title" | "lang" | "difficulty" | "tier" | "tags" | "tables" | "prompt" | "ask"> & {
  /** Its place in the whole bank, which stays put when a sport opens. */
  n: number;
  art: QuestionArtId;
  /** LeetCode-style topics, worked out on the server (lib/topics.ts). */
  topics: TopicId[];
};

/** An interview pattern and the questions in it, worked out on the server. */
export type BankPattern = { id: string; name: string; asks: string; ids: string[] };

export default function QuestionBank({
  day,
  list,
  dailies,
  sportDailies,
  month,
  initialSport = null,
  patterns,
  initialPattern = null,
  initialData = null,
  initialLang = null,
  initialTopic = null,
}: {
  day: string;
  list: BankItem[];
  /** Today's question in each language, for the card. */
  dailies: Record<QuestionLang, Question>;
  /** Today's SQL question in each open sport: the SQL slot shows the chosen sport's. */
  sportDailies: Partial<Record<Sport, Question>>;
  /** This month in league time, for the picker's "In season". */
  month: number;
  /** ?sport=mlb: opens the list on that sport. */
  initialSport?: string | null;
  patterns: BankPattern[];
  /** Deep link from hiring prep: `/questions?pattern=joins#interview`. */
  initialPattern?: string | null;
  /** Deep link from /data: `/questions?data=app`. */
  initialData?: string | null;
  /** ?lang=python, from the pandas guide: opens on that language and remembers it. */
  initialLang?: string | null;
  /** `/questions?topic=joins`: a topic across every language. */
  initialTopic?: string | null;
}) {
  const seedPattern =
    initialPattern && patterns.some((p) => p.id === initialPattern) ? initialPattern : null;
  const seedData = DATASETS.find((d) => d.id === initialData)?.id ?? null;
  const seedLang = initialLang && LANG_VALUES.includes(initialLang) ? (initialLang as QuestionLang) : null;
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [solveLog, setSolveLog] = useState<SolveLog>({});
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState<LangFilter>(
    seedPattern || (seedData && seedData !== "league") ? "sql" : seedLang ?? "all",
  );
  /** Which database (SQL only, apart from the league). */
  const [data, setData] = useState<"all" | DatasetId>(seedData ?? "all");
  const [diff, setDiff] = useState<DiffFilter>("all");
  /**
   * Which sport the list shows. It follows the sport chosen in the picker
   * (remembered per browser), and "All sports" shows everything without
   * changing that choice. Before anyone chooses, it's all of them.
   */
  const [sport, setSport] = useState<Sport | "all">(isSportLive(initialSport) ? initialSport : "all");
  const [unsolvedOnly, setUnsolvedOnly] = useState(false);
  /** Only the questions saved for later. */
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  /** Questions with work left in the editor (and not yet solved). */
  const [started, setStarted] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // "/" jumps to the search box, as on every list of this shape.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  /** An interview pattern to narrow the list to (SQL only). */
  const [pattern, setPattern] = useState<string | null>(seedPattern);
  /** A topic, across languages (LeetCode's Array / Hash Table row). */
  const [topic, setTopic] = useState<TopicId | null>(isTopic(initialTopic) ? initialTopic : null);
  // A link to /questions?topic=… from the bank itself (site search) keeps
  // this component mounted, so follow the new prop rather than the first one.
  // A link without a topic clears one an earlier link set.
  const firstTopic = useRef(true);
  useEffect(() => {
    if (firstTopic.current) {
      firstTopic.current = false;
      return;
    }
    setTopic(isTopic(initialTopic) ? initialTopic : null);
  }, [initialTopic]);
  const topicRow = useRef<HTMLDivElement>(null);
  // On a phone the row scrolls sideways: keep the chosen topic in view
  // (a deep link to Joins would otherwise open with it off the edge).
  useEffect(() => {
    const row = topicRow.current;
    const chip = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
  }, [topic]);
  const patternIds = useMemo(() => {
    const p = patterns.find((x) => x.id === pattern);
    return p ? new Set(p.ids) : null;
  }, [pattern, patterns]);

  // The sport switch in the nav changes the list too: it's the same choice.
  useEffect(() => {
    const on = (e: Event) => {
      const next = (e as CustomEvent<Sport>).detail;
      if (isSportLive(next)) setSport(next);
    };
    window.addEventListener("datadraft:sport", on);
    return () => window.removeEventListener("datadraft:sport", on);
  }, []);

  // Redraw when progress changes, including a pull from another device.
  useEffect(() => onProgressChange(() => setProgress(loadProgress())), []);

  useEffect(() => {
    setProgress(loadProgress());
    setSolveLog(loadSolveLog());
    setSaved(new Set(savedIds()));
    setStarted(draftIds());
    setHydrated(true);
    if (!isSportLive(initialSport)) {
      const chosen = readSport();
      if (chosen) setSport(chosen);
    } else {
      // Also on a later ?sport= link while the bank stays mounted.
      setSport(initialSport);
    }
    try {
      // A deep-linked pattern wins over the remembered language filter.
      if (seedPattern) {
        window.localStorage.setItem(LANG_KEY, "sql");
        showDaily("sql");
      } else if (seedData && seedData !== "league") {
        /* a dataset deep link is SQL for this visit; leave the memory alone */
        showDaily("sql");
      } else if (seedLang) {
        setLang(seedLang);
        window.localStorage.setItem(LANG_KEY, seedLang);
        showDaily(seedLang);
      } else {
        const saved = window.localStorage.getItem(LANG_KEY);
        if (saved && LANG_VALUES.includes(saved)) {
          setLang(saved as QuestionLang);
          showDaily(saved);
        } else {
          showDaily("all");
        }
      }
    } catch {
      /* storage blocked — the default is fine */
    }
  }, [seedPattern, seedData, seedLang, initialSport]);

  function pickData(next: "all" | DatasetId) {
    setData(next);
    // Only the league has Python, R and Excel; the other databases are SQL.
    if (next !== "all" && next !== "league" && lang !== "all" && lang !== "sql") pickLang("sql");
  }

  function pickLang(next: LangFilter) {
    setLang(next);
    showDaily(next);
    try {
      if (next === "all") window.localStorage.removeItem(LANG_KEY);
      else window.localStorage.setItem(LANG_KEY, next);
    } catch {
      /* storage blocked — the pick still applies for this visit */
    }
  }

  const solved = useMemo(
    () => new Set(progress.solvedQuestions),
    [progress.solvedQuestions],
  );
  const qotdDone = hydrated && progress.qotdLastDay === day;

  // With no language chosen, the daily on show is the SQL one — it is the
  // language everything else here assumes, and the only one that costs
  // nothing to start. Which one shows is CSS on html[data-qlang] (qlangScript).

  /** A stable number per question, LeetCode-style: its place in the bank. */
  const numberOf = useMemo(() => new Map(list.map((q) => [q.id, q.n])), [list]);

  /** Every filter but the topic, so the topic row can count what each would leave. */
  const passes = (q: BankItem) => {
    if (patternIds && !patternIds.has(q.id)) return false;
    if (lang !== "all" && q.lang !== lang) return false;
    if (sport !== "all" && sportOfTables(q.tables) !== sport) return false;
    // Rookie and Hall of Fame are tiers inside Easy and Hard (lib/question-meta.ts).
    if (diff === "rookie" || diff === "hof" ? q.tier !== diff : diff !== "all" && q.difficulty !== diff) return false;
    if (data !== "all" && datasetOf(q.tables) !== data) return false;
    if (unsolvedOnly && solved.has(q.id)) return false;
    if (savedOnly && !saved.has(q.id)) return false;
    if (!query.trim()) return true;
    // A search for a topic's name finds its questions.
    if (TOPICS.some((t) => q.topics.includes(t.id) && t.name.toLowerCase().includes(query.trim().toLowerCase()))) return true;
    const needle = query.trim().toLowerCase();
    return (
      q.title.toLowerCase().includes(needle) ||
      q.tags.some((t) => t.toLowerCase().includes(needle)) ||
      q.prompt.toLowerCase().includes(needle) ||
      q.ask.toLowerCase().includes(needle)
    );
  };
  const base = list.filter(passes);
  const shown = topic ? base.filter((q) => q.topics.includes(topic)) : base;
  // The list draws a page at a time (2026-12-08): all 300-odd rows made the
  // page about 75 screens tall on a phone. Any filter change starts again
  // at the first page; nothing is lost, "Show more" adds the next page.
  const filterKey = [patternIds?.size ?? 0, lang, sport, diff, data, unsolvedOnly, savedOnly, query.trim(), topic ?? ""].join("|");
  const [paging, setPaging] = useState({ key: "", n: BANK_PAGE });
  const limit = paging.key === filterKey ? paging.n : BANK_PAGE;
  const page = shown.slice(0, limit);
  const topicCount = (id: TopicId) => base.filter((q) => q.topics.includes(id)).length;

  return (
    <>
      <AppNav />
      <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6">
        <header className="text-center">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">
            Questions
          </h1>
          <p data-min-hide className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
            {MANY_SPORTS
              ? `SQL on real ${LIVE_LEAGUES} data; Python, R and Excel on the NFL.`
              : `SQL, Python, R and Excel on real ${LIVE_LEAGUES} data.`}{" "}
            One problem at a time, and a wrong answer costs nothing.
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">Look</span>
            <LookToggle />
          </div>
          <div className="mx-auto mt-5 max-w-2xl">
            <SportPicker
              month={month}
              label="Pick your sport"
              allowAll
              value={sport}
              onChange={(next) => setSport(next)}
            />
          </div>
        </header>

        {/* ── Question of the Day ─────────────────────────── */}
        <div className="mt-6">
          <script
            dangerouslySetInnerHTML={{
              __html: qlangScript(
                seedPattern || (seedData && seedData !== "league") ? "sql" : seedLang,
              ),
            }}
          />
          {LANGS.map((l) => (
            <div key={l} data-qotd-lang={l}>
              {/* SQL has a daily per sport, and the one on show is the
                  chosen sport's (CSS on html[data-sport], set before first
                  paint). Python, R and Excel are football for now. */}
              {l === "sql" ? (
                (Object.entries(sportDailies) as [Sport, Question][]).map(([sp, daily]) => (
                  <div key={sp} data-qotd-sport={sp}>
                    <MinDaily q={daily} n={numberOf.get(daily.id)} done={qotdDone} />
                    <div data-min-hide>
                    <QotdCard
                      question={daily}
                      day={day}
                      done={qotdDone}
                      streak={liveQotdStreak(progress, day)}
                      hydrated={hydrated}
                      art={<QuestionArt art={daily.art} className="qotd-hero-art" />}
                    />
                    </div>
                  </div>
                ))
              ) : (
                <>
                  <MinDaily q={dailies[l]} n={numberOf.get(dailies[l].id)} done={qotdDone} />
                  <div data-min-hide>
                    <QotdCard
                      question={dailies[l]}
                      day={day}
                      done={qotdDone}
                      streak={liveQotdStreak(progress, day)}
                      hydrated={hydrated}
                      art={<QuestionArt art={dailies[l].art} className="qotd-hero-art" />}
                    />
                  </div>
                </>
              )}
            </div>
          ))}
          <p data-min-hide className="mt-3 text-center font-mono text-[10px] leading-relaxed text-ink-muted">
            Every language has its own daily. Solve any one of them and the
            streak survives.
          </p>
          {/* The warm-up: no code to guess, every answer with its SQL. One
              row: the Draft Room and the other games are in the Questions
              menu, and two big cards here pushed the bank off the screen. */}
          <div className="mt-4" data-min-hide>
            {LIVE_SPORTS.map((sp) => (
              <SportOnly key={sp} sport={sp}>
                <DuelCard day={day} compact sport={sp} art={<QuestionArt art="scale" className="h-full w-full" />} />
              </SportOnly>
            ))}
          </div>
          {/* The other no-typing way in: SQL multiple choice. A slim line,
              not a third card, so the bank stays near the top. */}
          <Link
            data-min-hide
            href="/questions/teasers"
            className="lift surface mt-2 flex items-center justify-between gap-3 rounded-xl border border-panel-border bg-panel px-4 py-3 transition-colors hover:border-turf/40"
          >
            <span className="min-w-0">
              <span className="font-display text-[15px] font-bold text-ink">SQL Teasers</span>
              <span className="ml-2 text-[13px] text-ink-soft">Short on time? Five multiple choice brain teasers, no typing.</span>
            </span>
            <span aria-hidden className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-widest text-turf">
              Play →
            </span>
          </Link>
        </div>

        {/* ── Your progress: ring, streak, calendar (LeetCode's profile card) ── */}
        {hydrated ? (
          <SolveStats
            items={sport === "all" ? list : list.filter((q) => sportOfTables(q.tables) === sport)}
            solved={solved}
            log={solveLog}
            day={day}
            qotdStreak={liveQotdStreak(progress, day)}
            qotdDone={qotdDone}
          />
        ) : (
          <div aria-hidden className="mt-4 h-[300px] rounded-2xl border border-panel-border bg-panel/50 md:h-[178px]" />
        )}

        {/* ── Progress per language ───────────────────────── */}
        {hydrated && (
          <div data-min-hide className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {LANGS.map((l) => {
              const pool = list.filter((q) => q.lang === l);
              const done = pool.filter((q) => solved.has(q.id)).length;
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => pickLang(lang === l ? "all" : l)}
                  aria-pressed={lang === l}
                  className={`surface rounded-xl border bg-panel px-4 py-3 text-left transition-colors ${
                    lang === l
                      ? "border-turf/60"
                      : "border-panel-border hover:border-turf/30"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-ink">
                      {LANG_LABEL[l]}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {done}/{pool.length}
                    </span>
                  </div>
                  <div className="quest-bar mt-2">
                    <span
                      style={{
                        width: `${pool.length ? (done / pool.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ── Interview prep ──────────────────────────────── */}
        <section id="interview" data-min-hide className="mt-10 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="label-broadcast text-turf">interview prep</p>
              <h2 className="mt-1 font-display text-xl font-bold text-ink sm:text-2xl">
                The SQL patterns analyst screens test
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/sql-interview-questions"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-ice hover:underline"
              >
                A guide to each →
              </Link>
              <PassTag />
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {patterns.map((p) => {
              const qs = p.ids;
              const done = qs.filter((id) => solved.has(id)).length;
              const on = pattern === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setPattern(on ? null : p.id);
                    if (!on) {
                      pickLang("sql");
                      document.getElementById("bank-filters")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  className={`surface flex items-center gap-3 rounded-xl border bg-panel p-2.5 pr-4 text-left transition-colors ${
                    on ? "border-turf/70" : "border-panel-border hover:border-turf/40"
                  }`}
                >
                  <span data-deco className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-panel-border bg-night/60">
                    {hasPrepArt(p.id) && <PrepArt id={p.id} className="h-full w-full" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-sm font-bold text-ink">{p.name}</span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {hydrated ? `${done}/${qs.length}` : qs.length}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-ink-soft">{p.asks}</span>
                    <span className="quest-bar mt-2 block">
                      <span style={{ width: `${hydrated && qs.length ? (done / qs.length) * 100 : 0}%` }} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <Link
            href="/questions/mock"
            className="lift surface group mt-3 flex items-center gap-4 overflow-hidden rounded-2xl border border-panel-border bg-panel p-3 pr-5 transition-colors hover:border-turf/50"
          >
            <span data-deco className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-panel-border bg-night/60">
              <PrepArt id="technical" className="h-full w-full" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="label-broadcast text-turf">mock sql screens</span>
              <span className="mt-0.5 block font-display text-base font-bold text-ink sm:text-lg">
                Rehearse the technical round, against the clock
              </span>
              <span className="mt-0.5 hidden text-xs leading-relaxed text-ink-soft sm:block">
                Two or three unseen questions, 20 or 45 minutes, no hints — then a report on what went wrong.
              </span>
            </span>
            <span className="shrink-0 font-mono text-[11px] font-bold uppercase tracking-wider text-turf">Start →</span>
          </Link>
        </section>

        {/* ── Topics: what the question exercises, in any language ── */}
        <nav aria-label="Topics" className="mt-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">Topics</h2>
            {topic && (
              <button
                type="button"
                onClick={() => setTopic(null)}
                className="font-mono text-[11px] text-ink-muted underline underline-offset-2 hover:text-ink"
              >
                Clear topic
              </button>
            )}
          </div>
          <div ref={topicRow} className="relative -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            <button
              type="button"
              onClick={() => setTopic(null)}
              aria-pressed={topic === null}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] transition-colors ${
                topic === null ? "border-turf bg-turf/15 text-ink" : "border-panel-border text-ink-soft hover:border-turf/40 hover:text-ink"
              }`}
            >
              All topics <span className="ml-1 font-mono text-[11px] text-ink-muted">{base.length}</span>
            </button>
            {TOPICS.map((t) => {
              const n = topicCount(t.id);
              const on = topic === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  title={t.blurb}
                  onClick={() => setTopic(on ? null : t.id)}
                  aria-pressed={on}
                  disabled={n === 0 && !on}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-[13px] transition-colors disabled:opacity-40 ${
                    on ? "border-turf bg-turf/15 text-ink" : "border-panel-border text-ink-soft hover:border-turf/40 hover:text-ink"
                  }`}
                >
                  {t.name} <span className="ml-1 font-mono text-[11px] text-ink-muted">{n}</span>
                </button>
              );
            })}
          </div>
          {topic && (
            <p className="mt-1 text-[12px] text-ink-muted">{TOPICS.find((t) => t.id === topic)?.blurb}, in every language.</p>
          )}
        </nav>

        {/* ── Filters ─────────────────────────────────────── */}
        <div id="bank-filters" data-bank-filters className="mt-6 scroll-mt-20 space-y-2">
          {pattern && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">Pattern</span>
              <button
                type="button"
                onClick={() => setPattern(null)}
                className="rounded-lg border border-turf bg-turf/15 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-turf"
              >
                {patterns.find((x) => x.id === pattern)?.name} ✕
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              Language
            </span>
            {(["all", ...LANGS] as LangFilter[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => pickLang(l)}
                aria-pressed={lang === l}
                className={`rounded-lg border px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  lang === l
                    ? l === "all"
                      ? "border-turf bg-turf/15 text-turf"
                      : LANG_TINT[l]
                    : "border-panel-border text-ink-muted hover:border-turf/40 hover:text-ink"
                }`}
              >
                {l === "all" ? "All" : LANG_LABEL[l]}
                {l !== "all" && LANG_WEIGHT[l] && (
                  <span className="ml-1.5 font-normal normal-case tracking-normal opacity-70">
                    ↓
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              Data
            </span>
            {(["all", ...DATASETS.map((d) => d.id)] as ("all" | DatasetId)[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => pickData(d)}
                aria-pressed={data === d}
                className={`rounded-lg border px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  data === d
                    ? "border-turf bg-turf/15 text-turf"
                    : "border-panel-border text-ink-muted hover:border-turf/40 hover:text-ink"
                }`}
              >
                {d === "all" ? "All" : DATASETS.find((x) => x.id === d)?.label}
              </button>
            ))}
          </div>
          {(() => {
            const d = DATASETS.find((x) => x.id === data);
            if (!d || (!d.invented && !d.guide)) return null;
            return (
              <p className="text-[12px] leading-relaxed text-ink-muted">
                {d.invented && (
                  <>
                    Invented data: a made-up {data === "store" ? "online store" : "fantasy football app"},
                    for practicing on the kind of schema a screen hands you.{" "}
                    <Link href={d.href} className="text-ice underline underline-offset-2 hover:text-ink">
                      What&apos;s in it →
                    </Link>{" "}
                  </>
                )}
                {d.guide && (
                  <>
                    Interviewing for a {d.guide.role} role?{" "}
                    <Link
                      href={`/sql-interview-questions/${d.guide.slug}`}
                      className="text-turf underline underline-offset-2 hover:text-ink"
                    >
                      Read the guide →
                    </Link>
                  </>
                )}
              </p>
            );
          })()}

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              Level
            </span>
            {(["all", "rookie", "easy", "medium", "hard", "hof"] as DiffFilter[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDiff(d)}
                aria-pressed={diff === d}
                className={`rounded-lg border px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  diff === d
                    ? "border-turf bg-turf/15 text-turf"
                    : "border-panel-border text-ink-muted hover:border-turf/40 hover:text-ink"
                }`}
              >
                {d === "all" ? "All" : d === "hof" ? "Hall of Fame" : d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setUnsolvedOnly((v) => !v)}
              aria-pressed={unsolvedOnly}
              className={`rounded-lg border px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                unsolvedOnly
                  ? "border-ice bg-ice/15 text-ice"
                  : "border-panel-border text-ink-muted hover:border-ice/40 hover:text-ink"
              }`}
            >
              Unsolved only
            </button>
            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              aria-pressed={savedOnly}
              title="Questions you starred on their page"
              className={`rounded-lg border px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                savedOnly
                  ? "border-gold bg-gold/15 text-gold"
                  : "border-panel-border text-ink-muted hover:border-gold/40 hover:text-ink"
              }`}
            >
              ★ Saved{hydrated && saved.size > 0 ? ` · ${saved.size}` : ""}
            </button>
            <label className="ml-auto min-w-[10rem] flex-1 sm:max-w-xs">
              <span className="sr-only">Search questions</span>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a topic…  ( / )"
                className="w-full rounded-lg border border-panel-border bg-night/60 px-3 py-2 font-mono text-[12px] text-ink placeholder:text-ink-muted"
              />
            </label>
          </div>
        </div>

        {/* What the filters leave, and a way in that doesn't need a choice:
            the best answer to "which one should I do?" is often "this one". */}
        <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-[11px] text-ink-muted">
          <span>
            {shown.length} {shown.length === 1 ? "question" : "questions"}
            {hydrated && ` · ${shown.filter((q) => solved.has(q.id)).length} solved`}
          </span>
          {hydrated && shown.some((q) => !solved.has(q.id)) && (
            <button
              type="button"
              onClick={() => {
                const open = shown.filter((q) => !solved.has(q.id));
                // In progress first: finishing beats starting.
                const pool = open.filter((q) => started.has(q.id));
                const from = pool.length ? pool : open;
                const pick = from[Math.floor(Math.random() * from.length)];
                if (pick) router.push(`/questions/${pick.id}`);
              }}
              className="ml-auto rounded-lg border border-turf/50 px-3 py-1.5 font-bold uppercase tracking-wider text-turf transition-colors hover:bg-turf/10"
            >
              Pick one for me →
            </button>
          )}
        </div>

        {/* ── The list ────────────────────────────────────── */}
        <ul data-bank-list className="mt-3 space-y-2">
          {page.map((q, i) => {
            const done = hydrated && solved.has(q.id);
            return (
              <li key={q.id}>
                <Link
                  href={`/questions/${q.id}`}
                  className="lift surface flex items-center gap-4 rounded-xl border border-panel-border bg-panel px-4 py-3 transition-colors hover:border-turf/40"
                >
                  <LazySlot
                    eager={i < 12}
                    className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-panel-border bg-night/60 sm:h-14 sm:w-[76px]"
                  >
                    <QuestionArt art={q.art} className="h-full w-full" />
                  </LazySlot>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[15px] font-bold text-ink">
                        <span data-min-only className="text-ink-muted">{numberOf.get(q.id)}. </span>
                        {q.title}
                      </span>
                      {done && (
                        <span
                          className="font-mono text-[11px] text-turf"
                          title="Solved"
                        >
                          ✓
                        </span>
                      )}
                      {hydrated && !done && started.has(q.id) && (
                        <span className="rounded border border-ice/40 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-ice">
                          In progress
                        </span>
                      )}
                      {hydrated && saved.has(q.id) && (
                        <span className="font-mono text-[11px] text-gold" title="Saved">
                          ★
                        </span>
                      )}
                    </span>
                    {/* What it asks, not just what it's called: a list of
                        titles made people open five to find one. */}
                    <span data-min-hide className="mt-0.5 block line-clamp-2 text-[13px] leading-snug text-ink-soft sm:line-clamp-1">
                      {q.ask}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 sm:gap-3">
                    <span data-deco className="hidden font-mono text-[10px] uppercase tracking-widest text-ink-muted lg:inline">
                      +{DIFFICULTY_XP[q.difficulty]} XP
                    </span>
                    {datasetOf(q.tables) !== "league" && (
                      <span data-min-plain className="hidden rounded-md border border-ice/40 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ice sm:inline">
                        {DATASETS.find((d) => d.id === datasetOf(q.tables))?.label}
                      </span>
                    )}
                    <span data-min-plain className="rounded-md border border-panel-border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ink-soft">
                      {LANG_LABEL[q.lang]}
                    </span>
                    <DifficultyChip difficulty={q.difficulty} tier={q.tier} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        {shown.length > page.length && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setPaging({ key: filterKey, n: limit + BANK_PAGE })}
              className="press rounded-lg border border-turf/50 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-turf transition-colors hover:bg-turf/10"
            >
              Show {Math.min(BANK_PAGE, shown.length - page.length)} more · {shown.length - page.length} left
            </button>
          </div>
        )}

        {shown.length === 0 && (
          <p className="mt-6 text-center text-sm text-ink-muted">
            {sport !== "all" && sport !== "nfl" && lang !== "all" && lang !== "sql" ? (
              `${sportInfo(sport).label} is SQL for now. Python, R and Excel are on the NFL.`
            ) : (
              <>
                Nothing matches that.{" "}
                {unsolvedOnly && "You have cleared everything in this filter."}
                {savedOnly && !unsolvedOnly && "Star a question on its page (☆ Save) and it shows up here."}
              </>
            )}
          </p>
        )}

        <p data-min-hide className="mt-8 text-center font-mono text-[11px] text-ink-muted">
          {list.length} questions across {LANGS.length} languages · Python
          and R download their runtime the first time you run one
        </p>
      </main>
    </>
  );
}
