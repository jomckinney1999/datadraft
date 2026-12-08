# Content inventory

Written 2026-12-08. This is the map of educational content in the DataDraft repo at that date. It is a catalog of sources and counts, not a claim that every sentence was read.

Counts come from reading the files named below and from parsing lesson ids and question objects in those files. Where a count is a sum of exercise `type` fields, the method is named. Anything this pass did not open is listed under "Not inspected."

A earlier pass, `docs/QUESTION-AUDIT.md` (2026-12-07), read the question bank for clarity, realism, whether it was worth teaching, and whether the key was right. It did not cover lessons. This inventory includes both.

## What an item is

| Kind | Where the words live | Graded? |
|---|---|---|
| Course card | `lib/courses.ts` | No |
| Course intro | `lib/course-intros.ts` | No |
| Unit | a `units` entry in the curriculum files | No |
| Lesson | `Lesson`: `title`, `blurb`, `brief`, `intro`, `film`, `exercises` | The exercises are |
| Exercise | `mc`, `fill`, `query`, `code`, `formula`, `viz`, `dax` | Yes |
| Question | `lib/questions.ts` and the two files it spreads | Yes |
| Guide | `lib/pattern-guides.ts`, `lib/warehouse-dialects.ts` | No |
| Project step | `lib/projects.ts` | Only ADP vs Outcome has keys |
| Case question | `lib/interview-cases.ts` | Yes |
| Challenge task | `lib/data-challenge.ts` | SQL tasks yes |
| Drill | Practice Field, Excel sandbox, Rapid Fire, teasers | Mixed; see below |
| Generated game | Stat Duel, Roll Call | The number or the list is checked; the learner is not writing the query as the grade |

Learner-facing courses are `MODULES` in `lib/curriculum.ts`. A lesson has no language field. Language is the course, plus `lang` on a `code` exercise.

## Courses learners can open

`COURSES[].lessons` in `lib/courses.ts` is the planned count from `docs/COURSE-CATALOG.md`. `built` is how many live lessons the roadmap actually has (`LIVE_LESSONS` in `lib/lesson-index.generated.ts`). The catalog still promises more lessons than exist. That is a content promise, not a missing file.

`PAYWALL_LIVE` is false, so every live lesson opens. When it flips, only the first unit of each course stays free.

| Course id | Title | Built lessons | Catalog says | First lesson | Runs code? | How you get there |
|---|---|---:|---:|---|---|---|
| sql-fundamentals | SQL Fundamentals | 36 | 60 | `u1-l1` Meet the Stat Sheet | SQL | `/learn`, nav |
| sql-advanced | Advanced SQL | 45 | 25 | `sa-models-l1` What one row is | SQL, except views, temp tables, triggers, indexes (multiple choice and fill only) | `/learn`, nav |
| python | Python & pandas | 12 | 64 | `u7-l1` Your First Python Line | Python | `/learn`, nav |
| excel | Excel for Analysts | 17 | 52 | `u15-l1` The Grid | Excel formulas | `/learn`, nav |
| stats | Statistics That Hold Up | 10 | 54 | `u8-l1` Averages Lie | Judgment, then Python in later units | `/learn`, nav |
| tableau | Tableau | 12 | 48 | `tb-start-l1` | Our chart builder, not Tableau | `/learn`, nav |
| powerbi | Power BI & DAX | 12 | 50 | `pb-start-l1` | Our DAX evaluator, not Power BI | `/learn`, nav |
| git | Git & GitHub | 10 | 40 | `u10-l1` Save States for Code | No. Multiple choice and fill | `/learn`, nav |
| r | R & the Tidyverse | 10 | 46 | `u11-l1` Why R Is Still Here | R, dplyr only. ggplot2 is taught, not drawn | `/learn`, nav |
| ai | LLMs & AI for Analysts | 10 | 44 | `ai-how-l1` It continues the text | No model call. Multiple choice and fill | `/learn`, nav |
| viz | Visualization | 10 | not a catalog card | `u9-l1` Pick the Right Chart | Chart builder | Nav chip and `/learn/track/viz` only. Not on the course catalogue |
| sql-foundations | SQL Foundations | 5 | not a card | `f2-l1` Ask for one column | SQL | Direct URL only. Same five lessons already inside SQL Fundamentals. Held off the catalogue while the voice is reviewed |
| all | All-in-one path | 184 | not a card | `u1-l1` | Mixed | `/learn/track/all` |

