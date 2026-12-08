"use client";

/**
 * Solving one question, in whichever language it is written for.
 *
 * Deliberately not the lesson player. There is no drive, no down, no timeout
 * and nothing to lose — a wrong answer here costs you the twenty seconds you
 * spent on it. That is the whole point of the question bank: it has to be
 * cheap enough to open on a phone in a queue.
 *
 * Four runtimes behind one surface:
 *
 *   sql     → sql.js against the pinned lesson database, graded on the
 *             result grid, so a CTE and a subquery both pass
 *   python  → Pyodide, graded on what the code prints
 *   r       → WebR, same
 *   excel   → the real formula engine, graded on the value produced, so any
 *             correct spelling passes
 *
 * Python and R are multi-megabyte downloads, so they are fetched only when
 * a question in that language is opened, never on page load, and the button
 * says what it is about to cost before it costs it.
 *
 * The three affordances are ordered by how much they give away, and each is a
 * deliberate click: Run (see your own output), Hint (a nudge), Solution (the
 * key). Run is free and unlimited because looking at what your code actually
 * did is how people debug, and hiding it behind a grade would teach guessing.
 */

import { pushAttemptsIfSignedIn, pushIfSignedIn } from "@/lib/session-hint";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  clearDraft,
  isSaved,
  readDraft,
  readSolution,
  saveDraft,
  saveSolution,
  toggleSaved,
} from "@/lib/workbench";
import type { Database, QueryExecResult } from "sql.js";
import ChartIt from "@/components/chart-it";
import { NFLVERSE_CREDIT } from "@/lib/chart";
import { SITE_URL } from "@/lib/site";
import {
  dailyNumber,
  encodeDailyResult,
  shareText,
  triesSquares,
  withIdentity,
  type DailyResult,
} from "@/lib/daily-share";
import { PAYWALL_LIVE } from "@/lib/season-pass";
import { waitlistJoined } from "@/lib/waitlist-memory";
import { consumeRankUp, RANKS, shareIdentity, tenureFrom, type Rank } from "@/lib/tenure";
import { promotedMoment } from "@/lib/big-moments";
import { useBigMoments } from "@/components/big-moment";
import type { CellValue } from "@/lib/excel-data";
import type { Question } from "@/lib/questions";
// Labels and prices from the small module, and the question's tables from
// the server (lib/question-page.ts): importing them from lib/questions.ts put
// every question, key and prelude in each question page's JavaScript.
import { DIFFICULTY_XP, LANG_LABEL, LANG_WEIGHT } from "@/lib/question-meta";
import { resultsMatch } from "@/lib/sql-grade";
import { runSqlTimed, warmSql, isSqlTimeout } from "@/lib/sql-timed";
import { solveQuestion, loadProgress, onProgressChange, setCallSign } from "@/lib/progress";
import { loadSolveLog, logSolve, milestoneCrossed, solveStreak } from "@/lib/solve-log";
import { attemptTally, logAttempt, type AttemptKind } from "@/lib/attempt-log";
import { SHORT_CREDIT } from "@/lib/data-source";
import { playSfx } from "@/lib/sfx";
import CodeEditor from "@/components/code-editor";
import TablePreview from "@/components/table-preview";
import { transitionSettled } from "@/lib/route-transition";
import { SceneLine } from "@/components/scene-line";
import { QuestionTask } from "@/components/question-task";
import AppNav from "@/components/app-nav";
import { FaceCluster } from "@/components/face-cluster";
import { featuredPlayers } from "@/lib/question-players";
import { chartCredit, dataCredit, usesApp, usesMlb, usesNba, usesPlays, usesShop, LEAGUE_TABLES, PLAYS_TABLES } from "@/lib/practice-schemas";
import { isSport, readSport, saveSport, sportClaimOf, sportClaimScript, sportInfo, sportOfTables, type Sport } from "@/lib/sport";
import Coach, { celebrationFor } from "@/components/coach";
import ExcelGrid from "@/components/excel-grid";
import DifficultyChip from "@/components/difficulty-chip";
import QueryDoctorPanel from "@/components/query-doctor-panel";
import FilmRoom from "@/components/film-room";
import PassOffer from "@/components/pass-offer";
import PassTag from "@/components/pass-tag";
import { usePass } from "@/lib/use-pass";
import { diagnoseSql, type Finding } from "@/lib/query-doctor";
import type { HintStep } from "@/lib/hint-ladder";
import { failSentence, visibleTests, type FnResult } from "@/lib/fn-tests";
import EmptyRows from "./empty-rows";
import { markFunnel } from "@/lib/funnel";

/** The day the after-daily Season Pass offer was last dismissed. */
const AFTER_DAILY_KEY = "sqlsports.pass.afterDaily";

type Outcome = {
  /** Rendered output: a grid for SQL, text for everything else. */
  grid?: QueryExecResult;
  text?: string;
  error?: string;
  /** Function-graded Python: each test and how it went. */
  tests?: FnResult[];
  /** Run shows only the examples; Submit runs the hidden tests too. */
  graded?: boolean;
};

/**
 * One honest sentence about the *shape* of a wrong answer: column names and
 * row count for SQL, line count for printed output, kind of value for Excel.
 * Shape, never values. It points at the mistake without handing over the
 * answer, which is the whole difference between a hint and a leak.
 */
function gridDiag(
  mine: QueryExecResult | undefined,
  key: QueryExecResult | undefined,
  orderMatters: boolean,
): string {
  if (!key) return "";
  const cols = (r?: QueryExecResult) => (r?.columns ?? []).join(", ");
  const rows = (r?: QueryExecResult) => r?.values.length ?? 0;
  const plural = (n: number) => (n === 1 ? "" : "s");
  if (!mine || !mine.values.length) {
    return `Your query returned no rows. The answer is ${rows(key)} row${plural(rows(key))} with columns ${cols(key)}.`;
  }
  const names = (r?: QueryExecResult) => (r?.columns ?? []).map((c) => c.toLowerCase()).sort().join();
  if (names(mine) !== names(key)) {
    return `Your grid has columns ${cols(mine) || "(none)"}. The answer has ${cols(key)}: the same names, in any order.`;
  }
  if (rows(mine) !== rows(key)) {
    return `Right columns, wrong count: you returned ${rows(mine)} row${plural(rows(mine))}, the answer has ${rows(key)}. Check the filter, the grouping, or the LIMIT.`;
  }
  return orderMatters
    ? "Same columns, same row count, different values or order — check a calculation, a rounding, or the ORDER BY."
    : "Same columns, same row count, different values — check a calculation or a rounding.";
}

