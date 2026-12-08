# Decisions

A short log of architectural and product decisions that both AIs must respect. `CLAUDE.md` holds the full reasoning for most of them. This file is the index, so a decision isn't silently overturned. Add new decisions at the top, with the date and who decided.

- **2026-12-07, owner:** sign-in mail goes through Brevo (`smtp-relay.brevo.com`, port 587). The sender is the verified Gmail until `getdatadraft.com` is verified in Brevo. Site URL is `https://getdatadraft.com`, and that host plus `www` are on the redirect allow list. Google and GitHub stay on.
- **2026-12-07, owner:** apply migrations 0010 and 0011 to production. The built-in mailer was kept that afternoon and replaced the same night (see the line above).
- **2026-12-07, Claude Code:** Coach's daily count lives in its own table, `coach_usage`, with no client grants. Never put a limit or an entitlement in a column the browser can update.
- **2026-12-07, owner:** the 13-stage roadmap in `docs/ROADMAP.md` is the plan. Only the owner changes a status.
- **2026-12-07, owner:** no Redshift, Spark or other recurring cloud or AI cost until the Season Pass is selling.
- **2026-12-07, owner (`437b666`):** courses say what runs. `liveCode` and `runs` in `lib/courses.ts`, `LESSON_ONLY_UNITS` for views, temp tables, triggers and indexes, and the verifier enforces both.
- **2026-12-07, owner:** column order isn't graded.
- **2026-12-05, owner:** three sports, and choosing one is step 1. The site is dark only. The minimal look is a switch.
- **2026-10-02, owner:** the paid tier (Season Pass) is about getting the job. `PAYWALL_LIVE` stays false until every launch gate in `docs/OFFER.md` is met.
- **Standing:** the Excel engine is `fast-formula-parser` (MIT). Never HyperFormula, which is GPL. Every code runtime runs in the browser (sql.js, Pyodide, WebR), so the product has no per-run server cost.
