# Content quality audit

Written 2026-12-08. Scores are harsh on purpose. A 5 means a professional platform could ship the item with no rewrite. A 3 means a learner can finish it and still not have been taught cleanly.

This is not a score for all 184 lessons and 322 questions. The items in the table were read in full on this date. Patterns below them are things those items share with the rest of the bank, checked against `docs/QUESTION-AUDIT.md` and `docs/LESSON-GRAMMAR.md`, not guessed from titles.

## How a score is built

Each item is judged on seven things: natural writing, clear instructions, whether it teaches, technical accuracy, whether the situation is real, whether the difficulty fits, and whether the hint and the explanation do their jobs. The number is the weakest of those, not the average. A correct key with a hint that is the answer is not a 5.

Technical accuracy for the question bank rests on the 2026-12-07 audit: keys were run, and the mistakes that audit found were fixed. This pass did not rerun `scripts/verify-answer-keys.mjs`. A score of "key not re-run" means the wording was read and the previous key check is being trusted, not that the key was executed again today.

## What is already in good shape

The question bank is not a pile of broken keys. The December audit found one wrong key, four misleading explanations, four prompts that did not match the question, and one duplicate. Those were fixed. Return lines name columns. The hint ladder on questions gives three steps, and the third is derived from the key so it cannot drift. Function-graded Python questions have hidden tests and a known-wrong answer in the verifier.

The teaching voice in `docs/LESSON-GRAMMAR.md` is the right standard: one idea, picture before the term, short sentences, an explanation that names the mistake. A lot of the bank already follows it. `thirty-burger`, `games-actually-played`, `day-seven`, and `two-minute-drill` are specific about who, what, and what comes back.

The problem is unevenness, and it is worst in the first lessons a person sees and in questions whose real specification is split across three fields.

## Scored items

