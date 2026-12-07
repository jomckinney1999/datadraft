# AI handoff

The live handoff between Claude Code and Grok Build. Put the newest entry first. Each entry covers what was done, what was verified and how, what's still open, and anything the owner has to decide. **Don't trust a "planned" line here. Check the code first.** `CLAUDE.md` is the project's standing rulebook, `docs/ROADMAP.md` is the plan and its statuses, and `docs/HANDOFF.md` is the August 2026 handoff, kept as history.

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
