"use client";

/**
 * The NFL warehouse lab. The budget is real: the cluster is off and the
 * spend is zero. A run loads the two CSVs on click and says that the
 * result did not come from Redshift.
 */

import { useState } from "react";
import ChartIt from "@/components/chart-it";
import CodeEditor from "@/components/code-editor";
import {
  CAPSTONE_FACT_CHECK,
  CAPSTONE_FACT_SQL,
  CAPSTONE_LINEAGE,
  CAPSTONE_MODEL_CHART,
  CAPSTONE_MODEL_SCORE,
  REDSHIFT_CHECKS,
  REDSHIFT_DDL,
  REDSHIFT_FILES,
  SPARK_REDUCE_SQL,
  loadWarehouseCsvs,
  redshiftLabStatus,
  sparkLabStatus,
  type RedshiftCheck,
} from "@/lib/redshift-capstone";
import { NFLVERSE_CREDIT } from "@/lib/chart";
import { execGrid } from "@/lib/sql-grade";
import type { Database, QueryExecResult } from "sql.js";

const status = redshiftLabStatus();
const spark = sparkLabStatus();

export default function RedshiftLab() {
  const [db, setDb] = useState<Database | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [check, setCheck] = useState<RedshiftCheck>(REDSHIFT_CHECKS[0]);
  const [sql, setSql] = useState(REDSHIFT_CHECKS[0].sql);
  const [grid, setGrid] = useState<QueryExecResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ran, setRan] = useState<"fact" | "files" | "spark" | null>(null);
  const [sparkLoading, setSparkLoading] = useState(false);
  const [modelChart, setModelChart] = useState<QueryExecResult | null>(null);
  const [modelMae, setModelMae] = useState<string | null>(null);
  const [modelScored, setModelScored] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);

  async function ensureDb(): Promise<Database> {
    if (db) return db;
    setLoading(true);
    setLoadError(null);
    try {
      const [sqlMod, week, games] = await Promise.all([
        import("sql.js"),
        fetch("/data/week_results.csv").then((res) => {
          if (!res.ok) throw new Error("week_results.csv didn't load.");
          return res.text();
        }),
        fetch("/data/games.csv").then((res) => {
          if (!res.ok) throw new Error("games.csv didn't load.");
          return res.text();
        }),
      ]);
      const SQL = await sqlMod.default({ locateFile: () => "/sql-wasm.wasm" });
      const next = new SQL.Database();
      loadWarehouseCsvs(next, { week_results: week, games });
      setDb(next);
      return next;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The files didn't load.";
      setLoadError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  async function runSql(statement: string) {
    setError(null);
    setGrid(null);
    try {
      const database = await ensureDb();
      setGrid(execGrid(database, statement));
    } catch (err) {
      setError(err instanceof Error ? err.message : "That statement didn't run.");
    }
  }

  function run() {
    setRan("files");
    return runSql(sql);
  }

  function runFact() {
    setRan("fact");
    return runSql(CAPSTONE_FACT_CHECK);
  }

  async function runSpark() {
    setRan("spark");
    setError(null);
    setGrid(null);
    setSparkLoading(true);
    setLoadError(null);
    try {
      const [{ default: initSqlJs }, playsMod] = await Promise.all([
        import("sql.js"),
        import("@/lib/plays-dataset"),
      ]);
      const res = await fetch(playsMod.PLAYS_URL);
      if (!res.ok) throw new Error("The play file didn't load.");
      const SQL = await initSqlJs({ locateFile: () => "/sql-wasm.wasm" });
      const database = new SQL.Database();
      playsMod.seedPlays(database, await res.json());
      setGrid(execGrid(database, SPARK_REDUCE_SQL));
      database.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The play file didn't reduce.");
    } finally {
      setSparkLoading(false);
    }
  }

  async function runModel() {
    setModelError(null);
    setModelChart(null);
    setModelMae(null);
    setModelScored(null);
    try {
      const database = await ensureDb();
      const score = execGrid(database, CAPSTONE_MODEL_SCORE);
      const chart = execGrid(database, CAPSTONE_MODEL_CHART);
      const row = score.values[0];
      setModelMae(row ? String(row[0]) : null);
      setModelScored(row ? String(row[1]) : null);
      setModelChart(chart.values.length ? chart : null);
    } catch (err) {
      setModelError(err instanceof Error ? err.message : "The model didn't run.");
    }
  }

  function pick(next: RedshiftCheck) {
    setCheck(next);
    setSql(next.sql);
    setGrid(null);
    setError(null);
  }

  const shown = grid ? grid.values.slice(0, 8) : [];

  function resultTable() {
    if (!grid && !error && !loadError) return null;
    return (
      <>
        {loadError && <p className="mt-2 text-sm text-gold">{loadError}</p>}
        {error && <p className="mt-2 text-sm text-gold">{error}</p>}
        {grid && (
          <div tabIndex={0} className="mt-3 overflow-x-auto rounded-xl border border-panel-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-night/40 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                <tr>
                  {grid.columns.map((column) => (
                    <th key={column} className="px-3 py-2 font-semibold">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((row, i) => (
                  <tr key={i} className="border-t border-panel-border">
                    {row.map((cell, j) => (
                      <td key={j} className="px-3 py-2 text-ink">
                        {cell === null ? "NULL" : String(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {grid.values.length > shown.length && (
              <p className="border-t border-panel-border px-3 py-2 font-mono text-[10px] text-ink-muted">
                Showing {shown.length} of {grid.values.length} rows
              </p>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <section className="mt-10" aria-labelledby="redshift-lab-title">
      <p className="label-broadcast text-gold">the one warehouse</p>
      <h2 id="redshift-lab-title" className="mt-1 font-display text-xl font-bold text-ink">
        Files, COPY, keys, and the bill
      </h2>

      <div className="surface mt-4 rounded-2xl border border-panel-border bg-panel p-5">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">Budget</p>
        <p className="mt-2 font-display text-2xl font-bold text-ink">
          ${status.spentUsd.toFixed(2)}{" "}
          <span className="text-base font-semibold text-ink-soft">of ${status.capUsd} for Redshift</span>
        </p>
        <p className="mt-1 text-sm text-ink-soft">Cluster off. {status.reason}</p>
        <p className="mt-3 font-display text-2xl font-bold text-ink">
          ${spark.spentUsd.toFixed(2)}{" "}
          <span className="text-base font-semibold text-ink-soft">of ${spark.capUsd} for Spark</span>
        </p>
        <p className="mt-1 text-sm text-ink-soft">Spark cluster off. {spark.reason}</p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {REDSHIFT_FILES.map((file) => (
          <a
            key={file.href}
            href={file.href}
            className="surface rounded-2xl border border-panel-border bg-panel p-4 transition-colors hover:border-turf/50"
          >
            <p className="font-mono text-[11px] font-bold text-turf">{file.name}</p>
            <p className="mt-1 text-sm text-ink-soft">{file.grain}</p>
          </a>
        ))}
      </div>

      <pre tabIndex={0} className="mt-4 overflow-x-auto rounded-2xl border border-panel-border bg-night/40 p-4 font-mono text-[12px] leading-relaxed text-ink">
        {REDSHIFT_DDL}
      </pre>
      <p className="mt-2 text-sm text-ink-soft">
        <code className="text-ink">week_results</code> keeps one player&apos;s rows together.{" "}
        <code className="text-ink">games</code> is the small table, so it is copied to every slice. The{" "}
        <code className="text-ink">&lt;bucket&gt;</code> and <code className="text-ink">&lt;role&gt;</code> are not
        created.
      </p>

      <div className="mt-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">Lineage</p>
        <ul className="mt-2 space-y-1">
          {CAPSTONE_LINEAGE.map((edge) => (
            <li key={edge.file} className="font-mono text-[12px] text-ink">
              {edge.file} → {edge.model} → {edge.fact}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink-soft">
          The models live in <code className="text-ink">dbt/nfl_capstone</code> and run on DuckDB, on these files.
          Redshift would be the same models and a different profile. That profile is empty.
        </p>
        <pre tabIndex={0} className="mt-3 overflow-x-auto rounded-2xl border border-panel-border bg-night/40 p-4 font-mono text-[12px] leading-relaxed text-ink">
          {CAPSTONE_FACT_SQL}
        </pre>
        <button type="button" onClick={runFact} disabled={loading || sparkLoading} className="btn-turf mt-3 text-sm disabled:opacity-60">
          {loading ? "Loading the files…" : "Run the fact"}
        </button>
        {ran === "fact" && resultTable()}
      </div>

      <div className="mt-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">The file, not the table</p>
        <p className="mt-2 text-sm text-ink-soft">
          The play-by-play is one row per play. A dashboard that scans it on every open is a batch job. Spark reads
          the file once and keeps one row per passer per week. The cluster is off, so this button does that reduction
          on the file.
        </p>
        <button
          type="button"
          onClick={runSpark}
          disabled={loading || sparkLoading}
          className="btn-turf mt-3 text-sm disabled:opacity-60"
        >
          {sparkLoading ? "Reading the play file…" : "Reduce the play file"}
        </button>
        {ran === "spark" && resultTable()}
      </div>

      <div className="mt-6">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">The guess</p>
        <p className="mt-2 text-sm text-ink-soft">
          Predict a week with the player&apos;s own previous three. The current week stays out of the average. The
          chart is the 2024 roster, week by week: the guess, and what happened.
        </p>
        <button
          type="button"
          onClick={runModel}
          disabled={loading || sparkLoading}
          className="btn-turf mt-3 text-sm disabled:opacity-60"
        >
          {loading ? "Loading the files…" : "Run the model"}
        </button>
        {modelMae && modelScored && (
          <p className="mt-3 text-sm text-ink">
            Off by <span className="font-mono font-bold text-gold">{modelMae}</span> points a week, across{" "}
            {modelScored} player-weeks. That is the whole model.
          </p>
        )}
        {modelChart && (
          <div className="mt-3">
            <ChartIt
              grid={modelChart}
              title="Last three weeks, against what happened"
              subtitle="2024 roster average by week"
              credit={NFLVERSE_CREDIT}
              shareUrl="/projects/nfl-redshift"
              shareText="Last three weeks against what happened, on DataDraft."
            />
          </div>
        )}
        {modelError && <p className="mt-2 text-sm text-gold">{modelError}</p>}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {REDSHIFT_CHECKS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => pick(item)}
            className={`rounded-full border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
              item.id === check.id
                ? "border-turf/60 bg-turf/15 text-turf"
                : "border-panel-border text-ink-soft hover:border-turf/40"
            }`}
          >
            {item.title}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-soft">{check.prompt}</p>
      <p className="mt-1 text-sm text-ink-muted">{check.tip}</p>

      <div className="mt-3">
        <CodeEditor value={sql} onChange={setSql} lang="sql" ariaLabel="Warehouse SQL" rows={6} />
      </div>
      <button type="button" onClick={run} disabled={loading || sparkLoading} className="btn-turf mt-3 text-sm disabled:opacity-60">
        {loading ? "Loading the files…" : "Run on the files"}
      </button>
      <p className="mt-2 text-sm text-ink-soft">
        This result is not from Redshift. The cluster is off, so the statement runs on week_results.csv and games.csv.
      </p>
      {ran === "files" && resultTable()}
    </section>
  );
}
