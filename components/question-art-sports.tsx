/**
 * Card art for the baseball and basketball questions (2026-12-05), in the
 * same kit and under the same rule as components/question-art.tsx: the
 * picture is what the title literally says, drawn rather than photographed,
 * no real player, team, number or logo, every colour a token, and anything
 * computed with trig rounded so server and client print the same attribute.
 *
 * A picture never shows an answer: "Fifty Piece" may carry a 50 (it's the
 * bar in the title), but the biggest crowd isn't printed on the crowd.
 */

import { Flame, N, SANS, MONO, Shadow, Sparkle, c, r1, starPath, type Tone } from "@/components/art-kit";
import { Baseball, Basketball } from "@/components/ball-props";

export { Baseball, Basketball };

// ── Props ────────────────────────────────────────────────────────

/** A baseball bat, handle at (x, y), pointing at `deg`. */
function Bat({ x, y, deg = -30, len = 90 }: { x: number; y: number; deg?: number; len?: number }) {
  return (
    <g transform={`rotate(${deg} ${x} ${y})`}>
      <path
        d={`M${x} ${y - 3} L${x + len * 0.55} ${y - 4} Q${x + len} ${y - 9} ${x + len} ${y} Q${x + len} ${y + 9} ${x + len * 0.55} ${y + 4} L${x} ${y + 3} Z`}
        fill={c("gold-dim")}
        stroke={N}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx={x - 2} cy={y} r="4" fill={c("gold-dim")} stroke={N} strokeWidth="1.6" />
    </g>
  );
}

/** A hoop seen from the front: backboard, rim, net. */
function Hoop({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-30" y="-34" width="60" height="38" rx="3" fill={c("panel")} stroke={N} strokeWidth="2" />
      <rect x="-12" y="-20" width="24" height="16" fill="none" stroke={c("ink-soft")} strokeWidth="2" />
      <ellipse cx="0" cy="6" rx="16" ry="4" fill="none" stroke={c("gold")} strokeWidth="3" />
      <path d="M-15 7 L-9 28 M-5 9 L-3 28 M5 9 L3 28 M15 7 L9 28 M-12 18 H12" stroke={c("ink-soft")} strokeWidth="1.4" fill="none" />
    </g>
  );
}

/** A small baseball diamond, home plate at the bottom. */
function Diamond({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 L-40 -40 L0 -80 L40 -40 Z" fill={c("turf", 0.35)} stroke={N} strokeWidth="2" />
      <path d="M0 0 L-40 -40 L0 -80 L40 -40 Z" fill="none" stroke={c("ink", 0.8)} strokeWidth="1.5" strokeDasharray="3 3" />
      {[[-40, -40], [0, -80], [40, -40]].map(([bx, by], i) => (
        <rect key={i} x={bx - 4} y={by - 4} width="8" height="8" fill={c("ink")} stroke={N} strokeWidth="1.2" transform={`rotate(45 ${bx} ${by})`} />
      ))}
      <path d="M-5 -4 H5 V2 L0 6 L-5 2 Z" fill={c("ink")} stroke={N} strokeWidth="1.2" />
    </g>
  );
}

function Label({ x, y, text, size = 12, fill = N, mono = false }: { x: number; y: number; text: string; size?: number; fill?: string; mono?: boolean }) {
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fill={fill} fontFamily={mono ? MONO : SANS}>
      {text}
    </text>
  );
}

// ── Baseball ─────────────────────────────────────────────────────

/** Moonshot Leaders — a ball on a long arc toward a crescent moon. */
function MoonshotLeaders() {
  return (
    <g>
      <path d="M150 34 A22 22 0 1 0 172 62 A17 17 0 1 1 150 34 Z" fill={c("gold")} stroke={N} strokeWidth="2" />
      <path d="M30 128 Q70 20 132 52" fill="none" stroke={c("ice", 0.75)} strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" />
      <Baseball x={132} y={52} r={13} />
      <Bat x={26} y={126} deg={-55} len={52} />
      <Sparkle x={110} y={24} r={5} />
      <Sparkle x={182} y={100} r={4} />
    </g>
  );
}

