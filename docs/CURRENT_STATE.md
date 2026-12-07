# Current state

What's live, as of 2026-12-07. Check the code before relying on any of this.

- **Production:** https://data-draft.vercel.app, deployed from `main` by Vercel's Git integration. CI (`.github/workflows/check.yml`) runs `tsc`, lint and `scripts/verify-answer-keys.mjs` on every push and every PR.
- **Four sections:** Dashboard, Questions, Courses and Projects.
- **Courses that run code in the browser:** SQL, Advanced SQL (except views, temp tables, triggers and indexes), Python, Statistics (from its later units), Excel and R (dplyr only).
- **Courses that are lessons:** Tableau (with a Tableau-style chart builder at `/viz`), Power BI (with our own DAX evaluator at `/dax`), Git and AI.
- **Questions:** SQL, Python (pandas, and core Python graded by function tests), R and Excel, in three sports, with a daily question for each. SQL, Python and R stop a run after 10 seconds.
- **Accounts:** Supabase magic link. Progress and solved questions are built to sync across devices, but this is **unproven in production**: nobody has completed a sign-in there, and migrations 0010 and 0011 aren't applied. See `docs/BETA_READINESS_ROADMAP.md`.
- **The Season Pass** is built but switched off (`PAYWALL_LIVE = false`).
- **The AI coach** (`/api/coach`) is off in production until Vercel's AI Gateway is enabled.
- **Beta readiness:** `docs/BETA_READINESS_ROADMAP.md` (Stage 1 is Now).
- **Roadmap position:** see `docs/ROADMAP.md`. The open questions about status are in `docs/AI_HANDOFF.md`.
