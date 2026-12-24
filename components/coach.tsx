// Coach Query, "Q" — the DataDraft mascot. A panda who coaches data.
//
// He replaced Coach Blitz (a football) on 2026-12-23, on the owner's call.
// The joke that makes him ours: pandas is the Python library, and a panda is
// born wearing eye black. So his eye patches are two footballs tipped
// outward, the one shape no stock panda has. The rest of the silhouette is
// a swept tuft between the ears, fluffed cheeks, and a turf varsity jacket
// with cream sleeves and a Q. Keep all four when you redraw him: take them
// away and he's a panda emoji. Never drift him toward a film's panda (no
// martial-arts trousers, no bare belly).
//
// He's lit like a 3D render, in plain SVG: every form is a gradient with a
// highlight up and to the left and a cool rim light at the far edge. The rim
// is what keeps black fur visible on a charcoal page. No filters, no images,
// so he can blink, talk and follow the pointer, and he weighs nothing.
//
// Every part that moves is its own <g> so cast.module.css can animate it.
// Eighteen moods, each a pose, a face and a motion of its own:
//
//   idle       breathes, blinks, glances about, one eyebrow up
//   happy      bounces and waves
//   cheer      jumps, both arms up
//   clap       claps, with a spark where the paws meet
//   dance      raises the roof, side to side, notes floating up
//   flex       flexes, a star at his fist
//   point      teaching: points up and off to the side ("look at this")
//   think      paw to chin, looking up
//   thumbsup   encouraging: "close, go again"
//   laptop     sitting behind a laptop, typing
//   clipboard  scribbles on a clipboard, tongue out in concentration
//   surprised  jolts back, "!" over his head
//   shrug      palms up, shoulders up ("eh, not quite")
//   sad        droops, a tear
//   facepalm   paw over his eyes, shaking his head
//   angry      arms folded, sneaker tapping
//   whistle    blows the whistle, cheeks puffing
//   sleep      eyes shut, Z's floating up
//
// `talking` moves his mouth while a line types out (cutscenes, the tour);
// `facing="left"` mirrors him so he can point or look toward something on
// his left (the Q on his jacket is mirrored back, so it always reads).
// Hovering him makes him hop, and his eyes follow the pointer
// (components/coach-eyes.tsx sets --lx / --ly on every Coach on the page).
// Pass `animated={false}` for a still pose. All motion is off under reduced
// motion.
//
// Illustration colours are fixed hexes by design: he is the same character in
// every context, not a themed surface. SVG ids are document-global, so each
// Coach names his gradients with useId (which works in server components).

import { useId } from "react";
import styles from "./cast.module.css";

export type CoachMood =
  | "idle"
  | "happy"
  | "sad"
  | "cheer"
  | "think"
  | "angry"
  | "whistle"
  | "clap"
  | "dance"
  | "flex"
  | "point"
  | "thumbsup"
  | "laptop"
  | "clipboard"
  | "surprised"
  | "shrug"
  | "facepalm"
  | "sleep";

/** Every mood, in the order the gallery shows them. */
export const COACH_MOODS: CoachMood[] = [
  "idle", "happy", "cheer", "clap", "dance", "flex", "point", "think", "thumbsup",
  "laptop", "clipboard", "surprised", "shrug", "sad", "facepalm", "angry", "whistle", "sleep",
];

/** The celebrations, for places that want a different one each time. */
export const CELEBRATIONS: CoachMood[] = ["cheer", "clap", "dance", "flex"];

/**
 * A celebration picked by a stable key (a question id, a day), never at
 * random: a random pick re-rolls on every render and flickers, and a server
 * render that disagrees with the client tears hydration.
 */
export function celebrationFor(key: string): CoachMood {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return CELEBRATIONS[h % CELEBRATIONS.length];
}

const C = {
  ink: "#12171C",
  brow: "#1B2228",
  lid: "#262F37",
  white: "#FFFFFF",
  fur: "#F1F5F8",
  furShade: "#B9C6D0",
  pad: "#7D8F9C",
  innerEar: "#4A5965",
  sleeveEdge: "#A8946A",
  sleeve: "#EADDBD",
  sleeveLight: "#FFFAEC",
  rib: "#2C7300",
  seam: "#358500",
  gold: "#FFC800",
  cream: "#FFF6E0",
  turf: "#58CC02",
  brass: "#FFC800",
  brassShade: "#A87900",
  whistle: "#E3EAEE",
  whistleShade: "#8FA2AD",
  tongue: "#F07C86",
  tear: "#1CB0F6",
  board: "#6E4A2C",
  boardEdge: "#523520",
  paper: "#F4F1EA",
};

type Pt = [number, number];
/** An arm: shoulder, elbow (a quadratic's control point), end of the sleeve. */
type Arm = [Pt, Pt, Pt];
/** `front` draws the arms over his head, for poses that reach his face. */
type Pose = { l: Arm; r: Arm; front?: boolean; pads?: "l" | "r" | "both" };

const DOWN_L: Arm = [[38, 75], [27, 81], [27, 88]];
const DOWN_R: Arm = [[82, 75], [93, 81], [93, 88]];
const HIP_L: Arm = [[38, 75], [17, 83], [29, 91]];

