import { Football } from "@/components/art-kit";
import { Baseball, Basketball } from "@/components/ball-props";
import type { Sport } from "@/lib/sport";

/** Each sport's ball, for pickers, the nav's switcher and the sport screen. */
export default function SportIcon({ sport, className = "h-9 w-9" }: { sport: Sport; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden>
      {sport === "nfl" && <Football x={20} y={20} rx={15} />}
      {sport === "mlb" && <Baseball x={20} y={20} r={14} />}
      {sport === "nba" && <Basketball x={20} y={20} r={15} />}
    </svg>
  );
}
