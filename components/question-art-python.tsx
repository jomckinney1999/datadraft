/**
 * Card art for the core-Python questions (2026-12-07), the function-graded
 * set in lib/questions-python.ts. Same kit and rule as
 * components/question-art.tsx: the picture is what the title literally
 * says, drawn rather than photographed, no real player, team, number or
 * logo, every colour a token, and nothing that gives away an answer.
 */

import { Flame, Football, MONO, MiniHelmet, N, Shadow, Sparkle, c, type Tone } from "@/components/art-kit";
import type { PythonArt } from "@/lib/questions-python";

/** A rounded card with a night outline, the shared sticker base. */
function Card({ x, y, w, h, fill = c("panel"), rx = 6 }: { x: number; y: number; w: number; h: number; fill?: string; rx?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={N} strokeWidth="2.2" />;
}

function Label({ x, y, t, size = 10, fill = c("ink"), anchor = "middle" }: { x: number; y: number; t: string; size?: number; fill?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight="900" fill={fill} fontFamily={MONO}>
      {t}
    </text>
  );
}

/** Top Scorer — a leaderboard with a crown on the top row. */
function TopScorer() {
  return (
    <g>
      <Shadow y={134} rx={60} />
      <Card x={50} y={42} w={100} h={84} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="60" y={52 + i * 24} width={80 - i * 16} height="16" rx="3" fill={i === 0 ? c("gold") : c("ink-muted", 0.6)} stroke={N} strokeWidth="1.6" />
        </g>
      ))}
      <path d="M118 30 L124 40 L132 28 L140 40 L146 30 L144 46 H120 Z" fill={c("gold")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
      <Sparkle x={160} y={30} r={6} fill={c("gold")} />
    </g>
  );
}

/** Longest Gain — a strip of field and one long arrow measured end to end. */
function LongestGain() {
  return (
    <g>
      <Shadow y={132} rx={86} />
      <rect x="12" y="70" width="176" height="46" rx="3" fill={c("turf", 0.35)} stroke={N} strokeWidth="2" />
      {[44, 78, 112, 146].map((x) => (
        <path key={x} d={`M${x} 70 V116`} stroke={c("ink", 0.55)} strokeWidth="2" />
      ))}
      <Football x={30} y={93} rx={10} rot={0} />
      <path d="M44 93 H164" stroke={c("gold")} strokeWidth="4" strokeLinecap="round" />
      <path d="M156 85 L168 93 L156 101" fill="none" stroke={c("gold")} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 56 H168 M30 50 V62 M168 50 V62" stroke={c("ink")} strokeWidth="2" strokeLinecap="round" />
      <Label x={99} y={46} t="LONGEST" size={10} />
    </g>
  );
}

/** Roster Count — a clipboard with tally marks against each position. */
function RosterCount() {
  return (
    <g>
      <Shadow y={136} rx={52} />
      <Card x={56} y={28} w={88} h={104} fill={c("ink")} />
      <rect x="84" y="22" width="32" height="12" rx="3" fill={c("ink-muted")} stroke={N} strokeWidth="2" />
      {["QB", "RB", "WR"].map((p, i) => (
        <g key={p}>
          <Label x={66} y={60 + i * 26} t={p} size={11} fill={N} anchor="start" />
          {Array.from({ length: i + 1 + (i === 2 ? 1 : 0) }, (_, k) => (
            <path key={k} d={`M${94 + k * 8} ${48 + i * 26} V${62 + i * 26}`} stroke={c("turf-dim")} strokeWidth="3" strokeLinecap="round" />
          ))}
        </g>
      ))}
    </g>
  );
}