/** Three-Homer Games — three balls sailing over the outfield fence. */
function ThreeHomerGames() {
  return (
    <g>
      <rect x="8" y="96" width="184" height="34" fill={c("turf", 0.55)} stroke={N} strokeWidth="2" />
      {[24, 56, 88, 120, 152, 184].map((x) => (
        <path key={x} d={`M${x} 96 V130`} stroke={N} strokeWidth="1" opacity="0.5" />
      ))}
      {[[52, 70], [100, 46], [150, 66]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x - 26} ${y + 30} Q${x - 12} ${y + 4} ${x} ${y}`} fill="none" stroke={c("ice", 0.6)} strokeWidth="2.5" strokeDasharray="4 4" />
          <Baseball x={x} y={y} r={12} />
        </g>
      ))}
      <rect x="78" y="104" width="44" height="18" rx="3" fill={c("gold")} stroke={N} strokeWidth="1.8" />
      <Label x={100} y={117} text="×3" size={13} />
    </g>
  );
}

/** Free Baseball — a line score with a lit tenth inning. */
function FreeBaseball() {
  const cols = 10;
  return (
    <g>
      <rect x="14" y="40" width="172" height="70" rx="5" fill={c("panel")} stroke={N} strokeWidth="2" />
      {Array.from({ length: cols }, (_, i) => {
        const x = 22 + i * 16.4;
        const extra = i === cols - 1;
        return (
          <g key={i}>
            <rect x={x} y="50" width="14" height="50" rx="2" fill={extra ? c("gold") : c("night", 0.6)} stroke={N} strokeWidth="1.2" />
            <Label x={r1(x + 7)} y={62} text={String(i + 1)} size={8} fill={extra ? N : c("ink-muted")} mono />
            <rect x={r1(x + 3)} y="70" width="8" height="10" rx="1" fill={extra ? N : c("ink", 0.35)} />
            <rect x={r1(x + 3)} y="84" width="8" height="10" rx="1" fill={extra ? N : c("ink", 0.35)} />
          </g>
        );
      })}
      <path d="M176 32 L182 22 L188 32" fill="none" stroke={c("gold")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Baseball x={40} y={126} r={10} />
      <Sparkle x={168} y={124} r={5} />
    </g>
  );
}

/** Biggest Crowd — a packed grandstand, a thousand heads. */
function BiggestCrowd() {
  const rows = [118, 100, 82, 64];
  return (
    <g>
      {rows.map((y, ri) => (
        <g key={y}>
          <rect x={14 + ri * 6} y={y} width={172 - ri * 12} height="12" fill={c(ri % 2 ? "panel" : "night", 0.8)} stroke={N} strokeWidth="1.2" />
          {Array.from({ length: 12 - ri }, (_, i) => {
            const x = 24 + ri * 6 + i * 14;
            return <circle key={i} cx={x} cy={y - 3} r="5" fill={c(["ice", "gold", "turf", "ink-soft"][(i + ri) % 4])} stroke={N} strokeWidth="1.2" />;
          })}
        </g>
      ))}
      <path d="M40 40 L46 28 L52 40 M150 36 L156 24 L162 36" fill="none" stroke={c("gold")} strokeWidth="2.5" strokeLinecap="round" />
      <Baseball x={100} y={34} r={11} />
    </g>
  );
}

/** Strikeout Kings — a crown over a big K. */
function StrikeoutKings() {
  return (
    <g>
      <Shadow y={132} rx={44} />
      <path d="M66 52 L76 26 L92 44 L100 20 L108 44 L124 26 L134 52 Z" fill={c("gold")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="66" y="50" width="68" height="10" rx="2" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <text x="100" y="124" textAnchor="middle" fontSize="64" fontWeight="900" fill={c("ice")} stroke={N} strokeWidth="2.5" fontFamily={SANS}>
        K
      </text>
      <Baseball x={156} y={100} r={12} />
      <Sparkle x={44} y={40} r={5} />
    </g>
  );
}

/** Under the Lights — a light tower beaming over a night diamond. */
function UnderTheLights() {
  return (
    <g>
      <path d="M156 24 L60 120 L120 128 Z" fill={c("gold", 0.18)} />
      <rect x="150" y="14" width="30" height="20" rx="3" fill={c("panel")} stroke={N} strokeWidth="2" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={157 + i * 8} cy="24" r="3" fill={c("gold")} stroke={N} strokeWidth="1" />
      ))}
      <path d="M165 34 V136" stroke={N} strokeWidth="3" />
      <Diamond x={78} y={132} s={0.9} />
      <path d="M30 28 A12 12 0 1 0 42 44 A9 9 0 1 1 30 28 Z" fill={c("ink-soft")} stroke={N} strokeWidth="1.5" />
    </g>
  );
}

/** Batting Title — a trophy with two crossed bats. */
function BattingTitle() {
  return (
    <g>
      <Shadow y={134} rx={40} />
      <Bat x={54} y={120} deg={-50} len={84} />
      <g transform="scale(-1 1) translate(-200 0)">
        <Bat x={54} y={120} deg={-50} len={84} />
      </g>
      <path d="M78 40 H122 V62 Q122 86 100 88 Q78 86 78 62 Z" fill={c("gold")} stroke={N} strokeWidth="2.2" />
      <path d="M78 46 Q62 46 64 60 Q66 70 80 70 M122 46 Q138 46 136 60 Q134 70 120 70" fill="none" stroke={N} strokeWidth="2" />
      <rect x="92" y="88" width="16" height="16" fill={c("gold-dim")} stroke={N} strokeWidth="1.8" />
      <rect x="78" y="104" width="44" height="12" rx="2" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <Baseball x={100} y={62} r={10} />
    </g>
  );
}

/** On-Base Machine — first base with a gear turning behind it. */
function OnBaseMachine() {
  const teeth = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  return (
    <g>
      <g transform="translate(118 62)">
        {teeth.map((a, i) => (
          <rect key={i} x="-6" y="-44" width="12" height="14" rx="2" fill={c("ice")} stroke={N} strokeWidth="1.5" transform={`rotate(${r1((a * 180) / Math.PI)})`} />
        ))}
        <circle r="32" fill={c("ice")} stroke={N} strokeWidth="2" />
        <circle r="12" fill={c("night")} stroke={N} strokeWidth="2" />
      </g>
      <Shadow x={70} y={132} rx={40} />
      <path d="M40 104 L70 90 L100 104 L70 118 Z" fill={c("ink")} stroke={N} strokeWidth="2" />
      <path d="M40 104 V110 L70 124 L100 110 V104" fill={c("ink-soft")} stroke={N} strokeWidth="2" />
      <Baseball x={46} y={60} r={12} />
    </g>
  );
}

/** Ace — an ace playing card with a baseball for its pip. */
function AceEra() {
  return (
    <g>
      <Shadow y={134} rx={42} />
      <g transform="rotate(-8 100 78)">
        <rect x="62" y="20" width="76" height="108" rx="8" fill={c("ink")} stroke={N} strokeWidth="2.2" />
        <Label x={76} y={40} text="A" size={18} fill={c("ice")} />
        <g transform="rotate(180 124 116)">
          <Label x={124} y={124} text="A" size={18} fill={c("ice")} />
        </g>
        <Baseball x={100} y={76} r={20} />
      </g>
      <Sparkle x={160} y={36} r={6} fill={c("gold")} />
    </g>
  );
}

/** Home Cooking — home plate wearing a chef's hat. */
function HomeCooking() {
  return (
    <g>
      <Shadow y={134} rx={50} />
      <path d="M60 96 H140 V112 L100 132 L60 112 Z" fill={c("ink")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="76" y="70" width="48" height="24" rx="3" fill={c("ink")} stroke={N} strokeWidth="2" />
      <path d="M72 72 Q60 54 78 48 Q82 30 100 34 Q118 30 122 48 Q140 54 128 72 Z" fill={c("ink")} stroke={N} strokeWidth="2" />
      <path d="M156 70 Q162 60 156 50 M168 70 Q174 58 168 46" fill="none" stroke={c("ice", 0.7)} strokeWidth="2.5" strokeLinecap="round" />
      <Baseball x={40} y={60} r={11} />
    </g>
  );
}

/** Speed Kills — a cleat sliding into a base, dust flying. */
function SpeedKills() {
  return (
    <g>
      <Shadow y={132} rx={70} />
      {[60, 74, 88].map((y, i) => (
        <path key={y} d={`M${14 + i * 8} ${y} H${60 + i * 6}`} stroke={c("ice", 0.7)} strokeWidth="3" strokeLinecap="round" />
      ))}
      <path d="M70 92 Q72 70 96 70 L124 74 Q140 80 140 96 L140 104 H70 Z" fill={c("turf")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M70 104 H140" stroke={N} strokeWidth="4" />
      {[80, 96, 112, 128].map((x) => (
        <path key={x} d={`M${x} 106 V114`} stroke={N} strokeWidth="2.5" />
      ))}
      <path d="M148 112 L168 102 L188 112 L168 122 Z" fill={c("ink")} stroke={N} strokeWidth="2" />
      {[[154, 94], [176, 90], [186, 100]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4" fill={c("gold-dim", 0.7)} />
      ))}
    </g>
  );
}

/** Two of a Name — two name tags with the same scribble. */
function TwoOfAName() {
  return (
    <g>
      {[[58, -6], [142, 6]].map(([x, deg], i) => (
        <g key={i} transform={`rotate(${deg} ${x} 76)`}>
          <rect x={x - 40} y="44" width="80" height="62" rx="6" fill={c("ink")} stroke={N} strokeWidth="2" />
          <rect x={x - 40} y="44" width="80" height="18" rx="6" fill={c("ice")} stroke={N} strokeWidth="2" />
          <Label x={x} y={57} text="HELLO" size={10} />
          <path d={`M${x - 26} 86 q8 -14 16 0 t16 0 t16 0`} fill="none" stroke={N} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      <Label x={100} y={34} text="=" size={30} fill={c("gold")} />
      <Label x={100} y={132} text="?" size={22} fill={c("gold")} />
    </g>
  );
}

/** Run Differential — a balance, runs scored outweighing runs allowed. */
function RunDifferential() {
  return (
    <g>
      <Shadow y={134} rx={40} />
      <path d="M100 30 V122 M80 124 H120" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(-12 100 36)">
        <path d="M44 36 H156" stroke={N} strokeWidth="3" strokeLinecap="round" />
        <path d="M44 36 L30 66 H58 Z M156 36 L142 66 H170 Z" fill={c("panel")} stroke={N} strokeWidth="1.8" strokeLinejoin="round" />
        <Label x={44} y={62} text="+" size={20} fill={c("turf")} />
        <Label x={156} y={62} text="−" size={20} fill={c("gold")} />
      </g>
      <Baseball x={44} y={92} r={10} />
      <Baseball x={64} y={98} r={10} />
    </g>
  );
}

/** Hitting Streak — a row of hit ticks ending in a flame. */
function HittingStreak() {
  return (
    <g>
      <Bat x={18} y={112} deg={-14} len={70} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={22 + i * 20} y="44" width="14" height="22" rx="3" fill={c("turf")} stroke={N} strokeWidth="1.6" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${25 + i * 20} 55 l3 4 l6 -8`} fill="none" stroke={N} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <Flame x={172} y={56} s={0.9} outer={c("gold")} inner={c("ink")} />
      <Baseball x={150} y={108} r={11} />
    </g>
  );
}

