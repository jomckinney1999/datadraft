# Question bank audit (2026-12-07)

A full pass over every question in the bank: each one read by hand, each key run against the real data, and the findings fixed in place. This file is the record of what was checked, what changed, and what wasn't covered.

## Scope

**Audited: all 300 bank questions** (`lib/questions.ts` and `lib/questions-sports.ts`): 231 SQL, 28 Python, 18 R and 23 Excel. By sport that's 247 NFL, 26 MLB and 27 NBA. Each was read for four things:

- Is the ask clear?
- Does the scenario ring true?
- Is it worth teaching?
- Is it right? The key was judged against its returned rows, not trusted.

**Not audited in this pass, and not claimed:**

- **The ~180 lessons and their exercises** (`lib/curriculum*.ts`). The verifier still runs every lesson key, but no lesson was reread for voice or teaching value.
- **The 53 SQL Teasers** (`lib/teasers.ts`). The verifier runs the 44 that have a `run`; none was reread.
- Stat Duel and Roll Call. They're generated and checked by the verifier, not authored one by one.

## How each language was tested

| Language | Keys | How it was run here |
|---|---|---|
| SQL | 231 | sql.js against every seeded dataset (league, store, play-by-play, app, MLB, NBA) in `scripts/audit-questions.mjs` and the verifier. Also every Film Room step. |
| Python | 28 | Local CPython with pandas 3.0.5 (`AUDIT_PY=local`). **Not Pyodide**: this environment can't download pandas from the Pyodide CDN, so the verifier's Pyodide checks failed here on the download alone. CI on GitHub runs them. |
| R | 18 | Real R 4.3.3 with dplyr 1.1.4, via `node scripts/check-r-keys.mjs`. All 30 R keys ran without error: the bank's 18 and the lessons' 12. |
| Excel | 23 | The shipped formula engine, through the verifier. |

`node scripts/audit-questions.mjs --lint` rebuilds the inventory (`docs/audit/questions.jsonl`, gitignored). For each question it records:

- what the key returns: columns, row count and a sample;
- the clauses the key uses;
- its derived topics.

It also lints for:

- a Return line that doesn't name a returned column;
- two questions with the same result grid;
- templated openings and machine phrasing;
- repeated three-word openers.

## Findings and fixes

**Overall:** the bank was in good shape. Nearly every key was right, nearly every prompt was specific, and the Return lines named their columns. The problems were a handful of real errors and a few patterns, not systemic rot.

### Wrong answer key (1, fixed)

- **who-improved**: `HAVING ppg_2024 > ppg_2023` compared the *rounded* aliases. Jalen Hurts went from 20.994 to 21.000, both shown as 21.0, so he was dropped although he improved. The key now compares the raw averages, the Return line says to, and the explain teaches the trap.

### Wrong or misleading explanations (4, fixed)

