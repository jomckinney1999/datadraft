/**
 * Your mark, everywhere you show up (the nav's profile button, the locker,
 * the dashboard, the course rail, the profile menu): the profile picture you
 * chose (lib/avatar.ts): a photo you uploaded, your Google or GitHub picture,
 * your team's crest, or your initials on a turf, ice or gold disc. With no
 * choice it's your team's crest if you've drafted one, else your initials.
 *
 * Pass `favoriteTeam` alone (no `you`) to draw a team's crest, as the team
 * draft's tiles do. Pass `you` (your progress' name and team) for your own
 * picture: it reads the saved choice after mount and follows changes made
 * anywhere on the page.
 *
 * A picture that fails to load falls back to the initials. Crests are ESPN's
 * dark-background crest through teamCrest(), hotlinked, never proxied.
 *
 * `jersey`, `kitAccent`, `rankTone` and `status` are kept in the signature
 * for the callers that pass them; status reads in the label only.
 */
"use client";

import { useEffect, useState } from "react";
import { failedBeforeHydration } from "@/lib/img-early-error";
import type { KitAccent } from "@/lib/progress";
import type { Tone } from "@/components/art-kit";
import { nflTeam, type NflTeamAbbr } from "@/lib/nfl-team-avatars";
import { teamCrest } from "@/lib/team-colors";
import {
  AVATAR_EVENT,
  loadAvatar,
  resolveAvatar,
  type AvatarChoice,
  type ResolvedAvatar,
} from "@/lib/avatar";

export function PersonPlaceholder({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={className}>
      <circle cx="20" cy="15.5" r="7" fill="currentColor" />
      <path d="M6.5 36c1.6-7.4 7-11.5 13.5-11.5S31.9 28.6 33.5 36" fill="currentColor" />
    </svg>
  );
}

/** The saved choice, read after mount (never in the first paint) and kept current. */
export function useAvatarChoice(): AvatarChoice | null {
  const [choice, setChoice] = useState<AvatarChoice | null>(null);
  useEffect(() => {
    setChoice(loadAvatar());
    const onChange = (e: Event) => setChoice((e as CustomEvent<AvatarChoice | null>).detail ?? loadAvatar());
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === "sqlsports.avatar.v1") setChoice(loadAvatar());
    };
    window.addEventListener(AVATAR_EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(AVATAR_EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return choice;
}

const DISC: Record<KitAccent, string> = {
  turf: "avatar-disc avatar-disc-turf",
  ice: "avatar-disc avatar-disc-ice",
  gold: "avatar-disc avatar-disc-gold",
};

/** Draws one resolved picture. Exported for the editor's previews. */
export function AvatarFace({
  avatar,
  size,
  label,
  className = "",
}: {
  avatar: ResolvedAvatar;
  size: number;
  label: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const src =
    avatar.kind === "photo" || avatar.kind === "provider"
      ? avatar.src
      : avatar.kind === "team"
        ? teamCrest(avatar.abbr, size <= 32 ? 64 : 128)
        : null;
  const broken = src !== null && failed === src;
  const disc = avatar.kind === "initials" || avatar.kind === "placeholder" || broken;
  const color = avatar.kind === "initials" || avatar.kind === "placeholder" ? avatar.color : "ice";
  const text = avatar.kind === "initials" ? avatar.text : null;

  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full border ${
        disc ? `${DISC[color]} border-night/60` : "border-panel-border bg-panel"
      } ${className}`}
      style={{ width: size, height: size }}
      // An empty label means the picture sits beside its own name (the editor's choices), so it's decoration.
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          draggable={false}
          referrerPolicy="no-referrer"
          ref={failedBeforeHydration(() => setFailed(src))}
          onError={() => setFailed(src)}
          className={avatar.kind === "team" ? "h-[78%] w-[78%] object-contain" : "h-full w-full object-cover"}
        />
      ) : text ? (
        <span
          aria-hidden
          className="font-display font-black leading-none tracking-tight text-night"
          style={{ fontSize: Math.max(10, Math.round(size * (text.length > 1 ? 0.4 : 0.46))) }}
        >
          {text}
        </span>
      ) : (
        <PersonPlaceholder className="h-[70%] w-[70%] translate-y-[8%] text-night/80" />
      )}
    </span>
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
  you,
}: {
  jersey?: number;
  kitAccent?: KitAccent;
  size?: number;
  className?: string;
  rankTone?: Tone;
  status?: string;
  favoriteTeam?: NflTeamAbbr | null;
  /** Your own picture: your callsign and team. Leave out to draw `favoriteTeam`'s crest. */
  you?: { username: string | null; favoriteTeam: NflTeamAbbr | null };
}) {
  void jersey;
  void kitAccent;
  void rankTone;
  const choice = useAvatarChoice();

  if (!you) {
    const team = nflTeam(favoriteTeam);
    const avatar: ResolvedAvatar = team ? { kind: "team", abbr: team.abbr } : { kind: "placeholder", color: "ice" };
    const label = `${team ? `${team.name} logo` : "No team picked"}${status ? `, ${status}` : ""}`;
    return <AvatarFace avatar={avatar} size={size} label={label} className={className} />;
  }

  const avatar = resolveAvatar(choice, you);
  const label = `Profile picture${status ? `, ${status}` : ""}`;
  return <AvatarFace avatar={avatar} size={size} label={label} className={className} />;
}