/** Win Streak — a chain of W tiles, the last on fire. */
function WinStreak() {
  return (
    <g>
      {Array.from({ length: 5 }, (_, i) => (
        <g key={i}>
          <rect x={18 + i * 30} y="60" width="26" height="30" rx="4" fill={i === 4 ? c("gold") : c("turf")} stroke={N} strokeWidth="1.8" />
          <Label x={31 + i * 30} y={81} text="W" size={15} />
          {i < 4 && <path d={`M${44 + i * 30} 75 H${48 + i * 30}`} stroke={N} strokeWidth="2.5" />}
        </g>
      ))}
      <Flame x={160} y={40} s={0.8} outer={c("gold")} inner={c("ink")} />
      <Baseball x={176} y={112} r={11} />
      <Sparkle x={30} y={36} r={5} />
    </g>
  );
}

// ── Basketball ───────────────────────────────────────────────────

/** Fifty Piece — a ball under a 50 banner. */
function FiftyPiece() {
  return (
    <g>
      <Shadow y={134} rx={40} />
      <Basketball x={100} y={92} r={32} />
      <path d="M52 22 H148 L140 36 L148 50 H52 L60 36 Z" fill={c("gold")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <Label x={100} y={44} text="50" size={20} />
      <Sparkle x={162} y={96} r={6} />
      <Sparkle x={36} y={80} r={5} fill={c("gold")} />
    </g>
  );
}

/** Triple-Double Watch — a stopwatch with three tens on its face. */
function TripleDoubleWatch() {
  return (
    <g>
      <Shadow y={136} rx={44} />
      <rect x="92" y="14" width="16" height="12" rx="2" fill={c("ink-soft")} stroke={N} strokeWidth="2" />
      <circle cx="100" cy="80" r="50" fill={c("ink")} stroke={N} strokeWidth="2.5" />
      <circle cx="100" cy="80" r="42" fill="none" stroke={c("ice")} strokeWidth="3" />
      {[[100, 56], [76, 94], [124, 94]].map(([x, y], i) => (
        <Label key={i} x={x} y={y} text="10" size={15} fill={c(["turf", "ice", "gold"][i])} />
      ))}
      <path d="M100 80 L100 62" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <Basketball x={160} y={120} r={13} />
    </g>
  );
}

/** Home Court — a house's roof over a half court. */
function HomeCourt() {
  return (
    <g>
      <Shadow y={136} rx={70} />
      <rect x="40" y="70" width="120" height="60" fill={c("gold-dim", 0.5)} stroke={N} strokeWidth="2" />
      <path d="M100 70 A26 26 0 0 1 100 122" fill="none" stroke={c("ink")} strokeWidth="2" transform="rotate(90 100 96)" />
      <rect x="84" y="70" width="32" height="34" fill="none" stroke={c("ink")} strokeWidth="2" />
      <path d="M28 74 L100 22 L172 74" fill="none" stroke={c("ice")} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28 74 L100 22 L172 74" fill="none" stroke={N} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Basketball x={100} y={58} r={12} />
    </g>
  );
}

/** Blowout — a scoreboard and a gust blowing one side away. */
function Blowout() {
  return (
    <g>
      <rect x="30" y="34" width="140" height="60" rx="6" fill={c("panel")} stroke={N} strokeWidth="2" />
      <rect x="42" y="46" width="54" height="36" rx="3" fill={c("night")} stroke={N} strokeWidth="1.5" />
      <rect x="104" y="46" width="54" height="36" rx="3" fill={c("night")} stroke={N} strokeWidth="1.5" />
      <rect x="50" y="54" width="38" height="20" rx="2" fill={c("turf")} />
      <rect x="112" y="64" width="12" height="10" rx="2" fill={c("gold")} />
      {[108, 118, 128].map((y, i) => (
        <path key={y} d={`M${20 + i * 10} ${y} Q90 ${y - 10} 160 ${y} q14 4 10 -8`} fill="none" stroke={c("ice", 0.75)} strokeWidth="3" strokeLinecap="round" />
      ))}
      <Basketball x={180} y={118} r={11} />
    </g>
  );
}

/** Iron Man — a kettlebell with a basketball for a body. */
function IronMan() {
  return (
    <g>
      <Shadow y={134} rx={44} />
      <path d="M78 64 Q78 30 100 30 Q122 30 122 64" fill="none" stroke={c("ink-soft")} strokeWidth="9" strokeLinecap="round" />
      <path d="M78 64 Q78 30 100 30 Q122 30 122 64" fill="none" stroke={N} strokeWidth="2" strokeLinecap="round" />
      <Basketball x={100} y={92} r={38} />
      <Sparkle x={156} y={44} r={6} />
      <Sparkle x={40} y={60} r={4} fill={c("gold")} />
    </g>
  );
}

/** Christmas Day — a basketball hung as an ornament, snow falling. */
function ChristmasDay() {
  return (
    <g>
      <path d="M100 6 V40" stroke={c("ink-soft")} strokeWidth="2" />
      <rect x="92" y="38" width="16" height="10" rx="2" fill={c("gold-dim")} stroke={N} strokeWidth="1.8" />
      <Basketball x={100} y={84} r={36} />
      <path d="M68 70 Q100 82 132 70" fill="none" stroke={c("turf")} strokeWidth="4" />
      {[[30, 40], [168, 30], [46, 112], [158, 104], [24, 82], [178, 70]].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 6, 5, 2, 0)} fill={c("ink")} stroke={N} strokeWidth="0.8" />
      ))}
    </g>
  );
}

