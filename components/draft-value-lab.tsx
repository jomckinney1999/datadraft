"use client";

/**
 * The graded half of ADP vs Outcome. The board stays on disk until you ask
 * for it: sql.js plus public/draft/2024.json, then the same grid check the
 * question bank uses.
 */

import { useState } from "react";
import Link from "next/link";
import CodeEditor from "@/components/code-editor";
import ChartIt from "@/components/chart-it";
import { DRAFT_VALUE, DRAFT_VALUE_SEASON } from "@/lib/draft-value";
import { execGrid, resultsMatch } from "@/lib/sql-grade";
import type { Database, QueryExecResult } from "sql.js";

const STORE = "sqlsports.draftvalue.v1";

function readSolved(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE) ?? "null") as { solved?: unknown } | null;
    return Array.isArray(parsed?.solved) ? parsed.solved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function writeSolved(solved: string[]) {
  try {
    localStorage.setItem(STORE, JSON.stringify({ solved }));
  } catch {
    // Storage off: this visit still grades.
  }
}

export default function DraftValueLab() {
  const [db, setDb] = useState<Database | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [sql, setSql] = useState(DRAFT_VALUE[0].starter);
  const [solved, setSolved] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [grid, setGrid] = useState<QueryExecResult | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [passed, setPassed] = useState(false);

  const question = DRAFT_VALUE[index];

  async function loadBoard() {
    setLoading(true);
    setLoadError(null);
    try {
      const [sqlMod, scout, res] = await Promise.all([
        import("sql.js"),
        import("@/lib/draft-scout"),
        fetch(`/draft/${DRAFT_VALUE_SEASON}.json`),
      ]);
      if (!res.ok) throw new Error(`The ${DRAFT_VALUE_SEASON} board didn't load (${res.status}).`);
      const data = await res.json();
      const SQL = await sqlMod.default({ locateFile: () => "/sql-wasm.wasm" });
      const next = new SQL.Database();
      scout.seedScouting(next, data);
      scout.addResults(next, data);
      const done = readSolved();
      const open = DRAFT_VALUE.findIndex((q) => !done.includes(q.id));
      const at = open === -1 ? 0 : open;
      setSolved(done);
      setIndex(at);
      setSql(DRAFT_VALUE[at].starter);
      setDb(next);
      setReady(true);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "The board didn't load.");
    } finally {
      setLoading(false);
    }
  }

  function openQuestion(at: number) {
    setIndex(at);
    setSql(DRAFT_VALUE[at].starter);
    setGrid(null);
    setNote(null);
    setPassed(false);
  }

  function grade(kind: "run" | "submit") {
    if (!db) return;
    setNote(null);
    setPassed(false);
    let learner: QueryExecResult;
    try {
      learner = execGrid(db, sql);
    } catch (err) {
      setGrid(null);
      setNote(err instanceof Error ? err.message : "That query didn't run.");
      return;
    }
    setGrid(learner);
    if (kind === "run") return;
    const key = execGrid(db, question.expected);
    if (resultsMatch(learner, key, true)) {
      const nextSolved = solved.includes(question.id) ? solved : [...solved, question.id];
      setSolved(nextSolved);
      writeSolved(nextSolved);
      setPassed(true);
      setNote("That's the one.");
      return;
    }
    const cols = learner.columns.length ? learner.columns.join(", ") : "no columns";
    const rows = learner.values.length;
    const answerRows = key.values.length;
    const rowWord = (n: number) => (n === 1 ? "row" : "rows");
    setNote(`Not yet. Yours has ${rows} ${rowWord(rows)} (${cols}). The answer has ${answerRows} ${rowWord(answerRows)} (${key.columns.join(", ")}).`);
  }

  if (!db) {
    return (
      <section className="surface mt-8 border border-panel-border bg-panel p-5">
        <p className="label-broadcast text-gold">graded on this page</p>
        <h2 className="mt-1 font-display text-xl font-bold text-ink">The 2024 board</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Three queries. Each one is graded on the rows it returns, the same way a question is. The file is the
          Draft Room&apos;s {DRAFT_VALUE_SEASON} board, about 450 KB, and it loads when you ask.
        </p>
        <button type="button" className="press btn-turf mt-4" onClick={loadBoard} disabled={loading}>
          {loading ? "Loading the board…" : `Load the ${DRAFT_VALUE_SEASON} board`}
        </button>
        {loadError && <p className="mt-3 text-sm text-gold">{loadError}</p>}
      </section>
    );
  }

  const finished = DRAFT_VALUE.every((q) => solved.includes(q.id));

  return (
    <section className="surface mt-8 border border-panel-border bg-panel p-5">
      <p className="label-broadcast text-gold">
        {question.title} · {index + 1} of {DRAFT_VALUE.length}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {DRAFT_VALUE.map((q, i) => (
          <button
            key={q.id}
            type="button"
            aria-pressed={i === index}
            onClick={() => openQuestion(i)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider ${
              i === index ? "border-turf bg-turf/15 text-turf" : "border-panel-border text-ink-muted"
            }`}
          >
            {solved.includes(q.id) ? "Done · " : ""}
            {q.title}
          </button>
        ))}
      </div>
      <h2 className="mt-4 font-display text-xl font-bold text-ink">{question.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{question.prompt}</p>
      <p className="mt-2 text-sm text-ink">{question.returns}</p>
      <p className="mt-2 text-xs leading-relaxed text-ink-muted">
        Tables: players (player, position, adp) and results (player_id, week, fantasy_pts). One statement.
      </p>
      <div
        className="mt-4"
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            grade("submit");
          }
        }}
      >
        <CodeEditor value={sql} onChange={setSql} lang="sql" ariaLabel={`${question.title} SQL`} rows={10} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="press btn-turf" onClick={() => grade("submit")}>
          Submit
        </button>
        <button type="button" className="press rounded-xl border border-panel-border px-4 py-2 text-sm text-ink" onClick={() => grade("run")}>
          Run
        </button>
        <span className="text-xs text-ink-muted">Hint: {question.hint}</span>
      </div>
      {note && <p className="mt-3 text-sm text-ink">{note}</p>}
      {grid && grid.columns.length > 0 && (
        <div tabIndex={0} className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {grid.columns.map((col) => (
                  <th key={col} className="border-b border-panel-border px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.values.slice(0, 8).map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className="border-b border-panel-border/60 px-2 py-1 text-ink">
                      {cell === null ? "null" : String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3">
            <ChartIt
              key={`${question.id}-${grid.values.length}`}
              grid={{
                columns: grid.columns,
                values: grid.values.map((row) =>
                  row.map((cell) => {
                    if (typeof cell === "number" || cell === null || cell instanceof Uint8Array) return cell;
                    if (typeof cell === "string" && /^-?\d+(\.\d+)?$/.test(cell)) return Number(cell);
                    return String(cell);
                  }),
                ),
              }}
              title={question.title}
              subtitle={`${DRAFT_VALUE_SEASON} draft board`}
              credit="Data: nflverse-data and Sleeper ADP · CC BY 4.0"
              shareUrl="/projects/adp-vs-outcome"
              shareText={`${question.title} on the ${DRAFT_VALUE_SEASON} draft board`}
            />
          </div>
        </div>
      )}
      {passed && index < DRAFT_VALUE.length - 1 && (
        <button type="button" className="press btn-gold mt-4" onClick={() => openQuestion(index + 1)}>
          Next question
        </button>
      )}
      {finished && (
        <p className="mt-4 text-sm text-ink-soft">
          Three for three. Put it next to{" "}
          <Link href="/projects/my-league-scorecard" className="text-ink underline underline-offset-2">
            your league scorecard
          </Link>
          .
        </p>
      )}
      {ready && !finished && solved.length > 0 && (
        <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-ink-muted">
          {solved.length}/{DRAFT_VALUE.length} graded
        </p>
      )}
    </section>
  );
}
