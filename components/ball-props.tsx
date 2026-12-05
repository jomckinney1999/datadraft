/**
 * A baseball and a basketball, the two props every baseball and basketball
 * drawing uses. Their own small module so the sport picker (on the home
 * page, the bank and the dashboard) can draw its icons without shipping all
 * thirty question scenes in components/question-art-sports.tsx.
 */

import { N, c, r1 } from "@/components/art-kit";

/** A baseball: white, red stitching on two seams. */
export function Baseball({ x, y, r = 14 }: { x: number; y: number; r?: number }) {
  const k = r / 14;
  return (
    <g>
      {/* Leather and outline are fixed (--c-ball / --c-ball-line), not the
          kit's ink and night, which swap in light mode: a baseball is white
          with a dark edge in either theme. */}
      <circle cx={x} cy={y} r={r} fill={c("ball")} stroke={c("ball-line")} strokeWidth="2" />
      <path
        d={`M${r1(x - 9 * k)} ${r1(y - 10 * k)} Q${r1(x - 3 * k)} ${y} ${r1(x - 9 * k)} ${r1(y + 10 * k)} M${r1(x + 9 * k)} ${r1(y - 10 * k)} Q${r1(x + 3 * k)} ${y} ${r1(x + 9 * k)} ${r1(y + 10 * k)}`}
        fill="none"
        stroke={c("gold-dim")}
        strokeWidth="1.6"
        strokeDasharray="2 2"
      />
    </g>
  );
}

/** A basketball: orange-gold with its black seams. */
export function Basketball({ x, y, r = 16 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={c("gold")} stroke={N} strokeWidth="2" />
      <path
        d={`M${x - r} ${y} H${x + r} M${x} ${y - r} V${y + r} M${r1(x - r * 0.7)} ${r1(y - r * 0.7)} Q${x} ${y} ${r1(x - r * 0.7)} ${r1(y + r * 0.7)} M${r1(x + r * 0.7)} ${r1(y - r * 0.7)} Q${x} ${y} ${r1(x + r * 0.7)} ${r1(y + r * 0.7)}`}
        fill="none"
        stroke={N}
        strokeWidth="1.6"
      />
    </g>
  );
}

