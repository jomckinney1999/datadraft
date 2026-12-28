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
 *
 * A sport that isn't open yet (LIVE_SPORTS in lib/sport.ts) keeps its tile,
 * greyed out under a "Coming soon" sticker, and the tile can't be pressed.
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import SportIcon from "@/components/sport-icon";
import { LockPane, SoonTag } from "@/components/coming-soon";
import { MANY_SPORTS, SPORTS, isSportLive, readSport, saveSport, type Sport } from "@/lib/sport";
import { playSfx } from "@/lib/sfx";

/** What the switch shouts, and the sound it makes. */
export const CALL: Record<Sport, { word: string; sfx: "whoosh" | "clack" | "thump" }> = {
  nfl: { word: "Kickoff!", sfx: "whoosh" },
  mlb: { word: "Play ball!", sfx: "clack" },
  nba: { word: "Tip-off!", sfx: "thump" },
};

/**
 * The switch's moment (2026-12-05): the new sport's ball leaps out of its
 * tile (a spiral, a spin or a bounce), sparks and a ring go off, and a
 * sticker calls it. Remounted by key on every switch so it always replays.
 * Everything is CSS (`.sport-fx-*` in globals.css), kept inside the tile's
 * width so a phone never scrolls sideways; under reduced motion only the
 * sticker shows, and it just fades.
 */
function SportFx({ sport }: { sport: Sport }) {
  return (
    <span aria-hidden className="sport-fx" data-fx-sport={sport}>
      <span className="sport-fx-ring" />
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className="sport-fx-spark" style={{ "--a": `${i * 45 + 22}deg`, "--i": i } as CSSProperties} />
      ))}
      <span className="sport-fx-ball">
        <SportIcon sport={sport} />
      </span>
      <span className="sport-fx-call">{CALL[sport].word}</span>
    </span>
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
  // With one sport open, "All sports" is that sport: no such tile, and the
  // open one reads as chosen.
  const showAll = allowAll && MANY_SPORTS;
  const current = (value === "all" && !showAll ? undefined : value) ?? chosen;
  // The last switch, for its moment; n remounts it so a quick second switch replays.
  const [fx, setFx] = useState<{ sport: Sport; n: number } | null>(null);
  const fxTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(fxTimer.current), []);

  return (
    <div className={compact ? "" : "mx-auto max-w-2xl"}>
      {label && (
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink-muted">{label}</p>
      )}
      <div role="group" aria-label="Sport" className={`mt-2 grid gap-2 ${showAll ? "grid-cols-4 gap-1.5 sm:gap-2" : "grid-cols-3"}`}>
        {showAll && (
          <button
            type="button"
            aria-pressed={current === "all"}
            onClick={() => onChange?.("all")}
            data-all-selected={current === "all" || undefined}
            className="sport-tile sport-tile-all flex items-center justify-center rounded-2xl border-2 px-1 py-2 text-center font-display text-[13px] font-bold leading-tight sm:px-3 sm:text-sm"
          >
            All sports
          </button>
        )}
        {SPORTS.map((s) => {
          const inSeason = s.months.includes(month);
          const shape = `sport-tile relative flex flex-col items-center gap-1 rounded-2xl border-2 text-center sm:flex-row sm:gap-2 sm:text-left ${compact ? "px-2 py-2" : showAll ? "px-1 py-2 sm:px-4 sm:py-3" : "px-2 py-2.5 sm:px-4 sm:py-3"}`;
          const name = `block font-display font-bold leading-tight text-ink sm:text-base ${showAll ? "text-[12px] min-[360px]:text-[13px]" : "text-[14px]"}`;
          if (!isSportLive(s.id)) {
            return (
              <button key={s.id} type="button" disabled data-locked aria-label={`${s.label}, coming soon`} className={shape}>
                <SportIcon sport={s.id} />
                <span className="min-w-0">
                  <span className={name}>{s.label}</span>
                  <SoonTag />
                </span>
                <LockPane />
              </button>
            );
          }
          return (
            <button
              key={s.id}
              type="button"
              data-sport={s.id}
              data-filter-off={showAll && current === "all" ? true : undefined}
              aria-pressed={current === s.id}
              onClick={() => {
                if (current !== s.id) {
                  setFx((f) => ({ sport: s.id, n: (f?.n ?? 0) + 1 }));
                  window.clearTimeout(fxTimer.current);
                  fxTimer.current = window.setTimeout(() => setFx(null), 1400);
                  playSfx(CALL[s.id].sfx);
                }
                saveSport(s.id);
                setChosen(s.id);
                onChange?.(s.id);
              }}
              title={`${s.league} · ${s.season}`}
              data-fx={fx?.sport === s.id ? (fx.n % 2 ? "a" : "b") : undefined}
              // On a phone three tiles share 360px, so the icon sits over
              // the name; from sm up they sit side by side.
              className={shape}
            >
              {fx?.sport === s.id && <SportFx key={fx.n} sport={s.id} />}
              <SportIcon sport={s.id} />
              <span className="min-w-0">
                <span className={name}>{s.label}</span>
                <span className={`block whitespace-nowrap font-mono text-[9px] font-bold uppercase ${showAll ? "tracking-normal sm:tracking-wider" : "tracking-wider"} ${inSeason ? "text-turf" : "text-ink-muted"}`}>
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