| Item | Where | Overall | What is wrong | What is fine |
|---|---|---:|---|---|
| `u1-l1` Meet the Stat Sheet | `lib/curriculum.ts` | **2**, before the 8 Dec rewrite | Eight brief steps before a single try. The grammar allows about 40 words for the hook. This lesson spent three steps on "what you're here to do," "what to expect," and "where this course sits." Film cards then repeated row, column, and `SELECT *`. Two exercises in a row were "every column, every row" on a different table. The query hint was the answer. | Rewritten the same day: four beats, one query try, hint does not contain the statement. The grain question stayed. Checked in the browser the same day. |
| `u1-l2` Pick Your Columns | `lib/curriculum.ts` | **3** | Film teaches `AS` and arithmetic, which the tries never use. The second query is the same move on another table. Its hint names both columns and the table. The first query's explain talks about speed, not the miss. | Two beats, a real reason to drop the star, and the first hint does not contain the statement. Comma-as-alias in the first explain is correct. Not rewritten. |
| `u1-l3` Just a Quick Look | `lib/curriculum.ts` | **2**, before the same-day hint fix | The last hint was the answer: "SELECT * plus LIMIT 3." The fill explain only restated `LIMIT 10`. The walk-in named `week_results` and did not show the peek. | The idea is one clause, the `ORDER BY` film card is the right warning, and the keys were left alone. Hint, two explains, and a three-row preview were rewritten. |
| `f2-l1` Ask for one column | `lib/curriculum-foundations.ts` | **4** | The second hint is the blank shape, `SELECT <column> FROM <table>`. The lesson has no film card. | This is the grammar's model. The hook is a real sheet, the ladder climbs, and the first hint says only that one word changes. Not rewritten. |
| `f2-l2` Ask for more than one | `lib/curriculum-foundations.ts` | **2**, before the hint fix | The modify-query hint was the finished statement: `SELECT player, team, fantasy_pts FROM ...`. | The missing-comma question is the right kind of mistake. The hint now says to add the team and the points. The key is unchanged. |
| `f2-l3` The list without repeats | `lib/curriculum-foundations.ts` | **2**, before the count fix | The intro claimed 17 teams and 3 seasons. The sheet has 18 teams and 5 seasons (`FACTS`). The season hint was the statement with the column blank. | `DISTINCT` on `player, team` is the right hard question, and that explain names trades. Counts now come from `FACTS`. The season hint no longer contains the statement. |
| `f2-l4` Name what comes back | `lib/curriculum-foundations.ts` | **2**, before the hint fix | The alias hint was the finished statement, including both `AS` clauses. | The "alias does not rename the table" question is right, and the comment drill separates `--` from other languages. The hint now names the headings and not the statement. |
| `f2-l5` How SQL reads your query | `lib/curriculum-foundations.ts` | **3** | The preview caption said `DISTINCT` runs before `SELECT`. Distinct is part of the select. | The exercises are right: `FROM` first, a misspelled table fails before the column, and the last try combines the module. Caption corrected. Keys unchanged. |
| `u2-l1` One Player | `lib/curriculum.ts` | **2**, before the hint fix | Both query hints wrote the condition: `WHERE player = '…'` and `position = 'RB'`. | The quotes lesson is the right idea, and the bare-`MIA` question shows the failure. Hints now name the column and the quotes. Keys unchanged. |
| `u2-l2` Compare and Combine | `lib/curriculum.ts` | **2**, before the hint fix | The boom-week hint was the finished test, `fantasy_pts > 25`. The AND explain only restated the word. | The 25-point bar comes from the data, and the parentheses film card is the right warning. Hint and explain now separate `>` from `>=`, and `AND` from `OR`. The combined filter is shown. |
| `u2-l3` Any of These | `lib/curriculum.ts` | **2**, before the hint fix | Both query hints wrote the clause. The last prompt called quarterbacks pass catchers. The walk-in named `IN` and `BETWEEN` without showing those rows. | `OR` versus `AND` on one team is the right mistake, and `BETWEEN` including both ends is right. Hints no longer contain the clause. The last prompt says quarterbacks and tight ends. Both filters now show rows. |
| `u3-l1` Rank the Board | `lib/curriculum.ts` | **2**, before the hint fix | The first hint was `ORDER BY trend DESC`. The second named `ORDER BY pct_rostered`. The fill explain only restated the right clause. | The opening idea is right: row order is not a promise. Hints now say which column and which direction. The sort is shown. Keys unchanged. |
| `u3-l2` Top N | `lib/curriculum.ts` | **2**, before the hint fix | Both query hints were the finished `ORDER BY` plus `LIMIT`. | Sort-then-cut is the right lesson, and the tie film card is the right warning. Hints now name the keys and the direction without writing the clause. Keys unchanged. |

The rest of SQL Fundamentals was read on 2026-12-08. A 2 means a hint was the finished statement. Those hints were rewritten. Keys were not.