const POSES: Record<CoachMood, Pose> = {
  idle: { l: DOWN_L, r: DOWN_R },
  happy: { l: DOWN_L, r: [[82, 74], [101, 76], [103, 60]], pads: "r" },
  cheer: { l: [[38, 74], [17, 68], [14, 51]], r: [[82, 74], [103, 68], [106, 51]], pads: "both" },
  dance: { l: [[38, 74], [17, 68], [14, 51]], r: [[82, 74], [103, 68], [106, 51]], pads: "both" },
  sad: { l: [[38, 76], [31, 84], [32, 91]], r: [[82, 76], [89, 84], [88, 91]] },
  sleep: { l: [[38, 76], [31, 84], [32, 91]], r: [[82, 76], [89, 84], [88, 91]] },
  think: { l: [[38, 76], [36, 96], [60, 90]], r: [[82, 76], [97, 94], [77, 80]], front: true },
  angry: { l: [[38, 76], [42, 95], [67, 87]], r: [[82, 76], [78, 95], [53, 87]], front: true },
  whistle: { l: HIP_L, r: [[82, 76], [99, 86], [79, 70]], front: true },
  clap: { l: [[38, 77], [32, 95], [47, 88]], r: [[82, 77], [88, 95], [73, 88]], front: true },
  flex: { l: HIP_L, r: [[82, 75], [108, 82], [104, 63]] },
  point: { l: HIP_L, r: [[82, 74], [95, 74], [102, 64]] },
  // The thumb sits on the jacket: black on turf reads at 48px, black on the page doesn't.
  thumbsup: { l: [[38, 76], [25, 97], [43, 91]], r: [[82, 75], [103, 83], [91, 91]], front: true },
  laptop: { l: [[38, 77], [17, 90], [32, 94]], r: [[82, 77], [103, 90], [88, 94]] },
  clipboard: { l: [[38, 76], [22, 88], [27, 93]], r: [[82, 76], [92, 97], [66, 89]], front: true },
  surprised: { l: [[38, 74], [20, 74], [17, 62]], r: [[82, 74], [100, 74], [103, 62]], pads: "both" },
  shrug: { l: [[38, 76], [18, 88], [13, 75]], r: [[82, 76], [102, 88], [107, 75]], pads: "both" },
  facepalm: { l: [[38, 76], [31, 84], [32, 91]], r: [[82, 76], [107, 74], [89, 54]], front: true },
};

/** How far his head leans, in degrees, about the collar. */
const HEAD: Partial<Record<CoachMood, number>> = {
  happy: -3, cheer: -3, think: 6, point: 4, thumbsup: 5, laptop: 0, clipboard: -4,
  shrug: -7, sad: -5, sleep: 7, facepalm: 5, flex: 4, idle: 2,
};

// Outer end to inner end on his right eye (our left), inner to outer on the other.
const BROWS: Record<CoachMood, [string, string]> = {
  idle: ["M36 28 Q43 25 51 26.5", "M69 23 Q77 18.5 84 24"],
  happy: ["M36 25.5 Q43 20.5 51 23.5", "M69 23.5 Q77 20.5 84 25.5"],
  cheer: ["M36 24 Q43 18.5 51 22", "M69 22 Q77 18.5 84 24"],
  clap: ["M36 25 Q43 20 51 23", "M69 23 Q77 20 84 25"],
  dance: ["M36 24 Q43 18.5 51 22", "M69 22 Q77 18.5 84 24"],
  sad: ["M36 29 Q45 27 51 22", "M69 22 Q75 27 84 29"],
  think: ["M36 27.5 Q43 25 51 27", "M69 21.5 Q77 17 84 22.5"],
  angry: ["M35 23.5 L52 30.5", "M68 30.5 L85 23.5"],
  whistle: ["M36 26 L51 28.5", "M69 28.5 L84 26"],
  flex: ["M36 28 Q43 26 51 28", "M69 22.5 Q77 18 84 23"],
  point: ["M36 26.5 Q43 22.5 51 25", "M69 22 Q77 18 84 23"],
  thumbsup: ["M36 26 Q43 21 51 23.5", "M69 23.5 Q77 21 84 26"],
  laptop: ["M36 27 Q43 24.5 51 27", "M69 27 Q77 24.5 84 27"],
  clipboard: ["M36 27 L51 28.5", "M69 28.5 L84 27"],
  surprised: ["M36 21.5 Q43 16 51 19.5", "M69 19.5 Q77 16 84 21.5"],
  shrug: ["M36 27 Q45 25 51 21", "M69 21 Q75 25 84 27"],
  facepalm: ["M36 28 L51 30", "M69 30 L84 28"],
  sleep: ["M36 28 Q43 27 51 29", "M69 29 Q77 27 84 28"],
};

/** Where he's looking: the irises' offset from centre, and their size. */
const GAZE: Partial<Record<CoachMood, [number, number, number?]>> = {
  idle: [0.5, 0], sad: [0, 2.6], think: [2.4, -3.2], angry: [0, 0.6, 0.86], flex: [2.6, -1],
  point: [2.8, -1.8], laptop: [0, 3], clipboard: [-3, 3], surprised: [0, 0, 0.7], shrug: [-2.2, -2],
  whistle: [0, 0], thumbsup: [0.4, 0],
};

/** Eyes drawn shut: in a smile (^ ^) or flat. */
const EYES: Partial<Record<CoachMood, "smile" | "shut">> = {
  cheer: "smile", dance: "smile", clap: "smile", sleep: "shut", facepalm: "shut",
};

/**
 * Eyelids, as offsets from the eye's centre: the upper lid's outer and inner
 * edge, then how high the lower lid has come up (a smile reaches the eyes).
 */
const LIDS: Partial<Record<CoachMood, { l?: Pt; r?: Pt; low?: number }>> = {
  idle: { l: [-4.6, -5.6], low: 7.4 },
  happy: { low: 5.8 },
  thumbsup: { low: 5.8 },
  point: { low: 7 },
  flex: { l: [-4, -4.6], low: 6.2 },
  think: { l: [-6, -6.8] },
  angry: { l: [-6.5, -0.4], r: [-6.5, -0.4] },
  whistle: { l: [-4.4, -3.4], r: [-4.4, -3.4] },
  clipboard: { l: [-3.4, -3.4], r: [-3.4, -3.4] },
  laptop: { l: [-3.8, -3.8], r: [-3.8, -3.8] },
  sad: { l: [-2.6, -6], r: [-2.6, -6] },
};

