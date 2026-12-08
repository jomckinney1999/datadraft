/**
 * Easy / Medium / Hard, coloured the same way everywhere.
 *
 * Shared by the question bank and the project catalogue so a learner learns
 * the colour once. Green is not "correct" here and gold is not "reward" —
 * they are a ramp, and the ramp only reads as one if it is identical on both
 * surfaces.
 *
 * A question can also carry a daily tier (lib/question-meta.ts): Rookie is
 * the gentle end of Easy (turf, filled), Hall of Fame the top of Hard (gold,
 * filled, with a star). Pass `tier` and the chip says that instead.
 */

export type ChipDifficulty = "easy" | "medium" | "hard";

const STYLE: Record<ChipDifficulty, string> = {
  easy: "border-turf/50 bg-turf/10 text-turf",
  medium: "border-ice/50 bg-ice/10 text-ice",
  hard: "border-gold/50 bg-gold/10 text-gold",
};

const LABEL: Record<ChipDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const TIER_STYLE = {
  rookie: "border-turf/70 bg-turf/20 text-turf",
  hof: "border-gold bg-gold/25 text-gold",
} as const;

export default function DifficultyChip({
  difficulty,
  tier,
  className = "",
}: {
  difficulty: ChipDifficulty;
  tier?: "rookie" | "hof";
  className?: string;
}) {
  const style = tier ? TIER_STYLE[tier] : STYLE[difficulty];
  return (
    <span
      data-diff={difficulty}
      data-tier={tier}
      title={tier === "rookie" ? "Rookie: one table, one idea" : tier === "hof" ? "Hall of Fame: the hardest in the bank" : undefined}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest ${style} ${className}`}
    >
      {tier === "hof" && <span aria-hidden>★</span>}
      {tier === "rookie" ? "Rookie" : tier === "hof" ? "Hall of Fame" : LABEL[difficulty]}
    </span>
  );
}
