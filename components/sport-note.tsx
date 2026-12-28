import Link from "next/link";
import { SportOnly } from "@/components/sport-picker";
import { MANY_SPORTS, isSportLive } from "@/lib/sport";

/**
 * An honest line on the baseball and basketball sites where a page is still
 * football underneath (courses, builds): the skill transfers, and where that
 * sport's own practice is. Hidden on the football site (`data-not-nfl`).
 */
export default function SportNote({ what }: { what: string }) {
  if (!MANY_SPORTS) return null;
  return (
    <div data-not-nfl className="mx-auto mt-4 max-w-2xl">
      {(["mlb", "nba"] as const).filter((sp) => isSportLive(sp)).map((sp) => (
        <SportOnly key={sp} sport={sp}>
          <p className="rounded-xl border border-ice/40 bg-ice/10 px-4 py-2.5 text-center text-sm leading-relaxed text-ink">
            {what} are on football data for now; the code is the same in any sport. Your{" "}
            {sp === "mlb" ? "baseball" : "basketball"} practice is in{" "}
            <Link href={`/questions?sport=${sp}`} className="font-semibold text-ice underline underline-offset-2">
              the question bank
            </Link>
            .
          </p>
        </SportOnly>
      ))}
    </div>
  );
}
