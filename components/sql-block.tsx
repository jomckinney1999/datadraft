/**
 * A read-only, syntax-coloured SQL block for pages that show code rather
 * than run it (the pattern guides). Server-rendered from the same tokenizer
 * the editor uses (lib/highlight.ts), so a keyword is the same colour here
 * as when you type it.
 */

import { tokenize, TOKEN_CLASS, type HighlightLang } from "@/lib/highlight";

export default function SqlBlock({
  sql,
  lang = "sql",
  className = "",
}: {
  sql: string;
  /** The pandas guide shows Python through the same block. */
  lang?: HighlightLang;
  className?: string;
}) {
  return (
    <pre
      // A long line scrolls sideways on a phone, so a keyboard has to be able to scroll it too.
      tabIndex={0}
      role="region"
      aria-label={`${{ sql: "SQL", python: "Python", r: "R", excel: "Excel formula" }[lang]} code`}
      className={`overflow-x-auto rounded-xl border border-panel-border bg-night/60 px-4 py-3 font-mono text-[12.5px] leading-relaxed text-ink ${className}`}
    >
      <code>
        {tokenize(sql, lang).map((t, i) =>
          t.kind === "plain" ? (
            t.text
          ) : (
            <span key={i} className={TOKEN_CLASS[t.kind]}>
              {t.text}
            </span>
          ),
        )}
      </code>
    </pre>
  );
}
