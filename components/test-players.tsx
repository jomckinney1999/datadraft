"use client";

/**
 * The test bench's player switcher: play as a persona, save whoever you're
 * playing as, and switch back. See lib/test-players.ts for why a test player
 * is a snapshot of this browser's storage rather than a real account.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { QUESTIONS } from "@/lib/questions";
import { LIVE_LESSONS } from "@/lib/lesson-index.generated";
import { isSportLive, sportOfTables } from "@/lib/sport";
import { leagueDay } from "@/lib/league-day";
import {
  PERSONAS,
  activePlayer,
  deletePlayer,
  playPersona,
  savePlayer,
  savedPlayers,
  switchTo,
  type PersonaInputs,
  type SavedPlayer,
} from "@/lib/test-players";

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function TestPlayers() {
  const [players, setPlayers] = useState<SavedPlayer[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const refresh = () => {
    setPlayers(savedPlayers());
    setActive(activePlayer());
  };
  useEffect(refresh, []);

  const inputs = useMemo<() => PersonaInputs>(
    () => () => {
      const now = new Date();
      const y = new Date(now.getTime() - 86_400_000);
      return {
        lessons: LIVE_LESSONS,
        questions: QUESTIONS.map((q) => ({
          id: q.id,
          lang: q.lang,
          difficulty: q.difficulty,
          sport: sportOfTables(q.tables),
        })),
        today: isoDay(now),
        yesterday: isoDay(y),
        leagueToday: leagueDay(now),
        leagueYesterday: leagueDay(y),
      };
    },
    [],
  );

  /** A switch changes every page's state, so reload rather than half-update. */
  function done(message: string) {
    setNote(message);
    refresh();
    window.setTimeout(() => window.location.reload(), 600);
  }

  return (
    <section className="surface mt-8 border border-panel-border bg-panel/40 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="label-broadcast text-gold">test players</p>
          <h2 className="mt-1 font-display text-xl font-bold text-ink">
            Play as someone else
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-soft">
            Each player is everything DataDraft keeps in this browser: progress,
            streaks, drafts, saved questions, games, sport and look. Switching
            saves whoever you were first, so nobody&apos;s progress is lost.
            Players live in this browser only.
          </p>
        </div>
        <p className="font-mono text-[11px] text-ink-muted" role="status">
          Playing as{" "}
          <span className="font-bold text-turf">{active ?? "you (unsaved)"}</span>
        </p>
      </div>

      {note && (
        <p className="mt-3 rounded-lg border border-turf/40 bg-turf/10 px-3 py-2 font-mono text-[11px] text-turf">
          {note}
        </p>
      )}

      <p className="mt-5 font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">
        Start as a persona
      </p>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {PERSONAS.filter((p) => !p.sport || isSportLive(p.sport)).map((p) => (
          <li
            key={p.id}
            className="flex flex-col rounded-xl border border-panel-border bg-night/40 p-4"
          >
            <p className="font-display text-[15px] font-bold text-ink">{p.name}</p>
            <p className="mt-1 text-[12px] leading-snug text-ink-soft">{p.who}</p>
            <p className="mt-2 flex-1 text-[11px] leading-snug text-ink-muted">
              <span className="font-bold text-ice">Tests:</span> {p.tests}
            </p>
            <button
              type="button"
              onClick={() => {
                playPersona(p.id, inputs());
                done(`Now playing as ${p.name}. Reloading…`);
              }}
              className="mt-3 self-start rounded-lg border border-turf/50 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-turf transition-colors hover:bg-turf/10"
            >
              Play as {p.name} →
            </button>
          </li>
        ))}
      </ul>

      <p className="mt-6 font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">
        Saved players
      </p>
      <form
        className="mt-2 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          savePlayer(name);
          setNote(`Saved this browser as “${name.trim()}”.`);
          setName("");
          refresh();
        }}
      >
        <label className="min-w-[12rem] flex-1">
          <span className="sr-only">Name for this player</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Save what's here now as…"
            maxLength={40}
            className="w-full rounded-lg border border-panel-border bg-night/60 px-3 py-2 font-mono text-[12px] text-ink placeholder:text-ink-muted"
          />
        </label>
        <button
          type="submit"
          className="rounded-lg border border-gold/50 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-gold transition-colors hover:bg-gold/10"
        >
          Save player
        </button>
      </form>

      {players.length === 0 ? (
        <p className="mt-3 text-[12px] text-ink-muted">
          None yet. Play as a persona or save what&apos;s here now.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-panel-border rounded-xl border border-panel-border">
          {players.map((pl) => {
            let summary = "";
            try {
              const pr = JSON.parse(pl.data["sqlsports.progress.v1"] ?? "{}") as {
                xp?: number;
                solvedQuestions?: string[];
                completedLessons?: string[];
              };
              summary = `${pr.xp ?? 0} XP · ${pr.completedLessons?.length ?? 0} lessons · ${pr.solvedQuestions?.length ?? 0} questions`;
            } catch {
              summary = "no progress yet";
            }
            const sport = pl.data["sqlsports.sport.v1"];
            return (
              <li key={pl.name} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="font-display text-[14px] font-bold text-ink">
                    {pl.name}
                    {pl.name === active && (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-turf">
                        playing
                      </span>
                    )}
                  </span>
                  <span className="block font-mono text-[11px] text-ink-muted">
                    {summary}
                    {sport ? ` · ${sport.toUpperCase()}` : ""} · saved{" "}
                    {new Date(pl.savedAt).toLocaleString()}
                  </span>
                </span>
                {pl.name !== active && (
                  <button
                    type="button"
                    onClick={() => {
                      switchTo(pl.name);
                      done(`Now playing as ${pl.name}. Reloading…`);
                    }}
                    className="rounded-lg border border-turf/50 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-turf hover:bg-turf/10"
                  >
                    Switch
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!window.confirm(`Delete the test player “${pl.name}”?`)) return;
                    deletePlayer(pl.name);
                    refresh();
                  }}
                  className="font-mono text-[11px] uppercase tracking-wider text-ink-muted hover:text-gold"
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-4 flex flex-wrap gap-3 font-mono text-[11px] text-ink-muted">
        Then go look:
        {[
          ["/", "Home"],
          ["/dashboard", "Dashboard"],
          ["/questions", "Questions"],
          ["/learn", "Courses"],
          ["/questions/prep", "Analyst path"],
          ["/achievements", "Hall of Fame"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="text-turf underline hover:text-ink">
            {label}
          </Link>
        ))}
      </p>
    </section>
  );
}
