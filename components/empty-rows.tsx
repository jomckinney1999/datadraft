import { emptyResultHints } from "@/lib/query-doctor";
import { Code } from "./query-doctor-panel";

/**
 * What a query that ran but matched nothing shows, in place of an empty
 * table (2026-12-07). Without it, Run looked like it had done nothing.
 * With the query, it adds what the text itself gives away (LIKE with no %,
 * = NULL), the same lines Query Doctor would lead with.
 */
export default function EmptyRows({ sql, compact = false }: { sql?: string; compact?: boolean }) {
  const hints = sql ? emptyResultHints(sql) : [];
  return (
    <div role="status" className={`text-left font-sans ${compact ? "px-3 py-2" : "px-4 py-3"}`}>
      <p className="text-[13px] font-semibold text-ink">No rows came back.</p>
      <p className="mt-0.5 text-[12px] leading-relaxed text-ink-muted">
        The query ran, but nothing matched. Usually a WHERE that can&apos;t be true, or a join on values that never meet.
      </p>
      {hints.map((h) => (
        <p key={h.kind} className="mt-2 text-[12px] leading-relaxed text-gold">
          <Code text={h.title} className="font-semibold" /> <Code text={h.detail} className="text-ink-muted" />
        </p>
      ))}
    </div>
  );
}