/** Scoring Title — a championship belt with a ball at its centre. */
function ScoringTitle() {
  return (
    <g>
      <path d="M10 70 Q100 56 190 70 V96 Q100 82 10 96 Z" fill={c("ink-soft")} stroke={N} strokeWidth="2" />
      <path d="M100 46 L132 60 V98 L100 116 L68 98 V60 Z" fill={c("gold")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <Basketball x={100} y={80} r={18} />
      <circle cx="40" cy="82" r="5" fill={c("gold")} stroke={N} strokeWidth="1.4" />
      <circle cx="160" cy="82" r="5" fill={c("gold")} stroke={N} strokeWidth="1.4" />
      <Sparkle x={150} y={36} r={6} />
    </g>
  );
}

/** Splash Zone — a ball dropping through the net, water flying. */
function SplashZone() {
  return (
    <g>
      <Hoop x={100} y={62} s={1.2} />
      <Basketball x={100} y={52} r={14} />
      {[[60, 100, -20], [140, 100, 20], [70, 120, -10], [130, 120, 10], [100, 130, 0]].map(([x, y, d], i) => (
        <path key={i} d={`M${x} ${y} q-4 -8 0 -12 q4 4 0 12 Z`} fill={c("ice")} stroke={N} strokeWidth="1.2" transform={`rotate(${d} ${x} ${y})`} />
      ))}
    </g>
  );
}

/** Double-Double Machine — a slot machine showing 10 and 10. */
function DoubleDoubleMachine() {
  return (
    <g>
      <Shadow y={136} rx={46} />
      <rect x="50" y="26" width="100" height="104" rx="10" fill={c("ice")} stroke={N} strokeWidth="2.2" />
      <rect x="60" y="48" width="80" height="40" rx="4" fill={c("night")} stroke={N} strokeWidth="2" />
      <rect x="64" y="52" width="34" height="32" rx="3" fill={c("ink")} />
      <rect x="102" y="52" width="34" height="32" rx="3" fill={c("ink")} />
      <Label x={81} y={74} text="10" size={15} />
      <Label x={119} y={74} text="10" size={15} />
      <path d="M150 50 H166 V30" fill="none" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <circle cx="166" cy="26" r="7" fill={c("gold")} stroke={N} strokeWidth="2" />
      <Basketball x={100} y={110} r={12} />
    </g>
  );
}

/** Bench Mob — a bench full of players, one ball. */
function BenchMob() {
  return (
    <g>
      <Shadow y={134} rx={80} />
      {[44, 76, 108, 140].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={62} r="11" fill={c("gold-dim")} stroke={N} strokeWidth="1.8" />
          <rect x={x - 13} y="74" width="26" height="26" rx="6" fill={c(["ice", "turf", "ice", "turf"][i])} stroke={N} strokeWidth="1.8" />
        </g>
      ))}
      <rect x="20" y="98" width="150" height="10" rx="3" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <path d="M32 108 V128 M158 108 V128" stroke={N} strokeWidth="4" />
      <Basketball x={178} y={118} r={12} />
    </g>
  );
}

