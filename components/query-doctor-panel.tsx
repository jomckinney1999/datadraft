"use client";

/**
 * Query Doctor's verdict on a wrong or broken query: up to three findings,
 * each a one-line diagnosis and what to change. The diagnosis is local and
 * instant (lib/query-doctor.ts). "Ask Coach" sends the findings — never the
 * answer key — to /api/coach for a conversational version, and says plainly
 * when the coach isn't switched on rather than failing quietly.
 */

import { useEffect, useState } from "react";
import PassTag from "@/components/pass-tag";
import PassOffer from "@/components/pass-offer";
import type { Finding } from "@/lib/query-doctor";
import { usePass } from "@/lib/use-pass";
import { spendDoctor } from "@/lib/pass-meter";
import { leagueDay } from "@/lib/league-day";
import { attemptTally, loadAttempts, type AttemptKind } from "@/lib/attempt-log";

export default function QueryDoctorPanel({
  findings,
  sql,
  prompt,
  returns,
  questionId,
  tables,
}: {
  findings: Finding[];
  sql: string;
  prompt: string;
  returns: string;
  /** When set, Ask Coach hears how many graded tries this question already took. */
  questionId?: string;
  /** The question's tables and columns, so Coach names only things that exist. */
  tables?: { table: string; columns: string[] }[];
}) {
  const [coach, setCoach] = useState<{ state: "idle" | "loading" | "done" | "off" | "limited" | "offer"; text?: string }>({ state: "idle" });

  // Without the Season Pass (once the paywall is on): one diagnosis a day,
  // and Ask Coach is a Pass feature. Always allowed while the paywall is off.
  const pass = usePass();
  const signature = [sql, ...findings.map((f) => f.title)].join(" | ");
  const [allowed, setAllowed] = useState<boolean | null>(pass === true ? true : null);
  useEffect(() => {
    if (pass === null || !findings.length) return;
    setAllowed(pass ? true : spendDoctor(leagueDay(), signature));
  }, [pass, signature, findings.length]);

  if (!findings.length || allowed === null) return null;

  if (!allowed) {
    return (
      <div className="mt-3 rounded-xl border border-ice/40 bg-night/40 p-3.5">
        <p className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-ice">
          <span aria-hidden>🩺</span> Query Doctor
        </p>
        <PassOffer moment="doctor" className="mt-2" />
      </div>
    );
  }

  async function ask() {
    setCoach({ state: "loading" });
    try {
      const rows = questionId ? loadAttempts()[questionId] ?? [] : [];
      const last = rows[rows.length - 1];
      const tally = attemptTally(rows);
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "diagnose",
          exerciseType: "sql",
          prompt: `${prompt}\nReturn: ${returns}`,
          learnerAnswer: sql,
          schema: tables?.map((t) => `${t.table}(${t.columns.join(", ")})`).join("\n"),
          findings: findings.map((f) => `${f.title} ${f.detail}`).join("\n"),
          attempts: last
            ? { tries: tally.tries, lastKind: last.kind satisfies AttemptKind, hints: last.hints }
            : undefined,
        }),
      });
      const body = (await res.json()) as { text?: string; scope?: string };
      if (res.status === 429) setCoach({ state: "limited", text: body.scope === "day" ? "day" : "hour" });
      else setCoach(res.ok && body.text ? { state: "done", text: body.text } : { state: "off" });
    } catch {
      setCoach({ state: "off" });
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-ice/40 bg-night/40 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-ice">
          <span aria-hidden>🩺</span> Query Doctor
        </p>
        <PassTag />
      </div>
      <ul className="mt-2 space-y-2">
        {findings.map((f, i) => (
          <li key={i} className="text-sm leading-relaxed">
            <Code text={f.title} className="font-semibold text-ink" />{" "}
            <Code text={f.detail} className="text-ink-soft" />
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-panel-border/70 pt-2.5">
        {coach.state === "idle" && (
          <button
            type="button"
            onClick={pass === false ? () => setCoach({ state: "offer" }) : ask}
            className="font-mono text-[11px] font-bold uppercase tracking-wider text-gold hover:underline"
          >
            Still stuck? Ask Coach →
          </button>
        )}
        {coach.state === "offer" && <PassOffer moment="coach" />}
        {coach.state === "loading" && <p className="font-mono text-[11px] text-ink-muted">Coach is reading your query…</p>}
        {coach.state === "done" && (
          <div>
            <p className="text-sm leading-relaxed text-ink">{coach.text}</p>
            <p className="mt-1.5 font-mono text-[10px] text-ink-muted">AI-written, so it can be wrong. <a href="/privacy#coach" className="underline">What&apos;s sent</a></p>
          </div>
        )}
        {coach.state === "limited" && (
          <p className="text-xs text-ink-muted">
            {coach.text === "day"
              ? "That's today's Coach questions. The notes above still hold — they come back tomorrow."
              : "You've asked Coach a lot this hour. The notes above still hold — try again in a bit."}
          </p>
        )}
        {coach.state === "off" && (
          <p className="text-xs text-ink-muted">
            Coach isn&apos;t switched on yet. The notes above are the whole diagnosis — and they never give the answer away.
          </p>
        )}
      </div>
    </div>
  );
}

/** Render `backticked` names as inline code. */
export function Code({ text, className }: { text: string; className: string }) {
  const parts = text.split("`");
  return (
    <span className={className}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <code key={i} className="rounded bg-panel px-1 py-px font-mono text-[12px] text-ice">
            {p}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}
