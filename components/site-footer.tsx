/**
 * The footer, as a map of the site rather than a copyright line.
 *
 * Three columns: what you can do, where the data lives, and what it is
 * built on. Nothing here links to a page that does not exist yet. Privacy
 * and Terms are the beta pages (/privacy, /terms); the fuller drafts in
 * docs/legal/ stay unlinked until they're reviewed.
 */

import Link from "next/link";
import { REPO_URL, SUPPORT_EMAIL, feedbackHref } from "@/lib/site";
import { LIVE_LEAGUES } from "@/lib/sport";

const COLUMNS = [
  {
    title: "Practice",
    links: [
      { href: "/welcome", label: "Start here" },
      { href: "/questions", label: "Questions" },
      { href: "/sql-interview-questions", label: "SQL interview questions" },
      { href: "/pandas-interview-questions", label: "Pandas interview questions" },
      { href: "/excel-interview-questions", label: "Excel interview questions" },
      { href: "/questions/prep", label: "Hiring prep" },
      { href: "/learn", label: "Courses" },
      { href: "/projects", label: "Projects" },
      { href: "/resources", label: "Resources" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/account#locker", label: "Your locker" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "The data",
    links: [
      { href: "/data", label: "Where it comes from" },
      { href: "/field", label: "Practice Field (free SQL)" },
      { href: "/excel", label: "Spreadsheet (free Excel)" },
      { href: "/questions/duel", label: "Stat Duel" },
      { href: "/draft", label: "Draft Room" },
      { href: "/learn/rapid", label: "Rapid Fire" },
    ],
  },
  {
    title: "Built on",
    links: [
      {
        href: "https://github.com/nflverse/nflverse-data",
        label: "nflverse-data (CC BY 4.0)",
        external: true,
      },
      {
        href: REPO_URL,
        label: "Source on GitHub",
        external: true,
      },
    ],
  },
];

// Football-only destinations, hidden on the baseball and basketball sites.
const NFL_ONLY = new Set(["/field", "/draft"]);

export default function SiteFooter() {
  return (
    <footer className="border-t border-panel-border bg-night/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="font-display text-lg font-bold text-ink">
              Data<span className="text-turf">Draft</span>
            </p>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-soft">
              LeetCode for sports data. SQL, Python, R and Excel on real{" "}
              {LIVE_LEAGUES} seasons — a new question every day, courses that run
              your code, projects worth your name.
            </p>
            <p className="mt-4 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
              Sports as the lens · you don&apos;t have to watch the games
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">
                {col.title}
              </p>
              <ul className="mt-2 space-y-0.5">
                {col.links.map((l) =>
                  "external" in l && l.external ? (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block py-1 text-sm text-ink-soft transition-colors hover:text-turf"
                      >
                        {l.label} ↗
                      </a>
                    </li>
                  ) : (
                    <li key={l.href} data-nfl-only={NFL_ONLY.has(l.href) || undefined}>
                      <Link
                        href={l.href}
                        className="inline-block py-1 text-sm text-ink-soft transition-colors hover:text-turf"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-panel-border pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-ink-muted">
            © {new Date().getFullYear()} DataDraft · free beta ·{" "}
            <a href={feedbackHref()} className="underline hover:text-turf">
              Feedback &amp; support: {SUPPORT_EMAIL}
            </a> ·{" "}
            <Link href="/privacy" className="underline hover:text-turf">
              Privacy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="underline hover:text-turf">
              Terms
            </Link>
          </p>
          <p className="font-mono text-[11px] text-ink-muted">
            Real NFL data from nflverse. No logos, no likenesses, no invented
            stats.
          </p>
        </div>
      </div>
    </footer>
  );
}
