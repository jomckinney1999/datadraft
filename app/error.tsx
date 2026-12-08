"use client";

/**
 * When a page throws, this is what's left on screen instead of Next's bare
 * "Application error". It keeps the nav, says plainly that the problem is
 * ours, offers a retry (which re-renders the segment), and three ways back.
 * The error goes to the console and to the Vercel logs (lib/report-error.ts); the digest
 * Next attaches to a server error is shown, so a report can quote it.
 */

import { useEffect } from "react";
import Link from "next/link";
import AppNav from "@/components/app-nav";
import Coach from "@/components/coach";
import FeedbackLink from "@/components/feedback-link";
import { reportError } from "@/lib/report-error";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[route]", error);
    reportError({ kind: "route", message: error.message || "Page error", stack: error.stack, digest: error.digest });
  }, [error]);

  return (
    <>
      <AppNav />
      <main className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
        <Coach mood="facepalm" size={120} />
        <p className="label-broadcast mt-4 text-gold">timeout on the field</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">Something broke on our side.</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
          Not you, us. Your progress is saved in this browser, so nothing&apos;s lost. Run the play again, or pick it up
          somewhere else.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={reset} className="press btn-turf">
            Try again
          </button>
          <Link href="/questions" className="press btn-gold">
            Today&apos;s question
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-panel-border px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-ink-soft hover:border-turf/40"
          >
            Home
          </Link>
        </div>
        <p className="mt-6 text-sm text-ink-soft">
          Keeps happening?{" "}
          <FeedbackLink errorRef={error.digest} label="Tell us what you were doing" className="text-turf underline" />
          .
        </p>
        {error.digest && <p className="mt-2 font-mono text-[10px] text-ink-muted">Ref {error.digest}</p>}
      </main>
    </>
  );
}
