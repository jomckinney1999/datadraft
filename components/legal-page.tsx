/**
 * The frame for /privacy and /terms: the in-app nav, one readable column,
 * the date it was last changed, and a contents list so a section can be
 * linked (the Coach label links to /privacy#coach).
 *
 * The words live in the two pages. Every sentence there is a claim about
 * what the site does, so a change to what we collect, who we send it to or
 * what's free changes the page in the same commit (see CLAUDE.md, "Legal").
 */

import type { ReactNode } from "react";
import AppNav from "@/components/app-nav";
import SiteFooter from "@/components/site-footer";

export type LegalSection = { id: string; title: string; body: ReactNode };

export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <>
      <AppNav />
      <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="label-broadcast text-ice">free beta</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 font-mono text-[11px] text-ink-muted">Last updated {updated}</p>
        <div className="legal-prose mt-6 space-y-4 text-sm leading-relaxed text-ink-soft sm:text-base">{intro}</div>

        <nav aria-label="On this page" className="mt-8 rounded-xl border border-panel-border bg-panel p-4">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink-muted">On this page</p>
          <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-ink-soft underline-offset-2 hover:text-turf hover:underline">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="mt-10 scroll-mt-20">
            <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
              {i + 1}. {s.title}
            </h2>
            <div className="legal-prose mt-3 space-y-3 text-sm leading-relaxed text-ink-soft sm:text-base">{s.body}</div>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
