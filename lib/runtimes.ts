"use client";

/**
 * Live code execution for lesson exercises.
 *
 * Three runtimes, one interface:
 *   sql    → sql.js (bundled, seeded from lib/fantasy-data.ts)
 *   python → Pyodide + pandas, lazy-loaded from CDN
 *   r      → WebR + dplyr, lazy-loaded from CDN
 *
 * Python and R are multi-megabyte WebAssembly downloads, so they are NEVER
 * fetched on page load — only when a learner opens an exercise in that
 * language, and the UI shows a loading state while it happens. Measured cold
 * starts on a normal connection: Python ~1.8s (incl. pandas), R ~3.7s (incl.
 * dplyr). Each runtime initialises once per page and is reused after that.
 *
 * Versions are pinned deliberately. Floating these to @latest means a silent
 * upstream change can break grading for every learner at once.
 */


import { fnHarness, gradeTests, readHarness, type FnResult, type FnTest } from "./fn-tests";

export type Lang = "sql" | "python" | "r";

export type RunResult = {
  /** Whatever the learner's code printed, trimmed. Grading compares this. */
  stdout: string;
  /** Runtime/syntax error message, or null. Errors don't cost a heart. */
  error: string | null;
};

const PYODIDE_VERSION = "0.28.3";
// NEXT_PUBLIC_PYODIDE_URL self-hosts Pyodide (and is how the worker is
// tested where the CDN is blocked); the CDN otherwise.
const PYODIDE_URL =
  process.env.NEXT_PUBLIC_PYODIDE_URL || `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const WEBR_VERSION = "0.5.4";
const WEBR_URL = `https://webr.r-wasm.org/v${WEBR_VERSION}/webr.mjs`;

export const LANG_LABEL: Record<Lang, string> = {
  sql: "SQL",
  python: "Python",
  r: "R",
};

/** Rough download weight, shown to the learner before a cold start. */
export const LANG_WEIGHT: Record<Lang, string> = {
  sql: "",
  python: "~12 MB",
  r: "~30 MB",
};

type Status = "idle" | "loading" | "ready" | "error";

const status: Record<Lang, Status> = { sql: "idle", python: "idle", r: "idle" };

export function runtimeStatus(lang: Lang): Status {
  return status[lang];
}

// ── SQL ───────────────────────────────────────────────────────────

type SqlDb = { exec: (sql: string) => SqlExecResult[]; close: () => void };
type SqlExecResult = { columns: string[]; values: unknown[][] };

let sqlPromise: Promise<SqlDb> | null = null;

async function getSql(): Promise<SqlDb> {
  if (!sqlPromise) {
    status.sql = "loading";
    // The dataset comes with the engine, never up front: this module is in
    // the lesson player's bundle, and most lessons never run SQL code.
    sqlPromise = Promise.all([
      import("sql.js").then((mod) => mod.default({ locateFile: () => "/sql-wasm.wasm" })),
      import("@/lib/fantasy-data"),
    ])
      .then(([SQL, data]) => {
        const db = new SQL.Database() as unknown as SqlDb;
        db.exec(data.buildSeedSql());
        status.sql = "ready";
        return db;
      })
      .catch((err) => {
        status.sql = "error";
        sqlPromise = null;
        throw err;
      });
  }
  return sqlPromise;
}

/** Render a SQL result set the way the results table shows it. */
function formatSqlResult(res: SqlExecResult | undefined): string {
  if (!res || res.columns.length === 0) return "";
  const head = res.columns.join(" | ");
  const rows = res.values.map((r) =>
    r.map((c) => (c === null ? "null" : String(c))).join(" | "),
  );
  return [head, ...rows].join("\n");
}

// ── Python ────────────────────────────────────────────────────────
//
// Python runs in a Web Worker, so a loop that never ends can be stopped
// (2026-12-07). On the main thread, `while True: pass` froze the tab for
// good: nothing can interrupt WebAssembly that never yields. In a worker,
// a run that outlives PY_TIME_LIMIT_MS is ended by terminating the worker,
// and the next run boots a fresh one. Booting (the download, pandas) is
// never timed; only the learner's run is.

