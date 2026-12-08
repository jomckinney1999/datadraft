import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/legal-page";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * The beta terms. Short on purpose: nothing is for sale during the beta, so
 * there's no billing, refund or subscription language here. Those live in
 * docs/legal/ as drafts and join this page, after review, the day the Season
 * Pass goes on sale (docs/OFFER.md §9).
 */

const UPDATED = "December 8, 2026";

export const metadata: Metadata = {
  title: "Terms — DataDraft",
  description: "The terms for using DataDraft during its free beta.",
  alternates: { canonical: "/terms" },
};

const mail = <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "beta",
    title: "It's a free beta",
    body: (
      <>
        <p>
          DataDraft is free while it&apos;s in beta, and nothing on it is for sale. Features marked Season Pass are open
          to everyone for now. We&apos;re still building, so things will change, move, break now and then, or be taken
          away, and some of it may become paid later. We&apos;ll say so clearly before anything you use stops being
          free, and you&apos;ll never be charged without choosing to buy something.
        </p>
      </>
    ),
  },
  {
    id: "who",
    title: "Who can use it",
    body: (
      <p>
        You need to be at least 13. If you&apos;re under 18, check with a parent or guardian first. You can use the site
        without an account; an account just keeps your progress across devices.
      </p>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <ul>
        <li>One account per person, and keep your password (or the email or Google or GitHub account you sign in with) to yourself.</li>
        <li>You&apos;re responsible for what happens under your account. If you think someone else is using it, change your password and email {mail}.</li>
        <li>
          You can delete your account at any time from the <Link href="/account">account page</Link>. What happens to
          your data is in the <Link href="/privacy">privacy notice</Link>.
        </li>
      </ul>
    ),
  },
  {
    id: "use",
    title: "Using it fairly",
    body: (
      <>
        <p>Please don&apos;t:</p>
        <ul>
          <li>try to break, overload or get around the site&apos;s limits (including the AI tutor&apos;s daily limit),</li>
          <li>scrape or copy the questions, lessons or answer keys in bulk to publish or sell elsewhere,</li>
          <li>upload a profile picture you don&apos;t have the right to use, or one that&apos;s offensive,</li>
          <li>use the site to do anything unlawful, or to harass anyone.</li>
        </ul>
        <p>We may suspend an account that does these things.</p>
      </>
    ),
  },
  {
    id: "yours",
    title: "What's yours and what's ours",
    body: (
      <>
        <p>
          Your code, your answers and anything you build in a project are yours. Charts you make with Chart it are yours
          to post; please keep the data credit on them.
        </p>
        <p>
          The questions, lessons, drawings and the site itself are ours. The site&apos;s source code is public on GitHub
          for you to read and learn from. The sports data belongs to its sources and comes with their terms: NFL data
          from nflverse is CC BY 4.0, baseball data is from Retrosheet, and basketball data is from ESPN via
          sportsdataverse. The <Link href="/data">data page</Link> lists each source and its credit.
        </p>
        <p>
          DataDraft isn&apos;t affiliated with or endorsed by the NFL, MLB, the NBA, their teams, ESPN, Sleeper or any
          fantasy platform. Team logos and player photos are shown from their owners&apos; own servers to identify the
          teams and players in the data.
        </p>
      </>
    ),
  },
  {
    id: "ai",
    title: "The AI tutor",
    body: (
      <p>
        Coach&apos;s replies are written by AI and can be wrong. Treat them as a hint, not an answer. Grading on the site
        doesn&apos;t use AI: answers are checked by running your code against ours.
      </p>
    ),
  },
  {
    id: "no-advice",
    title: "Learning, not advice",
    body: (
      <p>
        DataDraft teaches data skills using sports. Nothing on it is betting, financial or career advice, and we
        don&apos;t promise any job, interview or result from using it. Sports data can contain errors, and the data on
        the site is a snapshot, so don&apos;t rely on it for anything that matters.
      </p>
    ),
  },
  {
    id: "as-is",
    title: "No guarantees",
    body: (
      <>
        <p>
          The site is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind. We
          don&apos;t guarantee it will always be up, error-free, or that progress will never be lost (keep anything
          important somewhere else too).
        </p>
        <p>
          To the extent the law allows, we aren&apos;t liable for indirect or consequential losses from using the site,
          and since the beta is free, our total liability to you is limited to $50.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes, law and contact",
    body: (
      <p>
        We&apos;ll update these terms as the site changes and show the date at the top; we&apos;ll tell account holders by
        email before a change that matters, and you can stop using the site or delete your account at any time. These
        terms are governed by the laws of the Commonwealth of Virginia, USA. Questions: {mail}.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      updated={UPDATED}
      intro={
        <p>
          These are the terms for using DataDraft (getdatadraft.com) during its free beta. They&apos;re short and in plain
          words. By using the site, you agree to them.
        </p>
      }
      sections={SECTIONS}
    />
  );
}