/** Position Cleanup — a broom sweeping stray labels into three bins. */
function PositionCleanup() {
  return (
    <g>
      {[["PG", 26, 58], ["SF", 56, 44], ["PF", 34, 92]].map(([t, x, y], i) => (
        <g key={i} transform={`rotate(${[-12, 8, -4][i]} ${x} ${y})`}>
          <rect x={(x as number) - 14} y={(y as number) - 10} width="28" height="18" rx="3" fill={c("ink-soft")} stroke={N} strokeWidth="1.5" />
          <Label x={x as number} y={(y as number) + 4} text={t as string} size={10} mono />
        </g>
      ))}
      {["G", "F", "C"].map((t, i) => (
        <g key={t}>
          <rect x={120 + i * 26} y="94" width="22" height="34" rx="3" fill={c(["ice", "turf", "gold"][i])} stroke={N} strokeWidth="1.8" />
          <Label x={131 + i * 26} y={116} text={t} size={13} />
        </g>
      ))}
      <path d="M120 20 L82 96" stroke={c("gold-dim")} strokeWidth="5" strokeLinecap="round" />
      <path d="M70 92 L96 104 L88 122 L60 110 Z" fill={c("gold")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

/** Road Warriors — a road running to a hoop on the horizon. */
function RoadWarriors() {
  return (
    <g>
      <path d="M86 52 L114 52 L176 140 L24 140 Z" fill={c("ink-soft", 0.6)} stroke={N} strokeWidth="2" />
      {[60, 78, 100, 124].map((y, i) => (
        <rect key={y} x={98 - i} y={y} width={4 + i * 2} height={6 + i * 3} fill={c("gold")} />
      ))}
      <Hoop x={100} y={30} s={0.55} />
      <Basketball x={46} y={110} r={14} />
      <Sparkle x={162} y={40} r={5} />
    </g>
  );
}

/** Standings — a league table, the top row lit. */
function Standings() {
  return (
    <g>
      <rect x="36" y="22" width="128" height="106" rx="6" fill={c("panel")} stroke={N} strokeWidth="2" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="44" y={30 + i * 19} width="112" height="15" rx="3" fill={i === 0 ? c("gold") : c("night", 0.7)} />
          <rect x="50" y={34 + i * 19} width={56 - i * 6} height="7" rx="2" fill={i === 0 ? N : c("ink-muted")} />
          <rect x="128" y={34 + i * 19} width="20" height="7" rx="2" fill={i === 0 ? N : c("ink-muted")} />
        </g>
      ))}
      <Basketball x={168} y={120} r={13} />
    </g>
  );
}

