# Product audit, 2026-12-07

A browser-driven pass over the site, run with Playwright against a local production build (`next build` + `next start`), with the coding workspace first because that is where learners spend their time. Everything below was seen in a rendered page or measured in one. Nothing is reported from reading code alone.

## How it was tested

- **Route sweep:** 38 routes (every page in `app/` with a real id for the dynamic ones, plus a missing page for the 404) at 375, 768, 1366 and 1920 px. Each load recorded HTTP status, page errors, console errors, sideways scrolling (and which element caused it), the number of `<h1>`s and tap targets under 24 px. Screenshots were taken at 375 and 1366.
- **Links:** every internal link found on those pages, 392 in all, was requested. **None is broken.**
- **Journeys, clicked through as a learner:**
  - a SQL question: a wrong answer (graded with ⌘/Ctrl+Enter), the three-step hint ladder, a right answer, a reload, then Next;
  - an empty result;
  - a Python function question: an infinite loop, a wrong answer with hidden tests, a right answer, on desktop and on an iPhone 13;
  - a baseball question's faces;
  - Teasers and account on a phone;
  - the header at eight widths from 1024 to 1920 px.
- **Not run here:**
  - Lighthouse, an axe pass and network throttling. CLAUDE.md records an axe pass from 2026-10-06 and page weights from 2026-10-05.
  - Real sign-in. This container has no Supabase keys, and real accounts weren't to be touched.
  - Payments. `PAYWALL_LIVE` is off, and Stripe isn't to be touched.
  - The real CDN. This container can't reach cdn.jsdelivr.net, so Pyodide was served from `node_modules` through `NEXT_PUBLIC_PYODIDE_URL`. NFL headshots and team crests don't load here either, which explains the initials in local screenshots.

## Fixed

| Priority | What was wrong | Evidence | Fix |
|---|---|---|---|
| P0 | **A SQL query that matched no rows showed nothing at all.** Run looked broken. Reported on Workhorse with `game_date LIKE '2025'`. | Reproduced: no grid, no message. The same query with a `GROUP BY` showed 3 rows. | sql.js returns no result object for zero rows, and every page read `exec(sql)[0]`. `execGrid` keeps the column names, and every place a learner runs SQL (8 surfaces) now says "No rows came back", plus what the query text gives away (`LIKE` with no `%`, `= NULL`). |
| P0 | **Every MLB face was MLB's generic home-plate picture.** | In a browser, `img.mlbstatic.com` returned the same 11,820-byte home plate for Judge, Skubal and the raw master, at every URL shape and referrer. | Baseball faces now come from ESPN's CDN, the same one the NBA faces use. ESPN ids are looked up by name in ESPN's search, with the team breaking ties (there are three Julio Rodriguezes). Checked: real photos render. |
| P0 | **An infinite loop in Python froze the tab for good.** | `while True: pass` locked the page. | Python runs in a module Web Worker with a 10 s limit. Measured: stopped about 12 s after Submit (boot plus 10 s), the page stayed responsive throughout (worst evaluate lag 5 ms), and the next run was Accepted. |
| P1 | A failed Python download showed the browser's raw `importScripts` error. | Seen on the page. | It now reads as one sentence about the connection. |
| P1 | `/account` crashed to a blank page when Supabase isn't configured. | Page error in all four viewports, and no `<h1>`. | `supabaseConfigured()`, using middleware's rule, guards the account page and the progress sync. Without keys the page renders, and sign-in says it isn't switched on yet. |
| P1 | `/questions/teasers` scrolled sideways on phones. | 240 px of overflow at 375 px, caused by the "Start a mixed set" button's subtitle. | The button wraps its text. 0 px overflow now. |
| P1 | The header's status chips showed a clipped sliver of a third chip on every desktop width from 1280 up, including 1366, the most common laptop. | The strip measured 176 px of content in 137 px of space at 1280 to 1920. | The tickets chip lives in the drawer. Nothing clips at any width. |
| P1 | Query Doctor said "SQLite got lost near `LIMTI`" for a misspelled keyword. | Your screenshot. | It now says "`LIMTI` isn't a SQL keyword. Did you mean `LIMIT`?" (also SELCT, ORDR and others), and points out `LIKE` with no wildcard. The verifier has cases for both. |
| P2 | On wide screens the editor scrolled away with the page, leaving the right half empty under a short card while you read the tables and hints on the left. | Screenshots at 1366. | The editor column is a sticky pane that scrolls on its own, as on interview platforms. |

## Checked and working

- **Coding workspace (SQL):** a wrong answer gets a specific Query Doctor diagnosis ("Your LIMIT kept different rows than the answer's") that doesn't leak values. All three hint steps open. A right answer shows Accepted and awards XP. After a reload the solve and the XP persist and a "My answer" button appears. Next goes to the next question. ⌘/Ctrl+Enter submits. No console errors.
- **Coding workspace (Python functions):**
  - Examples and hidden tests are listed one per line.
  - A hidden failure names what it checks ("an empty scoreboard") and what came back, never the expected answer.
  - Phone layout is readable.
- **Every route** returns 200, apart from the deliberate 404 and `/learn/playbook`, which is a 307 by design. Each page has one `<h1>`. The exception is `/questions/duel`, which renders the three sports' duels with only the chosen one shown.
- **Sideways scroll:** none at any of the four widths after the Teasers fix.

## Left as they are, on purpose

- **The landing page:** one ask, the sport chosen right under the headline. It reads as a product, not a template, and CLAUDE.md records the owner reviewing it and leaving it.
- **The arcade look** (Coach, stickers, glows): it is the brand. The Minimal switch already gives a LeetCode-plain version.

## Remaining, in priority order

1. **SQL has no time limit.** sql.js runs on the main thread, so a runaway recursive CTE can still hang the tab. The fix is the same as Python's: move sql.js into a worker with a timeout.
2. **R has no time limit.** WebR already runs off the main thread, so `webR.interrupt()` with a timer would cover it.
3. **Result tables are drawn by six different components** (the question page, the home page's panel, mock screens, the Analyst Screen, cases and the Data Challenge), each with slightly different heights and padding. One shared `ResultGrid` would make them consistent and smaller.
4. **The wrong-answer card's generic sentence** ("It ran fine, it just produced something different…") repeats the Return line just above it. Query Doctor's finding is the useful part; consider leading with it.
5. **Tap targets under 24 px** are concentrated on the guide pages (`/sql-interview-questions` and the rest, about 20 to 25 each: inline text links in dense lists) and on `/welcome` (18). Inline links are exempt under WCAG 2.2's target-size rule, but list rows would be easier to tap with more padding.
6. **To run once the site is deployed:** Lighthouse on the home page, a question page and the dashboard; a fresh axe pass now that the workspace layout changed; and a real phone check of the sticky pane's behaviour.
