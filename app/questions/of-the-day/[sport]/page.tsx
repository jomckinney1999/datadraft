import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { leagueDay, questionOfTheDay } from "@/lib/questions";
import { isSportLive } from "@/lib/sport";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The chosen sport's SQL Question of the Day. The sport switch on a question
 * page lands here, because the question URL is one problem and can't become
 * another sport's daily by changing a stored preference.
 */
export default async function SportDailyPage({ params: paramsIn }: { params: Promise<{ sport: string }> }) {
  const params = await paramsIn;
  const sport = isSportLive(params.sport) ? params.sport : "nfl";
  redirect(`/questions/${questionOfTheDay(leagueDay(), "sql", sport).id}`);
}
