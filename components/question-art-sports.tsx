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

// ── Batch 2 (2026-12-06) ─────────────────────────────────────────

/** Closer — a "CLOSED" sign hung on a nail, a baseball swinging on it. */
function Closer() {
  return (
    <g>
      <circle cx="100" cy="24" r="3" fill={c("ink-soft")} stroke={N} strokeWidth="1.4" />
      <path d="M100 24 L62 58 M100 24 L138 58" stroke={N} strokeWidth="2" fill="none" />
      <rect x="44" y="56" width="112" height="44" rx="6" fill={c("gold")} stroke={N} strokeWidth="2.2" />
      <Label x={100} y={85} text="CLOSED" size={19} />
      <Shadow y={134} rx={34} />
      <Baseball x={100} y={118} r={12} />
      <Sparkle x={168} y={40} r={5} />
    </g>
  );
}

/** Workhorse — a horseshoe with a baseball resting in it. */
function Workhorse() {
  return (
    <g>
      <Shadow y={134} rx={44} />
      <path
        d="M58 126 L58 72 Q58 28 100 28 Q142 28 142 72 L142 126 L120 126 L120 74 Q120 50 100 50 Q80 50 80 74 L80 126 Z"
        fill={c("ink-soft")}
        stroke={N}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {[[69, 104], [69, 82], [74, 58], [131, 104], [131, 82], [126, 58], [100, 39]].map(([x, y], i) => (
        <rect key={i} x={x - 2.5} y={y - 3} width="5" height="6" rx="1" fill={N} />
      ))}
      <Baseball x={100} y={98} r={15} />
      <path d="M22 70 H44 M18 84 H42" stroke={c("ice", 0.7)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Quality Start — a prize rosette stamped QS, ribbons hanging. */
function QualityStart() {
  return (
    <g>
      <path d="M86 84 L74 132 L88 124 L96 136 L100 90 Z" fill={c("ice")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
      <path d="M114 84 L126 132 L112 124 L104 136 L100 90 Z" fill={c("ice")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
      <path d={starPath(100, 62, 14, 40, 33, 0)} fill={c("gold")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
      <circle cx="100" cy="62" r="26" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <Label x={100} y={70} text="QS" size={22} />
      <Baseball x={160} y={110} r={11} />
      <Sparkle x={40} y={40} r={5} />
    </g>
  );
}

/** Hit for the Cycle — a bicycle riding on two baseball wheels. */
function HitForTheCycle() {
  return (
    <g>
      <Shadow y={134} rx={70} />
      <path d="M56 106 L86 70 L132 70 L144 106 M86 70 L100 106 L132 70 M100 106 L56 106" fill="none" stroke={c("turf")} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M56 106 L86 70 L132 70 L144 106 M86 70 L100 106 L132 70 M100 106 L56 106" fill="none" stroke={N} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M80 62 H96" stroke={N} strokeWidth="5" strokeLinecap="round" />
      <path d="M128 70 L124 52 L136 50" fill="none" stroke={N} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Baseball x={56} y={106} r={22} />
      <Baseball x={144} y={106} r={22} />
      <path d="M14 96 H28 M10 110 H26" stroke={c("ice", 0.7)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Marathon — a clock run long past its hours, a finish tape across it. */
function Marathon() {
  const ticks = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
  return (
    <g>
      <Shadow y={136} rx={46} />
      <circle cx="100" cy="72" r="48" fill={c("ink")} stroke={N} strokeWidth="2.4" />
      {ticks.map((a, i) => (
        <path key={i} d={`M${r1(100 + 40 * Math.sin(a))} ${r1(72 - 40 * Math.cos(a))} L${r1(100 + 46 * Math.sin(a))} ${r1(72 - 46 * Math.cos(a))}`} stroke={N} strokeWidth="2" />
      ))}
      <path d="M100 72 L100 34 M100 72 L134 82" stroke={N} strokeWidth="4" strokeLinecap="round" />
      <circle cx="100" cy="72" r="4" fill={c("gold")} stroke={N} strokeWidth="1.5" />
      <path d="M14 112 Q100 96 186 112" fill="none" stroke={c("gold")} strokeWidth="7" strokeLinecap="round" />
      <path d="M14 112 Q100 96 186 112" fill="none" stroke={N} strokeWidth="1.2" strokeDasharray="8 6" />
      <Baseball x={164} y={34} r={11} />
    </g>
  );
}

/** Pitch Clock — a stopwatch with a baseball for its face. */
function PitchClock() {
  return (
    <g>
      <Shadow y={136} rx={42} />
      <rect x="92" y="14" width="16" height="12" rx="2" fill={c("ink-soft")} stroke={N} strokeWidth="2" />
      <path d="M134 34 L144 24" stroke={N} strokeWidth="5" strokeLinecap="round" />
      <circle cx="100" cy="78" r="50" fill={c("ice")} stroke={N} strokeWidth="2.4" />
      <Baseball x={100} y={78} r={38} />
      <path d="M100 78 L100 50" stroke={c("gold")} strokeWidth="5" strokeLinecap="round" />
      <path d="M100 78 L100 50" stroke={N} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="100" cy="78" r="4" fill={N} />
    </g>
  );
}

/** Shutout — a scoreboard zero locked shut with a padlock. */
function Shutout() {
  return (
    <g>
      <rect x="40" y="22" width="120" height="96" rx="8" fill={c("panel")} stroke={N} strokeWidth="2.2" />
      <text x="100" y="98" textAnchor="middle" fontSize="80" fontWeight="900" fill={c("gold")} stroke={N} strokeWidth="2.5" fontFamily={SANS}>
        0
      </text>
      <path d="M134 98 V86 Q134 72 148 72 Q162 72 162 86 V98" fill="none" stroke={N} strokeWidth="5" />
      <path d="M134 98 V86 Q134 72 148 72 Q162 72 162 86 V98" fill="none" stroke={c("ink-soft")} strokeWidth="2.5" />
      <rect x="126" y="96" width="44" height="34" rx="5" fill={c("ice")} stroke={N} strokeWidth="2.2" />
      <circle cx="148" cy="110" r="4" fill={N} />
      <path d="M148 112 V120" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <Baseball x={44} y={124} r={11} />
    </g>
  );
}

/** Plate Discipline — an eye watching a pitch sail outside the strike zone. */
function PlateDiscipline() {
  return (
    <g>
      <rect x="70" y="30" width="60" height="76" fill="none" stroke={c("ink", 0.85)} strokeWidth="2.5" strokeDasharray="6 5" />
      <path d="M100 30 V106 M70 55 H130 M70 80 H130" stroke={c("ink", 0.35)} strokeWidth="1.2" />
      <Baseball x={156} y={44} r={13} />
      <path d="M142 54 L132 62" stroke={c("ice", 0.7)} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M18 112 Q42 92 66 112 Q42 132 18 112 Z" fill={c("ink")} stroke={N} strokeWidth="2.2" />
      <circle cx="42" cy="112" r="9" fill={c("ice")} stroke={N} strokeWidth="1.8" />
      <circle cx="44" cy="110" r="4" fill={N} />
      <path d="M78 128 H122 V136 L100 146 L78 136 Z" fill={c("ink")} stroke={N} strokeWidth="2" />
    </g>
  );
}

/** Raw Power — a lightning bolt striking a baseball. */
function RawPower() {
  return (
    <g>
      <Shadow y={136} rx={36} />
      <path d={starPath(104, 98, 10, 36, 22, 0)} fill={c("gold", 0.35)} />
      <path d="M92 10 L64 64 L90 64 L74 104 L124 44 L98 44 L118 10 Z" fill={c("gold")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <Baseball x={104} y={104} r={20} />
      <Sparkle x={150} y={70} r={7} fill={c("ice")} />
      <Sparkle x={52} y={118} r={5} />
    </g>
  );
}

/** Dog Days — a dog in sunglasses under a blazing summer sun. */
function DogDays() {
  return (
    <g>
      <circle cx="158" cy="36" r="18" fill={c("gold")} stroke={N} strokeWidth="2" />
      {Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).map((a, i) => (
        <path key={i} d={`M${r1(158 + 24 * Math.cos(a))} ${r1(36 + 24 * Math.sin(a))} L${r1(158 + 32 * Math.cos(a))} ${r1(36 + 32 * Math.sin(a))}`} stroke={c("gold")} strokeWidth="3" strokeLinecap="round" />
      ))}
      <Shadow x={84} y={136} rx={44} />
      <path d="M50 62 Q36 66 38 100 Q50 104 58 86 Z" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <path d="M118 62 Q132 66 130 100 Q118 104 110 86 Z" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <ellipse cx="84" cy="88" rx="36" ry="40" fill={c("ink")} stroke={N} strokeWidth="2.2" />
      <ellipse cx="84" cy="110" rx="18" ry="13" fill={c("ink-soft")} stroke={N} strokeWidth="1.8" />
      <ellipse cx="84" cy="102" rx="7" ry="5" fill={N} />
      <path d="M78 118 Q84 124 90 118" fill="none" stroke={N} strokeWidth="2" strokeLinecap="round" />
      <path d="M86 122 Q88 132 82 132 Q78 130 82 122 Z" fill={c("ice")} stroke={N} strokeWidth="1.4" />
      <rect x="56" y="74" width="24" height="14" rx="5" fill={N} />
      <rect x="88" y="74" width="24" height="14" rx="5" fill={N} />
      <path d="M80 80 H88" stroke={N} strokeWidth="3" />
      <Baseball x={150} y={116} r={12} />
    </g>
  );
}

/** Team Slugger — one bat standing on top of a club pennant. */
function TeamSlugger() {
  return (
    <g>
      <Shadow y={136} rx={60} />
      <path d="M28 40 L28 132" stroke={N} strokeWidth="4" strokeLinecap="round" />
      <path d="M30 42 L172 70 L30 98 Z" fill={c("turf")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M30 56 L120 70 L30 84" fill="none" stroke={c("ink", 0.6)} strokeWidth="2" />
      <Bat x={92} y={128} deg={-72} len={84} />
      <path d={starPath(146, 34, 5, 13, 6, -90)} fill={c("gold")} stroke={N} strokeWidth="1.8" strokeLinejoin="round" />
      <Baseball x={160} y={116} r={11} />
    </g>
  );
}

/** Rim Protector — a shield standing guard in front of the hoop. */
function RimProtector() {
  return (
    <g>
      <Hoop x={100} y={50} s={1.1} />
      <path d="M46 70 H96 V96 Q96 124 71 134 Q46 124 46 96 Z" fill={c("ice")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M71 78 V126 M52 98 H90" stroke={c("ink", 0.7)} strokeWidth="2.5" />
      <Basketball x={144} y={104} r={15} />
      <path d="M128 92 L112 78" stroke={c("gold", 0.8)} strokeWidth="3" strokeLinecap="round" />
      <path d="M120 98 L104 90" stroke={c("gold", 0.6)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Pickpocket — a basketball being slipped out of a jeans back pocket. */
function Pickpocket() {
  return (
    <g>
      <rect x="20" y="20" width="160" height="116" rx="6" fill={c("ice", 0.55)} stroke={N} strokeWidth="2" />
      <path d="M52 62 H148 V112 L100 134 L52 112 Z" fill={c("ice")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M58 68 H142 V108 L100 127 L58 108 Z" fill="none" stroke={c("gold")} strokeWidth="1.8" strokeDasharray="4 3" />
      <path d="M68 86 L100 98 L132 86" fill="none" stroke={c("gold")} strokeWidth="1.8" strokeDasharray="4 3" />
      {[[56, 66], [144, 66]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill={c("gold-dim")} stroke={N} strokeWidth="1" />
      ))}
      <Basketball x={100} y={54} r={22} />
      <path d="M148 46 Q164 30 156 14" fill="none" stroke={c("gold")} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M150 20 L156 12 L162 21" fill="none" stroke={c("gold")} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Dime Night — a dime under the moon, a basketball spinning beside it. */
function DimeNight() {
  return (
    <g>
      <path d="M34 22 A16 16 0 1 0 50 42 A12 12 0 1 1 34 22 Z" fill={c("gold")} stroke={N} strokeWidth="1.8" />
      <Sparkle x={70} y={24} r={4} />
      <Sparkle x={168} y={30} r={5} />
      <Shadow x={86} y={136} rx={40} />
      <circle cx="86" cy="86" r="40" fill={c("ink-soft")} stroke={N} strokeWidth="2.4" />
      <circle cx="86" cy="86" r="31" fill="none" stroke={N} strokeWidth="1.5" strokeDasharray="2 4" />
      <Label x={86} y={96} text="10¢" size={26} />
      <Basketball x={150} y={102} r={18} />
    </g>
  );
}

/** Shootout — two hoops facing off, a ball flying at each. */
function Shootout() {
  return (
    <g>
      <g transform="rotate(-90 34 70)">
        <Hoop x={34} y={70} s={0.8} />
      </g>
      <g transform="rotate(90 166 70)">
        <Hoop x={166} y={70} s={0.8} />
      </g>
      <path d="M100 100 Q76 40 56 66" fill="none" stroke={c("ice", 0.7)} strokeWidth="2.5" strokeDasharray="5 5" />
      <path d="M100 100 Q124 40 144 66" fill="none" stroke={c("gold", 0.8)} strokeWidth="2.5" strokeDasharray="5 5" />
      <Basketball x={62} y={58} r={12} />
      <Basketball x={138} y={58} r={12} />
      <Flame x={100} y={134} s={0.6} outer={c("gold")} inner={c("ink")} />
    </g>
  );
}

/** Charity Stripe — a ball wrapped like a gift, sitting on the line. */
function CharityStripe() {
  return (
    <g>
      <path d="M10 120 H190" stroke={c("ink")} strokeWidth="8" />
      <path d="M10 120 H190" stroke={N} strokeWidth="1.2" />
      <Basketball x={100} y={82} r={34} />
      <path d="M100 48 V116 M66 82 H134" stroke={c("ice")} strokeWidth="7" />
      <path d="M100 48 V116 M66 82 H134" stroke={N} strokeWidth="1" />
      <path d="M100 48 Q82 28 78 42 Q76 52 100 48 Q118 28 122 42 Q124 52 100 48 Z" fill={c("ice")} stroke={N} strokeWidth="1.8" />
      <path d={starPath(160, 40, 5, 10, 4, -90)} fill={c("gold")} stroke={N} strokeWidth="1.4" />
    </g>
  );
}

/** Forty Burger — a burger with a 40 flag stuck in its bun. */
function FortyBurger() {
  return (
    <g>
      <Shadow y={134} rx={54} />
      <path d="M52 114 H148 Q148 128 132 128 H68 Q52 128 52 114 Z" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <rect x="48" y="98" width="104" height="16" rx="8" fill={N} stroke={c("ink-muted", 0.7)} strokeWidth="1.8" />
      <path d="M50 96 H150 L146 102 H130 L124 110 L118 102 H90 L84 109 L78 102 H54 Z" fill={c("gold")} stroke={N} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M46 94 Q54 86 62 94 T78 94 T94 94 T110 94 T126 94 T142 94 T156 94 L152 99 H50 Z" fill={c("turf")} stroke={N} strokeWidth="1.6" />
      <path d="M50 92 Q50 52 100 52 Q150 52 150 92 Z" fill={c("gold-dim")} stroke={N} strokeWidth="2.2" />
      <path d="M100 52 V14" stroke={N} strokeWidth="2.5" />
      <path d="M100 14 H134 L128 24 L134 34 H100 Z" fill={c("ice")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
      <Label x={115} y={29} text="40" size={12} />
      <Basketball x={164} y={60} r={12} />
    </g>
  );
}

/** True Shooting — a basketball dead centre of a target. */
function TrueShooting() {
  return (
    <g>
      <Shadow y={136} rx={46} />
      {[52, 40, 28].map((r, i) => (
        <circle key={r} cx="100" cy="76" r={r} fill={c(["ink", "ice", "ink"][i])} stroke={N} strokeWidth="2.2" />
      ))}
      <Basketball x={100} y={76} r={17} />
      <path d="M170 22 L120 60" stroke={N} strokeWidth="3" strokeLinecap="round" />
      <path d="M170 22 L176 12 M170 22 L180 24" stroke={c("gold")} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Plus-Minus — a big plus and a smaller minus on a scale's two pans. */
function PlusMinus() {
  return (
    <g>
      <Shadow y={136} rx={50} />
      <path d="M100 30 V124 M80 124 H120" stroke={N} strokeWidth="4" strokeLinecap="round" />
      <path d="M40 56 L160 40" stroke={N} strokeWidth="4" strokeLinecap="round" />
      <path d="M40 56 L28 84 M40 56 L56 84 M160 40 L144 68 M160 40 L176 68" stroke={N} strokeWidth="1.6" />
      <path d="M24 84 H60 Q56 96 42 96 Q28 96 24 84 Z" fill={c("turf")} stroke={N} strokeWidth="2" />
      <path d="M140 68 H180 Q176 80 160 80 Q144 80 140 68 Z" fill={c("ink-soft")} stroke={N} strokeWidth="2" />
      <path d="M42 66 V82 M34 74 H50" stroke={c("gold")} strokeWidth="5" strokeLinecap="round" />
      <path d="M152 60 H168" stroke={c("ice")} strokeWidth="5" strokeLinecap="round" />
      <Basketball x={100} y={26} r={12} />
    </g>
  );
}

/** Ball Security — a basketball with a padlock through it. */
function BallSecurity() {
  return (
    <g>
      <Shadow y={136} rx={44} />
      <Basketball x={86} y={74} r={42} />
      <path d="M124 98 V82 Q124 66 140 66 Q156 66 156 82 V98" fill="none" stroke={N} strokeWidth="6" />
      <path d="M124 98 V82 Q124 66 140 66 Q156 66 156 82 V98" fill="none" stroke={c("ink-soft")} strokeWidth="3" />
      <rect x="116" y="96" width="48" height="36" rx="5" fill={c("turf")} stroke={N} strokeWidth="2.2" />
      <circle cx="140" cy="110" r="4" fill={N} />
      <path d="M140 112 V122" stroke={N} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Sixth Man — the bench, five seats empty and a lit ball waiting in the sixth. */
function SixthMan() {
  return (
    <g>
      <Shadow y={134} rx={80} />
      <rect x="16" y="94" width="168" height="12" rx="3" fill={c("gold-dim")} stroke={N} strokeWidth="2" />
      <path d="M26 106 V128 M174 106 V128 M100 106 V128" stroke={N} strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={22 + i * 26} y="82" width="20" height="10" rx="2" fill={c("ink-soft", 0.6)} stroke={N} strokeWidth="1.2" />
      ))}
      <circle cx="162" cy="76" r="26" fill={c("gold", 0.25)} />
      <Basketball x={162} y={76} r={16} />
      <rect x="138" y="22" width="48" height="24" rx="5" fill={c("ice")} stroke={N} strokeWidth="2" />
      <Label x={162} y={39} text="6th" size={14} />
    </g>
  );
}

/** Franchise Player — the key to the city, its bow a basketball. */
function FranchisePlayer() {
  return (
    <g>
      <Shadow y={134} rx={60} />
      <g transform="rotate(-20 100 76)">
        <rect x="70" y="70" width="104" height="14" rx="4" fill={c("gold")} stroke={N} strokeWidth="2.2" />
        <path d="M146 84 V100 H156 V84 M162 84 V96 H172 V84" fill={c("gold")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="54" cy="77" r="30" fill={c("gold")} stroke={N} strokeWidth="2.4" />
        <Basketball x={54} y={77} r={20} />
      </g>
      <Sparkle x={150} y={28} r={7} />
      <Sparkle x={30} y={124} r={5} fill={c("ice")} />
    </g>
  );
}

/** Hot Five — five flames in a row, the middle one tallest. */
function HotFive() {
  const flames: [number, number][] = [[28, 0.7], [64, 0.85], [100, 1.05], [136, 0.85], [172, 0.7]];
  return (
    <g>
      <Shadow y={134} rx={84} />
      {flames.map(([x, s]) => (
        <Flame key={x} x={x} y={126} s={s} outer={c("gold")} inner={c("ink")} />
      ))}
      <Basketball x={100} y={30} r={14} />
    </g>
  );
}

// ── Third batch (2026-12-09) ─────────────────────────────────────

/** Cold Open — a baseball in falling snow beside a thermometer near the bottom. */
function ColdOpen() {
  return (
    <g>
      {[[30, 26], [64, 16], [128, 22], [170, 40], [46, 60], [180, 82]].map(([x, y], i) => (
        <path key={i} d={`M${x - 5} ${y} H${x + 5} M${x} ${y - 5} V${y + 5} M${x - 3.5} ${y - 3.5} L${x + 3.5} ${y + 3.5} M${x - 3.5} ${y + 3.5} L${x + 3.5} ${y - 3.5}`} stroke={c("ink", 0.85)} strokeWidth="1.6" strokeLinecap="round" />
      ))}
      <Shadow x={86} y={134} rx={40} />
      <Baseball x={86} y={92} r={34} />
      <rect x="146" y="38" width="16" height="78" rx="8" fill={c("panel")} stroke={N} strokeWidth="2" />
      <rect x="151" y="98" width="6" height="14" rx="3" fill={c("ice")} />
      <circle cx="154" cy="122" r="11" fill={c("ice")} stroke={N} strokeWidth="2" />
      {[52, 66, 80].map((y) => (
        <path key={y} d={`M162 ${y} H168`} stroke={N} strokeWidth="1.5" />
      ))}
    </g>
  );
}

/** Golden Sombrero — a wide gold hat with four Ks on its band. */
function GoldenSombrero() {
  return (
    <g>
      <Shadow y={128} rx={80} />
      <ellipse cx="100" cy="104" rx="84" ry="20" fill={c("gold")} stroke={N} strokeWidth="2.4" />
      <ellipse cx="100" cy="100" rx="60" ry="11" fill={c("gold-dim")} stroke={N} strokeWidth="1.4" />
      <path d="M62 100 Q66 40 100 34 Q134 40 138 100 Z" fill={c("gold")} stroke={N} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M65 84 Q100 92 135 84 L137 98 Q100 106 63 98 Z" fill={c("ice")} stroke={N} strokeWidth="1.8" strokeLinejoin="round" />
      <Label x={100} y={98} text="K K K K" size={11} />
      <Sparkle x={36} y={50} r={5} />
      <Sparkle x={166} y={44} r={4} />
    </g>
  );
}

/** One-Run Wins — a final line score decided by one run, with a +1 badge. */
function OneRunWins() {
  return (
    <g>
      <rect x="24" y="34" width="152" height="80" rx="6" fill={c("panel")} stroke={N} strokeWidth="2.2" />
      <Label x={100} y={52} text="FINAL" size={11} fill={c("ink-soft")} mono />
      {[[62, "AWAY", "3"], [100, "", "–"], [138, "HOME", "4"]].map(([x, t, n], i) => (
        <g key={i}>
          {t && <Label x={Number(x)} y={70} text={String(t)} size={9} fill={c("ink-soft")} mono />}
          <Label x={Number(x)} y={100} text={String(n)} size={28} fill={c("ink")} mono />
        </g>
      ))}
      <circle cx="166" cy="34" r="17" fill={c("gold")} stroke={N} strokeWidth="2.2" />
      <Label x={166} y={39} text="+1" size={13} />
      <Baseball x={34} y={118} r={12} />
    </g>
  );
}

/** Leadoff Spark — a lineup card with the first slot lit and a spark off it. */
function LeadoffSpark() {
  return (
    <g>
      <rect x="44" y="16" width="96" height="120" rx="5" fill={c("ink")} stroke={N} strokeWidth="2.2" />
      <rect x="50" y="24" width="84" height="16" rx="3" fill={c("gold")} stroke={N} strokeWidth="1.6" />
      <Label x={60} y={36} text="1" size={11} mono />
      <path d="M70 32 H124" stroke={N} strokeWidth="2.5" strokeLinecap="round" />
      {[52, 66, 80, 94, 108, 122].map((y, i) => (
        <g key={y}>
          <Label x={60} y={y + 4} text={String(i + 2)} size={9} fill={c("night", 0.6)} mono />
          <path d={`M70 ${y} H${118 - (i % 3) * 8}`} stroke={c("night", 0.35)} strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <Sparkle x={152} y={30} r={9} />
      <path d="M138 30 L146 30 M150 18 L148 24 M150 42 L148 36" stroke={c("gold")} strokeWidth="2.4" strokeLinecap="round" />
      <Bat x={150} y={128} deg={-70} len={60} />
    </g>
  );
}

/** Perfect From Deep — a ball dropping through the net from beyond the arc, every shot ticked. */
function PerfectFromDeep() {
  return (
    <g>
      <rect x="8" y="100" width="184" height="40" fill={c("gold-dim", 0.5)} stroke={N} strokeWidth="2" />
      <path d="M30 140 Q100 82 170 140" fill="none" stroke={c("ink")} strokeWidth="2.5" />
      <Hoop x={100} y={44} s={0.9} />
      <path d="M38 112 Q60 10 96 40" fill="none" stroke={c("ice", 0.7)} strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
      <Basketball x={100} y={60} r={9} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M${136 + (i % 3) * 16} ${16 + Math.floor(i / 3) * 16} l4 5 l8 -9`} fill="none" stroke={c("turf")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  );
}

/** Glass Cleaner — a squeegee wiping the backboard clean, the rebound coming off it. */
function GlassCleaner() {
  return (
    <g>
      <rect x="40" y="18" width="120" height="76" rx="4" fill={c("ice", 0.3)} stroke={N} strokeWidth="2.4" />
      <path d="M48 26 L72 26 L48 50 Z" fill={c("ink", 0.35)} />
      <path d="M118 30 L150 30 L150 62 Z" fill={c("ink", 0.2)} />
      <rect x="82" y="50" width="36" height="26" fill="none" stroke={c("ink-soft")} strokeWidth="2" />
      <ellipse cx="100" cy="98" rx="20" ry="5" fill="none" stroke={c("gold")} strokeWidth="3" />
      <g transform="rotate(-24 136 52)">
        <rect x="112" y="46" width="48" height="9" rx="2" fill={c("turf")} stroke={N} strokeWidth="1.8" />
        <rect x="132" y="55" width="7" height="40" rx="3" fill={c("gold-dim")} stroke={N} strokeWidth="1.6" />
      </g>
      <Sparkle x={60} y={70} r={5} />
      <Basketball x={46} y={118} r={16} />
      <path d="M64 108 L78 98" stroke={c("gold", 0.8)} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/** Overtime — the game clock reset to five minutes with OT lit. */
function Overtime() {
  return (
    <g>
      <rect x="26" y="30" width="148" height="84" rx="8" fill={c("panel")} stroke={N} strokeWidth="2.4" />
      <rect x="36" y="42" width="128" height="40" rx="4" fill={c("night")} stroke={N} strokeWidth="1.6" />
      <Label x={100} y={72} text="5:00" size={28} fill={c("gold")} mono />
      <rect x="76" y="88" width="48" height="18" rx="4" fill={c("ice")} stroke={N} strokeWidth="1.8" />
      <Label x={100} y={101} text="OT" size={12} mono />
      <path d="M40 30 V20 M160 30 V20" stroke={N} strokeWidth="2.4" />
      <Basketball x={168} y={120} r={14} />
    </g>
  );
}

/** Balanced Attack — a balance scale holding basketballs level on both pans. */
function BalancedAttack() {
  return (
    <g>
      <Shadow y={136} rx={50} />
      <path d="M100 30 V128 M76 130 H124" stroke={N} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M100 30 V128" stroke={c("gold-dim")} strokeWidth="2" />
      <path d="M36 40 H164" stroke={N} strokeWidth="4" strokeLinecap="round" />
      <path d="M36 40 H164" stroke={c("gold")} strokeWidth="2" strokeLinecap="round" />
      <circle cx="100" cy="30" r="6" fill={c("gold")} stroke={N} strokeWidth="2" />
      {[50, 150].map((x) => (
        <g key={x}>
          <path d={`M${x - 14} 40 L${x - 28} 92 M${x + 14} 40 L${x + 28} 92 M${x} 40 V86`} stroke={c("ink-soft")} strokeWidth="1.4" />
          <path d={`M${x - 34} 92 H${x + 34} Q${x + 30} 108 ${x} 108 Q${x - 30} 108 ${x - 34} 92 Z`} fill={c("panel")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
          <Basketball x={x - 13} y={82} r={10} />
          <Basketball x={x + 13} y={82} r={10} />
        </g>
      ))}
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
  closer: Closer,
  workhorse: Workhorse,
  "quality-start": QualityStart,
  "hit-for-the-cycle": HitForTheCycle,
  marathon: Marathon,
  "pitch-clock": PitchClock,
  shutout: Shutout,
  "plate-discipline": PlateDiscipline,
  "raw-power": RawPower,
  "dog-days": DogDays,
  "team-slugger": TeamSlugger,
  "rim-protector": RimProtector,
  pickpocket: Pickpocket,
  "dime-night": DimeNight,
  shootout: Shootout,
  "charity-stripe": CharityStripe,
  "forty-burger": FortyBurger,
  "true-shooting": TrueShooting,
  "plus-minus": PlusMinus,
  "ball-security": BallSecurity,
  "sixth-man": SixthMan,
  "franchise-player": FranchisePlayer,
  "hot-five": HotFive,
  "cold-open": ColdOpen,
  "golden-sombrero": GoldenSombrero,
  "one-run-wins": OneRunWins,
  "leadoff-spark": LeadoffSpark,
  "perfect-from-deep": PerfectFromDeep,
  "glass-cleaner": GlassCleaner,
  overtime: Overtime,
  "balanced-attack": BalancedAttack,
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
  closer: "gold",
  workhorse: "ice",
  "quality-start": "gold",
  "hit-for-the-cycle": "turf",
  marathon: "ice",
  "pitch-clock": "ice",
  shutout: "gold",
  "plate-discipline": "turf",
  "raw-power": "gold",
  "dog-days": "gold",
  "team-slugger": "turf",
  "rim-protector": "ice",
  pickpocket: "turf",
  "dime-night": "ice",
  shootout: "gold",
  "charity-stripe": "turf",
  "forty-burger": "gold",
  "true-shooting": "ice",
  "plus-minus": "turf",
  "ball-security": "turf",
  "sixth-man": "ice",
  "franchise-player": "gold",
  "hot-five": "gold",
  "cold-open": "ice",
  "golden-sombrero": "gold",
  "one-run-wins": "turf",
  "leadoff-spark": "gold",
  "perfect-from-deep": "turf",
  "glass-cleaner": "ice",
  overtime: "ice",
  "balanced-attack": "gold",
};
