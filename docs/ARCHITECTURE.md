# Architecture

`CLAUDE.md` at the repo root is the detailed architecture and rulebook. This is the map.

- **App:** Next.js 14 App Router, TypeScript and Tailwind on Vercel. The design tokens are in `app/globals.css` and `tailwind.config.ts`.
- **Runtimes, all in the browser:** sql.js (`lib/sql-timed.ts` runs learner SQL in a worker with a time limit), Pyodide in a Web Worker and WebR (`lib/runtimes.ts`), and the Excel engine `lib/excel-engine.ts`. The practice tools for Tableau and Power BI are our own (`lib/viz.ts`, `lib/dax.ts`).
- **Content:** the course registry is `lib/courses.ts`, lessons are `lib/curriculum*.ts`, questions are `lib/questions*.ts`, and skills are `lib/skills.ts` and `lib/skill-index.generated.ts`.
- **Data:** pinned, real datasets built by `scripts/build-*.mjs`. Lesson data refreshes weekly, and only behind the verifier.
- **Checks:** `scripts/verify-answer-keys.mjs` runs every answer key and checks the catalogue, the art and the generated indexes.
- **Backend:** Supabase for auth and progress (`supabase/migrations/`) and Stripe for payments (scaffolded, off). No other services.
