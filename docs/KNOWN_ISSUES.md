# Known issues

Real problems found and not yet fixed. Give each one where it lives, why it matters and who found it. Delete an entry when the fix ships.

- **Course cards show planned lesson counts and hours, not live ones** (found 2026-12-07 by Claude Code during the Stage 5 audit). `components/course-rail.tsx` (the landing page) shows `{course.lessons} lessons` from `lib/courses.ts`, which holds the full plan from `docs/COURSE-CATALOG.md`. For example, Tableau says 48 when 12 are live. `CLAUDE.md` says front-page numbers are counted, never planned. The fix is `liveLessons()` per module from the generated lesson index. It wasn't done in Stage 5 because Stage 5 is about what runs, not how much there is.
- **The verifier can't run R keys in Node** (long-standing). `node scripts/check-r-keys.mjs` runs them in local R by hand.
- **Locally, the verifier reports pandas download failures** in a cloud session, where Pyodide can't fetch its packages. CI on GitHub runs it in full.
- **The Season Pass paths that only run with `PAYWALL_LIVE` on have never been tested end to end:** the gates, checkout, the portal and the founding count. See `CLAUDE.md`.
- **Production sign-in is unproven** (beta roadmap A1). Migrations 0010 and 0011 were applied on 2026-12-07; 0011 was rewritten as a `coach_usage` table the browser can't write.
- **Sign-in mail comes from the verified Gmail, through Brevo, until `getdatadraft.com` is a verified sender.** A test link sent at 10:59 PM on 2026-12-07 arrived as DataDraft. Custom SMTP is on, so the old 2-an-hour built-in cap no longer applies. Supabase's own cap on a custom mailer starts at 30 an hour, and the same address still has to wait 60 seconds between requests.
- **No feedback path, no error reporting, no published policies.** See the beta roadmap, A5–A7.