Unique live lessons: **184**, across **85** live units. Sum of the eleven courses that do not overlap is 184. `sql-foundations` repeats five of those. `u12` ("AI — Shipping Features") is `coming-soon`, has no lessons, and is on no roadmap. The live AI course is the `ai-*` units.

Lesson URLs are `/learn/[lessonId]`. A roadmap 404s unless the id is in `MODULES`.

### Where the lesson text is written

All of it is hand-written TypeScript. Nothing is pulled from a database.

| File | Role |
|---|---|
| `lib/curriculum.ts` | Types, older units `u1`–`u22`, `COURSE`, `MODULES`. About 7,740 lines |
| `lib/curriculum-foundations.ts` | `f2`, five lessons. The grammar doc's worked example |
| `lib/curriculum-sql-next.ts` | `sf-null` through `sf-dml` |
| `lib/curriculum-sql-more.ts` | Later SQL Fundamentals units and most Advanced SQL units |
| `lib/curriculum-more.ts` | Stats, viz, git, and R units after the first |
| `lib/curriculum-bi.ts` | Tableau, Power BI, AI. Two lessons a unit |
| `lib/curriculum-bi-drills.ts` | The viz and DAX drills those lessons append |
| `lib/finals.ts` | `u23`–`u30`, one lesson each |
| `lib/course-intros.ts` | The briefing on a course roadmap. Every module except `viz` and `all` |
| `lib/lesson-index.generated.ts` | Ids, titles, blurbs. Built by `scripts/build-curriculum-index.mjs`. Do not edit |
| `lib/lesson-facts.generated.ts` | Row counts and seasons interpolated into briefs |

`docs/CURRICULUM.md` is a July 2026 syllabus. It is not what the player runs.

### Exercises inside those lessons

Counted from `type:` fields and the helper calls (`mc(`, `fill(`, `query(`, and the viz/DAX factories), excluding the type-alias lines in `curriculum.ts`.

| Type | Count | What is graded |
|---|---:|---|
| mc | 398 | The chosen option |
| fill | 160 | The blanks, in order |
| query | 134 | The result grid, not the SQL text |
| code | 47 | Printed output. 35 Python, 12 R, no SQL |
| formula | 53 | The value the formula produces |
| viz | 18 | The chart spec |
| dax | 12 | Every cell of the matrix |
| **Total** | **822** | |

A lesson exercise has one `explain`. A `query`, `code`, `formula`, `viz`, or `dax` exercise has one `hint`. Multiple choice and fill have no hint. There is no three-step hint ladder on lessons. The question bank has one (`lib/hint-ladder.ts`); lessons do not.

## Question bank

`QUESTIONS` in `lib/questions.ts` spreads `lib/questions-sports.ts` and `lib/questions-python.ts`.

| File | Questions |
|---|---:|
| `lib/questions.ts` | 247 (178 SQL, 28 Python, 18 R, 23 Excel) |
| `lib/questions-sports.ts` | 53 SQL (26 MLB, 27 NBA) |
| `lib/questions-python.ts` | 22 Python, graded by calling a function |
| **Total** | **322** |

| | Easy | Medium | Hard | Total |
|---|---:|---:|---:|---:|
| SQL | 58 | 104 | 69 | 231 |
| Python | 15 | 27 | 8 | 50 |
| R | 5 | 8 | 5 | 18 |
| Excel | 7 | 11 | 5 | 23 |
| **Total** | **85** | **150** | **87** | **322** |

SQL by the tables a question names: league 111, NBA 27, MLB 26, play-by-play 25, Gridiron Goods 23, Benchwarmer 19. Python, R, and Excel questions name no table. Their data is a prelude (`setup`) or a sheet.

Every question has `prompt`, `ask`, `returns`, `hint`, `explain`, `expected`, `tags`, and `difficulty`. 276 have `added`. 46 in `lib/questions.ts` do not, so they were in the bank before that field existed. 22 Excel questions name a sheet; `xl-average-of-averages` does not. The 22 function-graded Python questions use `tests` instead of a printed key.

Reachable at `/questions` and `/questions/[id]`, with a daily per language. Baseball and basketball dailies are `/questions/of-the-day/[sport]`. Grading compares results, not the text of the answer (`lib/sql-grade.ts`, printed output, `lib/fn-tests.ts`, the Excel engine).

`node scripts/audit-questions.mjs --lint` writes `docs/audit/questions.jsonl`. That file is gitignored. It is the item-level record of keys, columns, and the voice lint. It is not a substitute for reading a prompt.

### What the 2026-12-07 question audit already covered

