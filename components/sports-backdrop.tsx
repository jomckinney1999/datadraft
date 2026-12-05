/**
 * The landing page's background props (2026-12-05): cartoon sports gear
 * running down both edges of the long scroll, behind every section.
 *
 * Drawn the way the referee on the title screen is (components/referee.tsx):
 * chunky shapes, a heavy `night` outline, flat token fills, and a hard
 * offset shadow like the sticker buttons (a second copy of the prop, filled
 * night, nudged down and right: `.doodle-shadow` in globals.css). Football,
 * baseball and basketball all appear, because the site covers all three.
 *
 * Rules it keeps:
 *   - Behind everything. The page's <main> is `isolate`, and this layer is
 *     `-z-10` inside it, so it paints under every section's background and
 *     content. It can never cover text or catch a click (pointer-events off,
 *     aria-hidden).
 *   - The edges, not the middle. Props sit centred in the gutter beside the
 *     page's widest column (72rem) when the screen has one, and hang off
 *     the edge, cropped by the layer's overflow, when it doesn't.
 *   - Quiet on phones. Smaller, fainter, still, and half of them hidden,
 *     because a phone has no gutter and the props end up behind text.
 *   - Motion is a slow bob, transform only, desktop only, and off under
 *     reduced motion.
 *   - Server-rendered, no JavaScript, deterministic positions (no random).
 *   - No team marks, no numbers on jerseys, no brands, same as all the art.
 */

import type { ReactNode } from "react";
import { c, N } from "@/components/art-kit";

const W = 3.5; // the outline, in a 100-unit box: the referee's weight at ~110px

// ── The props (each in a 100 × 100 box) ───────────────────────────