const BODY_ANIM: Record<CoachMood, string> = {
  idle: styles.breathe,
  happy: styles.bounce,
  cheer: styles.jump,
  sad: styles.droop,
  think: styles.tilt,
  angry: styles.huff,
  whistle: styles.breathe,
  clap: styles.bounceQuick,
  dance: styles.dance,
  flex: styles.flexBody,
  point: styles.lean,
  thumbsup: styles.nod,
  laptop: styles.breathe,
  clipboard: styles.breathe,
  surprised: styles.jolt,
  shrug: styles.shrug,
  facepalm: styles.headShake,
  sleep: styles.snooze,
};

const ARM_ANIM: Partial<Record<CoachMood, [string | undefined, string | undefined]>> = {
  happy: [undefined, styles.waveR],
  cheer: [styles.wiggleL, styles.wiggleR],
  clap: [styles.clapL, styles.clapR],
  dance: [styles.roofL, styles.roofR],
  flex: [undefined, styles.flexR],
  point: [undefined, styles.jab],
  thumbsup: [styles.thumb, undefined],
  laptop: [styles.typeL, styles.typeR],
  clipboard: [undefined, styles.scribble],
  shrug: [styles.shrugArm, styles.shrugArm],
};

// The whistle round his neck is left out where it's in his mouth, or where
// his paws, the clipboard or the laptop would sit on top of it.
const NO_WHISTLE = new Set<CoachMood>(["whistle", "angry", "clap", "clipboard", "laptop", "think", "thumbsup"]);

// Moods whose mouth can move while he talks. Not with a whistle in it, not
// asleep, and not mid-shout.
const CAN_TALK = new Set<CoachMood>([
  "idle", "happy", "think", "point", "shrug", "clipboard", "flex", "sad", "thumbsup", "laptop",
]);

// Server and browser must print the same digits, so nothing longer than 0.1.
const r1 = (n: number) => Math.round(n * 10) / 10;

const EYE = { l: [46, 42] as Pt, r: [74, 42] as Pt, rx: 8.3, ry: 9.4 };

