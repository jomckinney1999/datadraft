import Link from "next/link";
import type { Metadata } from "next";
import {
  DOWNLOADS,
  LATEST,
  LEAGUE_META,
  PROVENANCE,
  SEASON_SPAN,
  SOURCES,
} from "@/lib/data-source";
import AppNav from "@/components/app-nav";
import { SoonTag } from "@/components/coming-soon";
import { COMING_SOON, isSportLive } from "@/lib/sport";
import {
  APP_DOWNLOADS,
  APP_PROVENANCE,
  MLB_CREDIT,
  MLB_DOWNLOADS,
  MLB_PROVENANCE,
  NBA_CREDIT,
  NBA_DOWNLOADS,
  NBA_PROVENANCE,
  PLAYS_PROVENANCE,
  SHOP_DOWNLOADS,
  SHOP_PROVENANCE,
} from "@/lib/practice-schemas";
import type { TableProvenance } from "@/lib/data-source";

export const metadata: Metadata = {
  title: "Where the data comes from — DataDraft",
  description:
    "The NFL statistics and fantasy data behind every DataDraft lesson: the sources, the licences, exactly how much of each table is real, and how to download it yourself.",
};

export default function DataPage() {
  return (
    <>
      <AppNav />
      <main className="mx-auto min-h-screen w-full max-w-3xl px-5 pb-12 pt-8">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="label-broadcast text-turf">the numbers</p>
            <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">
              Where the data comes from
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
              Every stat you query in a lesson is a real NFL result you can check
              against any box score. It is free, it is public, and this page tells
              you exactly where to get it.
            </p>
          </div>
        </header>

        {/* ── the source ── */}
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">The sources</h2>
          {SOURCES.map((src) => (
            <div
              key={src.id}
              className="surface mt-3 border border-panel-border bg-panel/40 p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <a
                  href={src.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="font-mono text-[15px] font-semibold text-turf underline underline-offset-4 hover:text-gold"
                >
                  {src.name}
                </a>
                <a
                  href={src.licenceUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="border border-panel-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted hover:border-turf/50 hover:text-turf"
                >
                  {src.licence}
                </a>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {src.provides}
              </p>
              <a
                href={src.downloadUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-4 inline-block border border-turf bg-turf/15 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-turf transition-colors hover:bg-turf/25"
              >
                {src.downloadLabel}
              </a>
              <p className="mt-3 font-mono text-[11px] leading-relaxed text-ink-muted">
                {src.creditNote}
              </p>
            </div>
          ))}
        </section>

        {/* ── what's real ── */}
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">
            What is real, and what is not
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            The stat lines are real, and so is the waiver wire: it is
            Sleeper&apos;s, from week {LEAGUE_META.wireWeek} of{" "}
            {LEAGUE_META.season}. The rosters are a draft run on real Sleeper ADP.
            The order players went in is real, but the five managers are ours,
            because a real league&apos;s rosters belong to the people in it. We
            would rather say exactly that than let you assume more. Some
            questions also use <code className="font-mono text-[12px] text-turf">plays</code>,
            the real play-by-play of the 2025 season, one row per snap.{" "}
            <Link href="/questions?data=plays" className="text-turf underline underline-offset-2 hover:text-gold">
              Practice on it →
            </Link>
          </p>
          <div className="mt-4 space-y-2">
            {[...PROVENANCE, PLAYS_PROVENANCE].map((t) => (
              <div
                key={t.table}
                className="surface flex flex-col gap-1.5 border border-panel-border bg-panel/30 p-4 sm:flex-row sm:items-start sm:gap-4"
              >
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                      t.kind === "real"
                        ? "border-turf/60 bg-turf/10 text-turf"
                        : "border-gold/60 bg-gold/10 text-gold"
                    }`}
                  >
                    {t.label}
                  </span>
                  <code className="font-mono text-[12px] text-ink">
                    {t.table}
                  </code>
                </div>
                <p className="text-[13px] leading-relaxed text-ink-soft">
                  {t.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── the invented practice data ── */}
        <InventedDataset
          id="practice-store"
          title="The practice store (invented)"
          intro="Some questions in the bank use a second database: Gridiron Goods, an online fan store we made up. Its customers, orders and sales are invented, and every question on it says so. It exists because a real SQL screen hands you a schema you have never seen, usually a shop, and practicing only on one league makes the first unfamiliar table harder than it needs to be. It is generated from a fixed seed, so every answer stays put, and it is messy on purpose: missing states, cancelled and returned orders, and a price rise halfway through the year."
          tables={SHOP_PROVENANCE}
          downloads={SHOP_DOWNLOADS}
          practice="/questions?data=store"
        />
        <InventedDataset
          id="practice-app"
          title="The practice app (invented)"
          intro="The product-analytics questions use Benchwarmer, a fantasy football app we made up: its users, everything they did in the app, and who paid for Pro. Daily actives, retention, funnels, sessions and recurring revenue are what analyst screens at app companies ask about, and no real app's event log could be published, so this one is invented and labelled that way. It is generated from a fixed seed and shaped like real product data: a draft-season signup rush, Sunday spikes, a funnel that leaks, and duplicate events from a retrying client."
          tables={APP_PROVENANCE}
          downloads={APP_DOWNLOADS}
          practice="/questions?data=app"
        />
        <InventedDataset
          id="mlb"
          title="Baseball (real)"
          intro="The baseball questions run on Retrosheet's game files: every regular-season game of 2023, 2024 and 2025, and every batting and pitching line of 2025, one row per player per game. Retrosheet is a volunteer project that has recorded nearly every game since the 1890s and gives it away; its terms ask for the notice below wherever the data is used. Team codes are mapped from Retrosheet's (LAN, NYA) to the scoreboard's (LAD, NYY). The 2026 season joins when Retrosheet publishes it."
          tables={MLB_PROVENANCE}
          downloads={MLB_DOWNLOADS}
          practice="/questions?sport=mlb"
          soon={!isSportLive("mlb")}
          credit={MLB_CREDIT}
        />
        <InventedDataset
          id="nba"
          title="Basketball (real)"
          intro="The basketball questions run on ESPN's box scores as published by sportsdataverse (the hoopR project, from the same open-source family as nflverse): every game of 2023-24, 2024-25 and 2025-26, and every 2025-26 regular-season box score. The NBA Cup final is labelled, because ESPN files it with the regular season even though it doesn't count in the standings. ESPN's three-letter codes are mapped to the league's (GS to GSW, NY to NYK)."
          tables={NBA_PROVENANCE}
          downloads={NBA_DOWNLOADS}
          practice="/questions?sport=nba"
          soon={!isSportLive("nba")}
          credit={NBA_CREDIT}
        />

        {/* ── downloads ── */}
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-ink">
            Take the data with you
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            These are the exact tables the lessons load — not a sample of them.
            Open them in Excel, load them into your own database, or point pandas
            at them and redo every exercise in your own tool.
          </p>
          <div className="mt-4 space-y-2">
            {DOWNLOADS.map((d) => (
              <a
                key={d.file}
                href={d.file}
                download
                className="surface flex items-center justify-between gap-4 border border-panel-border bg-panel/30 px-4 py-3 transition-colors hover:border-turf/50 hover:bg-panel/60"
              >
                <span className="min-w-0">
                  <span className="block font-mono text-[13px] text-turf">
                    {d.label}
                  </span>
                  <span className="mt-0.5 block text-[12px] text-ink-muted">
                    {d.note}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  CSV ↓
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* ── coverage ── */}
        <section className="surface mt-10 border border-panel-border bg-panel/40 p-5">
          <h2 className="font-display text-lg font-bold text-ink">
            What is covered
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Regular seasons from {SEASON_SPAN}, PPR scoring, one row per game a
            player actually played. The newest season stops at its last
            completed week when the lesson data was built, and the lesson data
            is pinned: it is rebuilt by hand, so an answer never changes under
            you mid-course. The {LATEST.season} season is live elsewhere on the
            site. Missed games are absent rather than recorded as zero, which is
            why <code className="font-mono text-[12px] text-turf">COUNT(*)</code>{" "}
            on a player returns the games they played and not a tidy 17 — and why
            the JOIN lessons have something real to teach.
          </p>
          {COMING_SOON && (
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              {COMING_SOON} The data they will run on is listed above.
            </p>
          )}
        </section>

        <div className="mt-10 flex flex-wrap gap-3 border-t border-panel-border pt-6">
          <Link
            href="/learn"
            className="border border-turf bg-turf/15 px-5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-turf transition-colors hover:bg-turf/25"
          >
            Start a course
          </Link>
          <Link
            href="/field"
            className="border border-panel-border px-5 py-2.5 font-mono text-[11px] uppercase tracking-widest text-ink-muted transition-colors hover:border-turf/50 hover:text-turf"
          >
            Query it yourself
          </Link>
        </div>
      </main>
    </>
  );
}

function InventedDataset({
  id,
  title,
  intro,
  tables,
  downloads,
  practice,
  credit,
  soon = false,
}: {
  id: string;
  title: string;
  intro: string;
  tables: TableProvenance[];
  downloads: { file: string; label: string }[];
  practice: string;
  /** A real source's attribution, shown in full under the intro. */
  credit?: string;
  /** A sport that isn't open yet: listed and labelled, with nothing to press. */
  soon?: boolean;
}) {
  return (
    <section id={id} className="mt-10 scroll-mt-20">
      <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-xl font-bold text-ink">
        {title}
        {soon && <SoonTag />}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{intro}</p>
      {credit && <p className="mt-2 border-l-2 border-ice/60 pl-3 text-[13px] leading-relaxed text-ink">{credit}</p>}
      <div className="mt-4 space-y-2">
        {tables.map((t) => (
          <div
            key={t.table}
            className="surface flex flex-col gap-1.5 border border-panel-border bg-panel/30 p-4 sm:flex-row sm:items-start sm:gap-4"
          >
            <div className="flex shrink-0 items-center gap-2">
              <span className="border border-ice/60 bg-ice/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ice">
                {t.label}
              </span>
              <code className="font-mono text-[12px] text-ink">{t.table}</code>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-soft">
              {/* The section already says it's invented; drop the repeat. */}
              {t.note.replace(/^(Invented|Real)\.[^.]*\.\s*(\([^)]*\)\.\s*)?/, "")}
            </p>
          </div>
        ))}
      </div>
      {!soon && (
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link
          href={practice}
          className="border border-turf bg-turf/15 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-turf transition-colors hover:bg-turf/25"
        >
          Practice on it →
        </Link>
        {downloads.map((d) => (
          <a
            key={d.file}
            href={d.file}
            download
            className="border border-panel-border px-3 py-1.5 font-mono text-[11px] text-ice transition-colors hover:border-ice/50 hover:bg-panel/60"
          >
            {d.label} ↓
          </a>
        ))}
      </div>
      )}
    </section>
  );
}