/** How long one run may take before it's stopped. */
export const PY_TIME_LIMIT_MS = 10_000;

export const PY_TIMEOUT_ERROR =
  `Your code ran for more than ${PY_TIME_LIMIT_MS / 1000} seconds and was stopped. ` +
  "Look for a loop that never ends, like a while whose condition never turns false. " +
  "Python restarts on your next run.";

export const PY_LOAD_ERROR =
  "Python couldn't download. Check your connection (or anything blocking cdn.jsdelivr.net) and press Run again.";

/**
 * The worker's source. A Blob rather than a bundled file: it only needs
 * Pyodide's own loader from the CDN. A module worker, loading pyodide.mjs
 * with import(), as the main thread did: a classic worker's importScripts
 * of a cross-origin script was refused by Chromium in testing, where the
 * module import (which jsDelivr allows with CORS) works. Kept to plain
 * JavaScript in an array so nothing here is escaped.
 */
const WORKER_SOURCE = [
  "let py = null;",
  "let pandas = null;",
  "function boot(indexURL, core) {",
  "  if (!py) py = import(indexURL + 'pyodide.mjs').then((m) => m.loadPyodide({ indexURL }));",
  "  return py.then((p) => {",
  "    if (core) return p;",
  "    if (!pandas) pandas = p.loadPackage('pandas');",
  "    return pandas.then(() => p);",
  "  });",
  "}",
  "self.onmessage = async (e) => {",
  "  const { id, type, code, core, indexURL } = e.data;",
  "  let out = '';",
  "  try {",
  "    const p = await boot(indexURL, core);",
  "    if (type === 'run') {",
  "      p.setStdout({ batched: (s) => { out += s + '\\n'; } });",
  "      p.setStderr({ batched: (s) => { out += s + '\\n'; } });",
  "      await p.runPythonAsync(code);",
  "    }",
  "    self.postMessage({ id, ok: true, stdout: out });",
  "  } catch (err) {",
  "    self.postMessage({ id, ok: false, stdout: out, error: String((err && err.message) || err) });",
  "  }",
  "};",
].join("\n");

type PyReply = { id: number; ok: boolean; stdout: string; error?: string };
type Pending = { resolve: (r: PyReply) => void; reject: (e: Error) => void };

let pyWorker: Worker | null = null;
let pyNextId = 1;
const pyPending = new Map<number, Pending>();
/** Runs go one at a time, so a run's clock starts when it actually starts. */
let pyQueue: Promise<unknown> = Promise.resolve();
let pyBooted = false;
let pyPandas = false;

class PyTimeout extends Error {}

function pyKill(reason: Error) {
  pyWorker?.terminate();
  pyWorker = null;
  pyBooted = false;
  pyPandas = false;
  pyPending.forEach((p) => p.reject(reason));
  pyPending.clear();
}

function getPyWorker(): Worker {
  if (!pyWorker) {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    pyWorker = new Worker(url, { type: "module" });
    URL.revokeObjectURL(url);
    pyWorker.onmessage = (e: MessageEvent<PyReply>) => {
      const p = pyPending.get(e.data.id);
      if (!p) return;
      pyPending.delete(e.data.id);
      p.resolve(e.data);
    };
    pyWorker.onerror = (e) => {
      e.preventDefault();
      pyKill(new Error(e.message || "Python stopped unexpectedly."));
    };
  }
  return pyWorker;
}

function pyPost(msg: { type: "init" | "run"; code?: string; core: boolean }, timeoutMs?: number): Promise<PyReply> {
  const worker = getPyWorker();
  const id = pyNextId++;
  return new Promise<PyReply>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    pyPending.set(id, {
      resolve: (r) => {
        clearTimeout(timer);
        resolve(r);
      },
      reject: (e) => {
        clearTimeout(timer);
        reject(e);
      },
    });
    if (timeoutMs) timer = setTimeout(() => pyKill(new PyTimeout(PY_TIMEOUT_ERROR)), timeoutMs);
    worker.postMessage({ ...msg, id, indexURL: PYODIDE_URL });
  });
}

/**
 * Pyodide in the worker, with pandas unless `core`. The function-graded
 * questions are plain Python, so they skip pandas: about 6 MB on the wire
 * instead of 12. pandas loads on the first run that wants it.
 */