function printDiag(mine: string, key: string): string {
  const lines = (s: string) => s.trim().split(/\r?\n/).length;
  if (!mine.trim()) {
    return "Nothing was printed. Grading compares printed output, so the answer has to come out of print().";
  }
  // dplyr hands back a tibble, which prints a header, a row of column types
  // and only three significant figures; the answers print a data frame.
  if (/^# A tibble/m.test(mine) && !/^# A tibble/m.test(key)) {
    return "That printed a tibble. The answer prints a data frame, which shows every digit: add %>% as.data.frame() before print().";
  }
  // A pandas Series ends on a "dtype: …" line; the keys print plain Python.
  if (/^(Name: .*, )?dtype: /m.test(mine) && !/dtype: /.test(key)) {
    const want = key.trim().startsWith("{")
      ? "a dict: add .to_dict()"
      : key.trim().startsWith("[")
        ? "a list: add .tolist()"
        : "plain values: pull them out with .iloc[0], int() or round()";
    return `That printed a pandas Series (the dtype line at the end gives it away). The answer prints ${want}.`;
  }
  const m = lines(mine);
  const k = lines(key);
  if (m !== k) return `You printed ${m} line${m === 1 ? "" : "s"}; the answer prints ${k}.`;
  return "Same number of lines, different content — check a rounding, a sort order, or a column name.";
}

function valueDiag(mine: CellValue | boolean, key: CellValue | boolean): string {
  const kind = (v: CellValue | boolean) =>
    typeof v === "number"
      ? "a number"
      : typeof v === "boolean"
        ? "TRUE/FALSE"
        : v === null || v === ""
          ? "blank"
          : "text";
  if (kind(mine) !== kind(key)) {
    return `Your formula returns ${kind(mine)}; the answer is ${kind(key)}.`;
  }
  return "Right kind of value, wrong amount — check the range you pointed at.";
}

