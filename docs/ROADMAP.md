# DataDraft roadmap

The owner's roadmap, as given to Claude Code and Grok Build on 2026-12-07 and sourced from `main` at `0b6b360`. **Only the owner changes a status or a priority.** An AI that thinks a status is wrong says so in `docs/AI_HANDOFF.md` and leaves the status alone. A stage is Done only on the owner's word, with code and tests behind it, never because work on it has started.

Redshift and Spark stay on the roadmap, but nothing for them is built until the Season Pass is selling. The same goes for any recurring infrastructure or model cost: say why it's needed now, what it costs, and whether something we already run does the job.

| # | Stage | Status |
|---|---|---|
| | **Foundation** | |
| 1 | Practice that grades real work | Done |
| 2 | Record every graded attempt | Done |
| 3 | Put attempts on the account | Done |
| 4 | Coach reads the misses, not the key | Done |
| 5 | Say which lessons actually run | **Now** |
| 6 | One skill record, shared by every path | Next |
| | **Expansion** | |
| 7 | Analyst path as a view | Later |
| 8 | A second project on the same data | Later |
| 9 | Warehouse ideas on SQL we already run | Later |
| | **Professional** | |
| 10 | Redshift as the one warehouse | Later |
| 11 | dbt on the Redshift tables | Later |
| 12 | PySpark when the table is too big | Later |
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

`main` (at `10b5cba`) already has commits that do work for stages 5, 6 and 7, made after the roadmap's source commit:

- `437b666` "Say which courses run code, and which only teach a tool" (stage 5)
- `f6dbb34` "Point lessons and projects at the same skills the questions already use" (stage 6)
- `10b5cba` "Show analyst and engineer as two orders of the same lessons" (stage 7)

The statuses above weren't changed. Whether stage 5 is Done, and whether stages 6 and 7 move, is the owner's call. See `docs/AI_HANDOFF.md`.
