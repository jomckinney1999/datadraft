# Known issues

Real problems found and not yet fixed. Give each one where it lives, why it matters and who found it. Delete an entry when the fix ships.

- **Course cards show planned lesson counts and hours, not live ones** (found 2026-12-07 by Claude Code during the Stage 5 audit). `components/course-rail.tsx` (the landing page) shows `{course.lessons} lessons` from `lib/courses.ts`, which holds the full plan from `docs/COURSE-CATALOG.md`. For example, Tableau says 48 when 12 are live. `CLAUDE.md` says front-page numbers are counted, never planned. The fix is `liveLessons()` per module from the generated lesson index. It wasn't done in Stage 5 because Stage 5 is about what runs, not how much there is.
- **The verifier can't run R keys in Node** (long-standing). `node scripts/check-r-keys.mjs` runs them in local R by hand.
- **Locally, the verifier reports pandas download failures** in a cloud session, where Pyodide can't fetch its packages. CI on GitHub runs it in full.
- **The Season Pass paths that only run with `PAYWALL_LIVE` on have never been tested end to end:** the gates, checkout, the portal and the founding count. See `CLAUDE.md`.
- **Production sign-in is unproven** (beta roadmap A1). Migrations 0010 and 0011 were applied on 2026-12-07; 0011 was rewritten as a `coach_usage` table the browser can't write.
- **Supabase's built-in mailer** sends only a few emails an hour. It's kept for the beta on the owner's call; custom SMTP is needed before a larger cohort.
- **No feedback path, no error reporting, no published policies.** See the beta roadmap, A5–A7.
