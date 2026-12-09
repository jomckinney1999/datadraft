import type { QueryExecResult } from "sql.js";
import EmptyRows from "./empty-rows";

/**
 * A learner's SQL result, the same everywhere they run a query: questions,
 * the home page's panel, mock and Analyst screens, cases and the Data
 * Challenge. Six copies of this table had drifted (NULL muted in one and not
 * the next, headers in capitals in some), and every one keyed its headers by
 * column name, so a self-join returning two `player` columns gave React two
 * children with the same key.
 *
 * No rows shows EmptyRows, which says what the query's text gives away.
 */
export default function ResultGrid({
  res,
  sql,
  maxHeight = "max-h-56",
  className = "",
  bare = false,
}: {
  res: QueryExecResult;
  /** The query that ran, so an empty result can say why it might be empty. */
  sql?: string;
  /** A Tailwind max-height class; the grid scrolls inside it. */
  maxHeight?: string;
  /** Spacing from the caller, e.g. "mt-3". */
  className?: string;
  /** No frame, for a grid already inside a bordered panel. */
  bare?: boolean;
}) {
  if (!res.values.length) {
    return (
      <div className={`${bare ? "" : "rounded-lg border border-dashed border-panel-border"} ${className}`}>
        <EmptyRows sql={sql} compact />
      </div>
    );
  }
  return (
    <div tabIndex={0}
      className={`${maxHeight} overflow-auto ${bare ? "" : "rounded-lg border border-panel-border"} ${className}`}
    >
      <table className="w-full text-left font-mono text-[11px]">
        <thead className="sticky top-0 bg-panel">
          <tr className="border-b border-panel-border text-ink-muted">
            {res.columns.map((c, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-1.5 font-semibold uppercase tracking-wider">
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
                  {cell === null ? <span className="text-ink-muted">NULL</span> : String(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