/** Two Players, One Number — two jerseys wearing the same mark, an equals sign between. */
function OneNumber() {
  const Shirt = ({ x, fill }: { x: number; fill: string }) => (
    <g>
      <path
        d={`M${x - 26} ${54} L${x - 12} ${44} H${x + 12} L${x + 26} ${54} L${x + 20} ${70} L${x + 14} ${66} V${118} H${x - 14} V${66} L${x - 20} ${70} Z`}
        fill={fill}
        stroke={N}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <Label x={x} y={96} t="##" size={18} fill={N} />
    </g>
  );
  return (
    <g>
      <Shadow y={130} rx={80} />
      <Shirt x={54} fill={c("ice")} />
      <Shirt x={146} fill={c("turf")} />
      <path d="M90 78 H110 M90 88 H110" stroke={c("gold")} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

/** Completion Percentage — a ring gauge with a % in it, and a ball on its way in. */
function CompletionPct() {
  return (
    <g>
      <Shadow y={134} rx={54} />
      <circle cx="100" cy="80" r="40" fill={c("panel")} stroke={N} strokeWidth="2.2" />
      <circle cx="100" cy="80" r="30" fill="none" stroke={c("ink-muted", 0.5)} strokeWidth="9" />
      <path d="M100 50 A30 30 0 1 1 74 95" fill="none" stroke={c("turf")} strokeWidth="9" strokeLinecap="round" />
      <Label x={100} y={88} t="%" size={24} />
      <Football x={162} y={38} rx={11} rot={-30} />
      <path d="M150 46 Q140 54 134 58" stroke={c("ice")} strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** Box Score Name — a box-score line reading initial, dot, surname. */
function BoxScoreName() {
  return (
    <g>
      <Shadow y={132} rx={76} />
      <Card x={22} y={40} w={156} h={84} fill={c("ink")} />
      <rect x="22" y="40" width="156" height="18" rx="6" fill={c("ice")} stroke={N} strokeWidth="2.2" />
      <Label x={100} y={53} t="BOX SCORE" size={10} fill={N} />
      <Label x={34} y={84} t="F.LAST" size={16} fill={N} anchor="start" />
      {[0, 1].map((i) => (
        <rect key={i} x="34" y={94 + i * 12} width={110 - i * 30} height="6" rx="3" fill={c("ink-muted", 0.6)} />
      ))}
    </g>
  );
}

/** Wins in a Row — a row of result tiles, the longest run of Ws bracketed. */
function WinsInARow() {
  const row = ["W", "L", "W", "W", "W", "L"];
  return (
    <g>
      <Shadow y={128} rx={86} />
      {row.map((r, i) => (
        <g key={i}>
          <rect x={16 + i * 29} y="72" width="24" height="30" rx="4" fill={r === "W" ? c("turf") : c("ink-muted", 0.5)} stroke={N} strokeWidth="2" />
          <Label x={28 + i * 29} y={93} t={r} size={14} fill={N} />
        </g>
      ))}
      <path d="M74 62 V54 H158 V62" fill="none" stroke={c("gold")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Flame x={116} y={50} s={0.42} outer={c("gold")} inner={c("ink")} />
    </g>
  );
}

/** Standings from Scratch — a blank standings board being filled in with a pencil. */
function StandingsScratch() {
  return (
    <g>
      <Shadow y={134} rx={70} />
      <Card x={36} y={30} w={116} h={98} fill={c("ink")} />
      <Label x={94} y={46} t="W   L" size={10} fill={N} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M46 ${58 + i * 17} H142`} stroke={c("ink-muted", 0.6)} strokeWidth="1.6" />
          {i < 2 && <rect x="48" y={61 + i * 17} width={36 - i * 8} height="8" rx="2" fill={c("ice-dim")} />}
        </g>
      ))}
      <g transform="rotate(35 150 90)">
        <rect x="140" y="50" width="12" height="56" rx="2" fill={c("gold")} stroke={N} strokeWidth="2" />
        <path d="M140 106 L146 120 L152 106 Z" fill={c("ink")} stroke={N} strokeWidth="2" strokeLinejoin="round" />
      </g>
    </g>
  );
}

/** Salary Cap Pair — two stacks of coins that together reach the cap line. */
function CapPair() {
  const Stack = ({ x, n }: { x: number; n: number }) => (
    <g>
      {Array.from({ length: n }, (_, k) => (
        <ellipse key={k} cx={x} cy={112 - k * 9} rx="18" ry="6" fill={c("gold")} stroke={N} strokeWidth="1.8" />
      ))}
    </g>
  );
  return (
    <g>
      <Shadow y={124} rx={70} />
      <Stack x={70} n={4} />
      <Stack x={130} n={3} />
      <Label x={100} y={98} t="+" size={20} />
      <path d="M30 40 H170" stroke={c("ice")} strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round" />
      <Label x={100} y={34} t="CAP" size={11} fill={c("ice")} />
    </g>
  );
}

/** Hot Stretch — bars by game, a bracket over the hottest run of them, on fire. */
function HotStretch() {
  const h = [22, 30, 48, 56, 34, 18];
  return (
    <g>
      <Shadow y={128} rx={84} />
      {h.map((v, i) => (
        <rect key={i} x={22 + i * 27} y={120 - v} width="20" height={v} rx="2" fill={i === 2 || i === 3 ? c("gold") : c("ice-dim")} stroke={N} strokeWidth="1.8" />
      ))}
      <path d="M74 56 V48 H122 V56" fill="none" stroke={c("gold")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Flame x={98} y={44} s={0.4} outer={c("gold")} inner={c("ink")} />
    </g>
  );
}

/** Under the Cap — a limbo bar labelled CAP, two bars ducking under it, pointers from each end. */
function UnderTheCap() {
  return (
    <g>
      <Shadow y={128} rx={84} />
      <path d="M30 48 H170" stroke={c("gold")} strokeWidth="5" strokeLinecap="round" />
      <path d="M30 48 V120 M170 48 V120" stroke={N} strokeWidth="3" />
      <Label x={100} y={40} t="CAP" size={11} fill={c("gold")} />
      {[18, 30, 44, 58, 70].map((v, i) => (
        <rect key={i} x={46 + i * 23} y={120 - v} width="16" height={v} rx="2" fill={i === 0 || i === 3 ? c("turf") : c("ink-muted", 0.5)} stroke={N} strokeWidth="1.8" />
      ))}
      <path d="M48 134 H62 M58 130 L62 134 L58 138" stroke={c("ice")} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M154 134 H140 M144 130 L140 134 L144 138" stroke={c("ice")} strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </g>
  );
}

/** The Undo Button — a big round button with an undo arrow on it. */
function UndoButton() {
  return (
    <g>
      <Shadow y={128} rx={50} />
      <ellipse cx="100" cy="104" rx="46" ry="16" fill={c("panel")} stroke={N} strokeWidth="2.2" />
      <path d="M58 96 V84 A42 14 0 0 1 142 84 V96" fill={c("gold-dim")} stroke={N} strokeWidth="2.2" />
      <ellipse cx="100" cy="84" rx="42" ry="14" fill={c("gold")} stroke={N} strokeWidth="2.2" />
      <path d="M114 86 A14 8 0 1 0 92 78" fill="none" stroke={N} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M86 72 L92 78 L84 82" fill="none" stroke={N} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <Sparkle x={150} y={52} r={7} fill={c("gold")} />
    </g>
  );
}

/** Rolling Average — a window frame sliding along bars, a smooth line through them. */
function RollingAverage() {
  const h = [30, 52, 24, 46, 60, 36];
  return (
    <g>
      <Shadow y={128} rx={84} />
      {h.map((v, i) => (
        <rect key={i} x={22 + i * 27} y={120 - v} width="20" height={v} rx="2" fill={c("ice-dim")} stroke={N} strokeWidth="1.8" />
      ))}
      <path d="M32 84 C70 78 100 76 120 72 S160 70 170 76" fill="none" stroke={c("turf")} strokeWidth="3.5" strokeLinecap="round" />
      <rect x="70" y="44" width="78" height="80" rx="5" fill="none" stroke={c("gold")} strokeWidth="3.5" />
      <path d="M152 34 H170 M164 28 L170 34 L164 40" stroke={c("gold")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  );
}

/** Team Rosters — three folders, a helmet on each tab. */
function TeamRosters() {
  const fills = [c("ice"), c("turf"), c("gold")];
  return (
    <g>
      <Shadow y={132} rx={82} />
      {fills.map((f, i) => (
        <g key={i}>
          <path d={`M${20 + i * 56} 62 H${46 + i * 56} L${52 + i * 56} 70 H${72 + i * 56} V122 H${20 + i * 56} Z`} fill={c("panel")} stroke={N} strokeWidth="2.2" strokeLinejoin="round" />
          {[0, 1, 2].map((k) => (
            <rect key={k} x={28 + i * 56} y={82 + k * 12} width={36 - k * 6} height="6" rx="3" fill={c("ink-muted", 0.6)} />
          ))}
          <MiniHelmet x={36 + i * 56} y={52} fill={f} />
        </g>
      ))}
    </g>
  );
}

/** Points by Quarter — a scoreboard with Q1 to Q4 columns and an empty row to fill. */
function PointsByQuarter() {
  return (
    <g>
      <Shadow y={128} rx={84} />
      <Card x={18} y={44} w={164} h={72} fill={c("night")} />
      {["Q1", "Q2", "Q3", "Q4"].map((q, i) => (
        <g key={q}>
          <Label x={52 + i * 36} y={64} t={q} size={11} fill={c("gold")} />
          <rect x={38 + i * 36} y="74" width="28" height="30" rx="3" fill={c("panel")} stroke={c("ink-muted", 0.6)} strokeWidth="1.6" />
          <rect x={46 + i * 36} y="84" width="12" height="10" rx="2" fill={c("ink-soft")} />
        </g>
      ))}
    </g>
  );
}

/** Lead Changes — two score lines crossing back and forth, each crossing marked. */
function LeadChanges() {
  return (
    <g>
      <Shadow y={132} rx={84} />
      <path d="M20 120 H184 M20 40 V120" stroke={c("ink-muted")} strokeWidth="2" strokeLinecap="round" />
      <path d="M24 110 L60 82 L96 82 L132 58 L178 58" fill="none" stroke={c("ice")} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 110 L60 110 L96 70 L132 70 L178 46" fill="none" stroke={c("turf")} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {[
        [86, 82],
        [120, 66],
        [154, 58],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="6" fill={c("gold")} stroke={N} strokeWidth="2" />
      ))}
    </g>
  );
}

/** Top N With Ties — a podium where two players share the top step. */
function TopNTies() {
  return (
    <g>
      <Shadow y={130} rx={86} />
      <rect x="20" y="90" width="50" height="34" fill={c("ice-dim")} stroke={N} strokeWidth="2.2" />
      <rect x="70" y="66" width="60" height="58" fill={c("gold")} stroke={N} strokeWidth="2.2" />
      <rect x="130" y="100" width="50" height="24" fill={c("bronze")} stroke={N} strokeWidth="2.2" />
      {[86, 114].map((x) => (
        <g key={x}>
          <circle cx={x} cy={44} r="8" fill={c("ink")} stroke={N} strokeWidth="2" />
          <path d={`M${x - 9} 66 V58 Q${x} 50 ${x + 9} 58 V66`} fill={c("turf")} stroke={N} strokeWidth="2" />
        </g>
      ))}
      <Label x={100} y={100} t="=" size={22} fill={N} />
    </g>
  );
}

/** No Repeat Opponents — a schedule of helmets, the one that repeats crossed out. */
function NoRepeat() {
  const fills = [c("ice"), c("turf"), c("gold"), c("ice")];
  return (
    <g>
      <Shadow y={124} rx={84} />
      <rect x="16" y="66" width="168" height="44" rx="6" fill={c("panel")} stroke={N} strokeWidth="2.2" />
      {fills.map((f, i) => (
        <MiniHelmet key={i} x={40 + i * 40} y={88} fill={f} />
      ))}
      <path d="M144 74 L172 102 M172 74 L144 102" stroke={c("gold")} strokeWidth="4" strokeLinecap="round" />
      <path d="M24 56 V50 H132 V56" fill="none" stroke={c("turf")} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Games Until a Better One — a bar, then an arrow hopping over shorter bars to a taller one. */
function UntilBetter() {
  const h = [56, 30, 40, 22, 74];
  return (
    <g>
      <Shadow y={128} rx={84} />
      {h.map((v, i) => (
        <rect key={i} x={24 + i * 34} y={122 - v} width="24" height={v} rx="2" fill={i === 0 ? c("ice") : i === 4 ? c("gold") : c("ink-muted", 0.5)} stroke={N} strokeWidth="1.8" />
      ))}
      <path d="M36 60 Q100 6 162 42" fill="none" stroke={c("turf")} strokeWidth="3.5" strokeDasharray="6 5" strokeLinecap="round" />
      <path d="M152 36 L162 42 L154 50" fill="none" stroke={c("turf")} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** Injury Windows — a strip of weeks with overlapping bands merged into one. */
function InjuryWindows() {
  return (
    <g>
      <Shadow y={128} rx={86} />
      <Card x={14} y={50} w={172} h={30} fill={c("panel")} />
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={`M${31 + i * 17} 50 V80`} stroke={c("ink-muted", 0.5)} strokeWidth="1.4" />
      ))}
      <rect x="32" y="56" width="60" height="9" rx="4" fill={c("gold", 0.8)} stroke={N} strokeWidth="1.4" />
      <rect x="66" y="66" width="52" height="9" rx="4" fill={c("gold", 0.8)} stroke={N} strokeWidth="1.4" />
      <path d="M74 88 L74 96 M66 92 L74 100 L82 92" stroke={c("ink")} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="32" y="104" width="86" height="12" rx="6" fill={c("gold")} stroke={N} strokeWidth="2" />
      <rect x="140" y="104" width="30" height="12" rx="6" fill={c("gold")} stroke={N} strokeWidth="2" />
      <g transform="translate(160 32)">
        <rect x="-10" y="-10" width="20" height="20" rx="4" fill={c("ink")} stroke={N} strokeWidth="2" />
        <path d="M0 -6 V6 M-6 0 H6" stroke={c("turf")} strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** Best Lineup — a lineup card with its starting slots and a FLEX. */
function BestLineup() {
  const slots = ["QB", "RB", "RB", "WR", "WR", "WR", "TE", "FLEX"];
  return (
    <g>
      <Shadow y={138} rx={64} />
      <Card x={44} y={18} w={112} h={116} fill={c("ink")} />
      {slots.map((s, i) => (
        <g key={i}>
          <rect x={52 + (i % 2) * 52} y={28 + Math.floor(i / 2) * 26} width="44" height="20" rx="4" fill={s === "FLEX" ? c("gold") : c("ice-dim")} stroke={N} strokeWidth="1.6" />
          <Label x={74 + (i % 2) * 52} y={42 + Math.floor(i / 2) * 26} t={s} size={10} fill={N} />
        </g>
      ))}
    </g>
  );
}

/** Rolling Waivers — a line of helmets, the one at the front looping round to the back. */
function RollingWaivers() {
  const fills = [c("gold"), c("ice"), c("turf"), c("ice-dim")];
  return (
    <g>
      <Shadow y={124} rx={84} />
      {fills.map((f, i) => (
        <MiniHelmet key={i} x={44 + i * 38} y={100} fill={f} />
      ))}
      <path d="M40 84 Q40 40 100 40 Q160 40 164 80" fill="none" stroke={c("gold")} strokeWidth="3.5" strokeDasharray="7 5" strokeLinecap="round" />
      <path d="M156 74 L164 84 L172 74" fill="none" stroke={c("gold")} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <Label x={44} y={124} t="1ST" size={9} fill={c("ink-soft")} />
    </g>
  );
}

export const PYTHON_ART_TONE: Record<PythonArt, Tone> = {
  "top-scorer": "gold",
  "longest-gain": "turf",
  "roster-count": "ice",
  "one-number": "ice",
  "completion-pct": "turf",
  "box-score-name": "ice",
  "wins-in-a-row": "turf",
  "standings-scratch": "gold",
  "cap-pair": "gold",
  "hot-stretch": "gold",
  "under-the-cap": "ice",
  "undo-button": "gold",
  "rolling-average": "turf",
  "team-rosters": "ice",
  "points-by-quarter": "gold",
  "lead-changes": "ice",
  "top-n-ties": "gold",
  "no-repeat": "turf",
  "until-better": "ice",
  "injury-windows": "turf",
  "best-lineup": "gold",
  "rolling-waivers": "ice",
};

export const PYTHON_SCENES: Record<PythonArt, () => React.JSX.Element> = {
  "top-scorer": TopScorer,
  "longest-gain": LongestGain,
  "roster-count": RosterCount,
  "one-number": OneNumber,
  "completion-pct": CompletionPct,
  "box-score-name": BoxScoreName,
  "wins-in-a-row": WinsInARow,
  "standings-scratch": StandingsScratch,
  "cap-pair": CapPair,
  "hot-stretch": HotStretch,
  "under-the-cap": UnderTheCap,
  "undo-button": UndoButton,
  "rolling-average": RollingAverage,
  "team-rosters": TeamRosters,
  "points-by-quarter": PointsByQuarter,
  "lead-changes": LeadChanges,
  "top-n-ties": TopNTies,
  "no-repeat": NoRepeat,
  "until-better": UntilBetter,
  "injury-windows": InjuryWindows,
  "best-lineup": BestLineup,
  "rolling-waivers": RollingWaivers,
};
