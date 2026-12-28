import type { Metadata } from "next";
import AppNav from "@/components/app-nav";
import QuestionArt from "@/components/question-art";
import SportLocked from "@/components/sport-locked";
import StatDuel from "@/components/stat-duel";
import { leagueDay, questionOfTheDay } from "@/lib/questions";
import { dailyDuel } from "@/lib/stat-duel";
import { parseDuelResult } from "@/lib/daily-share";
import { sportDuel } from "@/lib/sport-duel";
import { LIVE_LEAGUES, LIVE_SPORTS, isSport, isSportLive, sportInfo, type Sport } from "@/lib/sport";
import { SportOnly } from "@/components/sport-picker";

type Props = { searchParams: Promise<{ r?: string; sport?: string }> };

const TITLE = "Stat Duel — DataDraft";
const DESCRIPTION =
  `Five head-to-head questions on real ${LIVE_LEAGUES} numbers, every day. Pick who had more, then see the SQL that proves it.`;

/**
 * A shared link carries the sharer's result (`?r=1-GGRGG`), so its preview
 * card shows the score to beat; a bare link previews today's first matchup.
 * Reading the link makes this page render per request, which is cheap — the
 * duel is a few milliseconds of arithmetic over pinned data.
 */
export async function generateMetadata({ searchParams: searchParamsIn }: Props): Promise<Metadata> {
  const searchParams = await searchParamsIn;
  const result = parseDuelResult(searchParams.r);
  const image = result ? `/api/og/duel?r=${searchParams.r}` : `/api/og/duel?d=${leagueDay()}`;
  const title = result ? `Stat Duel #${result.number}: ${result.score}/5. Can you beat it?` : TITLE;
  return {
    title,
    description: DESCRIPTION,
    // A challenge link's og:url keeps its ?r=, or Facebook would follow the
    // page's canonical (the bare duel) and preview that instead of the score.
    openGraph: {
      title,
      description: DESCRIPTION,
      url: result ? `/questions/duel?r=${searchParams.r}` : "/questions/duel",
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description: DESCRIPTION, images: [image] },
  };
}

export default async function DuelPage({ searchParams: searchParamsIn }: Props) {
  const searchParams = await searchParamsIn;
  // Resolved on the server, never in the browser, so every visitor and the
  // server agree on today's five.
  const day = leagueDay();
  const challenge = parseDuelResult(searchParams.r);
  // A link that names a sport (a baseball or basketball challenge, or
  // ?sport=mlb) opens that duel; a football challenge has none. A bare link
  // renders every open sport's and CSS shows the chosen one, before first paint.
  const named: Sport | null = isSport(searchParams.sport) ? searchParams.sport : challenge ? "nfl" : null;
  if (named && !isSportLive(named)) {
    return (
      <SportLocked
        sport={named}
        what={`The ${sportInfo(named).label.toLowerCase()} Stat Duel`}
        art={<QuestionArt art="scale" className="absolute inset-0 h-full w-full" />}
      />
    );
  }
  const duelFor = (sport: Sport) => (
    <StatDuel
      key={sport}
      sport={sport}
      duel={sport === "nfl" ? dailyDuel(day) : sportDuel(day, sport)}
      qotdId={questionOfTheDay(day, "sql", sport).id}
      challenge={named === sport ? challenge : null}
    />
  );
  return (
    <>
      <AppNav back="/questions" backLabel="all questions" />
      <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-24 pt-8 sm:px-6">
        {named
          ? duelFor(named)
          : LIVE_SPORTS.map((s) => (
              <SportOnly key={s} sport={s}>
                {duelFor(s)}
              </SportOnly>
            ))}
      </main>
    </>
  );
}
