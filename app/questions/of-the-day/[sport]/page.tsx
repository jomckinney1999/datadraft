import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leagueDay, questionOfTheDay } from "@/lib/questions";
import { isSport } from "@/lib/sport";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The chosen sport's SQL Question of the Day. The sport switch on a question
 * page lands here, because the question URL is one problem and can't become
 * another sport's daily by changing a stored preference.
 */
export default function SportDailyPage({ params }: { params: { sport: string } }) {
  const sport = isSport(params.sport) ? params.sport : "nfl";
  redirect(`/questions/${questionOfTheDay(leagueDay(), "sql", sport).id}`);
}
