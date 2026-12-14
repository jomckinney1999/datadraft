# Site audit, 2026-12-14

A full pass over production (https://www.getdatadraft.com) after PRs #41–#48, toward the beta invites. Everything below was measured or seen in a browser. A fix is listed as fixed only once it was checked on a local production build.

## How it was tested

- **Accessibility and layout:** `node scripts/qa/a11y.mjs https://www.getdatadraft.com`. That's axe (WCAG 2.0–2.2 A and AA) on 82 pages at 390 and 1280 px, sideways scroll at 320 px, the open menus, drawers, picture editor and share card, and the keyboard paths. **Clean:** no serious or critical finding, no sideways scroll, and the keyboard paths work.
- **Crawl:** every URL in the sitemap (398) and every internal link they carry (436). **No broken link and no unexpected redirect.** Every question is in the sitemap. Each page was checked for its title, description, canonical, `<h1>` and `og:image`.
- **Core pages in a browser:** 25 pages at 390 and 1280 px. There were no page errors, no console errors besides hosts this container can't reach (NFL headshots, Supabase) and no sideways scroll. Screenshots were reviewed by eye.
- **Lighthouse 12** (simulated mid-range phone) on the home page, `/questions`, a question and the dashboard:

  | Page | Perf | A11y | Best practices | SEO |
  |---|---|---|---|---|
  | Home | 68 | 100 | 96 | 100 |
  | `/questions` | 74 | 100 | 96 | 91 |
  | A question | 68 | 100 | 96 | 100 |
  | Dashboard | 87 | 100 | 96 | 100 |

  LCP is 3.1–3.6 s everywhere, as recorded at stage 25.
- **The same pages with a real 4× CPU slowdown** (Chrome's throttling, with a long-task observer and a CPU profile):

  | Page | Worst task | Total blocking | DOM elements |
  |---|---|---|---|
  | Home | 237 ms | 542 ms | 4,600 |
  | A question | 234 ms | 403 ms | 405 |
  | `/questions` | 284 ms | 422 ms | 3,100 |
  | Dashboard | 159 ms | 317 ms | 1,080 |

  Lighthouse's simulation charges 1.35 s to the sql.js chunk on a question page. A real profile shows no such freeze: the JavaScript is spread across many small tasks.
- **Journeys:**
  - site search;
  - a full SQL Teasers set;
  - a Stat Duel to its score;
  - the mock screen page;
  - a lesson's intro;
  - Roll Call's player search;
  - the smoke test (`scripts/smoke.mjs`).
- **Headers and dependencies:** response headers on production, and `npm audit --omit=dev`.

## Fixed in this pass

| Priority | What was wrong | Evidence | Fix |
|---|---|---|---|
| P1 | **A face or crest that failed to load before the page hydrated stayed a broken-image icon.** The browser fires the image's `error` event before React attaches `onError`, so the initials fallback never ran. Visitors would see this whenever the NFL headshot CDN is slow or blocked. | Seen on the question page, `/questions` and the dashboard with the NFL CDN unreachable. | `lib/img-early-error.ts` gives `Headshot`, `TeamLogo` and `PlayerMark` a ref that checks on attach whether the image already failed. A lazy image that hasn't started reads `complete: false`, so it isn't touched (tested). After the fix, the three pages had no broken image, and initials show. |
| P1 | **Site search missed the best pages.** "joins" and "window functions" led with a course and never offered the interview guides or topic filters. "excel vlookup" found nothing. "rank" offered a "Leaderboard — coming soon" entry for a dashboard section that was removed. | Typed into the search on a production build. | Search now covers the 14 interview guides and the 19 topic filters, plus filters for baseball, basketball, Python, R and Excel. A question also matches on its `ask`, and the stale leaderboard entry is gone. "joins" leads with the Joins topic and guide, "excel vlookup" with the Excel guide, and "baseball" with the baseball filter. |
| P1 | **A `/questions?…` link followed from the bank itself did nothing.** The bank read `?topic=`, `?sport=` and `?lang=` once, on mount. A search result clicked while already on `/questions` changed the URL but not the list. A topic from an earlier link also stuck, so "Baseball questions" showed 0 rows under Joins. | Clicked through in a browser. | The bank follows those three props after mount, and a link without a topic clears one. Rechecked: topic, sport and language links each change the list. |
| P2 | **Question pages' search descriptions were the whole prompt**, 171–478 characters, on 197 pages. Search results cut them off mid-sentence. | The crawl. | The description is the question's `ask` (≤160 characters, held by the verifier) plus "Free, in your browser." when it fits, and the link card uses the ask too. |
| P2 | **Four titles were the same in two places:** Biggest Jump (Python and R), Blowout, Road Warriors and Home Cooking (NFL and NBA or MLB). | The crawl. | Titles say the language or league when it isn't SQL on the NFL: "Blowout (NBA)", "Biggest Jump (Python)". |
| P2 | **Roll Call, the warehouse notes and `/try` had no link-preview image.** A page that sets `openGraph` replaces the layout's whole block, image included, so a shared Roll Call link unfurled with no picture. | The crawl. | Each names the site card. |
| P2 | **The site-wide title and description, `/welcome` and the pricing card still said "real NFL data"** although the questions, dailies and duels cover MLB and NBA. | Crawl and copy review. | Updated to NFL, MLB and NBA where the claim covers the bank. Courses, Python, R and Excel stay "NFL", which is true. A daily challenge link names its own league. The default link card's tagline names the three leagues. |
| P2 | **On a phone, the question bank's sport picker was a 2×2 block of big tiles**, and the intro ran to five lines. Today's question started 550 px down at 390 px wide. | Screenshot. | The picker is one row of four on phones, and the intro is two sentences. Today's question now starts about 200 px higher. Checked at 320, 390 and 1280 px with no sideways scroll, and picking a sport still works. |
| P2 | **No baseline security headers.** Production sent HSTS only. | `curl -I`. | `next.config.mjs` sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN` and a `Permissions-Policy` that turns off camera, microphone, location and payment. Checked on the local build. |

## Open, not fixed here

| Priority | Item | Why it's left |
|---|---|---|
| ~~P2~~ | **No Content Security Policy.** Done in report-only mode on 2026-12-14 (`next.config.mjs`, `/api/csp-report`, `[csp]` in the logs): no violations on 25 pages and a SQL, Python and R run. Enforce it once a week of real reports is clean. | Pyodide, WebR, Google sign-in, Vercel Analytics, ESPN and NFL images, and the inline first-paint scripts each need an allowlist entry, and a wrong one breaks a page quietly. Write it in report-only mode first and read the reports before enforcing it. |
| P3 | Phone performance: Lighthouse LCP is 3.1–3.6 s, and the home page has 4,600 DOM elements, most of them in the marquees and drawn scenes. | Real 4× CPU numbers are moderate (above). Real visits in Analytics should decide whether this is worth the work. |
| P3 | `/questions` and the other per-request pages stream their `<meta>` tags into the body for ordinary browsers (Next 15.5), so Lighthouse scores `/questions` SEO 91. Search engines get them in the head. | This is Next's own behaviour for dynamic pages. |
| ~~P3~~ | Fixed 2026-12-14: both now have their `<h1>` in the server HTML. Was: `/achievements` and `/projects/challenge` render their `<h1>` only after mount, because both pages are built from this browser's progress. | Both are personal pages. Search engines run the script anyway. |
| P3 | The guides' titles run to 72–88 characters and their descriptions to 170–245, so search results cut the end off. | They were written keyword-first on purpose, so the cut-off part is the least important. |
| P3 | `npm audit`: PostCSS inside Next 15.5 (one high, one moderate). | It runs at build time on our own CSS only. The fix is Next 16, a major upgrade for later. |
| P3 | Lesson pages (180) aren't in the sitemap. | A product decision: lessons are a sequence, not a search front door. |

## Still the owner's before the invites (unchanged)

From `docs/BETA_READINESS_ROADMAP.md`, "Where we are":
1. The first database backup.
2. A fresh-browser sign-in with an account that has progress.
3. A real-phone look-through.
4. One feedback email from a phone, and a `~funnel` path in Analytics.
5. The tester sessions, then the invites.
