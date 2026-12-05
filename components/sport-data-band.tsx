import Link from "next/link";
import { FaceCluster } from "@/components/face-cluster";
import { MLB_CREDIT, NBA_CREDIT } from "@/lib/practice-schemas";
import { SPORT_FACTS } from "@/lib/sport-facts.generated";
import { MLB_STARS, NBA_STARS } from "@/lib/sport-headshots.generated";
import { sportInfo } from "@/lib/sport";
import type { FeaturedPlayer } from "@/lib/question-players";

/**
 * The baseball and basketball sites' version of the landing page's league
 * sections (2026-12-05). Football has Chart your league and this week's NFL
 * scores there; a baseball fan gets their league's data instead: what's on
 * file, counted from the pinned rows (lib/sport-facts.generated.ts), and the
 * stars they'll be querying. Every number is counted, never typed.
 */
export default function SportDataBand({ sport }: { sport: "mlb" | "nba" }) {
  const info = sportInfo(sport);
  const f = SPORT_FACTS[sport];
  const stars = (sport === "mlb" ? MLB_STARS : NBA_STARS).slice(0, 3);
  const faces: FeaturedPlayer[] = stars.map((p) => ({ name: p.name, url: p.url, team: p.team, sport }));
  const tiles = [
    { n: f.games.toLocaleString("en-US"), label: "Games" },
    { n: f.statLines.toLocaleString("en-US"), label: "Stat lines" },
    { n: f.players.toLocaleString("en-US"), label: "Players" },
    { n: String(f.seasons.length), label: "Seasons" },
  ];
  const tone = sport === "mlb" ? "text-ice" : "text-turf";

  return (
    <section data-reveal-section className={`${sport === "mlb" ? "wash-ice" : "wash-turf"} border-b border-panel-border`}>
      <div className="sequence relative mx-auto grid max-w-5xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_auto]">
        <div>
          <p className={`reveal label-broadcast ${tone}`}>{info.league} · the data</p>
          <h2 className="reveal mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
            Every {info.league} game from {f.seasons[0]} to {f.seasons.at(-1)}, in your browser.
          </h2>
          <p className="reveal mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
            Real {info.label.toLowerCase()} data, pinned so the answers hold still, with the quirks left in: the
            questions teach them rather than hide them. Free to download.
          </p>
          <div className="reveal mt-6 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map((t) => (
              <div key={t.label} className="surface rounded-xl border border-panel-border bg-panel px-3 py-3 text-center">
                <p className={`font-display text-2xl font-bold ${tone}`}>{t.n}</p>
                <p className="label-broadcast mt-0.5 text-[10px]">{t.label}</p>
              </div>
            ))}
          </div>
          <p className="reveal mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href={`/questions?sport=${sport}`} className="font-semibold text-gold underline-offset-2 hover:underline">
              Every {info.label.toLowerCase()} question →
            </Link>
            <Link href={`/data#${sport}`} className="font-semibold text-ink-soft underline-offset-2 hover:underline">
              Where it comes from
            </Link>
          </p>
          <p className="reveal mt-4 max-w-xl text-[11px] leading-relaxed text-ink-muted">
            {sport === "mlb" ? MLB_CREDIT : NBA_CREDIT}
          </p>
        </div>
        <div className="reveal flex flex-col items-center gap-2">
          <FaceCluster players={faces} size={104} />
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            {sport === "mlb" ? "2025's total-bases leaders" : "2025-26's top scorers"}
          </p>
        </div>
      </div>
    </section>
  );
}
