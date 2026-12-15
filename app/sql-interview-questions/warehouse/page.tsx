import type { Metadata } from "next";
import Link from "next/link";
import AppNav from "@/components/app-nav";
import SiteFooter from "@/components/site-footer";
import { WAREHOUSE_NOTES, WAREHOUSE_NOTES_PATH } from "@/lib/warehouse-dialects";
import { SITE_URL } from "@/lib/site";
import { SITE_CARD } from "@/lib/site-meta";

const TITLE = "When the same SQL leaves SQLite";
const DESCRIPTION =
  "Distribution, sort keys, COPY, and workload: what changes on Redshift, Snowflake, and BigQuery. The queries are still graded in the browser.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${WAREHOUSE_NOTES_PATH}` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}${WAREHOUSE_NOTES_PATH}`,
    images: [SITE_CARD],
  },
};

const COLUMNS: { key: "here" | "redshift" | "snowflake" | "bigquery"; label: string }[] = [
  { key: "here", label: "On this page" },
  { key: "redshift", label: "Redshift" },
  { key: "snowflake", label: "Snowflake" },
  { key: "bigquery", label: "BigQuery" },
];

export default function WarehouseNotesPage() {
  return (
    <>
      <AppNav />
      <main className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:px-6">
        <header>
          <p className="label-broadcast text-turf">sql that already runs</p>
          <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
            When the same query leaves SQLite
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft sm:text-base">
            Distribution, a sort key, COPY, and workload. The SQL stays. Where the rows live changes. Each one is a
            lesson on the data you already query. Nothing here connects to a cluster.
          </p>
          <p className="mt-3 text-sm text-ink-soft">
            <Link href="/learn/sa-leave-l1" className="font-semibold text-turf underline underline-offset-2 hover:text-ink">
              Start the lessons
            </Link>
          </p>
        </header>

        <div className="mt-10 space-y-6">
          {WAREHOUSE_NOTES.map((note) => (
            <section key={note.id} id={note.id} className="surface scroll-mt-20 rounded-2xl border border-panel-border bg-panel p-5 sm:p-6">
              <h2 className="font-display text-2xl font-bold text-ink">{note.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{note.idea}</p>
              <dl className="mt-4 space-y-3">
                {COLUMNS.map((col) => (
                  <div key={col.key}>
                    <dt className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">{col.label}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-ink">{note[col.key]}</dd>
                  </div>
                ))}
              </dl>
              <Link
                href={`/learn/${note.lessonId}`}
                className="mt-4 inline-block font-mono text-[11px] font-bold uppercase tracking-wider text-turf hover:underline"
              >
                Grade it →
              </Link>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