export default function Coach({
  mood = "idle",
  size = 120,
  className = "",
  animated = true,
  talking = false,
  facing = "right",
}: {
  mood?: CoachMood;
  size?: number;
  className?: string;
  animated?: boolean;
  /** Move his mouth, for while a line of his types out. */
  talking?: boolean;
  /** "left" mirrors him, so he points and looks to his left. */
  facing?: "left" | "right";
}) {
  const uid = `q${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const fill = (name: string) => `url(#${uid}-${name})`;

  const a = (cls: string | undefined) => (animated ? cls : undefined);
  const pose = POSES[mood];
  const [browL, browR] = BROWS[mood];
  const [gx, gy, gs = 1] = GAZE[mood] ?? [0, 0];
  const lids = LIDS[mood];
  const eyes = EYES[mood];
  const [armL, armR] = ARM_ANIM[mood] ?? [undefined, undefined];
  const lean = HEAD[mood] ?? 0;

  const talks = talking && animated && CAN_TALK.has(mood);
  const tracks = animated && eyes === undefined;
  const flip = facing === "left";
  const sitting = mood === "laptop";
  // Standing, everything above his legs sits higher, which is where the legs come from.
  const lift = sitting ? undefined : "translate(0 -6)";

  const handL = pawAt(pose.l);
  const handR = pawAt(pose.r);
  const padL = pose.pads === "l" || pose.pads === "both";
  const padR = pose.pads === "r" || pose.pads === "both";

  const arms =
    mood === "angry" ? (
      // Folded arms overlap, so both paws go on top of both sleeves.
      <>
        <Sleeve arm={pose.l} />
        <Sleeve arm={pose.r} />
        <Paw at={handR} fill={fill("dark")} />
      </>
    ) : (
      <>
        <g className={a(armL)}>
          {mood === "thumbsup" && (
            <path
              d={`M${handL[0]} ${r1(handL[1] - 1)} Q${r1(handL[0] - 2)} ${r1(handL[1] - 8)} ${r1(handL[0] + 0.6)} ${r1(handL[1] - 13)}`}
              fill="none"
              stroke="#1E262D"
              strokeWidth="6.4"
              strokeLinecap="round"
            />
          )}
          <Paw at={handL} fill={fill("dark")} pads={padL} knuckles={mood === "thumbsup"} />
          <Sleeve arm={pose.l} />
        </g>
        <g className={a(armR)}>
          {mood === "flex" && <ellipse cx="98" cy="74" rx="8" ry="6.4" fill={C.sleeve} />}
          {mood === "point" && (
            <g strokeLinecap="round">
              <path d={`M${handR[0]} ${handR[1]} L${r1(handR[0] + 7.6)} ${r1(handR[1] - 8.4)}`} stroke="#8BA2B1" strokeWidth="6.4" />
              <path d={`M${handR[0]} ${handR[1]} L${r1(handR[0] + 7.2)} ${r1(handR[1] - 8)}`} stroke="#2C3741" strokeWidth="4.4" />
            </g>
          )}
          {mood === "clipboard" && (
            // a pencil, tip on the page
            <g strokeLinecap="round">
              <path d="M56 84 L45.5 93" stroke={C.gold} strokeWidth="3" />
              <path d="M46.6 92 L44.4 94" stroke={C.ink} strokeWidth="2" />
            </g>
          )}
          {mood === "facepalm" ? (
            <Palm at={[79, 45]} fill={fill("dark")} />
          ) : (
            <Paw at={handR} fill={fill("dark")} pads={padR} />
          )}
          <Sleeve arm={pose.r} />
        </g>
      </>
    );

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      overflow="visible"
      className={`${styles.figure} ${animated ? styles.animated : ""} ${className}`}
      role="img"
      aria-label={`Coach Query, ${LABEL[mood]}`}
      data-coach-eyes={tracks ? (flip ? "left" : "right") : undefined}
      data-coach=""
    >
      <defs>
        {/* Lit from the upper left. The last stop of each dark form is the
            cool rim light that lifts it off the page. */}
        <radialGradient id={`${uid}-fur`} cx="0.38" cy="0.26" r="0.86">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor="#F3F6F9" />
          <stop offset="0.82" stopColor="#CFDAE2" />
          <stop offset="1" stopColor="#A6B6C2" />
        </radialGradient>
        <radialGradient id={`${uid}-dark`} cx="0.4" cy="0.34" r="0.66">
          <stop offset="0" stopColor="#47545F" />
          <stop offset="0.45" stopColor="#27313A" />
          <stop offset="0.78" stopColor="#1A2127" />
          <stop offset="1" stopColor="#7D95A5" />
        </radialGradient>
        <linearGradient id={`${uid}-patch`} x1="0.2" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#3B4751" />
          <stop offset="0.55" stopColor="#1C2329" />
          <stop offset="1" stopColor="#13181C" />
        </linearGradient>
        <radialGradient id={`${uid}-jacket`} cx="0.34" cy="0.12" r="1">
          <stop offset="0" stopColor="#8DEB3B" />
          <stop offset="0.42" stopColor="#58CC02" />
          <stop offset="1" stopColor="#2F7A00" />
        </radialGradient>
        <radialGradient id={`${uid}-iris`} cx="0.5" cy="0.82" r="0.8">
          <stop offset="0" stopColor="#C6F77F" />
          <stop offset="0.5" stopColor="#5DB90D" />
          <stop offset="1" stopColor="#1C5200" />
        </radialGradient>
        <linearGradient id={`${uid}-pants`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#5C6F7D" />
          <stop offset="1" stopColor="#2C3841" />
        </linearGradient>
        <linearGradient id={`${uid}-shoe`} x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#B7C5CE" />
        </linearGradient>
        <radialGradient id={`${uid}-muzzle`} cx="0.42" cy="0.22" r="0.85">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.6" stopColor="#F6F9FB" />
          <stop offset="1" stopColor="#C6D2DB" />
        </radialGradient>
        {sitting && (
          <linearGradient id={`${uid}-lid`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#7C909E" />
            <stop offset="1" stopColor="#33424D" />
          </linearGradient>
        )}
        {eyes === undefined && (
          <>
            <clipPath id={`${uid}-el`}>
              <ellipse cx={EYE.l[0]} cy={EYE.l[1]} rx={EYE.rx} ry={EYE.ry} />
            </clipPath>
            <clipPath id={`${uid}-er`}>
              <ellipse cx={EYE.r[0]} cy={EYE.r[1]} rx={EYE.rx} ry={EYE.ry} />
            </clipPath>
          </>
        )}
      </defs>

      <g transform={flip ? "matrix(-1 0 0 1 120 0)" : undefined}>
        {/* ground shadow stays put while the body moves */}
        <g className={a(mood === "cheer" ? styles.shadowJump : mood === "dance" ? styles.shadowDance : undefined)}>
          <ellipse cx="60" cy="113" rx={sitting ? 38 : 31} ry="4.2" fill="#000" opacity="0.32" />
        </g>

        {/* hover: a hop, on top of whatever the mood is doing */}
        <g className={a(styles.react)}>
          <g className={a(BODY_ANIM[mood])}>
            {sitting ? (
              <SittingLegs pants={fill("pants")} shoe={fill("shoe")} />
            ) : (
              <>
                <g className={a(mood === "angry" ? styles.tap : mood === "dance" ? styles.stepL : undefined)}>
                  <Leg pants={fill("pants")} shoe={fill("shoe")} />
                </g>
                <g className={a(mood === "dance" ? styles.stepR : undefined)}>
                  <g transform="matrix(-1 0 0 1 120 0)">
                    <Leg pants={fill("pants")} shoe={fill("shoe")} />
                  </g>
                </g>
              </>
            )}

            <g transform={lift}>
            {/* the varsity jacket */}
            <path
              d="M43 67 C35 68.5 31.5 75 31.5 83 L32.5 97 Q60 103.5 87.5 97 L88.5 83 C88.5 75 85 68.5 77 67 Z"
              fill={fill("jacket")}
            />
            <ellipse cx="60" cy="73" rx="27" ry="10" fill="#174300" opacity="0.38" />
            <path d="M60 74 L60 95" stroke={C.seam} strokeWidth="1.1" />
            <circle cx="62.6" cy="90" r="1.1" fill={C.cream} />
            {/* ribbed hem: gold and cream stripes */}
            <path d="M31.9 91.5 Q60 98 88.1 91.5 L87.5 97.5 Q60 104 32.5 97.5 Z" fill={C.rib} />
            <path d="M32 93.5 Q60 100 88 93.5" fill="none" stroke={C.gold} strokeWidth="1.3" />
            <path d="M32.3 95.8 Q60 102.3 87.7 95.8" fill="none" stroke={C.cream} strokeWidth="1.1" />
            {/* the Q, mirrored back when he faces left */}
            <g transform={flip ? "matrix(-1 0 0 1 142 0)" : undefined}>
              <LetterQ />
            </g>
            {/* ribbed collar, most of it under his chin */}
            <path d="M42 67 Q60 84 78 67" fill="none" stroke={C.rib} strokeWidth="6.4" strokeLinecap="round" />
            <path d="M41.5 68.4 Q60 86 78.5 68.4" fill="none" stroke={C.gold} strokeWidth="1.2" strokeLinecap="round" />

            {!NO_WHISTLE.has(mood) && (
              <g>
                <path d="M47 74 L53 84 M66 77 L55 84" stroke={C.ink} strokeWidth="1.5" strokeLinecap="round" />
                <rect x="47.2" y="83.4" width="10.4" height="6.2" rx="3.1" fill={C.brass} />
                <rect x="56.2" y="84.2" width="4.6" height="3.8" rx="1" fill={C.brassShade} />
                <circle cx="52" cy="86.4" r="1.2" fill={C.brassShade} />
              </g>
            )}

            {!pose.front && !sitting && arms}

            {/* the head, leaning a little: a level head reads as a diagram */}
            <g transform={`translate(60 70) rotate(${lean}) scale(0.93) translate(-60 -70)`}>
              <circle cx="33.5" cy="19" r="11" fill={fill("dark")} />
              <circle cx="86.5" cy="19" r="11" fill={fill("dark")} />
              <circle cx="34.6" cy="20.4" r="5.6" fill={C.innerEar} opacity="0.75" />
              <circle cx="85.4" cy="20.4" r="5.6" fill={C.innerEar} opacity="0.75" />

              {/* the tuft, swept over like it lost an argument with a helmet */}
              <path
                d="M50 15 C48 8 51 3.4 56.6 1.4 C55.6 4.2 56.4 5.8 57.8 6.4 C60 2.4 65 0.6 70.4 1.6 C67 3.6 66.4 5.4 67.2 7 C70 5.8 73.6 6.6 75.8 9 C71 9.6 69 12 68 16 Z"
                fill={fill("fur")}
              />
              {/* skull and fluffed cheeks in one piece */}
              <path
                d="M60 11 C80 11 93.5 23 94.5 41 L99 47 L94.4 49 L96.6 55 L90.4 56 C85 65 74 70.5 60 70.5 C46 70.5 35 65 29.6 56 L23.4 55 L25.6 49 L21 47 L25.5 41 C26.5 23 40 11 60 11 Z"
                fill={fill("fur")}
                strokeLinejoin="round"
              />

              {/* eye patches: two footballs, tipped outward */}
              <g transform="translate(44.6 42.8) rotate(27)">
                <path d={PATCH} fill={fill("patch")} />
              </g>
              <g transform="translate(75.4 42.8) rotate(-27)">
                <path d={PATCH} fill={fill("patch")} />
              </g>

              {eyes === "smile" ? (
                <path
                  d="M38 45 Q46 34.5 54 45 M66 45 Q74 34.5 82 45"
                  fill="none"
                  stroke={C.fur}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              ) : eyes === "shut" ? (
                <path
                  d="M38.5 42 Q46 48.5 53.5 42 M66.5 42 Q74 48.5 81.5 42"
                  fill="none"
                  stroke={C.fur}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ) : (
                <g className={a(styles.blink)}>
                  {([["l", EYE.l], ["r", EYE.r]] as const).map(([side, [cx, cy]]) => (
                    <g key={side} clipPath={`url(#${uid}-e${side})`}>
                      <ellipse cx={cx} cy={cy} rx={EYE.rx} ry={EYE.ry} fill="#FDFEFF" />
                      {/* the lid's soft shadow across the top of the eye */}
                      <ellipse cx={cx} cy={cy - 9.6} rx="9.6" ry="5.4" fill="#A9BAC6" opacity="0.7" />
                      {/* outer group follows the pointer; inner one does the idle glance */}
                      <g className={a(styles.track)}>
                        <g className={a(mood === "idle" ? styles.look : undefined)}>
                          <circle cx={r1(cx + gx)} cy={r1(cy + gy)} r={r1(6.2 * gs)} fill={fill("iris")} />
                          <circle cx={r1(cx + gx)} cy={r1(cy + gy)} r={r1(3.7 * gs)} fill={C.ink} />
                          <circle cx={r1(cx + gx + 2)} cy={r1(cy + gy - 2.5)} r={gs < 0.8 ? 1.3 : 2} fill={C.white} />
                          <circle cx={r1(cx + gx - 2.2)} cy={r1(cy + gy + 2.6)} r="0.9" fill={C.white} opacity="0.8" />
                        </g>
                      </g>
                      <Lids cx={cx} cy={cy} side={side} lids={lids} />
                    </g>
                  ))}
                </g>
              )}

              {/* brows carry most of the expression */}
              <g stroke={C.brow} strokeWidth="3.8" strokeLinecap="round" fill="none">
                <path d={browL} />
                <path d={browR} />
              </g>

              <ellipse cx="60" cy="58.4" rx="14.2" ry="10" fill={fill("muzzle")} />
              {mood === "whistle" && (
                // Each cheek puffs about its own centre; on a shared group they
                // would scale about the midpoint between them and slide apart.
                <g>
                  <circle className={a(styles.puff)} cx="45" cy="61" r="6.6" fill={fill("muzzle")} />
                  <circle className={a(styles.puff)} cx="75" cy="61" r="6.6" fill={fill("muzzle")} />
                </g>
              )}
              <path
                d="M54.2 51.2 Q60 47.8 65.8 51.2 Q67.4 53.6 63.4 55.8 Q60 57.6 56.6 55.8 Q52.6 53.6 54.2 51.2 Z"
                fill={fill("patch")}
              />
              <ellipse cx="58" cy="51.6" rx="2.6" ry="1" fill={C.white} opacity="0.5" />

              {talks ? <TalkingMouth /> : <Mouth mood={mood} animated={animated} />}

              {mood === "sad" && <path d="M37 53 Q33.6 58.6 37 61.2 Q40.4 58.6 37 53 Z" fill={C.tear} />}
              {mood === "facepalm" && <path d="M27 24 Q23.8 29.4 27 32 Q30.2 29.4 27 24 Z" fill={C.tear} />}
              {sitting && <ellipse cx="60" cy="64" rx="20" ry="6" fill={C.tear} opacity="0.16" />}
            </g>

            {mood === "clipboard" && <Clipboard animated={animated} />}

            {(pose.front || sitting) && arms}

            {sitting && <Laptop lid={fill("lid")} animated={animated} />}

            {/* the whistle at his mouth, drawn over the paw holding it */}
            {mood === "whistle" && (
              <g>
                <rect x="53.6" y="60.8" width="5.6" height="4" rx="1.1" fill={C.brassShade} />
                <rect x="58" y="59" width="13" height="7.6" rx="3.7" fill={C.brass} />
                <circle cx="63.6" cy="61.4" r="1.3" fill={C.brassShade} />
                <g className={a(styles.tweet)}>
                  <path
                    d="M97 58 L102.4 54.6 M98.6 65 L105 64.6 M97.4 71.6 L103 74.4"
                    stroke={C.white}
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                </g>
              </g>
            )}

            {/* where the paws meet */}
            {mood === "clap" && (
              <g className={a(styles.spark)}>
                <path
                  d="M60 93.4 V97.6 M52.6 92.6 L49 96 M67.4 92.6 L71 96"
                  stroke={C.white}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </g>
            )}
            </g>
          </g>
        </g>

        {/* things in the air around him, outside the body so they don't bounce with it */}
        {mood === "surprised" && (
          <g transform="translate(106 8)">
            <g className={a(styles.pop)}>
              <path d="M1.4 0 L0 11.5" stroke={C.gold} strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="-0.6" cy="17" r="2.1" fill={C.gold} />
            </g>
          </g>
        )}
        {mood === "flex" && (
          <g transform="translate(112 44)">
            <g className={a(styles.twinkle)}>
              <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill={C.gold} />
            </g>
          </g>
        )}
        {mood === "sleep" &&
          [
            [100, 26, 1, styles.z1],
            [106, 16, 1.25, styles.z2],
            [112, 5, 1.5, styles.z3],
          ].map(([x, y, s, cls]) => (
            <g key={String(cls)} transform={`translate(${x} ${y}) scale(${s})`}>
              <g className={a(cls as string)}>
                <path d="M0 0 H5 L0 6 H5" fill="none" stroke={C.whistle} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
          ))}
        {mood === "dance" &&
          [
            [6, 24, styles.note1],
            [108, 20, styles.note2],
          ].map(([x, y, cls]) => (
            <g key={String(cls)} transform={`translate(${x} ${y})`}>
              <g className={a(cls as string)}>
                <ellipse cx="0" cy="8" rx="2.8" ry="2.1" fill={C.white} transform="rotate(-20 0 8)" />
                <path d="M2.4 7.4 V-1.5 Q6 0 7 3.5" fill="none" stroke={C.white} strokeWidth="1.6" strokeLinecap="round" />
              </g>
            </g>
          ))}
      </g>
    </svg>
  );
}

const LABEL: Record<CoachMood, string> = {
  idle: "looking on",
  happy: "waving",
  sad: "looking sad",
  cheer: "cheering",
  think: "thinking",
  angry: "arms folded, not impressed",
  whistle: "blowing his whistle",
  clap: "clapping",
  dance: "dancing",
  flex: "flexing",
  point: "pointing",
  thumbsup: "giving a thumbs-up",
  laptop: "coding on a laptop",
  clipboard: "taking notes",
  surprised: "surprised",
  shrug: "shrugging",
  facepalm: "facepalming",
  sleep: "asleep",
};

/** A football seen side-on, points at top and bottom, about its own centre. */
const PATCH = "M0 -16 C5.4 -13.4 12 -7.4 12 0 C12 7.4 5.4 13.4 0 16 C-5.4 13.4 -12 7.4 -12 0 C-12 -7.4 -5.4 -13.4 0 -16 Z";

/** The unit vector the sleeve is heading in where it ends. */
function heading([, c, e]: Arm): Pt {
  const dx = e[0] - c[0];
  const dy = e[1] - c[1];
  const d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}

/** Where the paw sits: just past the cuff. */
function pawAt(arm: Arm): Pt {
  const [ux, uy] = heading(arm);
  return [r1(arm[2][0] + ux * 7.6), r1(arm[2][1] + uy * 7.6)];
}

/** A cream leather sleeve, three strokes deep so it reads as a tube, and its cuff. */
function Sleeve({ arm }: { arm: Arm }) {
  const [s, c, e] = arm;
  const [ux, uy] = heading(arm);
  const d = `M${s[0]} ${s[1]} Q${c[0]} ${c[1]} ${e[0]} ${e[1]}`;
  const at = (k: number) => `${r1(e[0] + ux * k)} ${r1(e[1] + uy * k)}`;
  return (
    <g fill="none">
      <circle cx={s[0]} cy={s[1]} r="6.2" fill={C.sleeveEdge} />
      <path d={d} stroke={C.sleeveEdge} strokeWidth="12.4" />
      <circle cx={s[0]} cy={s[1]} r="5.2" fill={C.sleeve} />
      <path d={d} stroke={C.sleeve} strokeWidth="10.4" />
      <g transform="translate(-1.5 -1.7)">
        <path d={d} stroke={C.sleeveLight} strokeWidth="3.6" strokeLinecap="round" opacity="0.85" />
      </g>
      <path d={`M${at(-1.6)} L${at(4)}`} stroke={C.rib} strokeWidth="12.2" />
      <path d={`M${at(0.4)} L${at(1.7)}`} stroke={C.gold} strokeWidth="12.2" />
    </g>
  );
}

function Paw({ at, fill, pads = false, knuckles = false }: { at: Pt; fill: string; pads?: boolean; knuckles?: boolean }) {
  const [x, y] = at;
  return (
    <g>
      <circle cx={x} cy={y} r="6.8" fill={fill} />
      {pads && (
        <g fill={C.pad}>
          <ellipse cx={x} cy={r1(y + 1.6)} rx="2.7" ry="2.1" />
          <circle cx={r1(x - 3)} cy={r1(y - 1.8)} r="1.15" />
          <circle cx={x} cy={r1(y - 3)} r="1.2" />
          <circle cx={r1(x + 3)} cy={r1(y - 1.8)} r="1.15" />
        </g>
      )}
      {knuckles && (
        <path
          d={`M${r1(x + 0.6)} ${r1(y - 2.4)} H${r1(x + 4.6)} M${r1(x + 1)} ${r1(y + 0.4)} H${r1(x + 5.4)} M${r1(x + 0.6)} ${r1(y + 3.2)} H${r1(x + 4.4)}`}
          stroke={C.pad}
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/** An open paw laid across his eyes, fingers up toward his brow. */
function Palm({ at, fill }: { at: Pt; fill: string }) {
  const [x, y] = at;
  return (
    <g strokeLinecap="round">
      {([[-23, -9], [-26, -1.6], [-23, 5.8]] as Pt[]).map(([dx, dy]) => (
        <g key={dy}>
          <path d={`M${x} ${y} L${r1(x + dx)} ${r1(y + dy)}`} stroke="#6A7F8E" strokeWidth="8.4" />
          <path d={`M${x} ${y} L${r1(x + dx)} ${r1(y + dy)}`} stroke="#27313A" strokeWidth="6.6" />
        </g>
      ))}
      <circle cx={x} cy={y} r="9" fill={fill} />
    </g>
  );
}

function Lids({
  cx, cy, side, lids,
}: {
  cx: number;
  cy: number;
  side: "l" | "r";
  lids?: { l?: Pt; r?: Pt; low?: number };
}) {
  if (!lids) return null;
  const upper = lids[side];
  // `outer` is the edge away from the nose, whichever eye this is.
  const [left, right] = upper ? (side === "l" ? upper : [upper[1], upper[0]]) : [0, 0];
  return (
    <g fill={C.lid}>
      {upper && (
        <path
          d={`M${cx - 10} ${cy - 12} H${cx + 10} V${r1(cy + right)} Q${cx} ${r1(cy + (left + right) / 2 - 1.4)} ${cx - 10} ${r1(cy + left)} Z`}
        />
      )}
      {lids.low !== undefined && (
        <path d={`M${cx - 10} ${cy + 12} H${cx + 10} V${r1(cy + lids.low + 1.6)} Q${cx} ${r1(cy + lids.low - 2.4)} ${cx - 10} ${r1(cy + lids.low + 1.6)} Z`} />
      )}
    </g>
  );
}

/** The chenille letter on his chest. */
function LetterQ() {
  return (
    <g fill="none" strokeLinecap="round">
      <ellipse cx="71" cy="81.6" rx="4" ry="4.6" stroke={C.rib} strokeWidth="4.8" />
      <path d="M72.4 84 L76 88" stroke={C.rib} strokeWidth="4.6" />
      <ellipse cx="71" cy="81.6" rx="4" ry="4.6" stroke={C.cream} strokeWidth="2.7" />
      <path d="M72.4 84 L76 88" stroke={C.cream} strokeWidth="2.6" />
    </g>
  );
}

/** His right leg: a jogger and a chunky white high-top with turf trim. */
function Leg({ pants, shoe }: { pants: string; shoe: string }) {
  return (
    <g>
      <path d="M36.5 88 L39.6 101 Q40.4 104.4 44 104.4 L54 104.4 Q58 104.4 58.4 100.6 L60.4 88 Z" fill={pants} />
      <path d="M40.4 100.8 Q49 103.4 57.6 100.8" fill="none" stroke="#232D35" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M44 102.4 L57 102.4 Q59.4 103 59.4 106 L59.4 110 L34.6 110 Q33.6 105.6 39 105 Q42.8 104.6 44 102.4 Z" fill={shoe} />
      <path d="M43.6 104.6 L46.4 107 M47 103.8 L49.6 106.4" stroke={C.turf} strokeWidth="1.5" strokeLinecap="round" />
      <rect x="33.6" y="108.8" width="26.4" height="3.6" rx="1.8" fill={C.white} />
      <path d="M36 110.8 H57.6" stroke={C.turf} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

/** Sitting on the floor behind a laptop, the soles of his shoes toward us. */
function SittingLegs({ pants, shoe }: { pants: string; shoe: string }) {
  return (
    <g>
      {[false, true].map((mirror) => (
        <g key={String(mirror)} transform={mirror ? "matrix(-1 0 0 1 120 0)" : undefined}>
          <path d="M50 92 Q28 92 20 104 Q22 110 32 109 L58 108 Z" fill={pants} />
          <g transform="rotate(-14 20 103)">
            <rect x="13.4" y="93.6" width="13.4" height="18.4" rx="6.4" fill={shoe} />
            <rect x="15.8" y="96" width="8.6" height="13.6" rx="4.2" fill="none" stroke={C.turf} strokeWidth="1.3" />
            <path d="M17.6 101 H22.6 M17.6 104.4 H22.6" stroke={C.whistleShade} strokeWidth="1.1" strokeLinecap="round" />
          </g>
        </g>
      ))}
    </g>
  );
}

/** The laptop from behind, our rising bars on the lid. */
function Laptop({ lid, animated }: { lid: string; animated: boolean }) {
  return (
    <g>
      <path d="M36 80 Q36 77 39 77 H81 Q84 77 84 80 L86 106 H34 Z" fill={lid} />
      <path d="M37.4 80 Q37.4 78.3 39.2 78.3 H80.8" fill="none" stroke="#B9CAD5" strokeWidth="1" strokeLinecap="round" />
      <g className={animated ? styles.glow : undefined}>
        <rect x="51.4" y="93" width="4" height="5.4" rx="1.2" fill={C.turf} />
        <rect x="58" y="89.4" width="4" height="9" rx="1.2" fill={C.tear} />
        <rect x="64.6" y="85.6" width="4" height="12.8" rx="1.2" fill={C.gold} />
      </g>
      <rect x="29.6" y="105" width="60.8" height="5" rx="2.4" fill="#93A6B3" />
      <path d="M32 106.2 H88" stroke="#D5E0E7" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

/** A clipboard held low on his right, a line writing itself on the page. */
function Clipboard({ animated }: { animated: boolean }) {
  return (
    <g transform="rotate(-8 38 88)">
      <rect x="24" y="73" width="27" height="33" rx="3" fill={C.board} stroke={C.boardEdge} strokeWidth="1.4" />
      <rect x="27" y="78" width="21" height="25" rx="1.2" fill={C.paper} />
      <rect x="32" y="71" width="11" height="5" rx="1.6" fill={C.whistleShade} />
      <path d="M30 83 H44 M30 88 H41" stroke={C.whistleShade} strokeWidth="1.6" strokeLinecap="round" />
      <path
        className={animated ? styles.write : undefined}
        d="M30 93 Q32 91 34 93 T38 93 T42 93"
        fill="none"
        stroke={C.ink}
        strokeWidth="1.5"
        strokeLinecap="round"
        pathLength={1}
      />
    </g>
  );
}

/** A mouth that opens and closes in an uneven rhythm, like speech. */
function TalkingMouth() {
  return (
    <g className={styles.talk}>
      <path d="M52.4 59.4 Q60 69.4 67.6 59.4 Z" fill={C.ink} />
      <ellipse cx="60" cy="63.2" rx="3.8" ry="1.5" fill={C.tongue} />
    </g>
  );
}

function Mouth({ mood, animated }: { mood: CoachMood; animated: boolean }) {
  const line = { fill: "none", stroke: C.ink, strokeWidth: 2.5, strokeLinecap: "round" as const };
  switch (mood) {
    case "happy":
      return (
        <g>
          <path d="M50.4 59 Q60 71.4 69.6 59 Z" fill={C.ink} />
          <ellipse cx="60" cy="63.8" rx="4.8" ry="1.8" fill={C.tongue} />
        </g>
      );
    case "cheer":
    case "dance":
    case "clap":
      return (
        <g>
          <path d="M48.6 58.4 Q60 75.4 71.4 58.4 Z" fill={C.ink} />
          <path d="M51.4 58.4 H68.6 L67.4 60.8 H52.6 Z" fill={C.white} />
          <ellipse cx="60" cy="65" rx="5.4" ry="2.2" fill={C.tongue} />
        </g>
      );
    case "flex":
      return (
        <g>
          <path d="M51 59 Q61.4 70 70 57.8 Z" fill={C.ink} />
          <path d="M53 59 L68.6 58 L67 60.8 L54.6 61.4 Z" fill={C.white} />
        </g>
      );
    case "point":
      return (
        <g>
          <path d="M52.4 59.6 Q60.6 68.6 68.6 58.8 Z" fill={C.ink} />
          <ellipse cx="60.8" cy="63" rx="3.6" ry="1.4" fill={C.tongue} />
        </g>
      );
    case "thumbsup":
      return <path d="M51 59.6 Q60 67 69 59.6" {...line} />;
    case "laptop":
      return <path d="M54 61.4 Q60 64.4 66.4 60.6" {...line} />;
    case "sad":
      return <path d="M53.6 64.6 Q60 59.4 66.4 64.6" {...line} />;
    case "think":
      return <path d="M55 62.6 Q60 60.8 66 61.6" {...line} />;
    case "clipboard":
      // concentration: a straight mouth, tongue out at the corner
      return (
        <g>
          <ellipse cx="65.6" cy="63" rx="2.4" ry="2" fill={C.tongue} />
          <path d="M54 61.6 Q60 63.4 66 61" {...line} />
        </g>
      );
    case "surprised":
      return (
        <g>
          <ellipse cx="60" cy="63.4" rx="3.9" ry="4.8" fill={C.ink} />
          <ellipse cx="60" cy="65.8" rx="2.3" ry="1.2" fill={C.tongue} />
        </g>
      );
    case "shrug":
      return <path d="M52.6 62.6 Q56.4 60 60 62.4 Q63.6 64.8 67.4 62.2" {...line} />;
    case "facepalm":
      return <path d="M53.4 63.6 Q56.8 61 60 62.8 Q63.2 64.6 66.6 62" {...line} />;
    case "sleep":
      return <ellipse className={animated ? styles.snore : undefined} cx="60" cy="62.6" rx="2.4" ry="2.8" fill={C.ink} />;
    case "angry":
      return <path d="M53 63.4 Q60 60.2 67 63.4" {...line} strokeWidth={2.9} />;
    case "whistle":
      return null;
    default:
      // idle: a confident, lopsided smirk
      return <path d="M53 61.4 Q60.4 65.6 68.4 58.8" {...line} />;
  }
}
