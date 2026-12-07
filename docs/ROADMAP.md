# DataDraft roadmap

The owner's roadmap, as given to Claude Code and Grok Build on 2026-12-07 and sourced from `main` at `0b6b360`. **Statuses updated 2026-12-07** to match the owner's roadmap canvas, which the owner shared: stages 1–12 are Done and 13 is Later. **Only the owner changes a status or a priority.** An AI that thinks a status is wrong says so in `docs/AI_HANDOFF.md` and leaves the status alone. A stage is Done only on the owner's word, with code and tests behind it, never because work on it has started.

Redshift and Spark stay on the roadmap, but nothing for them is built until the Season Pass is selling. The same goes for any recurring infrastructure or model cost: say why it's needed now, what it costs, and whether something we already run does the job.

| # | Stage | Status |
|---|---|---|
| | **Foundation** | |
| 1 | Practice that grades real work | Done |
| 2 | Record every graded attempt | Done |
| 3 | Put attempts on the account | Done |
| 4 | Coach reads the misses, not the key | Done |
| 5 | Say which lessons actually run | Done |
| 6 | One skill record, shared by every path | Done |
| | **Expansion** | |
| 7 | Analyst path as a view | Done |
| 8 | A second project on the same data | Done |
| 9 | Warehouse ideas on SQL we already run | Done |
| | **Professional** | |
| 10 | Redshift as the one warehouse | Done |
| 11 | dbt on the Redshift tables | Done |
| 12 | PySpark when the table is too big | Done |
| 13 | A model and a chart on those tables | Later |

## What each stage means

1. **Practice that grades real work.** SQL, Python, R and Excel on real sports data. A wrong answer gets an explanation, not the solution. There's a daily question to come back for.
2. **Record every graded attempt.** A wrong answer, a timeout, an error and an accepted answer each keep the attempt count, the time, and whether a hint was open.
3. **Put attempts on the account.** The same history follows a signed-in learner across devices.
4. **Coach reads the misses, not the key.** Ask Coach explains from the attempt tally and the last failure type, never from the answer. AI use is capped so its cost can't outrun revenue.
5. **Say which lessons actually run.** SQL, Python, R and Excel are marked as live code. Tableau, Power BI, Git, views and indexes are marked as lessons, not hosted tools. The catalogue promises nothing the app doesn't do. Small, and it needs no new content.
6. **One skill record, shared by every path.** Lessons, questions and projects name the skills they teach and the skills they need. Paths reuse lessons rather than copying them.
7. **Analyst path as a view.** SQL → Excel → Python → Statistics → League Scorecard. Changing your interest never erases finished lessons.
8. **A second project on the same data,** such as draft value or a player comparison, graded on the same principles as the questions.
9. **Warehouse ideas on SQL we already run.** Distribution, sort keys, COPY and workload management, taught as what changes when a query leaves SQLite. No cloud infrastructure.
10. **Redshift as the one warehouse.** The NFL capstone loads raw files with COPY and queries them in Redshift. Only one warehouse platform.
11. **dbt on the Redshift tables,** with lineage from a source file to a fact table.
12. **PySpark when the table is too big,** as a stage of the same capstone.
13. **A model and a chart on those tables:** File → Warehouse → Transformation → Spark → Model → Visualization.

## Where the code stands against this (checked 2026-12-07)

Stages 5–12 were marked Done on the owner's canvas after the owner's commits on `main` (`437b666` for 5, `f6dbb34` for 6, `10b5cba` for 7, `224cd1b` for 8, `b936859` for 9, `8bbe8e1` for 10–12). One caveat for stages 2–3: until 2026-12-07 the attempts column (migration 0010) wasn't in production, so attempts didn't follow the account on the live site. It was applied that day, and the first production sign-in synced attempts (checked in the database).
