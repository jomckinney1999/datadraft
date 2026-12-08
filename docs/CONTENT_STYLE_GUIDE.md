# Content style guide

Written 2026-12-08. This is the standard for lessons, questions, hints, and explanations from here on. It follows `docs/LESSON-GRAMMAR.md` rather than replacing it. The grammar's banned phrases still apply: "let's dive in," "unlock," "leverage," "it's important to note," and the old in-house lines ("the sentence that unlocks everything," "that's the whole deal").

The examples below are the standard. The Week 3 Hammer prompt is the live one. The Python, R, and Excel examples are still proposals.

## The bar

Write like a coach who has looked at the actual rows. One idea. Short sentences. "You." Football is the setting, not a test of whether someone knows the sport.

A learner should be able to say, before they type, what they are deciding and what the result looks like. An explanation should say why the right approach works and what the usual miss gets wrong. A hint should move them one step and stop.

Do not swap one template for another. "In today's lesson we will explore" is bad. So is starting every question with "Your league chat is arguing."

## Questions

The prompt carries the contract: the situation, the rows you care about, the columns in order, the sort, and the tie-break. `ask` is the one-line title for a card. `returns` repeats the columns so the grader and the learner share one list. If the prompt and `returns` disagree, the question is not done.

### SQL · `week-3-hammer`

**Original prompt:** "Your league chat is arguing about who had the biggest week 3 of the 2024 season. Settle it."

The columns, the single row, and the season filter live in `ask` and `returns`, not in the sentence the learner reads first.

**Improved prompt:** "Week 3 of the 2024 season is the one your league is still arguing about. Return the single player with the most fantasy points that week: player, team, fantasy_pts."

**Why it is better:** The decision, the season, the week, the "one row" rule, and the columns are in the prompt. The league chat can stay as the reason. "Settle it" is gone, so a second question cannot reuse it as a template. The key does not change.

### Python · `py-best-at-each-spot`

**Original prompt:** "Using df, the season totals, find the top scorer at each position."

**Original hint:** "groupby('position')['points'].idxmax() gives the row label of each position's best. Hand those labels to df.loc."

**Improved prompt:** "The season board is one row per player. For each position, return the player with the most points. Print a dict of position to player name, positions A to Z."

**Improved hint:** "You want the row where points are highest inside each position, not the highest points as a number. `idxmax` is the method that hands back a row label."

**Why it is better:** The learner knows the grain, the output, and the sort. The hint names the idea (row, not the number) and the method, and it does not assemble the line for them. The key stays the `groupby` / `idxmax` / `loc` line.

### R · `r-top-scorer`

**Original prompt:** "The same 2024 season, this time as a data frame called df. Print the name of the player who scored the most total points."

**Improved prompt:** "On the 2024 season board, print the name of the player with the most points. One line, the name only."

**Why it is better:** It stops narrating the exercise sequence ("this time as a data frame"). `df` is already named in the starter. The task and the shape of the print stay. The `which.max` key stays.

### Excel · `xl-count-receivers`

**Original prompt:** "Position is in column C. Count how many players on the Roster sheet are wide receivers."

**Improved prompt:** "You're checking the Roster sheet before waivers. Position is in column C, from row 2 through row 17. How many of those players are WR? Return that count."

**Why it is better:** There is a reason to count, and the range is in the prompt so a learner who uses the whole column is wrong for a reason they were told. The `COUNTIFS` key stays. The explain about missing quotes is already the right kind of explain. Keep it.

### Statistics · `u8-l1` Averages Lie

**Original opening:** three steps titled "What you're here to do," "What to expect," and "Where this course sits," then "Picture five weeks" with the scores 4, 5, 6, 7, 48.

**Improved opening:** start on the weeks.

> A player scores 4, then 5, then 6, then 7, then 48. Add and divide and you get 14. Nobody in that list scored near 14. The middle week, once you line them up, is 6. The first number is the mean. The second is the median. When they disagree, report both. The gap is the story.

