# Content quality roadmap

Written 2026-12-08. This is the content workstream. It does not change statuses in `docs/ROADMAP.md`. Claude Code still owns authentication, UI, infrastructure, and launch readiness.

Statuses: Done, Now, Next, Later. Priorities: P0 broken or misleading, P1 hurts the first hour of learning, P2 a real improvement to clarity or coverage, P3 polish.

`u1-l1` was rewritten on 8 Dec 2026. The score above is the lesson before that edit. The course-welcome steps are gone, the waiver-wire hint no longer contains the query, and the second identical `SELECT *` try was removed. The key for `waiver_wire` is unchanged.

## Now

| Id | Work | Priority | Effort | Depends on | Status |
|---|---|---|---|---|---|
| CQ-0 | Inventory, audit sample, style guide, review checklist | P1 | Done this pass | The files named in `docs/CONTENT_INVENTORY.md` | **Done** |
| CQ-1 | Rewrite `u1-l1` Meet the Stat Sheet to the grammar: one hook, one idea, film that does not repeat the brief, hints that are not the query, explains that name the mistake. Keep the lesson id, the grain objective, and the same tables. | P1 | One lesson, then the verifier | Owner asked for the first code change on 8 Dec 2026 | **Done** |

Lesson hints that pasted the finished query now name the idea. CQ-7 has covered Season Math (`u4`) through Championship Sunday (`u23`). Explains that named the winning player, team, or count now name the miss. Keys were not changed. Calculations (`sf-calc`) and SQL Functions (`sf-fn`) were not opened in this pass. Calculations is next.

## Next

| Id | Work | Priority | Effort | Depends on | Status |
|---|---|---|---|---|---|
| CQ-2 | Read and score every lesson in SQL Fundamentals: `u1`, `f2`, `u2`, `u3`, then the `sf-*` units and `u4`, `u5`. Add the scores to `docs/CONTENT_QUALITY_AUDIT.md`. Rewrite only the ones at 2 or below, one unit at a time. | P1 | Several sessions. Do not batch the whole course into one edit | CQ-1 shipped on 8 Dec 2026 | **Done** |
| CQ-3 | Stop the shared opening ("What you're here to do / What to expect / Where this course sits") on `u8-l1` and any other lesson that copies it. Course placement stays in `lib/course-intros.ts`. | P1 | Small, after a search for that heading | CQ-1, so the replacement shape is settled | **Done** |
| CQ-4 | Make the catalog counts match built lessons, or label them as the plan. `lib/courses.ts` and the catalogue page. SQL 36 not 60, Python 12 not 64, and the same for the rest of the inventory table. | P1 | Copy only. Do not add lessons to hit the old number | None, but it is a promise on `/learn`. Confirm the numbers against `LIVE_LESSONS` the day it ships | **Done** |
| CQ-5 | Question prompts that hide the contract. First list: every prompt that says "settle it," "in the table," or "using df," without naming the columns. Merge the decision into `prompt`. Do not change `expected`, ids, or `added` dates. | P2 | One language at a time, SQL easy questions first. Re-run `scripts/audit-questions.mjs --lint` and the verifier | The style guide's question example | **Done** |

## Later

| Id | Work | Priority | Effort | Depends on | Status |
|---|---|---|---|---|---|
| CQ-6 | Lesson hints that paste the answer. Search `hint:` in the curriculum files for a string that contains the `expected` query. Rewrite those hints to name the idea. | P1 | A search plus a short edit per hit. Verify keys still match | CQ-1's hint rule | **Done** |
| CQ-7 | Lesson explains that only restate the right answer. Replace them when the unit is already open for CQ-2. Do not do a repo-wide explain rewrite in one commit. | P2 | Per unit | CQ-2 | **Now** |
| CQ-8 | Bring the question hint ladder to lessons, or a smaller two-step version. This touches the lesson player, so it needs a conversation with the technical workstream before any component edit. | P2 | Product change, not a wording pass | Owner says lessons should have more than one hint | **Later** |
| CQ-9 | Hard-end gaps the December audit already listed: Python, R, and Excel hard questions; statistics and reshaping; MLB and NBA dates and strings. New questions get `added` the day after they ship, per the existing rotation rule. | P2 | New content, after the voice of the current bank is the standard | CQ-5, so new questions are not written in the voice we are removing | **Later** |
| CQ-10 | Reread guides, teasers, Rapid Fire snaps, cases, and project steps against the checklist. Score them in the audit file. | P3 | Reading, then small copy | CQ-2 under way, so the early path is not waiting on this | **Later** |
| CQ-11 | `sql-foundations` (`f2`) is the grammar's model lesson and is also inside SQL Fundamentals. When CQ-2 reaches `f2`, decide if that unit is the voice the rest of `u1` should match. Do not publish it as a second course without the owner. | P2 | A read, then a recommendation | CQ-2 | **Later** |
| CQ-12 | `fireworks-show` is medium and the December audit said it should be easy. Leave it until a rotation re-deal, so today's warm-up does not change under people. | P3 | One field, plus the verifier's warm-up check | A batch that already re-deals the daily | **Later** |

## Explicitly not in this roadmap

- Changing which lesson comes after which. If a unit teaches a concept the previous unit never introduced, that gets written up for the owner. The sequence in `docs/ROADMAP.md` stays as it is.
- Grading changes to make a looser prompt pass. If a question cannot be graded, it is documented and the key stays.
- Renaming question or lesson ids. Progress and the daily history key off them.
- Flipping `PAYWALL_LIVE`, inviting the beta, or editing Claude's auth and account work.
- Rewriting all 822 exercises in one pass.

## Definition of done for a batch

1. The audit file names the items and the score before the edit.
2. Ids, skills, and keys that were correct stay correct.
3. `node scripts/verify-answer-keys.mjs` is run if any `expected` value, or any question prompt that the verifier reads, changed. A lesson-only wording change still typechecks.
4. The changed lesson or question is opened in the browser.
5. This roadmap's status for that batch moves to Done, with the date.