| Item | Overall | What changed, if anything |
|---|---:|---|
| `sf-null-l1` Find the missing row | **4** | Left. `= NULL` versus `IS NULL` is the right trap. |
| `sf-null-l2` Fill the blank with zero | **4** | Left. `COALESCE` is taught as a fallback, not a deletion. |
| `sf-calc-l1` A column you invent | **2** | The last hint was `fantasy_pts - 2 AS adjusted`. It now says to subtract 2 and name the result. |
| `sf-calc-l2` Label a row with CASE | **2** | Both hints were the finished `CASE`. They now name the test and the labels. |
| `sf-fn-l1` How many rows | **2** | The second hint was `COUNT(*)` plus the quarterback filter. It now says to count the rows and keep quarterbacks. |
| `sf-fn-l2` Round the points | **2** | Both hints were the function call. They now say what to wrap and what to name it. |
| `u4-l1` Season Totals | **2** | The average hint was `ROUND(AVG(fantasy_pts), 1)` plus the two filters. It now says whose rows and which season. |
| `u4-l2` One Number Per Player | **3** | Left. The hints name the clause order. The grain question is the right one. |
| `u4-l3` The Cut Line | **2** | The second hint listed `GROUP BY`, `HAVING`, and `ORDER BY` with the columns filled in. It now says one row per player, the cut, and the tie-break. |
| `u5-l1` Two Sheets, One Question | **3** | Left. The hint is the join plan, and the nine-rows question is the injury. |
| `u5-l2` Short Names for Tables | **2** | The first hint was the `JOIN` and the `WHERE`. It now says which table and which filters. The "no join" question stayed. |
| `u5-l3` Keep Everyone | **4** | Left. The hint says the season filter belongs in `ON`, not `WHERE`. |
| `u5-l4` Finding What's Missing | **2** | The second hint was the `LEFT JOIN` and `IS NULL`. It now says to reuse the shape on the waiver wire. |
| `u5-l5` Score the Matchup | **3** | Left. The hints are the clause plan for a join plus a total. |
| `sf-sub-l1` Better than the average week | **2** | The hint pasted the average subquery. It now says to replace 15 with that season's average. |
| `sf-sub-l2` Anyone on this list | **2** | Both hints pasted the `IN` subquery. They now say where the list comes from. |
| `sf-set-l1` One list from two tables | **2** | The hint was `UNION` plus the second `SELECT`. It now says to stack the wire names and drop duplicates. |
| `sf-dml-l1` Add a row, then look | **4** | Left. The drills are the keyword, then read the row back. |
| `sf-dml-l2` Change one cell | **4** | Left. The lesson is the missing `WHERE`. |
| `sf-ddl-l1` Name the table before the rows | **4** | Left. `PRIMARY KEY` and `NOT NULL` are the drills. |
| `sf-clean-l1` Spaces that break a match | **2** | The last hint was `DISTINCT UPPER(TRIM(position))`. It now says strip, then capitals, then once each. |
| `sf-debug-l1` Read the error, then the query | **3** | Left. The fix is a prefix, and the hint says which side. |
| `u23-l1` Trade Deadline Desk | **3** | Left. The final's hints name the clause plan. They are not the full statement. |
| `u8-l1` Averages Lie | `lib/curriculum.ts` | **3** | Opens with the same three orientation steps as `u1-l1` ("What you're here to do," "What to expect," "Where this course sits"). "Picture five weeks" is a dressed-up "imagine." The film card repeats the intro. | 4, 5, 6, 7, 48 is a real teaching example. Mean 14 and median 6 are right, and the point (report both) transfers off football. |
| `week-3-hammer` | `lib/questions.ts` | **4** | The prompt is "Settle it." The actual task is only in `ask` and `returns`. "Settle it" shows up on more than one question. | The ask is one player, one week, one season. The hint says filter, then sort, then stop. The explain says why `LIMIT` without `ORDER BY` is wrong. Key was checked on 2026-12-07. |
| `rough-afternoon` | `lib/questions.ts` | **3** | "In the table" never names `week_results`. "Somebody started these guys" is flavour with no decision attached. A learner can sort the wrong column and still feel they followed the prompt. | `returns` names the tie-break. The hint points at sort direction. The explain distinguishes `ASC` and `DESC`. |
| `the-quarterbacks` | `lib/questions.ts` | **4** | "You've been handed a table" is a lab handoff, not a situation. | The task is unambiguous: quarterbacks, once each, name and team, A–Z. The explain teaches that `DISTINCT` applies to every selected column. |
| `py-best-at-each-spot` | `lib/questions.ts` | **2** | "Using df, the season totals, find the top scorer at each position." No person, no decision, and `df` is the exercise talking about itself. The hint is the solution with the method names filled in: `groupby('position')['points'].idxmax()` and `df.loc`. | The explain does connect it to a window function in SQL. The returns line says the shape. |
| `r-top-scorer` | `lib/questions.ts` | **3** | "The same 2024 season, this time as a data frame called df" tells the learner they are on question 2 of a set. That is author voice, not a situation. | The task and the return are clear. The explain separates `max` from `which.max`. R keys were run in real R on 2026-12-07. The bank keeps R short because the Node verifier cannot run WebR. |
| `xl-count-receivers` | `lib/questions.ts` | **4** | It is a column letter and a code (`WR`), which is how Excel works, but nothing says why anyone is counting. | The sheet, the column, and the result are named. The explain teaches the failure mode: missing quotes returns 0, which looks like an answer. |
| `xl-best-season` | `lib/questions.ts` | **4** | Same lab shape: "return the highest points total on the sheet." | The hint says not to hand `MAX` the whole column. The explain says why the last row of the range matters. |
| League Scorecard, "Chart it" step | `lib/projects.ts` | **3** | "Watch the arguments start" is a result the product cannot show. The step does not say which question the chart is answering. | The earlier steps name Sleeper, the CSV path, and the three tables. That part is a real task. |

