/**
 * Your mark, everywhere you show up (the nav's profile button, the locker,
 * the dashboard, the course rail): your team's logo once you've picked one,
 * and a plain person placeholder before that (the owner's call, 2026-12-07,
 * replacing the owl avatars).
 *
 * The logo is ESPN's dark-background crest through teamCrest(), hotlinked
 * like every other crest on the site, never proxied. A crest that fails to
 * load falls back to the placeholder.
 *
 * `jersey`, `kitAccent`, `rankTone` and `status` are kept in the signature
 * for the callers that pass them; status reads in the label only.
 */
"use client";

import { useState } from "react";
import type { KitAccent } from "@/lib/progress";
import type { Tone } from "@/components/art-kit";
import { nflTeam, type NflTeamAbbr } from "@/lib/nfl-team-avatars";
import { teamCrest } from "@/lib/team-colors";

export function PersonPlaceholder({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={className}>
      <circle cx="20" cy="15.5" r="7" fill="currentColor" />
      <path d="M6.5 36c1.6-7.4 7-11.5 13.5-11.5S31.9 28.6 33.5 36" fill="currentColor" />
    </svg>
  );
}

export default function PlayerMark({
  jersey,
  kitAccent,
  size = 40,
  className = "",
  rankTone,
  status,
  favoriteTeam,
}: {
  jersey?: number;
  kitAccent?: KitAccent;
  size?: number;
  className?: string;
  rankTone?: Tone;
  status?: string;
  favoriteTeam?: NflTeamAbbr | null;
}) {
  void jersey;
  void kitAccent;
  void rankTone;
  const team = nflTeam(favoriteTeam);
  const [failed, setFailed] = useState(false);
  const src = team ? teamCrest(team.abbr, size <= 32 ? 64 : 128) : null;
  const label = `${team ? `${team.name} logo` : "No team picked"}${status ? `, ${status}` : ""}`;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-panel-border bg-panel text-ink-muted ${className}`}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          draggable={false}
          onError={() => setFailed(true)}
          className="h-[78%] w-[78%] object-contain"
        />
      ) : (
        <PersonPlaceholder className="h-[70%] w-[70%] translate-y-[8%]" />
      )}
    </span>
  );
}