async function getPython(core = false): Promise<void> {
  if (pyBooted && (core || pyPandas)) return;
  status.python = "loading";
  try {
    const reply = await pyPost({ type: "init", core });
    if (!reply.ok) throw new Error(reply.error);
  } catch (err) {
    status.python = "error";
    pyKill(err instanceof Error ? err : new Error(String(err)));
    // The raw error is a browser's ("Failed to execute 'importScripts'…"),
    // which tells a learner nothing they can act on.
    throw new Error(PY_LOAD_ERROR);
  }
  pyBooted = true;
  if (!core) pyPandas = true;
  status.python = "ready";
}

/** One Python run: boot untimed, then run on the clock. */
function runPython(code: string, core: boolean): Promise<RunResult> {
  const job = pyQueue.then(async (): Promise<RunResult> => {
    await getPython(core);
    try {
      const reply = await pyPost({ type: "run", code, core }, PY_TIME_LIMIT_MS);
      if (!reply.ok) return { stdout: "", error: cleanError(new Error(reply.error)) };
      return { stdout: reply.stdout.trim(), error: null };
    } catch (err) {
      if (err instanceof PyTimeout) {
        status.python = "idle";
        return { stdout: "", error: err.message };
      }
      throw err;
    }
  });
  pyQueue = job.catch(() => undefined);
  return job;
}

// ── R ─────────────────────────────────────────────────────────────

type WebRShell = {
  init: () => Promise<void>;
  installPackages: (pkgs: string[]) => Promise<void>;
  evalRString: (code: string) => Promise<string>;
  interrupt: () => void;
  close: () => void;
};

// R has a clock too (2026-12-07). WebR already runs R in its own worker, so
// `repeat {}` never froze the tab, but it never ended either, and every run
// after it queued behind it for good. Past R_TIME_LIMIT_MS the run is
// interrupted; if R doesn't stop within R_GRACE_MS (an interrupt needs R to
// reach a point where it checks), WebR is closed and the next run boots a
// fresh one. Booting (the download, dplyr) is never on the clock.
export const R_TIME_LIMIT_MS = 10_000;
const R_GRACE_MS = 1_500;

export const R_TIMEOUT_ERROR =
  `Your code ran for more than ${R_TIME_LIMIT_MS / 1000} seconds and was stopped. ` +
  "Look for a loop that never ends: a repeat with no break, or a while whose condition never turns FALSE.";

// One R run at a time, so a clock starts when its run does.
let rQueue: Promise<unknown> = Promise.resolve();

async function runRTimed(code: string): Promise<string> {
  const webR = await getR();
  const run = webR.evalRString(code);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const wait = (ms: number) =>
    new Promise<"timeout">((resolve) => {
      timer = setTimeout(() => resolve("timeout"), ms);
    });
  try {
    const first = await Promise.race([run, wait(R_TIME_LIMIT_MS)]);
    if (first !== "timeout") return first;
    clearTimeout(timer);
    try {
      webR.interrupt();
    } catch {
      /* no interrupt channel: closing below still stops it */
    }
    const second = await Promise.race([run.then(() => "done" as const, () => "done" as const), wait(R_GRACE_MS)]);
    if (second === "timeout") {
      try {
        webR.close();
      } catch {
        /* already gone */
      }
      rPromise = null;
      status.r = "idle";
    }
    throw new Error(R_TIMEOUT_ERROR);
  } finally {
    clearTimeout(timer);
  }
}

function runR(code: string): Promise<string> {
  const run = rQueue.then(() => runRTimed(code));
  rQueue = run.catch(() => undefined);
  return run;
}

let rPromise: Promise<WebRShell> | null = null;