/** Heat Check — a basketball on fire. */
function HeatCheck() {
  return (
    <g>
      <Shadow y={134} rx={40} />
      <Flame x={100} y={76} s={1.6} outer={c("gold")} inner={c("ink")} />
      <Basketball x={100} y={92} r={30} />
      <Sparkle x={154} y={40} r={6} fill={c("gold")} />
    </g>
  );
}

/** Second Night — two moons, a ball on the second. */
function SecondNight() {
  return (
    <g>
      {[[60, 52], [140, 52]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x - 6} ${y - 24} A24 24 0 1 0 ${x + 18} ${y + 8} A18 18 0 1 1 ${x - 6} ${y - 24} Z`} fill={c(i ? "gold" : "ink-soft")} stroke={N} strokeWidth="2" />
          <Label x={x} y={y + 60} text={i ? "2" : "1"} size={18} fill={c(i ? "gold" : "ink-muted")} />
        </g>
      ))}
      <Basketball x={156} y={66} r={12} />
      <path d="M86 112 H114" stroke={c("ice")} strokeWidth="3" strokeLinecap="round" />
      <path d="M108 106 L114 112 L108 118" fill="none" stroke={c("ice")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

// ── Registry ─────────────────────────────────────────────────────

export const SPORT_SCENES = {
  "moonshot-leaders": MoonshotLeaders,
  "three-homer-games": ThreeHomerGames,
  "free-baseball": FreeBaseball,
  "biggest-crowd": BiggestCrowd,
  "strikeout-kings": StrikeoutKings,
  "under-the-lights": UnderTheLights,
  "batting-title": BattingTitle,
  "on-base-machine": OnBaseMachine,
  "ace-card": AceEra,
  "home-cooking-plate": HomeCooking,
  "speed-kills": SpeedKills,
  "two-of-a-name": TwoOfAName,
  "run-differential": RunDifferential,
  "hitting-streak": HittingStreak,
  "win-streak": WinStreak,
  "fifty-piece": FiftyPiece,
  "triple-double-watch": TripleDoubleWatch,
  "home-court": HomeCourt,
  blowout: Blowout,
  "iron-man": IronMan,
  "christmas-ornament": ChristmasDay,
  "scoring-title": ScoringTitle,
  "splash-zone": SplashZone,
  "double-double-machine": DoubleDoubleMachine,
  "bench-mob": BenchMob,
  "position-cleanup": PositionCleanup,
  "road-warriors": RoadWarriors,
  standings: Standings,
  "heat-check": HeatCheck,
  "second-night": SecondNight,
} as const;

export type SportArt = keyof typeof SPORT_SCENES;

export const SPORT_ART_TONE: Record<SportArt, Tone> = {
  "moonshot-leaders": "ice",
  "three-homer-games": "turf",
  "free-baseball": "gold",
  "biggest-crowd": "ice",
  "strikeout-kings": "gold",
  "under-the-lights": "ice",
  "batting-title": "gold",
  "on-base-machine": "ice",
  "ace-card": "turf",
  "home-cooking-plate": "gold",
  "speed-kills": "ice",
  "two-of-a-name": "turf",
  "run-differential": "turf",
  "hitting-streak": "gold",
  "win-streak": "turf",
  "fifty-piece": "gold",
  "triple-double-watch": "ice",
  "home-court": "turf",
  blowout: "ice",
  "iron-man": "gold",
  "christmas-ornament": "turf",
  "scoring-title": "gold",
  "splash-zone": "ice",
  "double-double-machine": "turf",
  "bench-mob": "ice",
  "position-cleanup": "gold",
  "road-warriors": "turf",
  standings: "gold",
  "heat-check": "gold",
  "second-night": "ice",
};
