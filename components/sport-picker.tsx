"use client";

/**
 * Step 1: choose your sport (2026-12-05). Football, baseball or basketball,
 * remembered per browser (lib/sport.ts, `sqlsports.sport.v1`).
 *
 * Which tile looks chosen is CSS on html[data-sport] (globals.css,
 * `.sport-tile`), which an inline script in app/layout.tsx sets before first
 * paint. So the server's HTML is right for a returning fan, with nothing to
 * swap after hydration. Before anyone chooses, football shows as chosen,
 * because football is what everything shows until they do.
 *
 * Pages that show different content per sport render each version and wrap
 * it in `data-sport-only`, so the swap is CSS too (see SportOnly below).
 */

import { useEffect, useState, type ReactNode } from "react";
import { Football } from "@/components/art-kit";
import { Baseball, Basketball } from "@/components/ball-props";
import { SPORTS, readSport, saveSport, type Sport } from "@/lib/sport";

function SportIcon({ sport }: { sport: Sport }) {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9 shrink-0" aria-hidden>
      {sport === "nfl" && <Football x={20} y={20} rx={15} />}
      {sport === "mlb" && <Baseball x={20} y={20} r={14} />}
      {sport === "nba" && <Basketball x={20} y={20} r={15} />}
    </svg>
  );
}

export default function SportPicker({
  month,
  label = "Step 1 · Pick your sport",
  allowAll = false,
  value,
  onChange,
  compact = false,
}: {
  /** This month (1–12) in league time, from the server, for "In season". */
  month: number;
  label?: string;
  /** Add an "All sports" choice, for a list filter. It isn't remembered. */
  allowAll?: boolean;
  /** Controlled value for a filter that can also be "all". */
  value?: Sport | "all";
  onChange?: (s: Sport | "all") => void;
  compact?: boolean;
}) {
  const [chosen, setChosen] = useState<Sport>("nfl");
  useEffect(() => {
    setChosen(readSport() ?? "nfl");
    const on = (e: Event) => setChosen((e as CustomEvent<Sport>).detail);
    window.addEventListener("datadraft:sport", on);
    return () => window.removeEventListener("datadraft:sport", on);
  }, []);
  const current = value ?? chosen;

  return (
    <div className={compact ? "" : "mx-auto max-w-2xl"}>
      {label && (
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink-muted">{label}</p>
      )}
      <div role="group" aria-label="Sport" className={`mt-2 grid gap-2 ${allowAll ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
        {allowAll && (
          <button
            type="button"
            aria-pressed={current === "all"}
            onClick={() => onChange?.("all")}
            data-all-selected={current === "all" || undefined}
            className="sport-tile sport-tile-all flex items-center justify-center rounded-2xl border-2 px-3 py-2 font-display text-sm font-bold"
          >
            All sports
          </button>
        )}
        {SPORTS.map((s) => {
          const inSeason = s.months.includes(month);
          return (
            <button
              key={s.id}
              type="button"
              data-sport={s.id}
              data-filter-off={allowAll && current === "all" ? true : undefined}
              aria-pressed={current === s.id}
              onClick={() => {
                saveSport(s.id);
                setChosen(s.id);
                onChange?.(s.id);
              }}
              title={`${s.league} · ${s.season}`}
              // On a phone three tiles share 360px, so the icon sits over
              // the name; from sm up they sit side by side.
              className={`sport-tile flex flex-col items-center gap-1 rounded-2xl border-2 text-center sm:flex-row sm:gap-2 sm:text-left ${compact ? "px-2 py-2" : "px-2 py-2.5 sm:px-4 sm:py-3"}`}
            >
              <SportIcon sport={s.id} />
              <span className="min-w-0">
                <span className="block font-display text-[14px] font-bold leading-tight text-ink sm:text-base">{s.label}</span>
                <span className={`block whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-wider ${inSeason ? "text-turf" : "text-ink-muted"}`}>
                  {inSeason ? "In season" : s.league}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Content for one sport. Every sport's version is in the HTML; CSS on
 * html[data-sport] shows one (`display: contents`, so the wrapper adds no box
 * and a flex row lays out as if it weren't there). Football shows when
 * nothing has been chosen.
 */
export function SportOnly({ sport, children }: { sport: Sport; children: ReactNode }) {
  return <div data-sport-only={sport}>{children}</div>;
}