function Football() {
  return (
    <g transform="rotate(-28 50 50)">
      <path d="M10 50 Q50 12 90 50 Q50 88 10 50 Z" fill={c("gold-dim")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <path d="M24 38 Q19 50 24 62 M76 38 Q81 50 76 62" fill="none" stroke={c("ink")} strokeWidth="3" strokeLinecap="round" />
      <path d="M38 50 H62" stroke={c("ink")} strokeWidth="3.4" strokeLinecap="round" />
      {[42, 50, 58].map((x) => (
        <path key={x} d={`M${x} 44.5 V55.5`} stroke={c("ink")} strokeWidth="3" strokeLinecap="round" />
      ))}
    </g>
  );
}

function Baseball() {
  return (
    <g>
      <circle cx="50" cy="50" r="38" fill={c("ball")} stroke={N} strokeWidth={W} />
      <path d="M26 22 Q40 50 26 78 M74 22 Q60 50 74 78" fill="none" stroke={c("gold-dim")} strokeWidth="3" />
      {[30, 40, 50, 60, 70].map((y) => (
        <g key={y}>
          <path d={`M${y < 50 ? 31 : 31} ${y} l-5 -2`} stroke={c("gold-dim")} strokeWidth="2.4" strokeLinecap="round" transform={`translate(${y === 50 ? 2 : 0} 0)`} />
          <path d={`M${69} ${y} l5 -2`} stroke={c("gold-dim")} strokeWidth="2.4" strokeLinecap="round" transform={`translate(${y === 50 ? -2 : 0} 0)`} />
        </g>
      ))}
    </g>
  );
}

function Basketball() {
  return (
    <g>
      <circle cx="50" cy="50" r="38" fill={c("gold")} stroke={N} strokeWidth={W} />
      <path d="M12 50 H88 M50 12 V88 M23 23 Q50 50 23 77 M77 23 Q50 50 77 77" fill="none" stroke={N} strokeWidth="3" />
      <path d="M30 26 Q38 20 48 19" fill="none" stroke={c("ink", 0.55)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Bat() {
  return (
    <g transform="rotate(-40 50 50)">
      <path d="M8 46 L56 43 Q92 38 94 50 Q92 62 56 57 L8 54 Z" fill={c("gold-dim")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <circle cx="8" cy="50" r="6" fill={c("gold-dim")} stroke={N} strokeWidth={W} />
      <path d="M16 46.5 V53.5 M21 46 V54 M26 45.8 V54.2" stroke={c("night", 0.55)} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M62 45 Q80 42 88 47" fill="none" stroke={c("ink", 0.45)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Mitt() {
  return (
    <g>
      <path
        d="M22 70 Q14 44 22 28 Q28 18 36 26 L38 40 L42 16 Q48 8 54 16 L54 38 L60 18 Q67 12 72 20 L68 42 L76 32 Q84 28 86 38 Q84 60 72 76 Q56 92 36 86 Q26 82 22 70 Z"
        fill={c("gold-dim")}
        stroke={N}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <path d="M30 62 Q46 50 66 58" fill="none" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <path d="M38 40 L54 38 M54 38 L68 42" fill="none" stroke={c("gold")} strokeWidth="2.6" strokeDasharray="3 3" strokeLinecap="round" />
      <circle cx="48" cy="72" r="8" fill={c("ball")} stroke={N} strokeWidth="2.6" />
    </g>
  );
}

function Hoop() {
  return (
    <g>
      <rect x="14" y="10" width="72" height="46" rx="5" fill={c("panel")} stroke={N} strokeWidth={W} />
      <rect x="36" y="26" width="28" height="20" fill="none" stroke={c("ink")} strokeWidth="3" />
      <path d="M33 60 L38 90 M43 60 L45 90 M57 60 L55 90 M67 60 L62 90 M36 74 H64 M37 84 H63" fill="none" stroke={c("ink")} strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="50" cy="58" rx="20" ry="5" fill="none" stroke={N} strokeWidth="7" />
      <ellipse cx="50" cy="58" rx="20" ry="5" fill="none" stroke={c("gold")} strokeWidth="3.6" />
    </g>
  );
}

function Helmet() {
  return (
    <g>
      <path d="M16 60 Q12 22 50 16 Q84 14 88 48 L86 62 L60 62 L58 74 L26 74 Q16 72 16 60 Z" fill={c("turf")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <path d="M48 18 Q42 40 46 62" fill="none" stroke={c("ink", 0.7)} strokeWidth="5" strokeLinecap="round" />
      <circle cx="34" cy="52" r="6" fill={c("night")} stroke={N} strokeWidth="2.4" />
      <path d="M60 56 H92 M64 66 H90 M74 52 V74 M86 52 V72" fill="none" stroke={N} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M60 56 H92 M64 66 H90 M74 52 V74 M86 52 V72" fill="none" stroke={c("ink-soft")} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Whistle() {
  return (
    <g>
      <path d="M58 30 Q86 4 92 34 Q94 54 74 60" fill="none" stroke={N} strokeWidth="8" strokeLinecap="round" />
      <path d="M58 30 Q86 4 92 34 Q94 54 74 60" fill="none" stroke={c("turf")} strokeWidth="4" strokeLinecap="round" />
      <path d="M14 46 H44 Q52 46 56 52 Q62 44 70 46 Q82 50 80 64 Q78 80 60 80 Q46 80 42 66 L18 66 Q12 66 12 58 V52 Q12 46 14 46 Z" fill={c("gold")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <circle cx="62" cy="64" r="8" fill={c("night")} stroke={N} strokeWidth="2" />
      <path d="M22 52 H38" stroke={c("ink", 0.6)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Flag() {
  return (
    <g>
      <path d="M40 46 Q26 74 34 92" fill="none" stroke={N} strokeWidth="8" strokeLinecap="round" />
      <path d="M40 46 Q26 74 34 92" fill="none" stroke={c("gold")} strokeWidth="4" strokeLinecap="round" />
      <path d="M20 20 Q40 8 58 22 Q74 32 88 24 L80 58 Q64 66 50 54 Q36 44 24 52 Z" fill={c("gold")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <circle cx="40" cy="48" r="8" fill={c("gold-dim")} stroke={N} strokeWidth="3" />
      <path d="M28 28 Q42 20 54 30" fill="none" stroke={c("ink", 0.5)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function FoamFinger() {
  return (
    <g>
      <path
        d="M30 94 L28 58 Q18 52 22 42 Q28 36 36 42 L40 10 Q42 2 50 2 Q58 2 58 10 L60 40 Q72 36 76 44 Q80 52 74 58 L72 94 Z"
        fill={c("ice")}
        stroke={N}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      <path d="M36 42 Q44 46 60 40" fill="none" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <text x="50" y="80" textAnchor="middle" fontSize="26" fontWeight="900" fill={c("ink")} stroke={N} strokeWidth="1.2" fontFamily="system-ui, sans-serif">
        1
      </text>
      <path d="M44 12 V30" stroke={c("ink", 0.5)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Pennant() {
  return (
    <g>
      <path d="M14 10 V94" stroke={N} strokeWidth="8" strokeLinecap="round" />
      <path d="M14 10 V94" stroke={c("gold-dim")} strokeWidth="4" strokeLinecap="round" />
      <path d="M18 16 L92 40 L18 64 Z" fill={c("turf")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <path d="M18 30 L56 40 L18 50" fill="none" stroke={c("ink")} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="30" cy="40" r="4" fill={c("gold")} stroke={N} strokeWidth="2" />
    </g>
  );
}

function Trophy() {
  return (
    <g>
      <path d="M28 14 H72 V40 Q72 64 50 66 Q28 64 28 40 Z" fill={c("gold")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <path d="M28 22 Q10 22 12 38 Q14 50 30 50 M72 22 Q90 22 88 38 Q86 50 70 50" fill="none" stroke={N} strokeWidth="7" />
      <path d="M28 22 Q10 22 12 38 Q14 50 30 50 M72 22 Q90 22 88 38 Q86 50 70 50" fill="none" stroke={c("gold")} strokeWidth="3.4" />
      <rect x="42" y="66" width="16" height="14" fill={c("gold-dim")} stroke={N} strokeWidth="3" />
      <rect x="28" y="80" width="44" height="12" rx="3" fill={c("gold-dim")} stroke={N} strokeWidth={W} />
      <path d="M38 22 Q36 40 44 54" fill="none" stroke={c("ink", 0.55)} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Cap() {
  return (
    <g>
      <path d="M14 64 Q12 26 48 22 Q80 22 82 58 Z" fill={c("ice")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <path d="M48 22 Q40 40 42 62 M48 22 Q62 40 62 60" fill="none" stroke={N} strokeWidth="2.6" />
      <path d="M60 58 Q90 52 96 64 Q90 74 62 70 Z" fill={c("ice")} stroke={N} strokeWidth={W} strokeLinejoin="round" />
      <path d="M10 64 H84" stroke={N} strokeWidth="5" strokeLinecap="round" />
      <circle cx="48" cy="21" r="4" fill={c("ice")} stroke={N} strokeWidth="2.4" />
      <path d="M24 46 Q26 34 36 30" fill="none" stroke={c("ink", 0.5)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

const PROPS = {
  football: Football,
  baseball: Baseball,
  basketball: Basketball,
  bat: Bat,
  mitt: Mitt,
  hoop: Hoop,
  helmet: Helmet,
  whistle: Whistle,
  flag: Flag,
  "foam-finger": FoamFinger,
  pennant: Pennant,
  trophy: Trophy,
  cap: Cap,
} satisfies Record<string, () => ReactNode>;

type PropId = keyof typeof PROPS;

/**
 * Where each prop sits: `top` as a share of the page, which edge, how far it
 * hangs off it (negative px), its size and tilt. Alternating sides and
 * sports so the scroll never repeats a beat; every other one hides on phones.
 */
const PLACES: { prop: PropId; top: number; side: "left" | "right"; off: number; size: number; rot: number; phone?: boolean }[] = [
  { prop: "basketball", top: 1.5, side: "left", off: -34, size: 120, rot: -8, phone: true },
  { prop: "pennant", top: 3.5, side: "right", off: -18, size: 104, rot: 10 },
  { prop: "baseball", top: 7, side: "right", off: -30, size: 96, rot: 0, phone: true },
  { prop: "whistle", top: 10, side: "left", off: -12, size: 96, rot: -14 },
  { prop: "helmet", top: 14, side: "right", off: -26, size: 124, rot: 6 },
  { prop: "bat", top: 18, side: "left", off: -40, size: 140, rot: 0, phone: true },
  { prop: "foam-finger", top: 22.5, side: "right", off: -14, size: 104, rot: 12 },
  { prop: "football", top: 27, side: "left", off: -30, size: 118, rot: 0 },
  { prop: "hoop", top: 31.5, side: "right", off: -24, size: 120, rot: -6, phone: true },
  { prop: "mitt", top: 36, side: "left", off: -22, size: 112, rot: 8 },
  { prop: "trophy", top: 40.5, side: "right", off: -16, size: 104, rot: -8 },
  { prop: "cap", top: 45, side: "left", off: -26, size: 112, rot: -10, phone: true },
  { prop: "flag", top: 49.5, side: "right", off: -20, size: 108, rot: 8 },
  { prop: "basketball", top: 54, side: "left", off: -38, size: 100, rot: 0 },
  { prop: "baseball", top: 58.5, side: "right", off: -26, size: 92, rot: 0, phone: true },
  { prop: "helmet", top: 63, side: "left", off: -28, size: 116, rot: -6 },
  { prop: "pennant", top: 67.5, side: "right", off: -16, size: 100, rot: -12 },
  { prop: "whistle", top: 72, side: "left", off: -14, size: 92, rot: 12, phone: true },
  { prop: "bat", top: 76.5, side: "right", off: -40, size: 132, rot: 0 },
  { prop: "foam-finger", top: 81, side: "left", off: -16, size: 100, rot: -10 },
  { prop: "football", top: 85.5, side: "right", off: -30, size: 112, rot: 0, phone: true },
  { prop: "hoop", top: 90, side: "left", off: -26, size: 112, rot: 6 },
  { prop: "trophy", top: 94.5, side: "right", off: -18, size: 100, rot: 8 },
];

export default function SportsBackdrop() {
  return (
    <div aria-hidden className="sports-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {PLACES.map((p, i) => {
        const Prop = PROPS[p.prop];
        return (
          <div
            key={i}
            className="doodle"
            data-phone={p.phone ? "" : undefined}
            data-side={p.side}
            style={{
              top: `${p.top}%`,
              // Centred in the gutter beside the page's widest column when
              // there's room for it; otherwise hanging off the edge by `off`.
              // The arithmetic is in globals.css (.doodle[data-side]).
              ["--doodle-off" as string]: `${p.off}px`,
              ["--doodle-size" as string]: `${p.size}px`,
              // Each one bobs on its own clock, so they never move in step.
              ["--doodle-rot" as string]: `${p.rot}deg`,
              ["--doodle-delay" as string]: `${-((i * 1.7) % 9).toFixed(1)}s`,
              ["--doodle-dur" as string]: `${7 + (i % 4)}s`,
            }}
          >
            <svg viewBox="-6 -6 112 112" className="h-full w-full overflow-visible">
              <g className="doodle-shadow" transform="translate(4 5)">
                <Prop />
              </g>
              <Prop />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
