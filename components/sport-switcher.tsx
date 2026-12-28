"use client";

/**
 * Three sites in one (2026-12-05, the owner's ask: "choose your sport … and
 * then the site only caters to that sport for you").
 *
 * - `SportSwitcher` sits beside the wordmark in both headers, so every page
 *   says which sport's site you're on ("Baseball ▾") and one tap changes it.
 *   Its face is rendered for all three sports and CSS on html[data-sport]
 *   shows the chosen one (`data-sport-only`), so it's right on first paint.
 * - `SportGate` is the first-visit "Choose your sport" screen on the
 *   product's front doors (the dashboard, the bank, courses, projects). It's
 *   in the HTML and CSS shows it only when the inline script in
 *   app/layout.tsx ran (`data-sport-ready`) and found no choice, so there's
 *   no flash for a returning fan and no screen at all without JavaScript
 *   (whose buttons couldn't work). Shared question and challenge links never
 *   get it: a friend's link opens on the question.
 *
 * What changes with the choice is everything sport-specific: the daily
 * question, the bank, faces, and the nav, whose football-only games and
 * builds (`nflOnly` in lib/nav.ts) step aside on the baseball and basketball
 * sites rather than sit there as football in a baseball fan's menu.
 *
 * Sports that aren't open yet (LIVE_SPORTS in lib/sport.ts) are listed greyed
 * out with "Coming soon". With only one open there's nothing to choose, so
 * the first-visit screen isn't rendered at all.
 */

import { useEffect, useRef, useState } from "react";
import SportIcon from "@/components/sport-icon";
import { CALL } from "@/components/sport-picker";
import { LockPane, SoonTag } from "@/components/coming-soon";
import { MANY_SPORTS, SPORTS, isSportLive, readSport, saveSport, type Sport } from "@/lib/sport";
import { playSfx } from "@/lib/sfx";

function choose(s: Sport) {
  if (readSport() !== s) playSfx(CALL[s].sfx);
  saveSport(s);
}

export function SportSwitcher({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Switch sport"
        title="Switch sport"
        className="sport-switch flex h-8 items-center gap-1.5 rounded-full border px-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors"
      >
        {SPORTS.map((s) => (
          <span key={s.id} data-sport-only={s.id}>
            <SportIcon sport={s.id} className="h-5 w-5" />
            <span className="sport-switch-label">{s.label}</span>
          </span>
        ))}
        <svg aria-hidden viewBox="0 0 12 12" className={`h-2.5 w-2.5 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="surface absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border border-panel-border bg-panel p-2">
          <p className="px-2 pb-1.5 pt-1 font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">
            Your sport
          </p>
          <ul className="space-y-1">
            {SPORTS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  data-sport={s.id}
                  disabled={!isSportLive(s.id)}
                  data-locked={isSportLive(s.id) ? undefined : true}
                  aria-label={isSportLive(s.id) ? undefined : `${s.label}, coming soon`}
                  onClick={() => {
                    choose(s.id);
                    setOpen(false);
                  }}
                  className="sport-tile relative flex w-full items-center gap-2.5 rounded-xl border-2 px-2.5 py-2 text-left"
                >
                  <SportIcon sport={s.id} className="h-7 w-7" />
                  <span className="min-w-0">
                    <span className="block font-display text-sm font-bold text-ink">{s.label}</span>
                    {isSportLive(s.id) ? (
                      <span className="block font-mono text-[9px] uppercase tracking-wider text-ink-muted">
                        {s.league} · {s.season}
                      </span>
                    ) : (
                      <SoonTag />
                    )}
                  </span>
                  {!isSportLive(s.id) && <LockPane />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function SportGate() {
  if (!MANY_SPORTS) return null;
  return (
    <div className="sport-gate" role="dialog" aria-modal="true" aria-labelledby="sport-gate-title">
      <div className="sport-gate-card surface w-full max-w-2xl rounded-3xl border border-panel-border bg-panel p-6 text-center sm:p-8">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-gold">Step 1</p>
        <h2 id="sport-gate-title" className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
          Choose your sport
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
          Your daily question, the question bank and the players you&apos;ll see all follow it. Switch any time from
          the top bar.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {SPORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={!isSportLive(s.id)}
              data-locked={isSportLive(s.id) ? undefined : true}
              aria-label={isSportLive(s.id) ? undefined : `${s.label}, coming soon`}
              onClick={() => choose(s.id)}
              className="sport-gate-pick group relative flex flex-row items-center gap-3 rounded-2xl border-2 border-panel-border bg-night/40 p-4 text-left transition-colors hover:border-gold sm:flex-col sm:text-center"
            >
              <SportIcon sport={s.id} className="h-12 w-12 transition-transform group-hover:-translate-y-0.5 sm:h-16 sm:w-16" />
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold text-ink">{s.label}</span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">{s.league}</span>
                {isSportLive(s.id) ? (
                  <span className="mt-1 block text-xs leading-snug text-ink-muted">{s.blurb}</span>
                ) : (
                  <SoonTag />
                )}
              </span>
              {!isSportLive(s.id) && <LockPane />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