function ResultGrid({ res, sql }: { res: QueryExecResult; sql?: string }) {
  if (!res.values.length) {
    return (
      <div className="rounded-lg border border-dashed border-panel-border">
        <EmptyRows sql={sql} compact />
      </div>
    );
  }
  return (
    <div className="max-h-56 overflow-auto rounded-lg border border-panel-border">
      <table className="w-full text-left font-mono text-[11px]">
        <thead className="sticky top-0 bg-panel">
          <tr className="border-b border-panel-border text-ink-muted">
            {res.columns.map((c) => (
              <th
                key={c}
                className="whitespace-nowrap px-3 py-1.5 font-semibold uppercase tracking-wider"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {res.values.map((row, i) => (
            <tr key={i} className="border-b border-panel-border/50 text-ink">
              {row.map((cell, j) => (
                <td key={j} className="whitespace-nowrap px-3 py-1.5">
                  {cell === null ? (
                    <span className="text-ink-muted">NULL</span>
                  ) : (
                    String(cell)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function QuestionWorkspace({
  question,
  tables,
  isQotd,
  sportDailies = null,
  day,
  prevDay,
  nextId,
  prevId,
  position,
  total,
  number,
  challenge = null,
  free = true,
  art,
  solveContext = null,
  hintSteps = null,
}: {
  /** The hint ladder (lib/hint-ladder.ts): approach, method, shape. */
  hintSteps?: HintStep[] | null;
  /** The bank by difficulty and this question's topic, for the Accepted panel. */
  solveContext?: {
    bank: Record<"easy" | "medium" | "hard", string[]>;
    topic: { id: string; name: string; ids: string[] } | null;
  } | null;
  question: Question;
  /** The question's drawing, rendered on the server (lib/question-page.ts). */
  art: ReactNode;
  /** The question's tables and columns, worked out on the server. */
  tables: { table: string; columns: string[] }[];
  isQotd: boolean;
  /** Today's SQL daily per sport, when this question is one of them. */
  sportDailies?: Record<Sport, string> | null;
  /** A friend's daily result, from a /questions/<id>/vs/<n>-<tries> link. */
  challenge?: DailyResult | null;
  /** Solvable without the Season Pass (lib/pass-gates.ts). */
  free?: boolean;
  /** League-timezone day, resolved on the server so it can't drift. */
  day: string;
  prevDay: string;
  nextId: string | null;
  prevId: string | null;
  /** 1-based index within this language's pool, for "3 of 29". */
  position: number;
  total: number;
  /** Its place in the whole bank, shown before the title in the minimal look. */
  number?: number;
}) {
  const isSql = question.lang === "sql";
  const isExcel = question.lang === "excel";
  const fnTests = question.lang === "python" && question.tests?.length ? question.tests : null;
  const examples = fnTests ? visibleTests(fnTests) : [];

  const dbRef = useRef<Database | null>(null);
  const [ready, setReady] = useState(isExcel ? false : isSql ? false : true);
  const [booting, setBooting] = useState(false);
  // A SQL run in flight (off the main thread, so the page stays live).
  const [sqlRunning, setSqlRunning] = useState(false);
  const starter = question.starter ?? (isSql ? "SELECT " : isExcel ? "=" : "");
  const [code, setCode] = useState(starter);
  /** The editor came back with work from an earlier visit. */
  const [draftRestored, setDraftRestored] = useState(false);
  /** On the learner's saved-for-later list. */
  const [saved, setSaved] = useState(false);
  // Switching sport opens that sport's Question of the Day. On today's SQL
  // daily the ids are already here; every other question asks the server.
  // Not on a friend's challenge link: they came for this one.
  const router = useRouter();
  useEffect(() => {
    if (challenge) return;
    const on = (e: Event) => {
      const next = (e as CustomEvent<Sport>).detail;
      if (!isSport(next)) return;
      const id = sportDailies?.[next];
      if (id) {
        if (id !== question.id) router.push(`/questions/${id}`);
      } else if (sportOfTables(question.tables) !== next) {
        router.push(`/questions/of-the-day/${next}`);
      }
    };
    window.addEventListener("datadraft:sport", on);
    return () => window.removeEventListener("datadraft:sport", on);
  }, [sportDailies, challenge, question.id, question.tables, router]);
  // A question on one sport's data puts the whole site on that sport (the
  // switcher, the nav, the bank), so opening the baseball daily from anywhere
  // lands you on the baseball site. The inline script below does it before
  // first paint; this tells everything already listening.
  const claim = sportClaimOf(question.tables, [...LEAGUE_TABLES, ...PLAYS_TABLES]);
  useEffect(() => {
    if (claim && (readSport() !== claim || document.documentElement.dataset.sport !== claim)) saveSport(claim);
  }, [claim]);
  /** The answer that was last graded right, from any visit. */
  const [mySolution, setMySolution] = useState<string | null>(null);
  const restoredRef = useRef(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);
  const [diag, setDiag] = useState<string | null>(null);
  /** SQL only: Query Doctor's findings on the last wrong or broken query. */
  const [findings, setFindings] = useState<Finding[] | null>(null);
  // How many rungs of the hint ladder are showing (0 = none).
  const [hintsShown, setHintsShown] = useState(0);
  const hintsShownRef = useRef(0);
  hintsShownRef.current = hintsShown;
  const [attemptNote, setAttemptNote] = useState<string | null>(null);
  const ladder: HintStep[] = hintSteps?.length ? hintSteps : question.hint ? [{ label: "Hint", text: question.hint }] : [];
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [alreadySolved, setAlreadySolved] = useState(false);
  const [reward, setReward] = useState<{ xp: number; tickets: number } | null>(
    null,
  );
  /** What this solve did to the totals, for the Accepted panel. */
  const [accepted, setAccepted] = useState<{
    first: boolean;
    solved: number;
    total: number;
    diffSolved: number;
    diffTotal: number;
    topic: { id: string; name: string; done: number; total: number } | null;
    streak: number;
    streakUp: boolean;
    milestone: number | null;
  } | null>(null);
  // Graded submissions this visit, for the daily question's share line.
  const [tries, setTries] = useState(0);
  // The Season Pass gate (a no-op until the paywall is on): a Pass question
  // can be read and Run, but Submit and the solution open the offer.
  const pass = usePass();
  const locked = pass === false && !free;
  const [offer, setOffer] = useState(false);
  const [afterDailyOffer, setAfterDailyOffer] = useState(false);
  const [rankUp, setRankUp] = useState<Rank | null>(null);
  const moments = useBigMoments();
  const [nameDraft, setNameDraft] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  /** SQL only: the query behind the result on screen, for the Film Room. */
  const [ranSql, setRanSql] = useState<string | null>(null);
  const getDb = useCallback(() => dbRef.current, []);

  // Redraw when progress changes, including a pull from another device.
  useEffect(
    () => onProgressChange(() => setAlreadySolved(loadProgress().solvedQuestions.includes(question.id))),
    [question.id],
  );

  useEffect(() => {
    setAlreadySolved(loadProgress().solvedQuestions.includes(question.id));
    // The workbench is read after mount, never during render: the server
    // can't see localStorage, and a draft in the first paint tears hydration.
    const draft = readDraft(question.id);
    if (draft !== null) {
      setCode(draft);
      setDraftRestored(true);
    }
    setSaved(isSaved(question.id));
    setMySolution(readSolution(question.id));
    restoredRef.current = true;
  }, [question.id]);

  // Keep what's in the editor, so a reload, a closed tab or a peek at
  // another question never costs the work. Debounced: one write per pause.
  useEffect(() => {
    if (!restoredRef.current) return;
    const t = window.setTimeout(() => {
      // The accepted answer isn't a draft (a keystroke's timer can land
      // just after a solve).
      if (readSolution(question.id) === code) return;
      saveDraft(question.id, code, starter);
    }, 400);
    return () => window.clearTimeout(t);
  }, [code, question.id, starter]);

  // Which extra databases this question seeds, as one string, so moving
  // between questions that need different tables rebuilds the database
  // rather than keeping one without them.
  const extraTables = [
    usesShop(question.tables) ? "shop" : "",
    usesPlays(question.tables) ? "plays" : "",
    usesApp(question.tables) ? "app" : "",
    usesMlb(question.tables) ? "mlb" : "",
    usesNba(question.tables) ? "nba" : "",
  ].join(",");

  // SQL and Excel are local and cheap, so warm them immediately. Python and R
  // are not, so they wait for the learner to press something.
  useEffect(() => {
    let cancelled = false;
    if (isSql) {
      let db: Database | null = null;
      Promise.all([
        import("sql.js").then((m) =>
          m.default({ locateFile: () => "/sql-wasm.wasm" }),
        ),
        import("@/lib/fantasy-data"),
        // The practice store, only for a question that uses it.
        extraTables.includes("shop") ? import("@/lib/practice-datasets") : null,
        // The 2025 play-by-play (~0.8 MB), likewise.
        extraTables.includes("plays") ? import("@/lib/plays-dataset") : null,
        // Benchwarmer's event log (~170 KB), likewise.
        extraTables.includes("app") ? import("@/lib/app-dataset") : null,
        // Baseball (~1.1 MB) or basketball (~0.7 MB), likewise.
        extraTables.includes("mlb") || extraTables.includes("nba") ? import("@/lib/sport-datasets") : null,
        // Arriving through a page transition: seed after the curtain lifts,
        // or the seed lands mid-reveal and stutters it on a phone.
        transitionSettled(),
      ])
        .then(async ([SQL, data, practice, plays, app, sports]) => {
          if (cancelled) return;
          const made = new SQL.Database();
          made.run(data.buildSeedSql());
          if (practice) made.run(practice.buildShopSeedSql());
          if (plays) await plays.loadPlays(made);
          if (app) await app.loadApp(made);
          if (sports && extraTables.includes("mlb")) await sports.loadMlb(made);
          if (sports && extraTables.includes("nba")) await sports.loadNba(made);
          // The page may have moved on while the rows downloaded.
          if (cancelled) {
            made.close();
            return;
          }
          db = made;
          dbRef.current = made;
          warmSql(made);
          setReady(true);
        })
        .catch(() =>
          setOutcome({ error: "The SQL engine didn't load. Try a refresh." }),
        );
      return () => {
        cancelled = true;
        db?.close();
        dbRef.current = null;
      };
    }
    if (isExcel) {
      import("@/lib/excel-engine")
        .then((m) => m.ensureFormulaEngine())
        .then(() => !cancelled && setReady(true))
        .catch(() =>
          setOutcome({ error: "The formula engine didn't load. Try a refresh." }),
        );
      return () => {
        cancelled = true;
      };
    }
    return () => {
      cancelled = true;
    };
  }, [isSql, isExcel, extraTables]);

  /** Run the learner's work, and optionally grade it. */
  const attempt = useCallback(
    async (grade: boolean) => {
      if (grade && locked) {
        setOffer(true);
        return;
      }
      setVerdict(null);
      setFindings(null);
      if (grade) setTries((t) => t + 1);
      const started = performance.now();
      const note = (kind: AttemptKind, ok: boolean) => {
        if (!grade) return;
        const rows = logAttempt(question.id, {
          day,
          ok,
          kind,
          ms: Math.round(performance.now() - started),
          hints: hintsShownRef.current,
        });
        const tally = attemptTally(rows);
        const hint = hintsShownRef.current > 0 ? " A hint was already open." : "";
        setAttemptNote(
          ok
            ? `Accepted on attempt ${tally.tries}.${hint}`
            : `Attempt ${tally.tries}. Not accepted yet.${hint}`,
        );
        pushAttemptsIfSignedIn();
      };

      if (isSql) {
        const db = dbRef.current;
        if (!db) return;
        const schema = tables.map((t) => ({ name: t.table, columns: t.columns }));
        let mine: QueryExecResult | undefined;
        setSqlRunning(true);
        try {
          mine = await runSqlTimed(db, code);
        } catch (e) {
          const error = e instanceof Error ? e.message : String(e);
          setOutcome({ error });
          // A stopped query has no SQLite error to read; the message says it all.
          setFindings(isSqlTimeout(e) ? null : diagnoseSql({ sql: code, error, schema }));
          note(isSqlTimeout(e) ? "timeout" : "error", false);
          return;
        } finally {
          setSqlRunning(false);
        }
        // The page may have moved on while the query ran.
        if (dbRef.current !== db) return;
        setOutcome({ grid: mine });
        setRanSql(code);
        if (!grade) return;
        const key = db.exec(question.expected)[0];
        const orderMatters = question.orderMatters ?? false;
        const ok = resultsMatch(mine, key, orderMatters);
        if (!ok) setFindings(diagnoseSql({ sql: code, mine, key, orderMatters, schema }));
        note(ok ? "accepted" : "wrong", ok);
        finish(ok, ok ? null : gridDiag(mine, key, orderMatters));
        return;
      }

      if (isExcel) {
        const engine = await import("@/lib/excel-engine");
        const sheet = question.sheet;
        const mine = await engine.evaluateFormula(code, sheet);
        if (mine.error) {
          setOutcome({ error: mine.error });
          note("error", false);
          return;
        }
        // A formula that reads no cell is rejected even when the number is
        // right — reading the answer off the grid is not the skill.
        if (grade && !engine.referencesCells(code)) {
          setOutcome({
            text: engine.formatValue(mine.value),
            error:
              "That answer doesn't reference a cell. Point at the data rather than typing the number you can see.",
          });
          note("wrong", false);
          return;
        }
        setOutcome({ text: engine.formatValue(mine.value) });
        if (!grade) return;
        const key = await engine.evaluateFormula(question.expected, sheet);
        const okX = engine.valuesMatch(mine.value, key.value);
        note(okX ? "accepted" : "wrong", okX);
        finish(okX, okX ? null : valueDiag(mine.value, key.value));
        return;
      }

      // Python and R: a cold runtime is a download, so say so and wait.
      setBooting(true);
      try {
        const rt = await import("@/lib/runtimes");
        if (fnTests) {
          // Run calls the examples; Submit calls every test, hidden ones too.
          const run = await rt.runFunctionTests(code, grade ? fnTests : examples);
          setReady(true);
          if (run.error || !run.results) {
            setOutcome({ error: run.error ?? "The tests didn't run.", text: run.printed || undefined });
            note("error", false);
            return;
          }
          setOutcome({ tests: run.results, graded: grade, text: run.printed || undefined });
          if (!grade) return;
          const okF = run.results.every((r) => r.pass);
          note(okF ? "accepted" : "wrong", okF);
          finish(okF, failSentence(run.results));
          return;
        }
        const lang = question.lang === "r" ? "r" : "python";
        const prelude = question.setup ?? "";
        const mine = await rt.runCode(lang, `${prelude}\n${code}`);
        setReady(true);
        if (mine.error) {
          setOutcome({ error: mine.error });
          note("error", false);
          return;
        }
        setOutcome({ text: mine.stdout || "(nothing printed)" });
        if (!grade) return;
        const key = await rt.runCode(lang, `${prelude}\n${question.expected}`);
        // The same comparison the lessons use: line by line, spacing and
        // NumPy's np.int64(...) wrappers ignored.
        const okP =
          Boolean(mine.stdout.trim()) &&
          rt.outputsMatch(mine.stdout, key.stdout ?? "");
        note(okP ? "accepted" : "wrong", okP);
        finish(okP, okP ? null : printDiag(mine.stdout, key.stdout ?? ""));
      } finally {
        setBooting(false);
      }

      function finish(ok: boolean, why: string | null = null) {
        setVerdict(ok ? "right" : "wrong");
        setDiag(why);
        playSfx(ok ? "touchdown" : "miss");
        if (!ok) return;
        // The accepted answer is kept and the draft let go: coming back to a
        // solved question opens on a clean editor with "My answer" beside it.
        saveSolution(question.id, code);
        setMySolution(code);
        clearDraft(question.id);
        const firstSolve = !alreadySolved;
        const beforeSolved = new Set(loadProgress().solvedQuestions);
        if (beforeSolved.size === 0) markFunnel("first-solve");
        const streakBefore = solveStreak(loadSolveLog(), day);
        const log = logSolve(question.id, day);
        solveQuestion(
          question.id,
          DIFFICULTY_XP[question.difficulty],
          isQotd,
          day,
          prevDay,
        );
        pushIfSignedIn();
        setReward({
          xp: firstSolve ? DIFFICULTY_XP[question.difficulty] : 0,
          tickets: (firstSolve ? 5 : 1) + (isQotd ? 10 : 0),
        });
        setAlreadySolved(true);
        const progress = loadProgress();
        if (solveContext) {
          const after = new Set(progress.solvedQuestions);
          const all = [...solveContext.bank.easy, ...solveContext.bank.medium, ...solveContext.bank.hard];
          const count = (ids: string[], set: Set<string>) => ids.filter((id) => set.has(id)).length;
          const diffIds = solveContext.bank[question.difficulty];
          const streakNow = solveStreak(log, day);
          setAccepted({
            first: firstSolve,
            solved: count(all, after),
            total: all.length,
            diffSolved: count(diffIds, after),
            diffTotal: diffIds.length,
            topic: solveContext.topic
              ? { id: solveContext.topic.id, name: solveContext.topic.name, done: count(solveContext.topic.ids, after), total: solveContext.topic.ids.length }
              : null,
            streak: streakNow.current,
            streakUp: streakNow.current > streakBefore.current || (!streakBefore.today && streakNow.today),
            milestone: firstSolve ? milestoneCrossed(count(all, beforeSolved), count(all, after)) : null,
          });
        }
        const promoted = consumeRankUp(progress);
        if (promoted) {
          setRankUp(promoted);
          // The depth chart carries its own sound.
          moments.play(promotedMoment(promoted, RANKS));
        }
        if (!progress.username?.trim()) setNeedsName(true);
        // Soft offer after the daily: waitlist while the paywall is off,
        // Pass checkout once it's on. Never before or during the solve.
        const soft =
          isQotd &&
          (pass === false || !PAYWALL_LIVE) &&
          !( !PAYWALL_LIVE && waitlistJoined() );
        if (soft) {
          let seen = false;
          try {
            seen = localStorage.getItem(AFTER_DAILY_KEY) === day;
          } catch {
            /* show it */
          }
          setAfterDailyOffer(!seen);
        }
      }
    },
    // `finish` is declared inside so it closes over the current solve state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [code, question, isSql, isExcel, alreadySolved, isQotd, day, prevDay, locked, pass],
  );

  // Credit the data's own source: nflverse for the NFL, Retrosheet for MLB,
  // ESPN via sportsdataverse for the NBA, "invented" for the store and app.
  const invented = dataCredit(question.tables);
  const sport = sportOfTables(question.tables);
  const invented_ = invented?.text.startsWith("Invented") ?? false;
  const dataPhrase = invented_ ? "invented practice data" : `real ${sportInfo(sport).league} data`;
  // A function question is plain Python: Pyodide without pandas.
  const weight = fnTests ? "~6 MB first run" : LANG_WEIGHT[question.lang];
  // A friend's link from an earlier day still works; it just isn't today's.
  const challengeIsToday = !!challenge && isQotd && challenge.number === dailyNumber(day);
  const players = featuredPlayers(question, 3);
  const canPress = isSql ? ready && !sqlRunning : isExcel ? ready : !booting;

  return (
    <>
      {claim && <script dangerouslySetInnerHTML={{ __html: sportClaimScript(claim) }} />}
      <AppNav back="/questions" backLabel="all questions" />
      <main data-min-page className="mx-auto min-h-screen w-full max-w-6xl px-4 pb-24 pt-5 sm:px-6">
        {challenge && (
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3">
            <span className="font-mono text-base tracking-[0.12em]" aria-hidden>
              {triesSquares(challenge.tries)}
            </span>
            <p className="text-sm text-ink">
              A friend solved this in{" "}
              <strong>
                {challenge.tries} {challenge.tries === 1 ? "try" : "tries"}
              </strong>{" "}
              as Daily {LANG_LABEL[question.lang]} #{challenge.number}.{" "}
              {challengeIsToday ? "Your turn." : "Beat their score, then try today's."}
            </p>
            {!challengeIsToday && (
              <Link href="/questions" className="ml-auto font-mono text-[11px] font-bold uppercase tracking-wider text-gold hover:underline">
                Today&apos;s is #{dailyNumber(day)} →
              </Link>
            )}
          </div>
        )}
        {/* On a phone this is a column in reading order: the problem, then
            the editor, then the tables and hints. On a desktop it is two
            columns, with the editor spanning both rows on the right. Putting
            the editor third on a phone meant scrolling past every reference
            block before you could type a character. */}
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:items-start">
          {/* ── The problem ───────────────────────────────── */}
          <section className="order-1 lg:col-span-5 lg:col-start-1 lg:row-start-1">
            <div className="surface overflow-hidden rounded-2xl border border-panel-border bg-panel">
              <div data-deco className="relative h-36 overflow-hidden border-b border-panel-border">
                {art}
                <div className="absolute inset-y-0 right-4 flex items-center">
                  <FaceCluster players={players} size={72} names={false} />
                </div>
                {isQotd && (
                  <span className="absolute left-4 top-4 rounded-full border border-gold/50 bg-night/80 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-gold">
                    Question of the day
                  </span>
                )}
                {alreadySolved && (
                  <span className="absolute right-4 top-4 rounded-full border border-turf/50 bg-night/80 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-turf">
                    ✓ Solved
                  </span>
                )}
              </div>

              <div className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <DifficultyChip difficulty={question.difficulty} />
                  <span data-min-plain className="rounded-full border border-ice/40 bg-ice/10 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-ice">
                    {LANG_LABEL[question.lang]}
                  </span>
                  <span data-deco className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    +{DIFFICULTY_XP[question.difficulty]} XP
                  </span>
                  <button
                    type="button"
                    onClick={() => setSaved(toggleSaved(question.id))}
                    aria-pressed={saved}
                    title={saved ? "Remove from your saved questions" : "Save this question for later"}
                    className={`ml-auto rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest transition-colors ${
                      saved
                        ? "border-gold/60 bg-gold/10 text-gold"
                        : "border-panel-border text-ink-muted hover:border-gold/40 hover:text-gold"
                    }`}
                  >
                    {saved ? "★ Saved" : "☆ Save"}
                  </button>
                </div>
                <h1 className="mt-2 font-display text-2xl font-bold text-ink">
                  {number ? <span data-min-only>{number}. </span> : null}
                  {question.title}
                </h1>
                {/* The task first, said plainly and set big; the answer's
                    shape under it; then Coach with the situation around it.
                    The story used to carry the ask ("Settle it."), and
                    people read past it. */}
                <QuestionTask
                  ask={question.ask}
                  returns={question.returns}
                  expected={isSql ? question.expected : undefined}
                  done={alreadySolved || verdict === "right"}
                  className="mt-4"
                />

                <SceneLine
                  mood={alreadySolved || verdict === "right" ? celebrationFor(question.id) : "think"}
                  className="mt-4"
                >
                  {question.prompt}
                </SceneLine>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {question.tags.map((t) => (
                    <span
                      key={t}
                      data-min-tag
                      className="rounded-md border border-panel-border px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* -- Reference: tables, prelude, hints -- */}
          <section className="order-3 lg:col-span-5 lg:col-start-1 lg:row-start-2">
            {/* What you're working on. Only the tables this question touches —
                a learner who has to scroll past three irrelevant ones to find
                a column name stops looking and guesses. */}
            {isSql && (
              <div className="surface mt-3 rounded-2xl border border-panel-border bg-panel p-5">
                <TablePreview tables={tables} ready={ready} run={(q) => dbRef.current?.exec(q)[0]} />
                <p className="mt-3 border-t border-panel-border pt-2 font-mono text-[10px] text-ink-muted">
                  {invented ? invented.text : SHORT_CREDIT} ·{" "}
                  <Link
                    href={invented ? invented.href : "/data"}
                    className="text-turf hover:underline"
                  >
                    where this comes from
                  </Link>
                </p>
              </div>
            )}

            {fnTests && (
              <div className="surface mt-3 rounded-2xl border border-panel-border bg-panel p-5">
                <p className="label-broadcast text-turf">examples</p>
                <ul className="mt-2 space-y-2">
                  {examples.map((t) => (
                    <li key={t.call} className="rounded-lg border border-panel-border bg-night/60 px-3 py-2 font-mono text-[12px] leading-relaxed">
                      <span className="text-ink">{t.call}</span>
                      <span className="block text-ink-muted">
                        → <span className="text-turf">{t.expect}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
                  Run calls your function on these. Submit also runs{" "}
                  {fnTests.length - examples.length} hidden test
                  {fnTests.length - examples.length === 1 ? "" : "s"}, the
                  edge cases included. Return the answer; don&apos;t print it.
                </p>
              </div>
            )}

            {question.setup && (
              <div className="surface mt-3 rounded-2xl border border-panel-border bg-panel p-5">
                <p className="label-broadcast text-turf">already loaded</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                  This runs before your code. Same twenty players the SQL
                  questions use.
                </p>
                {/* Focusable so a keyboard can scroll it (axe, 2026-10-06). */}
                <pre
                  tabIndex={0}
                  aria-label="The setup code that runs before yours"
                  className="mt-3 max-h-40 overflow-auto rounded-lg border border-panel-border bg-night/60 px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-soft"
                >
                  {question.setup}
                </pre>
              </div>
            )}

            {isExcel && (
              <div className="mt-3">
                <ExcelGrid sheet={question.sheet} maxRows={8} />
              </div>
            )}

            <div className="mt-3 space-y-2">
              {ladder.slice(0, hintsShown).map((step, i) => (
                <div key={i} className="rounded-xl border border-ice/30 bg-ice/5 px-4 py-3 text-sm leading-relaxed text-ink-soft">
                  <p className="mb-1 font-mono text-[10px] font-bold uppercase tracking-wider text-ice">
                    Hint {i + 1} of {ladder.length} · {step.label}
                  </p>
                  <p>{step.text}</p>
                  {step.code && (
                    <pre className="mt-2 overflow-x-auto whitespace-pre rounded-lg bg-night/60 px-3 py-2 font-mono text-[12px] leading-relaxed text-ink-soft">
                      {step.code}
                    </pre>
                  )}
                </div>
              ))}
              {ladder.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHintsShown((n) => (n >= ladder.length ? 0 : n + 1))}
                  className="w-full rounded-xl border border-panel-border px-4 py-2.5 text-left font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft transition-colors hover:border-ice/40 hover:text-ice"
                >
                  {hintsShown === 0
                    ? "Need a hint?"
                    : hintsShown < ladder.length
                      ? `Another hint (${hintsShown + 1} of ${ladder.length})`
                      : "Hide hints"}
                </button>
              )}
              <button
                type="button"
                onClick={() => (locked ? setOffer(true) : setSolutionOpen((v) => !v))}
                className="w-full rounded-xl border border-panel-border px-4 py-2.5 text-left font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted transition-colors hover:border-gold/40 hover:text-gold"
              >
                {solutionOpen ? "Hide solution" : "Show solution"}
              </button>
              {solutionOpen && (
                <>
                  <pre className="overflow-x-auto rounded-xl border border-gold/30 bg-night/60 px-4 py-3 font-mono text-[12px] leading-relaxed text-ink-soft">
                    {question.expected}
                  </pre>
                  {isSql && ready && (
                    <FilmRoom sql={question.expected} getDb={getDb} subject="answer" variant="cta" locked={locked} onLocked={() => setOffer(true)} />
                  )}
                </>
              )}
            </div>
          </section>

          {/* ── The workspace ─────────────────────────────── */}
          {/* On wide screens the editor is a pane that stays beside the
              problem while the left column (tables, hints, solution)
              scrolls, as on any interview platform; it scrolls on its own
              when results and Query Doctor make it taller than the screen
              (2026-12-07: it used to scroll away with the page, leaving the
              right half empty under a short card). */}
          <section className="order-2 lg:sticky lg:top-[4.5rem] lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100svh-5.5rem)] lg:overflow-y-auto lg:overscroll-contain lg:rounded-2xl">
            <div className="surface rounded-2xl border border-panel-border bg-panel p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="label-broadcast text-ice">
                  {isExcel ? "your formula" : "your code"}
                </p>
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  {booting
                    ? `starting ${LANG_LABEL[question.lang]}…`
                    : sqlRunning
                      ? "running…"
                    : ready
                      ? `${LANG_LABEL[question.lang]} · in your browser`
                      : weight
                        ? `${LANG_LABEL[question.lang]} · ${weight}`
                        : "warming up…"}
                </span>
              </div>

              {/* Cmd/Ctrl+Enter submits, the way every editor of this shape
                  does. Caught on a wrapper because the keydown bubbles up out
                  of the textarea; preventDefault stops it inserting a newline
                  on the way. */}
              <div
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    if (canPress) void attempt(true);
                  }
                }}
              >
                <CodeEditor
                  value={code}
                  onChange={setCode}
                  lang={question.lang}
                  rows={isExcel ? 2 : 12}
                  ariaLabel={`${LANG_LABEL[question.lang]} for ${question.title}`}
                  disabled={booting}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void attempt(false)}
                  disabled={!canPress}
                  className="rounded-xl border border-panel-border px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft transition-colors hover:border-ice/50 hover:text-ice disabled:opacity-40"
                >
                  Run
                </button>
                <button
                  type="button"
                  onClick={() => void attempt(true)}
                  disabled={!canPress}
                  className="press btn-turf disabled:opacity-40"
                >
                  {booting ? "Starting…" : "Submit"}
                </button>
                <span className="hidden font-mono text-[10px] text-ink-muted md:inline">
                  ⌘ / Ctrl + Enter submits
                </span>
                {locked && <PassTag />}
                {mySolution && code !== mySolution && (
                  <button
                    type="button"
                    onClick={() => setCode(mySolution)}
                    title="Put the answer you were graded right on back in the editor"
                    className="ml-auto font-mono text-[11px] uppercase tracking-wider text-turf transition-colors hover:text-ink"
                  >
                    My answer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCode(starter);
                    clearDraft(question.id);
                    setDraftRestored(false);
                    setOutcome(null);
                    setVerdict(null);
                    setDiag(null);
                    setFindings(null);
                  }}
                  className={`${mySolution && code !== mySolution ? "" : "ml-auto "}font-mono text-[11px] uppercase tracking-wider text-ink-muted transition-colors hover:text-ink`}
                >
                  Reset
                </button>
              </div>

              {draftRestored && (
                <p className="mt-2 font-mono text-[10px] text-ink-muted" role="status">
                  Picked up where you left off. Reset starts over.
                </p>
              )}

              {offer && locked && <PassOffer moment="question" className="mt-3" />}

              {weight && !ready && !booting && (
                <p className="mt-2 font-mono text-[10px] leading-relaxed text-ink-muted">
                  First run downloads {LANG_LABEL[question.lang]} ({weight}).
                  After that it is instant for the rest of the session.
                </p>
              )}

              {outcome?.error && (
                <div className="mt-3 flex items-start gap-3 rounded-xl border border-gold/50 bg-gold/10 p-4">
                  <Coach mood="facepalm" size={48} className="hidden shrink-0 sm:block" />
                  <div className="min-w-0">
                    <p role="alert" className="font-mono text-[12px] leading-relaxed text-gold">
                      {outcome.error}
                    </p>
                    {attemptNote && <p className="mt-2 text-sm text-ink-muted">{attemptNote}</p>}
                  </div>
                </div>
              )}
              {outcome?.error && isSql && findings && (
                <QueryDoctorPanel findings={findings} sql={code} prompt={`${question.ask} ${question.prompt}`} returns={question.returns} questionId={question.id} tables={tables} />
              )}

              {verdict === "wrong" && (
                <div className="mt-3 flex items-start gap-3 rounded-xl border border-ice/40 bg-ice/5 p-4">
                  <Coach mood="shrug" size={48} className="hidden shrink-0 sm:block" />
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-ice">
                      Not quite what we&apos;re after.
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                      {fnTests
                        ? "At least one test came back different. What the function should return: "
                        : "It ran fine — it just produced something different. Compare your output against what the question asks for: "}
                      <span className="text-ink">{question.returns}</span>
                    </p>
                    {attemptNote && <p className="mt-2 text-sm text-ink-muted">{attemptNote}</p>}
                    {isSql && findings?.length ? (
                      <QueryDoctorPanel findings={findings} sql={code} prompt={`${question.ask} ${question.prompt}`} returns={question.returns} questionId={question.id} tables={tables} />
                    ) : (
                      diag && (
                        <p className="mt-2 rounded-lg border border-ice/30 bg-night/40 px-3 py-2 font-mono text-[12px] leading-relaxed text-ice">
                          {diag}
                        </p>
                      )
                    )}
                  </div>
                </div>
              )}

              {verdict === "right" && (
                <div className="mt-3 rounded-xl border border-turf/50 bg-turf/10 p-4">
                  <div className="flex items-start gap-3">
                    <Coach
                      mood={celebrationFor(question.id)}
                      size={54}
                      className="hidden shrink-0 sm:block"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2.5 font-display text-lg font-bold text-turf">
                        <span aria-hidden className="accepted-check">
                          ✓
                          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                            <i key={a} style={{ ["--a" as string]: `${a}deg` }} />
                          ))}
                        </span>
                        <span className="accepted-word">Accepted</span>
                      </p>
                      {attemptNote && <p className="mt-1 text-sm text-ink-muted">{attemptNote}</p>}
                      {accepted && (
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="What this solve counted towards">
                          <AcceptedStat label="Solved" value={`${accepted.solved}`} of={accepted.total} bump={accepted.first} />
                          <AcceptedStat
                            label={question.difficulty[0].toUpperCase() + question.difficulty.slice(1)}
                            value={`${accepted.diffSolved}`}
                            of={accepted.diffTotal}
                            bump={accepted.first}
                          />
                          {accepted.topic ? (
                            <AcceptedStat
                              label={accepted.topic.name}
                              value={`${accepted.topic.done}`}
                              of={accepted.topic.total}
                              bump={accepted.first}
                              href={`/questions?topic=${accepted.topic.id}`}
                            />
                          ) : (
                            <span />
                          )}
                          <AcceptedStat label="Day streak" value={`🔥 ${accepted.streak}`} bump={accepted.streakUp} />
                        </div>
                      )}
                      {accepted?.milestone && (
                        <p className="mt-3 rounded-xl border border-gold/50 bg-gold/10 px-3 py-2 font-display text-sm font-bold text-gold">
                          {accepted.milestone === 1
                            ? "Your first one. Welcome to the bank."
                            : `${accepted.milestone} questions solved. That's a milestone.`}
                        </p>
                      )}
                      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                        {question.explain}
                      </p>
                      {isSql && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <FilmRoom sql={question.expected} getDb={getDb} subject="answer" variant="cta" locked={locked} onLocked={() => setOffer(true)} />
                          <span className="text-xs text-ink-muted">Our answer, clause by clause, in the order the database runs it.</span>
                        </div>
                      )}
                      {reward && (
                        <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-gold">
                          {reward.xp > 0
                            ? `+${reward.xp} XP · +${reward.tickets} tickets`
                            : `+${reward.tickets} ticket${reward.tickets === 1 ? "" : "s"} · already banked the XP for this one`}
                          {(() => {
                            const t = tenureFrom(loadProgress());
                            return t.next
                              ? ` · ${t.need} to ${t.next.name}`
                              : "";
                          })()}
                        </p>
                      )}
                      {rankUp && (
                        <div className="mt-3 rounded-xl border border-gold/50 bg-gold/10 px-3 py-2.5">
                          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gold">
                            Promoted
                          </p>
                          <p className="mt-0.5 font-display text-lg font-bold text-ink">
                            You&apos;re a {rankUp.name}
                          </p>
                          <p className="text-xs text-ink-soft">{rankUp.blurb}</p>
                          <Link
                            href="/account#locker"
                            className="mt-1 inline-block font-mono text-[11px] font-bold uppercase tracking-wider text-gold hover:underline"
                          >
                            See your locker →
                          </Link>
                        </div>
                      )}
                      {needsName && (
                        <div className="mt-3 rounded-xl border border-ice/40 bg-ice/10 px-3 py-2.5">
                          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ice">
                            Name your player
                          </p>
                          <p className="mt-0.5 text-xs text-ink-soft">
                            Your callsign shows on shares and the leaderboard.
                          </p>
                          <div className="mt-2 flex gap-2">
                            <input
                              value={nameDraft}
                              onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
                              placeholder="Callsign"
                              maxLength={24}
                              className="min-w-0 flex-1 rounded-lg border border-panel-border bg-night px-2.5 py-1.5 font-display text-sm font-bold text-ink outline-none focus:border-ice"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!nameDraft.trim()) return;
                                setCallSign(nameDraft);
                                setNeedsName(false);
                              }}
                              className="rounded-lg border border-ice/50 bg-ice/15 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ice"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setNeedsName(false)}
                              className="font-mono text-[10px] uppercase tracking-wider text-ink-muted hover:text-ink"
                            >
                              Later
                            </button>
                          </div>
                        </div>
                      )}
                      {challenge && tries > 0 && (
                        <p className="mt-3 rounded-lg border border-panel-border bg-night/40 px-3 py-2 text-sm text-ink">
                          You: <strong>{tries}</strong> · Your friend: <strong>{challenge.tries}</strong>.{" "}
                          <span className={tries < challenge.tries ? "text-turf" : tries === challenge.tries ? "text-ice" : "text-gold"}>
                            {tries < challenge.tries
                              ? "You win."
                              : tries === challenge.tries
                                ? "Dead heat."
                                : "They take this one."}
                          </span>
                        </p>
                      )}
                      {afterDailyOffer && (
                        <PassOffer
                          moment="after-daily"
                          className="mt-3"
                          onDismiss={() => {
                            setAfterDailyOffer(false);
                            try {
                              localStorage.setItem(AFTER_DAILY_KEY, day);
                            } catch {
                              /* fine: it just shows again tomorrow */
                            }
                          }}
                        />
                      )}
                      {isQotd && tries > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2">
                          <span className="font-mono text-base tracking-[0.12em]" aria-hidden>
                            {triesSquares(tries)}
                          </span>
                          <span className="text-xs text-ink-soft">
                            Today&apos;s question in {tries} {tries === 1 ? "try" : "tries"}.
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              // The link is a challenge page: its preview shows
                              // this score and the squares, and a friend who
                              // opens it lands on the question with the score
                              // to beat.
                              const how = await shareText(
                                withIdentity(
                                  `DataDraft Daily ${LANG_LABEL[question.lang]} #${dailyNumber(day)} · solved in ${tries} ${tries === 1 ? "try" : "tries"}
${triesSquares(tries)}
Same question for everyone today:
${SITE_URL}/questions/${question.id}/vs/${encodeDailyResult(dailyNumber(day), tries)}`,
                                  shareIdentity(loadProgress()),
                                ),
                              );
                              setShareNote(how === "copied" ? "Copied" : how === "failed" ? "Couldn't copy" : null);
                            }}
                            className="press ml-auto rounded-lg border border-gold/60 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-gold transition-colors hover:bg-gold/15"
                          >
                            {shareNote ?? "Share"}
                          </button>
                        </div>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {nextId && (
                          <Link
                            href={`/questions/${nextId}`}
                            className="press btn-turf"
                          >
                            Next question
                          </Link>
                        )}
                        <Link
                          href="/questions"
                          className="rounded-xl border border-panel-border px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft transition-colors hover:border-turf/40"
                        >
                          Back to the bank
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {outcome?.grid && (
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      your result · {outcome.grid.values.length} row
                      {outcome.grid.values.length === 1 ? "" : "s"}
                    </p>
                    <div className="flex items-center gap-2">
                    {ranSql && (
                      <FilmRoom sql={ranSql} getDb={getDb} subject="yours" locked={locked} onLocked={() => setOffer(true)} />
                    )}
                    <ChartIt
                      grid={outcome.grid}
                      title={question.title}
                      subtitle={isQotd ? `Today's DataDraft question · one SQL query on ${dataPhrase}` : `One SQL query on ${dataPhrase}`}
                      credit={chartCredit(question.tables, NFLVERSE_CREDIT)}
                      // Team colours and crests are the NFL's: an MLB "SF" or
                      // an NBA "DET" would wear the wrong ones.
                      preset={sport === "nfl" ? undefined : { team: null, players: null, logos: false }}
                      shareUrl={`${SITE_URL}/questions/${question.id}`}
                      shareText={isQotd ? `Solved today's DataDraft question: ${question.title}` : `${question.title}, in one SQL query.`}
                    />
                    </div>
                  </div>
                  <ResultGrid res={outcome.grid} sql={ranSql ?? undefined} />
                </div>
              )}

              {outcome?.tests && (
                <div className="mt-4">
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    {outcome.graded ? "tests" : "examples"} ·{" "}
                    {outcome.tests.filter((r) => r.pass).length} of {outcome.tests.length} passed
                  </p>
                  <ul className="space-y-1.5" data-fn-results>
                    {outcome.tests.map((r, i) => (
                      <li
                        key={i}
                        className={`rounded-lg border px-3 py-2 font-mono text-[12px] leading-relaxed ${
                          r.pass ? "border-turf/30 bg-turf/5" : "border-gold/40 bg-gold/5"
                        }`}
                      >
                        <span className={r.pass ? "text-turf" : "text-gold"} aria-hidden>
                          {r.pass ? "✓ " : "✗ "}
                        </span>
                        <span className="sr-only">{r.pass ? "Passed: " : "Failed: "}</span>
                        {r.test.hidden ? (
                          <span className="text-ink-soft">hidden test · {r.pass ? "passed" : r.test.hidden}</span>
                        ) : (
                          <span className="text-ink">{r.test.call}</span>
                        )}
                        {!r.pass && (
                          <span className="block text-ink-muted">
                            {r.raised ? "raised" : "returned"} <span className="text-ink">{r.got}</span>
                            {!r.test.hidden && (
                              <>
                                {" "}· expected <span className="text-turf">{r.test.expect}</span>
                              </>
                            )}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {outcome?.text !== undefined && (
                <div className="mt-4">
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                    {isExcel ? "value" : fnTests ? "your prints" : "output"}
                  </p>
                  <pre className="max-h-56 overflow-auto rounded-lg border border-panel-border bg-night/60 px-3 py-2 font-mono text-[12px] leading-relaxed text-ink">
                    {outcome.text}
                  </pre>
                </div>
              )}
            </div>
          </section>
        </div>

        <nav
          aria-label="Question navigation"
          className="mt-6 flex items-center justify-between gap-3 border-t border-panel-border pt-4 font-mono text-[11px] uppercase tracking-wider"
        >
          {prevId ? (
            <Link
              href={`/questions/${prevId}`}
              className="text-ink-muted transition-colors hover:text-ink"
            >
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-ink-muted">
            {LANG_LABEL[question.lang]} · {position} of {total}
          </span>
          {nextId ? (
            <Link
              href={`/questions/${nextId}`}
              className="text-ink-muted transition-colors hover:text-ink"
            >
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </main>
      {moments.node}
    </>
  );
}

/** One number on the Accepted panel, with the bank total under it. */
function AcceptedStat({ label, value, of, bump, href }: { label: string; value: string; of?: number; bump: boolean; href?: string }) {
  const body = (
    <>
      <span className="block truncate font-mono text-[10px] uppercase tracking-wider text-ink-muted">{label}</span>
      <span className="mt-0.5 block font-display text-lg font-bold leading-tight text-ink">
        <span className={bump ? "accepted-bump" : undefined}>{value}</span>
        {of !== undefined && <span className="ml-0.5 text-[12px] font-normal text-ink-muted">/{of}</span>}
      </span>
    </>
  );
  const cls = "rounded-lg border border-turf/25 bg-night/40 px-2.5 py-2";
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-turf/60`} title={`More ${label} questions`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