**Why it is better:** The orientation block is brochure copy. It already has a home on the course intro. The lesson keeps the one idea and the numbers, which are doing the teaching. "Picture five weeks" goes away because the scores are the picture.

### Projects · League Scorecard chart step

**Original:** "Run the luck query in the panel above (or any query of your own) and press Chart it. You get a chart of your league with everyone's name on it — post it in the league chat and watch the arguments start."

**Improved:** "Run the luck query in the panel (point differential against win percentage) and press Chart it. The chart should show your managers, not a sample league. Save the image. Posting it is optional."

**Why it is better:** It names which query and what "done" looks like. It does not promise a reaction in a group chat.

### Daily questions

A daily is a normal question that the rotation picked. It does not get a special voice. The same prompt rules apply. Do not add "today's challenge" or a countdown to the prompt. The page already says it is the daily.

`week-3-hammer` is the example above. If it is the daily, the improved prompt is still the right prompt.

## Lessons

One idea, nameable in four words. Order: a problem, the smallest idea that answers it, a tiny example on real rows, a try, feedback, a slightly harder try.

- The first brief step is the problem, in about 40 words, with no keyword in the first sentence.
- Do not open a lesson with what the course is, how long lessons are, or which career path it sits on.
- Film cards add a second angle. They do not repeat the brief.
- Show the rows, then name them. Do not define "table" before the learner has seen a line.
- Exercises climb: recognize, complete, change a working query, write one, combine an earlier idea. Do not put two identical tries in a row with only the table name changed.
- An explain names the likely miss, then the one move. It is not a restatement of the key.
- A hint does not contain the full answer. On a first query, name the two clauses and the table. Stop there.

### `u1-l1` Meet the Stat Sheet

**What is wrong:** eight steps before a try, film that repeats them, two identical `SELECT *` exercises, and a hint that is the query.

**Improved shape, same objective (what one row means, then `SELECT *`):**

1. Hook. "Finding who scored the most in a single week by scrolling is miserable once the list is thousands of lines long. You are going to ask the list instead."
2. Show one row of `week_results`, with the preview that already exists. Then: one line is one player in one week. That line is a row. The labels are columns. The sheet is a table.
3. Show `SELECT * FROM week_results LIMIT 5` and say what each word does, in one sentence each.
4. Practice, in order: what should you figure out first (grain); what one row of `week_results` is; fill in `SELECT * FROM week_results`; write it for `waiver_wire` from a starter of `SELECT`, with the hint "You want every column, from the table named waiver_wire"; one last check of what `SELECT * FROM rosters` returns.
5. Drop the second "every column, every row, different table" query, or make it name two columns so the next lesson has somewhere to start. Do not leave two level-4 tries that are the same pattern.

The grain multiple choice and its explain stay. They are the best writing in the lesson.

## Hints

Three beats when there is room. Lessons only have one field today, so that one field is beat 1.

1. The idea. "You want one row per name, not one row per game."
2. The move. "Collapse repeats after you have filtered to quarterbacks."
3. The shape, with values blank. This is what `lib/hint-ladder.ts` already builds for questions. Do not type the key into a hint.

If beat 1 contains `SELECT`, `FROM`, a function call with its arguments, or the finished formula, it is the answer. Rewrite it.

## Explanations

One to three sentences. Proportional to the miss.

- Beginner: what the word did, and the miss. "`*` is every column. The blank you filled with a column name is why you only got one."
- Later: the trap. "`LIMIT` without `ORDER BY` keeps whichever row the database reached first, not the biggest."

Do not open with "Incorrect" or "Great job." Do not restate the question.

## What not to sound like

- A course brochure inside a lesson.
- A lab handoff: "using df," "you've been handed a table," "in the table."
- A hype line about the group chat, the career, or unlocking a skill.
- The same opener on two questions. If a phrase fits everywhere, it fits nowhere.

## Before something new is published

Use `docs/CONTENT_REVIEW_CHECKLIST.md`. A new question also follows the existing shipping rules: `returns` is filled in, the key runs in the verifier, `added` is the day after it ships, and a new title gets its own drawing if none fits.