async function getR(): Promise<WebRShell> {
  if (!rPromise) {
    status.r = "loading";
    rPromise = (async () => {
      const mod = await import(/* webpackIgnore: true */ WEBR_URL);
      const webR = new mod.WebR();
      await webR.init();
      await webR.installPackages(["dplyr"]);
      // Tibbles print as data frames. A grouped summarise hands back a
      // tibble, which prints a "# A tibble" header, a row of column types
      // and three significant figures (32 where a data frame shows 32.0),
      // so a right answer from a dplyr pipeline never matched a key that
      // prints a data frame (2026-10-06). Every answer key prints data
      // frames, so this changes nothing for them.
      await webR.evalRString(
        '{ print.tbl_df <- function(x, ...) { print(as.data.frame(x), ...); invisible(x) }; "ok" }',
      );
      status.r = "ready";
      return webR as WebRShell;
    })().catch((err) => {
      status.r = "error";
      rPromise = null;
      throw err;
    });
  }
  return rPromise;
}

// ── Public API ────────────────────────────────────────────────────

/** Warm a runtime without running anything, so the UI can show progress. */
export async function ensureRuntime(lang: Lang): Promise<void> {
  if (lang === "sql") await getSql();
  else if (lang === "python") await getPython();
  else await getR();
}

export async function runCode(lang: Lang, code: string, opts: { core?: boolean } = {}): Promise<RunResult> {
  try {
    if (lang === "sql") {
      const db = await getSql();
      return { stdout: formatSqlResult(db.exec(code)[0]), error: null };
    }

    if (lang === "python") return await runPython(code, Boolean(opts.core));

    // Capture printed output the same way the console would show it.
    const wrapped = `paste(capture.output({\n${code}\n}), collapse = "\\n")`;
    const out = await runR(wrapped);
    return { stdout: String(out).trim(), error: null };
  } catch (err) {
    return { stdout: "", error: cleanError(err) };
  }
}

/**
 * Function-graded Python (lib/fn-tests.ts): run the learner's code in a
 * fresh namespace and call their function on each test. `printed` is what
 * their own code printed along the way, shown as output; `results` is null
 * when the code itself didn't run (a syntax error, or an error at the top
 * level), and `error` says why.
 */
export async function runFunctionTests(
  code: string,
  tests: FnTest[],
): Promise<{ printed: string; results: FnResult[] | null; error: string | null }> {
  const run = await runCode("python", fnHarness(code, tests.map((t) => t.call)), { core: true });
  if (run.error) return { printed: "", results: null, error: run.error };
  const { printed, raw } = readHarness(run.stdout);
  if (!raw) return { printed, results: null, error: "The tests didn't run. Check the code runs on its own." };
  return { printed, results: gradeTests(tests, raw), error: null };
}

/**
 * Tracebacks are noisy and mostly point at our wrapper rather than the
 * learner's mistake, so surface the last meaningful line.
 */
function cleanError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lines = raw.split("\n").filter((l) => l.trim());
  const meaningful = [...lines]
    .reverse()
    .find((l) => !/^\s*(File|at |\^+)/.test(l));
  return (meaningful ?? lines[lines.length - 1] ?? raw).trim().slice(0, 300);
}

// NumPy 2 prints a NumPy number with its type: dict(series) shows
// {'WR': np.int64(8)} where series.to_dict() shows {'WR': 8}. Same answer,
// so grading reads both as the plain value (2026-10-06: an exact match was
// marking print(dict(df["position"].value_counts())) wrong).
const NP_NUMBER = /np\.(?:u?int|float|complex|longdouble|clongdouble)\d*\(([^()]*)\)/g;
const NP_TEXT = /np\.(?:str_|bytes_)\(('[^']*'|"[^"]*")\)/g;
const NP_BOOL = /np\.(True|False)_/g;

/** Printed output as grading reads it: NumPy's type wrappers dropped. */
export function plainPrinted(s: string): string {
  return s.replace(NP_NUMBER, "$1").replace(NP_TEXT, "$1").replace(NP_BOOL, "$1");
}

/**
 * Grading: run the learner's code and the reference solution in the same
 * runtime and compare what they printed. Whitespace-insensitive per line so
 * formatting differences don't fail a correct answer, and blind to NumPy's
 * type wrappers (see plainPrinted).
 */
export function outputsMatch(a: string, b: string): boolean {
  const norm = (s: string) =>
    plainPrinted(s)
      .split("\n")
      .map((l) => l.trim().replace(/\s+/g, " "))
      .filter(Boolean)
      .join("\n");
  return norm(a) === norm(b);
}
