import type { Metadata } from "next";
import AppNav from "@/components/app-nav";
import SqlTeasers from "@/components/sql-teasers";
import { TEASERS } from "@/lib/teasers";

export const metadata: Metadata = {
  title: "SQL Teasers — DataDraft",
  description:
    "Quick SQL brain teasers, multiple choice and Duolingo style: read a query, pick what it returns. NULL traps, joins, window functions and more, five at a time, no typing.",
  alternates: { canonical: "/questions/teasers" },
};

export default function TeasersPage() {
  // The bank is small (~50 teasers, no answer keys worth hiding), so it
  // comes down with the page rather than behind a dynamic import.
  return (
    <>
      <AppNav back="/questions" backLabel="all questions" />
      <main className="mx-auto min-h-screen w-full max-w-6xl px-4 pb-0 pt-6 sm:px-6">
        <SqlTeasers teasers={TEASERS} />
      </main>
    </>
  );
}