- **tight-end-premium** claimed quarterbacks average more because they "play every snap". The real caveat is selection: the table holds twenty hand-picked stars, so it compares the best of each position, not the positions.
- **py-bust-solid-boom**: the Return example was `{'solid': 0, ...}`, and the bins started at 0. A negative fantasy score would have become NaN and dropped out of the count silently. The bins now start at -inf (no change to today's output), and the explain says why.
- **py-box-score-lines**: the explain's sentence on `:.1f` was muddled. It now says what the format does and why you sort before you format.
- **mlb-hitting-streak**: the key treats any game with no at-bats as neutral, but MLB's rule ends a streak on a sacrifice-fly-only game. The explain now names that simplification.

### Title or prompt that didn't match the question (4, fixed)

- **py-two-stats** was titled "Floor and Ceiling" but computes no floor, and the title duplicated a SQL question's. Now "The Scouting Sheet", with a matching drawing.
- **xl-per-game-average** was titled "Average Per Game" and pointed at the games column, but asks for quarterbacks' average *season* points. Now "Quarterback Average", with the prompt fixed.
- **mlb-moonshot-leaders** said "every plate appearance is in mlb_batting, one row per player per game", which contradicts itself. Rewritten.
- **nba-hot-five** said "the first four games of a season" for what is each player's first four games.

### Duplicate (1, rewritten)

- **have-you-seen-this-running-back** asked the same thing as quiet-weeks and py-where-was-aj: one player's missing weeks, by anti-join. It's now **"Have You Seen These 49ers?"**: the 2024 weeks where neither McCaffrey nor Kittle has a row, built with EXCEPT.
  - The answer is weeks 3 and 9, and the explain makes the point that they mean different things: 9 is the 49ers' bye, 3 is a coincidence.
  - The id is unchanged, so progress, solve logs and daily history still match.

**Near-duplicates kept on purpose:** better-than-usual, beating-yourself, py-better-than-usual and r-above-his-average all ask "games above his own average". Each uses a different technique (correlated subquery, CTE join, transform, mutate), and better-than-usual already says so.

### Robustness (1, fixed)

- **garbage-time** labelled a tie as a loss (`ELSE 'loss'`). None of its 2025 rows is a tie, so the answer is unchanged, but the key now leaves ties out instead of depending on that.

### Difficulty (4 changed, 1 left)

- py-points-per-game, py-filter-threshold and py-group-mean went from medium to easy: one mask, one sort or one groupby.
- py-availability went from hard to medium.
- **fireworks-show should be easy too, and was left medium on purpose.** Easy league SQL questions feed the home page's warm-up rotation, which replays its history from launch. Regrading one would have changed past and present warm-ups, including today's, which is shared as "the same question for everyone". Regrade it alongside the next batch that re-deals the rotation anyway.

### Topics filed wrongly (2 rules fixed, 14 questions moved)

- **Streaks & gaps** matched "Streaky" (r-steady-or-streaky) and the tag "Gap", which means a points difference in the-drop-off. The word rule is now `streaks?`, and "Gap" is no longer a streaks tag.
- **Missing data & cleaning** caught any `IS NOT NULL`. That is nearly always a guard (after LAG, on a nullable join column), not the lesson, and it filed twelve questions as cleaning: elevator, sack-watch, full-kit and others. Only `IS NULL`, COALESCE, IFNULL and NULLIF count now.

Every topic still clears `MIN_PER_TOPIC`.

### Voice (14 prompts rewritten)

- 7 store prompts opened "Gridiron Goods, an online NFL fan store, …" and 6 app prompts opened "Benchwarmer, a fantasy football app, …". Each now opens on the person and the problem: the warehouse manager, investors, the app team. The app's name and what it is still appear, per the owner's rule.
- One rewrite created a new four-way repeat ("Finance at Gridiron…"), which the lint caught; it was reworded.
- The lint finds no templated openings ("Imagine…", "You are a…") anywhere in the bank.

## Added: the hint ladder

Every question used to have one hint, so a stuck learner chose between a sentence and the whole answer. Now the question page shows up to three hints, one at a time (`lib/hint-ladder.ts`):

1. **The approach**: the question's own hint, as before.
2. **The method**: how this kind of problem goes, from its most telling topic (streaks before running totals before aggregation…). It's written per topic, with separate wording for SQL, data frames and Excel.
3. **The shape**: the answer's skeleton with every column, table and value left out.
   - SQL: its clauses, one per line, CTEs indented.
   - pandas and dplyr: the calls in order.
   - Excel: the functions as they nest.

Steps 2 and 3 are derived, not typed, so they can't drift from the key. They're built on the server, so the browser never gets the key early.

- All 300 questions get a ladder: 299 get three steps, and py-first-look gets two, because its key has no call to show.
- The verifier fails a question with fewer than two steps, and a shape that leaks a lowercase name, a number or a quoted value.
- Timed screens and the daily cards still show no hints.

## Curriculum map

**By language and difficulty**

| | Easy | Medium | Hard | Total |
|---|---|---|---|---|
| SQL | 58 | 104 | 69 | 231 |
| Python | 9 | 15 | 4 | 28 |
| R | 5 | 8 | 5 | 18 |
| Excel | 7 | 11 | 5 | 23 |

**SQL by dataset:**

- 111 on the league (`week_results`, `games`, `rosters`, `waiver_wire`)
- 27 on the NBA tables
- 26 on the MLB tables
- 25 on the play-by-play
- 23 on the store
- 19 on the app

**By topic** (SQL / Python / R / Excel; a question can be in several):

| Topic | SQL | Py | R | Excel |
|---|---|---|---|---|
| Aggregation | 187 | 17 | 12 | 12 |
| Sorting & top N | 86 | 16 | 14 | 1 |
| Subqueries & CTEs | 92 | 0 | 0 | 0 |
| Filtering | 51 | 16 | 6 | 3 |
| Joins & lookups | 58 | 2 | 2 | 5 |
| Window functions | 46 | 6 | 3 | 0 |
| Conditional logic | 37 | 2 | 1 | 1 |
| Missing data & cleaning | 28 | 2 | 0 | 3 |
| Set logic | 31 | 1 | 0 | 0 |
| Dates | 31 | 0 | 0 | 0 |
| Ranking | 24 | 2 | 2 | 1 |
| Running totals & change | 20 | 4 | 3 | 0 |
| Strings | 13 | 2 | 1 | 1 |
| Streaks & gaps | 10 | 2 | 1 | 0 |
| Statistics | 3 | 2 | 2 | 3 |
| Pivoting & reshaping | 4 | 1 | 0 | 0 |

### Gaps, in priority order

1. **Core Python has no questions.** All 28 Python questions are pandas. Nothing practises lists, dicts, sets, loops, functions or edge cases (empty input, ties, duplicates), which is what a Python screen opens with and what "LeetCode" means to most people. It needs a function-graded format: the learner writes a function, and hidden test cases call it, including the edge cases. Printed-output grading can't test edge cases. This is the biggest gap and is **not built**.
2. **Python, R and Excel are thin at the hard end:** 4, 5 and 5 hard questions. Python has no joins beyond two merges, no dates, no reshaping beyond one pivot. R has no cleaning, dates or set logic.
3. **Statistics and reshaping are under-served everywhere**: 10 and 5 questions. Analyst screens ask for medians, percentiles and pivots often.
4. **MLB and NBA are SQL-only, with 4 and 5 hard questions.** Their daily rotations are 26 and 27 days long, so they repeat within a month.
5. **SQL dates and strings are well covered on the league, but almost absent on MLB and NBA**: one LIKE question, one strftime question.

## Recommendations

1. **Build the core-Python set** (gap 1) with function-call test cases: 20 problems, 6 easy, 10 medium and 4 hard. Each needs at least one empty-input case and one tie case. That's a new grader in `lib/runtimes.ts` and a `tests` field on `Question`, plus a verifier pass that runs every test against the key.
2. Write the next Python, R and Excel batches at the hard end, aimed at the empty cells in the topic table.
3. Reread the lessons with the same four questions this pass used on the bank. They have ~1000 exercises, and this audit didn't cover them.
4. Regrade fireworks-show when the warm-up rotation next re-deals.
5. Keep running `node scripts/audit-questions.mjs --lint` after a batch. It catches Return lines that miss a column, duplicate grids and repeated openings before a human has to.
