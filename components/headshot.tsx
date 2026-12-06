"use client";

/**
 * A player's headshot, with a fallback that never looks broken.
 *
 * `src` is nflverse's `headshot_url`, which points at the NFL's own image
 * CDN. It is hotlinked as a plain <img> on purpose — not proxied through
 * next/image — so the photo is served from its source rather than from our
 * domain. Some URLs 404 (retired players, renamed assets), so a failed load
 * swaps to an initial in a team-neutral chip instead of a broken-image icon.
 *
 * **The URL as nflverse lists it is the master file: 3400×2450, ~4 MB.**
 * Three of those on the Question of the Day is 12 MB of download and about
 * 100 MB of decoded bitmap, which is enough to stall a phone. The CDN is
 * Cloudinary-shaped (`/image/upload/<transforms>/<id>`) and honours added
 * transforms, so `headshotSrc` asks for a face-detected square at twice the
 * rendered size — ~25 KB, cropped by the CDN's own face detection rather
 * than by a guess at where a head sits in a landscape frame. Anything that
 * is not that URL shape passes through untouched.
 *
 * Baseball and basketball faces (lib/sport-headshots.generated.ts) come from
 * their leagues' own CDNs: MLB's is Cloudinary as well but only serves the
 * widths mlb.com uses, so its URL goes out as built (w_213; its photos are
 * portrait, so the crop keeps the top),
 * and ESPN's has a `combiner` that scales a 1040×760 master to the size asked.
 *
 * Lifted out of the dashboard so every page renders it the same way.
 */

import { useState } from "react";

const NFL_CDN = /^(https:\/\/static\.www\.nfl\.com\/image\/upload\/)([^/]+)\/(.+)$/;

/**
 * Sizes are rounded up to a multiple of 48 so a handful of distinct
 * transforms cover every call site — each distinct transform is a separate
 * object in the CDN's cache, and a cache miss is a 4 MB render on their end.
 */
const MLB_CDN = /^https:\/\/img\.mlbstatic\.com\/mlb-photos\/image\/upload\//;
const ESPN_NBA = /^https:\/\/a\.espncdn\.com(\/i\/headshots\/nba\/players\/full\/\d+\.png)$/;

export function headshotSrc(url: string, renderedPx: number): string {
  const px = Math.min(480, Math.ceil((renderedPx * 2) / 48) * 48);
  // MLB's CDN only serves the widths its own site asks for (an arbitrary
  // w_96 fails, and every baseball face fell back to an initial), so its URL
  // goes out as built: w_213, the size mlb.com itself requests, ~15 KB.
  if (MLB_CDN.test(url)) return url;
  const espn = ESPN_NBA.exec(url);
  if (espn) {
    // Landscape master: ask for the width that makes its height `px`.
    const w = Math.round((px * 1040) / 760);
    return `https://a.espncdn.com/combiner/i?img=${espn[1]}&w=${w}&h=${px}`;
  }
  const m = NFL_CDN.exec(url);
  if (!m) return url;
  const base = m[2].split(",").filter((t) => !/^(w|h|c|g)_/.test(t));
  const transforms = [...base, `w_${px}`, `h_${px}`, "c_thumb", "g_face"];
  return `${m[1]}${transforms.join(",")}/${m[3]}`;
}

export default function Headshot({
  name,
  src,
  size = 32,
  className = "",
}: {
  name: string;
  src: string | null;
  /** Rendered diameter in px. */
  size?: number;
  className?: string;
}) {
  // 0: the resized URL; 1: the URL as listed, if resizing broke it; 2: the initial.
  const [attempt, setAttempt] = useState(0);
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const resized = src ? headshotSrc(src, size) : null;
  const url = attempt === 0 ? resized : attempt === 1 && resized !== src ? src : null;
  const show = Boolean(url);

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-panel-border bg-night ${className}`}
      style={{ width: size, height: size }}
    >
      {show ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={url!}
          src={url!}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${MLB_CDN.test(src!) ? "object-top" : ""}`}
          onError={() => setAttempt((a) => (a === 0 && resized !== src ? 1 : 2))}
        />
      ) : (
        <span
          className="font-display font-bold text-ink-muted"
          style={{ fontSize: Math.max(10, Math.round(size * 0.38)) }}
        >
          {initial}
        </span>
      )}
    </span>
  );
}
