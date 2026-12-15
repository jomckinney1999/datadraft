import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection } from "@/components/legal-page";
import { SUPPORT_EMAIL } from "@/lib/site";

/**
 * The beta privacy notice. It describes what the site does today, not what
 * the full launch plans to do (that's docs/legal/privacy-policy.md, still a
 * draft). When the site starts collecting something new or sending it
 * somewhere new, this page changes in the same commit.
 */

const UPDATED = "December 8, 2026";

export const metadata: Metadata = {
  title: "Privacy — DataDraft",
  description: "What DataDraft collects during the free beta, why, who else sees it, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

const mail = <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;

const SECTIONS: LegalSection[] = [
  {
    id: "short-version",
    title: "The short version",
    body: (
      <ul>
        <li>You can use all of DataDraft without an account. Then your progress stays in your own browser and we never see it.</li>
        <li>If you make an account, we keep your email address and your progress, so it follows you between devices.</li>
        <li>We don&apos;t sell your data, show ads, or share it with advertisers or data brokers.</li>
        <li>You can delete your account, and the progress stored on it, yourself from the account page.</li>
      </ul>
    ),
  },
  {
    id: "browser",
    title: "What stays in your browser",
    body: (
      <>
        <p>
          Your progress (lessons, solved questions, streaks, XP), your code drafts, saved questions, game results and
          settings like your sport and the look, and your profile picture, are kept in your browser&apos;s local storage. That isn&apos;t a cookie and
          isn&apos;t sent to us unless you sign in (see below). Clearing your browser&apos;s site data removes it.
        </p>
        <p>
          Your code runs in your browser too: SQL, Python, R and Excel answers are checked on your device, not on our
          servers. A league you load on the League Scorecard is fetched straight from Sleeper by your browser and never
          reaches us.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "If you make an account",
    body: (
      <>
        <p>An account is optional. If you create one, we store:</p>
        <ul>
          <li>
            <strong>Your email address</strong>, and a password if you set one. Passwords are stored hashed by our
            database provider; we never see them.
          </li>
          <li>
            <strong>If you sign in with Google or GitHub</strong>, what they share for sign-in: your email, your name and
            your profile picture link. We use the email to sign you in and don&apos;t post anything to either account.
          </li>
          <li>
            <strong>Your progress</strong>: the same things kept in your browser (lessons, solved questions, streaks, XP,
            attempts, your sport, team and username, and your Roll Call board and scores), so it can sync between
            devices, and so each day&apos;s Roll Call is played once.
          </li>
          <li>
            <strong>Your profile picture</strong>, if you choose one: which kind (a photo, your Google or GitHub
            picture, your team&apos;s crest or your initials) and, for a photo you upload, a small copy (256 by 256
            pixels, cropped in your browser). It&apos;s stored on your account row, not at a public address, and
            isn&apos;t shown to anyone else. Remove it or switch to initials any time on the account page.
          </li>
          <li>
            <strong>How many times you&apos;ve asked Coach today</strong>, to keep the AI tutor within its daily limit.
          </li>
        </ul>
        <p>
          We use this only to run your account: to sign you in, sync your progress and send the emails you ask for
          (confirming your address, a password reset or a sign-in link). We don&apos;t send marketing email.
        </p>
      </>
    ),
  },
  {
    id: "coach",
    title: "The AI tutor (Coach)",
    body: (
      <>
        <p>
          When you press <strong>Ask Coach</strong>, the question you&apos;re on, your answer, and our notes on it
          (Query Doctor&apos;s findings, or the answer key when you&apos;ve asked why yours was wrong) are sent through
          Vercel&apos;s AI Gateway to an OpenAI model, which writes the reply. Nothing is sent unless you press the
          button, and we don&apos;t send your name or email with it.
        </p>
        <p>
          Coach&apos;s replies are written by AI. They can be wrong, so the question&apos;s own hints and the graded
          answer are what to trust.
        </p>
      </>
    ),
  },
  {
    id: "waitlist",
    title: "The waitlist and feedback",
    body: (
      <p>
        If you join the Season Pass waitlist, we keep the email you give us and what you said you were interested in, to
        tell you when it opens. If you send feedback, it arrives as an ordinary email to {mail}, and we keep it to deal
        with what you reported.
      </p>
    ),
  },
  {
    id: "automatic",
    title: "What’s recorded automatically",
    body: (
      <>
        <ul>
          <li>
            <strong>Page analytics.</strong> We use Vercel Web Analytics, which counts page views without cookies and
            without following you across other sites. For each view it records the page&apos;s path (with the query
            string removed, plus a short marker when you came through one of our share links), the site that sent you,
            and your country, browser, operating system and kind of device.
          </li>
          <li>
            <strong>Error reports.</strong> When a page breaks in your browser it sends us a short report so we can fix
            it: the error, where in our code it happened, the page&apos;s path without the query string, and your
            browser&apos;s user agent. Anything in it that looks like an email address is masked. These go to our
            hosting provider&apos;s logs.
          </li>
          <li>
            <strong>Server logs.</strong> Like any website, our hosting provider logs requests, including your IP
            address, for security and to keep the site running.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: (
      <p>
        We set cookies only to keep you signed in, and only once you sign in. Our analytics set none. If you use
        &ldquo;Continue with Google&rdquo; on the account page, Google&apos;s sign-in button is loaded from Google and may
        set Google&apos;s own cookies, under Google&apos;s privacy policy.
      </p>
    ),
  },
  {
    id: "others",
    title: "Who else handles it",
    body: (
      <>
        <p>Only the services needed to run the site:</p>
        <ul>
          <li><strong>Vercel</strong>: hosting, logs, analytics and the AI Gateway.</li>
          <li><strong>Supabase</strong>: the database and sign-in, for accounts, progress and the waitlist.</li>
          <li><strong>Brevo</strong>: sends the sign-in, confirmation and password-reset emails.</li>
          <li><strong>OpenAI</strong>: writes Coach&apos;s replies, only when you ask Coach (see above).</li>
          <li><strong>Google and GitHub</strong>: only if you choose to sign in with them.</li>
        </ul>
        <p>
          Some pages also load files from other sites, which then see your IP address as any website would: team logos
          and player photos from ESPN&apos;s and the NFL&apos;s image servers, and the Python and R engines from
          jsDelivr and r-wasm.org the first time you run Python or R.
        </p>
      </>
    ),
  },
  {
    id: "keeping",
    title: "How long we keep it, and deleting it",
    body: (
      <>
        <p>
          We keep your account and its progress until you delete it. To delete it, go to the{" "}
          <Link href="/account">account page</Link>, sign in and choose Delete account. That removes your sign-in and the
          progress stored on the account, and clears this browser&apos;s copy when you confirm.
        </p>
        <p>
          Download my progress, on the <Link href="/account">account page</Link>, saves what this browser keeps as
          a file. To get a copy of what we hold about you, correct it, or have a waitlist entry removed, email {mail}
          and we&apos;ll do it.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Everything travels over HTTPS, and the database only lets each account read and change its own progress. No
        system is perfectly secure, so if we ever learn that your data has been exposed, we&apos;ll tell you.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        DataDraft isn&apos;t meant for children under 13, and we don&apos;t knowingly collect their data. If you think a
        child under 13 has made an account, email {mail} and we&apos;ll delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes and contact",
    body: (
      <p>
        DataDraft is in a free beta, and this notice will change as the site does. We&apos;ll update the date at the top,
        and tell account holders by email before a change that matters. Questions about your data: {mail}.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated={UPDATED}
      intro={
        <p>
          DataDraft is a free beta, run by one person in Virginia, USA. This page says what the site collects, why,
          and who else sees it. It covers the site as it is today; when that changes, so does this page.
        </p>
      }
      sections={SECTIONS}
    />
  );
}
