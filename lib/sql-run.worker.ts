/// <reference lib="webworker" />
/**
 * Runs a learner's SQL off the main thread, so a query that never ends (a
 * recursive CTE with no stop, a cross join of the play-by-play with itself)
 * can be stopped by terminating this worker instead of freezing the tab.
 * lib/sql-timed.ts owns it; nothing else talks to it.
 *
 * It holds a copy of the page's database: the page's own `db.export()`
 * bytes, loaded once and again whenever the page's database changes. The
 * learner's statements run against the copy, so a CREATE TABLE they type
 * lives here and never touches the database their answer is graded on.
 */
import initSqlJs, { type Database } from "sql.js";
import { execGrid } from "./sql-grade";

type Inbound =
  | { type: "load"; id: number; bytes: Uint8Array }
  | { type: "exec"; id: number; sql: string };

let db: Database | null = null;
const SQL = initSqlJs({ locateFile: () => "/sql-wasm.wasm" });

self.onmessage = async (e: MessageEvent<Inbound>) => {
  const msg = e.data;
  try {
    if (msg.type === "load") {
      const S = await SQL;
      db?.close();
      db = new S.Database(msg.bytes);
      self.postMessage({ id: msg.id, ok: true });
      return;
    }
    if (!db) throw new Error("The database isn't loaded yet.");
    const grid = execGrid(db, msg.sql);
    self.postMessage({ id: msg.id, ok: true, grid });
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
