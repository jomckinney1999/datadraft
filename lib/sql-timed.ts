"use client";

/**
 * A learner's SQL, with a time limit. sql.js runs SQLite on whatever thread
 * calls it, and SQLite can't be interrupted from that same thread, so a
 * runaway query on the main thread froze the tab for good (a recursive CTE
 * with no stop, a cross join of the play-by-play with itself). Here it runs
 * in a worker (lib/sql-run.worker.ts) holding a copy of the page's database;
 * past SQL_TIME_LIMIT_MS the worker is terminated, the run fails with
 * SQL_TIMEOUT_ERROR, and the next run starts a fresh one.
 *
 * Only the learner's statement goes through here. Answer keys, table
 * previews and the Film Room stay on the page's own database: they're ours,
 * and they finish.
 *
 * The copy is the page's `db.export()`, taken on the first run and again
 * whenever the page's database has changed since (rows written or the
 * schema altered by the page's own code, e.g. the Draft Room syncing its
 * tables). Loading it is never on the clock; the clock covers the run.
 * Where workers aren't available, the run falls back to the main thread,
 * which is what every page did before.
 */
import type { Database, QueryExecResult } from "sql.js";
import { execGrid } from "@/lib/sql-grade";

export const SQL_TIME_LIMIT_MS = 10_000;

export const SQL_TIMEOUT_ERROR =
  "This query ran for more than 10 seconds, so it was stopped. Look for a recursive CTE with no stopping condition, or a join with no ON that pairs every row with every other row.";

type Pending = { resolve: (v: { ok: boolean; grid?: QueryExecResult; error?: string }) => void };

type Session = {
  worker: Worker;
  /** The page's database fingerprint the worker's copy was taken at. */
  stamp: string;
  loaded: Promise<void>;
};

const sessions = new WeakMap<Database, Session>();
const pending = new Map<number, Pending>();
let nextId = 1;
// One run at a time per page, so a clock starts when its run does.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Has the page's database changed since the copy? total_changes() counts rows
 * written on this connection (export reopens it, so it restarts at zero) and
 * schema_version moves with every CREATE, DROP or ALTER.
 */
function stampOf(db: Database): string {
  const res = db.exec("SELECT total_changes(), (SELECT schema_version FROM pragma_schema_version)");
  return res.length ? res[0].values[0].join("|") : "";
}

function post(worker: Worker, msg: object, transfer: Transferable[] = []) {
  const id = nextId++;
  return {
    id,
    done: new Promise<{ ok: boolean; grid?: QueryExecResult; error?: string }>((resolve) => {
      pending.set(id, { resolve });
      worker.postMessage({ ...msg, id }, transfer);
    }),
  };
}

function startWorker(): Worker {
  const worker = new Worker(new URL("./sql-run.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; grid?: QueryExecResult; error?: string }>) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    p.resolve(e.data);
  };
  return worker;
}

function session(db: Database): Session {
  const stamp = stampOf(db);
  const have = sessions.get(db);
  if (have && have.stamp === stamp) return have;
  const worker = have?.worker ?? startWorker();
  // export() closes and reopens the page's connection, which frees its
  // prepared statements; every caller here is synchronous, so none is open.
  const bytes = db.export();
  const fresh: Session = {
    worker,
    stamp: stampOf(db),
    loaded: post(worker, { type: "load", bytes }, [bytes.buffer]).done.then((r) => {
      if (!r.ok) throw new Error(r.error ?? "The SQL engine didn't load.");
    }),
  };
  sessions.set(db, fresh);
  return fresh;
}

function kill(db: Database) {
  const s = sessions.get(db);
  if (!s) return;
  s.worker.terminate();
  sessions.delete(db);
}

/**
 * Copy the database into a worker ahead of the first run, so pressing Run
 * doesn't wait for it. Call once the page's database is seeded.
 */
export function warmSql(db: Database): void {
  if (typeof Worker === "undefined") return;
  try {
    session(db).loaded.catch(() => kill(db));
  } catch {
    /* the first run will try again, or fall back */
  }
}

/**
 * Run a learner's statement with the time limit. Resolves to the result grid
 * (columns kept when no rows match, as execGrid does) and throws the SQLite
 * error, or SQL_TIMEOUT_ERROR, like execGrid would.
 */
export function runSqlTimed(db: Database, sql: string): Promise<QueryExecResult> {
  const run = queue.then(() => runNow(db, sql));
  queue = run.catch(() => undefined);
  return run;
}

async function runNow(db: Database, sql: string): Promise<QueryExecResult> {
  if (typeof Worker === "undefined") return execGrid(db, sql);
  let s: Session;
  try {
    s = session(db);
    await s.loaded;
  } catch {
    kill(db);
    return execGrid(db, sql);
  }
  const { id, done } = post(s.worker, { type: "exec", sql });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), SQL_TIME_LIMIT_MS);
  });
  const outcome = await Promise.race([done, timeout]);
  clearTimeout(timer);
  if (outcome === "timeout") {
    pending.delete(id);
    kill(db);
    throw new Error(SQL_TIMEOUT_ERROR);
  }
  if (!outcome.ok) throw new Error(outcome.error ?? "The query failed.");
  return outcome.grid ?? { columns: [], values: [] };
}

/** True for the error runSqlTimed throws when it stops a query. */
export function isSqlTimeout(e: unknown): boolean {
  return e instanceof Error && e.message === SQL_TIMEOUT_ERROR;
}