Nothing in this sample scored 1. Nothing in this sample scored 5. The best bank questions are specific and still split the job between `prompt` and `ask`. The first lesson is the one that most needs a rewrite, because it is what a new person meets, and it does not match the grammar the project already wrote down.

## Patterns, not one-off nits

**The specification is in three places.** A question has `prompt`, `ask`, and `returns`. When the prompt is a mood ("Settle it," "Somebody started these guys") and the contract is in the other two, the card and the workspace can disagree about what "done" means. The grammar for questions should be: the prompt states the decision, the columns, the order, and the tie-break. `ask` can stay as the one-line summary. It should not be the only place the columns are named.

**Lesson openings share a template.** `u1-l1` and `u8-l1` both start with what you're here to do, what to expect, and where the course sits. That block is course brochure copy. It belongs on the roadmap intro (`lib/course-intros.ts`), once. A lesson should open on the problem.

**Hints on the first SQL tries give the query.** `u1-l1`'s waiver-wire hint is `SELECT * FROM waiver_wire`. A hint at that point should name the two words and the table, and stop before the full statement. Question hints are better: `week-3-hammer` says what to do and not the clause. `py-best-at-each-spot` slides back to dictating the calls.

**Lessons have one hint. Questions have three.** A stuck learner in a lesson chooses between one sentence and, on a miss, an explain that sometimes restates the right answer ("SELECT * FROM week_results returns the whole table"). The question ladder is the better design. Putting it on lessons is a product change, not a wording change, so it is a recommendation in the roadmap rather than a silent edit.

**Explanations sometimes announce the answer instead of the mistake.** The grammar's good explain names what the learner likely did. `u1-l1`'s fill explain is "\* means every column," which is the answer. `games-actually-played` is the model: a missed game is an absent row, which is why `COUNT(*)` is the injury story.

**Catalog counts are not the course.** SQL Fundamentals is 36 live lessons and the catalog says 60. Python says 64 and has 12. A learner who picks a course from the big number is being sold a course that is not there. Fixing the number is a copy change in `lib/courses.ts` and `docs/COURSE-CATALOG.md`. It is not a curriculum-sequence change. It is still P1 because it is the first false thing on the courses page.

**R and the hard end of Python and Excel are thin on purpose and by neglect.** R stays short because WebR is not in the Node verifier. That is an honest constraint, and it also caps how much R can teach. Python, R, and Excel have 8, 5, and 5 hard questions. Statistics and reshaping are the empty cells the December audit already named. Those are coverage gaps, not wording bugs. New questions wait until the voice of the existing ones is the standard.

**"In the table" and "you've been handed"** show up often enough to feel like a template. The December lint removed "Imagine…" and "You are a…" openings. The remaining tells are milder and still worth a pass: "in the table," "settle it," "using df."

## Not scored, and not claimed

- Lessons outside SQL Fundamentals, other than `u8-l1`. The SQL Fundamentals path through the final was read on 2026-12-08. Window functions (`u6`) are the advanced course and were not in this batch.
- Every question except the six named above.
- Guides, teasers, Rapid Fire, arcade, cases, the data challenge, and project steps other than the one chart step.
- Whether Ask Coach's generated reply matches this standard. A live call on 2026-12-08 returned a tip. That tip was not reviewed as curriculum.

The next audit batch is every lesson in SQL Fundamentals (`u1`, `f2`, `u2`, `u3`), because that is the path a new person walks. Scores for those lessons get added to this file when they are actually read.
