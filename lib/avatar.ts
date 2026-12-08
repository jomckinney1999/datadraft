/**
 * Your profile picture (2026-12-08, the owner's ask: "a profile picture
 * system that follows our brand, is easy, and typical for sites").
 *
 * Four kinds, the ones people expect from any site:
 * - "photo": a picture you uploaded, cropped to a circle in the browser and
 *   kept as a 256px image (a data URL, ~10-20 KB). Nothing bigger ever leaves
 *   the page, and it's stored here and on your account, never on a public URL.
 * - "provider": the picture Google or GitHub shares at sign-in, hotlinked.
 * - "team": your NFL team's crest (the mark the site used before).
 * - "initials": your callsign's initials on a turf, ice or gold disc.
 *
 * With no choice saved, it's your team's crest if you've drafted one,
 * otherwise your initials (or a person on a coloured disc before you've
 * named yourself), coloured by a hash of your name so it doesn't change.
 *
 * Kept apart from `Progress` because it isn't a counter: two devices settle
 * it by whichever changed it last (`updatedAt`), and it syncs through its own
 * `avatar` column (lib/progress-sync.ts) so the rest of sync never waits on
 * a picture.
 */

import type { KitAccent } from "@/lib/progress";
import { isNflTeam, type NflTeamAbbr } from "@/lib/nfl-team-avatars";

export type AvatarKind = "photo" | "provider" | "team" | "initials";

export type AvatarChoice = {
  kind: AvatarKind;
  color: KitAccent;
  /** data:image/webp (or jpeg) URL, 256x256. Kept when you switch away, so switching back is one tap. */
  photo: string | null;
  /** Google's or GitHub's picture link. */
  providerUrl: string | null;
  /** ISO time of the last change; the newer side wins between devices. */
  updatedAt: string;
};

export const AVATAR_KEY = "sqlsports.avatar.v1";
export const AVATAR_EVENT = "datadraft:avatar";
export const AVATAR_COLORS: readonly KitAccent[] = ["turf", "ice", "gold"];
export const AVATAR_PX = 256;
/** Upper bound on a stored photo's data URL (the database checks the same). */
export const MAX_PHOTO_CHARS = 90_000;

const KINDS: readonly AvatarKind[] = ["photo", "provider", "team", "initials"];
const PHOTO_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const PROVIDER_HOSTS = [/(^|\.)googleusercontent\.com$/, /(^|\.)githubusercontent\.com$/];

export function isPhotoDataUrl(v: unknown): v is string {
  return typeof v === "string" && v.length <= MAX_PHOTO_CHARS && PHOTO_RE.test(v);
}

export function isProviderUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 600) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && PROVIDER_HOSTS.some((h) => h.test(u.hostname));
  } catch {
    return false;
  }
}

/** Reads anything (localStorage, the account's row) into a valid choice, or null. */
export function parseAvatar(v: unknown): AvatarChoice | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!KINDS.includes(o.kind as AvatarKind)) return null;
  const choice: AvatarChoice = {
    kind: o.kind as AvatarKind,
    color: AVATAR_COLORS.includes(o.color as KitAccent) ? (o.color as KitAccent) : "ice",
    photo: isPhotoDataUrl(o.photo) ? o.photo : null,
    providerUrl: isProviderUrl(o.providerUrl) ? o.providerUrl : null,
    updatedAt: typeof o.updatedAt === "string" && !Number.isNaN(Date.parse(o.updatedAt)) ? o.updatedAt : "",
  };
  // A photo or provider choice without its picture isn't a choice.
  if (choice.kind === "photo" && !choice.photo) return null;
  if (choice.kind === "provider" && !choice.providerUrl) return null;
  return choice;
}

export function loadAvatar(): AvatarChoice | null {
  try {
    const raw = localStorage.getItem(AVATAR_KEY);
    return raw ? parseAvatar(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/**
 * Save a choice on this device and tell every mark on the page. `sync: false`
 * is for a choice that just came from the account (no need to send it back).
 */
export function saveAvatar(choice: AvatarChoice | null, opts: { sync?: boolean } = {}): void {
  try {
    if (choice) localStorage.setItem(AVATAR_KEY, JSON.stringify(choice));
    else localStorage.removeItem(AVATAR_KEY);
  } catch {
    /* storage blocked or full: the mark still updates for this page */
  }
  window.dispatchEvent(new CustomEvent(AVATAR_EVENT, { detail: choice }));
  if (opts.sync !== false) {
    import("@/lib/progress-sync")
      .then((m) => m.pushAvatarIfSignedIn())
      .catch(() => {});
  }
}

/** The newer of two choices (a device's and the account's). */
export function newerAvatar(a: AvatarChoice | null, b: AvatarChoice | null): AvatarChoice | null {
  if (!a) return b;
  if (!b) return a;
  return b.updatedAt > a.updatedAt ? b : a;
}

/** Up to two initials from a callsign; null for the unnamed "Free Agent". */
export function initialsOf(name: string | null | undefined): string | null {
  const words = (name ?? "")
    .trim()
    .split(/[\s._-]+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (!words.length) return null;
  const first = Array.from(words[0].replace(/[^\p{L}\p{N}]/gu, ""))[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1].replace(/[^\p{L}\p{N}]/gu, ""))[0] ?? "") : "";
  const out = (first + last).toUpperCase();
  return out || null;
}

/** A stable colour for a name, so a default mark never changes on reload. */
export function colorFor(name: string | null | undefined): KitAccent {
  let h = 2166136261;
  for (const ch of (name ?? "").trim().toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export type ResolvedAvatar =
  | { kind: "photo"; src: string }
  | { kind: "provider"; src: string }
  | { kind: "team"; abbr: NflTeamAbbr }
  | { kind: "initials"; text: string; color: KitAccent }
  | { kind: "placeholder"; color: KitAccent };

/** What to draw, from a saved choice (or none) and who you are. */
export function resolveAvatar(
  choice: AvatarChoice | null,
  who: { username: string | null; favoriteTeam: NflTeamAbbr | null },
): ResolvedAvatar {
  const text = initialsOf(who.username);
  const color = choice?.color ?? colorFor(who.username);
  const fallback: ResolvedAvatar = text ? { kind: "initials", text, color } : { kind: "placeholder", color };
  if (!choice) {
    return isNflTeam(who.favoriteTeam) ? { kind: "team", abbr: who.favoriteTeam } : fallback;
  }
  switch (choice.kind) {
    case "photo":
      return choice.photo ? { kind: "photo", src: choice.photo } : fallback;
    case "provider":
      return choice.providerUrl ? { kind: "provider", src: choice.providerUrl } : fallback;
    case "team":
      return isNflTeam(who.favoriteTeam) ? { kind: "team", abbr: who.favoriteTeam } : fallback;
    default:
      return fallback;
  }
}

export function makeChoice(prev: AvatarChoice | null, patch: Partial<AvatarChoice> & { kind: AvatarKind }): AvatarChoice {
  return {
    color: prev?.color ?? "ice",
    photo: prev?.photo ?? null,
    providerUrl: prev?.providerUrl ?? null,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
}
