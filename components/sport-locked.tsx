import Link from "next/link";
import type { ReactNode } from "react";
import AppNav from "@/components/app-nav";
import { LockPane, SoonTag } from "@/components/coming-soon";
import SportIcon from "@/components/sport-icon";
import { sportInfo, type Sport } from "@/lib/sport";

/**
 * What a direct link to a locked sport's page opens on (2026-12-24): an old
 * baseball question link, a shared basketball duel. The page's own drawing,
 * greyed out under "Coming soon", and two ways on. A real page rather than a
 * 404 or a redirect, because the thing exists; it just isn't open yet. It
 * never carries the question's text, tables or key.
 */
export default function SportLocked({ sport, what, art }: { sport: Sport; what: string; art: ReactNode }) {
  const { label, league } = sportInfo(sport);
  return (
    <>
      <AppNav back="/questions" backLabel="all questions" />
      <main className="mx-auto min-h-screen w-full max-w-2xl px-4 pb-24 pt-8 sm:px-6">
        <div className="surface overflow-hidden rounded-3xl border border-panel-border bg-panel">
          <div className="relative flex h-60 items-center justify-center overflow-hidden border-b border-panel-border sm:h-72">
            <div aria-hidden data-deco className="lock-dim absolute inset-0">
              {art}
            </div>
            <LockPane />
            <SoonTag size="lg" />
          </div>
          <div className="p-6 text-center sm:p-8">
            <p className="flex items-center justify-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink-muted">
              <SportIcon sport={sport} className="h-5 w-5" />
              {league}
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">{label} is coming soon</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
              {what} opens when {label.toLowerCase()} does. Football is open now, with a new question every day.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/questions/of-the-day/nfl"
                className="press btn-turf"
              >
                Solve today&apos;s question
              </Link>
              <Link
                href="/questions"
                className="rounded-xl border border-panel-border px-5 py-3 font-mono text-[12px] font-bold uppercase tracking-wider text-ink-soft transition-colors hover:border-turf/50 hover:text-ink"
              >
                All questions
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
