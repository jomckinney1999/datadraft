/**
 * The shape of a daily game page while its server render is on the way:
 * the header lines, the round dots and two cards, shimmering. Used by the
 * `loading.tsx` of the pages that render per request (the Stat Duel, Roll
 * Call), so a tap shows the page's frame at once instead of nothing. It
 * keeps the nav, because the page it stands in for has one.
 */

import AppNav from "@/components/app-nav";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-xl ${className}`} />;
}

export default function GamePageSkeleton({ label, cards = 2 }: { label: string; cards?: 2 | 6 }) {
  return (
    <>
      <AppNav back="/questions" backLabel="all questions" />
      <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-24 pt-8 sm:px-6" aria-busy="true">
        <p className="sr-only" role="status">
          Loading {label}…
        </p>
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center" aria-hidden>
          <SkeletonBlock className="h-3 w-40" />
          <SkeletonBlock className="mt-4 h-9 w-64 max-w-full" />
          <SkeletonBlock className="mt-4 h-3 w-80 max-w-full" />
          <SkeletonBlock className="mt-2 h-3 w-72 max-w-full" />
          <div className="mt-7 flex gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <SkeletonBlock key={i} className="h-3 w-9 rounded-full" />
            ))}
          </div>
          <SkeletonBlock className="mt-7 h-6 w-3/4" />
          <div className={`mt-6 grid w-full gap-4 ${cards === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>
            {Array.from({ length: cards }, (_, i) => (
              <div key={i} className="skeleton flex flex-col items-center rounded-2xl px-3 py-6">
                <span className="skeleton-dot h-16 w-16 rounded-full" />
                <span className="skeleton-dot mt-4 h-4 w-24 rounded-md" />
                <span className="skeleton-dot mt-2 h-3 w-16 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
