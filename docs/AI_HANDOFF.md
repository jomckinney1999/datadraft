# AI handoff

The live handoff between Claude Code and Grok Build. Put the newest entry first. Each entry covers what was done, what was verified and how, what's still open, and anything the owner has to decide. **Don't trust a "planned" line here. Check the code first.** `CLAUDE.md` is the project's standing rulebook, `docs/ROADMAP.md` is the plan and its statuses, and `docs/HANDOFF.md` is the August 2026 handoff, kept as history.

## 2026-12-08 · Grok Build · Content quality, started. Beta stages paused.

**What was done:** The owner paused the beta operations board (phone pass still open, nobody invited) and assigned educational content to this workstream. Five docs, no lesson or question text changed:

- `docs/CONTENT_INVENTORY.md`
- `docs/CONTENT_QUALITY_AUDIT.md`
- `docs/CONTENT_QUALITY_ROADMAP.md`
- `docs/CONTENT_STYLE_GUIDE.md`
- `docs/CONTENT_REVIEW_CHECKLIST.md`

**Verified by reading, not by a full reread of every lesson:** course and question counts were taken from the curriculum files and the question bank. Scored examples are the ones quoted in the audit. `docs/QUESTION-AUDIT.md` (2026-12-07) already ran the bank keys; this pass did not rerun them. `docs/ROADMAP.md` statuses were not touched.

**Shipped the same day:** `u1-l1` in `lib/curriculum.ts`. Four walk-in beats instead of eight. The waiver-wire hint no longer contains the statement. The duplicate rosters query was removed. The lesson id and the remaining keys are unchanged.

**Still open:** CQ-7 is underway, one unit at a time. Season Math (`u4`) through Championship Sunday (`u23`) explains that only restated the right answer, or named the winner, now name the miss. Next is Calculations (`sf-calc`), then SQL Functions (`sf-fn`). Those two were not opened in the forward pass. Keys were not changed. Claude Code still owns auth, UI, infrastructure, and launch readiness.

## 2026-12-07 (evening) · Claude Code · Beta stages 1, 5, 18

**What was done:**
- **Stage 5 verified on production:** the owner signed up, and the database shows the user, a profile, a session and a progress row with solved questions and attempts.
- **Fixed the blank sign-up intro in the Minimal look.** In `app/globals.css`, `.cutscene-bubble > [aria-hidden]` is now `> span[aria-hidden]`. It had hidden the spoken line in every cutscene bubble.
- **Stage 18 built:**
  - `SUPPORT_EMAIL` and `feedbackHref` in `lib/site.ts`.
  - `components/feedback-link.tsx`, placed in the app nav drawer, the dashboard, the account page, `app/error.tsx` and the site footer.
- **Roadmaps:**
  - `docs/ROADMAP.md` now mirrors the owner's canvas (stages 1–12 Done).
  - Beta roadmap: stages 1 and 5 Done, 6 Now, 9 and 18 Next.
- **Status map for the owner:** https://claude.ai/artifact/5iG4L1roqYbfBXdhzE89EN. It's a picture of the two docs and can't edit statuses.

**Needs a deploy (merge to main):** the Coach meter route, the intro fix and the feedback links.

**Stage 6, built (2026-12-07), waiting on the owner's live check:** a profile menu at the top right (`components/profile-menu.tsx`), one sign-out that saves first (`lib/sign-out.ts`), and `signedInUser()` making every account route answer 401 when signed out. Owls are replaced by team logos or a placeholder. Still to do on production: refresh, browser restart, sign-out and a second tab. Then the second-device pull for stage 9.

## 2026-12-07 · Claude Code · Beta readiness audit, and the first Stage 1 fix

**What was done:**
- Wrote `docs/BETA_READINESS_ROADMAP.md`: 28 stages, a feature inventory, P0/P1 list, assessments and a plan. It's separate from `docs/ROADMAP.md`, which is unchanged.
- First fix from Stage 1:
  - `app/account/page.tsx`: while signed out, the sign-in card now comes before the player card and the waitlist box.
  - `components/locker-card.tsx`: the grid no longer overflows on phones.

**Verified:**
- A Playwright sweep of 14 pages at 375 and 1366 px.
- The account page before and after the fix.
- API routes probed locally.
- Production Supabase queried read-only: migrations, grants, and row counts only (no personal data read beyond timestamps).

**Found, needing the owner (details in the beta roadmap, §3):**
- Nobody has completed a sign-in on production (`last_sign_in_at` is null for the only user), and there are 0 progress rows.
- Migrations 0010 (attempts on the account) and 0011 (Coach meter) aren't applied in production. **This bears on curriculum stages 2–3, which are marked Done:** in production, attempts don't follow the account yet. Statuses weren't changed.
- 0011 as written can't stop a user resetting their own Coach count, because `authenticated` holds table-level UPDATE on `learner_progress`. Proposed replacement: a `coach_usage` table with no client grants.
- No feedback path, no error reporting, no published policies.

**Not done, waiting on the owner:** applying migrations to production, a production sign-in test with an inbox the owner controls, a support address, and the policy review.

## 2026-12-07 · Claude Code · Stage 5, "Say which lessons actually run"

**Branch:** `claude/confident-noether-f2yndo`, from `main` at `10b5cba`.

**What was already on main (owner, `437b666`):** every course in `lib/courses.ts` has `liveCode` and a `runs` line, which `/learn`, the landing page's course rail and each course roadmap all show. `LESSON_ONLY_UNITS` marks views (u20), temp tables (sa-temp), triggers (u21) and indexes (u22) as lessons, and the roadmap shows the note on those units. The verifier's "Catalogue says what runs" stage fails when a course's `liveCode` disagrees with its exercises, or when a lesson-only unit starts grading a CREATE statement. I checked this against the code, and it's right: SQL, Advanced SQL, Python, Stats, Excel and R are live; Tableau, Power BI, Git and AI aren't.

**What this session changed (copy only, no new content and no logic):**

- `lib/courses.ts`: the R blurb said "dplyr and ggplot2, executing live in your browser". WebR installs only dplyr (`lib/runtimes.ts`), and the ggplot2 lesson is multiple choice and fill-in. It now says ggplot2 is taught, not drawn here.
- `app/learn/layout.tsx`: the `/learn` meta description listed "visualization" as a course and didn't say what runs. It now says which four languages run and which four courses are lessons.
- `app/dax/page.tsx`: the meta description said "Write Power BI DAX measures in your browser". It now says it's our own small DAX evaluator, not Power BI.
- `lib/nav.ts`: the blurbs for Viz Builder ("Build charts the way Tableau does") and DAX Lab ("Practise Power BI formulas") now say they aren't Tableau or Power BI themselves.

**Verified:** `tsc` is clean, `next lint` shows only an existing warning, and `next build` compiles. The full verifier reported no problems from the catalogue, course or lesson-only checks. Its only failures were Python and pandas keys, because Pyodide couldn't download pandas in this cloud session. That's a known limit of the environment; CI runs them in full.

**For the owner to decide (statuses not changed):**

1. Stage 5 looks complete on `main` plus this branch. Whether it's Done is your call.
2. `main` already has `f6dbb34` (stage 6, skills) and `10b5cba` (stage 7, analyst and engineer orders), which the roadmap lists as Next and Later.

**Open, and left out of Stage 5 on purpose:** see `docs/KNOWN_ISSUES.md`.