All 300 questions then in `questions.ts` and `questions-sports.ts` were read, and the keys were run. The 22 function-graded Python questions were added the same day and checked in CPython and in the verifier, including a known-wrong answer for each. Findings that were fixed are in `docs/QUESTION-AUDIT.md`. This inventory does not repeat them as open bugs.

That audit's own gap, still true: the lessons were not reread.

## Other educational surfaces

| Surface | Source | Items | Graded | Reachable |
|---|---|---:|---|---|
| SQL pattern guides | `lib/pattern-guides.ts` | 9 | No | `/sql-interview-questions` |
| Topic guides | same file | 3 (product, store, sports) | No | same hub |
| pandas guide | same file | 1 | No | `/pandas-interview-questions` |
| Excel guide | same file | 1 | No | `/excel-interview-questions` |
| Warehouse dialect notes | `lib/warehouse-dialects.ts` | 4 | No | `/sql-interview-questions/warehouse` |
| Analyst screen multiple choice | `lib/analyst-screen.ts` | 16 | Yes | `/questions/screen` |
| Mock / analyst SQL pool | `lib/screen-pool.ts` | 134 bank questions, hints removed | Yes | `/questions/mock`, `/questions/screen` |
| SQL teasers | `lib/teasers.ts` | 53 | Yes, by choice | `/questions/teasers` |
| Rapid Fire extra snaps | `lib/rapid-bank.ts` | 61 (SQL 15, Python 12, Excel 10, R 8, stats 8, git 8) | Yes | `/learn/rapid` |
| Rapid Fire from lessons | `lib/rapid-deck.ts` copies every live `mc` | not re-counted here | Yes | same |
| Arcade | `lib/arcade.ts` | 18 pairs, 12 speed, 12 patterns, 8 fouls | Scored as a game | `/learn/arcade` |
| Practice Field | `lib/field-data.ts` | 11 drills, 5 play-by-play drills | No. Solutions are peekable | `/field` |
| Excel sandbox drills | `lib/excel-drills.ts` | 9 | No | `/excel` |
| DAX Lab | `lib/dax.ts` is the evaluator | no separate lesson script | No | `/dax` |
| Viz Builder | `lib/viz.ts` | no separate lesson script | No | `/viz` |
| Stat Duel | `lib/stat-duel.ts`, `lib/sport-duel.ts` | 5 fantasy + 8 team + 15 box-score templates; 14 MLB; 11 NBA | The pick, not a query | `/questions/duel` |
| Roll Call | `lib/roll-call.ts` | 8 list kinds, generated each day | Names, then the query is shown | `/questions/roll-call` |
| Draft Room presets | `lib/draft-scout.ts` | 7 reports | The season, not the SQL text | `/draft` |
| Projects | `lib/projects.ts` | 7 | ADP vs Outcome only (3 keys in `lib/draft-value.ts`) | `/projects` |
| Cases | `lib/interview-cases.ts` | 9 cases, 3 questions each | Yes | `/projects/case/[id]` |
| Data challenge | `lib/data-challenge.ts` | 6 tasks (3 SQL, 2 writing, 1 data-quality) | SQL tasks | `/projects/challenge` |
| Query Doctor | `lib/query-doctor.ts` | diagnoses, not questions | No | On a wrong SQL answer |
| Ask Coach | `app/api/coach/route.ts` | generated at request time | No | Button on a lesson or question |
| Hint ladder steps 2 and 3 | `lib/hint-ladder.ts` | derived from the key | No | Question pages, not timed screens |

Project prompts with no answer key: Your League Scorecard (6), dbt warehouse (5), fantasy-points model (5). Redshift is steps only. Waiver-edge and start-sit-backtest are marked building, 2 prompts each.

## Not inspected sentence by sentence

These were located and counted. Their bodies were not all read on 2026-12-08:

- The 184 lesson briefs, film cards, and 822 exercises, beyond the samples in `docs/CONTENT_QUALITY_AUDIT.md`.
- The 322 question bodies, beyond the samples in that audit and the 2026-12-07 pass.
- `lib/teasers.ts`, `lib/rapid-bank.ts`, `lib/arcade.ts`, `lib/pattern-guides.ts`, `lib/interview-cases.ts`, `lib/data-challenge.ts`, and the project step copy, beyond confirming they exist and how many items they hold.
- Stat Duel and Roll Call templates. The verifier checks that a shown number matches its SQL. The wording of each template was not reread here.
- `docs/audit/questions.jsonl` was not regenerated in this pass.

`docs/CURRICULUM.md` and `docs/COURSE-CATALOG.md` were not treated as live content.
